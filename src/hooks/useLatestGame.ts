import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { cleanUpExpiredGames, findLatestGame } from '@/session/savedGames';
import { useGameSync } from '@/sync/SyncProvider';

/** Returns the code of the game this phone last played, or null if there is none to return to. */
export function useLatestGame(): string | null {
  const sync = useGameSync();
  const [code, setCode] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      findLatestGame().then((latest) => {
        if (isActive) setCode(latest);
      }, console.warn);
      // A failed cleanup, such as when offline, is tried again next time.
      cleanUpExpiredGames(sync).catch(() => {});
      return () => {
        isActive = false;
      };
    }, [sync]),
  );

  return code;
}
