import { LETHAL_COMMANDER_DAMAGE, STARTING_LIFE } from './constants';
import type { Game } from './types';

/** Whether the player would normally have lost. Some cards let them keep playing anyway. */
export function isOut({ life, commanderDamage }: Game, seat: number): boolean {
  return (
    life[seat] <= 0 || commanderDamage[seat].some((damage) => damage >= LETHAL_COMMANDER_DAMAGE)
  );
}

/** Returns the seat that goes first, until the first life total has changed. */
export function findStartingSeat({ life, startingPlayer }: Game): number | null {
  const hasBegun = life.some((total) => total !== STARTING_LIFE);
  return startingPlayer && !hasBegun ? startingPlayer.seat : null;
}

/** Returns the seat of a random player. */
export function pickRandomSeat({ seats }: Pick<Game, 'seats'>, random = Math.random): number {
  const taken = seats.flatMap((player, seat) => (player ? [seat] : []));
  return taken[Math.floor(random() * taken.length)];
}
