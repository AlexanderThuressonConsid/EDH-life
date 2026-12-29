import { signInAnonymously, type Auth } from 'firebase/auth';
import {
  get,
  increment,
  onValue,
  ref,
  remove,
  serverTimestamp,
  set,
  type Database,
} from 'firebase/database';

import { generateGameCode, type RandomBytes } from '@/game/code';
import { GAME_DURATION_MS, SEAT_INDEXES, STARTING_LIFE } from '@/game/constants';
import type { Game, Player, SeatIndex } from '@/game/types';

import { GameSyncError, type GameSync } from '../GameSync';

const CONNECTION_TIMEOUT_MS = 10 * 1000;
const MAX_CODE_ATTEMPTS = 5;

type StoredGame = Pick<Game, 'createdAt' | 'expiresAt' | 'life'> & {
  seats: Partial<Record<SeatIndex, Player>>;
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
    if (auth.currentUser) return auth.currentUser.uid;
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

  async function createGame(playerName: string): Promise<string> {
    const id = await signIn();
    await waitForConnection();

    for (let attempt = 1; ; attempt++) {
      const code = generateGameCode(randomBytes);
      try {
        await set(gameRef(code), {
          createdAt: serverTimestamp(),
          expiresAt: (await estimateServerTime()) + GAME_DURATION_MS,
          seats: { 0: { id, name: playerName } },
          life: Object.fromEntries(SEAT_INDEXES.map((seat) => [seat, STARTING_LIFE])),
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

  async function joinGame(code: string, playerName: string): Promise<void> {
    const id = await signIn();
    await waitForConnection();

    for (let attempt = 1; ; attempt++) {
      const { seats } = await readGame(code);
      if (SEAT_INDEXES.some((seat) => seats[seat]?.id === id)) return;

      const freeSeat = SEAT_INDEXES.find((seat) => seats[seat] === null);
      if (freeSeat === undefined) throw new GameSyncError('gameFull');

      try {
        await set(ref(database, `games/${code}/seats/${freeSeat}`), { id, name: playerName });
        return;
      } catch (error) {
        // Someone else may have taken the seat first, so look for another one.
        if (!isPermissionDenied(error) || attempt === SEAT_INDEXES.length) throw error;
      }
    }
  }

  function watchConnection(onChange: (isConnected: boolean) => void) {
    return onValue(ref(database, '.info/connected'), (snapshot) => onChange(snapshot.val() === true));
  }

  return {
    signIn,
    createGame,
    joinGame,
    watchConnection,

    watchGame: (code, onChange, onError) =>
      onValue(gameRef(code), (snapshot) => onChange(toGame(code, snapshot.val())), onError),

    changeLife: (code, seat, change) =>
      set(ref(database, `games/${code}/life/${seat}`), increment(change)),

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

function toGame(code: string, stored: Partial<StoredGame> | null): Game | null {
  // If the game is removed while a life change waits to be sent, only that change is left here.
  if (!stored?.createdAt || !stored.expiresAt || !stored.seats || !stored.life) return null;
  const { createdAt, expiresAt, seats, life } = stored;
  return {
    code,
    createdAt,
    expiresAt,
    // Firebase leaves out empty seats, and may return numbered keys as an array.
    seats: { 0: seats[0] ?? null, 1: seats[1] ?? null, 2: seats[2] ?? null, 3: seats[3] ?? null },
    life: { 0: life[0], 1: life[1], 2: life[2], 3: life[3] },
  };
}

function hasCode(error: unknown, code: string): boolean {
  return error instanceof Error && 'code' in error && error.code === code;
}

function isPermissionDenied(error: unknown): boolean {
  // Refused writes have an error code, but refused reads only have a message.
  return (
    hasCode(error, 'PERMISSION_DENIED') ||
    (error instanceof Error && error.message === 'Permission denied')
  );
}
