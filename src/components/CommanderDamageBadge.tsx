import { LETHAL_COMMANDER_DAMAGE } from '@/game/constants';

import { Badge } from './Badge';

/** Crossed swords. The second character asks for plain text instead of a colour emoji. */
export const COMMANDER_SYMBOL = '\u2694\uFE0E';

interface CommanderDamageBadgeProps {
  attackerName: string;
  damage: number;
}

export function CommanderDamageBadge({ attackerName, damage }: CommanderDamageBadgeProps) {
  return (
    <Badge
      label={`${COMMANDER_SYMBOL} ${damage}`}
      accessibilityLabel={`${damage} commander damage from ${attackerName}`}
      isAlert={damage >= LETHAL_COMMANDER_DAMAGE}
    />
  );
}
