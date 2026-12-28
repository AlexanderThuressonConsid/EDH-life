import { MAX_PLAYER_NAME_LENGTH } from './constants';

/** Returns the name with tidied spaces, or null if it is empty or too long. */
export function parsePlayerName(input: string): string | null {
  const name = input.trim().replace(/\s+/g, ' ');
  return name.length > 0 && name.length <= MAX_PLAYER_NAME_LENGTH ? name : null;
}
