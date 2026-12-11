import { installCtaTracking } from "../utils/analytics";
import { createFirebaseTracker } from "../utils/firebase-analytics";
import { getFirebaseConfig } from "../data/firebase";

const firebaseConfig = getFirebaseConfig({
  PUBLIC_FIREBASE_APP_ID: import.meta.env.PUBLIC_FIREBASE_APP_ID,
  PUBLIC_FIREBASE_MEASUREMENT_ID: import.meta.env.PUBLIC_FIREBASE_MEASUREMENT_ID,
});
const firebaseTracker = createFirebaseTracker(firebaseConfig);
installCtaTracking(firebaseTracker.track);
void firebaseTracker.initialize();
