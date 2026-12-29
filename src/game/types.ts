import type { PLAYER_COUNTS } from './constants';

export type PlayerCount = (typeof PLAYER_COUNTS)[number];

export interface Player {
  id: string;
  name: string;
}

export interface Game {
  code: string;
  /** Milliseconds since the Unix epoch. */
  createdAt: number;
  /** Milliseconds since the Unix epoch. */
  expiresAt: number;
  /** One entry per seat, which is null until a player claims it. */
  seats: (Player | null)[];
  /** One entry per seat, in the same order. */
  life: number[];
  /** Damage taken, by the seat that took it and then the seat whose commander dealt it. */
  commanderDamage: number[][];
  /** Goes up by one with every rematch. */
  round: number;
  /** The latest random pick of who goes first. The time only tells one pick from another. */
  startingPlayer: { seat: number; rolledAt: number } | null;
}
