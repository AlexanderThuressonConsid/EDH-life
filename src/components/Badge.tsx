import { View } from 'react-native';
import { Text } from 'react-native-paper';

import { useAppTheme } from '@/theme/theme';

interface BadgeProps {
  label: string;
  accessibilityLabel: string;
  isAlert?: boolean;
}

/** A short piece of information next to a player's name. */
export function Badge({ label, accessibilityLabel, isAlert = false }: BadgeProps) {
  const { colors, spacing, roundness } = useAppTheme();

  return (
    <View
      style={{
        backgroundColor: isAlert ? colors.error : colors.surface,
        borderRadius: roundness * 2,
        paddingHorizontal: spacing.small,
      }}
    >
      <Text
        variant="titleMedium"
        accessibilityLabel={accessibilityLabel}
        style={{ color: isAlert ? colors.onError : colors.onSurface }}
      >
        {label}
      </Text>
    </View>
  );
}
