import { Pressable, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';

import { HOLD_DELAY_MS, HOLD_REPEAT_MS } from '@/game/constants';
import { useHoldRepeat } from '@/hooks/useHoldRepeat';
import { useAppTheme } from '@/theme/theme';

interface LifeButtonProps {
  direction: -1 | 1;
  playerName: string;
  color: string;
  isNarrow: boolean;
  onChange: (change: number) => void;
}

/** Changes life by one when tapped, and keeps doing so while held. */
export function LifeButton({ direction, playerName, color, isNarrow, onChange }: LifeButtonProps) {
  const { colors, spacing } = useAppTheme();
  const change = () => onChange(direction);
  const hold = useHoldRepeat(change, HOLD_REPEAT_MS);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${direction < 0 ? 'Lower' : 'Raise'} life for ${playerName}`}
      accessibilityHint="Press and hold to keep changing"
      android_ripple={{ color: colors.outlineVariant }}
      delayLongPress={HOLD_DELAY_MS}
      onPress={change}
      onLongPress={hold.start}
      onPressOut={hold.stop}
      style={({ pressed }) => [
        styles.button,
        {
          paddingHorizontal: isNarrow ? spacing.small : spacing.large,
          opacity: pressed ? 0.5 : 1,
        },
        direction < 0 ? styles.lower : styles.raise,
      ]}
    >
      <Text variant="displaySmall" style={{ color }}>
        {direction < 0 ? '−' : '+'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flex: 1, justifyContent: 'center' },
  lower: { alignItems: 'flex-start' },
  raise: { alignItems: 'flex-end' },
});
