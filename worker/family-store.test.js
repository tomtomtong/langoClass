import assert from "node:assert/strict";
import test from "node:test";
import { handleAutoclassApi } from "./autoclass-api.js";
import { writeLesson } from "./autoclass-lessons.js";
import { handleFamilyApi } from "./family.js";
import { handleFamilyShelf } from "./family-shelf.js";
import { PLUS_KEPT_MS } from "./family-store.js";
import { handlePublicLessons } from "./public-autoclass-lessons.js";
import { handlePublicRoom } from "./public-autoclass-room.js";
import { memoryD1 } from "./test-env.js";

const SECRET = "test-link-secret";
const FAMILY = "a1b2c3d4e5f6a7b8c9d0";
const OTHER = "another-family-0001";
const LESSON = "animal-homes";
const HOUR = 3_600_000;

// `parent`: the parent app's answers, by step; a function gets the body. Its calls are kept in `asked`.
async function setup(t, parent = {}) {
  const env = { AUTOCLASS: "1", DB: memoryD1(), ROOM: { getByName: () => ({ openPublic: async () => ({}) }) }, FAMILY_LINK_SECRET: SECRET, CMS_API_BASE: `https://cms-${Math.random()}.test` };
  await writeLesson(env, { id: LESSON, teacherId: 7, script: { id: LESSON, title: "Animal homes", voice: { language: "en-US" }, scenes: [{}, {}, {}] } });
  const asked = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const step = String(url).match(/^https:\/\/parent\.lango\.ai\/api\/internal\/class\/(.+)$/)?.[1];
    const auth = new Headers(init?.headers);
    if (!step) return auth.get("authorization") === "Bearer nobody" ? Response.json({}, { status: 401 }) : Response.json({ user: { role: auth.get("authorization") === "Bearer admin" ? "admin" : "teacher" } });
    assert.equal(auth.get("x-family-link-secret"), SECRET);
    const body = JSON.parse(init.body);
    asked.push([step, body]);
    const answer = typeof parent[step] === "function" ? parent[step](body) : parent[step];
    if (!answer) throw new Error("offline");
    return Response.json(answer.body ?? answer, { status: answer.status ?? 200 });
  });
  const call = async (handler, method, path, { body, now, ...headers } = {}) => {
    const url = new URL(`https://class.lango.ai${path}`);
    const res = await handler(new Request(url, { method, headers: { "content-type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined }), env, url, now ?? Date.now());
    return { status: res.status, body: await res.json(), cookie: (res.headers.get("set-cookie") || "").split(";")[0] };
  };
  const family = (method, path, options) => call(handleFamilyApi, method, `/api/family/${path}`, options);
  const link = (step, body, secret = SECRET) => family("POST", step, { body, "x-family-link-secret": secret });
  const shelf = (method, path, body) => call(handleFamilyShelf, method, `/api/family-shelf${path}`, { authorization: "Bearer admin", body });
  const start = async (cookie) => {
    const res = await call(handlePublicRoom, "POST", "/api/autoclass/public-room", { body: { lessonId: LESSON }, ...(cookie ? { cookie } : {}) });
    return res.status === 201 ? "yes" : `${res.status} ${res.body.code}`;
  };
  const list = async (cookie) => (await call(handlePublicLessons, "GET", "/api/autoclass/public-lessons", cookie ? { cookie } : {})).body.lessons.find((item) => item.id === LESSON);
  const live = async (headers) => (await call(handleAutoclassApi, "GET", `/api/autoclass/lessons/${LESSON}/live`, headers)).status;
  const signIn = async (familyId = FAMILY) => {
    const { body } = await family("POST", "sign-in/start");
    await link("sign-in/confirm", { code: body.code, familyId, name: "Mia" });
    return (await family("POST", "sign-in/claim", { body: { claimId: body.claimId } })).cookie;
  };
  const buy = (more = {}) => link("store/grant", { familyId: FAMILY, lessonId: LESSON, purchaseId: "p1", coins: 50, ...more }).then((res) => res.body);
  return { env, asked, family, link, shelf, start, list, live, signIn, buy };
}

test("a bought lesson opens for that family only, and a purchase sent twice counts once", async (t) => {
  const { env, family, shelf, start, list, signIn, buy } = await setup(t, { family: { plusUntil: 0, coins: 80 } });
  await shelf("PUT", `/lessons/${LESSON}`, { tier: "special", coins: 50 });
  const [mine, other] = [await signIn(), await signIn(OTHER)];
  assert.deepEqual([await start(), await start(mine)], ["402 buy", "402 buy"]);
  assert.deepEqual([(await list()).tier, (await list()).coins], ["special", 50]);
  assert.deepEqual(await buy(), { status: "granted" });
  assert.deepEqual(await buy(), { status: "granted" }, "sent again");
  assert.deepEqual(await Promise.all([buy(), buy()]), [{ status: "granted" }, { status: "granted" }]);
  assert.equal(env.DB.raw.prepare("SELECT COUNT(*) AS n FROM family_owned").get().n, 1);
  assert.deepEqual([await start(mine), await start(other)], ["yes", "402 buy"]);
  assert.deepEqual((await family("GET", "me", { cookie: mine })).body.owned, [LESSON]);
  // Another purchase of the same lesson, or the same id for somebody else, is refused, so the coins go back.
  assert.deepEqual(await buy({ purchaseId: "p2" }), { status: "refused", reason: "already_owned" });
  assert.deepEqual(await buy({ familyId: OTHER }), { status: "refused", reason: "ended" });
});

test("a parent who deletes the account is signed out and forgotten here, and only the parent app can ask for it", async (t) => {
  const { env, family, link, shelf, start, signIn, buy } = await setup(t, { family: { plusUntil: 0, coins: 80 } });
  await shelf("PUT", `/lessons/${LESSON}`, { tier: "special", coins: 50 });
  const [mine, other] = [await signIn(), await signIn(OTHER)];
  await buy();
  await buy({ familyId: OTHER, purchaseId: "p2" });
  assert.deepEqual([await start(mine), await start(other)], ["yes", "yes"]);
  for (const wrong of ["", "wrong"]) assert.equal((await link("store/forget", { familyId: FAMILY }, wrong)).status, 403);
  assert.equal((await link("store/forget", { familyId: "x" })).status, 400);
  assert.equal(await start(mine), "yes");
  // Sent again when the answer was lost.
  for (let i = 0; i < 2; i += 1) assert.deepEqual((await link("store/forget", { familyId: FAMILY })).body, { ok: true });
  for (const { name } of env.DB.raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'family_%'").all()) {
    assert.equal(JSON.stringify(env.DB.raw.prepare(`SELECT * FROM ${name}`).all()).includes(FAMILY), false, name);
  }
  assert.equal((await family("GET", "me", { cookie: mine })).body.signedIn, false);
  assert.deepEqual([await start(mine), await start(other)], ["402 buy", "yes"]);
});

test("a purchase is refused at an old price or when the lesson is not sold", async (t) => {
  const { shelf, buy, link } = await setup(t);
  assert.equal((await buy()).reason, "not_listed", "not on the shelf");
  await shelf("PUT", `/lessons/${LESSON}`, {});
  assert.equal((await buy()).reason, "not_listed", "no price");
  await shelf("PUT", `/lessons/${LESSON}`, { coins: 60 });
  assert.equal((await buy()).reason, "price_changed");
  await shelf("PUT", `/lessons/${LESSON}`, { coins: 50, shown: false });
  assert.equal((await buy()).reason, "not_listed");
  await shelf("PUT", `/lessons/${LESSON}`, { shown: true, open: true });
  assert.equal((await buy()).reason, "not_listed", "it is free for everyone");
  assert.equal((await link("store/grant", { familyId: FAMILY, lessonId: LESSON, purchaseId: "p1", coins: 50 }, "wrong")).status, 403);
  assert.equal((await link("store/lessons", { familyId: FAMILY }, "")).status, 403);
  for (const coins of [0, -5, 1.5, "x"]) assert.equal((await link("store/grant", { familyId: FAMILY, lessonId: LESSON, purchaseId: "p1", coins })).status, 400);
  for (const coins of [-1, 1.5, "x", 1e9]) assert.equal((await shelf("PUT", `/lessons/${LESSON}`, { coins })).status, 400);
});

test("Lango Plus opens standard lessons while it runs, and not special ones", async (t) => {
  const T0 = Date.now();
  t.mock.timers.enable({ apis: ["Date"], now: T0 });
  let plan = { plusUntil: T0 + HOUR, coins: 20 };
  const { asked, family, shelf, start, signIn } = await setup(t, { family: () => plan });
  await shelf("PUT", `/lessons/${LESSON}`, {});
  const cookie = await signIn();
  assert.equal(await start(cookie), "yes");
  assert.equal(await start(), "402 buy", "signed out");
  await start(cookie);
  assert.equal(asked.length, 1, "its word is used for a while");
  await shelf("PUT", `/lessons/${LESSON}`, { tier: "special", coins: 30 });
  assert.equal(await start(cookie), "402 buy");
  await shelf("PUT", `/lessons/${LESSON}`, { tier: "standard" });
  // The parent app is away: a plan that is still running counts, one that is over does not.
  plan = null;
  t.mock.timers.setTime(T0 + PLUS_KEPT_MS + 1);
  assert.equal(await start(cookie), "yes");
  t.mock.timers.setTime(T0 + HOUR);
  assert.equal(await start(cookie), "402 buy");
  // Paid just now: a screen that waits for it does not wait ten minutes.
  plan = { plusUntil: T0 + 30 * 24 * HOUR, coins: 520 };
  const me = (await family("GET", "me?fresh=1", { cookie })).body;
  assert.deepEqual([me.plusUntil, me.coins], [plan.plusUntil, 520]);
  assert.equal(await start(cookie), "yes");
});

test("a lesson no longer sold stays with the families that have it", async (t) => {
  const { shelf, start, list, signIn, buy } = await setup(t, { family: { plusUntil: 0, coins: 0 } });
  await shelf("PUT", `/lessons/${LESSON}`, { coins: 50 });
  await buy();
  const [mine, other] = [await signIn(), await signIn(OTHER)];
  assert.equal((await shelf("DELETE", `/lessons/${LESSON}`)).status, 409);
  await shelf("PUT", `/lessons/${LESSON}`, { shown: false });
  assert.deepEqual([await start(mine), await start(other)], ["yes", "403 shut"]);
  assert.deepEqual([!!(await list(mine)), !!(await list(other)), !!(await list())], [true, false, false]);
});

test("the script of a lesson that is not open is only for who may play it", async (t) => {
  const { env, shelf, live, signIn, buy, start } = await setup(t, { family: { plusUntil: 0, coins: 0 } });
  const refused = 401;
  assert.notEqual(await live({}), refused, "a school's lesson, not on the shelf, is as before");
  await shelf("PUT", `/lessons/${LESSON}`, { open: true, coins: 50 });
  assert.notEqual(await live({}), refused);
  await shelf("PUT", `/lessons/${LESSON}`, { open: false });
  const cookie = await signIn();
  assert.deepEqual([await live({}), await live({ cookie }), await live({ authorization: "Bearer nobody", "x-teacher-id": "9" })], [refused, refused, refused]);
  assert.notEqual(await live({ authorization: "Bearer teacher", "x-teacher-id": "7" }), refused);
  await buy();
  assert.equal(await start(cookie), "yes");
  assert.notEqual(await live({ cookie }), refused);
  // Taken back while they play: the lesson that is on can be finished, for a few hours.
  env.DB.raw.prepare("UPDATE family_owned SET ended_at = 1").run();
  assert.notEqual(await live({ cookie }), refused);
  env.DB.raw.prepare("UPDATE family_plays SET started_at = ?").run(Date.now() - 4 * HOUR);
  assert.equal(await live({ cookie }), refused);
});

test("an admin finds a family, gives a lesson, and refunds one once the parent app has given the coins back", async (t) => {
  let refund = null;
  const found = { familyId: FAMILY, name: "Mia", contact: "m•••@mail.test", coins: 5, plusUntil: 0 };
  const { asked, env, shelf, start, signIn, buy } = await setup(t, { family: { plusUntil: 0, coins: 5 }, find: ({ query }) => (query === "mia@mail.test" ? found : { status: 404, body: {} }), refund: () => refund });
  await shelf("PUT", `/lessons/${LESSON}`, { coins: 50 });
  const cookie = await signIn();
  assert.equal((await shelf("POST", "/families", { query: "nobody@mail.test" })).status, 404);
  const look = async () => (await shelf("POST", "/families", { query: "mia@mail.test" })).body;
  assert.deepEqual([(await look()).family.contact, (await look()).owned], ["m•••@mail.test", []]);
  assert.equal(JSON.stringify(env.DB.raw.prepare("SELECT * FROM family_plus").all()).includes("mail.test"), false);

  assert.equal((await shelf("POST", "/gifts", { familyId: FAMILY, lessonId: LESSON })).status, 400, "a gift has a reason");
  assert.equal((await shelf("POST", "/gifts", { familyId: FAMILY, lessonId: LESSON, reason: "Prize" })).status, 201);
  assert.equal((await shelf("POST", "/gifts", { familyId: FAMILY, lessonId: LESSON, reason: "Prize" })).status, 409);
  assert.equal(await start(cookie), "yes");
  const gift = (await look()).owned[0];
  assert.equal((await shelf("POST", `/owned/${gift.id}/end`, { reason: "Mistake" })).status, 200);
  assert.equal(asked.some(([step]) => step === "refund"), false, "a gift has no coins to give back");
  assert.equal(await start(cookie), "402 buy");

  await buy();
  const bought = (await look()).owned[0];
  assert.equal((await shelf("POST", `/owned/${bought.id}/end`, { reason: "Asked" })).status, 502);
  assert.equal(await start(cookie), "yes", "no coins back, so nothing is taken");
  refund = { ok: true };
  assert.equal((await shelf("POST", `/owned/${bought.id}/end`, { reason: "Asked" })).status, 200);
  assert.deepEqual(asked.filter(([step]) => step === "refund").at(-1), ["refund", { purchaseId: "p1" }]);
  assert.equal(await start(cookie), "402 buy");
  assert.deepEqual(await buy(), { status: "refused", reason: "ended" }, "the old purchase cannot come back");
  assert.equal((await buy({ purchaseId: "p3" })).status, "granted", "it can be bought again");
});
