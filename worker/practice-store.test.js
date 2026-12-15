import assert from "node:assert/strict";
import test from "node:test";
import { savePractice } from "./practice-store.js";
import { queuePracticeRecord } from "./room-practice.js";
import { applyRoomEvent } from "./room-events.js";
import { createRoomState } from "./room-state.js";
import { memoryD1 } from "./test-env.js";

const CAPS = { speech: false, text: false };

function practiceRoom(item = { topic: "早晨！食咗飯未呀？", correctAnswer: "早晨！食咗飯未呀？", timeLimit: 20 }, exercise = {}) {
  let state = createRoomState({ roomId: "941337", teacherId: 835, classItem: { id: 62, name: "2A" }, now: 1000 });
  state.sockets = { "host-1": { role: "host", playerId: null } };
  state.session.exercise = { id: "autoclass-trial-lobby", type: "openanswer", autoclass: true, practice: true, title: "生活廣東話 · 一小時體驗課 · 大廈大堂", items: [item], ...exercise };
  state.session.participants = [
    { userId: "ada", displayName: "Ada", online: true, joinedAt: 1 },
    { userId: "bo", displayName: "Bo", online: true, joinedAt: 2 },
  ];
  const host = (event, now) => applyRoomEvent(state, { event, data: {} }, { socketId: "host-1", role: "host", now, pick: () => 0, caps: CAPS }).state;
  state = host("start_openanswer_round", 2000);
  return host("open_openanswer_window", 3000);
}

function say(state, playerId, data, now = 4000) {
  return applyRoomEvent(state, { event: "submit_openanswer_response", data }, { socketId: `${playerId}-s`, role: "session_player", playerId, now, pick: () => 0, caps: CAPS }).state;
}

test("a say-it-with-me go is queued with the sentence, what was heard and the pronunciation score", () => {
  let state = practiceRoom();
  state = say(state, "ada", { text: "早晨食咗飯未", score: 86.4, detail: { pronunciation: 90, fluency: 80, tone: 70, words: [{ word: "食咗", overall: 40 }] } });
  state = say(state, "bo", { text: "", hadAudio: true });
  assert.equal(state.pendingPractice.length, 2);
  const ada = state.pendingPractice[0];
  assert.equal(ada.teacherId, 835);
  assert.equal(ada.lessonTitle, "生活廣東話");
  assert.equal(ada.sentence, "早晨！食咗飯未呀？");
  assert.equal(ada.heard, "早晨食咗飯未");
  assert.equal(ada.score, 86);
  assert.deepEqual(ada.detail, { pronunciation: 90, fluency: 80, tone: 70, weak: ["食咗"] });
  // no score came back for bo: still a go
  assert.equal(state.pendingPractice[1].score, null);
});

test("only autoclass rooms with a teacher queue practice goes", () => {
  const plain = say(practiceRoom(undefined, { autoclass: false }), "ada", { text: "hi", score: 70 });
  assert.equal(plain.pendingPractice, undefined);
  const state = practiceRoom();
  state.session.teacherId = null;
  assert.equal(queuePracticeRecord(state, state.open, { playerId: "ada", text: "hi", at: 1 }), false);
});

test("saved goes keep the score and detail, and a retry adds nothing", async () => {
  const db = memoryD1();
  const state = say(practiceRoom(), "ada", { text: "早晨", score: 55, detail: { rhythm: 60 } });
  assert.equal((await savePractice(db, state.pendingPractice)).saved, 1);
  assert.equal((await savePractice(db, state.pendingPractice)).saved, 0);
  const [row] = db.raw.prepare("SELECT * FROM autoclass_practice").all();
  assert.equal(row.score, 55);
  assert.equal(row.heard, "早晨");
  assert.equal(row.room_id, "941337");
  assert.equal(JSON.parse(row.detail).rhythm, 60);
  assert.equal((await savePractice(db, [{ key: "x", teacherId: "", roomId: "1" }])).saved, 0);
});
