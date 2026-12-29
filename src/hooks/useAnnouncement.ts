import { useState } from 'react';

import type { Game } from '@/game/types';

/** Returns a message when the creator starts a rematch or picks who goes first. */
export function useAnnouncement(game: Game | null) {
  const [seenGame, setSeenGame] = useState(game);
  const [message, setMessage] = useState('');
  const [isVisible, setIsVisible] = useState(false);

  if (game && game !== seenGame) {
    setSeenGame(game);
    const news = seenGame && describeNews(seenGame, game);
    if (news) {
      setMessage(news);
      setIsVisible(true);
    }
  }

  return { message, isVisible, dismiss: () => setIsVisible(false) };
}

function describeNews(before: Game, after: Game): string | null {
  if (after.round !== before.round) return 'New game. All totals are reset.';
  const { startingPlayer } = after;
  if (startingPlayer && startingPlayer.rolledAt !== before.startingPlayer?.rolledAt) {
    return `${after.seats[startingPlayer.seat]?.name} goes first.`;
  }
  return null;
}
