import type { FirebaseOptions } from "firebase/app";

// Shared public settings for the EyEagle Firebase project.
const sharedFirebaseConfig = {
  apiKey: "AIzaSyBpY-zQQcXP55VtUFiSZXCfw3M9HpFujsg",
  authDomain: "eyeagle-90800.firebaseapp.com",
  projectId: "eyeagle-90800",
  storageBucket: "eyeagle-90800.firebasestorage.app",
  messagingSenderId: "654054879812",
} satisfies FirebaseOptions;

type FirebaseEnvironment = {
  PUBLIC_FIREBASE_APP_ID?: string;
  PUBLIC_FIREBASE_MEASUREMENT_ID?: string;
};

export function getFirebaseConfig(environment: FirebaseEnvironment): FirebaseOptions | null {
  const appId = environment.PUBLIC_FIREBASE_APP_ID?.trim();
  const measurementId = environment.PUBLIC_FIREBASE_MEASUREMENT_ID?.trim();

  // Never fall back to another environment's app or stream.
  if (!appId || !measurementId) return null;
  return { ...sharedFirebaseConfig, appId, measurementId };
}
