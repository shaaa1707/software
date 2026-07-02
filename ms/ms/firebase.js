// ── All imports MUST be at the top in ES modules ──
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore, initializeFirestore, persistentLocalCache } from "firebase/firestore";
import { getMessaging } from "firebase/messaging";

// ── Firebase configuration (from environment variables) ──
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

// ── Initialize Firebase core ──
const app = initializeApp(firebaseConfig);
let analytics = null;
try {
  analytics = getAnalytics(app);
} catch (err) {
  console.warn("Analytics blocked", err);
}
const auth = getAuth(app);
const db = initializeFirestore(app, {
  localCache: persistentLocalCache()
});
const googleProvider = new GoogleAuthProvider();



// ── Initialize Firebase Cloud Messaging (push notifications) ──
// FIX: wrapped in try-catch — getMessaging() throws if service worker / browser blocks it
let messaging = null;
try {
  if (typeof window !== "undefined") {
    messaging = getMessaging(app);
  }
} catch (err) {
  console.error("Firebase Messaging unavailable:", err);
}


// ── Secondary app — creates client portal accounts without signing out admin ──
const secondaryApp = initializeApp(firebaseConfig, "Secondary");
const secondaryAuth = getAuth(secondaryApp);

export {
  app,
  analytics,
  auth,
  db,
  googleProvider,
  secondaryApp,
  secondaryAuth,
  messaging
};
