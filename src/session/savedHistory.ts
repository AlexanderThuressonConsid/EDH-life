import AsyncStorage from '@react-native-async-storage/async-storage';

import type { History } from '@/game/history';

const storageKey = (code: string) => `history:${code}`;

/** Keeps the history on this phone only, so it is still there after a restart. */
export const saveHistory = (code: string, history: History) =>
  AsyncStorage.setItem(storageKey(code), JSON.stringify(history));

export async function findHistory(code: string): Promise<History | null> {
  const stored = await AsyncStorage.getItem(storageKey(code));
  return stored ? (JSON.parse(stored) as History) : null;
}

export const forgetHistory = (code: string) => AsyncStorage.removeItem(storageKey(code));
