import { signInAnonymously, type Auth, type User } from 'firebase/auth';
import {
  get,
  increment,
  onValue,
  ref,
  remove,
  runTransaction,
  serverTimestamp,
  set,
  update,
  type Database,
} from 'firebase/database';

import { generateGameCode, type RandomBytes } from '@/game/code';
import { GAME_DURATION_MS, STARTING_LIFE } from '@/game/constants';
import { findSeat } from '@/game/seats';
import type { Game, Player, PlayerCount } from '@/game/types';

import { GameSyncError, type GameSync } from '../GameSync';

const CONNECTION_TIMEOUT_MS = 10 * 1000;
const MAX_CODE_ATTEMPTS = 5;
const INVALID_PLAYER_CODES = ['auth/invalid-refresh-token', 'auth/user-token-expired'];

type StoredGame = Pick<Game, 'createdAt' | 'expiresAt' | 'life'> &
  Partial<Pick<Game, 'round' | 'startingPlayer'>> & {
  seats: Partial<Record<number, Player>>;
  /** Only has the pairs of seats that have dealt damage. */
  commanderDamage?: Partial<Record<number, Partial<Record<number, number>>>>;
};

interface Dependencies {
  auth: Auth;
  database: Database;
  randomBytes: RandomBytes;
}

export function createFirebaseGameSync({ auth, database, randomBytes }: Dependencies): GameSync {
  let pendingSignIn: Promise<string> | null = null;

  const gameRef = (code: string) => ref(database, `games/${code}`);

  function signIn(): Promise<string> {
    // Shared between callers, since two sign-ins at once could create two players.
    pendingSignIn ??= signInOnce().finally(() => {
      pendingSignIn = null;
    });
    return pendingSignIn;
  }

  async function signInOnce(): Promise<string> {
    await auth.authStateReady();
    if (auth.currentUser) {
      if (await isStillValid(auth.currentUser)) return auth.currentUser.uid;
      // Otherwise Firebase returns the same anonymous player again.
      await auth.signOut();
    }
    try {
      return (await signInAnonymously(auth)).user.uid;
    } catch (error) {
      throw hasCode(error, 'auth/network-request-failed') ? new GameSyncError('offline') : error;
    }
  }

  /** Without this, a write made while offline would wait silently until the phone is online. */
  function waitForConnection(): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        stop();
        reject(new GameSyncError('offline'));
      }, CONNECTION_TIMEOUT_MS);
      const stop = watchConnection((isConnected) => {
        if (!isConnected) return;
        clearTimeout(timeout);
        // The first callback can run before `stop` has been assigned.
        queueMicrotask(() => stop());
        resolve();
      });
    });
  }

  /** The phone's own clock may be wrong, and the security rules check the expiry time. */
  async function estimateServerTime(): Promise<number> {
    const offset = await new Promise<number>((resolve) => {
      onValue(ref(database, '.info/serverTimeOffset'), (snapshot) => resolve(snapshot.val() ?? 0), {
        onlyOnce: true,
      });
    });
    return Date.now() + offset;
  }

  async function createGame(playerName: string, playerCount: PlayerCount): Promise<string> {
    const id = await signIn();
    await waitForConnection();

    for (let attempt = 1; ; attempt++) {
      const code = generateGameCode(randomBytes);
      try {
        await set(gameRef(code), {
          createdAt: serverTimestamp(),
          expiresAt: (await estimateServerTime()) + GAME_DURATION_MS,
          seats: { 0: { id, name: playerName } },
          life: startingLives(playerCount),
        });
        return code;
      } catch (error) {
        // The rules refuse a code that is already in use.
        if (!isPermissionDenied(error) || attempt === MAX_CODE_ATTEMPTS) throw error;
      }
    }
  }

  async function readGame(code: string): Promise<Game> {
    try {
      const game = toGame(code, (await get(gameRef(code))).val());
      if (game) return game;
    } catch (error) {
      // The rules refuse reading a game that has expired.
      if (!isPermissionDenied(error)) throw error;
    }
    throw new GameSyncError('gameNotFound');
  }

  async function findOwnSeat(code: string): Promise<number | null> {
    const id = await signIn();
    await waitForConnection();
    const game = await readGame(code);
    const ownSeat = findSeat(game, id);
    if (ownSeat === null && !game.seats.includes(null)) throw new GameSyncError('gameFull');
    return ownSeat;
  }

  async function claimSeat(code: string, seat: number, playerName: string): Promise<void> {
    const id = await signIn();
    await waitForConnection();

    try {
      const { committed } = await runTransaction(
        ref(database, `games/${code}/seats/${seat}`),
        (current: Player | null) => (current ? undefined : { id, name: playerName }),
        // Otherwise the player would briefly appear seated even if someone else was first.
        { applyLocally: false },
      );
      if (committed) return;
    } catch (error) {
      if (!isPermissionDenied(error)) throw error;
    }

    const game = await readGame(code);
    if (findSeat(game, id) === null) throw new GameSyncError('seatTaken');
  }

  const changeLife = (code: string, seat: number, change: number): Promise<void> =>
    set(ref(database, `games/${code}/life/${seat}`), increment(change));

  function watchConnection(onChange: (isConnected: boolean) => void) {
    return onValue(ref(database, '.info/connected'), (snapshot) => onChange(snapshot.val() === true));
  }

  return {
    signIn,
    createGame,
    findOwnSeat,
    claimSeat,
    watchConnection,

    watchGame: (code, onChange, onError) =>
      onValue(gameRef(code), (snapshot) => onChange(toGame(code, snapshot.val())), onError),

    changeLife,

    async takeCommanderDamage(code, { own, attacker }, damage) {
      // One `update` of both would show wrong totals on this phone when several wait to be sent,
      // since Firebase then ignores the earlier ones.
      await Promise.all([
        set(ref(database, `games/${code}/commanderDamage/${own}/${attacker}`), increment(damage)),
        changeLife(code, own, -damage),
      ]);
    },

    async startRematch(code, playerCount) {
      // While offline it could wait for long, and then wipe totals the others have moved on with.
      await waitForConnection();
      await update(gameRef(code), {
        life: startingLives(playerCount),
        commanderDamage: null,
        startingPlayer: null,
        round: increment(1),
      });
    },

    async setStartingPlayer(code, seat) {
      await waitForConnection();
      await set(ref(database, `games/${code}/startingPlayer`), { seat, rolledAt: Date.now() });
    },

    async removeExpiredGame(code) {
      await signIn();
      try {
        await remove(gameRef(code));
      } catch (error) {
        if (!isPermissionDenied(error)) throw error;
      }
    },
  };
}

const startingLives = (playerCount: number): number[] =>
  Array.from({ length: playerCount }, () => STARTING_LIFE);

function toGame(code: string, stored: Partial<StoredGame> | null): Game | null {
  // If the game is removed while a life change waits to be sent, only that change is left here.
  if (!stored?.createdAt || !stored.expiresAt || !stored.seats || !stored.life) return null;
  const { createdAt, expiresAt, seats, life, commanderDamage, round, startingPlayer } = stored;
  return {
    code,
    createdAt,
    expiresAt,
    // Firebase leaves out empty seats, so the life totals tell how many there are.
    seats: life.map((_, seat) => seats[seat] ?? null),
    life,
    commanderDamage: life.map((_, own) =>
      life.map((_, attacker) => commanderDamage?.[own]?.[attacker] ?? 0),
    ),
    round: round ?? 0,
    startingPlayer: startingPlayer ?? null,
  };
}

/**
 * Without this, a phone whose player has been deleted could never connect again.
 * Other failures, such as being offline, must not cost the player their seat.
 */
async function isStillValid(user: User): Promise<boolean> {
  try {
    await user.getIdToken();
    return true;
  } catch (error) {
    return !INVALID_PLAYER_CODES.some((code) => hasCode(error, code));
  }
}

function hasCode(error: unknown, code: string): boolean {
  return error instanceof Error && 'code' in error && error.code === code;
}

function isPermissionDenied(error: unknown): boolean {
  // Refused writes, transactions and reads each spell this differently.
  return error instanceof Error && /permission[ _]denied/i.test(error.message);
}
