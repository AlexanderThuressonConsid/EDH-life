import { useEffect } from 'react';

/** Browsers let the screen sleep again once the page has been hidden, so ask each time it returns. */
export function useKeepScreenAwake() {
  useEffect(() => {
    let isActive = true;
    let lock: WakeLockSentinel | undefined;

    const keepAwake = async () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
      try {
        const newLock = await navigator.wakeLock.request('screen');
        if (isActive) lock = newLock;
        else await newLock.release();
      } catch {
        // Refused, for example in low power mode. The game works anyway.
      }
    };

    void keepAwake();
    document.addEventListener('visibilitychange', keepAwake);
    return () => {
      isActive = false;
      document.removeEventListener('visibilitychange', keepAwake);
      void lock?.release();
    };
  }, []);
}
