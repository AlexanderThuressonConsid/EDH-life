import { useEffect, useState } from 'react';

import { useGameSync } from '@/sync/SyncProvider';

// Short interruptions, including the first connection, are not worth a warning.
const OFFLINE_DELAY_MS = 2000;

export function useIsOffline(): boolean {
  const sync = useGameSync();
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stopWatching = sync.watchConnection((isConnected) => {
      clearTimeout(timer);
      if (isConnected) setIsOffline(false);
      else timer = setTimeout(() => setIsOffline(true), OFFLINE_DELAY_MS);
    });
    return () => {
      clearTimeout(timer);
      stopWatching();
    };
  }, [sync]);

  return isOffline;
}
