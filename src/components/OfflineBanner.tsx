import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { useAppTheme } from '@/theme/theme';

export function OfflineBanner() {
  const { colors, spacing, roundness } = useAppTheme();

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{
        backgroundColor: colors.errorContainer,
        borderRadius: roundness,
        padding: spacing.small,
      }}
    >
      <Text style={[styles.text, { color: colors.onErrorContainer }]}>
        Offline. Your changes are sent when you reconnect.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  text: { textAlign: 'center' },
});
