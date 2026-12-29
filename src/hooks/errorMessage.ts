import { GameSyncError, type GameSyncErrorReason } from '@/sync/GameSync';

const ERROR_MESSAGES: Record<GameSyncErrorReason, string> = {
  offline: 'No connection. Check your internet and try again.',
  gameNotFound: 'No active game has that code.',
  gameFull: 'That game is full.',
  seatTaken: 'Someone else took that seat. Choose another one.',
};

export function errorMessageFor(error: unknown): string {
  return error instanceof GameSyncError
    ? ERROR_MESSAGES[error.reason]
    : 'Something went wrong. Try again.';
}
