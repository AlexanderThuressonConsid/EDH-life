import { rollDie, type Die } from '@/game/dice';

const allRolls = (die: Die) =>
  Array.from({ length: 6 }, (_, side) => rollDie(die, () => (side + 0.5) / 6));

describe('rollDie', () => {
  it('gives each number on a d6 the same chance', () => {
    expect(allRolls('d6')).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('gives planeswalk and chaos one side each on the planechase die', () => {
    expect(allRolls('planechase').sort()).toEqual([
      'blank',
      'blank',
      'blank',
      'blank',
      'chaos',
      'planeswalk',
    ]);
  });

  it('stays on the die for the highest random value', () => {
    expect(rollDie('d6', () => 0.999999)).toBe(6);
  });
});
