import { Pressable, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';

import { useAppTheme } from '@/theme/theme';

import { COMMANDER_SYMBOL } from './CommanderDamageBadge';

interface CommanderButtonProps {
  isActive: boolean;
  onPress: () => void;
}

/** Turns commander damage mode on and off. Placed in the corner of the player's own panel. */
export function CommanderButton({ isActive, onPress }: CommanderButtonProps) {
  const { colors, spacing, minTouchSize } = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Commander damage"
      accessibilityState={{ selected: isActive }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          top: spacing.small,
          left: spacing.small,
          width: minTouchSize,
          height: minTouchSize,
          borderRadius: minTouchSize / 2,
          backgroundColor: isActive ? colors.primary : colors.surface,
          opacity: pressed ? 0.5 : 1,
        },
      ]}
    >
      <Text
        variant="headlineMedium"
        maxFontSizeMultiplier={1}
        style={{ color: isActive ? colors.onPrimary : colors.onSurface }}
      >
        {COMMANDER_SYMBOL}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});
