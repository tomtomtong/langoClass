// Which of a lesson's recordings are in the voice cache. Asking R2 for each of a lesson's 600 or so files took
// seven seconds every time a class opened, so the ones found are noted in one small file per lesson. A recording is
// named by what it says and is never changed or removed by the site, so a noted one is still there; the note is
// checked against R2 again once a day, in the background, in case one was deleted by hand.
import { VOICE_CACHE_PREFIX } from "./autoclass-lessons.js";

const AGAIN_MS = 24 * 60 * 60 * 1000;
const BATCH = 32;

const noteKey = (lessonId) => `${VOICE_CACHE_PREFIX}/ready-${lessonId}.json`;

async function inCache(env, pieces) {
  const found = [];
  for (let i = 0; i < pieces.length; i += BATCH) {
    const batch = pieces.slice(i, i + BATCH);
    const heads = await Promise.all(batch.map((piece) => env.UPLOADS.head(piece.r2Key)));
    batch.forEach((piece, n) => heads[n] && found.push(piece.key));
  }
  return found;
}

// `pieces`: [{ key, r2Key }]. Resolves with the Set of keys that have a recording.
export async function readyVoices(env, lessonId, pieces, { ctx, now = Date.now } = {}) {
  if (!env.UPLOADS) return new Set();
  const wanted = [...new Map(pieces.map((piece) => [piece.key, piece])).values()];
  const note = await env.UPLOADS.get(noteKey(lessonId)).then(async (object) => object && JSON.parse(await object.text())).catch(() => null);
  const noted = new Set(Array.isArray(note?.keys) ? note.keys : []);
  const known = wanted.filter((piece) => noted.has(piece.key)).map((piece) => piece.key);
  const fresh = await inCache(env, wanted.filter((piece) => !noted.has(piece.key)));
  const ready = new Set([...known, ...fresh]);

  const write = (keys, at) => env.UPLOADS.put(noteKey(lessonId), JSON.stringify({ at, keys }), { httpMetadata: { contentType: "application/json", cacheControl: "no-store" } });
  const later = (work) => {
    const quiet = work.catch((error) => console.error(JSON.stringify({ message: "autoclass_voice_note_failed", lessonId, error: error instanceof Error ? error.message : String(error) })));
    if (ctx?.waitUntil) ctx.waitUntil(quiet);
    return quiet;
  };
  if (known.length && now() - (Number(note?.at) || 0) > AGAIN_MS) void later(inCache(env, wanted).then((keys) => write(keys, now())));
  else if (fresh.length) await later(write([...ready], known.length ? note.at : now()));
  return ready;
}
