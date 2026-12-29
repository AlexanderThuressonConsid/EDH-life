import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { getRandomBytes } from 'expo-crypto';
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { connectDatabaseEmulator, getDatabase } from 'firebase/database';

import { createFirebaseGameSync } from './FirebaseGameSync';

// Not secret: every installed app contains these values. The security rules protect the data.
const LIVE_PROJECT = {
  apiKey: 'AIzaSyDx3E8ybnLlWQxsPfuwujRka-tTOaRkMUU',
  authDomain: 'edh-life-b9c2b.firebaseapp.com',
  databaseURL: 'https://edh-life-b9c2b-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'edh-life-b9c2b',
  appId: '1:293628984987:web:fbfb6d5f42bc007dc4903e',
};

const EMULATOR_PROJECT = {
  apiKey: 'demo',
  databaseURL: 'https://demo-edh-life-default-rtdb.firebaseio.com',
  projectId: 'demo-edh-life',
};
// These ports must match firebase.json.
const AUTH_EMULATOR_PORT = 9099;
const DATABASE_EMULATOR_PORT = 9000;

// Installed apps always use the live project. Development only does so when asked to.
const usesEmulator = __DEV__ && process.env.EXPO_PUBLIC_FIREBASE !== 'live';

const app = initializeApp(usesEmulator ? EMULATOR_PROJECT : LIVE_PROJECT);
const auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
const database = getDatabase(app);

if (usesEmulator) {
  // The emulators run on the same computer as the Expo development server.
  const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? '127.0.0.1';
  connectAuthEmulator(auth, `http://${host}:${AUTH_EMULATOR_PORT}`, { disableWarnings: true });
  connectDatabaseEmulator(database, host, DATABASE_EMULATOR_PORT);
}

export const firebaseGameSync = createFirebaseGameSync({
  auth,
  database,
  randomBytes: getRandomBytes,
});
