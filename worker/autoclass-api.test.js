import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { handleStoreApi } from "./d1-api.js";
import { developerToken, memoryD1, memoryR2 } from "./test-env.js";
import { moreResultLineTexts } from "../lib/autoclass-more-lines.mjs";
import { handleAutoclassApi, warmLessonVoices, warmRecentLessonVoices } from "./autoclass-api.js";
import { saveTokenSettings } from "./autoclass-tokens.js";
import { lessonDocName, publishRender, readLesson, scriptHash, writeLesson } from "./autoclass-lessons.js";
import { devRenderer } from "./autoclass-job.js";

// FixedLengthStream is Workers-only; a pass-through stream stands in for it.
globalThis.FixedLengthStream ??= class extends TransformStream {
  constructor() {
    super();
  }
};

const script = JSON.parse(readFileSync(new URL("./fixtures/animal-homes.json", import.meta.url), "utf8"));

// A stand-in for the AUTOCLASS_VIDEO namespace: one job state per job id.
function renderNamespace() {
  const jobs = new Map();
  const calls = [];
  return {
    jobs,
    calls,
    getByName(name) {
      return {
        fetch: async (url, init = {}) => {
          const path = new URL(url).pathname;
          const body = init.body ? JSON.parse(init.body) : undefined;
          calls.push({ name, path, body });
          if (path === "/start") {
            jobs.set(name, { jobId: name, ...body.meta, status: "queued", logs: ["Queued."] });
            return Response.json(jobs.get(name), { status: 202 });
          }
          return Response.json(jobs.get(name) || { status: "missing" });
        },
      };
    },
  };
}

// What an admin's approval does to a lesson, for the tests that are about rendering and publishing.
async function approveNow(env, id) {
  const lesson = await readLesson(env, id);
  lesson.approval = { status: "approved", scriptHash: await scriptHash(lesson.script), by: "test", at: new Date().toISOString() };
  await writeLesson(env, lesson);
}

async function setup({ enabled = true } = {}) {
  const AUTOCLASS_VIDEO = renderNamespace();
  const env = { DB: memoryD1(), UPLOADS: memoryR2(), CMS_API_BASE: "https://cms.test", AUTOCLASS_VIDEO };
  const token = await developerToken(handleStoreApi, env);
  if (enabled) env.AUTOCLASS = "1";
  await saveTokenSettings(env, { defaultMonthly: 10000 }); // renders cost tokens (autoclass-tokens.test.js)
  const call = async (path, { method = "GET", json, auth = true, ctx } = {}) => {
    const url = new URL(path, "https://class.lango.ai");
    const headers = new Headers();
    if (auth) headers.set("authorization", `Bearer ${token}`);
    if (json !== undefined) headers.set("content-type", "application/json");
    const res = await handleAutoclassApi(new Request(url, { method, headers, body: json !== undefined ? JSON.stringify(json) : undefined }), env, url, ctx);
    return { status: res?.status, body: res ? await res.json().catch(() => null) : null, res };
  };
  return { env, call, AUTOCLASS_VIDEO };
}

test("the API is a 404 unless AUTOCLASS is on, and leaves other paths alone", async () => {
  const { call, env } = await setup({ enabled: false });
  assert.equal((await call("/api/autoclass/lessons/animal-homes/cues")).status, 404);
  assert.equal((await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: script })).status, 404);
  const url = new URL("https://class.lango.ai/api/video");
  assert.equal(await handleAutoclassApi(new Request(url), env, url), null);
});

test("saving needs a teacher and a valid script", async () => {
  const { call } = await setup();
  assert.equal((await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: script, auth: false })).status, 401);
  const bad = structuredClone(script);
  bad.scenes[2].correct = 9;
  const refused = await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: bad });
  assert.equal(refused.status, 400);
  assert.deepEqual(refused.body.errors.map((e) => e.path), ["scenes[2].correct"]);
  const otherId = await call("/api/autoclass/lessons/fish", { method: "PUT", json: script });
  assert.equal(otherId.status, 400);
  assert.equal((await call("/api/autoclass/lessons/Not_An_Id", { method: "PUT", json: script })).status, 400);
});

test("a saved script reads back, with no render yet", async () => {
  const { call, env } = await setup();
  const saved = await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: { script } });
  assert.equal(saved.status, 201);
  assert.equal(saved.body.lesson.title, "Animal Homes");
  assert.equal(saved.body.lesson.published, null);
  const row = await readLesson(env, "animal-homes");
  assert.equal(row.teacherId, 835);
  assert.deepEqual(row.script, script, "the script is kept as written; defaults are filled in at render time");
  const again = await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: script });
  assert.equal(again.status, 200);
  const read = await call("/api/autoclass/lessons/animal-homes");
  assert.equal(read.status, 200);
  assert.equal(read.body.lesson.script.id, "animal-homes");
  assert.equal((await call("/api/autoclass/lessons/missing")).status, 404);
});

test("a script id may be left out; the URL gives it", async () => {
  const { call } = await setup();
  const { id, ...rest } = structuredClone(script);
  const saved = await call("/api/autoclass/lessons/animal-homes-2", { method: "PUT", json: rest });
  assert.equal(saved.status, 201);
  assert.equal(saved.body.lesson.id, "animal-homes-2");
});

test("another teacher's lesson cannot be changed, read or rendered", async () => {
  const { call, env } = await setup();
  await writeLesson(env, { id: "animal-homes", teacherId: 99, script, createdAt: "x", updatedAt: "x" });
  assert.equal((await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: script })).status, 403);
  assert.equal((await call("/api/autoclass/lessons/animal-homes")).status, 404);
  assert.equal((await call("/api/autoclass/lessons/animal-homes/render", { method: "POST" })).status, 404);
});

test("rendering sends the normalised script, every line and the render folder to a new job", async () => {
  const { call, env, AUTOCLASS_VIDEO } = await setup();
  await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: script });
  await approveNow(env, "animal-homes");
  const started = await call("/api/autoclass/lessons/animal-homes/render", { method: "POST" });
  assert.equal(started.status, 202);
  const { jobId } = started.body;
  assert.match(jobId, /^[a-f0-9]{32}$/);
  const sent = AUTOCLASS_VIDEO.calls.find((c) => c.path === "/start").body;
  assert.equal(sent.lessonId, "animal-homes");
  assert.equal(sent.mediaUrl, `/uploads/autoclass/animal-homes/${jobId}`);
  assert.equal(sent.routerBase, "https://cms.test/api/router");
  assert.equal(sent.voiceCacheUrl, "https://class.lango.ai/uploads/autoclass/_voice");
  assert.ok(sent.script.analysis.allRight.length, "defaults filled in");
  assert.ok(sent.lines.includes(script.intro.say[0]));
  assert.equal(new Set(sent.lines).size, sent.lines.length);
  assert.equal(sent.meta.lessonId, "animal-homes");
  assert.match(sent.meta.scriptHash, /^[a-f0-9]{16}$/);
  assert.equal((await readLesson(env, "animal-homes")).render.jobId, jobId);

  // A second request while it runs gets the same job.
  const again = await call("/api/autoclass/lessons/animal-homes/render", { method: "POST" });
  assert.equal(again.body.jobId, jobId);
  assert.equal(again.body.alreadyRunning, true);

  const status = await call(`/api/autoclass/jobs/${jobId}`);
  assert.equal(status.status, 200);
  assert.equal(status.body.status, "queued");
  assert.equal(status.body.lessonId, "animal-homes");
  assert.equal((await call("/api/autoclass/jobs/nope")).status, 404);

  // Once it has finished, rendering again starts a new job.
  AUTOCLASS_VIDEO.jobs.get(jobId).status = "failed";
  const retry = await call("/api/autoclass/lessons/animal-homes/render", { method: "POST" });
  assert.notEqual(retry.body.jobId, jobId);

  // PUBLIC_BASE_URL, when set, is where the renderer reads the voice cache.
  env.PUBLIC_BASE_URL = "http://localhost:8792/";
  AUTOCLASS_VIDEO.jobs.get(retry.body.jobId).status = "completed";
  await call("/api/autoclass/lessons/animal-homes/render", { method: "POST" });
  assert.equal(AUTOCLASS_VIDEO.calls.filter((c) => c.path === "/start").at(-1).body.voiceCacheUrl, "http://localhost:8792/uploads/autoclass/_voice");
});

test("the page gets the published cues, not a render still in progress", async () => {
  const { call, env } = await setup();
  await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: script });
  await approveNow(env, "animal-homes");
  const none = await call("/api/autoclass/lessons/animal-homes/cues", { auth: false });
  assert.equal(none.status, 404);
  assert.match(none.body.message, /not been rendered/);

  await env.UPLOADS.put("uploads/autoclass/animal-homes/r1/cues.json", JSON.stringify({ title: "Animal Homes", cues: [] }));
  await publishRender(env, "animal-homes", { renderId: "r1", scriptHash: "x", mediaUrl: "/uploads/autoclass/animal-homes/r1", startedAt: 2 });
  const cues = await call("/api/autoclass/lessons/animal-homes/cues", { auth: false });
  assert.equal(cues.status, 200);
  assert.equal(cues.res.headers.get("cache-control"), "no-store");
  assert.equal(cues.res.headers.get("access-control-allow-origin"), "*", "the host app's web build reads them from another address");
  assert.equal(cues.body.title, "Animal Homes");

  // An older render finishing late does not replace it.
  await publishRender(env, "animal-homes", { renderId: "r0", startedAt: 1 });
  assert.equal((await readLesson(env, "animal-homes")).published.renderId, "r1");

  const read = await call("/api/autoclass/lessons/animal-homes");
  assert.equal(read.body.lesson.published.current, false, "rendered from another version of the script");
  assert.equal(read.body.lesson.playUrl, "/autoclass.html?lesson=animal-homes");
});

test("a teacher can clean their own lesson's old renders now", async () => {
  const { call, env } = await setup();
  await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: script });
  const old = "a".repeat(32);
  await env.UPLOADS.put(`uploads/autoclass/animal-homes/${old}/cues.json`, "{}");
  env.UPLOADS.objects.get(`uploads/autoclass/animal-homes/${old}/cues.json`).uploaded = new Date(Date.now() - 7 * 60 * 60 * 1000);
  const res = await call("/api/autoclass/lessons/animal-homes/cleanup", { method: "POST" });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.deleted, [old]);
  await writeLesson(env, { id: "theirs", teacherId: 99, script });
  assert.equal((await call("/api/autoclass/lessons/theirs/cleanup", { method: "POST" })).status, 404);
  assert.equal((await call("/api/autoclass/lessons/animal-homes/cleanup")).status, 405);
});

test("lessons are their own D1 rows", () => {
  assert.equal(lessonDocName("animal-homes"), "autoclass-lesson:animal-homes");
});

test("the local renderer switch takes only a localhost URL", () => {
  assert.equal(devRenderer({ AUTOCLASS_RENDERER_URL: "http://localhost:8080/" }), "http://localhost:8080");
  assert.equal(devRenderer({ AUTOCLASS_RENDERER_URL: "http://127.0.0.1:9000" }), "http://127.0.0.1:9000");
  assert.equal(devRenderer({ AUTOCLASS_RENDERER_URL: "https://evil.example" }), "");
  assert.equal(devRenderer({ AUTOCLASS_RENDERER_URL: "http://localhost.evil.example" }), "");
  assert.equal(devRenderer({}), "");
});

test("a teacher uploads quiz media to the shared folder; odd names and empty files are refused", async () => {
  const { env } = await setup();
  const token = await developerToken(handleStoreApi, env);
  const put = async (name, body, auth = true) => {
    const url = new URL(`/api/autoclass/media/${name}`, "https://class.lango.ai");
    const headers = auth ? { authorization: `Bearer ${token}` } : {};
    const res = await handleAutoclassApi(new Request(url, { method: "PUT", headers, body }), env, url);
    return { status: res.status, body: await res.json() };
  };
  assert.equal((await put("kai-tak.jpg", "jpeg", false)).status, 401);
  const saved = await put("kai-tak.jpg", "jpeg");
  assert.equal(saved.status, 201);
  assert.equal(saved.body.url, "/uploads/autoclass/_media/kai-tak.jpg");
  const object = await env.UPLOADS.get("uploads/autoclass/_media/kai-tak.jpg");
  assert.equal(await object.text(), "jpeg");
  assert.equal(object.httpMetadata.contentType, "image/jpeg");
  assert.equal((await put("Kai Tak.jpg", "x")).status, 400);
  assert.equal((await put("song.wav", "x")).status, 400);
  assert.equal((await put("empty.mp3", "")).status, 400);
});

test("a render made on the teacher's computer is uploaded file by file and then published", async () => {
  const { env, call } = await setup();
  const token = await developerToken(handleStoreApi, env);
  assert.equal((await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: script })).status, 201);
  await approveNow(env, "animal-homes");
  const renderId = "localrender1";
  const folder = `/uploads/autoclass/animal-homes/${renderId}`;
  const put = async (name, body, auth = true) => {
    const url = new URL(`/api/autoclass/lessons/animal-homes/local-render/${renderId}/files/${name}`, "https://class.lango.ai");
    const headers = new Headers(auth ? { authorization: `Bearer ${token}` } : {});
    headers.set("content-length", String(new TextEncoder().encode(body).length));
    const res = await handleAutoclassApi(new Request(url, { method: "PUT", headers, body, duplex: "half" }), env, url);
    return { status: res.status, body: await res.json() };
  };
  const publish = async () => {
    const url = new URL(`/api/autoclass/lessons/animal-homes/local-render/${renderId}/publish`, "https://class.lango.ai");
    const res = await handleAutoclassApi(new Request(url, { method: "POST", headers: { authorization: `Bearer ${token}` } }), env, url);
    return { status: res.status, body: await res.json() };
  };

  assert.equal((await put("animal-homes.mp4", "video", false)).status, 401);
  assert.equal((await put("evil.exe", "x")).status, 400);
  assert.equal((await publish()).status, 400, "nothing uploaded yet");

  assert.equal((await put("animal-homes.mp4", "video")).status, 201);
  assert.equal((await put("_voice/abc123.mp3", "mp3")).status, 201);
  assert.equal(await (await env.UPLOADS.get("uploads/autoclass/_voice/abc123.mp3")).text(), "mp3", "fresh voice goes to the shared cache");
  const cues = { lessonId: "animal-homes", video: `${folder}/animal-homes.mp4`, videoAlpha: `${folder}/animal-homes-alpha.webm`, cues: [] };
  assert.equal((await put("cues.json", JSON.stringify(cues))).status, 201);
  assert.equal((await publish()).body.message, "Upload animal-homes-alpha.webm first.");
  assert.equal((await put("animal-homes-alpha.webm", "webm")).status, 201);
  const done = await publish();
  assert.equal(done.status, 200);
  assert.equal((await readLesson(env, "animal-homes")).published.renderId, renderId);
  const played = await call("/api/autoclass/lessons/animal-homes/cues");
  assert.equal(played.body.videoAlpha, `${folder}/animal-homes-alpha.webm`);

  // Cues for another lesson are refused.
  const url = new URL(`/api/autoclass/lessons/animal-homes/local-render/otherrender1/publish`, "https://class.lango.ai");
  assert.equal((await handleAutoclassApi(new Request(url, { method: "POST", headers: { authorization: `Bearer ${token}` } }), env, url)).status, 400);
});

test("live JSON playback returns script + voice map and caches on-demand lesson lines", async () => {
  const { call } = await setup();
  assert.equal((await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: { script } })).status, 201);

  const live = await call("/api/autoclass/lessons/animal-homes/live", { auth: false });
  assert.equal(live.body.cover, "/assets/autoclass/covers/animal-homes.webp", "the class page shows the lesson as its poster");
  assert.equal(live.status, 200);
  assert.equal(live.body.id, "animal-homes");
  assert.equal(live.body.script.title, script.title);
  const firstLine = script.intro.say[0];
  assert.equal(live.body.voices[firstLine].cached, false);

  // Arbitrary lines not in the lesson are refused.
  const foreign = await call("/api/autoclass/lessons/animal-homes/voice", { method: "POST", auth: false, json: { text: "Not in this lesson" } });
  assert.equal(foreign.status, 403);

  // Valid lesson line synthesizes once and caches in R2.
  const origFetch = globalThis.fetch;
  let ttsCalls = 0;
  globalThis.fetch = async (u) => {
    if (String(u).includes("/api/router/tts")) {
      ttsCalls += 1;
      return new Response(JSON.stringify({ audio: "data:audio/mpeg;base64,SUQz" }));
    }
    return origFetch(u);
  };
  try {
    const first = await call("/api/autoclass/lessons/animal-homes/voice", { method: "POST", auth: false, json: { text: firstLine } });
    assert.equal(first.status, 200);
    assert.equal(first.body.cached, false);
    assert.equal(ttsCalls, 1);

    const second = await call("/api/autoclass/lessons/animal-homes/voice", { method: "POST", auth: false, json: { text: firstLine } });
    assert.equal(second.status, 200);
    assert.equal(second.body.cached, true);
    assert.equal(ttsCalls, 1);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("live JSON playback voices a line with <zh> tags piece by piece", async () => {
  const { call } = await setup();
  const line = "Say it in Mandarin: <zh>你好</zh>!";
  const tagged = { ...script, intro: { ...script.intro, say: [line, ...script.intro.say.slice(1)] } };
  assert.equal((await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: { script: tagged } })).status, 201);

  const live = await call("/api/autoclass/lessons/animal-homes/live", { auth: false });
  const entry = live.body.voices[line];
  assert.equal(entry.parts.length, 2, "one recording per voice");
  assert.equal(entry.cached, false);
  assert.notEqual(entry.parts[0].key, entry.parts[1].key);

  const origFetch = globalThis.fetch;
  const asked = [];
  globalThis.fetch = async (u, init) => {
    if (String(u).includes("/api/router/tts") || String(u).includes("/api/router/elevenlabs-tts")) {
      const body = JSON.parse(init.body);
      asked.push([body.text, body.language || body.languageCode]);
      return new Response(JSON.stringify({ audio: "data:audio/mpeg;base64,SUQz" }));
    }
    return origFetch(u, init);
  };
  try {
    const made = await call("/api/autoclass/lessons/animal-homes/voice", { method: "POST", auth: false, json: { text: line } });
    assert.equal(made.status, 200);
    assert.deepEqual(made.body.parts.map((p) => p.url), entry.parts.map((p) => p.url));
    assert.deepEqual(asked.sort(), [["Say it in Mandarin:", "en-US"], ["你好!", "zh"]].sort());
    const again = await call("/api/autoclass/lessons/animal-homes/voice", { method: "POST", auth: false, json: { text: line } });
    assert.equal(again.body.cached, true);
    assert.equal(asked.length, 2, "each piece is voiced once");
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("live JSON playback says a line in chunks with a pause after each, like a teacher", async () => {
  const { call } = await setup();
  const quiz = "Which one lives in a hive? A, a bee. B, a fish. Pick one!";
  const marked = "Now ⏸ listen.";
  const short = script.intro.say[1];
  const paused = { ...script, intro: { ...script.intro, say: [quiz, short, marked] } };
  assert.equal((await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: { script: paused } })).status, 201);

  const live = await call("/api/autoclass/lessons/animal-homes/live", { auth: false });
  assert.deepEqual(live.body.chunks[quiz].map((c) => c.text), ["Which one lives in a hive?", "A, a bee.", "B, a fish.", "Pick one!"]);
  assert.deepEqual(live.body.chunks[quiz].map((c) => c.pause), [1100, 700, 700, 0]);
  assert.deepEqual(live.body.chunks[marked], [{ text: "Now", pause: 900 }, { text: "listen.", pause: 0 }]);
  for (const chunk of live.body.chunks[quiz]) assert.ok(live.body.voices[chunk.text], "every chunk has a recording");
  assert.ok(live.body.voices[quiz], "the whole line too, for a results page's own player");

  const origFetch = globalThis.fetch;
  const asked = [];
  globalThis.fetch = async (u, init) => {
    if (String(u).includes("/api/router/tts")) {
      asked.push(JSON.parse(init.body).text);
      return new Response(JSON.stringify({ audio: "data:audio/mpeg;base64,SUQz" }));
    }
    return origFetch(u, init);
  };
  try {
    const chunk = await call("/api/autoclass/lessons/animal-homes/voice", { method: "POST", auth: false, json: { text: "A, a bee." } });
    assert.equal(chunk.status, 200, "a chunk of a lesson line may be voiced");
    const whole = await call("/api/autoclass/lessons/animal-homes/voice", { method: "POST", auth: false, json: { text: marked } });
    assert.equal(whole.status, 200);
    assert.deepEqual(asked, ["A, a bee.", "Now listen."], "the pause mark is never read out");
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("a lesson's poster is its first picture in scene order, else its first emoji", async () => {
  const { lessonCover, lessonEmoji } = await import("./autoclass-api.js");
  const lesson = {
    scenes: [
      { kind: "ask", warmup: true, emoji: "🐦" },
      { kind: "mcq", options: [{ text: "Nest", emoji: "🪺" }, { text: "Cave", image: "/uploads/autoclass/_media/cave.jpg" }] },
      { kind: "facts", image: "/uploads/autoclass/_media/burrow.jpg" },
    ],
  };
  assert.equal(lessonCover(lesson), "/uploads/autoclass/_media/cave.jpg");
  assert.equal(lessonEmoji(lesson), "🪺");
  assert.equal(lessonEmoji({ scenes: [{ kind: "ask", warmup: true, emoji: "👋" }] }), "👋");
  assert.equal(lessonCover({ scenes: [{ art: { scene: "street" } }, { pairs: [{ image: "/uploads/autoclass/_media/a.png" }] }] }), "/uploads/autoclass/_media/a.png");
  assert.equal(lessonCover({ scenes: [{ image: "https://elsewhere.example/x.jpg" }] }), null);
  assert.equal(lessonCover(null), null);
  assert.equal(lessonCover({ ...lesson, id: "animal-homes" }), "/assets/autoclass/covers/animal-homes.webp", "a cover made for the lesson comes before its pictures");
  assert.equal(lessonCover({ ...lesson, id: "animal-homes", cover: "/uploads/autoclass/_media/own.jpg" }), "/uploads/autoclass/_media/own.jpg", "the script's own cover comes first");
  assert.equal(lessonEmoji({ scenes: [] }), "");
});

test("every cover made for a lesson is in the site's files", async () => {
  const { existsSync } = await import("node:fs");
  const { COVERS, madeCover } = await import("./lesson-covers.js");
  for (const id of COVERS) assert.ok(existsSync(new URL(`../public${madeCover(id)}`, import.meta.url)), id);
});

test("a lesson script can name its own cover, only from the media folder", async () => {
  const { validateLessonScript } = await import("../lib/autoclass-script.mjs");
  const paths = (cover) => validateLessonScript({ cover }).errors.map((error) => error.path);
  assert.ok(!paths("/uploads/autoclass/_media/own.jpg").includes("cover"));
  assert.ok(paths("https://elsewhere.example/x.jpg").includes("cover"));
});

// Fakes the text-to-speech service; `calls` lists the texts it was asked for, in order.
function fakeTts() {
  const origFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (u, init) => {
    if (/\/api\/router\/|elevenlabs/.test(String(u)) && /tts|elevenlabs/.test(String(u))) {
      calls.push(JSON.parse(init.body).text);
      return new Response(JSON.stringify({ audio: "data:audio/mpeg;base64,SUQz" }));
    }
    return origFetch(u, init);
  };
  return { calls, restore: () => (globalThis.fetch = origFetch) };
}

test("a lesson voice uses Inworld Reasoning and a separate audio cache", async () => {
  const { call, env } = await setup();
  const lessonUrl = "/api/autoclass/lessons/animal-homes";
  const text = script.intro.say[0];
  await call(lessonUrl, { method: "PUT", json: { script } });
  const normal = await call(`${lessonUrl}/live`, { auth: false });

  const voiceId = "default-example__story_guide";
  const reasoningContext = "Speak like a warm story guide for children.";
  const voice = { ...script.voice, inworldVoiceId: voiceId, reasoningContext };
  const saved = await call(lessonUrl, { method: "PUT", json: { script: { ...script, voice } } });
  assert.equal(saved.status, 200);
  const custom = await call(`${lessonUrl}/live`, { auth: false });
  assert.equal(custom.body.script.voice.inworldVoiceId, voiceId);
  assert.notEqual(custom.body.voices[text].key, normal.body.voices[text].key);

  const origFetch = globalThis.fetch;
  let request;
  globalThis.fetch = async (url, init) => {
    if (String(url).endsWith("/tts/v1/voice")) {
      request = JSON.parse(init.body);
      return new Response(JSON.stringify({ audioContent: "SUQz" }));
    }
    if (!String(url).endsWith("/api/router/tts")) return origFetch(url, init);
    request = JSON.parse(init.body);
    return new Response(JSON.stringify({ audio: "data:audio/mpeg;base64,SUQz" }));
  };
  try {
    const result = await call(`${lessonUrl}/voice`, { method: "POST", auth: false, json: { text } });
    assert.equal(result.status, 200);
    assert.equal(request.voice, voiceId);
    assert.equal(request.model, "inworld-tts-2");
    assert.equal(request.language, "en-US");
    assert.deepEqual(request.synthesisContext, { reasoning: "REASONING_ON", reasoningContext });
    assert.equal(result.body.key, custom.body.voices[text].key);
    env.INWORLD_API_KEY = "test-credential";
    const nextLine = script.outro.say;
    const direct = await call(`${lessonUrl}/voice`, { method: "POST", auth: false, json: { text: nextLine } });
    assert.equal(direct.status, 200);
    assert.equal(request.voiceId, voiceId);
    assert.equal(request.modelId, "inworld-tts-2");
    assert.deepEqual(request.synthesisContext, { reasoning: "REASONING_ON", reasoningContext });
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("saving a lesson voices its lines in the background, first lines first", async () => {
  const { call } = await setup();
  const tts = fakeTts();
  try {
    const pending = [];
    const saved = await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: { script }, ctx: { waitUntil: (p) => pending.push(p) } });
    assert.equal(saved.status, 201);
    assert.equal(pending.length, 1, "the save hands the voicing to waitUntil");
    await Promise.all(pending);
    assert.ok(tts.calls.length > 20, "every line of the lesson was voiced");
    assert.ok(script.intro.say[0].startsWith(tts.calls[0]), "the opening line goes first");
    const live = await call("/api/autoclass/lessons/animal-homes/live", { auth: false });
    assert.ok(Object.values(live.body.voices).every((v) => v.cached), "the class finds every line ready");
    const before = tts.calls.length;
    const pending2 = [];
    await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: { script }, ctx: { waitUntil: (p) => pending2.push(p) } });
    await Promise.all(pending2);
    assert.equal(tts.calls.length, before, "a second save voices nothing again");
  } finally {
    tts.restore();
  }
});

test("opening a class asks R2 about its recordings once, then again only for new ones and once a day", async () => {
  const { call, env } = await setup();
  const tts = fakeTts();
  try {
    const pending = [];
    const ctx = { waitUntil: (p) => pending.push(p) };
    await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: { script }, ctx });
    await Promise.all(pending);
    const { head } = env.UPLOADS;
    let heads = 0;
    env.UPLOADS.head = (key) => ((heads += 1), head.call(env.UPLOADS, key));
    const open = async () => {
      heads = 0;
      const { body } = await call("/api/autoclass/lessons/animal-homes/live", { auth: false, ctx });
      return Object.values(body.voices);
    };
    const first = await open();
    assert.ok(heads > 20);
    assert.ok(first.every((v) => v.cached));
    assert.deepEqual(await open(), first);
    assert.equal(heads, 0, "the second class does not ask");

    // One deleted by hand is noticed by the next day's check, in the background.
    const key = "uploads/autoclass/_voice/ready-animal-homes.json";
    const gone = first.find((v) => v.key);
    await env.UPLOADS.delete(`uploads/autoclass/_voice/${gone.key}.mp3`);
    const note = JSON.parse(await (await env.UPLOADS.get(key)).text());
    await env.UPLOADS.put(key, JSON.stringify({ ...note, at: Date.now() - 25 * 60 * 60 * 1000 }));
    pending.length = 0;
    await open();
    assert.equal(pending.length, 1);
    await Promise.all(pending);
    const after = await open();
    assert.equal(after.find((v) => v.key === gone.key).cached, false);
    assert.equal(heads, 1, "only the missing one is asked about");
  } finally {
    tts.restore();
  }
});

test("a Cantonese class gets the shared results lines once they are voiced, and never waits for them", async () => {
  const { call, env } = await setup();
  const trivia = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/kids-trivia-1-animals.json", import.meta.url), "utf8"));
  const path = "/api/autoclass/lessons/kids-trivia-1-animals";
  await call(path, { method: "PUT", json: { script: trivia } });
  const before = (await call(`${path}/live`, { auth: false })).body;
  assert.equal(before.script.speakAnalysis.allRight.length, 1, "nothing is voiced yet: only the lesson's own line");
  const extra = moreResultLineTexts(before.script);
  assert.ok(extra.length > 60);
  assert.ok(extra.every((line) => !(line in before.voices)), "Start is not asked to voice them");
  const tts = fakeTts();
  try {
    assert.equal((await call(`${path}/voice`, { method: "POST", auth: false, json: { text: extra[0] } })).status, 200, "one can be voiced on its own");
    assert.equal((await warmLessonVoices(env, "kids-trivia-1-animals", { budgetMs: 60_000, retryPauseMs: [0, 0] })).failed, 0);
  } finally {
    tts.restore();
  }
  const after = (await call(`${path}/live`, { auth: false })).body;
  assert.equal(after.script.speakAnalysis.allRight.length, 5);
  assert.ok(after.script.analysis.mostRight.every((line) => after.voices[line].cached));
  const saved = (await call(path)).body;
  assert.equal((saved.script || saved.lesson.script).speakAnalysis.allRight.length, 1, "the saved lesson stays as the teacher wrote it");
});

test("a failing line or an out-of-time warm-up leaves the rest for the next run", async () => {
  const { call, env } = await setup();
  await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: { script } });
  const tts = fakeTts();
  try {
    let clock = 0;
    const first = await warmLessonVoices(env, "animal-homes", { budgetMs: 5, lanes: 1, now: () => (clock += 1) });
    assert.ok(first.made > 0 && first.made < first.missing, "it stopped when the time was up");
    const rest = await warmRecentLessonVoices(env);
    assert.equal(rest.lessons, 1, "the hourly run picks up the lesson saved lately");
    assert.equal(rest.missing, 0);
    assert.equal((await warmLessonVoices(env, "animal-homes")).missing, 0, "nothing is left to voice");
  } finally {
    tts.restore();
  }
  // A service that is down fails each line, not the run.
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (u, init) => (String(u).includes("/api/router/tts") ? new Response("down", { status: 500 }) : origFetch(u, init));
  try {
    const fresh = await setup(); // the voice cache is shared by text, so a lesson already voiced would have nothing to fail
    await fresh.call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: { script } });
    const result = await warmLessonVoices(fresh.env, "animal-homes", { retryPauseMs: [0, 0] });
    assert.equal(result.made, 0);
    assert.ok(result.failed > 0, "the failures are counted, not thrown");
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("a line the voice service refused is tried again, and Cantonese lines use few lanes", async () => {
  const { call, env } = await setup();
  const cantonese = { ...script, voice: { ...(script.voice || {}), language: "yue-HK" } };
  await call("/api/autoclass/lessons/animal-homes", { method: "PUT", json: { script: cantonese } });
  const origFetch = globalThis.fetch;
  let active = 0;
  let peak = 0;
  const asked = new Set();
  globalThis.fetch = async (u, init) => {
    if (!/tts|elevenlabs/i.test(String(u))) return origFetch(u, init);
    const text = JSON.parse(init.body).text;
    const refuse = !asked.has(text) && asked.size % 2 === 0; // every other line is refused the first time
    asked.add(text);
    active += 1;
    peak = Math.max(peak, active);
    await new Promise((r) => setTimeout(r, 2));
    active -= 1;
    if (refuse) return new Response("busy", { status: 429 });
    return new Response(JSON.stringify({ audio: "data:audio/mpeg;base64,SUQz" }));
  };
  try {
    const result = await warmLessonVoices(env, "animal-homes", { retryPauseMs: [0, 0] });
    assert.ok(result.missing > 8);
    assert.equal(result.failed, 0, "a refused line is asked again");
    assert.equal(result.made, result.missing);
    assert.ok(peak <= 3, `at most 3 Cantonese lines at once (saw ${peak})`);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("story speakers use their own provider and recording, including when they say identical words", async () => {
  const { call } = await setup();
  const original = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push([String(url), JSON.parse(init.body)]);
    return Response.json({ audio: "data:audio/mpeg;base64,SUQz" });
  };
  try {
    for (const [id, cast] of Object.entries({
      "hanzi-story-writing": { Dan: "ShgCeIIeYNU2iTalVg6S", Ryan: "f2yUVfK5jdm78zlpcZ8C", Jessica: "JTQTOphOVJOlKHkZadOH", Chris: "oLPK5w3uE6D7LozxYWCE" },
      "little-gita-1-courage-to-try": { Ari: "default-zylgts2tamenvybeti3z0w__aryan", Ira: "default-zylgts2tamenvybeti3z0w__myra" },
    })) {
      const source = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/" + id + ".json", import.meta.url)));
      const path = "/api/autoclass/lessons/" + id;
      const card = source.scenes.find(s => s.dialogue);
      const text = source.intro.say[0];
      card.dialogue = Object.keys(cast).map(speaker => ({ speaker, text }));
      assert.equal((await call(path, { method: "PUT", json: source })).status, 201);
      const live = (await call(path + "/live")).body;
      const keys = new Set([live.voices[text].key]);
      const chunks = live.chunks[card.say];
      assert.deepEqual(chunks.map(c => c.speaker), Object.keys(cast));
      for (const chunk of chunks) {
        const req = { method: "POST", auth: false, json: { text: chunk.text, voice: "ignored" } };
        const result = await call(path + "/voice", req);
        assert.equal(result.status, 200);
        assert.equal(result.body.key, live.voices[chunk.text].key);
        assert.equal((await call(path + "/voice", req)).body.cached, true);
        keys.add(result.body.key);
        const [url, body] = requests.at(-1);
        assert.equal(body.text, text);
        assert.equal(body.voiceId || body.voice, cast[chunk.speaker]);
        assert.ok(url.endsWith(id.startsWith("hanzi") ? "/elevenlabs-tts" : "/tts"));
      }
      assert.equal(keys.size, chunks.length + 1);
      card.dialogue[0].speaker = "Unknown";
      assert.equal((await call(path, { method: "PUT", json: source })).status, 400);
      assert.equal((await call(path + "/voice", { method: "POST", json: { text: "[Unknown] " + text } })).status, 403);
    }
    assert.equal(requests.length, 6);

    // A character only this lesson knows is read in the voice the lesson gives them.
    const source = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/hanzi-p1-01-ren.json", import.meta.url)));
    source.id = "a-new-story";
    source.cast.push({ name: "小美", voice: "AbCdEfGhIjKlMnOpQrSt" });
    source.scenes.find((s) => s.dialogue).dialogue[0] = { speaker: "小美", text: "你好！" };
    const path = "/api/autoclass/lessons/a-new-story";
    assert.equal((await call(path, { method: "PUT", json: source })).status, 201);
    assert.equal((await call(path + "/voice", { method: "POST", auth: false, json: { text: "[小美] 你好！" } })).status, 200);
    assert.equal(requests.at(-1)[1].voiceId, "AbCdEfGhIjKlMnOpQrSt");
    assert.equal(requests.at(-1)[1].text, "你好！");
  } finally {
    globalThis.fetch = original;
  }
});

test("every line of the science stories is read in the voice its character was given", async () => {
  const original = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push([String(url), JSON.parse(init.body)]);
    return Response.json({ audio: "data:audio/mpeg;base64,SUQz" });
  };
  const VOICES = {
    "science-trivia-1-otters-japanese": { ジェシカ: "Yui", ライアン: "Yuto", ダン: "Sota" },
    "science-trivia-2-banana-berry-japanese-english": { クリス: "Riku" },
    "science-trivia-3-lightning-english": { Ryan: "Avery" },
    "science-trivia-4-venus-english": { "Uncle Tommy": "default-zylgts2tamenvybeti3z0w__uncle_tommy" },
    "science-trivia-4-venus-japanese": { トミーおじさん: "default-zylgts2tamenvybeti3z0w__uncle_tommy" },
    "science-trivia-4-venus-japanese-english": { トミーおじさん: "default-zylgts2tamenvybeti3z0w__uncle_tommy" },
    "science-trivia-5-morning-tall-english": { Dan: "Archie" },
  };
  try {
    for (const [id, picked] of Object.entries(VOICES)) {
      // Japanese and bilingual editions share recordings. Give each a cold cache
      // so a hit cannot leave the preceding speaker as the last TTS request.
      const { call } = await setup();
      const source = JSON.parse(readFileSync(new URL(`../autoclass-video/lessons/${id}.json`, import.meta.url)));
      const cast = new Map(source.cast.map((c) => [c.name, c])), path = `/api/autoclass/lessons/${id}`;
      for (const [name, voice] of Object.entries(picked)) assert.equal(cast.get(name).voice, voice, `${id}: ${name}`);
      assert.equal((await call(path, { method: "PUT", json: source })).status, 201);
      const live = (await call(`${path}/live`)).body, heard = new Set();
      for (const chunk of Object.values(live.chunks).flat().filter((c) => c.speaker)) {
        if (heard.has(chunk.speaker)) continue; // one line for each character
        heard.add(chunk.speaker);
        assert.equal((await call(`${path}/voice`, { method: "POST", auth: false, json: { text: chunk.text } })).status, 200);
        const body = requests.at(-1)[1], who = cast.get(chunk.speaker);
        assert.equal(body.voice, who.voice, `${id}: ${chunk.speaker}`);
        assert.equal(body.model, "inworld-tts-2");
        assert.equal(body.language, source.voice.language);
        if (who.reasoningContext) assert.ok(JSON.stringify(body.synthesisContext).includes(who.reasoningContext.slice(0, 40)), `${id}: ${chunk.speaker} is not read with Uncle Tommy's note`);
      }
      assert.deepEqual([...heard].sort(), [...cast.keys()].sort(), id);
    }
  } finally {
    globalThis.fetch = original;
  }
});
