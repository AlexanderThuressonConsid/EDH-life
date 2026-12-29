import { MAX_PLAYER_NAME_LENGTH } from '@/game/constants';
import { parsePlayerName } from '@/game/playerName';

describe('parsePlayerName', () => {
  it('tidies spaces and keeps other characters', () => {
    expect(parsePlayerName('  Åsa   Öberg\n')).toBe('Åsa Öberg');
  });

  it.each(['', '   ', '\n\t'])('rejects the empty name %p', (input) => {
    expect(parsePlayerName(input)).toBeNull();
  });

  it('allows names up to the maximum length, not counting outer spaces', () => {
    const longest = 'a'.repeat(MAX_PLAYER_NAME_LENGTH);
    expect(parsePlayerName(` ${longest} `)).toBe(longest);
    expect(parsePlayerName(`${longest}a`)).toBeNull();
  });
});
