import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// All values come from .env (see .env.example). No auth is configured —
// this app relies on a local anonymous session id (see lib/session.ts)
// plus permissive-but-scoped Firestore rules (see README). Audio clips are
// no longer stored in Firebase (that requires the paid Blaze plan) — they
// go to Cloudinary's free tier instead, see lib/cloudinary.ts.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
