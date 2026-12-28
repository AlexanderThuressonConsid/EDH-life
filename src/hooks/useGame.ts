import { useEffect, useState } from 'react';

import { SEAT_INDEXES } from '@/game/constants';
import type { Game, SeatIndex } from '@/game/types';
import { forgetGame } from '@/session/savedGames';
import { useGameSync } from '@/sync/SyncProvider';

type GameState =
  | { status: 'loading' }
  | { status: 'unavailable' }
  | { status: 'playing'; game: Game; ownSeat: SeatIndex };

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
          const ownSeat = SEAT_INDEXES.find((seat) => game.seats[seat]?.id === playerId);
          if (ownSeat === undefined) return showUnavailable();
          setState({ status: 'playing', game, ownSeat });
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
    changeLife: (seat: SeatIndex, change: number) => {
      sync.changeLife(code, seat, change).catch(() => setHasFailedChange(true));
    },
  };
}
