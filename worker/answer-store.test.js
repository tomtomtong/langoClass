import assert from "node:assert/strict";
import test from "node:test";
import { readAnswers, saveAnswers } from "./answer-store.js";
import { handleAutoclassApi } from "./autoclass-api.js";
import { queueAnswerRecord } from "./room-answers.js";
import { applyRoomEvent } from "./room-events.js";
import { createRoomState } from "./room-state.js";
import { developerToken, memoryD1 } from "./test-env.js";
import { handleStoreApi } from "./d1-api.js";

const CAPS = { speech: false, text: false };

function autoclassRoom(item = { topic: "How was the class?", timeLimit: 30 }, exercise = {}) {
  let state = createRoomState({ roomId: "654321", teacherId: 835, classItem: { id: 62, name: "5A" }, now: 1000 });
  state.sockets = { "host-1": { role: "host", playerId: null } };
  state.session.exercise = { id: "autoclass-trial-q20", type: "openanswer", autoclass: true, title: "Trial class · How was the class?", items: [item], ...exercise };
  state.session.participants = [
    { userId: "ada", displayName: "Ada", online: true, joinedAt: 1 },
    { userId: "bo", displayName: "Bo", online: true, joinedAt: 2 },
  ];
  const host = (event, now) => applyRoomEvent(state, { event, data: {} }, { socketId: "host-1", role: "host", now, pick: () => 0, caps: CAPS }).state;
  state = host("start_openanswer_round", 2000);
  return host("open_openanswer_window", 3000);
}

function answer(state, playerId, text, now = 4000) {
  return applyRoomEvent(state, { event: "submit_openanswer_response", data: { text } }, { socketId: `${playerId}-s`, role: "session_player", playerId, now, pick: () => 0, caps: CAPS }).state;
}

test("an autoclass open question's answers are queued for D1 with the lesson, question and student", () => {
  let state = autoclassRoom();
  state = answer(state, "ada", "Too fast for me, but fun!");
  state = answer(state, "bo", "I want to learn more words.");
  assert.equal(state.pendingAnswers.length, 2);
  const first = state.pendingAnswers[0];
  assert.equal(first.teacherId, 835);
  assert.equal(first.lessonTitle, "Trial class");
  assert.equal(first.question, "How was the class?");
  assert.equal(first.exerciseId, "autoclass-trial-q20");
  assert.equal(first.displayName, "Ada");
  assert.equal(first.text, "Too fast for me, but fun!");
  assert.notEqual(first.key, state.pendingAnswers[1].key);
});

test("marked questions, warm-ups, practice and other rooms queue nothing", () => {
  const marked = answer(autoclassRoom({ topic: "Name a fruit", correctAnswer: "apple", timeLimit: 20 }), "ada", "apple");
  assert.equal(marked.pendingAnswers, undefined);
  const plain = answer(autoclassRoom(undefined, { autoclass: false }), "ada", "hello");
  assert.equal(plain.pendingAnswers, undefined);
  const warm = answer(autoclassRoom({ topic: "Say your name", timeLimit: 15 }, { warmup: true }), "ada", "I am Ada");
  assert.equal(warm.pendingAnswers, undefined);
  const practice = answer(autoclassRoom({ topic: "Say: hello", timeLimit: 15 }, { practice: true }), "ada", "hello");
  assert.equal(practice.pendingAnswers, undefined);
  // no teacher on the room: nobody could read it
  const state = autoclassRoom();
  state.session.teacherId = null;
  assert.equal(queueAnswerRecord(state, state.open, { playerId: "ada", displayName: "Ada", text: "hi", at: 1 }), false);
});

test("a free-flow role-play turn queues what the picked student said, with the character's line as the question", () => {
  const state = autoclassRoom({ topic: "老闆：想買啲咩呀？", timeLimit: 20 }, { pickOne: true });
  assert.equal(state.open.target.playerId, "ada");
  const bo = answer(state, "bo", "我想買蘋果");
  assert.equal(bo.pendingAnswers, undefined); // not bo's turn
  const done = answer(state, "ada", "老闆，蘋果幾錢呀？");
  assert.equal(done.pendingAnswers.length, 1);
  assert.equal(done.pendingAnswers[0].question, "角色扮演 · 老闆：想買啲咩呀？");
  assert.equal(done.pendingAnswers[0].displayName, "Ada");
  assert.equal(done.pendingAnswers[0].text, "老闆，蘋果幾錢呀？");
});

test("saved answers read back newest first for the teacher who owns the room, and a retry adds nothing", async () => {
  const db = memoryD1();
  let state = autoclassRoom();
  state = answer(state, "ada", "First thought", 4000);
  state = answer(state, "bo", "Second thought", 5000);
  assert.equal((await saveAnswers(db, state.pendingAnswers)).saved, 2);
  assert.equal((await saveAnswers(db, state.pendingAnswers)).saved, 0);
  const mine = await readAnswers(db, 835);
  assert.deepEqual(mine.map((a) => a.text), ["Second thought", "First thought"]);
  assert.equal(mine[0].name, "Bo");
  assert.equal((await readAnswers(db, 999)).length, 0);
  assert.equal((await readAnswers(db, 835, { exerciseId: "nope" })).length, 0);
  assert.equal((await readAnswers(db, 835, { exerciseId: "autoclass-trial-q20" })).length, 2);
});

test("GET /api/autoclass/answers needs a teacher and returns only that teacher's answers", async () => {
  const env = { DB: memoryD1(), CMS_API_BASE: "https://cms.test", AUTOCLASS: "1" };
  const token = await developerToken(handleStoreApi, env);
  let state = answer(autoclassRoom(), "ada", "Loved it");
  await saveAnswers(env.DB, state.pendingAnswers);
  await saveAnswers(env.DB, [{ ...state.pendingAnswers[0], key: "other", teacherId: 111, text: "someone else's" }]);
  const get = async (path, auth = true) => {
    const url = new URL(path, "https://class.lango.ai");
    const res = await handleAutoclassApi(new Request(url, { headers: auth ? { authorization: `Bearer ${token}` } : {} }), env, url);
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  assert.equal((await get("/api/autoclass/answers", false)).status, 401);
  const ok = await get("/api/autoclass/answers");
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.body.answers.map((a) => a.text), ["Loved it"]);
});
