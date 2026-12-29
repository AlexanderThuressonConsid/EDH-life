import { useState } from 'react';

import { saveGame } from '@/session/savedGames';
import { useGameSync } from '@/sync/SyncProvider';

import { errorMessageFor } from './errorMessage';

export function useClaimSeat(code: string) {
  const sync = useGameSync();
  const [isClaiming, setIsClaiming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function claimSeat(seat: number, playerName: string) {
    setIsClaiming(true);
    setError(null);
    try {
      await sync.claimSeat(code, seat, playerName);
      await saveGame(code);
    } catch (cause) {
      setError(errorMessageFor(cause));
    }
    setIsClaiming(false);
  }

  return { isClaiming, error, claimSeat };
}
