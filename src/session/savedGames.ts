import AsyncStorage from '@react-native-async-storage/async-storage';

import { GAME_DURATION_MS } from '@/game/constants';
import type { GameSync } from '@/sync/GameSync';

import { forgetHistory } from './savedHistory';

const STORAGE_KEY = 'savedGames';

interface SavedGame {
  code: string;
  savedAt: number;
}

async function readGames(): Promise<SavedGame[]> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  return stored ? (JSON.parse(stored) as SavedGame[]) : [];
}

const writeGames = (games: SavedGame[]) =>
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(games));

/** Remembers the game on this phone, so the player can return to it. */
export async function saveGame(code: string): Promise<void> {
  const others = (await readGames()).filter((game) => game.code !== code);
  await writeGames([{ code, savedAt: Date.now() }, ...others]);
}

export async function forgetGame(code: string): Promise<void> {
  await writeGames((await readGames()).filter((game) => game.code !== code));
  await forgetHistory(code);
}

/** Returns the code of the most recent game that can still be active. */
export async function findLatestGame(): Promise<string | null> {
  const latest = (await readGames())[0];
  return latest && !isExpired(latest) ? latest.code : null;
}

/** There is no server that removes old games, so each phone cleans up the ones it has played. */
export async function cleanUpExpiredGames(sync: GameSync): Promise<void> {
  for (const { code } of (await readGames()).filter(isExpired)) {
    await sync.removeExpiredGame(code);
    await forgetGame(code);
  }
}

// A game is saved after it was created, so this is never too early.
const isExpired = ({ savedAt }: SavedGame) => Date.now() - savedAt > GAME_DURATION_MS;
