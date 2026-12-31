import assert from "node:assert/strict";
import test from "node:test";
import { writeLesson } from "./autoclass-lessons.js";
import { LIMITS, PUBLIC_ROOM_LIFETIME_MS } from "./family-usage.js";
import { handlePublicRoom, publicRoomLocale, publicRoomRefusal } from "./public-autoclass-room.js";
import { applyRoomEvent } from "./room-events.js";
import { createRoomState } from "./room-state.js";
import { memoryD1 } from "./test-env.js";

const LESSON = "christmas-japanese-english";

function memoryRooms() {
  const rooms = new Map();
  return {
    rooms,
    getByName(roomId) {
      return {
        async openPublic(input) {
          rooms.set(roomId, { ...input, open: true });
          return { roomId };
        },
        async closePublic(hostKey) {
          const room = rooms.get(roomId);
          if (!room || room.hostKey !== hostKey) return { ok: false };
          room.open = false;
          return { ok: true };
        },
      };
    },
  };
}

async function setup() {
  const env = { DB: memoryD1(), ROOM: memoryRooms() };
  await writeLesson(env, { id: LESSON, script: { id: LESSON, title: "クリスマス英語", voice: { language: "ja-JP" }, scenes: [] } });
  await writeLesson(env, { id: "christmas-english", script: { id: "christmas-english", title: "Christmas", scenes: [] } });
  const call = (method, body, headers = {}) => {
    const url = new URL("https://class.lango.ai/api/autoclass/public-room");
    const request = new Request(url, { method, headers: { "content-type": "application/json", origin: url.origin, ...headers }, body: JSON.stringify(body) });
    return handlePublicRoom(request, env, url);
  };
  return { env, call };
}

test("the Christmas Japanese + English lesson opens a room with no login, in Japanese", async () => {
  const { env, call } = await setup();
  const res = await call("POST", { lessonId: LESSON });
  assert.equal(res.status, 201);
  const { roomId, hostKey } = await res.json();
  assert.match(roomId, /^\d{6}$/);
  assert.ok(hostKey.length > 20);
  const room = env.ROOM.rooms.get(roomId);
  assert.equal(room.uiLocale, "ja");
  assert.equal(room.lessonId, LESSON);
  const row = await env.DB.prepare("SELECT teacher_id FROM open_rooms WHERE room_id = ?").bind(roomId).first();
  assert.equal(row.teacher_id, "public");
});

test("other lessons still need a teacher login", async () => {
  const { call } = await setup();
  assert.equal((await call("POST", { lessonId: "christmas-english" })).status, 403);
  assert.equal((await call("POST", {})).status, 403);
});

test("a page on another site cannot open a room", async () => {
  const { call } = await setup();
  assert.equal((await call("POST", { lessonId: LESSON }, { origin: "https://evil.example" })).status, 403);
});

test("only the host key ends the room", async () => {
  const { env, call } = await setup();
  const { roomId, hostKey } = await (await call("POST", { lessonId: LESSON })).json();
  assert.equal((await call("DELETE", { roomId, hostKey: "guess" })).status, 404);
  assert.equal(env.ROOM.rooms.get(roomId).open, true);
  assert.equal((await call("DELETE", { roomId, hostKey })).status, 200);
  assert.equal(env.ROOM.rooms.get(roomId).open, false);
});

test("lessons with no sign-in are capped for one address, and across the site", async () => {
  const { env, call } = await setup();
  const from = (address) => call("POST", { lessonId: LESSON }, { "cf-connecting-ip": address });
  for (let i = 0; i < LIMITS.visitorPlaysPerHour; i += 1) assert.equal((await from("203.0.113.7")).status, 201);
  assert.equal((await from("203.0.113.7")).status, 429);
  assert.equal((await from("203.0.113.8")).status, 201, "somebody else still plays");
  const kept = JSON.stringify(env.DB.raw.prepare("SELECT * FROM family_plays").all());
  assert.equal(kept.includes("203.0.113"), false, "no address is kept");
  const add = env.DB.raw.prepare("INSERT INTO family_plays (family_id, lesson_id, started_at, signed_in) VALUES ('', 'x', ?, 0)");
  for (let i = 0; i < LIMITS.openPlaysPerHour; i += 1) add.run(Date.now());
  assert.equal((await from("203.0.113.9")).status, 429);
});

test("a public room takes the big screen only with its host key, and is never linked", () => {
  const now = 1_000_000;
  const state = { publicRoom: { hostKey: "k", lessonId: LESSON }, session: { createdAt: now, participants: [] } };
  assert.equal(publicRoomRefusal(state, { event: "host_session", data: { hostKey: "k" } }, now), null);
  assert.equal(publicRoomRefusal(state, { event: "host_session", data: {} }, now).ok, false);
  assert.equal(publicRoomRefusal(state, { event: "join_group", data: {} }, now).ok, false);
  assert.equal(publicRoomRefusal(state, { event: "submit_answer", data: {} }, now), null);
  assert.equal(publicRoomRefusal(state, { event: "start_next_exercise", data: {} }, now + PUBLIC_ROOM_LIFETIME_MS + 1).errorCode, "session_ended");
  // A teacher's room is not touched.
  assert.equal(publicRoomRefusal({ session: {} }, { event: "join_group", data: {} }, now), null);
});

test("a full public room refuses new phones but lets one back in", () => {
  const participants = Array.from({ length: 40 }, (_, i) => ({ userId: `p${i}` }));
  const state = { publicRoom: { hostKey: "k" }, session: { createdAt: 0, participants } };
  assert.equal(publicRoomRefusal(state, { event: "join_session", data: { userId: "new" } }, 1).ok, false);
  assert.equal(publicRoomRefusal(state, { event: "join_session", data: { userId: "p3" } }, 1), null);
});

test("the phones' language follows the lesson's voice", () => {
  assert.equal(publicRoomLocale({ voice: { language: "ja-JP" } }), "ja");
  assert.equal(publicRoomLocale({ voice: { language: "yue-HK" } }), "yue");
  assert.equal(publicRoomLocale({}), "en");
});

test("phones hear that a public room has no teacher, and only then", () => {
  const join = (publicRoom) => {
    const state = createRoomState({ roomId: "123456", teacherId: "", classItem: { name: "x" }, now: 1000 });
    if (publicRoom) state.publicRoom = publicRoom;
    const res = applyRoomEvent(state, { event: "join_session", data: { roomId: "123456", displayName: "Mia" } }, { socketId: "s-1", now: 3000, pick: () => 0 });
    const lobby = res.broadcasts.find((b) => b.event === "session_lobby_update").data;
    assert.doesNotMatch(JSON.stringify([res.ack, lobby]), /secret/, "the host key never leaves the room");
    return [res.ack.family, lobby.family];
  };
  assert.deepEqual(join({ hostKey: "secret", lessonId: LESSON }), [true, true]);
  assert.deepEqual(join(null), [false, false]);
});
