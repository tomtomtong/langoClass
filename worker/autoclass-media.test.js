// The autoclass picture library (worker/autoclass-media.js): pictures in the lesson media folder are
// indexed, described once by a vision model, and found by meaning; course uploads are never indexed.
import assert from "node:assert/strict";
import test from "node:test";
import { handleStoreApi } from "./d1-api.js";
import { developerToken, memoryD1, memoryR2 } from "./test-env.js";
import { handleAutoclassApi } from "./autoclass-api.js";
import { describePending, refreshLibrary, scanLibrary, searchPictures } from "./autoclass-media.js";

const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url).endsWith("/api/me")) {
    const token = String(init?.headers?.Authorization || "");
    return Response.json({ user: { id: 1, role: token.includes("admin-") ? "admin" : "teacher" } });
  }
  return realFetch(url, init);
};

// A vision model that describes a picture from its file name.
const vision = async (url, init) => {
  const body = JSON.parse(init.body);
  const name = body.messages[0].content[1].text.split("File name: ")[1];
  const words = { "hive.png": ["beehive", "bees", "honey", "蜂巢", "蜜蜂"], "nest.jpg": ["bird", "nest", "eggs", "鳥巢"] }[name] || ["thing"];
  return Response.json({ choices: [{ message: { content: `Sure: {"description": "A picture of ${words[0]}.", "keywords": ${JSON.stringify(words)}}` } }] });
};

async function setup() {
  const env = { DB: memoryD1(), UPLOADS: memoryR2(), CMS_API_BASE: "https://cms.test", AUTOCLASS: "1", INWORLD_API_KEY: "k" };
  const token = await developerToken(handleStoreApi, env);
  const call = async (path, { method = "GET", body, bearer = token } = {}) => {
    const url = new URL(path, "https://class.lango.ai");
    const res = await handleAutoclassApi(new Request(url, { method, headers: { authorization: `Bearer ${bearer}` }, body }), env, url);
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  return { env, call };
}

test("pictures in the media folder are indexed and described; course uploads are not", async () => {
  const { env } = await setup();
  await env.UPLOADS.put("uploads/autoclass/_media/hive.png", "png");
  await env.UPLOADS.put("uploads/autoclass/_media/nest.jpg", "jpg");
  await env.UPLOADS.put("uploads/autoclass/_media/song.mp3", "mp3");
  await env.UPLOADS.put("uploads/images/class-photo.jpg", "jpg");
  assert.equal((await scanLibrary(env)).added, 2);
  assert.equal((await scanLibrary(env)).added, 0, "a second scan adds nothing");

  // Before it is described a picture is found by its file name.
  assert.deepEqual((await searchPictures(env, "hive")).map((p) => p.name), ["hive.png"]);
  assert.equal((await describePending(env, 10, vision)).described, 2);
  const bees = await searchPictures(env, "蜜蜂");
  assert.deepEqual(bees.map((p) => p.url), ["/uploads/autoclass/_media/hive.png"]);
  assert.equal(bees[0].description, "A picture of beehive.");
  assert.deepEqual((await searchPictures(env, "bird eggs")).map((p) => p.name), ["nest.jpg"]);
  assert.deepEqual(await searchPictures(env, "bird bees"), [], "every word must match");
  assert.equal((await searchPictures(env, "")).length, 2);
});

test("a picture the model cannot describe is kept, findable by name, and not retried at once", async () => {
  const { env } = await setup();
  await env.UPLOADS.put("uploads/autoclass/_media/odd-cat.png", "png");
  await scanLibrary(env);
  const broken = async () => Response.json({ error: { message: "nope" } }, { status: 500 });
  assert.equal((await describePending(env, 10, broken)).described, 0);
  assert.equal((await describePending(env, 10, vision)).tried, 0, "a failure waits a day");
  assert.deepEqual((await searchPictures(env, "cat")).map((p) => p.described), [false]);
});

test("teachers search the library; only an admin runs the indexer", async () => {
  const { env, call } = await setup();
  delete env.INWORLD_API_KEY; // no real vision call: the upload is indexed by name only
  const upload = await call("/api/autoclass/media/hive.png", { method: "PUT", body: "png-bytes" });
  assert.equal(upload.status, 201);
  const found = await call("/api/autoclass/media?q=hive");
  assert.deepEqual(found.body.pictures.map((p) => p.url), ["/uploads/autoclass/_media/hive.png"]);
  assert.equal((await call("/api/autoclass/media/index", { method: "POST", body: "{}" })).status, 403);
  const run = await call("/api/autoclass/media/index", { method: "POST", body: "{}", bearer: "admin-1" });
  assert.equal(run.status, 200);
  assert.equal(typeof run.body.added, "number");
});

test("the hourly refresh indexes what an upload elsewhere put in the folder", async () => {
  const { env } = await setup();
  const before = globalThis.fetch;
  globalThis.fetch = async (url, init) => (String(url).includes("inworld") ? vision(url, init) : before(url, init));
  try {
    await env.UPLOADS.put("uploads/autoclass/_media/nest.jpg", "jpg");
    const summary = await refreshLibrary(env);
    assert.equal(summary.scanned, 1);
    assert.equal(summary.described, 1);
  } finally {
    globalThis.fetch = before;
  }
});
