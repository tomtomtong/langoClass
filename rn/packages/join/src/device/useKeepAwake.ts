// The screen stays on through a class (web; public/join-awake.js). A student
// who sits and listens would otherwise see the phone go dark, lose the
// connection and miss the next question. Browsers drop the lock when the tab
// is hidden and some only grant it after a tap, so it is asked for again.
import { useEffect } from "react";

export function useKeepAwake(active: boolean) {
  useEffect(() => {
    if (!active || typeof document === "undefined") return;
    const wakeLock = (navigator as any).wakeLock;
    if (!wakeLock?.request) return;
    let lock: any = null;
    let stopped = false;
    const take = async () => {
      if (stopped || lock || document.visibilityState !== "visible") return;
      try {
        lock = await wakeLock.request("screen");
        if (stopped) {
          lock.release().catch(() => {});
          lock = null;
          return;
        }
        lock.addEventListener("release", () => {
          lock = null;
        });
      } catch {
        /* battery saver or an older browser: the class still works */
      }
    };
    const onVisible = () => void take();
    document.addEventListener("visibilitychange", onVisible);
    document.addEventListener("pointerdown", onVisible, { passive: true });
    void take();
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVisible);
      document.removeEventListener("pointerdown", onVisible);
      lock?.release().catch(() => {});
      lock = null;
    };
  }, [active]);
}
