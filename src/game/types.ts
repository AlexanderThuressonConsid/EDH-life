import type { SEAT_INDEXES } from './constants';

export type SeatIndex = (typeof SEAT_INDEXES)[number];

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
  seats: Record<SeatIndex, Player | null>;
  life: Record<SeatIndex, number>;
}
