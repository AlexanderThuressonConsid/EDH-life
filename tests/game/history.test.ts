import { MERGE_WINDOW_MS, recordChanges, type History } from '@/game/history';

import { noCommanderDamage } from '../ui/fakes';

const game = (life: number[], commanderDamage = noCommanderDamage(2), round = 0) => ({
  createdAt: 1,
  round,
  life,
  commanderDamage,
});
const summary = (history: History) =>
  history.entries.map(({ seat, lifeChange, life }) => [seat, lifeChange, life]);

describe('recordChanges', () => {
  it('starts empty and returns the same history when nothing has changed', () => {
    const history = recordChanges(null, game([40, 40]), 0);
    expect(history.entries).toEqual([]);
    expect(recordChanges(history, game([40, 40]), 1)).toBe(history);
  });

  it('adds up quick changes, and separates players and later changes', () => {
    let history = recordChanges(null, game([39, 40]), 0);
    history = recordChanges(history, game([39, 42]), 100);
    history = recordChanges(history, game([37, 42]), 200);
    history = recordChanges(history, game([36, 42]), 201 + MERGE_WINDOW_MS);
    expect(summary(history)).toEqual([
      [0, -3, 37],
      [1, 2, 42],
      [0, -1, 36],
    ]);
    expect(history.entries[0]).toMatchObject({ startedAt: 0, changedAt: 200 });
  });

  it('puts commander damage and the life it cost in one entry', () => {
    const damage = [
      [0, 5],
      [0, 0],
    ];
    let history = recordChanges(null, game([40, 40], damage), 0);
    history = recordChanges(history, game([35, 40], damage), 1);
    expect(history.entries).toHaveLength(1);
    expect(history.entries[0]).toMatchObject({ lifeChange: -5, life: 35, commanderDamage: [0, 5] });
  });

  it('leaves out a change that was undone at once', () => {
    let history = recordChanges(null, game([39, 41]), 0);
    history = recordChanges(history, game([40, 41]), 500);
    expect(summary(history)).toEqual([[1, 1, 41]]);
  });

  it('starts afresh with a rematch, and when the code belongs to another game', () => {
    const history = recordChanges(null, game([30, 40]), 0);
    expect(recordChanges(history, game([40, 40], undefined, 1), 1).entries).toEqual([]);
    expect(recordChanges(history, { ...game([40, 40]), createdAt: 2 }, 1).entries).toEqual([]);
  });

  it('catches up on what happened while the phone was away', () => {
    const history = recordChanges(null, game([30, 40]), 0);
    expect(summary(recordChanges(history, game([22, 40]), 60_000))).toEqual([
      [0, -10, 30],
      [0, -8, 22],
    ]);
  });
});
