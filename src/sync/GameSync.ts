import type { Game, SeatIndex } from '@/game/types';

export type Unsubscribe = () => void;

export type GameSyncErrorReason = 'offline' | 'gameNotFound' | 'gameFull';

/** A failure the player can understand and act on. */
export class GameSyncError extends Error {
  constructor(readonly reason: GameSyncErrorReason) {
    super(reason);
    this.name = 'GameSyncError';
  }
}

/** Everything the app needs from the shared game storage. */
export interface GameSync {
  /** Returns this phone's player id, which stays the same when the app restarts. */
  signIn(): Promise<string>;

  /** Creates a game with this player in the first seat and returns its code. */
  createGame(playerName: string): Promise<string>;

  /** Takes a free seat. A player who already has a seat keeps it, along with its name. */
  joinGame(code: string, playerName: string): Promise<void>;

  /** Calls back at once and on every change. The game is null if it does not exist. */
  watchGame(
    code: string,
    onChange: (game: Game | null) => void,
    onError: (error: Error) => void,
  ): Unsubscribe;

  /**
   * Adds to a life total. Watchers on this phone see it at once, also when offline.
   * The promise settles when the change has been stored or refused.
   */
  changeLife(code: string, seat: SeatIndex, change: number): Promise<void>;

  watchConnection(onChange: (isConnected: boolean) => void): Unsubscribe;

  /** Does nothing if the game is still active. */
  removeExpiredGame(code: string): Promise<void>;
}
