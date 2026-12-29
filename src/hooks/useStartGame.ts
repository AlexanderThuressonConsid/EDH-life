import { useState } from 'react';

import { saveGame } from '@/session/savedGames';
import { GameSyncError, type GameSyncErrorReason } from '@/sync/GameSync';
import { useGameSync } from '@/sync/SyncProvider';

const ERROR_MESSAGES: Record<GameSyncErrorReason, string> = {
  offline: 'No connection. Check your internet and try again.',
  gameNotFound: 'No active game has that code.',
  gameFull: 'That game is full.',
};

export function useStartGame(onStarted: (code: string) => void) {
  const sync = useGameSync();
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start(action: () => Promise<string>) {
    setIsStarting(true);
    setError(null);
    try {
      const code = await action();
      await saveGame(code);
      onStarted(code);
    } catch (cause) {
      setError(
        cause instanceof GameSyncError
          ? ERROR_MESSAGES[cause.reason]
          : 'Something went wrong. Try again.',
      );
    }
    setIsStarting(false);
  }

  return {
    isStarting,
    error,
    createGame: (playerName: string) => start(() => sync.createGame(playerName)),
    joinGame: (code: string, playerName: string) =>
      start(async () => {
        await sync.joinGame(code, playerName);
        return code;
      }),
  };
}
