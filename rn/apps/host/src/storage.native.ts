// The app's copy of storage.ts. The teacher's sign-in (it holds the token) is
// kept in the iOS Keychain / Android Keystore; the rest (language, elderly
// look, the open room with its class list, which can be too big for the
// Keystore) in a small file of the app's own. Both are read synchronously, so
// the first screen already knows who is signed in.
import * as SecureStore from "expo-secure-store";
import { File, Paths } from "expo-file-system";

const SECURE = new Set(["lango_host_next_auth"]);
const memory = new Map<string, string>();

function fileOf(key: string): File {
  return new File(Paths.document, `${key.replace(/[^a-z0-9_-]/gi, "_")}.json`);
}

function read(key: string): string | null {
  if (memory.has(key)) return memory.get(key)!;
  try {
    if (SECURE.has(key)) return SecureStore.getItem(key);
    const file = fileOf(key);
    return file.exists ? file.textSync() : null;
  } catch {
    return null;
  }
}

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = read(key);
    if (raw != null) memory.set(key, raw);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJson(key: string, value: unknown) {
  const raw = JSON.stringify(value);
  memory.set(key, raw);
  try {
    if (SECURE.has(key)) SecureStore.setItem(key, raw);
    else fileOf(key).write(raw);
  } catch {
    /* kept in memory for this run */
  }
}

export function removeKey(key: string) {
  memory.delete(key);
  try {
    if (SECURE.has(key)) void SecureStore.deleteItemAsync(key).catch(() => {});
    else {
      const file = fileOf(key);
      if (file.exists) file.delete();
    }
  } catch {
    /* ignore */
  }
}
