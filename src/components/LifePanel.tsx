import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { LARGE_LIFE_STEP, SMALL_LIFE_STEP } from '@/game/constants';
import { useAppTheme } from '@/theme/theme';

interface LifePanelProps {
  name: string;
  life: number;
  isOwn: boolean;
  onChange: (change: number) => void;
}

/** The left half lowers the total and the right half raises it. */
export function LifePanel({ name, life, isOwn, onChange }: LifePanelProps) {
  const { colors, spacing, roundness, lifeFontSize } = useAppTheme();
  const color = isOwn ? colors.onPrimaryContainer : colors.onSurfaceVariant;
  const baseFontSize = isOwn ? lifeFontSize.large : lifeFontSize.small;
  // Totals such as -100 would otherwise cover the minus and plus signs on small phones.
  const fontSize = String(life).length > 3 ? baseFontSize * 0.7 : baseFontSize;

  return (
    <View
      style={[
        styles.panel,
        isOwn ? styles.ownPanel : styles.otherPanel,
        {
          backgroundColor: isOwn ? colors.primaryContainer : colors.surfaceVariant,
          borderRadius: roundness * 4,
        },
      ]}
    >
      {([-1, 1] as const).map((direction) => (
        <Pressable
          key={direction}
          accessibilityRole="button"
          accessibilityLabel={`${direction < 0 ? 'Lower' : 'Raise'} life for ${name}`}
          accessibilityHint={`Press and hold to change by ${LARGE_LIFE_STEP}`}
          android_ripple={{ color: colors.outlineVariant }}
          onPress={() => onChange(direction * SMALL_LIFE_STEP)}
          onLongPress={() => onChange(direction * LARGE_LIFE_STEP)}
          style={({ pressed }) => [
            styles.half,
            { paddingHorizontal: spacing.large, opacity: pressed ? 0.5 : 1 },
            direction < 0 ? styles.lower : styles.raise,
          ]}
        >
          <Text variant="displaySmall" style={{ color }}>
            {direction < 0 ? '−' : '+'}
          </Text>
        </Pressable>
      ))}
      <View style={[styles.total, { padding: spacing.small }]}>
        <Text variant={isOwn ? 'titleLarge' : 'titleMedium'} numberOfLines={1} style={{ color }}>
          {name}
        </Text>
        <Text
          accessibilityLabel={`${name} has ${life} life`}
          accessibilityLiveRegion="polite"
          numberOfLines={1}
          maxFontSizeMultiplier={1}
          style={[styles.life, { color, fontSize, lineHeight: fontSize * 1.1 }]}
        >
          {life}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flexDirection: 'row', overflow: 'hidden' },
  ownPanel: { flex: 3 },
  otherPanel: { flex: 1 },
  half: { flex: 1, justifyContent: 'center' },
  lower: { alignItems: 'flex-start' },
  raise: { alignItems: 'flex-end' },
  // Taps on the total go through to the half behind it.
  total: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  life: { fontWeight: 'bold', fontVariant: ['tabular-nums'] },
});
