export const SEAT_INDEXES = [0, 1, 2, 3] as const;

export const STARTING_LIFE = 40;
export const MIN_LIFE = -999;
export const MAX_LIFE = 999;

export const GAME_DURATION_MS = 24 * 60 * 60 * 1000;

export const MAX_PLAYER_NAME_LENGTH = 20;

export const GAME_CODE_LENGTH = 6;
// Leaves out 0/O and 1/I/L, which are easy to mix up when read aloud or typed.
export const GAME_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

export const SMALL_LIFE_STEP = 1;
export const LARGE_LIFE_STEP = 5;
