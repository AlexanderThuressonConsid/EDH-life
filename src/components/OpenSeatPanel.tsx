import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { useAppTheme } from '@/theme/theme';

/** Holds the place of a player who has not joined yet. */
export function OpenSeatPanel() {
  const { colors, roundness } = useAppTheme();

  return (
    <View
      style={[styles.panel, { borderColor: colors.outlineVariant, borderRadius: roundness * 4 }]}
    >
      <Text variant="titleMedium" style={{ color: colors.onSurfaceVariant }}>
        Open seat
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
  },
});
