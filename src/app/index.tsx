import { StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppTheme } from '@/theme/theme';

export default function HomeScreen() {
  const { spacing } = useAppTheme();

  return (
    <SafeAreaView style={[styles.screen, { padding: spacing.large, gap: spacing.small }]}>
      <Text variant="displaySmall" accessibilityRole="header">
        EDH-life
      </Text>
      <Text variant="bodyLarge" style={styles.centered}>
        Life counter for Commander games
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  centered: { textAlign: 'center' },
});
