// Playing at home end to end: the real room class, routes and tables, run in Node with a pretend platform and models.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { before, test } from "node:test";
import { LIMITS, PLAYS_KEPT_MS, PUBLIC_ROOM_LIFETIME_MS, VISITOR_KEPT_MS, cleanFamilyData, takeAi } from "./family-usage.js";
import { memoryD1 } from "./test-env.js";

const heard = [];
globalThis.__heard = heard;
const AI_STUB = `
const heard = globalThis.__heard;
export const completeText = async () => { heard.push("text"); return "{}"; };
export const speak = async () => { heard.push("speak"); return { audioContent: "AAAA", format: "mp3" }; };
export const speakAsTommy = speak;
export const transcribe = async () => { heard.push("transcribe"); return "a nest"; };
export const transcribeTimed = transcribe;
export const evaluatePronunciationDetail = async () => { heard.push("mark"); return { overall: 90 }; };
export const evaluatePronunciation = async () => 90;
export const speechReady = () => true;
export const textModelReady = () => true;
export const speechProvider = () => "stub";
export const speechLanguageFor = (text, language) => language;
export const speakLangCode = (value) => value;
export const sttLanguage = (value, fallback) => value || fallback;
`;
const SETTINGS_STUB = "export const withSettings = async (env) => env; export const handleConfigApi = async () => null;";
const asModule = (source) => `data:text/javascript,${encodeURIComponent(source)}`;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "cloudflare:workers") return { url: asModule("export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }"), shortCircuit: true };
    const found = nextResolve(specifier, context);
    if (found.url.endsWith("/worker/ai.js")) return { url: asModule(AI_STUB), shortCircuit: true };
    if (found.url.endsWith("/worker/app-settings.js")) return { url: asModule(SETTINGS_STUB), shortCircuit: true };
    return found;
  },
});

let RoomDurableObject, handlePublicRoom, handleFamilyApi, handleFamilyShelf, writeLesson;
before(async () => {
  globalThis.WebSocketRequestResponsePair = class {};
  ({ RoomDurableObject } = await import("./room.js"));
  ({ handlePublicRoom } = await import("./public-autoclass-room.js"));
  ({ handleFamilyApi } = await import("./family.js"));
  ({ handleFamilyShelf } = await import("./family-shelf.js"));
  ({ writeLesson } = await import("./autoclass-lessons.js"));
});

const LESSON = "christmas-japanese-english";
const FAMILY = "a1b2c3d4e5f6a7b8c9d0";
const SECRET = "test-link-secret";
const HOUR = 3_600_000;

function socket() {
  return {
    attachment: { id: Math.random().toString(36).slice(2), role: null, playerId: null },
    sent: [],
    serializeAttachment(value) { this.attachment = value; },
    deserializeAttachment() { return this.attachment; },
    send(text) { this.sent.push(JSON.parse(text)); },
    ack() { return this.sent.filter((m) => m.t === "ack").at(-1)?.data; },
  };
}

async function setup(t) {
  heard.length = 0;
  const rooms = new Map();
  const env = { DB: memoryD1(), FAMILY_LINK_SECRET: SECRET, CMS_API_BASE: `https://cms-${Math.random()}.test` };
  env.ROOM = {
    getByName(roomId) {
      if (!rooms.has(roomId)) {
        const sql = new DatabaseSync(":memory:");
        const sockets = [];
        const ctx = {
          alarm: null,
          storage: {
            sql: { exec: (text, ...args) => (args.length || /^\s*SELECT/.test(text) ? { toArray: () => rows(sql, text, args) , ...run(sql, text, args) } : (sql.exec(text), { toArray: () => [] })) },
            setAlarm: async (at) => { ctx.alarm = at; },
            deleteAlarm: async () => { ctx.alarm = null; },
          },
          blockConcurrencyWhile: (fn) => fn(),
          setWebSocketAutoResponse() {},
          getWebSockets: () => sockets,
          waitUntil() {},
        };
        rooms.set(roomId, { dobj: new RoomDurableObject(ctx, env), ctx, sockets, sql });
      }
      return rooms.get(roomId).dobj;
    },
  };
  await writeLesson(env, { id: LESSON, script: { id: LESSON, title: "Christmas", voice: { language: "en-US" }, scenes: [{}] } });
  t.mock.method(globalThis, "fetch", async (url, init) =>
    String(url).includes("/api/internal/class/") ? new Response("{}", { status: 503 }) : Response.json({ user: { role: new Headers(init?.headers).get("authorization") === "Bearer admin" ? "admin" : "teacher" } })
  );
  const call = async (handler, method, path, body, headers = {}) => {
    const url = new URL(`https://class.lango.ai${path}`);
    const res = await handler(new Request(url, { method, headers: { "content-type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined }), env, url);
    return { status: res.status, body: await res.json(), cookie: (res.headers.get("set-cookie") || "").split(";")[0] };
  };
  const room = (method, body, headers) => call(handlePublicRoom, method, "/api/autoclass/public-room", body, headers);
  const admin = (method, path, body) => call(handleFamilyShelf, method, `/api/family-shelf${path}`, body, { authorization: "Bearer admin" });
  const signIn = async () => {
    const { body } = await call(handleFamilyApi, "POST", "/api/family/sign-in/start", {});
    await call(handleFamilyApi, "POST", "/api/family/sign-in/confirm", { code: body.code, familyId: FAMILY, name: "Mia" }, { "x-family-link-secret": SECRET });
    return (await call(handleFamilyApi, "POST", "/api/family/sign-in/claim", { claimId: body.claimId })).cookie;
  };
  // The big screen and one phone, with a speaking question open.
  const play = async (headers = {}, body = {}) => {
    const opened = (await room("POST", { lessonId: LESSON, ...body }, headers)).body;
    const at = rooms.get(opened.roomId);
    let n = 0;
    const send = async (ws, event, data = {}) => {
      await at.dobj.webSocketMessage(ws, JSON.stringify({ t: "emit", id: `m${++n}`, event, data: { roomId: opened.roomId, ...data } }));
      return ws.ack();
    };
    const [host, phone] = [socket(), socket()];
    at.sockets.push(host, phone);
    assert.equal((await send(host, "host_session", { hostKey: opened.hostKey })).ok, true);
    assert.equal((await send(phone, "join_session", { displayName: "Mia", userId: "p1" })).ok, true);
    const ask = async () => {
      await send(host, "start_next_exercise", { exercise: { id: 7, type: "openanswer", title: "Say it", items: [{ topic: "Where does a bird live?" }] } });
      await send(host, "start_openanswer_round");
      assert.equal((await send(host, "open_openanswer_window")).ok, true);
    };
    return { ...opened, at, host, phone, send, ask, audio: () => at.sql.prepare("SELECT COUNT(*) AS n FROM audio").get().n, state: () => at.sql.prepare("SELECT COUNT(*) AS n FROM room").get().n };
  };
  return { env, rooms, room, admin, signIn, play, plays: () => env.DB.raw.prepare("SELECT * FROM family_plays ORDER BY id").all() };
}
const rows = (db, text, args) => (/^\s*SELECT/.test(text) ? db.prepare(text).all(...args) : []);
const run = (db, text, args) => (/^\s*SELECT/.test(text) ? {} : (db.prepare(text).run(...args), {}));

const answer = { audioBase64: "UklGRg==", format: "wav" };

test("a lesson is counted from its start to its end, and the next one in the room by itself", async (t) => {
  const { room, play, plays, signIn } = await setup(t);
  const cookie = await signIn();
  const game = await play({ cookie }, { solo: true });
  await game.ask();
  assert.equal((await game.send(game.phone, "submit_openanswer_response", answer)).ok, true);
  assert.ok(heard.includes("transcribe"));
  assert.equal((await room("PUT", { roomId: game.roomId, hostKey: "guess" })).status, 404);
  assert.equal((await room("PUT", { roomId: game.roomId, hostKey: game.hostKey })).status, 200);
  assert.equal((await room("POST", { lessonId: LESSON, roomId: game.roomId, hostKey: game.hostKey }, { cookie })).status, 200);
  const [first, second] = plays();
  assert.deepEqual([first.family_id, first.way, first.signed_in, first.solo, first.players, first.recordings], [FAMILY, "open", 1, 1, 1, 1]);
  assert.ok(first.replies >= 1 && first.finished_at);
  assert.deepEqual([second.finished_at, second.recordings, plays().length], [null, 0, 2]);
});

test("a room that is gone says so, and nothing is counted for it", async (t) => {
  const { room, play, plays } = await setup(t);
  const game = await play();
  assert.equal((await room("DELETE", { roomId: game.roomId, hostKey: game.hostKey })).status, 200);
  const res = await room("POST", { lessonId: LESSON, roomId: game.roomId, hostKey: game.hostKey });
  assert.deepEqual([res.status, res.body.code], [404, "gone"]);
  assert.equal(plays().length, 1);
});

test("recordings go when the room ends, also when the big screen is just switched off", async (t) => {
  const { env, room, play } = await setup(t);
  const recorded = async () => {
    const game = await play();
    await game.ask();
    await game.send(game.phone, "submit_openanswer_response", answer);
    assert.ok(game.audio() > 0);
    return game;
  };
  const ended = await recorded();
  await room("DELETE", { roomId: ended.roomId, hostKey: ended.hostKey });
  assert.deepEqual([ended.audio(), ended.state()], [0, 0]);

  const left = await recorded();
  left.at.sockets.splice(left.at.sockets.indexOf(left.host), 1);
  await left.at.dobj.webSocketClose(left.host);
  assert.ok(left.audio() > 0, "it waits a minute for the screen to come back");
  t.mock.timers.enable({ apis: ["Date"], now: left.at.ctx.alarm + 1 });
  await left.at.dobj.alarm();
  assert.deepEqual([left.audio(), left.state()], [0, 0]);
  assert.ok(left.phone.sent.some((m) => m.event === "session_ended"));
  assert.equal(env.DB.raw.prepare("SELECT COUNT(*) AS n FROM open_rooms").get().n, 0);
  t.mock.timers.reset();

  const forgotten = await recorded();
  await cleanFamilyData(env, Date.now() + PUBLIC_ROOM_LIFETIME_MS - HOUR);
  assert.ok(forgotten.audio() > 0, "a lesson that is still played is left alone");
  await cleanFamilyData(env, Date.now() + PUBLIC_ROOM_LIFETIME_MS + 1);
  assert.deepEqual([forgotten.audio(), forgotten.state()], [0, 0]);
});

test("over the limit the AI stops listening, and the lesson goes on", async (t) => {
  const { env, play, plays } = await setup(t);
  const game = await play({ "cf-connecting-ip": "203.0.113.7" });
  const use = (n) => env.DB.raw.prepare("UPDATE family_plays SET recordings = ?").run(n);
  use(LIMITS.lesson.recordings);
  await game.ask();
  const refused = await game.send(game.phone, "submit_openanswer_response", answer);
  assert.deepEqual([refused.ok, refused.errorCode, heard.includes("transcribe")], [false, "limit", false]);
  assert.equal(plays()[0].recordings, LIMITS.lesson.recordings);
  // What the same address used in other lessons counts for the day.
  use(0);
  env.DB.raw.prepare("INSERT INTO family_plays (family_id, lesson_id, started_at, signed_in, visitor, recordings) VALUES ('', 'x', ?, 0, ?, ?)").run(Date.now() - HOUR, plays()[0].visitor, LIMITS.day.recordings);
  assert.equal(await takeAi(env, plays()[0].id, "recordings"), false);
  assert.equal(await takeAi(env, plays()[0].id, "recordings", Date.now() + 24 * HOUR), true, "it is there again the next day");
  const hits = env.DB.raw.prepare("SELECT kind, n FROM family_limit_hits ORDER BY kind").all().map((row) => ({ ...row }));
  assert.deepEqual(hits, [{ kind: "day_recordings", n: 1 }, { kind: "lesson_recordings", n: 1 }]);
});

test("a teacher's class has no such limits, and a database that is away stops nobody", async () => {
  assert.equal(await takeAi({ DB: memoryD1() }, undefined, "recordings"), true);
  assert.equal(await takeAi({ DB: memoryD1({ migrate: false }) }, 1, "recordings"), true);
});

test("old rows are cleared", async (t) => {
  const { env, play, plays } = await setup(t);
  await play({ "cf-connecting-ip": "203.0.113.7" });
  assert.match(plays()[0].visitor, /^[0-9a-f]{24}$/);
  await cleanFamilyData(env, Date.now() + VISITOR_KEPT_MS + 1);
  assert.equal(plays()[0].visitor, "");
  await cleanFamilyData(env, Date.now() + PLAYS_KEPT_MS + 1);
  assert.equal(plays().length, 0);
});

test("the report adds it up, and a deleted family leaves only numbers", async (t) => {
  const { env, room, admin, signIn, play, plays } = await setup(t);
  const cookie = await signIn();
  const game = await play({ cookie });
  await room("PUT", { roomId: game.roomId, hostKey: game.hostKey });
  await play();
  env.DB.raw.prepare("INSERT INTO family_owned (family_id, lesson_id, source, purchase_id, coins, created_at) VALUES (?, ?, 'coins', 'p1', 50, ?)").run(FAMILY, LESSON, Date.now());
  env.DB.raw.prepare("INSERT INTO family_progress (family_id, lesson_id, updated_at) VALUES (?, ?, 1)").run(FAMILY, LESSON);
  const read = async () => (await admin("GET", "/report?days=7")).body;
  const report = await read();
  assert.deepEqual([report.total.starts, report.total.finished, report.total.signedIn, report.total.families], [2, 1, 1, 1]);
  assert.deepEqual([report.ways, report.families, report.bought], [{ open: 2 }, { added: 1, addedBought: 1, addedPlus: 0 }, { n: 1, coins: 50 }]);
  assert.deepEqual([report.lessons.length, report.lessons[0].bought, report.daily.length, report.daily.at(-1).starts, report.daily.at(-1).families], [1, 1, 7, 2, 1]);

  const url = new URL("https://class.lango.ai/api/family-shelf/report");
  assert.equal((await handleFamilyShelf(new Request(url, { headers: { authorization: "Bearer teacher" } }), env, url)).status, 403);
  assert.equal((await admin("POST", `/families/${FAMILY}/forget`, {})).status, 200);
  for (const { name } of env.DB.raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'family_%'").all()) {
    assert.equal(JSON.stringify(env.DB.raw.prepare(`SELECT * FROM ${name}`).all()).includes(FAMILY), false, name);
  }
  assert.equal(plays()[0].signed_in, 1);
  const after = await read();
  assert.deepEqual([after.total.starts, after.total.signedIn, after.bought.n, after.families.added], [2, 1, 1, 0]);
  const me = new URL("https://class.lango.ai/api/family/me");
  assert.equal((await (await handleFamilyApi(new Request(me, { headers: { cookie } }), env, me)).json()).signedIn, false);
});
