import type { FirebaseOptions } from "firebase/app";
import type { CtaEventLogger, CtaEventName, CtaParameters } from "./analytics";

async function loadFirebaseAnalytics(firebaseConfig: FirebaseOptions | null): Promise<CtaEventLogger | null> {
  // Firebase Analytics needs browser APIs; never initialize it during Astro SSR.
  if (!firebaseConfig || typeof window === "undefined" || typeof document === "undefined") return null;

  const [appSdk, analyticsSdk] = await Promise.all([
    import("firebase/app"),
    import("firebase/analytics"),
  ]);
  if (!(await analyticsSdk.isSupported())) return null;

  const app = appSdk.getApps().find((existing) => existing.options.appId === firebaseConfig.appId)
    ?? appSdk.initializeApp(firebaseConfig);
  const analytics = analyticsSdk.getAnalytics(app);

  return (name, parameters) => analyticsSdk.logEvent(analytics, name, parameters);
}

export function createFirebaseTracker(
  firebaseConfig: FirebaseOptions | null,
  loadAnalytics: () => Promise<CtaEventLogger | null> = () => loadFirebaseAnalytics(firebaseConfig),
) {
  let initialization: Promise<void> | undefined;
  let logger: CtaEventLogger | null | undefined;
  const pending: { name: CtaEventName; parameters: CtaParameters }[] = [];

  const logSafely: CtaEventLogger = (name, parameters) => {
    try {
      logger?.(name, parameters);
    } catch {
      // A blocked analytics request must not affect the visitor's action.
    }
  };

  const initialize = (): Promise<void> => {
    initialization ??= Promise.resolve()
      .then(loadAnalytics)
      .then((analyticsLogger) => {
        logger = analyticsLogger;
        for (const event of pending.splice(0)) logSafely(event.name, event.parameters);
      })
      .catch(() => {
        logger = null;
        pending.length = 0;
      });
    return initialization;
  };

  const track: CtaEventLogger = (name, parameters) => {
    if (logger === null) return;
    if (logger) {
      logSafely(name, parameters);
      return;
    }
    // Capture the two agreed attributes at click time, while the SDK loads.
    pending.push({ name, parameters: { page: parameters.page, section: parameters.section } });
    void initialize();
  };

  return { initialize, track };
}
