import type { Game, PlayerCount } from '@/game/types';

export type Unsubscribe = () => void;

export type GameSyncErrorReason = 'offline' | 'gameNotFound' | 'gameFull' | 'seatTaken';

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
  createGame(playerName: string, playerCount: PlayerCount): Promise<string>;

  /**
   * Returns the seat this player already has, or null if there is a free one to claim.
   * Seats are numbered from 0.
   */
  findOwnSeat(code: string): Promise<number | null>;

  /** Takes a free seat. A player who already has a seat keeps it, along with its name. */
  claimSeat(code: string, seat: number, playerName: string): Promise<void>;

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
  changeLife(code: string, seat: number, change: number): Promise<void>;

  /**
   * Lowers this player's life and records the damage, both seen at once like life changes.
   * Negative damage undoes earlier damage, and must not undo more than has been recorded.
   * Players can only record damage to themselves.
   */
  takeCommanderDamage(
    code: string,
    seats: { own: number; attacker: number },
    damage: number,
  ): Promise<void>;

  /** Resets all totals but keeps the players. Only the game's creator can do this. */
  startRematch(code: string, playerCount: number): Promise<void>;

  /** Tells everyone who goes first. Only the game's creator can do this. */
  setStartingPlayer(code: string, seat: number): Promise<void>;

  watchConnection(onChange: (isConnected: boolean) => void): Unsubscribe;

  /** Does nothing if the game is still active. */
  removeExpiredGame(code: string): Promise<void>;
}
