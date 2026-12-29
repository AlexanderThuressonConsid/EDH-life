import { useState } from 'react';

import type { PlayerCount } from '@/game/types';
import { saveGame } from '@/session/savedGames';
import { useGameSync } from '@/sync/SyncProvider';

import { errorMessageFor } from './errorMessage';

interface StartGameCallbacks {
  /** The player has a seat, so the game can be shown. */
  onSeated: (code: string) => void;
  /** The game has a free seat for the player to claim. */
  onChooseSeat: (code: string, playerName: string) => void;
}

export function useStartGame({ onSeated, onChooseSeat }: StartGameCallbacks) {
  const sync = useGameSync();
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start(action: () => Promise<void>) {
    setIsStarting(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(errorMessageFor(cause));
    }
    setIsStarting(false);
  }

  async function openSaved(code: string) {
    await saveGame(code);
    onSeated(code);
  }

  return {
    isStarting,
    error,
    createGame: (playerName: string, playerCount: PlayerCount) =>
      start(async () => openSaved(await sync.createGame(playerName, playerCount))),
    joinGame: (code: string, playerName: string) =>
      start(async () => {
        const ownSeat = await sync.findOwnSeat(code);
        if (ownSeat === null) onChooseSeat(code, playerName);
        else await openSaved(code);
      }),
  };
}
