import assert from "node:assert/strict";
import test from "node:test";
import { writeLesson } from "./autoclass-lessons.js";
import { SESSION_TTL_MS, SIGN_IN_TTL_MS, handleFamilyApi } from "./family.js";
import { handleFamilyShelf } from "./family-shelf.js";
import { handlePublicLessons } from "./public-autoclass-lessons.js";
import { LIMITS } from "./family-usage.js";
import { handlePublicRoom } from "./public-autoclass-room.js";
import { memoryD1 } from "./test-env.js";

const T0 = Date.now();
const HOUR = 3_600_000;
const SECRET = "test-link-secret";
const FAMILY = "a1b2c3d4e5f6a7b8c9d0";
const LESSON = "animal-homes";

async function setup(t, vars = {}) {
  const rooms = { getByName: () => ({ openPublic: async () => ({}), nextPublic: async () => ({ ok: true }), read: async () => null }) };
  const env = { DB: memoryD1(), ROOM: rooms, FAMILY_LINK_SECRET: SECRET, CMS_API_BASE: `https://cms-${Math.random()}.test`, ...vars };
  await writeLesson(env, { id: LESSON, teacherId: 7, script: { id: LESSON, title: "Animal homes", voice: { language: "en-US" }, scenes: [{}, {}, {}] } });
  await writeLesson(env, { id: "christmas-japanese-english", script: { id: "christmas-japanese-english", title: "Christmas", scenes: [{}] } });
  t.mock.method(globalThis, "fetch", async (url, init) => Response.json({ user: { role: new Headers(init?.headers).get("authorization") === "Bearer admin" ? "admin" : "teacher" } }));
  const call = async (handler, method, path, { body, now = T0, ...headers } = {}) => {
    const url = new URL(`https://class.lango.ai${path}`);
    const res = await handler(new Request(url, { method, headers: { "content-type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined }), env, url, now);
    return { status: res.status, body: await res.json(), cookie: (res.headers.get("set-cookie") || "").split(";")[0], setCookie: res.headers.get("set-cookie") || "" };
  };
  const family = (method, path, options) => call(handleFamilyApi, method, `/api/family/${path}`, options);
  const shelf = (method, path, options) => call(handleFamilyShelf, method, `/api/family-shelf${path}`, { authorization: "Bearer admin", ...options });
  const room = (body, cookie) => call(handlePublicRoom, "POST", "/api/autoclass/public-room", { body, ...(cookie ? { cookie } : {}) });
  const signIn = async (familyId = FAMILY, now = T0) => {
    const { body } = await family("POST", "sign-in/start", { now });
    await family("POST", "sign-in/confirm", { now, "x-family-link-secret": SECRET, body: { code: body.code, familyId, name: "Mia" } });
    return (await family("POST", "sign-in/claim", { now, body: { claimId: body.claimId } })).cookie;
  };
  return { env, family, shelf, room, signIn, list: () => call(handlePublicLessons, "GET", "/api/autoclass/public-lessons") };
}

test("a parent confirms the code in the parent app, and only that screen is signed in, once", async (t) => {
  const { env, family } = await setup(t, { PARENT_APP_ORIGIN: "http://localhost:5173/" });
  const { body: start } = await family("POST", "sign-in/start");
  assert.equal(start.url, `http://localhost:5173/?class=${start.code}`);
  assert.equal(start.url.includes(start.claimId), false);
  const parent = { "x-family-link-secret": SECRET };
  assert.equal((await family("POST", "sign-in/look", { ...parent, body: { code: start.code.toLowerCase() } })).body.status, "waiting");
  const claim = () => family("POST", "sign-in/claim", { body: { claimId: start.claimId } });
  assert.deepEqual((await claim()).body, { status: "waiting" });
  assert.equal((await family("POST", "sign-in/confirm", { ...parent, body: { code: start.code, familyId: FAMILY, name: "Mia" } })).body.status, "done");
  assert.equal((await family("POST", "sign-in/confirm", { ...parent, body: { code: start.code, familyId: "b".repeat(20) } })).body.status, "expired", "nobody else can take it");
  const done = await claim();
  assert.equal(done.body.status, "done");
  assert.match(done.setCookie, /HttpOnly; SameSite=Lax; .*Secure/);
  assert.equal((await claim()).body.status, "expired");
  const { store, privacy, ...me } = (await family("GET", "me", { cookie: done.cookie })).body;
  assert.deepEqual(me, { signedIn: true, canSignIn: true, name: "Mia", progress: [], owned: [], plusUntil: 0, coins: null });
  assert.equal(privacy, "http://localhost:5173/privacy");
  assert.match(store, /^http:\/\/localhost:5173\/\?family=[0-9a-f]{10}$/);
  assert.equal(store.includes(FAMILY), false);
  const kept = JSON.stringify(env.DB.raw.prepare("SELECT * FROM family_sessions").all());
  assert.equal(kept.includes(done.cookie.split("=")[1]), false, "the cookie itself is not kept");
});

test("only the parent app's server can confirm a code, and a code ends", async (t) => {
  const { family } = await setup(t);
  const { body } = await family("POST", "sign-in/start");
  for (const headers of [{}, { "x-family-link-secret": "wrong" }, { "x-family-link-secret": "" }]) {
    assert.equal((await family("POST", "sign-in/confirm", { ...headers, body: { code: body.code, familyId: FAMILY } })).status, 403);
    assert.equal((await family("POST", "sign-in/look", { ...headers, body: { code: body.code } })).status, 403);
  }
  const late = { now: T0 + SIGN_IN_TTL_MS, "x-family-link-secret": SECRET };
  assert.equal((await family("POST", "sign-in/confirm", { ...late, body: { code: body.code, familyId: FAMILY } })).body.status, "expired");
  assert.equal((await family("POST", "sign-in/claim", { ...late, body: { claimId: body.claimId } })).body.status, "expired");
  const wa = await family("POST", "sign-in/confirm", { "x-family-link-secret": SECRET, body: { code: body.code, familyId: "wa:+85290000000" } });
  assert.equal(wa.status, 400, "an id with a phone number in it is refused");
});

test("with no secret set nobody can sign in, and the page is told so", async (t) => {
  const { family } = await setup(t, { FAMILY_LINK_SECRET: "" });
  assert.equal((await family("POST", "sign-in/start")).status, 503);
  assert.equal((await family("POST", "sign-in/confirm", { "x-family-link-secret": "", body: { code: "ABCDEFGH", familyId: FAMILY } })).status, 403);
  assert.deepEqual((await family("GET", "me")).body, { signedIn: false, canSignIn: false, progress: [], privacy: "https://parent.lango.ai/privacy" });
});

test("signing out ends that screen only, and another site cannot do it", async (t) => {
  const { family, signIn } = await setup(t);
  const [tv, phone] = [await signIn(), await signIn()];
  assert.equal((await family("POST", "sign-out", { cookie: tv, origin: "https://evil.test" })).status, 403);
  assert.match((await family("POST", "sign-out", { cookie: tv, origin: "https://class.lango.ai" })).setCookie, /Max-Age=0/);
  assert.equal((await family("GET", "me", { cookie: tv })).body.signedIn, false);
  assert.equal((await family("GET", "me", { cookie: phone })).body.signedIn, true);
  assert.equal((await family("GET", "me", { cookie: phone, now: T0 + SESSION_TTL_MS })).body.signedIn, false);
});

test("a family goes on from the same scene on another screen, and keeps its best stars", async (t) => {
  const { family, signIn } = await setup(t);
  const [tv, phone, other] = [await signIn(), await signIn(), await signIn("another-family-0001")];
  const save = (cookie, body) => family("PUT", "progress", { cookie, body: { lessonId: "christmas-japanese-english", ...body } });
  const read = async (cookie) => (await family("GET", "me", { cookie })).body.progress.map(({ scene, stars, finished }) => ({ scene, stars, finished }));
  assert.equal((await save(tv, { scene: 5 })).status, 200);
  assert.deepEqual(await read(phone), [{ scene: 5, stars: 0, finished: false }]);
  assert.deepEqual(await read(other), []);
  await save(phone, { done: true, stars: 3 });
  assert.deepEqual(await read(tv), [{ scene: -1, stars: 3, finished: true }]);
  await save(tv, { scene: 2 });
  await save(tv, { done: true, stars: 1 });
  assert.deepEqual(await read(tv), [{ scene: -1, stars: 3, finished: true }]);
  assert.equal((await save("", { scene: 1 })).status, 401);
  assert.equal((await save(tv, { scene: -4 })).status, 400);
  assert.equal((await save(tv, { lessonId: "not-listed", scene: 1 })).status, 404);
});

test("a free time opens and shuts a lesson by itself, for families that signed in", async (t) => {
  const { shelf, room, signIn, list } = await setup(t);
  const cookie = await signIn();
  const start = async (who) => {
    const res = await room({ lessonId: LESSON }, who);
    return [res.status, res.body.code];
  };
  assert.deepEqual(await start(cookie), [403, "shut"], "not on the shelf");
  await shelf("PUT", `/lessons/${LESSON}`, { body: { solo: true, tier: "special" } });
  assert.deepEqual(await start(cookie), [403, "shut"], "no free time yet, and no price");
  const added = await shelf("POST", "/free-times", { body: { lessonId: LESSON, startsAt: T0 + HOUR, endsAt: T0 + 3 * HOUR } });
  assert.equal(added.status, 201);

  t.mock.timers.enable({ apis: ["Date"], now: T0 });
  const shown = async () => (await list()).body.lessons.find((item) => item.id === LESSON);
  assert.deepEqual([(await shown()).open, (await shown()).freeFrom, (await shown()).freeUntil], [false, T0 + HOUR, T0 + 3 * HOUR]);
  t.mock.timers.setTime(T0 + HOUR - 1);
  assert.deepEqual(await start(cookie), [403, "shut"]);
  t.mock.timers.setTime(T0 + HOUR);
  assert.deepEqual(await start(), [401, "signIn"]);
  assert.equal((await start(cookie))[0], 201);
  t.mock.timers.setTime(T0 + 3 * HOUR - 1);
  assert.equal((await start(cookie))[0], 201);
  t.mock.timers.setTime(T0 + 3 * HOUR);
  assert.deepEqual(await start(cookie), [403, "shut"]);
  assert.equal((await shown()).freeUntil, null);
});

test("a room that is open cannot take a lesson that is shut", async (t) => {
  const { room } = await setup(t);
  const open = await room({ lessonId: "christmas-japanese-english" });
  assert.equal(open.status, 201);
  const next = await room({ lessonId: "christmas-japanese-english", ...open.body });
  assert.deepEqual([next.status, next.body], [200, open.body]);
  assert.equal((await room({ lessonId: LESSON, ...open.body })).status, 403);
});

test("a family starts so many lessons a day", async (t) => {
  const { env, room, signIn } = await setup(t);
  const cookie = await signIn();
  const add = env.DB.raw.prepare("INSERT INTO family_plays (family_id, lesson_id, started_at) VALUES (?, 'x', ?)");
  for (let i = 0; i < LIMITS.familyPlaysPerDay; i += 1) add.run(FAMILY, Date.now() - i);
  const res = await room({ lessonId: "christmas-japanese-english" }, cookie);
  assert.deepEqual([res.status, res.body.code], [429, "limit"]);
  assert.equal((await room({ lessonId: "christmas-japanese-english" }, await signIn("another-family-0001"))).status, 201);
});

test("only an admin changes the shelf, and mistakes in a free time are refused", async (t) => {
  const { env, shelf } = await setup(t);
  assert.equal((await shelf("GET", "", { authorization: "Bearer teacher" })).status, 403);
  assert.equal((await shelf("GET", "", { authorization: "" })).status, 401);
  assert.equal((await shelf("PUT", "/lessons/no-such-lesson", { body: {} })).status, 404);
  const add = (startsAt, endsAt, lessonId = LESSON) => shelf("POST", "/free-times", { body: { lessonId, startsAt, endsAt } });
  assert.equal((await add(T0, T0 + HOUR)).status, 404, "not on the shelf");
  const saved = await shelf("PUT", `/lessons/${LESSON}`, { body: {} });
  assert.deepEqual(saved.body.lesson, { lessonId: LESSON, open: false, tier: "standard", coins: 0, solo: false, shown: true, sort: 4 });
  assert.equal((await add(T0 + HOUR, T0 + HOUR)).status, 400);
  assert.equal((await add(T0 - 2 * HOUR, T0 - HOUR)).status, 400);
  assert.equal((await add(null, "soon")).status, 400);
  assert.equal((await add(T0, T0 + HOUR, "christmas-japanese-english")).status, 409, "always free");
  const first = await add(T0 - HOUR, T0 + HOUR);
  assert.equal(first.status, 201);
  assert.equal((await add(T0, T0 + 2 * HOUR)).status, 409, "twice at once");

  await writeLesson(env, { id: "little-gita-1-courage-to-try", script: { id: "little-gita-1-courage-to-try", scenes: [] } });
  await shelf("PUT", "/lessons/little-gita-1-courage-to-try", { body: { open: false } });
  const other = await add(T0, T0 + 2 * HOUR, "little-gita-1-courage-to-try");
  assert.deepEqual([other.status, other.body.overlaps.map((time) => time.lessonId)], [201, [LESSON]], "two lessons at once is allowed, with a warning");

  await shelf("DELETE", `/free-times/${first.body.freeTime.id}`);
  const { freeTimes } = (await shelf("GET", "")).body;
  assert.equal(freeTimes.find((time) => time.id === first.body.freeTime.id).endsAt, T0, "a running one ends now");

  // Ended now and scheduled again from the same minute: the one that is over is not in the way.
  const running = await add(T0 + 40 * HOUR, T0 + 44 * HOUR);
  const later = T0 + 41 * HOUR;
  await shelf("DELETE", `/free-times/${running.body.freeTime.id}`, { now: later });
  const again = await shelf("POST", "/free-times", { now: later, body: { lessonId: LESSON, startsAt: later - 30_000, endsAt: later + HOUR } });
  assert.equal(again.status, 201);
});
