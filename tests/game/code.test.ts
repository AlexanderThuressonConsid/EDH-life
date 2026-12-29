import { formatGameCode, generateGameCode, parseGameCode } from '@/game/code';
import { GAME_CODE_ALPHABET, GAME_CODE_LENGTH } from '@/game/constants';

function bytesFrom(values: number[]) {
  const remaining = [...values];
  return (count: number) => Uint8Array.from(remaining.splice(0, count));
}

describe('GAME_CODE_ALPHABET', () => {
  it('has 31 unique characters and no look-alikes', () => {
    expect(new Set(GAME_CODE_ALPHABET).size).toBe(31);
    expect(GAME_CODE_ALPHABET).toHaveLength(31);
    expect(GAME_CODE_ALPHABET).not.toMatch(/[01OIL]/);
  });
});

describe('generateGameCode', () => {
  it('maps random bytes to characters, wrapping around the alphabet', () => {
    expect(generateGameCode(bytesFrom([0, 1, 30, 31, 32, 247]))).toBe('23Z23Z');
  });

  it('skips bytes that would make some characters more likely', () => {
    expect(generateGameCode(bytesFrom([248, 0, 255, 0, 0, 0, 1, 1]))).toBe('222233');
  });

  it('gives every character the same number of accepted bytes', () => {
    const counts = new Map<string, number>();
    for (let byte = 0; byte < 256; byte++) {
      // A rejected byte is followed by zeros, so only the first character is counted.
      let first = true;
      let accepted = true;
      const code = generateGameCode((count) => {
        const bytes = new Uint8Array(count);
        if (first) bytes[0] = byte;
        else accepted = false;
        first = false;
        return bytes;
      });
      if (accepted) counts.set(code[0], (counts.get(code[0]) ?? 0) + 1);
    }
    expect(counts.size).toBe(GAME_CODE_ALPHABET.length);
    expect(new Set(counts.values())).toEqual(new Set([8]));
  });

  it('creates codes that parse unchanged', () => {
    const code = generateGameCode((count) => crypto.getRandomValues(new Uint8Array(count)));
    expect(code).toHaveLength(GAME_CODE_LENGTH);
    expect(parseGameCode(code)).toBe(code);
  });
});

describe('parseGameCode', () => {
  it.each(['ABC234', 'abc234', ' ABC 234 ', 'abc-234'])('accepts %p', (input) => {
    expect(parseGameCode(input)).toBe('ABC234');
  });

  it.each(['', 'ABC23', 'ABC2345', 'ABC230', 'ABCI23', 'ABC/23', 'ÅBC234'])(
    'rejects %p',
    (input) => {
      expect(parseGameCode(input)).toBeNull();
    },
  );
});

describe('formatGameCode', () => {
  it('splits the code into two groups that parse back to the same code', () => {
    expect(formatGameCode('ABC234')).toBe('ABC 234');
    expect(parseGameCode(formatGameCode('ABC234'))).toBe('ABC234');
  });
});
