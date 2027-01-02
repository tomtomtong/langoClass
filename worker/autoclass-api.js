// Autoclass lesson API (docs/autoclass-step2-plan.md). Like the page, it exists only while the
// Worker has AUTOCLASS=1 (autoclass-page.js).
//
//   PUT  /api/autoclass/lessons/:id          teacher  save a lesson script (400 with errors if invalid)
//   GET  /api/autoclass/lessons/:id          teacher  the script, the latest render, the published one
//   POST /api/autoclass/lessons/:id/render   teacher  render the saved script → { jobId, status }
//   POST /api/autoclass/lessons/:id/cleanup  teacher  remove old render folders now (autoclass-cleanup.js)
//   GET  /api/autoclass/jobs/:jobId          teacher  render status (as the lecture video jobs)
//   GET  /api/autoclass/lessons/:id/cues     anyone   the published cues, for /autoclass.html?lesson=<id>
//   GET  /api/autoclass/lessons/:id/live     anyone   the script to play. Of a lesson sold to families (family-shelf.js),
//        both are for teachers and the families that may play it
//   PUT  /api/autoclass/lessons/:id/local-render/:renderId/files/<path>   teacher  one file of a render made
//        on the teacher's own computer (scripts/autoclass-render-local.mjs): the video, mp3s, cues.json
//   POST /api/autoclass/lessons/:id/local-render/:renderId/publish        teacher  point the lesson at it
//   PUT  /api/autoclass/media/:name          teacher  upload a quiz picture or sound clip (the raw
//                                                     bytes) to /uploads/autoclass/_media/<name>; up to 20 MB
//   GET  /api/autoclass/library              teacher  published lessons a section can play, own first
//   GET  /api/autoclass/mine                 teacher  the teacher's own lessons, with what is rendering or live
//   GET  /api/autoclass/answers?exercise=    teacher  what students said to open questions in the teacher's
//        own rooms (answer-store.js), newest first; ?exercise= narrows it to one question
//   GET  /api/autoclass/lessons/:id/template teacher  the script of a published lesson (or the teacher's own), to start from
//   GET  /api/autoclass/media?q=             teacher  search the picture library (autoclass-media.js)
//   POST /api/autoclass/media/index          admin    { describe } index new pictures and describe some now
//   GET  /api/autoclass/lessons              admin    every lesson, with what is published or taken down
//   POST /api/autoclass/lessons/:id/takedown admin    { down: true|false, reason } stop serving its cues, or undo
//   GET  /api/autoclass/lessons/:id/estimate teacher  what a render would cost now, and the teacher's tokens
//   POST /api/autoclass/ai/{outline,shell,scene} teacher  write a lesson with a model (autoclass-ai.js), paid in tokens
//   GET  /api/autoclass/tokens/me            teacher  the teacher's tokens and history (autoclass-tokens.js)
//   GET  /api/autoclass/tokens               admin    the default allowance and every account
//   PUT  /api/autoclass/tokens/settings      admin    { defaultMonthly }
//   PUT  /api/autoclass/tokens/:teacherId    admin    { monthly } (null = the default)
//   POST /api/autoclass/tokens/:teacherId/grant  admin  { amount, reason } extra tokens (negative takes back)
//   GET  /api/autoclass/tokens/:teacherId/ledger admin  one teacher's history
//
// A render (POST .../render, body { maxTokens } optional) is charged when it starts: 402 when the
// teacher has too few tokens, 409 when it would cost more than maxTokens. A failed job is refunded.
import { scenePictures } from "./autoclass-scene-pictures.js";
import { mayReadLesson } from "./family-shelf.js";
import { readAnswers } from "./answer-store.js";
import { autoclassEnabled } from "./autoclass-page.js";
import { json, readJson, requireAdmin, requireTeacher, sameId } from "./d1-store.js";
import { VOICE_CACHE_PREFIX, listLessons, publishRender, readLesson, renderFolder, scriptHash, writeLesson } from "./autoclass-lessons.js";
import { readyVoices } from "./autoclass-voice-ready.js";
import { moreResultLineTexts, withMoreResultLines } from "../lib/autoclass-more-lines.mjs";
import { MEDIA_FOLDER, MEDIA_NAME, isLessonId, lessonWarnings, spokenLines, validateLessonScript } from "../lib/autoclass-script.mjs";
import { madeCover } from "./lesson-covers.js";
import { cleanLessonRenders } from "./autoclass-cleanup.js";
import { reportCallLine } from "./report-whatsapp.js";
import { storeUpload } from "./course-files.js";
import { SAFE_NAME } from "./autoclass-job.js";
import { putStream } from "./video-job.js";
import { describeAndSave, describePending, indexPicture, isLibraryPicture, scanLibrary, searchPictures } from "./autoclass-media.js";
import { speakAsTommy, speakLangCode } from "./ai.js";
import { aiRoute, autoclassAiApi } from "./autoclass-ai.js";
import { MANDARIN_VOICE, isMandarin, voiceKey } from "../video-container/voice.mjs";
import { PAUSE_MARK, hasVoiceTags, pauseChunks, splitVoiceSegments, stripPauseMarks } from "../video-container/autoclass/voice-segments.mjs";
import {
  estimateRender,
  grantTokens,
  listTokenAccounts,
  refundRender,
  saveTokenSettings,
  setMonthlyAllowance,
  spendTokens,
  tokenAccount,
  tokenLedger,
  tokenSettings,
} from "./autoclass-tokens.js";

const TERMINAL = new Set(["completed", "failed", "missing"]);
const JOB_ID = /^[A-Za-z0-9_-]{1,80}$/;

export function autoclassRoute(method, pathname) {
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  const ai = aiRoute(method, path);
  if (ai) return ai;
  if (path === "/api/autoclass/lessons") return method === "GET" ? { kind: "list" } : { kind: "method" };
  if (path === "/api/autoclass/library") return method === "GET" ? { kind: "library" } : { kind: "method" };
  if (path === "/api/autoclass/mine") return method === "GET" ? { kind: "mine" } : { kind: "method" };
  if (path === "/api/autoclass/answers") return method === "GET" ? { kind: "answers" } : { kind: "method" };
  if (path === "/api/autoclass/media") return method === "GET" ? { kind: "media-search" } : { kind: "method" };
  if (path === "/api/autoclass/media/index") return method === "POST" ? { kind: "media-index" } : { kind: "method" };
  if (path === "/api/autoclass/tokens") return method === "GET" ? { kind: "tokens-list" } : { kind: "method" };
  if (path === "/api/autoclass/tokens/me") return method === "GET" ? { kind: "tokens-me" } : { kind: "method" };
  if (path === "/api/autoclass/tokens/settings") return method === "PUT" ? { kind: "tokens-settings" } : { kind: "method" };
  let m = path.match(/^\/api\/autoclass\/tokens\/([^/]{1,80})(?:\/(grant|ledger))?$/);
  if (m) {
    const [, teacherId, sub] = m;
    if (!sub) return method === "PUT" ? { kind: "tokens-monthly", teacherId: decodeSafe(teacherId) } : { kind: "method" };
    if (sub === "grant") return method === "POST" ? { kind: "tokens-grant", teacherId: decodeSafe(teacherId) } : { kind: "method" };
    return method === "GET" ? { kind: "tokens-ledger", teacherId: decodeSafe(teacherId) } : { kind: "method" };
  }
  m = path.match(/^\/api\/autoclass\/lessons\/([^/]+)(?:\/(render|cues|live|voice|cleanup|takedown|estimate|template))?$/);
  if (m) {
    const [, id, sub] = m;
    if (sub === "estimate") return method === "GET" ? { kind: "estimate", id } : { kind: "method" };
    if (sub === "template") return method === "GET" ? { kind: "template", id } : { kind: "method" };
    if (sub === "takedown") return method === "POST" ? { kind: "takedown", id } : { kind: "method" };
    if (!sub && (method === "PUT" || method === "GET")) return { kind: method === "PUT" ? "save" : "read", id };
    if (sub === "render" && method === "POST") return { kind: "render", id };
    if (sub === "cleanup" && method === "POST") return { kind: "cleanup", id };
    if (sub === "cues" && (method === "GET" || method === "HEAD")) return { kind: "cues", id };
    if (sub === "live" && (method === "GET" || method === "HEAD")) return { kind: "live", id };
    if (sub === "voice" && method === "POST") return { kind: "voice", id };
    return { kind: "method" };
  }
  m = path.match(/^\/api\/autoclass\/lessons\/([^/]+)\/local-render\/([A-Za-z0-9_-]{8,80})\/(files\/.+|publish)$/);
  if (m) {
    const [, id, renderId, rest] = m;
    if (rest === "publish") return method === "POST" ? { kind: "local-publish", id, renderId } : { kind: "method" };
    return method === "PUT" ? { kind: "local-file", id, renderId, name: decodeSafe(rest.slice("files/".length)) } : { kind: "method" };
  }
  m = path.match(/^\/api\/autoclass\/media\/([^/]+)$/);
  if (m) return method === "PUT" ? { kind: "media", name: m[1] } : { kind: "method" };
  m = path.match(/^\/api\/autoclass\/jobs\/([^/]+)$/);
  if (m) return method === "GET" ? { kind: "job", jobId: m[1] } : { kind: "method" };
  if (path === "/api/autoclass" || path.startsWith("/api/autoclass/")) return { kind: "missing" };
  return null;
}

export async function handleAutoclassApi(request, env, url, ctx) {
  const route = autoclassRoute(request.method, url.pathname);
  if (!route) return null;
  if (!autoclassEnabled(env)) return json({ message: "Not found." }, 404);
  if (route.kind === "missing") return json({ message: "Not found." }, 404);
  if (route.kind === "method") return json({ message: "Method not allowed." }, 405);
  if (route.id != null && !isLessonId(route.id)) return json({ message: "Lesson ids are 1–60 lowercase letters, digits or dashes." }, 400);

  // A lesson families pay for is not read by just anyone who has its id.
  if ((route.kind === "cues" || route.kind === "live") && !(await mayReadLesson(request, env, route.id))) {
    return json({ code: "shut", message: "Sign in to play this lesson." }, 401);
  }
  if (route.kind === "cues") return publishedCues(env, route.id);
  if (route.kind === "live") return liveLessonPayload(env, route.id, ctx);
  if (route.kind === "voice") return synthesizeLessonVoice(request, env, route.id);

  // An admin's own actions: every lesson, and taking one down (or putting it back). Lessons need no
  // approval: teachers' tokens pay for renders (docs/autoclass-cms-design.md), and an admin takes a
  // lesson down if it should not be shown.
  if (route.kind === "list" || route.kind === "takedown") {
    const admin = await requireAdmin(request, env);
    if (admin instanceof Response) return admin;
    return route.kind === "list" ? listLessonsApi(env) : takeDownLesson(request, env, admin, route.id);
  }
  if (route.kind === "media-index") {
    const admin = await requireAdmin(request, env);
    if (admin instanceof Response) return admin;
    const body = (await readJson(request)) || {};
    const scanned = await scanLibrary(env, { cursor: body.cursor || undefined });
    const described = await describePending(env, Number(body.describe) || 10);
    return json({ ok: true, added: scanned.added, cursor: scanned.cursor, ...described });
  }
  if (route.kind.startsWith("tokens-") && route.kind !== "tokens-me") {
    const admin = await requireAdmin(request, env);
    if (admin instanceof Response) return admin;
    return adminTokensApi(request, env, admin, route);
  }

  const auth = await requireTeacher(request, env);
  if (auth instanceof Response) return auth;
  if (route.kind.startsWith("ai-")) return autoclassAiApi(request, env, auth, route.kind);
  if (route.kind === "library") return libraryApi(env, auth);
  if (route.kind === "mine") return mineApi(env, auth);
  if (route.kind === "answers") return answersApi(env, auth, url);
  if (route.kind === "media-search") return json({ ok: true, pictures: await searchPictures(env, url.searchParams.get("q"), url.searchParams.get("limit")) });
  if (route.kind === "template") {
    const lesson = await readLesson(env, route.id);
    const usable = lesson && (sameId(lesson.teacherId, auth.teacherId) || (lesson.published && !lesson.takenDown));
    if (!usable) return json({ message: "Lesson not found." }, 404);
    return json({ ok: true, script: lesson.script });
  }
  if (route.kind === "tokens-me") {
    return json({ ok: true, account: await tokenAccount(env, auth.teacherId), ledger: await tokenLedger(env, auth.teacherId, 30) });
  }
  if (route.kind === "estimate") {
    const lesson = await ownLesson(env, auth, route.id);
    if (lesson instanceof Response) return lesson;
    const checked = validateLessonScript(lesson.script);
    if (!checked.ok) return json({ message: "The saved script has problems.", errors: checked.errors }, 400);
    return json({ ok: true, estimate: await estimateRender(env, checked.script), account: await tokenAccount(env, auth.teacherId) });
  }
  if (route.kind === "media") return saveMedia(request, env, route.name);
  if (route.kind === "local-file") return saveLocalRenderFile(request, env, auth, route);
  if (route.kind === "local-publish") return publishLocalRender(env, auth, route);
  if (route.kind === "save") return saveLesson(request, env, auth, route.id, ctx);
  if (route.kind === "read") return readLessonApi(env, auth, route.id);
  if (route.kind === "cleanup") {
    const lesson = await ownLesson(env, auth, route.id);
    if (lesson instanceof Response) return lesson;
    return json({ ok: true, ...(await cleanLessonRenders(env, route.id)) });
  }
  if (route.kind === "render") return startRender(request, env, auth, route.id, publicOrigin(env, url));
  return jobStatus(env, auth, route.jobId);
}

async function saveLesson(request, env, auth, id, ctx) {
  const body = await readJson(request);
  const input = body && typeof body.script === "object" ? body.script : body;
  if (input && typeof input === "object" && input.id == null) input.id = id;
  const checked = validateLessonScript(input);
  if (!checked.ok) return json({ message: "The lesson script has problems.", errors: checked.errors }, 400);
  if (input.id !== id) return json({ message: `The script's id is "${input.id}", not "${id}".` }, 400);
  const existing = await readLesson(env, id);
  if (existing && !sameId(existing.teacherId, auth.teacherId)) return json({ message: "Another teacher already has a lesson with this id." }, 403);
  const now = new Date().toISOString();
  const lesson = { ...(existing || { id, teacherId: auth.teacherId, createdAt: now }), script: input, updatedAt: now };
  await writeLesson(env, lesson);
  // Not errors: the lesson is saved. They tell the author where it strays from docs/autoclass-lesson-rules.md.
  // The five most recently saved other lessons, to catch a course that reuses their music and cues.
  const recent = (await listLessons(env).catch(() => []))
    .filter((other) => other.id !== id)
    .slice(0, 5)
    .map((other) => other.script);
  // Tommy's lines are voiced now, in the background, so the first class does not wait for them (see warmLessonVoices).
  // What the 30 s after a response does not reach is finished by the hourly run and, at the latest, by the class itself.
  if (ctx?.waitUntil) {
    ctx.waitUntil(
      warmLessonVoices(env, id, { budgetMs: SAVE_WARM_MS }).catch((error) =>
        console.error(JSON.stringify({ message: "autoclass_voice_warm_failed", lessonId: id, error: error instanceof Error ? error.message : String(error) }))
      )
    );
  }
  return json({ ok: true, lesson: await lessonView(env, lesson), warnings: lessonWarnings(checked.script, { recent }) }, existing ? 200 : 201);
}

const MAX_MEDIA_BYTES = 20 * 1024 * 1024;
// One file of a render made on the teacher's computer: the see-through video is about 65 MB.
const MAX_LOCAL_FILE_BYTES = 150 * 1024 * 1024;
const LOCAL_TYPES = { mp4: "video/mp4", webm: "video/webm", mp3: "audio/mpeg", json: "application/json" };

function decodeSafe(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return "";
  }
}

// A render made on the teacher's own computer (much faster than the container) is uploaded file by
// file, then published. The names are the ones the renderer lists (SAFE_NAME); lines Tommy voiced
// fresh (_voice/<key>.mp3) go into the shared voice cache, as for a container render.
async function saveLocalRenderFile(request, env, auth, { id, renderId, name }) {
  const lesson = await ownLesson(env, auth, id);
  if (lesson instanceof Response) return lesson;
  if (!env.UPLOADS) return json({ message: "File storage is not configured." }, 500);
  if (!SAFE_NAME.test(name)) return json({ message: "That file name is not allowed." }, 400);
  const size = Number(request.headers.get("content-length") || 0);
  if (!size) return json({ message: "The file is empty (send a Content-Length)." }, 400);
  if (size > MAX_LOCAL_FILE_BYTES) return json({ message: "At most 150 MB per file." }, 413);
  const key = name.startsWith("_voice/")
    ? `${VOICE_CACHE_PREFIX}/${name.slice("_voice/".length)}`
    : `${renderFolder(id, renderId).key}/${name}`;
  const type = LOCAL_TYPES[name.split(".").pop()] || "application/octet-stream";
  await putStream(env.UPLOADS, key, request, type);
  return json({ ok: true, name, size }, 201);
}

async function publishLocalRender(env, auth, { id, renderId }) {
  const lesson = await ownLesson(env, auth, id);
  if (lesson instanceof Response) return lesson;
  if (!env.UPLOADS) return json({ message: "File storage is not configured." }, 500);
  const folder = renderFolder(id, renderId);
  const cuesObject = await env.UPLOADS.get(`${folder.key}/cues.json`);
  if (!cuesObject) return json({ message: "Upload cues.json first." }, 400);
  let cues;
  try {
    cues = JSON.parse(await cuesObject.text());
  } catch {
    return json({ message: "cues.json is not valid." }, 400);
  }
  if (cues?.lessonId !== id) return json({ message: "These cues are for another lesson." }, 400);
  // The video the cues point at must be there before anyone plays it.
  for (const url of [cues.video, cues.videoAlpha].filter(Boolean)) {
    const here = String(url).startsWith(`${folder.url}/`);
    const found = here ? await env.UPLOADS.get(String(url).slice(1)) : null;
    if (!found) return json({ message: `Upload ${String(url).split("/").pop()} first.` }, 400);
  }
  const now = new Date().toISOString();
  await publishRender(env, id, {
    renderId,
    scriptHash: await scriptHash(lesson.script),
    mediaUrl: folder.url,
    startedAt: now,
    at: now,
  });
  await cleanLessonRenders(env, id).catch((error) =>
    console.error(JSON.stringify({ message: "autoclass_clean_failed", lessonId: id, error: String(error?.message || error) })));
  return json({ ok: true, playUrl: `/autoclass.html?lesson=${encodeURIComponent(id)}` });
}

// One shared folder for every lesson's quiz media; a new upload under the same name replaces the old.
async function saveMedia(request, env, name) {
  if (!MEDIA_NAME.test(name)) return json({ message: "Name it like kai-tak.jpg: lowercase letters, digits, - or _, then .jpg .jpeg .png .webp .mp3 .m4a or .mp4." }, 400);
  if (!env.UPLOADS) return json({ message: "File storage is not configured." }, 500);
  const bytes = await request.arrayBuffer();
  if (!bytes.byteLength) return json({ message: "The file is empty." }, 400);
  if (bytes.byteLength > MAX_MEDIA_BYTES) return json({ message: "At most 20 MB." }, 413);
  const url = `${MEDIA_FOLDER}/${name}`;
  await storeUpload(env, url, bytes);
  // A picture joins the library now, and is described while the teacher waits (a few seconds).
  const key = url.slice(1);
  let described = false;
  if (isLibraryPicture(key)) {
    await indexPicture(env, key, { size: bytes.byteLength });
    described = await describeAndSave(env, key);
  }
  return json({ ok: true, url, size: bytes.byteLength, described }, 201);
}

async function readLessonApi(env, auth, id) {
  const lesson = await ownLesson(env, auth, id);
  if (lesson instanceof Response) return lesson;
  return json({ ok: true, lesson: await lessonView(env, lesson) });
}

async function startRender(request, env, auth, id, origin) {
  if (!env.AUTOCLASS_VIDEO) return json({ message: "The lesson renderer is not configured." }, 500);
  const lesson = await ownLesson(env, auth, id);
  if (lesson instanceof Response) return lesson;
  const checked = validateLessonScript(lesson.script);
  if (!checked.ok) return json({ message: "The saved script has problems.", errors: checked.errors }, 400);
  const hash = await scriptHash(lesson.script);

  // One render per lesson at a time: a second request gets the one already running.
  if (lesson.render?.jobId) {
    const running = await jobState(env, lesson.render.jobId).catch(() => null);
    if (running && !TERMINAL.has(running.status)) {
      return json({ ok: true, jobId: lesson.render.jobId, status: running.status, alreadyRunning: true, stale: lesson.render.scriptHash !== hash }, 202);
    }
    // The last one failed (or was lost) and nobody asked for its status: refund it now.
    if (running?.status === "failed" || running?.status === "missing") await refundRender(env, lesson.render.jobId);
  }

  // The cost, checked against what the teacher agreed to and charged before the job starts.
  const body = (await readJson(request).catch(() => null)) || {};
  const estimate = await estimateRender(env, checked.script);
  const maxTokens = body.maxTokens == null ? null : Number(body.maxTokens);
  if (maxTokens != null && estimate.tokens > maxTokens) {
    return json({ message: `This render now costs ${estimate.tokens} tokens, more than the ${maxTokens} you agreed to.`, estimate }, 409);
  }
  const jobId = crypto.randomUUID().replace(/-/g, "");
  const paid = await spendTokens(env, auth.teacherId, estimate.tokens, { kind: "render", ref: jobId, note: `Render ${id}` });
  if (!paid.ok) {
    return json({ message: `This render costs ${estimate.tokens} tokens and you have ${paid.account.balance}. Ask a Lango admin for more, or wait for ${paid.account.nextRefill}.`, estimate, account: paid.account }, 402);
  }
  const mediaUrl = renderFolder(id, jobId).url;
  try {
    const res = await env.AUTOCLASS_VIDEO.getByName(jobId).fetch("http://autoclass/start", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jobId,
        meta: { lessonId: id, scriptHash: hash },
        lessonId: id,
        script: checked.script,
        lines: spokenLines(checked.script),
        mediaUrl,
        routerBase: routerBase(env),
        // The renderer reads lines Tommy has said before from here (the public /uploads route).
        voiceCacheUrl: `${origin}/${VOICE_CACHE_PREFIX}`,
        // Quiz pictures and sound clips (PUT /api/autoclass/media/:name), read the same way.
        mediaFilesUrl: `${origin}${MEDIA_FOLDER}`,
      }),
    });
    const job = await res.json();
    if (!res.ok) {
      await refundRender(env, jobId, "The render did not start");
      return json({ message: job?.error || "Could not start the lesson render." }, 502);
    }
    lesson.render = { jobId, scriptHash: hash, startedAt: new Date().toISOString(), tokens: estimate.tokens };
    await writeLesson(env, lesson);
    return json({ ok: true, jobId, status: job.status, tokens: estimate.tokens, account: paid.account }, 202);
  } catch (error) {
    console.error(JSON.stringify({ message: "autoclass_render_start_failed", lessonId: id, error: String(error?.message || error) }));
    await refundRender(env, jobId, "The render did not start").catch(() => null);
    return json({ message: "Could not start the lesson render." }, 502);
  }
}

async function jobStatus(env, auth, jobId) {
  if (!JOB_ID.test(jobId)) return json({ message: "Job id is required." }, 400);
  if (!env.AUTOCLASS_VIDEO) return json({ message: "The lesson renderer is not configured." }, 500);
  let job;
  try {
    job = await jobState(env, jobId);
  } catch (error) {
    console.error(JSON.stringify({ message: "autoclass_status_failed", jobId, error: String(error?.message || error) }));
    return json({ message: "Could not fetch the render status." }, 502);
  }
  if (job.status === "failed" || job.status === "missing") await refundRender(env, jobId);
  if (job.status === "missing") return json({ message: "Render job not found." }, 404);
  const lesson = job.lessonId ? await readLesson(env, job.lessonId) : null;
  if (!lesson || !sameId(lesson.teacherId, auth.teacherId)) return json({ message: "Render job not found." }, 404);
  return json({ ok: true, ...publicJob(job) });
}

async function publishedCues(env, id) {
  const lesson = await readLesson(env, id);
  const renderId = lesson?.published?.renderId;
  if (!renderId) return json({ message: `Lesson "${id}" has not been rendered yet.` }, 404);
  if (lesson.takenDown) return json({ message: `Lesson "${id}" was taken down.` }, 404);
  const object = await env.UPLOADS?.get(`${renderFolder(id, renderId).key}/cues.json`);
  if (!object) return json({ message: `Lesson "${id}" has no cues.` }, 404);
  // Published cues are public; the host app's web build on another address reads them too.
  return new Response(object.body, {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "access-control-allow-origin": "*" },
  });
}

// The pieces a spoken line is voiced in: one, or (with <zh>…</zh> / <yue>…</yue> tags) one per voice,
// each cached on its own under the key the renderer uses (video-container/autoclass/job.mjs makeVoice),
// so a Mandarin word in a Cantonese line is read by the Mandarin voice. The players say them in turn.
function voicePieces(line, language, rate, settings, turn) {
  if (turn) {
    const options = { language, speakingRate: rate, voice: turn.voice, reasoningContext: turn.reasoningContext };
    const key = voiceKey(turn.text, language, rate, options.voice, options.reasoningContext);
    return [{ text: turn.text, language, options, key, r2Key: `${VOICE_CACHE_PREFIX}/${key}.mp3`, url: `/${VOICE_CACHE_PREFIX}/${key}.mp3` }];
  }
  // A whole line with ⏸ in it (a results page says it in one go): the mark is never read out.
  const text = line.includes(PAUSE_MARK) ? stripPauseMarks(line).replace(/\s+/g, " ").trim() : line;
  const parts = hasVoiceTags(text) ? splitVoiceSegments(text, language) : [{ language, text }];
  return parts.map((part) => {
    const voice = part.language === "yue-HK" ? undefined : settings.inworldVoiceId;
    const options = {
      language: part.language,
      speakingRate: rate,
      voice: voice || (isMandarin(part.language) ? MANDARIN_VOICE : undefined),
      reasoningContext: voice ? settings.reasoningContext || undefined : undefined,
    };
    const key = voiceKey(part.text, part.language, rate, options.voice, options.reasoningContext);
    return { ...part, options, key, r2Key: `${VOICE_CACHE_PREFIX}/${key}.mp3`, url: `/${VOICE_CACHE_PREFIX}/${key}.mp3` };
  });
}

// Every line Tommy says and the chunks the players say it in (pauseChunks: a pause after each
// sentence, question and option). `chunks` holds only the lines that are cut; `texts` is every text
// that gets a recording: whole lines (a results page's own player says a line in one go) and chunks.
function lessonSpeech(script) {
  // The demo page's WhatsApp report scene says one more line after the goodbye (reportCallLine).
  const spoken = [...spokenLines(script), reportCallLine(script.voice?.language || "en-US")];
  const lines = [...new Set(spoken.map((s) => String(s || "").trim()).filter(Boolean))];
  const chunks = {};
  const texts = new Set(lines);
  // Both players already consume chunks in order. Use a speaker-qualified
  // lookup key for each turn, but only send its plain text to synthesis.
  const turns = new Map();
  const cast = new Map((script.cast || []).map((character) => [character.name, character]));
  for (const scene of script.scenes) {
    if (!scene.dialogue) continue;
    texts.delete(scene.say);
    chunks[scene.say] = scene.dialogue.map((turn) => {
      const key = `[${turn.speaker}] ${turn.text}`;
      turns.set(key, { ...cast.get(turn.speaker), text: turn.text });
      texts.add(key);
      return { text: key, speaker: turn.speaker, pause: 320 };
    });
  }
  for (const line of lines) {
    if (Object.hasOwn(chunks, line)) continue;
    const cut = pauseChunks(line);
    if (cut.length === 1 && cut[0].text === line) continue;
    chunks[line] = cut;
    cut.forEach((chunk) => texts.add(chunk.text));
  }
  // The shared extra lines for the results pages, said in one go. Last, so a lesson's own lines are voiced first.
  moreResultLineTexts(script).forEach((text) => texts.add(text));
  return { lines, chunks, texts: [...texts], turns };
}

// Live JSON playback payload: returns the validated lesson script + R2 voice cache map so the
// browser can play the lesson directly from JSON without rendering an MP4/WebM video. A line in
// more than one voice has `parts` (each { key, url, cached }) instead of one `url`. `chunks` gives,
// for a line said in chunks, each chunk's text (its recording is under `voices`) and the pause after it.
async function liveLessonPayload(env, id, ctx) {
  const lesson = await readLesson(env, id);
  if (!lesson?.script) return json({ message: `Lesson "${id}" was not found.` }, 404);
  if (lesson.takenDown) return json({ message: `Lesson "${id}" was taken down.` }, 404);
  const checked = validateLessonScript(lesson.script);
  if (!checked.ok) return json({ message: "The lesson script has problems.", errors: checked.errors }, 400);
  const script = checked.script;
  const language = script.voice?.language || "en-US";
  const rate = script.voice?.speakingRate || 1;
  const { lines: ownLines, chunks, texts: lines, turns } = lessonSpeech(script);
  const voices = {};
  const said = lines.map((text) => ({ text, pieces: voicePieces(text, language, rate, script.voice, turns.get(text)) }));
  const ready = await readyVoices(env, id, said.flatMap((line) => line.pieces), { ctx });
  for (const line of said) {
    const pieces = line.pieces.map(({ key, url }) => ({ key, url, cached: ready.has(key) }));
    voices[line.text] = pieces.length === 1 ? pieces[0] : { parts: pieces, cached: pieces.every((p) => p.cached) };
  }
  // An extra results line joins the class once its recording is there; until then Start does not wait for it.
  const own = new Set([...ownLines, ...Object.values(chunks).flatMap((cut) => cut.map((chunk) => chunk.text))]);
  for (const text of moreResultLineTexts(script)) if (!voices[text]?.cached && !own.has(text)) delete voices[text];
  const played = withMoreResultLines(script, (text) => Boolean(voices[text]?.cached));
  const renderId = lesson?.published?.renderId;
  const tommyVideo = renderId ? `${renderFolder(id, renderId).url}/tommy-talking.webm` : null;
  return new Response(
    JSON.stringify({ ok: true, id, script: played, scenePictures: scenePictures(script), cover: lessonCover(script), voices, chunks, tommyVideo, reportCall: reportCallLine(language) }),
    { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "access-control-allow-origin": "*" } }
  );
}

// One recording of the voice cache: found in R2, or voiced now and stored there. `cached` says which; a piece
// that could not be stored (no bucket) comes back as a data: URL.
async function voiceOnePiece(env, piece) {
  if (env.UPLOADS && (await env.UPLOADS.head(piece.r2Key))) return { key: piece.key, url: piece.url, cached: true };
  const speech = await speakAsTommy(env, piece.text, piece.options);
  if (env.UPLOADS && speech?.audioContent) {
    const raw = Uint8Array.from(atob(speech.audioContent), (c) => c.charCodeAt(0));
    await env.UPLOADS.put(piece.r2Key, raw, { httpMetadata: { contentType: "audio/mpeg", cacheControl: "public, max-age=31536000, immutable" } });
    return { key: piece.key, url: piece.url, cached: false };
  }
  return { key: piece.key, url: speech?.audioContent ? `data:audio/mpeg;base64,${speech.audioContent}` : "", cached: false };
}

// How long a save keeps voicing in the background: a response's waitUntil work is cut off 30 s after it.
const SAVE_WARM_MS = 24_000;
const WARM_LANES = 6;
// Cantonese and Mandarin are voiced by ElevenLabs: each line takes 10 to 30 s and it refuses more than a few at
// once (a dozen at once, 7 failed). Those lines get few lanes, and a failed line is tried again after a pause.
const SLOW_WARM_LANES = 3;
const WARM_RETRY_PAUSE_MS = [2000, 6000];
const isSlowVoice = (piece) => ["yue", "zh"].includes(speakLangCode(piece.language));
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Voices a saved lesson's lines before anyone opens the class, so Start does not wait for Tommy's text-to-speech
// (autoclass-live.js preloadLesson would otherwise make every missing line first). Lines go in the order the class
// says them (a line's chunks, as the players say them), then the whole lines only a results page uses. It stops
// starting new lines after `budgetMs`, so a long lesson is finished by the next run; one line failing never stops
// the others. Resolves with { total, missing, made, failed }.
export async function warmLessonVoices(env, id, { budgetMs = SAVE_WARM_MS, lanes = WARM_LANES, now = Date.now, retryPauseMs = WARM_RETRY_PAUSE_MS } = {}) {
  if (!env.UPLOADS) return { total: 0, missing: 0, made: 0, failed: 0 };
  const lesson = await readLesson(env, id);
  if (!lesson?.script || lesson.takenDown) return { total: 0, missing: 0, made: 0, failed: 0 };
  const checked = validateLessonScript(lesson.script);
  if (!checked.ok) return { total: 0, missing: 0, made: 0, failed: 0 };
  const script = checked.script;
  const language = script.voice?.language || "en-US";
  const rate = script.voice?.speakingRate || 1;
  const { lines, chunks, texts, turns } = lessonSpeech(script);
  const order = [];
  const seen = new Set();
  const add = (t) => {
    if (!seen.has(t)) {
      seen.add(t);
      order.push(t);
    }
  };
  for (const line of lines) (chunks[line] ? chunks[line].map((c) => c.text) : [line]).forEach(add);
  texts.forEach(add);
  // Every piece of every text, once (a piece shared by two texts is voiced once).
  const pieces = new Map();
  for (const text of order) {
    for (const piece of voicePieces(text, language, rate, script.voice, turns.get(text))) {
      if (!pieces.has(piece.key)) pieces.set(piece.key, piece);
    }
  }
  const todo = [];
  const all = [...pieces.values()];
  for (let i = 0; i < all.length; i += 32) {
    const batch = all.slice(i, i + 32);
    const found = await Promise.all(batch.map((piece) => env.UPLOADS.head(piece.r2Key)));
    batch.forEach((piece, n) => found[n] || todo.push(piece));
  }
  const deadline = now() + budgetMs;
  let made = 0;
  let failed = 0;
  const voiceWithRetry = async (piece) => {
    for (let attempt = 0; ; attempt += 1) {
      try {
        return await voiceOnePiece(env, piece);
      } catch (error) {
        const wait = retryPauseMs[attempt];
        if (wait == null || now() + wait >= deadline) throw error;
        await pause(wait);
      }
    }
  };
  // Fast and slow voices run side by side, each in its own lanes.
  const runLanes = (queue, laneCount) =>
    Promise.all(
      Array.from({ length: Math.min(laneCount, queue.length) }, async () => {
        while (queue.length && now() < deadline) {
          try {
            await voiceWithRetry(queue.shift());
            made += 1;
          } catch (error) {
            failed += 1;
            console.warn(JSON.stringify({ message: "autoclass_voice_warm_line_failed", lessonId: id, error: error instanceof Error ? error.message : String(error) }));
          }
        }
      }),
    );
  await Promise.all([runLanes(todo.filter((piece) => !isSlowVoice(piece)), lanes), runLanes(todo.filter(isSlowVoice), Math.min(lanes, SLOW_WARM_LANES))]);
  return { total: all.length, missing: todo.length, made, failed };
}

// The hourly run: finishes the lessons saved lately whose voices a save could not complete in its 30 s.
const WARM_RECENT_MS = 48 * 60 * 60 * 1000;
// Cantonese lessons voice about a dozen lines a minute, so a lesson saved lately can take several runs.
const WARM_CRON_MS = 9 * 60 * 1000;
export async function warmRecentLessonVoices(env, { budgetMs = WARM_CRON_MS, recentMs = WARM_RECENT_MS, now = Date.now, retryPauseMs } = {}) {
  const deadline = now() + budgetMs;
  const out = { lessons: 0, made: 0, failed: 0, missing: 0 };
  const recent = (await listLessons(env)).filter((lesson) => lesson.script && !lesson.takenDown && now() - Date.parse(lesson.updatedAt || 0) < recentMs);
  for (const lesson of recent) {
    const left = deadline - now();
    if (left <= 0) break;
    const result = await warmLessonVoices(env, lesson.id, { budgetMs: left, now, ...(retryPauseMs ? { retryPauseMs } : {}) });
    out.lessons += 1;
    out.made += result.made;
    out.failed += result.failed;
    out.missing += result.missing - result.made;
  }
  return out;
}

// Synthesizes a spoken line belonging to a lesson script on demand and stores it in the shared R2
// voice cache (/uploads/autoclass/_voice/<key>.mp3) so later plays are instant. A line in more than
// one voice is voiced piece by piece and answered with `parts` ([{ key, url, cached }]).
async function synthesizeLessonVoice(request, env, id) {
  const lesson = await readLesson(env, id);
  if (!lesson?.script) return json({ message: `Lesson "${id}" was not found.` }, 404);
  if (lesson.takenDown) return json({ message: `Lesson "${id}" was taken down.` }, 404);
  const body = (await readJson(request)) || {};
  const text = String(body.text || "").trim();
  if (!text) return json({ message: "text is required." }, 400);
  const checked = validateLessonScript(lesson.script);
  if (!checked.ok) return json({ message: "The lesson script has problems." }, 400);
  const script = checked.script;
  const { texts, turns } = lessonSpeech(script);
  const allowed = new Set(texts);
  if (!allowed.has(text)) return json({ message: "Line does not belong to this lesson." }, 403);
  const language = script.voice?.language || "en-US";
  const rate = script.voice?.speakingRate || 1;
  const parts = await Promise.all(voicePieces(text, language, rate, script.voice, turns.get(text)).map((piece) => voiceOnePiece(env, piece)));
  if (parts.length === 1) return json({ ok: true, ...parts[0] });
  return json({ ok: true, parts, url: "", cached: parts.every((p) => p.cached) });
}

// An admin's token pages: the default allowance, each teacher's allowance, grants and history.
async function adminTokensApi(request, env, admin, route) {
  if (route.kind === "tokens-list") {
    return json({ ok: true, settings: await tokenSettings(env), accounts: await listTokenAccounts(env) });
  }
  if (route.kind === "tokens-ledger") return json({ ok: true, ledger: await tokenLedger(env, route.teacherId, 100) });
  const body = (await readJson(request)) || {};
  let result;
  if (route.kind === "tokens-settings") result = await saveTokenSettings(env, body);
  else if (route.kind === "tokens-monthly") {
    const monthly = body.monthly === "" || body.monthly == null ? null : body.monthly;
    result = await setMonthlyAllowance(env, route.teacherId, monthly, admin.adminId);
  } else result = await grantTokens(env, route.teacherId, body.amount, body.reason, admin.adminId);
  if (result.error) return json({ message: result.error }, 400);
  return json({ ok: true, ...result });
}

// The admin's list: every teacher's lessons, with who owns them, what is published and what is down.
async function listLessonsApi(env) {
  const lessons = await listLessons(env);
  const out = [];
  for (const lesson of lessons) {
    const hash = await scriptHash(lesson.script);
    out.push({
      ...lessonSummary(lesson),
      teacherId: lesson.teacherId,
      published: lesson.published ? { at: lesson.published.at, current: lesson.published.scriptHash === hash } : null,
      takenDown: lesson.takenDown || null,
    });
  }
  return json({ ok: true, lessons: out });
}

// The teacher's own lessons for the studio's list: newest first, with their state.
async function mineApi(env, auth) {
  const lessons = (await listLessons(env)).filter((lesson) => sameId(lesson.teacherId, auth.teacherId));
  const out = [];
  for (const lesson of lessons) {
    const hash = await scriptHash(lesson.script);
    out.push({
      ...lessonSummary(lesson),
      published: lesson.published ? { at: lesson.published.at, current: lesson.published.scriptHash === hash } : null,
      rendering: lesson.render && (!lesson.published || lesson.render.startedAt > (lesson.published.startedAt || "")) ? { jobId: lesson.render.jobId, startedAt: lesson.render.startedAt } : null,
      takenDown: lesson.takenDown ? { at: lesson.takenDown.at, reason: lesson.takenDown.reason } : null,
    });
  }
  return json({ ok: true, lessons: out });
}

// What students said to the teacher's open questions, for reading after class.
async function answersApi(env, auth, url) {
  if (!env.DB) return json({ ok: true, answers: [] });
  const answers = await readAnswers(env.DB, auth.teacherId, { exerciseId: url.searchParams.get("exercise") || "" });
  return json({ ok: true, answers });
}

// What a teacher can put in a section: every published lesson that is not taken down, theirs first.
async function libraryApi(env, auth) {
  const lessons = (await listLessons(env))
    .filter((lesson) => lesson.published && !lesson.takenDown)
    .map((lesson) => ({ ...lessonSummary(lesson), mine: sameId(lesson.teacherId, auth.teacherId) }))
    .sort((a, b) => Number(b.mine) - Number(a.mine));
  return json({ ok: true, lessons });
}

function lessonSummary(lesson) {
  return {
    id: lesson.id,
    title: lesson.script?.title || "",
    language: lesson.script?.voice?.language || "en-US",
    scenes: (lesson.script?.scenes || []).length,
    cover: lessonCover(lesson.script),
    emoji: lessonEmoji(lesson.script),
    updatedAt: lesson.updatedAt,
  };
}

// The lesson's poster on the host's course list: its own cover (the script's `cover`, else the one
// made for it, lesson-covers.js); else the first picture in it, in scene order (a scene's own
// picture, its hand-drawn art, a fact card's, then a quiz option's), or null.
export function lessonCover(script) {
  const own = script?.cover || madeCover(script?.id);
  if (own) return own;
  const picture = (value) => (typeof value === "string" && value.startsWith("/") ? value : "");
  for (const scene of script?.scenes || []) {
    const found =
      picture(scene?.image) ||
      picture(scene?.art?.image) ||
      (scene?.pairs || []).map((pair) => picture(pair?.image)).find(Boolean) ||
      (scene?.options || []).map((option) => picture(option?.image)).find(Boolean);
    if (found) return found;
  }
  return null;
}

// An emoji for a poster with no picture: the first one about the topic, in scene order (a fact
// card's, a scene's own, an explanation's, a quiz option's), skipping the warm-up's (often just a
// wave), which is the last resort.
export function lessonEmoji(script) {
  const text = (value) => (typeof value === "string" ? value : "");
  const scenes = script?.scenes || [];
  for (const scene of scenes) {
    const found =
      (scene?.pairs || []).map((pair) => text(pair?.emoji)).find(Boolean) ||
      (!scene?.warmup && text(scene?.emoji)) ||
      (scene?.explain || []).map((item) => text(item?.emoji)).find(Boolean) ||
      (scene?.options || []).map((option) => text(option?.emoji)).find(Boolean);
    if (found) return found;
  }
  return scenes.map((scene) => text(scene?.emoji)).find(Boolean) || "";
}

// { down: true } takes a lesson off every screen (its cues stop being served); { down: false } puts it back.
async function takeDownLesson(request, env, admin, id) {
  const body = (await readJson(request)) || {};
  const lesson = await readLesson(env, id);
  if (!lesson) return json({ message: "Lesson not found." }, 404);
  if (body.down === false) delete lesson.takenDown;
  else lesson.takenDown = { by: admin.adminId, at: new Date().toISOString(), reason: String(body.reason || "").slice(0, 200) };
  await writeLesson(env, lesson);
  return json({ ok: true, id, takenDown: lesson.takenDown || null });
}

async function ownLesson(env, auth, id) {
  const lesson = await readLesson(env, id);
  if (!lesson || !sameId(lesson.teacherId, auth.teacherId)) return json({ message: "Lesson not found." }, 404);
  return lesson;
}

async function lessonView(env, lesson) {
  let render = lesson.render || null;
  if (render?.jobId && env.AUTOCLASS_VIDEO) {
    const job = await jobState(env, render.jobId).catch(() => null);
    if (job && job.status !== "missing") render = { ...render, ...publicJob(job) };
  }
  const hash = await scriptHash(lesson.script);
  return {
    id: lesson.id,
    title: lesson.script?.title || "",
    script: lesson.script,
    createdAt: lesson.createdAt,
    updatedAt: lesson.updatedAt,
    render,
    published: lesson.published ? { ...lesson.published, current: lesson.published.scriptHash === hash } : null,
    takenDown: lesson.takenDown || null,
    playUrl: lesson.published && !lesson.takenDown ? `/autoclass.html?lesson=${encodeURIComponent(lesson.id)}` : null,
  };
}

async function jobState(env, jobId) {
  const res = await env.AUTOCLASS_VIDEO.getByName(jobId).fetch("http://autoclass/status");
  return res.json();
}

function publicJob(job) {
  return {
    jobId: job.jobId,
    lessonId: job.lessonId,
    status: job.status,
    logs: job.logs,
    error: job.error,
    segmentCount: job.segmentCount,
    segmentsDone: job.segmentsDone,
    videoUrl: job.videoUrl || null,
    cuesUrl: job.cuesUrl || null,
  };
}

// Where the renderer can reach this Worker's /uploads (for the voice cache). PUBLIC_BASE_URL wins,
// as for join links: `wrangler dev` reports the production host in request URLs.
function publicOrigin(env, url) {
  const configured = String(env?.PUBLIC_BASE_URL || "").trim().replace(/\/$/, "");
  return /^https?:\/\/[^/]+$/.test(configured) ? configured : url.origin;
}

function routerBase(env) {
  const cms = String(env?.CMS_API_BASE || "https://newcms.lango.ai").replace(/\/$/, "");
  return `${cms}/api/router`;
}
