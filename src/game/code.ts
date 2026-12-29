import { GAME_CODE_ALPHABET, GAME_CODE_LENGTH } from './constants';

/** Must be cryptographically secure, since the code is what protects a game. */
export type RandomBytes = (count: number) => Uint8Array;

const BYTE_VALUES = 256;
// Bytes from here up are skipped. Wrapping them around would favour the first characters.
const UNBIASED_LIMIT = BYTE_VALUES - (BYTE_VALUES % GAME_CODE_ALPHABET.length);

export function generateGameCode(randomBytes: RandomBytes): string {
  let code = '';
  while (code.length < GAME_CODE_LENGTH) {
    for (const byte of randomBytes(GAME_CODE_LENGTH - code.length)) {
      if (byte < UNBIASED_LIMIT) {
        code += GAME_CODE_ALPHABET[byte % GAME_CODE_ALPHABET.length];
      }
    }
  }
  return code;
}

/** Returns the code in its stored form, or null if it cannot be a game code. */
export function parseGameCode(input: string): string | null {
  const code = input.replace(/[\s-]/g, '').toUpperCase();
  const isValid =
    code.length === GAME_CODE_LENGTH &&
    [...code].every((character) => GAME_CODE_ALPHABET.includes(character));
  return isValid ? code : null;
}

/** Splits the code in two groups, which are easier to read aloud. */
export function formatGameCode(code: string): string {
  const middle = GAME_CODE_LENGTH / 2;
  return `${code.slice(0, middle)} ${code.slice(middle)}`;
}
