import { useEffect, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';

import { useRecentChange } from '@/hooks/useRecentChange';

const STEADY_MS = 1500;
const FADE_MS = 1000;

interface RecentChangeProps {
  playerName: string;
  life: number;
  isOwn: boolean;
  color: string;
}

/** Shows how much life has just changed, and then fades away. */
export function RecentChange({ playerName, life, isOwn, color }: RecentChangeProps) {
  const change = useRecentChange(life, STEADY_MS + FADE_MS);
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    opacity.setValue(1);
    const fade = Animated.timing(opacity, {
      toValue: 0,
      delay: STEADY_MS,
      duration: FADE_MS,
      useNativeDriver: true,
    });
    fade.start();
    return () => fade.stop();
  }, [change, opacity]);

  if (change === 0) return null;
  return (
    <Animated.View style={{ opacity }}>
      <Text
        variant={isOwn ? 'titleLarge' : 'titleMedium'}
        accessibilityLabel={`${playerName} changed by ${change}`}
        style={[styles.change, { color }]}
      >
        {`${change < 0 ? '−' : '+'}${Math.abs(change)}`}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  change: { fontWeight: 'bold', fontVariant: ['tabular-nums'] },
});
