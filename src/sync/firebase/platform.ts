import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { getReactNativePersistence } from 'firebase/auth';

/** Keeps the player signed in when the app restarts. */
export const authPersistence = getReactNativePersistence(AsyncStorage);

/** The computer that runs the Expo development server. */
export const developmentHost = Constants.expoConfig?.hostUri?.split(':')[0];
