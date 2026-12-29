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
import { GAME_CODE_ALPHABET, GAME_DURATION_MS, STARTING_LIFE } from '@/game/constants';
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
  await (await startPhone()).sync.createGame('Warm-up');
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
    const code = await anna.sync.createGame('Anna');

    expect(parseGameCode(code)).toBe(code);
    const game = await currentGame(anna, code);
    expect(game).toMatchObject({
      code,
      seats: { 0: { id: await anna.sync.signIn(), name: 'Anna' }, 1: null, 2: null, 3: null },
      life: { 0: STARTING_LIFE, 1: STARTING_LIFE, 2: STARTING_LIFE, 3: STARTING_LIFE },
    });
    expect(Math.abs(game.expiresAt - game.createdAt - GAME_DURATION_MS)).toBeLessThan(5000);
  });

  it('picks a new code when the first one is taken', async () => {
    const bytes = [...Array(6).fill(0), ...Array(6).fill(0), ...Array(6).fill(1)];
    const randomBytes = (count: number) => Uint8Array.from(bytes.splice(0, count));
    const phone = await startPhone({ randomBytes });

    expect(await phone.sync.createGame('Anna')).toBe(GAME_CODE_ALPHABET[0].repeat(6));
    expect(await phone.sync.createGame('Anna')).toBe(GAME_CODE_ALPHABET[1].repeat(6));
  });
});

describe('joinGame', () => {
  it('works while something else is watching the connection', async () => {
    const anna = await startPhone();
    const bo = await startPhone();
    const code = await anna.sync.createGame('Anna');
    await new Promise<void>((resolve) => {
      bo.sync.watchConnection((isConnected) => isConnected && resolve());
    });

    await bo.sync.joinGame(code, 'Bo');
    expect((await currentGame(anna, code)).seats[1]?.name).toBe('Bo');
  });

  it('gives players who join at the same time separate seats, and refuses a fifth', async () => {
    const [anna, ...others] = await Promise.all(Array.from({ length: 5 }, () => startPhone()));
    const code = await anna.sync.createGame('Anna');

    const results = await Promise.allSettled(
      others.map(({ sync }, index) => sync.joinGame(code, `Player ${index}`)),
    );

    const refused = results.filter((result) => result.status === 'rejected');
    expect(refused).toHaveLength(1);
    expect(refused[0].reason).toMatchObject({ reason: 'gameFull' });
    const { seats } = await currentGame(anna, code);
    expect(new Set(Object.values(seats).map((player) => player?.id)).size).toBe(4);
    expect(Object.values(seats)).not.toContain(null);
  });

  it('refuses unknown and expired games', async () => {
    const anna = await startPhone();
    const bo = await startPhone();
    await expect(bo.sync.joinGame('ZZZZZZ', 'Bo')).rejects.toMatchObject({
      reason: 'gameNotFound',
    });

    const code = await anna.sync.createGame('Anna');
    await expireGame(code);
    await expect(bo.sync.joinGame(code, 'Bo')).rejects.toMatchObject({ reason: 'gameNotFound' });
  });

  it('gives a returning player the same seat and the current totals', async () => {
    const anna = await startPhone();
    const bo = await startPhone();
    const code = await anna.sync.createGame('Anna');
    await bo.sync.joinGame(code, 'Bo');
    goOffline(bo.database);
    await anna.sync.changeLife(code, 1, -7);

    const restarted = await startPhone({ user: bo.auth.currentUser });
    await restarted.sync.joinGame(code, 'New name');

    const game = await currentGame(restarted, code);
    expect(game.seats[1]).toEqual({ id: await bo.sync.signIn(), name: 'Bo' });
    expect(game.seats[2]).toBeNull();
    expect(game.life[1]).toBe(STARTING_LIFE - 7);
  });
});

describe('changeLife', () => {
  it('counts every change from several phones at once', async () => {
    const anna = await startPhone();
    const bo = await startPhone();
    const code = await anna.sync.createGame('Anna');
    await bo.sync.joinGame(code, 'Bo');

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
    const code = await anna.sync.createGame('Anna');
    await bo.sync.joinGame(code, 'Bo');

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
    const code = await anna.sync.createGame('Anna');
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

describe('watching', () => {
  it('reports a missing game as null and an expired game as an error', async () => {
    const { sync } = await startPhone();
    await sync.signIn();
    await new Promise<void>((resolve, reject) => {
      sync.watchGame('ZZZZZZ', (game) => (game === null ? resolve() : reject()), reject);
    });

    const code = await sync.createGame('Anna');
    await expireGame(code);
    await expect(currentGame(await startPhone(), code)).rejects.toThrow();
  });

  it('reports a game as missing if it is removed while a change waits to be sent', async () => {
    const { sync, database } = await startPhone();
    const code = await sync.createGame('Anna');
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
    const code = await anna.sync.createGame('Anna');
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
});
