import type { PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { useAppTheme } from '@/theme/theme';

import { LifeButton } from './LifeButton';
import { RecentChange } from './RecentChange';

interface LifePanelProps {
  name: string;
  life: number;
  isOwn: boolean;
  /** Set when the panel shares its row with another one. */
  isNarrow: boolean;
  /** Draws a glowing border around the panel. */
  isHighlighted?: boolean;
  isDimmed?: boolean;
  /** Shown next to the name. */
  badge?: ReactNode;
  /** Shown below the name. */
  note?: string | null;
  /** Leave out to hide the minus and plus buttons. */
  onChange?: (change: number) => void;
}

/** The left half lowers the total and the right half raises it. Children are drawn on top. */
export function LifePanel({
  name,
  life,
  isOwn,
  isNarrow,
  isHighlighted = false,
  isDimmed = false,
  badge,
  note,
  onChange,
  children,
}: PropsWithChildren<LifePanelProps>) {
  const { colors, spacing, roundness, lifeFontSize } = useAppTheme();
  const color = isOwn ? colors.onPrimaryContainer : colors.onSurfaceVariant;
  const baseFontSize = isOwn ? lifeFontSize.large : lifeFontSize.small;
  // Totals such as -100 would otherwise cover the minus and plus signs on small phones.
  const fontSize = String(life).length > 3 ? baseFontSize * 0.7 : baseFontSize;

  return (
    <View
      testID={`panel ${name}`}
      style={[
        styles.panel,
        {
          backgroundColor: isOwn ? colors.primaryContainer : colors.surfaceVariant,
          borderRadius: roundness * 4,
          opacity: isDimmed ? 0.5 : 1,
        },
        isHighlighted && {
          borderColor: colors.primary,
          boxShadow: `0 0 ${spacing.small}px 2px ${colors.primary}`,
        },
      ]}
    >
      {onChange &&
        ([-1, 1] as const).map((direction) => (
          <LifeButton
            key={direction}
            direction={direction}
            playerName={name}
            color={color}
            isNarrow={isNarrow}
            onChange={onChange}
          />
        ))}
      <View style={[styles.total, { padding: spacing.small }]}>
        <View style={[styles.nameRow, { gap: spacing.small }]}>
          <Text
            variant={isOwn ? 'titleLarge' : 'titleMedium'}
            numberOfLines={1}
            style={[styles.name, { color }]}
          >
            {name}
          </Text>
          <RecentChange playerName={name} life={life} isOwn={isOwn} color={color} />
          {badge}
        </View>
        {note && (
          <Text variant="titleMedium" accessibilityLiveRegion="polite" style={{ color }}>
            {note}
          </Text>
        )}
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
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
    flexDirection: 'row',
    overflow: 'hidden',
    // Always there, so the content does not move when the panel is highlighted.
    borderWidth: 2,
    borderColor: 'transparent',
  },
  // Taps on the total go through to the half behind it.
  total: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', maxWidth: '100%' },
  name: { flexShrink: 1 },
  life: { fontWeight: 'bold', fontVariant: ['tabular-nums'] },
});
