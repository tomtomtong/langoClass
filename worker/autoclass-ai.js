// The AI lesson writer's API (docs/autoclass-ai-studio-plan.md, step 1; the prompts and checks are in
// lib/autoclass-ai.mjs). Three calls, all for a signed-in teacher, all paid for in tokens after the
// model has answered (so a failure costs the teacher nothing):
//   POST /api/autoclass/ai/outline  { topic, material, language, length }       → { title, items }
//   POST /api/autoclass/ai/shell    { id, title, outline, language, theme }     → { shell } (a script with no scenes)
//   POST /api/autoclass/ai/scene    { title, outline, index, language, theme }  → { scene, warnings }
// The studio edits the outline, asks for the shell and for each scene, then saves the lesson the usual
// way (PUT /api/autoclass/lessons/:id), so nothing is stored here.
import { MAX_LENGTH, MAX_MATERIAL, MAX_TOPIC, generateOutline, generateScene, generateShell, languageOf, normalizeOutline } from "../lib/autoclass-ai.mjs";
import { isLessonId } from "../lib/autoclass-script.mjs";
import { completeText } from "./ai.js";
import { AI_PRICES, spendTokens, tokenAccount } from "./autoclass-tokens.js";
import { json, readJson } from "./d1-store.js";

// Writing a scene is a few seconds; the longest waits are well under the CMS generation limit.
const AI_TIMEOUT_MS = 90000;

// The model call; the tests swap `model.complete` for a fake.
export const model = {
  complete: (env, messages, maxTokens) => completeText(env, messages, maxTokens, { title: "Lango Autoclass Writer", timeoutMs: AI_TIMEOUT_MS }),
};

export function aiRoute(method, path) {
  const m = path.match(/^\/api\/autoclass\/ai\/(outline|shell|scene)$/);
  if (!m) return null;
  return method === "POST" ? { kind: `ai-${m[1]}` } : { kind: "method" };
}

export async function autoclassAiApi(request, env, auth, kind) {
  const body = (await readJson(request)) || {};
  const language = languageOf(body.language);
  const theme = body.theme === "elderly" || body.theme === "mist" ? body.theme : "";
  let lastReply = "";
  const complete = async (messages, maxTokens) => (lastReply = await model.complete(env, messages, maxTokens));

  // Know the price and the balance before spending the model's time.
  const price = AI_PRICES[kind.slice(3)];
  const account = await tokenAccount(env, auth.teacherId);
  if (account.balance < price) return json({ message: "Not enough tokens.", needed: price, account }, 402);

  let result;
  try {
    if (kind === "ai-outline") result = await outline(complete, body, language);
    else if (kind === "ai-shell") result = await shell(complete, body, language, theme);
    else result = await scene(complete, body, language, theme);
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
  return made.ok ? { ok: true, title: made.title, items: made.items, note: "AI outline" } : { ok: false };
}

function outlineOf(body, language) {
  const items = normalizeOutline(body.outline, { language });
  return items.length > MAX_LENGTH + 2 ? items.slice(0, MAX_LENGTH + 2) : items;
}

async function shell(complete, body, language, theme) {
  if (!isLessonId(body.id)) return json({ message: "Give the lesson an id: 1–60 lowercase letters, digits or dashes." }, 400);
  const title = String(body.title || "").trim().slice(0, 120);
  if (!title) return json({ message: "The lesson needs a title." }, 400);
  const made = await generateShell(complete, { id: body.id, title, outline: outlineOf(body, language), language, theme });
  return made.ok ? { ok: true, shell: made.shell, note: "AI intro and outro" } : { ok: false, errors: made.errors };
}

async function scene(complete, body, language, theme) {
  const outline = outlineOf(body, language);
  const index = Number(body.index);
  if (!Number.isInteger(index) || index < 0 || index >= outline.length) return json({ message: "No such scene in the outline." }, 400);
  const made = await generateScene(complete, { title: String(body.title || "").slice(0, 120), outline, index, language, theme });
  return made.ok ? { ok: true, scene: made.scene, warnings: made.warnings, note: `AI scene: ${outline[index].title}`.slice(0, 120) } : { ok: false, errors: made.errors };
}
