import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { getRandomBytes } from 'expo-crypto';
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { connectDatabaseEmulator, getDatabase } from 'firebase/database';

import { createFirebaseGameSync } from './FirebaseGameSync';

const PROJECT_ID = 'demo-edh-life';
// These ports must match firebase.json.
const AUTH_EMULATOR_PORT = 9099;
const DATABASE_EMULATOR_PORT = 9000;

// The emulators run on the same computer as the Expo development server.
const emulatorHost = Constants.expoConfig?.hostUri?.split(':')[0] ?? '127.0.0.1';

const app = initializeApp({
  apiKey: 'demo',
  projectId: PROJECT_ID,
  databaseURL: `https://${PROJECT_ID}-default-rtdb.firebaseio.com`,
});

const auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
connectAuthEmulator(auth, `http://${emulatorHost}:${AUTH_EMULATOR_PORT}`, {
  disableWarnings: true,
});

const database = getDatabase(app);
connectDatabaseEmulator(database, emulatorHost, DATABASE_EMULATOR_PORT);

export const firebaseGameSync = createFirebaseGameSync({
  auth,
  database,
  randomBytes: getRandomBytes,
});
