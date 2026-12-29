import { View } from 'react-native';
import { Text } from 'react-native-paper';

import { LETHAL_COMMANDER_DAMAGE } from '@/game/constants';
import { useAppTheme } from '@/theme/theme';

/** Crossed swords. The second character asks for plain text instead of a colour emoji. */
export const COMMANDER_SYMBOL = '\u2694\uFE0E';

interface CommanderDamageBadgeProps {
  attackerName: string;
  damage: number;
}

export function CommanderDamageBadge({ attackerName, damage }: CommanderDamageBadgeProps) {
  const { colors, spacing, roundness } = useAppTheme();
  const isLethal = damage >= LETHAL_COMMANDER_DAMAGE;

  return (
    <View
      style={{
        backgroundColor: isLethal ? colors.error : colors.surface,
        borderRadius: roundness * 2,
        paddingHorizontal: spacing.small,
      }}
    >
      <Text
        variant="titleMedium"
        accessibilityLabel={`${damage} commander damage from ${attackerName}`}
        style={{ color: isLethal ? colors.onError : colors.onSurface }}
      >
        {`${COMMANDER_SYMBOL} ${damage}`}
      </Text>
    </View>
  );
}
