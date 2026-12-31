/** Every side of each die. Four of the planechase die's six sides are blank. */
const SIDES = {
  d6: [1, 2, 3, 4, 5, 6],
  planechase: ['planeswalk', 'chaos', 'blank', 'blank', 'blank', 'blank'],
} as const;

export type Die = keyof typeof SIDES;
export type DieSide = (typeof SIDES)[Die][number];

export function rollDie(die: Die, random = Math.random): DieSide {
  const sides = SIDES[die];
  return sides[Math.floor(random() * sides.length)];
}
