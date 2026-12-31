// The family signed in on this screen, and how far they got in each lesson. Signed in, the server keeps it, so another
// device goes on from the same place; signed out, this device does, and hands it over at the next sign-in.
import { useEffect, useSyncExternalStore } from "react";
import { NO_ACCOUNT, movedPlace, placeOf, type FamilyAccount, type FamilyPlace, type HostApi } from "@lango/core";
import { FAMILY } from "./family.ts";
import { useHostSession } from "./HostSession.tsx";
import { loadJson, removeKey, saveJson } from "./storage";

const PLACES_KEY = "lango_play_places";
const herePlaces = () => loadJson<FamilyPlace[]>(PLACES_KEY, []);

type State = FamilyAccount & { ready: boolean };
let state: State = { ...NO_ACCOUNT, ready: false, progress: FAMILY ? herePlaces() : [] };
const listeners = new Set<() => void>();
function set(next: State) {
  state = next;
  listeners.forEach((tell) => tell());
}

let loading: Promise<void> | null = null;
// `fresh`: with what the parent app says now, while something is being bought there.
export function loadAccount(api: HostApi, fresh = false): Promise<void> {
  loading ??= api
    .family(fresh)
    .then(async (account) => {
      if (!account.signedIn) return set({ ...account, ready: true, progress: herePlaces() });
      // What was played here before signing in, where the account knows nothing newer.
      for (const place of herePlaces()) {
        const known = placeOf(account.progress, place.lessonId);
        if (known && known.at >= place.at) continue;
        if (place.finished) await api.saveFamilyPlace(place.lessonId, { stars: place.stars });
        if (place.scene >= 0) await api.saveFamilyPlace(place.lessonId, { scene: place.scene });
        account.progress = [{ ...place, stars: Math.max(place.stars, known?.stars || 0), finished: place.finished || !!known?.finished }, ...account.progress.filter((item) => item !== known)];
      }
      removeKey(PLACES_KEY);
      set({ ...account, ready: true });
    })
    .catch(() => set({ ...state, ready: true }))
    .finally(() => (loading = null));
  return loading;
}

export function useFamilyAccount(): State {
  const { api } = useHostSession();
  useEffect(() => {
    if (FAMILY && !state.ready) void loadAccount(api);
  }, [api]);
  return useSyncExternalStore((tell) => (listeners.add(tell), () => listeners.delete(tell)), () => state);
}

// A scene came on, or the lesson was played to its end.
export function savePlace(api: HostApi, lessonId: string, step: { scene: number } | { stars: number }) {
  const progress = [movedPlace(placeOf(state.progress, lessonId), lessonId, step, Date.now()), ...state.progress.filter((item) => item.lessonId !== lessonId)];
  set({ ...state, progress });
  if (!state.signedIn) return saveJson(PLACES_KEY, progress);
  // One lost on the way is made up for by the next scene. A sign-in that has run out goes on on this device.
  api.saveFamilyPlace(lessonId, step).catch((err) => {
    if (err?.status !== 401) return;
    set({ ...NO_ACCOUNT, privacy: state.privacy, ready: true, canSignIn: true, progress: state.progress });
    saveJson(PLACES_KEY, state.progress);
  });
}

export async function signOutFamily(api: HostApi) {
  await api.familySignOut();
  set({ ...NO_ACCOUNT, privacy: state.privacy, ready: true, canSignIn: true, progress: herePlaces() });
}
