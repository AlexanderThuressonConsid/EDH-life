import { useEffect, useState } from 'react';

import { recordChanges, type HistoryEntry } from '@/game/history';
import { findSeat } from '@/game/seats';
import { pickRandomSeat } from '@/game/status';
import type { Game } from '@/game/types';
import { forgetGame } from '@/session/savedGames';
import { findHistory, saveHistory } from '@/session/savedHistory';
import { useGameSync } from '@/sync/SyncProvider';

type GameState =
  | { status: 'loading' }
  | { status: 'unavailable' }
  | { status: 'notSeated'; game: Game }
  | { status: 'playing'; game: Game; ownSeat: number; history: HistoryEntry[] };

export function useGame(code: string) {
  const sync = useGameSync();
  const [state, setState] = useState<GameState>({ status: 'loading' });
  const [hasFailedChange, setHasFailedChange] = useState(false);

  useEffect(() => {
    let isActive = true;
    let stopWatching = () => {};

    const showUnavailable = () => {
      if (isActive) setState({ status: 'unavailable' });
    };
    const handleEnded = () => {
      showUnavailable();
      // If this fails, the start screen cleans up later.
      sync
        .removeExpiredGame(code)
        .then(() => forgetGame(code))
        .catch(() => {});
    };

    // The game can be played without its history, so a failure to read it is no obstacle.
    const savedHistory = findHistory(code).catch(() => null);

    Promise.all([sync.signIn(), savedHistory]).then(([playerId, saved]) => {
      if (!isActive) return;
      let history = saved;
      stopWatching = sync.watchGame(
        code,
        (game) => {
          if (!game) return handleEnded();
          const ownSeat = findSeat(game, playerId);
          if (ownSeat === null) return setState({ status: 'notSeated', game });

          const updated = recordChanges(history, game, Date.now());
          if (updated !== history) saveHistory(code, updated).catch(() => {});
          history = updated;
          setState({ status: 'playing', game, ownSeat, history: updated.entries });
        },
        handleEnded,
      );
    }, showUnavailable);

    return () => {
      isActive = false;
      stopWatching();
    };
  }, [sync, code]);

  return {
    state,
    hasFailedChange,
    dismissFailedChange: () => setHasFailedChange(false),
    changeLife: (seat: number, change: number) => {
      sync.changeLife(code, seat, change).catch(() => setHasFailedChange(true));
    },
    takeCommanderDamage: (own: number, attacker: number, damage: number) => {
      sync
        .takeCommanderDamage(code, { own, attacker }, damage)
        .catch(() => setHasFailedChange(true));
    },
    startRematch: ({ seats }: Game) => {
      sync.startRematch(code, seats.length).catch(() => setHasFailedChange(true));
    },
    pickStartingPlayer: (game: Game) => {
      sync.setStartingPlayer(code, pickRandomSeat(game)).catch(() => setHasFailedChange(true));
    },
  };
}
