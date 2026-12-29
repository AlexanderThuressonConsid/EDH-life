import { deleteApp, initializeApp, setLogLevel, type FirebaseApp } from 'firebase/app';
import {
  connectAuthEmulator,
  getAuth,
  inMemoryPersistence,
  initializeAuth,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  connectDatabaseEmulator,
  getDatabase,
  goOffline,
  goOnline,
  type Database,
} from 'firebase/database';

import { parseGameCode } from '@/game/code';
import { GAME_CODE_ALPHABET, GAME_DURATION_MS, PLAYER_COUNTS, STARTING_LIFE } from '@/game/constants';
import type { Game } from '@/game/types';
import type { GameSync } from '@/sync/GameSync';
import { createFirebaseGameSync } from '@/sync/firebase/FirebaseGameSync';

const PROJECT_ID = 'demo-edh-life';
const NAMESPACE = `${PROJECT_ID}-default-rtdb`;
const EMULATOR_START_TIMEOUT_MS = 30 * 1000;

interface Phone {
  sync: GameSync;
  auth: Auth;
  database: Database;
}

const apps: FirebaseApp[] = [];

const secureRandomBytes = (count: number) => crypto.getRandomValues(new Uint8Array(count));

/** Each phone has its own connection and player, like a real one. */
async function startPhone({ user, randomBytes = secureRandomBytes }: {
  user?: User | null;
  randomBytes?: (count: number) => Uint8Array;
} = {}): Promise<Phone> {
  const app = initializeApp(
    {
      apiKey: 'demo',
      projectId: PROJECT_ID,
      databaseURL: `https://${NAMESPACE}.firebaseio.com`,
    },
    `phone-${apps.length}`,
  );
  apps.push(app);
  const auth = initializeAuth(app, { persistence: inMemoryPersistence });
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  if (user) await auth.updateCurrentUser(user);
  const database = getDatabase(app);
  connectDatabaseEmulator(database, '127.0.0.1', 9000);
  return { sync: createFirebaseGameSync({ auth, database, randomBytes }), auth, database };
}

/** Writes past the security rules, using the emulator's admin access. */
async function writeAsAdmin(path: string, value: unknown) {
  const response = await fetch(`http://127.0.0.1:9000/${path}.json?ns=${NAMESPACE}`, {
    method: 'PUT',
    headers: { Authorization: 'Bearer owner' },
    body: JSON.stringify(value),
  });
  expect(response.ok).toBe(true);
}

async function deletePlayer(id: string) {
  const response = await fetch(
    `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts:delete`,
    {
      method: 'POST',
      headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
      body: JSON.stringify({ localId: id }),
    },
  );
  expect(response.ok).toBe(true);
}

/** Makes the next use of the token refresh it, which otherwise happens after an hour. */
function expireToken(auth: Auth) {
  const user = auth.currentUser as unknown as { stsTokenManager: { expirationTime: number } };
  user.stsTokenManager.expirationTime = 0;
}

const expireGame = (code: string) => writeAsAdmin(`games/${code}/expiresAt`, Date.now() - 1000);

/** Resolves with the first version of the game that matches. */
function gameWhere(
  { sync }: Pick<Phone, 'sync'>,
  code: string,
  matches: (game: Game) => boolean,
): Promise<Game> {
  return new Promise((resolve, reject) => {
    const stop = sync.watchGame(
      code,
      (game) => {
        if (!game || !matches(game)) return;
        queueMicrotask(() => stop());
        resolve(game);
      },
      reject,
    );
  });
}

const failOnError = (error: Error) => {
  throw error;
};

const currentGame = (phone: Pick<Phone, 'sync'>, code: string) => gameWhere(phone, code, () => true);

beforeAll(async () => {
  // The SDK warns about every denied write, which some of these tests expect.
  setLogLevel('silent');
  // The first connection to a newly started emulator can take several seconds.
  await (await startPhone()).sync.createGame('Warm-up', 4);
}, EMULATOR_START_TIMEOUT_MS);

afterEach(() => writeAsAdmin('games', null));
afterAll(() =>
  Promise.all(
    apps.map(async (app) => {
      // Signing out stops the token refresh timer, which would keep Jest running.
      await getAuth(app).signOut();
      await deleteApp(app);
    }),
  ),
);

describe('createGame', () => {
  it('creates a game with the creator in the first seat', async () => {
    const anna = await startPhone();
    const code = await anna.sync.createGame('Anna', 4);

    expect(parseGameCode(code)).toBe(code);
    const game = await currentGame(anna, code);
    expect(game).toMatchObject({
      code,
      seats: [{ id: await anna.sync.signIn(), name: 'Anna' }, null, null, null],
      life: [STARTING_LIFE, STARTING_LIFE, STARTING_LIFE, STARTING_LIFE],
    });
    expect(Math.abs(game.expiresAt - game.createdAt - GAME_DURATION_MS)).toBeLessThan(5000);
  });

  it.each(PLAYER_COUNTS)('creates a game with %d seats', async (playerCount) => {
    const anna = await startPhone();
    const code = await anna.sync.createGame('Anna', playerCount);
    const game = await currentGame(anna, code);
    expect(game.seats).toHaveLength(playerCount);
    expect(game.life).toEqual(Array(playerCount).fill(STARTING_LIFE));
  });

  it('picks a new code when the first one is taken', async () => {
    const bytes = [...Array(6).fill(0), ...Array(6).fill(0), ...Array(6).fill(1)];
    const randomBytes = (count: number) => Uint8Array.from(bytes.splice(0, count));
    const phone = await startPhone({ randomBytes });

    expect(await phone.sync.createGame('Anna', 4)).toBe(GAME_CODE_ALPHABET[0].repeat(6));
    expect(await phone.sync.createGame('Anna', 4)).toBe(GAME_CODE_ALPHABET[1].repeat(6));
  });
});

describe('findOwnSeat', () => {
  it('returns null while there is a seat to claim, and then the claimed seat', async () => {
    const anna = await startPhone();
    const bo = await startPhone();
    const code = await anna.sync.createGame('Anna', 3);

    expect(await anna.sync.findOwnSeat(code)).toBe(0);
    expect(await bo.sync.findOwnSeat(code)).toBeNull();
    await bo.sync.claimSeat(code, 2, 'Bo');
    expect(await bo.sync.findOwnSeat(code)).toBe(2);
  });

  it('refuses a full game, except for its own players', async () => {
    const [anna, bo, cy] = await Promise.all([startPhone(), startPhone(), startPhone()]);
    const code = await anna.sync.createGame('Anna', 2);
    await bo.sync.claimSeat(code, 1, 'Bo');

    await expect(cy.sync.findOwnSeat(code)).rejects.toMatchObject({ reason: 'gameFull' });
    expect(await bo.sync.findOwnSeat(code)).toBe(1);
  });

  it('refuses unknown and expired games', async () => {
    const anna = await startPhone();
    const bo = await startPhone();
    await expect(bo.sync.findOwnSeat('ZZZZZZ')).rejects.toMatchObject({ reason: 'gameNotFound' });

    const code = await anna.sync.createGame('Anna', 4);
    await expireGame(code);
    await expect(bo.sync.findOwnSeat(code)).rejects.toMatchObject({ reason: 'gameNotFound' });
  });

  it('gives a returning player the same seat and the current totals', async () => {
    const anna = await startPhone();
    const bo = await startPhone();
    const code = await anna.sync.createGame('Anna', 6);
    await bo.sync.claimSeat(code, 4, 'Bo');
    goOffline(bo.database);
    await anna.sync.changeLife(code, 4, -7);

    const restarted = await startPhone({ user: bo.auth.currentUser });
    expect(await restarted.sync.findOwnSeat(code)).toBe(4);
    expect((await currentGame(restarted, code)).life[4]).toBe(STARTING_LIFE - 7);
  });
});

describe('claimSeat', () => {
  it('takes the chosen seat while the game and connection are being watched', async () => {
    const anna = await startPhone();
    const bo = await startPhone();
    const code = await anna.sync.createGame('Anna', 4);
    await new Promise<void>((resolve) => {
      bo.sync.watchConnection((isConnected) => isConnected && resolve());
    });
    await bo.sync.signIn();
    const stop = bo.sync.watchGame(code, () => {}, failOnError);
    await currentGame(bo, code);

    await bo.sync.claimSeat(code, 3, 'Bo');
    const { seats } = await currentGame(anna, code);
    expect(seats.map((player) => player?.name)).toEqual(['Anna', undefined, undefined, 'Bo']);
    stop();
  });

  it('gives a contested seat to one player and never shows the others as seated', async () => {
    const [anna, ...others] = await Promise.all(Array.from({ length: 5 }, () => startPhone()));
    const code = await anna.sync.createGame('Anna', 6);
    const seenNames = await Promise.all(
      others.map(async (phone) => {
        await phone.sync.signIn();
        const names = new Set<string>();
        phone.sync.watchGame(
          code,
          (game) => game?.seats[1] && names.add(game.seats[1].name),
          failOnError,
        );
        await currentGame(phone, code);
        return names;
      }),
    );

    const results = await Promise.allSettled(
      others.map(({ sync }, index) => sync.claimSeat(code, 1, `Player ${index}`)),
    );

    const refused = results.filter((result) => result.status === 'rejected');
    expect(refused).toHaveLength(3);
    for (const { reason } of refused) expect(reason).toMatchObject({ reason: 'seatTaken' });
    const winner = `Player ${results.findIndex((result) => result.status === 'fulfilled')}`;
    for (const names of seenNames) expect([...names]).toEqual([winner]);
  });

  it('keeps the seat and name of a player who already has one', async () => {
    const anna = await startPhone();
    const bo = await startPhone();
    const code = await anna.sync.createGame('Anna', 4);
    await bo.sync.claimSeat(code, 1, 'Bo');
    await bo.sync.claimSeat(code, 2, 'New name');

    const { seats } = await currentGame(anna, code);
    expect(seats[1]).toEqual({ id: await bo.sync.signIn(), name: 'Bo' });
    expect(seats[2]).toBeNull();
  });

  it('refuses a game that has expired', async () => {
    const anna = await startPhone();
    const bo = await startPhone();
    const code = await anna.sync.createGame('Anna', 4);
    await expireGame(code);
    await expect(bo.sync.claimSeat(code, 1, 'Bo')).rejects.toMatchObject({
      reason: 'gameNotFound',
    });
  });
});

describe('changeLife', () => {
  it('counts every change from several phones at once', async () => {
    const anna = await startPhone();
    const bo = await startPhone();
    const code = await anna.sync.createGame('Anna', 4);
    await bo.sync.claimSeat(code, 1, 'Bo');

    await Promise.all(
      Array.from({ length: 10 }).flatMap(() => [
        anna.sync.changeLife(code, 0, -1),
        bo.sync.changeLife(code, 0, -5),
        bo.sync.changeLife(code, 0, 2),
      ]),
    );

    const expected = STARTING_LIFE - 40;
    await gameWhere(anna, code, (game) => game.life[0] === expected);
    await gameWhere(bo, code, (game) => game.life[0] === expected);
  });

  it('shows changes at once while offline and sends them on reconnect', async () => {
    const anna = await startPhone();
    const bo = await startPhone();
    const code = await anna.sync.createGame('Anna', 4);
    await bo.sync.claimSeat(code, 1, 'Bo');

    let shown: number | undefined;
    const stop = anna.sync.watchGame(code, (game) => (shown = game?.life[0]), failOnError);
    await gameWhere(anna, code, () => true);
    goOffline(anna.database);
    const changes = [anna.sync.changeLife(code, 0, -1), anna.sync.changeLife(code, 0, -1)];
    expect(shown).toBe(STARTING_LIFE - 2);

    await bo.sync.changeLife(code, 0, -10);
    goOnline(anna.database);
    await Promise.all(changes);

    await gameWhere(bo, code, (game) => game.life[0] === STARTING_LIFE - 12);
    expect(shown).toBe(STARTING_LIFE - 12);
    stop();
  });

  it('rolls back a change that is refused', async () => {
    const anna = await startPhone();
    const outsider = await startPhone();
    const code = await anna.sync.createGame('Anna', 4);
    await outsider.sync.signIn();

    let shown: number | undefined;
    const stop = outsider.sync.watchGame(code, (game) => (shown = game?.life[0]), failOnError);
    await gameWhere(outsider, code, () => true);
    const change = outsider.sync.changeLife(code, 0, -1);
    expect(shown).toBe(STARTING_LIFE - 1);
    await expect(change).rejects.toThrow();
    expect(shown).toBe(STARTING_LIFE);
    stop();
  });
});

describe('takeCommanderDamage', () => {
  it('starts at zero and keeps life and damage together, also while offline', async () => {
    const anna = await startPhone();
    const bo = await startPhone();
    const code = await anna.sync.createGame('Anna', 3);
    await bo.sync.claimSeat(code, 2, 'Bo');
    const none = [0, 0, 0];
    expect((await currentGame(bo, code)).commanderDamage).toEqual([none, none, none]);

    let shown: Game | null = null;
    const stop = bo.sync.watchGame(code, (game) => (shown = game), failOnError);
    await currentGame(bo, code);
    goOffline(bo.database);
    const seats = { own: 2, attacker: 0 };
    const changes = [
      bo.sync.takeCommanderDamage(code, seats, 1),
      bo.sync.takeCommanderDamage(code, seats, 1),
      bo.sync.takeCommanderDamage(code, seats, -1),
    ];
    expect(shown).toMatchObject({ life: [40, 40, 39], commanderDamage: [none, none, [1, 0, 0]] });

    await anna.sync.changeLife(code, 2, -5);
    goOnline(bo.database);
    await Promise.all(changes);
    const game = await gameWhere(anna, code, ({ life }) => life[2] === STARTING_LIFE - 6);
    expect(game.commanderDamage).toEqual([none, none, [1, 0, 0]]);
    stop();
  });
});

describe('rematch and starting player', () => {
  it('resets the totals for everyone in one change and keeps the players', async () => {
    const anna = await startPhone();
    const bo = await startPhone();
    const code = await anna.sync.createGame('Anna', 3);
    await bo.sync.claimSeat(code, 1, 'Bo');
    await bo.sync.takeCommanderDamage(code, { own: 1, attacker: 0 }, 7);
    await anna.sync.setStartingPlayer(code, 1);
    const before = await gameWhere(bo, code, (game) => game.startingPlayer !== null);
    expect(before).toMatchObject({ life: [40, 33, 40], round: 0, startingPlayer: { seat: 1 } });

    const seen: Game[] = [];
    const stop = bo.sync.watchGame(code, (game) => game && seen.push(game), failOnError);
    await currentGame(bo, code);
    await anna.sync.startRematch(code, 3);
    await gameWhere(bo, code, (game) => game.round === 1);

    expect(new Set(seen.map((game) => `${game.round}: ${game.life}`))).toEqual(
      new Set(['0: 40,33,40', '1: 40,40,40']),
    );
    expect(seen.at(-1)).toMatchObject({
      seats: before.seats,
      commanderDamage: [[0, 0, 0], [0, 0, 0], [0, 0, 0]],
      startingPlayer: null,
    });
    stop();

    await bo.sync.changeLife(code, 1, -1);
    await gameWhere(anna, code, (game) => game.life[1] === STARTING_LIFE - 1);
  });

  it('refuses a rematch from anyone but the creator', async () => {
    const anna = await startPhone();
    const bo = await startPhone();
    const code = await anna.sync.createGame('Anna', 2);
    await bo.sync.claimSeat(code, 1, 'Bo');
    await expect(bo.sync.startRematch(code, 2)).rejects.toThrow();
  });
});

describe('watching', () => {
  it('reports a missing game as null and an expired game as an error', async () => {
    const { sync } = await startPhone();
    await sync.signIn();
    await new Promise<void>((resolve, reject) => {
      sync.watchGame('ZZZZZZ', (game) => (game === null ? resolve() : reject()), reject);
    });

    const code = await sync.createGame('Anna', 4);
    await expireGame(code);
    await expect(currentGame(await startPhone(), code)).rejects.toThrow();
  });

  it('reports a game as missing if it is removed while a change waits to be sent', async () => {
    const { sync, database } = await startPhone();
    const code = await sync.createGame('Anna', 4);
    const seen: (Game | null)[] = [];
    const stop = sync.watchGame(code, (game) => seen.push(game), failOnError);
    await currentGame({ sync }, code);

    goOffline(database);
    const change = sync.changeLife(code, 0, -1);
    await writeAsAdmin(`games/${code}`, null);
    goOnline(database);

    await expect(change).rejects.toThrow();
    expect(seen.at(-1)).toBeNull();
    stop();
  });

  it('reports when the connection is lost and restored', async () => {
    const { sync, database } = await startPhone();
    const seen: boolean[] = [];
    await new Promise<void>((resolve) => {
      sync.watchConnection((isConnected) => {
        if (seen.at(-1) !== isConnected) seen.push(isConnected);
        if (seen.length === 2) goOffline(database);
        if (seen.length === 3) goOnline(database);
        if (seen.length === 4) resolve();
      });
    });
    expect(seen).toEqual([false, true, false, true]);
  });
});

describe('removeExpiredGame', () => {
  it('removes expired games but leaves active ones', async () => {
    const anna = await startPhone();
    const code = await anna.sync.createGame('Anna', 4);
    await anna.sync.removeExpiredGame(code);
    expect(await currentGame(anna, code)).not.toBeNull();

    await expireGame(code);
    await anna.sync.removeExpiredGame(code);
    const response = await fetch(`http://127.0.0.1:9000/games/${code}.json?ns=${NAMESPACE}`, {
      headers: { Authorization: 'Bearer owner' },
    });
    expect(await response.json()).toBeNull();
  });
});

describe('signIn', () => {
  it('creates one player even when called twice at once', async () => {
    const { sync } = await startPhone();
    const [first, second] = await Promise.all([sync.signIn(), sync.signIn()]);
    expect(first).toBe(second);
    expect(await sync.signIn()).toBe(first);
  });

  it('gives the phone a new player if its old one no longer exists', async () => {
    const { sync, auth } = await startPhone();
    const oldId = await sync.signIn();
    await deletePlayer(oldId);
    expireToken(auth);

    const code = await sync.createGame('Anna', 4);
    const newId = await sync.signIn();
    expect(newId).not.toBe(oldId);
    expect((await currentGame({ sync }, code)).seats[0]?.id).toBe(newId);
  });

  it('keeps the player when the token cannot be renewed because the phone is offline', async () => {
    const { sync, auth } = await startPhone();
    const id = await sync.signIn();
    const renewal = jest
      .spyOn(auth.currentUser as User, 'getIdToken')
      .mockRejectedValue(Object.assign(new Error(), { code: 'auth/network-request-failed' }));
    expect(await sync.signIn()).toBe(id);
    expect(renewal).toHaveBeenCalled();
  });

  it('keeps the player when only the token has expired', async () => {
    const { sync, auth } = await startPhone();
    const id = await sync.signIn();
    expireToken(auth);
    expect(await sync.signIn()).toBe(id);
  });
});
