import { readFileSync } from 'node:fs';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { setLogLevel } from 'firebase/app';
import { get, increment, ref, remove, serverTimestamp, set, update } from 'firebase/database';

import {
  GAME_CODE_ALPHABET,
  GAME_DURATION_MS,
  MAX_LIFE,
  MAX_PLAYER_NAME_LENGTH,
  MIN_LIFE,
  SEAT_INDEXES,
  STARTING_LIFE,
} from '@/game/constants';

const CODE = 'ABC234';
const GAME = `games/${CODE}`;
const MINUTE_MS = 60 * 1000;
const EMULATOR_START_TIMEOUT_MS = 30 * 1000;

let env: RulesTestEnvironment;

beforeAll(async () => {
  // The SDK warns about every denied write, which is what most of these tests expect.
  setLogLevel('silent');
  env = await initializeTestEnvironment({
    projectId: 'demo-edh-life',
    database: { rules: readFileSync('database.rules.json', 'utf8') },
  });
  // The first connection to a newly started emulator can take several seconds.
  await env.clearDatabase();
}, EMULATOR_START_TIMEOUT_MS);

beforeEach(() => env.clearDatabase());
afterAll(() => env?.cleanup());

const as = (id: string) => env.authenticatedContext(id).database();
const signedOut = () => env.unauthenticatedContext().database();

const startingLives = () => Object.fromEntries(SEAT_INDEXES.map((seat) => [seat, STARTING_LIFE]));

const newGame = (creator: string, changes: object = {}) => ({
  createdAt: serverTimestamp(),
  expiresAt: Date.now() + GAME_DURATION_MS,
  seats: { 0: { id: creator, name: 'Anna' } },
  life: startingLives(),
  ...changes,
});

/** Stores a game directly, with the given players in the first seats. */
async function seedGame(players: string[], { expired = false } = {}) {
  const createdAt = expired ? Date.now() - GAME_DURATION_MS - MINUTE_MS : Date.now();
  await env.withSecurityRulesDisabled((context) =>
    set(ref(context.database(), GAME), {
      createdAt,
      expiresAt: createdAt + GAME_DURATION_MS,
      seats: Object.fromEntries(players.map((id, seat) => [seat, { id, name: id }])),
      life: startingLives(),
    }),
  );
}

async function readStored(path: string): Promise<unknown> {
  let value: unknown;
  await env.withSecurityRulesDisabled(async (context) => {
    value = (await get(ref(context.database(), path))).val();
  });
  return value;
}

describe('reading', () => {
  beforeEach(() => seedGame(['anna']));

  it('lets a signed-in user read a game by its code', () =>
    assertSucceeds(get(ref(as('bo'), GAME))));

  it('lets a signed-in user see that a code is unused', () =>
    assertSucceeds(get(ref(as('bo'), 'games/ZZZ999'))));

  it('denies signed-out users', () => assertFails(get(ref(signedOut(), GAME))));

  it('denies listing games', async () => {
    await assertFails(get(ref(as('anna'), 'games')));
    await assertFails(get(ref(as('anna'), '/')));
  });

  it('denies reading an expired game', async () => {
    await seedGame(['anna'], { expired: true });
    await assertFails(get(ref(as('anna'), GAME)));
  });
});

describe('creating a game', () => {
  it('lets a signed-in user create a game and take the first seat', () =>
    assertSucceeds(set(ref(as('anna'), GAME), newGame('anna'))));

  it('denies signed-out users', () =>
    assertFails(set(ref(signedOut(), GAME), newGame('anna'))));

  it('denies replacing an active game, even for its creator', async () => {
    await seedGame(['anna']);
    await assertFails(set(ref(as('bo'), GAME), newGame('bo')));
    await assertFails(set(ref(as('anna'), GAME), newGame('anna')));
  });

  it('allows reusing the code of an expired game', async () => {
    await seedGame(['anna'], { expired: true });
    await assertSucceeds(set(ref(as('bo'), GAME), newGame('bo')));
  });

  it('accepts every character that game codes can contain', async () => {
    for (const character of GAME_CODE_ALPHABET) {
      const code = character.repeat(6);
      await assertSucceeds(set(ref(as('anna'), `games/${code}`), newGame('anna')));
    }
  });

  it.each(['ABC23', 'ABC2345', 'abc234', 'ABC230', 'ABC231', 'ABCI23', 'ABCL23', 'ABCO23'])(
    'denies the invalid code %s',
    (code) => assertFails(set(ref(as('anna'), `games/${code}`), newGame('anna'))),
  );

  it.each<[string, () => object]>([
    ['another player in the first seat', () => ({ seats: { 0: { id: 'bo', name: 'Bo' } } })],
    ['no players', () => ({ seats: null })],
    [
      'other seats already taken',
      () => ({ seats: { 0: { id: 'anna', name: 'Anna' }, 1: { id: 'bo', name: 'Bo' } } }),
    ],
    ['the wrong starting life', () => ({ life: { ...startingLives(), 2: STARTING_LIFE + 1 } })],
    ['a missing life total', () => ({ life: { 0: STARTING_LIFE, 1: STARTING_LIFE } })],
    ['a fifth life total', () => ({ life: { ...startingLives(), 4: STARTING_LIFE } })],
    ['a made-up creation time', () => ({ createdAt: Date.now() - MINUTE_MS })],
    ['no expiry', () => ({ expiresAt: null })],
    ['an expiry in the past', () => ({ expiresAt: Date.now() - MINUTE_MS })],
    [
      'an expiry too far ahead',
      () => ({ expiresAt: Date.now() + GAME_DURATION_MS + 5 * MINUTE_MS }),
    ],
    ['extra data', () => ({ email: 'anna@example.com' })],
  ])('denies a game with %s', (_description, changes) =>
    assertFails(set(ref(as('anna'), GAME), newGame('anna', changes()))),
  );
});

describe('removing a game', () => {
  it('denies removing an active game', async () => {
    await seedGame(['anna']);
    await assertFails(remove(ref(as('anna'), GAME)));
  });

  it('allows removing an expired game when signed in', async () => {
    await seedGame(['anna'], { expired: true });
    await assertFails(remove(ref(signedOut(), GAME)));
    await assertSucceeds(remove(ref(as('anna'), GAME)));
  });

  it('denies changing the creation and expiry times', async () => {
    await seedGame(['anna']);
    await assertFails(set(ref(as('anna'), `${GAME}/expiresAt`), Date.now() + MINUTE_MS));
    await assertFails(set(ref(as('anna'), `${GAME}/createdAt`), serverTimestamp()));
  });
});

describe('taking a seat', () => {
  const bo = { id: 'bo', name: 'Bo' };

  it('lets players fill the free seats', async () => {
    await seedGame(['anna']);
    await assertSucceeds(set(ref(as('bo'), `${GAME}/seats/1`), bo));
    await assertSucceeds(set(ref(as('cy'), `${GAME}/seats/2`), { id: 'cy', name: 'Cy' }));
    await assertSucceeds(set(ref(as('di'), `${GAME}/seats/3`), { id: 'di', name: 'Di' }));
  });

  it('denies a fifth player', async () => {
    await seedGame(['anna', 'cy', 'di', 'eli']);
    for (const seat of [0, 1, 2, 3, 4]) {
      await assertFails(set(ref(as('bo'), `${GAME}/seats/${seat}`), bo));
    }
  });

  it('gives a contested seat to only one player', async () => {
    await seedGame(['anna']);
    const results = await Promise.allSettled([
      set(ref(as('bo'), `${GAME}/seats/1`), bo),
      set(ref(as('cy'), `${GAME}/seats/1`), { id: 'cy', name: 'Cy' }),
    ]);
    expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
  });

  it('denies taking a second seat', async () => {
    await seedGame(['anna']);
    await assertFails(set(ref(as('anna'), `${GAME}/seats/1`), { id: 'anna', name: 'Anna' }));
    await assertFails(update(ref(as('bo'), `${GAME}/seats`), { 1: bo, 2: bo }));
  });

  it('denies seating someone else', async () => {
    await seedGame(['anna']);
    await assertFails(set(ref(as('cy'), `${GAME}/seats/1`), bo));
    await assertFails(set(ref(signedOut(), `${GAME}/seats/1`), bo));
  });

  it('denies changing or removing a taken seat', async () => {
    await seedGame(['anna', 'bo']);
    await assertFails(set(ref(as('bo'), `${GAME}/seats/0`), bo));
    await assertFails(remove(ref(as('bo'), `${GAME}/seats/0`)));
    await assertFails(remove(ref(as('bo'), `${GAME}/seats/1`)));
    await assertFails(set(ref(as('bo'), `${GAME}/seats/0/name`), 'Bo'));
  });

  it('denies joining a missing or expired game', async () => {
    await assertFails(set(ref(as('bo'), `${GAME}/seats/1`), bo));
    await seedGame(['anna'], { expired: true });
    await assertFails(set(ref(as('bo'), `${GAME}/seats/1`), bo));
  });

  it('accepts names up to the maximum length', async () => {
    await seedGame(['anna']);
    const name = 'Å'.repeat(MAX_PLAYER_NAME_LENGTH);
    await assertSucceeds(set(ref(as('bo'), `${GAME}/seats/1`), { id: 'bo', name }));
  });

  it.each<[string, object]>([
    ['no name', { id: 'bo' }],
    ['an empty name', { id: 'bo', name: '' }],
    ['a blank name', { id: 'bo', name: '  ' }],
    ['a name with outer spaces', { id: 'bo', name: ' Bo' }],
    ['a name that is too long', { id: 'bo', name: 'a'.repeat(MAX_PLAYER_NAME_LENGTH + 1) }],
    ['a name that is not text', { id: 'bo', name: 5 }],
    ['extra data', { id: 'bo', name: 'Bo', email: 'bo@example.com' }],
  ])('denies a seat with %s', async (_description, seat) => {
    await seedGame(['anna']);
    await assertFails(set(ref(as('bo'), `${GAME}/seats/1`), seat));
  });

  it('denies claiming a seat by writing only its id', async () => {
    await seedGame(['anna']);
    await assertFails(set(ref(as('bo'), `${GAME}/seats/1/id`), 'bo'));
  });
});

describe('changing life', () => {
  it('lets a seated player change any seated player', async () => {
    await seedGame(['anna', 'bo']);
    await assertSucceeds(set(ref(as('bo'), `${GAME}/life/0`), increment(-1)));
    await assertSucceeds(set(ref(as('bo'), `${GAME}/life/1`), increment(5)));
    expect(await readStored(`${GAME}/life`)).toEqual([39, 45, 40, 40]);
  });

  it('counts every change when players tap at the same time', async () => {
    await seedGame(['anna', 'bo']);
    const anna = as('anna');
    const bo = as('bo');
    await Promise.all(
      Array.from({ length: 10 }).flatMap(() => [
        set(ref(anna, `${GAME}/life/0`), increment(-1)),
        set(ref(bo, `${GAME}/life/0`), increment(-2)),
      ]),
    );
    expect(await readStored(`${GAME}/life/0`)).toBe(STARTING_LIFE - 30);
  });

  it('denies users without a seat', async () => {
    await seedGame(['anna']);
    await assertFails(set(ref(as('bo'), `${GAME}/life/0`), increment(-1)));
    await assertFails(set(ref(signedOut(), `${GAME}/life/0`), increment(-1)));
  });

  it('denies changing the life of an empty seat', async () => {
    await seedGame(['anna']);
    await assertFails(set(ref(as('anna'), `${GAME}/life/1`), increment(-1)));
  });

  it('denies changes in an expired game', async () => {
    await seedGame(['anna'], { expired: true });
    await assertFails(set(ref(as('anna'), `${GAME}/life/0`), increment(-1)));
  });

  it('accepts the lowest and highest totals but nothing beyond them', async () => {
    await seedGame(['anna']);
    const life = ref(as('anna'), `${GAME}/life/0`);
    await assertSucceeds(set(life, MIN_LIFE));
    await assertFails(set(life, increment(-1)));
    await assertSucceeds(set(life, MAX_LIFE));
    await assertFails(set(life, increment(1)));
  });

  it.each([[1.5], ['40'], [true], [{ total: 40 }], [null]])('denies the value %p', async (value) => {
    await seedGame(['anna']);
    await assertFails(set(ref(as('anna'), `${GAME}/life/0`), value));
  });
});
