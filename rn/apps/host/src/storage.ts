// Small settings the host keeps between visits: the signed-in teacher, the
// language and the elderly look. The web keeps them in localStorage (like
// public/host.js savePrefs); the app uses storage.native.ts.
import "./demoRoom.ts";

const memory = new Map<string, string>();

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = storage()?.getItem(key) ?? memory.get(key) ?? null;
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJson(key: string, value: unknown) {
  const raw = JSON.stringify(value);
  memory.set(key, raw);
  try {
    storage()?.setItem(key, raw);
  } catch {
    /* private mode */
  }
}

export function removeKey(key: string) {
  memory.delete(key);
  try {
    storage()?.removeItem(key);
  } catch {
    /* ignore */
  }
}
