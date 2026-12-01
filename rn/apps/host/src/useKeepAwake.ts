// The screen stays on while a room is open. expo-keep-awake's own hook throws
// on the web when the browser never granted the lock (battery saver, a
// background tab), so the errors are caught here: the class still works.
import { useEffect } from "react";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";

const TAG = "lango-host-room";

export function useKeepAwake(active = true) {
  useEffect(() => {
    if (!active) return;
    activateKeepAwakeAsync(TAG).catch(() => {});
    return () => {
      Promise.resolve()
        .then(() => deactivateKeepAwake(TAG))
        .catch(() => {});
    };
  }, [active]);
}
