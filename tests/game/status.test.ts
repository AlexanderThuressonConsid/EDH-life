import { findStartingSeat, isOut, pickRandomSeat } from '@/game/status';

import { exampleGame } from '../ui/fakes';

describe('isOut', () => {
  it.each([
    [1, false],
    [0, true],
    [-3, true],
  ])('with %d life is %p', (life, expected) => {
    expect(isOut({ ...exampleGame, life: [40, life, 40, 40] }, 1)).toBe(expected);
  });

  it('counts 21 damage from one commander, but not from several together', () => {
    const withDamage = (taken: number[]) => ({
      ...exampleGame,
      commanderDamage: [taken, ...exampleGame.commanderDamage.slice(1)],
    });
    expect(isOut(withDamage([0, 21, 0, 0]), 0)).toBe(true);
    expect(isOut(withDamage([0, 20, 20, 0]), 0)).toBe(false);
  });
});

describe('findStartingSeat', () => {
  const game = { ...exampleGame, startingPlayer: { seat: 1, rolledAt: 1 } };

  it('returns the chosen seat until a life total has changed', () => {
    expect(findStartingSeat({ ...game, life: [40, 40, 40, 40] })).toBe(1);
    expect(findStartingSeat({ ...game, life: [40, 39, 40, 40] })).toBeNull();
  });

  it('returns null when nobody has been chosen', () => {
    expect(findStartingSeat({ ...exampleGame, life: [40, 40, 40, 40] })).toBeNull();
  });
});

describe('pickRandomSeat', () => {
  it('can pick every player, but never an open seat', () => {
    const player = { id: 'x', name: 'X' };
    const seats = [player, null, player, null, player];
    const picks = [0, 0.4, 0.999].map((value) => pickRandomSeat({ seats }, () => value));
    expect(picks).toEqual([0, 2, 4]);
  });
});
