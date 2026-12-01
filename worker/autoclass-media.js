// The autoclass picture library (docs/autoclass-cms-design.md, "圖：先搵 R2，搵唔到先生"). Every
// picture in the shared lesson media folder (MEDIA_FOLDER, R2 uploads/autoclass/_media/) has a row in
// D1 media_index (migrations/0006_media_index.sql) with a one-line description and keywords, written
// once by a vision model, so a teacher searches by meaning ("beehive", "蜜蜂") rather than file name.
// Using a picture that is already there costs no tokens.
//
// Only the lesson media folder is indexed: course uploads can hold a school's own photos, which
// other schools' teachers must not find.
//
// - A new upload (PUT /api/autoclass/media/:name) gets its row at once and is described in the
//   same request when it can be.
// - The hourly cron finds pictures with no row (uploaded before the index, or by a local render)
//   and describes a few that are still waiting.
// - An admin can run the same from POST /api/autoclass/media/index.
import { MEDIA_FOLDER } from "../lib/autoclass-script.mjs";

const PREFIX = `${MEDIA_FOLDER.slice(1)}/`;
const PICTURE = /\.(?:jpg|jpeg|png|webp)$/i;
const MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
const INWORLD_CHAT_URL = "https://api.inworld.ai/v1/chat/completions";
const VISION_MODEL = "google-ai-studio/gemini-2.5-flash";
const MAX_DESCRIBE_BYTES = 6 * 1024 * 1024;
const PROMPT = `This picture is for a lesson for older learners. Reply with JSON only:
{"description": "<one plain English sentence saying what the picture shows>",
 "keywords": ["<8 to 15 single words or short names: what is in it, in English, then the same words in Traditional Chinese>"]}`;

const nowIso = () => new Date().toISOString();

export function isLibraryPicture(key) {
  return String(key).startsWith(PREFIX) && PICTURE.test(key);
}

// A row for a picture, with keywords from its file name until it is described.
export async function indexPicture(env, key, { size = null, source = "upload" } = {}) {
  if (!isLibraryPicture(key)) return false;
  const words = nameWords(key);
  const result = await env.DB.prepare(
    `INSERT INTO media_index (key, url, size, keywords, source, created_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET size = excluded.size, described_at = NULL, describe_error = NULL, description = NULL, keywords = excluded.keywords`
  )
    .bind(key, `/${key}`, size, words, source, nowIso())
    .run();
  return Number(result?.meta?.changes || 0) > 0;
}

function nameWords(key) {
  return key
    .slice(PREFIX.length)
    .replace(/\.[a-z0-9]+$/i, "")
    .split(/[-_\s]+/)
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

// Asks the vision model what a picture shows → { description, keywords } or throws.
export async function describePicture(env, key, fetchImpl = fetch) {
  const apiKey = String(env.INWORLD_API_KEY || "").trim();
  if (!apiKey) throw new Error("INWORLD_API_KEY is not set.");
  const object = await env.UPLOADS?.get(key);
  if (!object) throw new Error("The picture is not in R2.");
  const bytes = new Uint8Array(await object.arrayBuffer());
  if (bytes.byteLength > MAX_DESCRIBE_BYTES) throw new Error("The picture is too big to describe.");
  const mime = MIME[key.split(".").pop().toLowerCase()] || "image/jpeg";
  const res = await fetchImpl(INWORLD_CHAT_URL, {
    method: "POST",
    headers: { Authorization: `Basic ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: String(env.INWORLD_VISION_MODEL || "").trim() || VISION_MODEL,
      messages: [
        {
          role: "user",
          content: [
            { type: "image_url", image_url: { url: `data:${mime};base64,${base64(bytes)}` } },
            { type: "text", text: `${PROMPT}\n\nFile name: ${key.slice(PREFIX.length)}` },
          ],
        },
      ],
      max_tokens: 400,
    }),
    signal: AbortSignal.timeout(45_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || data?.message || `Vision HTTP ${res.status}`);
  const content = data?.choices?.[0]?.message?.content;
  const text = Array.isArray(content) ? content.map((part) => part?.text || "").join("") : String(content || "");
  const parsed = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
  const description = String(parsed?.description || "").trim().slice(0, 300);
  const keywords = (Array.isArray(parsed?.keywords) ? parsed.keywords : []).map((k) => String(k).trim().toLowerCase()).filter(Boolean).slice(0, 20);
  if (!description) throw new Error("The model gave no description.");
  return { description, keywords };
}

function base64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

async function saveDescription(env, key, { description, keywords }) {
  await env.DB.prepare("UPDATE media_index SET description = ?, keywords = ?, described_at = ?, describe_error = NULL WHERE key = ?")
    .bind(description, [nameWords(key), ...keywords].join(" "), nowIso(), key)
    .run();
}

// Describes one picture now; a failure is kept on the row and never thrown.
export async function describeAndSave(env, key, fetchImpl) {
  try {
    await saveDescription(env, key, await describePicture(env, key, fetchImpl));
    return true;
  } catch (error) {
    await env.DB.prepare("UPDATE media_index SET describe_error = ? WHERE key = ?").bind(String(error?.message || error).slice(0, 200), key).run();
    return false;
  }
}

// Adds rows for pictures in the folder that have none → { added, cursor } (cursor is null at the end).
export async function scanLibrary(env, { cursor = undefined, limit = 500 } = {}) {
  if (!env.UPLOADS) return { added: 0, cursor: null };
  const listed = await env.UPLOADS.list({ prefix: PREFIX, cursor, limit });
  let added = 0;
  for (const object of listed.objects || []) {
    if (!PICTURE.test(object.key)) continue;
    const result = await env.DB.prepare("INSERT OR IGNORE INTO media_index (key, url, size, keywords, source, created_at) VALUES (?, ?, ?, ?, 'scan', ?)")
      .bind(object.key, `/${object.key}`, object.size ?? null, nameWords(object.key), nowIso())
      .run();
    added += Number(result?.meta?.changes || 0);
  }
  return { added, cursor: listed.truncated ? listed.cursor : null };
}

// Describes up to `limit` pictures still waiting (ones that failed are tried again after a day).
export async function describePending(env, limit = 10, fetchImpl) {
  const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
  const rows = await env.DB.prepare(
    "SELECT key FROM media_index WHERE described_at IS NULL AND (describe_error IS NULL OR created_at < ?) ORDER BY created_at LIMIT ?"
  )
    .bind(dayAgo, Math.max(1, Math.min(50, limit)))
    .all();
  let described = 0;
  for (const row of rows.results || []) if (await describeAndSave(env, row.key, fetchImpl)) described += 1;
  return { described, tried: (rows.results || []).length };
}

// The hourly cron: index new pictures, then describe a few.
export async function refreshLibrary(env) {
  let scanned = 0;
  let cursor;
  for (let page = 0; page < 5; page += 1) {
    const result = await scanLibrary(env, { cursor });
    scanned += result.added;
    if (!result.cursor) break;
    cursor = result.cursor;
  }
  return { scanned, ...(await describePending(env, 10)) };
}

// Pictures matching every word of `q` (in the description, keywords or name), best first. An empty
// query lists the newest.
export async function searchPictures(env, q, limit = 40) {
  const terms = String(q || "")
    .toLowerCase()
    .split(/[\s,，、]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 6);
  const cap = Math.max(1, Math.min(100, Number(limit) || 40));
  const haystack = "(lower(coalesce(description, '')) || ' ' || coalesce(keywords, '') || ' ' || lower(key))";
  let rows;
  if (!terms.length) {
    rows = await env.DB.prepare("SELECT * FROM media_index ORDER BY created_at DESC LIMIT ?").bind(cap).all();
  } else {
    // Each word must appear; the ones that match more words in the keywords come first.
    const where = terms.map(() => `${haystack} LIKE ?`).join(" AND ");
    const score = terms.map(() => "(CASE WHEN coalesce(keywords, '') LIKE ? THEN 1 ELSE 0 END)").join(" + ");
    const like = terms.map((t) => `%${t.replace(/[%_]/g, "")}%`);
    rows = await env.DB.prepare(`SELECT *, (${score}) AS score FROM media_index WHERE ${where} ORDER BY score DESC, created_at DESC LIMIT ?`)
      .bind(...like, ...like, cap)
      .all();
  }
  return (rows.results || []).map((row) => ({
    url: row.url,
    name: row.key.slice(PREFIX.length),
    description: row.description || "",
    described: Boolean(row.described_at),
  }));
}
