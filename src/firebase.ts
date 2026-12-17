import { initializeApp } from "firebase/app";
import { initializeFirestore, getFirestore, Firestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getAnalytics, isSupported, Analytics } from "firebase/analytics";

// Your web app's Firebase configuration (Damas em movimento)
const firebaseConfig = {
  apiKey: "AIzaSyAT85la9CrO7uRdDfFudsEv-ipon1sYV84",
  authDomain: "app-damas-em-movimento.firebaseapp.com",
  projectId: "app-damas-em-movimento",
  storageBucket: "app-damas-em-movimento.firebasestorage.app",
  messagingSenderId: "653818617629",
  appId: "1:653818617629:web:ef54f24d5a732891854bf4",
  measurementId: "G-N26CM8H0E6"
};

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;

// Initialize Firebase
const app = initializeApp(firebaseConfig);

let firestoreDb: Firestore;
try {
  firestoreDb = initializeFirestore(app, {
    experimentalAutoDetectLongPolling: true,
  });
} catch {
  firestoreDb = getFirestore(app);
}

export const db = firestoreDb;
export const auth = getAuth(app);

let analyticsInstance: Analytics | null = null;
if (typeof window !== 'undefined') {
  isSupported()
    .then((supported) => {
      if (supported) {
        analyticsInstance = getAnalytics(app);
      }
    })
    .catch(() => {
      // Analytics safely skipped in restricted iframe / browser environments
    });
}

export { analyticsInstance as analytics };
