import type { Game } from './types';

/** Returns the player's seat number, counted from 0, or null if they have none. */
export function findSeat({ seats }: Pick<Game, 'seats'>, playerId: string): number | null {
  const seat = seats.findIndex((player) => player?.id === playerId);
  return seat === -1 ? null : seat;
}
