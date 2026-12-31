import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';

import type { Die, DieSide } from '@/game/dice';
import { useDieRoll } from '@/hooks/useDieRoll';
import { useAppTheme } from '@/theme/theme';

import { DieFace } from './DieFace';

const ROLL_MS = 1200;
/** Dark in both themes, so the life totals behind it do not disturb the result. */
const BACKDROP_COLOR = 'rgba(0, 0, 0, 0.85)';
const CAPTION_COLOR = '#FFFFFF';

const PLANECHASE_RESULTS = {
  planeswalk: 'Planeswalk',
  chaos: 'Chaos',
  blank: 'Blank: nothing happens',
} as const;

const describe = (side: DieSide) =>
  typeof side === 'number' ? `Rolled ${side}` : PLANECHASE_RESULTS[side];

interface DieRollProps {
  die: Die;
  onDismiss: () => void;
}

/** Rolls a die in the middle of the screen, until the player taps anywhere. */
export function DieRoll({ die, onDismiss }: DieRollProps) {
  const { spacing } = useAppTheme();
  const { side, hasLanded } = useDieRoll(die, ROLL_MS);
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const roll = Animated.timing(progress, {
      toValue: 1,
      duration: ROLL_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    roll.start();
    return () => roll.stop();
  }, [progress]);

  const transform = [
    { translateY: progress.interpolate({ inputRange: [0, 0.4, 0.7, 0.85, 1], outputRange: [-300, 0, -60, 0, 0] }) },
    { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['-720deg', '0deg'] }) },
    { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
  ];

  return (
    <Modal transparent statusBarTranslucent animationType="fade" onRequestClose={onDismiss}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Remove the die"
        onPress={onDismiss}
        style={[styles.screen, { gap: spacing.large }]}
      >
        <Animated.View style={{ transform }}>
          <DieFace side={side} />
        </Animated.View>
        <Text variant="headlineMedium" accessibilityLiveRegion="polite" style={styles.caption}>
          {hasLanded ? describe(side) : ' '}
        </Text>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BACKDROP_COLOR,
  },
  caption: { color: CAPTION_COLOR, textAlign: 'center' },
});
