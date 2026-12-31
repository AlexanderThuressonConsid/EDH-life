import { STARTING_LIFE } from './constants';
import type { Game } from './types';

/** Changes to the same player with a shorter pause than this are shown as one. */
export const MERGE_WINDOW_MS = 3000;

export interface HistoryEntry {
  seat: number;
  lifeChange: number;
  /** The total after the change. */
  life: number;
  /** Commander damage taken, by the seat whose commander dealt it. Negative when undone. */
  commanderDamage: number[];
  startedAt: number;
  changedAt: number;
}

export interface History {
  /** Together these tell which game it is, as codes can be reused and rematches start afresh. */
  createdAt: number;
  round: number;
  /** The totals already accounted for. Only used to find what has changed, never shown. */
  life: number[];
  commanderDamage: number[][];
  /** Oldest first. */
  entries: HistoryEntry[];
}

type Totals = Pick<Game, 'createdAt' | 'round' | 'life' | 'commanderDamage'>;

const startHistory = ({ createdAt, round, life }: Totals): History => ({
  createdAt,
  round,
  life: life.map(() => STARTING_LIFE),
  commanderDamage: life.map(() => life.map(() => 0)),
  entries: [],
});

/** Adds what has changed since last time. Returns the same history if nothing has. */
export function recordChanges(history: History | null, game: Totals, now: number): History {
  const isSameGame = history?.createdAt === game.createdAt && history.round === game.round;
  const before = isSameGame ? history : startHistory(game);

  const entries = game.life.reduce((soFar, life, seat) => {
    const lifeChange = life - before.life[seat];
    const damage = game.commanderDamage[seat].map(
      (total, attacker) => total - before.commanderDamage[seat][attacker],
    );
    if (lifeChange === 0 && damage.every((amount) => amount === 0)) return soFar;
    return addEntry(soFar, {
      seat,
      lifeChange,
      life,
      commanderDamage: damage,
      startedAt: now,
      changedAt: now,
    });
  }, before.entries);

  if (entries === before.entries) return before;
  return { ...before, life: game.life, commanderDamage: game.commanderDamage, entries };
}

function addEntry(entries: HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  const index = entries.map(({ seat }) => seat).lastIndexOf(entry.seat);
  const latest = entries[index];
  if (!latest || entry.changedAt - latest.changedAt > MERGE_WINDOW_MS) return [...entries, entry];

  const merged: HistoryEntry = {
    ...entry,
    lifeChange: latest.lifeChange + entry.lifeChange,
    commanderDamage: entry.commanderDamage.map(
      (amount, attacker) => amount + latest.commanderDamage[attacker],
    ),
    startedAt: latest.startedAt,
  };
  // A mistake that was corrected at once is not worth showing.
  const isUndone =
    merged.lifeChange === 0 && merged.commanderDamage.every((amount) => amount === 0);
  return entries.flatMap((other, i) => (i !== index ? [other] : isUndone ? [] : [merged]));
}
