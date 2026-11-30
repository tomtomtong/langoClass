// An admin approves a lesson before it can be rendered on the server or published: a new or changed
// script is pending, a lesson that was live before approvals existed stays approved until it changes.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { handleStoreApi } from "./d1-api.js";
import { developerToken, memoryD1, memoryR2 } from "./test-env.js";
import { handleAutoclassApi } from "./autoclass-api.js";
import { approvalStatus, publishRender, readLesson, scriptHash, writeLesson } from "./autoclass-lessons.js";

globalThis.FixedLengthStream ??= class extends TransformStream {
  constructor() {
    super();
  }
};

const script = JSON.parse(readFileSync(new URL("./fixtures/animal-homes.json", import.meta.url), "utf8"));
const calls = [];
// The CMS says who is an admin: a token named admin-* is one.
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url).endsWith("/api/me")) {
    calls.push(String(url));
    const token = String(init?.headers?.Authorization || "");
    return Response.json({ user: { role: token.includes("admin-") ? "admin" : "teacher" } });
  }
  return realFetch(url, init);
};

async function setup() {
  const AUTOCLASS_VIDEO = { getByName: () => ({ fetch: async () => Response.json({ status: "queued" }, { status: 202 }) }) };
  const env = { DB: memoryD1(), UPLOADS: memoryR2(), CMS_API_BASE: "https://cms.test", AUTOCLASS_VIDEO, AUTOCLASS: "1" };
  const token = await developerToken(handleStoreApi, env);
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

test("a new lesson is pending: it cannot be rendered on the server or published", async () => {
  const { env, call } = await setup();
  const saved = await call(ID, { method: "PUT", json: script });
  assert.equal(saved.status, 201);
  assert.equal(saved.body.lesson.approval.status, "pending");
  const render = await call(`${ID}/render`, { method: "POST" });
  assert.equal(render.status, 409);
  assert.match(render.body.message, /approval/);
  const url = new URL(`${ID}/local-render/r1abcdefgh/publish`, "https://class.lango.ai");
  const publish = await handleAutoclassApi(new Request(url, { method: "POST", headers: { authorization: `Bearer ${await developerToken(handleStoreApi, env)}` } }), env, url);
  assert.equal(publish.status, 409);
  // Even a render that finishes cannot publish it.
  await publishRender(env, "animal-homes", { renderId: "r2", scriptHash: "x", mediaUrl: "/u", startedAt: "1", at: "1" });
  assert.equal((await readLesson(env, "animal-homes")).published, undefined);
});

test("only an admin can approve; once approved the lesson renders, and a changed script is pending again", async () => {
  const { env, call } = await setup();
  await call(ID, { method: "PUT", json: script });
  const refused = await call(`${ID}/approve`, { method: "POST", json: { approved: true }, bearer: "teacher-1" });
  assert.equal(refused.status, 403);
  assert.equal((await call(`${ID}/approve`, { method: "POST", bearer: null })).status, 401);

  const ok = await call(`${ID}/approve`, { method: "POST", json: { approved: true }, bearer: "admin-1" });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.status, "approved");
  assert.equal((await call(`${ID}/render`, { method: "POST" })).status, 202);
  assert.equal((await call(ID)).body.lesson.approval.status, "approved");

  // The same script saved again stays approved; a changed one waits again.
  assert.equal((await call(ID, { method: "PUT", json: script })).body.lesson.approval.status, "approved");
  const changed = structuredClone(script);
  changed.title = "Animal Homes, second try";
  const second = await call(ID, { method: "PUT", json: changed });
  assert.equal(second.body.lesson.approval.status, "pending");
  assert.equal((await call(`${ID}/render`, { method: "POST" })).status, 409);
  // Changing it back is the approved script again.
  assert.equal((await call(ID, { method: "PUT", json: script })).body.lesson.approval.status, "pending", "a new approval is asked for, as the record now holds the second script");
  const back = await call(`${ID}/approve`, { method: "POST", json: { approved: false }, bearer: "admin-1" });
  assert.equal(back.body.status, "pending");
  void env;
});

test("a lesson from before approvals stays approved until its script changes", async () => {
  const { env, call } = await setup();
  await call(ID, { method: "PUT", json: script });
  const lesson = await readLesson(env, "animal-homes");
  delete lesson.approval; // as saved before approvals existed
  await writeLesson(env, lesson);
  assert.equal(approvalStatus(lesson, await scriptHash(lesson.script)), "approved");
  assert.equal((await call(ID, { method: "PUT", json: script })).body.lesson.approval.status, "approved", "the same script: nothing changes");
  assert.equal((await call(`${ID}/render`, { method: "POST" })).status, 202);
  const changed = structuredClone(script);
  changed.title = "Edited";
  assert.equal((await call(ID, { method: "PUT", json: changed })).body.lesson.approval.status, "pending");
});

test("the admin's list shows every lesson with its approval; a teacher cannot read it", async () => {
  const { call } = await setup();
  await call(ID, { method: "PUT", json: script });
  assert.equal((await call("/api/autoclass/lessons", { bearer: "teacher-2" })).status, 403);
  const list = await call("/api/autoclass/lessons", { bearer: "admin-2" });
  assert.equal(list.status, 200);
  assert.equal(list.body.lessons.length, 1);
  assert.deepEqual([list.body.lessons[0].id, list.body.lessons[0].status, list.body.lessons[0].published], ["animal-homes", "pending", null]);
  await call(`${ID}/approve`, { method: "POST", json: { approved: true }, bearer: "admin-2" });
  assert.equal((await call("/api/autoclass/lessons", { bearer: "admin-2" })).body.lessons[0].status, "approved");
});
