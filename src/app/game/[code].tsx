import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Snackbar, Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GameHeader } from '@/components/GameHeader';
import { GameHistory } from '@/components/GameHistory';
import { GameOptions } from '@/components/GameOptions';
import { LifeGrid } from '@/components/LifeGrid';
import { OfflineBanner } from '@/components/OfflineBanner';
import { SeatPicker } from '@/components/SeatPicker';
import { CREATOR_SEAT } from '@/game/constants';
import { parsePlayerName } from '@/game/playerName';
import { useAnnouncement } from '@/hooks/useAnnouncement';
import { useClaimSeat } from '@/hooks/useClaimSeat';
import { useGame } from '@/hooks/useGame';
import { useIsOffline } from '@/hooks/useIsOffline';
import { useKeepScreenAwake } from '@/hooks/useKeepScreenAwake';
import { useAppTheme } from '@/theme/theme';

const goHome = () => router.dismissTo('/');

export default function GameScreen() {
  useKeepScreenAwake();
  const { spacing } = useAppTheme();
  const { code, name } = useLocalSearchParams<{ code: string; name?: string }>();
  const playerName = parsePlayerName(name ?? '');
  const {
    state,
    changeLife,
    takeCommanderDamage,
    startRematch,
    pickStartingPlayer,
    hasFailedChange,
    dismissFailedChange,
  } = useGame(code);
  const announcement = useAnnouncement(state.status === 'playing' ? state.game : null);
  const { isClaiming, error: claimError, claimSeat } = useClaimSeat(code);
  const isOffline = useIsOffline();
  const canChooseSeat = state.status === 'notSeated' && playerName !== null;
  const isUnavailable =
    state.status === 'unavailable' || (state.status === 'notSeated' && !canChooseSeat);

  return (
    <SafeAreaView style={[styles.screen, { padding: spacing.small, gap: spacing.small }]}>
      {isOffline && <OfflineBanner />}
      {state.status === 'playing' && (
        <>
          <GameHeader code={code} onLeave={goHome}>
            <GameHistory seats={state.game.seats} entries={state.history} />
            <GameOptions
              creatorActions={
                state.ownSeat === CREATOR_SEAT
                  ? {
                      onPickStartingPlayer: () => pickStartingPlayer(state.game),
                      onRematch: () => startRematch(state.game),
                    }
                  : undefined
              }
            />
          </GameHeader>
          <LifeGrid
            // A rematch starts afresh, without showing the reset as changes to each total.
            key={state.game.round}
            game={state.game}
            ownSeat={state.ownSeat}
            onChangeLife={changeLife}
            onCommanderDamage={(attacker, damage) =>
              takeCommanderDamage(state.ownSeat, attacker, damage)
            }
          />
        </>
      )}
      {canChooseSeat && (
        <>
          <GameHeader code={code} onLeave={goHome} />
          <SeatPicker
            seats={state.game.seats}
            isClaiming={isClaiming}
            error={claimError}
            onClaim={(seat) => claimSeat(seat, playerName)}
          />
        </>
      )}
      {state.status === 'loading' && (
        <View style={styles.message}>
          <ActivityIndicator accessibilityLabel="Loading game" />
        </View>
      )}
      {isUnavailable && (
        <View style={[styles.message, { gap: spacing.medium }]}>
          <Text variant="titleMedium" style={styles.centered}>
            This game has ended, or you are not in it.
          </Text>
          <Button mode="contained" onPress={goHome}>
            Home
          </Button>
        </View>
      )}
      <Snackbar
        visible={announcement.isVisible}
        onDismiss={announcement.dismiss}
        wrapperStyle={styles.snackbar}
      >
        {announcement.message}
      </Snackbar>
      <Snackbar
        visible={hasFailedChange}
        onDismiss={dismissFailedChange}
        wrapperStyle={styles.snackbar}
      >
        That change could not be saved.
      </Snackbar>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  // Otherwise the screen's padding pushes it out over the right edge.
  snackbar: { left: 0 },
  centered: { textAlign: 'center' },
});
