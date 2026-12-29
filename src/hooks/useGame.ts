import { useEffect, useState } from 'react';

import { findSeat } from '@/game/seats';
import { pickRandomSeat } from '@/game/status';
import type { Game } from '@/game/types';
import { forgetGame } from '@/session/savedGames';
import { useGameSync } from '@/sync/SyncProvider';

type GameState =
  | { status: 'loading' }
  | { status: 'unavailable' }
  | { status: 'notSeated'; game: Game }
  | { status: 'playing'; game: Game; ownSeat: number };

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

    sync.signIn().then((playerId) => {
      if (!isActive) return;
      stopWatching = sync.watchGame(
        code,
        (game) => {
          if (!game) return handleEnded();
          const ownSeat = findSeat(game, playerId);
          setState(
            ownSeat === null
              ? { status: 'notSeated', game }
              : { status: 'playing', game, ownSeat },
          );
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
