// The AI lesson writer's API (docs/autoclass-ai-studio-plan.md, step 1; the prompts and checks are in
// lib/autoclass-ai.mjs). Three calls, all for a signed-in teacher, all paid for in tokens after the
// model has answered (so a failure costs the teacher nothing):
//   POST /api/autoclass/ai/outline  { topic, material, language, length }       → { title, plan, visualStyle, styleWhy, items }
//   POST /api/autoclass/ai/shell    { id, title, plan, outline, language, theme, visualStyle } → { shell } (a script with no scenes)
//   POST /api/autoclass/ai/scene    { title, plan, outline, index, language, theme, pictures } → { scene, warnings, pictures }
//   POST /api/autoclass/ai/revise   { title, scene, instruction, language, theme } → { scene, warnings }
//   POST /api/autoclass/ai/picture  { prompt }                                  → { url } (a new picture, in the library)
//   POST /api/autoclass/ai/page     { url }                                     → { title, text, truncated } (a web page as material; free)
// A teacher may make AI_DAILY_LIMIT paid calls a day (Hong Kong time; env AUTOCLASS_AI_DAILY_LIMIT changes it):
// past that the answer is 429 and nothing is charged.
// `pictures` on a scene asks for pictures from the library (free) where they fit. A new picture is made
// only when the teacher asks for one (5 tokens).
// The studio edits the outline, asks for the shell and for each scene, then saves the lesson the usual
// way (PUT /api/autoclass/lessons/:id), so nothing is stored here.
import { MAX_INSTRUCTION, MAX_LENGTH, MAX_MATERIAL, MAX_TOPIC, checkScene, generateOutline, generateScene, generateShell, languageOf, normalizeOutline, reviseScene } from "../lib/autoclass-ai.mjs";
import { MEDIA_FOLDER, isLessonId } from "../lib/autoclass-script.mjs";
import { completeText } from "./ai.js";
import { readPage } from "./autoclass-reader.js";
import { AI_PRICES, spendTokens, tokenAccount } from "./autoclass-tokens.js";
import { indexPicture, searchPictures } from "./autoclass-media.js";
import { storeUpload } from "./course-files.js";
import { json, readJson } from "./d1-store.js";

// Writing a scene is a few seconds; the longest waits are well under the CMS generation limit.
const AI_TIMEOUT_MS = 90000;
const AI_IMAGE_TIMEOUT_MS = 120000;
export const AI_DAILY_LIMIT = 200; // a twelve-scene lesson is about 14 calls

// The start of today in Hong Kong time, as the ledger writes times (UTC ISO).
export function hkDayStart(now = new Date()) {
  const hk = new Date(now.getTime() + 8 * 3600 * 1000);
  return new Date(Date.UTC(hk.getUTCFullYear(), hk.getUTCMonth(), hk.getUTCDate()) - 8 * 3600 * 1000).toISOString();
}

export async function aiCallsToday(env, teacherId, now = new Date()) {
  const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM token_ledger WHERE teacher_id = ? AND kind = 'ai' AND at >= ?").bind(String(teacherId), hkDayStart(now)).first();
  return Number(row?.n || 0);
}

export function dailyLimit(env) {
  const n = Number(env?.AUTOCLASS_AI_DAILY_LIMIT);
  return Number.isInteger(n) && n > 0 ? n : AI_DAILY_LIMIT;
}

// The model call; the tests swap `model.complete` for a fake.
export const model = {
  complete: (env, messages, maxTokens) => completeText(env, messages, maxTokens, { title: "Lango Autoclass Writer", timeoutMs: AI_TIMEOUT_MS }),
  // A picture from the image router: a data URL.
  image: async (env, prompt) => {
    const base = String(env?.CMS_API_BASE || "https://newcms.lango.ai").replace(/\/$/, "");
    const response = await fetch(`${base}/api/router/image`, {
      method: "POST",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify({ prompt }),
      signal: AbortSignal.timeout(AI_IMAGE_TIMEOUT_MS),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.image) throw new Error(data?.message || `The image service answered ${response.status}.`);
    return String(data.image);
  },
};

export function aiRoute(method, path) {
  const m = path.match(/^\/api\/autoclass\/ai\/(outline|shell|scene|revise|picture|page)$/);
  if (!m) return null;
  return method === "POST" ? { kind: `ai-${m[1]}` } : { kind: "method" };
}

export async function autoclassAiApi(request, env, auth, kind) {
  const body = (await readJson(request)) || {};
  if (kind === "ai-page") {
    const page = await readPage(body.url);
    return page.ok ? json(page) : json({ message: page.message }, 422);
  }
  const language = languageOf(body.language);
  const theme = body.theme === "elderly" || body.theme === "mist" ? body.theme : "";
  let lastReply = "";
  const complete = async (messages, maxTokens) => (lastReply = await model.complete(env, messages, maxTokens));

  // Know the price and the balance before spending the model's time.
  const price = AI_PRICES[kind.slice(3)];
  const account = await tokenAccount(env, auth.teacherId);
  if (account.balance < price) return json({ message: "Not enough tokens.", needed: price, account }, 402);
  const limit = dailyLimit(env);
  if ((await aiCallsToday(env, auth.teacherId)) >= limit) return json({ message: `That is the most AI writing for one day (${limit} calls). It starts again tomorrow, Hong Kong time.`, limit }, 429);

  let result;
  try {
    if (kind === "ai-outline") result = await outline(complete, body, language);
    else if (kind === "ai-shell") result = await shell(complete, body, language, theme);
    else if (kind === "ai-revise") result = await revise(complete, body, language, theme);
    else if (kind === "ai-picture") result = await picture(env, body);
    else result = await scene(env, complete, body, language, theme);
  } catch (error) {
    console.error(JSON.stringify({ message: "autoclass_ai_failed", kind, error: String(error?.message || error) }));
    return json({ message: "The writer could not be reached. Nothing was charged. Try again." }, 502);
  }
  if (result instanceof Response) return result;
  if (!result.ok) console.error(JSON.stringify({ message: "autoclass_ai_refused", kind, errors: result.errors, reply: String(lastReply).slice(0, 300) }));
  if (!result.ok) return json({ message: result.message || "The writer could not make that. Nothing was charged. Try again.", errors: result.errors }, 422);

  const spent = await spendTokens(env, auth.teacherId, price, { kind: "ai", ref: crypto.randomUUID(), note: result.note });
  if (!spent.ok) return json({ message: "Not enough tokens.", needed: price, account: spent.account }, 402);
  const { ok, note, ...rest } = result;
  return json({ ok: true, ...rest, account: spent.account });
}

async function outline(complete, body, language) {
  const topic = String(body.topic || "").trim().slice(0, MAX_TOPIC);
  const material = String(body.material || "").trim().slice(0, MAX_MATERIAL);
  if (!topic && !material) return json({ message: "Say what the lesson is about." }, 400);
  const made = await generateOutline(complete, { topic, material, language, length: body.length });
  return made.ok ? { ok: true, title: made.title, plan: made.plan, visualStyle: made.visualStyle, styleWhy: made.styleWhy, items: made.items, note: "AI outline" } : { ok: false };
}

function outlineOf(body, language) {
  const items = normalizeOutline(body.outline, { language });
  return items.length > MAX_LENGTH + 2 ? items.slice(0, MAX_LENGTH + 2) : items;
}

async function shell(complete, body, language, theme) {
  if (!isLessonId(body.id)) return json({ message: "Give the lesson an id: 1–60 lowercase letters, digits or dashes." }, 400);
  const title = String(body.title || "").trim().slice(0, 120);
  if (!title) return json({ message: "The lesson needs a title." }, 400);
  const made = await generateShell(complete, { id: body.id, title, plan: String(body.plan || ""), outline: outlineOf(body, language), language, theme, visualStyle: body.visualStyle });
  return made.ok ? { ok: true, shell: made.shell, note: "AI intro and outro" } : { ok: false, errors: made.errors };
}

async function scene(env, complete, body, language, theme) {
  const outline = outlineOf(body, language);
  const index = Number(body.index);
  if (!Number.isInteger(index) || index < 0 || index >= outline.length) return json({ message: "No such scene in the outline." }, 400);
  const pictures = body.pictures === true;
  const made = await generateScene(complete, { title: String(body.title || "").slice(0, 120), plan: String(body.plan || ""), outline, index, language, theme, pictures });
  if (!made.ok) return { ok: false, errors: made.errors };
  const { scene: withPictures, attached } = pictures ? await attachPictures(env, made.scene, made.wants, { language, theme }) : { scene: made.scene, attached: [] };
  return { ok: true, scene: withPictures, warnings: made.warnings, pictures: attached, note: `AI scene: ${outline[index].title}`.slice(0, 120) };
}

// The pictures the model asked for, found in the library (free): the best match for each search.
// A scene that no longer passes the check with them goes back without any.
async function attachPictures(env, scene, wants, { language, theme }) {
  const next = structuredClone(scene);
  const attached = [];
  for (const { path, query } of wants || []) {
    const found = await searchPictures(env, query, 5).catch(() => []);
    const best = found.find((p) => p.described) || found[0];
    if (!best) continue;
    const parts = path.split(".");
    const last = parts.pop();
    const holder = parts.reduce((o, k) => o?.[k], next);
    if (!holder || holder.image) continue;
    holder[last] = best.url;
    attached.push({ path, query, url: best.url });
  }
  if (!attached.length) return { scene, attached };
  const checked = checkScene(next, { language, theme });
  return checked.ok ? { scene: checked.scene, attached } : { scene, attached: [] };
}

async function revise(complete, body, language, theme) {
  if (!body.scene || typeof body.scene !== "object") return json({ message: "Send the scene to change." }, 400);
  if (!String(body.instruction || "").trim()) return json({ message: "Say what to change." }, 400);
  const made = await reviseScene(complete, { title: String(body.title || "").slice(0, 120), scene: body.scene, instruction: String(body.instruction).slice(0, MAX_INSTRUCTION), language, theme });
  return made.ok ? { ok: true, scene: made.scene, warnings: made.warnings, note: "AI change" } : { ok: false, errors: made.errors };
}

// One new picture in the shared library, in one flat style, so the pictures of a lesson look alike. Its file
// name carries the words, so the library search finds it at once; the hourly job describes it later.
const PICTURE_STYLE = "A friendly flat illustration, soft warm colours, clean simple shapes, one clear subject centred on a plain light background, no text, no letters, no people's faces in close-up. Subject: ";
async function picture(env, body) {
  const prompt = String(body.prompt || "").replace(/\s+/g, " ").trim().slice(0, 200);
  if (!prompt) return json({ message: "Say what the picture shows." }, 400);
  const raw = await model.image(env, `${PICTURE_STYLE}${prompt}`);
  const match = String(raw).match(/^data:([^;,]+);base64,(.*)$/s);
  const type = (match?.[1] || "image/png").toLowerCase();
  const ext = type === "image/jpeg" || type === "image/jpg" ? "jpg" : type === "image/webp" ? "webp" : "png";
  const binary = atob((match ? match[2] : String(raw)).replace(/\s+/g, ""));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  if (!bytes.length) throw new Error("The image service sent an empty picture.");
  const slug = prompt.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30) || "picture";
  const name = `ai-${slug}-${crypto.randomUUID().slice(0, 6)}.${ext}`;
  const url = `${MEDIA_FOLDER}/${name}`;
  await storeUpload(env, url, bytes, { contentType: type });
  await indexPicture(env, url.slice(1), { size: bytes.length, source: "ai" });
  return { ok: true, url, note: `AI picture: ${prompt}`.slice(0, 120) };
}
