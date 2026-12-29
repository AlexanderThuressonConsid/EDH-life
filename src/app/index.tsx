import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StartGameForm } from '@/components/StartGameForm';
import { formatGameCode } from '@/game/code';
import { useLatestGame } from '@/hooks/useLatestGame';
import { useStartGame } from '@/hooks/useStartGame';
import { useAppTheme } from '@/theme/theme';

const openGame = (code: string) => router.push({ pathname: '/game/[code]', params: { code } });
// The name goes along to the game screen, where the player claims a seat with it.
const chooseSeat = (code: string, name: string) =>
  router.push({ pathname: '/game/[code]', params: { code, name } });

export default function HomeScreen() {
  const { spacing, maxFormWidth } = useAppTheme();
  const latestGame = useLatestGame();
  const { isStarting, error, createGame, joinGame } = useStartGame({
    onSeated: openGame,
    onChooseSeat: chooseSeat,
  });

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { padding: spacing.large }]}
      >
        <View style={[styles.form, { gap: spacing.large, maxWidth: maxFormWidth }]}>
          <View style={{ gap: spacing.small }}>
            <Text variant="displaySmall" accessibilityRole="header" style={styles.centered}>
              EDH-life
            </Text>
            <Text variant="bodyLarge" style={styles.centered}>
              Life counter for Commander games
            </Text>
          </View>
          {latestGame && (
            <Button mode="outlined" disabled={isStarting} onPress={() => openGame(latestGame)}>
              {`Return to game ${formatGameCode(latestGame)}`}
            </Button>
          )}
          <StartGameForm
            isStarting={isStarting}
            error={error}
            onCreate={createGame}
            onJoin={joinGame}
          />
          <ActivityIndicator animating={isStarting} accessibilityLabel="Connecting" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center' },
  form: { width: '100%', alignSelf: 'center' },
  centered: { textAlign: 'center' },
});
