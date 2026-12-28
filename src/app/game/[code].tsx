import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Snackbar, Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GameHeader } from '@/components/GameHeader';
import { LifeGrid } from '@/components/LifeGrid';
import { OfflineBanner } from '@/components/OfflineBanner';
import { SEAT_INDEXES } from '@/game/constants';
import { useGame } from '@/hooks/useGame';
import { useIsOffline } from '@/hooks/useIsOffline';
import { useAppTheme } from '@/theme/theme';

const goHome = () => router.dismissTo('/');

export default function GameScreen() {
  useKeepAwake();
  const { spacing } = useAppTheme();
  const { code } = useLocalSearchParams<{ code: string }>();
  const { state, changeLife, hasFailedChange, dismissFailedChange } = useGame(code);
  const isOffline = useIsOffline();

  return (
    <SafeAreaView style={[styles.screen, { padding: spacing.small, gap: spacing.small }]}>
      {isOffline && <OfflineBanner />}
      {state.status === 'playing' && (
        <>
          <GameHeader
            code={code}
            playerCount={SEAT_INDEXES.filter((seat) => state.game.seats[seat]).length}
            maxPlayers={SEAT_INDEXES.length}
            onLeave={goHome}
          />
          <LifeGrid game={state.game} ownSeat={state.ownSeat} onChangeLife={changeLife} />
        </>
      )}
      {state.status === 'loading' && (
        <View style={styles.message}>
          <ActivityIndicator accessibilityLabel="Loading game" />
        </View>
      )}
      {state.status === 'unavailable' && (
        <View style={[styles.message, { gap: spacing.medium }]}>
          <Text variant="titleMedium" style={styles.centered}>
            This game has ended, or you are not in it.
          </Text>
          <Button mode="contained" onPress={goHome}>
            Home
          </Button>
        </View>
      )}
      <Snackbar visible={hasFailedChange} onDismiss={dismissFailedChange}>
        That change could not be saved.
      </Snackbar>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  centered: { textAlign: 'center' },
});
