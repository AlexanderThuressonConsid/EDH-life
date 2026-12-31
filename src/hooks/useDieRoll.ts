import { useEffect, useState } from 'react';

import { rollDie, type Die } from '@/game/dice';

const SIDE_MS = 90;

/** Shows random sides while the die rolls, and then the one it lands on. */
export function useDieRoll(die: Die, durationMs: number) {
  const [result] = useState(() => rollDie(die));
  const [passingSide, setPassingSide] = useState(() => rollDie(die));
  const [hasLanded, setHasLanded] = useState(false);

  useEffect(() => {
    const tumble = setInterval(() => setPassingSide(rollDie(die)), SIDE_MS);
    const landing = setTimeout(() => {
      clearInterval(tumble);
      setHasLanded(true);
    }, durationMs);
    return () => {
      clearInterval(tumble);
      clearTimeout(landing);
    };
  }, [die, durationMs]);

  return { side: hasLanded ? result : passingSide, hasLanded };
}
