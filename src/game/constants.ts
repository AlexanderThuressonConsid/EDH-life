export const PLAYER_COUNTS = [2, 3, 4, 5, 6] as const;
export const DEFAULT_PLAYER_COUNT = 4;
/** The creator always gets the first seat. */
export const CREATOR_SEAT = 0;

export const STARTING_LIFE = 40;
export const MIN_LIFE = -999;
export const MAX_LIFE = 999;

export const MAX_COMMANDER_DAMAGE = 999;
/** A player who has taken this much from one commander loses the game. */
export const LETHAL_COMMANDER_DAMAGE = 21;

export const GAME_DURATION_MS = 24 * 60 * 60 * 1000;

export const MAX_PLAYER_NAME_LENGTH = 20;

export const GAME_CODE_LENGTH = 6;
// Leaves out 0/O and 1/I/L, which are easy to mix up when read aloud or typed.
export const GAME_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/** How long a button is pressed before it counts as held. Shorter would make slow taps count twice. */
export const HOLD_DELAY_MS = 400;
/** How often life changes while a button is held. */
export const HOLD_REPEAT_MS = 125;
