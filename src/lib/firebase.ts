import { getApp, getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { connectStorageEmulator, getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

const useEmulators = process.env.NEXT_PUBLIC_FIREBASE_USE_EMULATORS === "true";
const initialized = getApps().length > 0;
const app = initialized
  ? getApp()
  : initializeApp(useEmulators ? { apiKey: "demo-key", projectId: "demo-pawconnect", storageBucket: "demo-pawconnect.appspot.com" } : firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const chatStorage = useEmulators || (process.env.NEXT_PUBLIC_FIREBASE_CHAT_MEDIA === "true" && firebaseConfig.storageBucket)
  ? getStorage(app)
  : null;

if (useEmulators && !initialized) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099");
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  if (chatStorage) connectStorageEmulator(chatStorage, "127.0.0.1", 9199);
}
