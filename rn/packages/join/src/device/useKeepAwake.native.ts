// The screen stays on through a class (iOS, Android). expo-keep-awake ships
// with every Expo app, Lango 3.0 included.
import { useEffect } from "react";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";

const TAG = "lango-join-class";

export function useKeepAwake(active: boolean) {
  useEffect(() => {
    if (!active) return;
    activateKeepAwakeAsync(TAG).catch(() => {});
    return () => {
      deactivateKeepAwake(TAG).catch(() => {});
    };
  }, [active]);
}
