// Lessons need no approval (docs/autoclass-cms-design.md): a teacher renders and publishes their own
// lesson; teachers pick published lessons from the library; an admin sees every lesson and can take
// one down, which stops its cues being served.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { handleStoreApi } from "./d1-api.js";
import { developerToken, memoryD1, memoryR2 } from "./test-env.js";
import { handleAutoclassApi } from "./autoclass-api.js";
import { saveTokenSettings } from "./autoclass-tokens.js";
import { publishRender, readLesson, scriptHash } from "./autoclass-lessons.js";

globalThis.FixedLengthStream ??= class extends TransformStream {
  constructor() {
    super();
  }
};

const script = JSON.parse(readFileSync(new URL("./fixtures/animal-homes.json", import.meta.url), "utf8"));
// The CMS says who is an admin: a token named admin-* is one.
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url).endsWith("/api/me")) {
    const token = String(init?.headers?.Authorization || "");
    return Response.json({ user: { role: token.includes("admin-") ? "admin" : "teacher" } });
  }
  return realFetch(url, init);
};

async function setup() {
  const AUTOCLASS_VIDEO = { getByName: () => ({ fetch: async () => Response.json({ status: "queued" }, { status: 202 }) }) };
  const env = { DB: memoryD1(), UPLOADS: memoryR2(), CMS_API_BASE: "https://cms.test", AUTOCLASS_VIDEO, AUTOCLASS: "1" };
  const token = await developerToken(handleStoreApi, env);
  await saveTokenSettings(env, { defaultMonthly: 10000 }); // renders cost tokens (autoclass-tokens.test.js)
  const call = async (path, { method = "GET", json, bearer = token } = {}) => {
    const url = new URL(path, "https://class.lango.ai");
    const headers = new Headers(bearer === null ? {} : { authorization: `Bearer ${bearer}` });
    if (json !== undefined) headers.set("content-type", "application/json");
    const res = await handleAutoclassApi(new Request(url, { method, headers, body: json !== undefined ? JSON.stringify(json) : undefined }), env, url);
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  return { env, call };
}

const ID = "/api/autoclass/lessons/animal-homes";

async function publish(env) {
  const lesson = await readLesson(env, "animal-homes");
  await env.UPLOADS.put("uploads/autoclass/animal-homes/r1/cues.json", JSON.stringify({ lessonId: "animal-homes" }));
  await publishRender(env, "animal-homes", { renderId: "r1", scriptHash: await scriptHash(lesson.script), mediaUrl: "/uploads/autoclass/animal-homes/r1", startedAt: "2026-12-01T00:00:00Z", at: "2026-12-01T00:20:00Z" });
}

test("a new lesson renders straight away and publishes, with no approval step", async () => {
  const { env, call } = await setup();
  assert.equal((await call(ID, { method: "PUT", json: script })).status, 201);
  assert.equal((await call(`${ID}/render`, { method: "POST" })).status, 202);
  await publish(env);
  assert.equal((await readLesson(env, "animal-homes")).published.renderId, "r1");
  assert.equal((await call(`${ID}/cues`, { bearer: null })).status, 200);
});

test("the library lists published lessons only, the teacher's own first", async () => {
  const { env, call } = await setup();
  await call(ID, { method: "PUT", json: script });
  assert.deepEqual((await call("/api/autoclass/library")).body.lessons, [], "not published yet");
  await publish(env);
  const [lesson] = (await call("/api/autoclass/library")).body.lessons;
  assert.equal(lesson.id, "animal-homes");
  assert.equal(lesson.mine, true);
  assert.equal(typeof lesson.title, "string");
  assert.equal((await call("/api/autoclass/library", { bearer: null })).status, 401);
});

test("only an admin lists every lesson and takes one down; a taken-down lesson is not served or listed", async () => {
  const { env, call } = await setup();
  await call(ID, { method: "PUT", json: script });
  await publish(env);
  assert.equal((await call("/api/autoclass/lessons", { bearer: "teacher-2" })).status, 403);
  assert.equal((await call(`${ID}/takedown`, { method: "POST", json: { down: true }, bearer: "teacher-2" })).status, 403);
  const list = await call("/api/autoclass/lessons", { bearer: "admin-2" });
  assert.equal(list.body.lessons[0].id, "animal-homes");
  assert.equal(list.body.lessons[0].takenDown, null);

  const down = await call(`${ID}/takedown`, { method: "POST", json: { down: true, reason: "wrong words" }, bearer: "admin-2" });
  assert.equal(down.status, 200);
  assert.equal(down.body.takenDown.reason, "wrong words");
  assert.equal((await call(`${ID}/cues`, { bearer: null })).status, 404);
  assert.deepEqual((await call("/api/autoclass/library")).body.lessons, []);
  assert.equal((await call(ID)).body.lesson.playUrl, null);

  await call(`${ID}/takedown`, { method: "POST", json: { down: false }, bearer: "admin-2" });
  assert.equal((await call(`${ID}/cues`, { bearer: null })).status, 200);
});
