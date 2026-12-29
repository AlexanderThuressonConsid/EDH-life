import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Game } from '@/game/types';
import type { GameSync } from '@/sync/GameSync';
import { SyncProvider } from '@/sync/SyncProvider';
import { lightTheme, type AppTheme } from '@/theme/theme';

export const OWN_ID = 'anna';

export const noCommanderDamage = (playerCount: number): number[][] =>
  Array.from({ length: playerCount }, () => Array(playerCount).fill(0));

export const exampleGame: Game = {
  code: 'ABC234',
  createdAt: 0,
  expiresAt: 1,
  seats: [{ id: OWN_ID, name: 'Anna' }, { id: 'bo', name: 'Bo' }, null, null],
  life: [40, 33, 40, 40],
  commanderDamage: noCommanderDamage(4),
  round: 0,
  startingPlayer: null,
};

/** Lets a test decide what the shared storage reports. */
export function createFakeSync() {
  let reportGame: Parameters<GameSync['watchGame']>[1] = () => {};
  let reportError: Parameters<GameSync['watchGame']>[2] = () => {};
  let reportConnection: Parameters<GameSync['watchConnection']>[0] = () => {};

  const sync: jest.Mocked<GameSync> = {
    signIn: jest.fn().mockResolvedValue(OWN_ID),
    createGame: jest.fn().mockResolvedValue('ABC234'),
    findOwnSeat: jest.fn().mockResolvedValue(null),
    claimSeat: jest.fn().mockResolvedValue(undefined),
    watchGame: jest.fn((_code, onChange, onError) => {
      reportGame = onChange;
      reportError = onError;
      return () => {};
    }),
    changeLife: jest.fn().mockResolvedValue(undefined),
    takeCommanderDamage: jest.fn().mockResolvedValue(undefined),
    startRematch: jest.fn().mockResolvedValue(undefined),
    setStartingPlayer: jest.fn().mockResolvedValue(undefined),
    watchConnection: jest.fn((onChange) => {
      reportConnection = onChange;
      return () => {};
    }),
    removeExpiredGame: jest.fn().mockResolvedValue(undefined),
  };

  return {
    sync,
    reportGame: (game: Game | null) => reportGame(game),
    reportError: () => reportError(new Error('Permission denied')),
    reportConnection: (isConnected: boolean) => reportConnection(isConnected),
  };
}

const metrics = {
  frame: { x: 0, y: 0, width: 375, height: 812 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

export const renderScreen = (
  screen: ReactElement,
  sync: GameSync,
  theme: AppTheme = lightTheme,
) =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <PaperProvider theme={theme}>
        <SyncProvider sync={sync}>{screen}</SyncProvider>
      </PaperProvider>
    </SafeAreaProvider>,
  );
