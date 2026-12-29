import { createContext, use, type PropsWithChildren } from 'react';

import type { GameSync } from './GameSync';

const SyncContext = createContext<GameSync | null>(null);

export function SyncProvider({ sync, children }: PropsWithChildren<{ sync: GameSync }>) {
  return <SyncContext value={sync}>{children}</SyncContext>;
}

export function useGameSync(): GameSync {
  const sync = use(SyncContext);
  if (!sync) throw new Error('useGameSync must be used inside a SyncProvider');
  return sync;
}
