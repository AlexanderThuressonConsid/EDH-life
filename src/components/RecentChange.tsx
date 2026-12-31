import { StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';

import { useRecentChange } from '@/hooks/useRecentChange';

import { FADE_MS, FadeOut } from './FadeOut';

const STEADY_MS = 1500;

interface RecentChangeProps {
  playerName: string;
  life: number;
  isOwn: boolean;
  color: string;
}

/** Shows how much life has just changed, and then fades away. */
export function RecentChange({ playerName, life, isOwn, color }: RecentChangeProps) {
  const change = useRecentChange(life, STEADY_MS + FADE_MS);

  if (change === 0) return null;
  return (
    <FadeOut key={change} steadyMs={STEADY_MS}>
      <Text
        variant={isOwn ? 'titleLarge' : 'titleMedium'}
        accessibilityLabel={`${playerName} changed by ${change}`}
        style={[styles.change, { color }]}
      >
        {`${change < 0 ? '−' : '+'}${Math.abs(change)}`}
      </Text>
    </FadeOut>
  );
}

const styles = StyleSheet.create({
  change: { fontWeight: 'bold', fontVariant: ['tabular-nums'] },
});
