import { browserLocalPersistence, indexedDBLocalPersistence } from 'firebase/auth';

/** Keeps the player signed in when the page is reopened, with a fallback for older browsers. */
export const authPersistence = [indexedDBLocalPersistence, browserLocalPersistence];

/** The computer that runs the Expo development server. */
export const developmentHost = window.location.hostname;
