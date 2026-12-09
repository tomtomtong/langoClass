// "Say it with me" practice on the autoclass page: Everyone Answers with exercise.practice.
import assert from "node:assert/strict";
import test from "node:test";
import { createRoomState } from "./room-state.js";
import { applyRoomEvent, applyRoomTimer, openAnswerSubmitCheck } from "./room-events.js";
import { practiceVerdict } from "./room-open-answer.js";

const SPEECH = { speech: true, text: true };
const SENTENCE = "A bird lives in a nest.";

function room() {
  const state = createRoomState({ roomId: "123456", teacherId: 835, classItem: { id: 62, name: "5A" }, now: 1000 });
  state.sockets = { "host-1": { role: "host", playerId: null } };
  state.session.exercise = {
    id: "autoclass-animal-homes-say1",
    type: "openanswer",
    practice: true,
    items: [{ topic: SENTENCE, correctAnswer: SENTENCE, sttLanguage: "en", timeLimit: 15 }],
  };
  state.session.participants = [
    { userId: "ada", displayName: "Ada", online: true, joinedAt: 1 },
    { userId: "bo", displayName: "Bo", online: true, joinedAt: 2 },
    { userId: "cy", displayName: "Cy", online: true, joinedAt: 3 },
  ];
  return state;
}

const host = (state, event, data, now) => applyRoomEvent(state, { event, data }, { socketId: "host-1", role: "host", now, pick: () => 0, caps: SPEECH });
const student = (state, playerId, data, now) =>
  applyRoomEvent(state, { event: "submit_openanswer_response", data }, { socketId: `${playerId}-s`, role: "session_player", playerId, now, pick: () => 0, caps: SPEECH });

function opened() {
  const started = host(room(), "start_openanswer_round", {}, 2000);
  return host(started.state, "open_openanswer_window", {}, 3000).state;
}

test("the sentence is not read aloud by the room: the video already said it", () => {
  const started = host(room(), "start_openanswer_round", {}, 2000);
  assert.equal(started.jobs.length, 0);
  assert.notEqual(started.deferAck, true);
  assert.equal(started.ack.ok, true);
  assert.equal(started.ack.practice, true);
  assert.equal(started.state.open.answerSeconds, 15);
});

test("the recording check tells the room not to keep the recording", () => {
  const check = openAnswerSubmitCheck(opened(), { role: "session_player", playerId: "ada", now: 4000 });
  assert.deepEqual(check, { ok: true, sttLanguage: "en", practice: true, warmup: false, sentence: SENTENCE });
});

test("an answer is marked at once, with no model call and no points", () => {
  const sent = student(opened(), "ada", { hadAudio: true, score: 92 }, 4000);
  assert.equal(sent.ack.ok, true);
  assert.equal(sent.jobs.length, 0, "no marking model");
  assert.equal(sent.ack.mine.practiceVerdict, "great");
  assert.equal(sent.ack.mine.points, 0);
  assert.equal(sent.ack.mine.analysisStatus, "done");
  assert.equal(sent.ack.mine.hasResponseAudio, false);
  const update = sent.broadcasts.find((frame) => frame.event === "openanswer_update");
  assert.equal(update.hostData.responses[0].practiceVerdict, "great");
  assert.equal(update.hostData.responses[0].responseAudio, null);
  assert.equal(update.data.responses, undefined, "the other phones see counts only");
  assert.deepEqual(sent.state.session.openAnswerPoints, {});
});

test("a missing score (marking failed or not covered) still counts as a go", () => {
  const sent = student(opened(), "bo", { hadAudio: true }, 4000);
  assert.equal(sent.ack.ok, true);
  assert.equal(sent.ack.mine.practiceVerdict, "tried");
  const empty = student(opened(), "bo", {}, 4000);
  assert.equal(empty.ack.ok, false, "but something must have been recorded");
});

test("the window closes as soon as everyone has had a go", () => {
  let state = opened();
  state = student(state, "ada", { hadAudio: true, score: 95 }, 4000).state;
  state = student(state, "bo", { hadAudio: true, score: 40 }, 4100).state;
  const last = student(state, "cy", { hadAudio: true }, 4200);
  assert.equal(last.state.open.phase, "done");
  assert.equal(last.state.open.closeReason, "all");
  assert.ok(last.broadcasts.some((frame) => frame.event === "openanswer_closed"));
});

test("practice never saves scores, not even zeros", () => {
  let state = student(opened(), "ada", { hadAudio: true, score: 90 }, 4000).state;
  assert.equal(state.session.openAnswerExerciseId, null);
  const next = host(state, "start_next_exercise", { exercise: { id: "watch", type: "video", items: [] } }, 5000);
  assert.deepEqual(next.state.pendingScores || [], []);

  state = student(opened(), "ada", { hadAudio: true, score: 90 }, 4000).state;
  const ended = host(state, "end_room_exercise", { exerciseId: "autoclass-animal-homes-say1", exerciseType: "openanswer" }, 9000);
  assert.equal(ended.ack.ok, true);
  assert.deepEqual(ended.state.pendingScores || [], []);

  state = student(opened(), "ada", { hadAudio: true, score: 90 }, 4000).state;
  const away = applyRoomTimer({ ...state, sockets: {}, timer: { kind: "host-grace", at: 1 } }, 10, SPEECH);
  assert.deepEqual(away.state.pendingScores || [], []);
});

test("a normal Everyone Answers round is unchanged: the topic is read and answers are marked", () => {
  const state = room();
  delete state.session.exercise.practice;
  const started = host(state, "start_openanswer_round", {}, 2000);
  assert.deepEqual(started.jobs.map((job) => job.kind), ["open-topic"]);
  const open = host(started.state, "open_openanswer_window", {}, 3000).state;
  assert.equal(openAnswerSubmitCheck(open, { role: "session_player", playerId: "ada", now: 4000 }).practice, false);
  const sent = student(open, "ada", { text: SENTENCE }, 4000);
  assert.deepEqual(sent.jobs.map((job) => job.kind), ["open-analyze"]);
  assert.equal(sent.ack.mine.practiceVerdict, null);
  assert.equal(open.session.openAnswerExerciseId, "autoclass-animal-homes-say1");
});

test("the verdict is kind: it comes from the pronunciation score, and a missing score is a go", () => {
  assert.equal(practiceVerdict(100), "great");
  assert.equal(practiceVerdict(80), "great");
  assert.equal(practiceVerdict(79), "almost");
  assert.equal(practiceVerdict(50), "almost");
  assert.equal(practiceVerdict(49), "tried");
  assert.equal(practiceVerdict(0), "tried");
  assert.equal(practiceVerdict(undefined), "tried");
  assert.equal(practiceVerdict(null), "tried");
  assert.equal(practiceVerdict("n/a"), "tried");
});

// A role-play turn: exercise.pickOne picks one online student by lot and only they may answer.
function pickedRoom(exclude = [], pick = () => 1) {
  const state = room();
  state.session.exercise = { ...state.session.exercise, pickOne: true, pickExclude: exclude };
  const started = applyRoomEvent(state, { event: "start_openanswer_round", data: {} }, { socketId: "host-1", role: "host", now: 2000, pick, caps: SPEECH });
  return started;
}

test("a picked turn names one student, and the host and phones are told who", () => {
  const started = pickedRoom();
  assert.deepEqual(started.ack.target, { playerId: "bo", displayName: "Bo" });
  assert.equal(started.ack.totalStudents, 1);
  const frame = started.broadcasts.find((item) => item.event === "openanswer_round_started");
  assert.equal(frame.data.target.playerId, "bo", "the phones see whose turn it is");
});

test("a picked turn skips students who already had one, until all have", () => {
  assert.equal(pickedRoom(["ada"], () => 0).ack.target.playerId, "bo");
  assert.equal(pickedRoom(["ada", "bo", "cy"], () => 2).ack.target.playerId, "cy", "everyone had a turn: the pool starts again");
});

test("only the picked student may answer, and the round closes after their go", () => {
  let state = host(pickedRoom().state, "open_openanswer_window", {}, 3000).state;
  const other = student(state, "ada", { hadAudio: true, score: 90 }, 4000);
  assert.equal(other.ack.ok, false);
  assert.equal(openAnswerSubmitCheck(state, { role: "session_player", playerId: "ada", now: 4000 }).ok, false);
  assert.equal(openAnswerSubmitCheck(state, { role: "session_player", playerId: "bo", now: 4000 }).ok, true);
  const mine = student(state, "bo", { hadAudio: true, score: 90 }, 4000);
  assert.equal(mine.ack.ok, true);
  assert.equal(mine.state.open.phase, "done");
  assert.equal(mine.state.open.closeReason, "all");
});

test("a round with nobody online is open to all, as any round is", () => {
  const state = room();
  state.session.participants.forEach((item) => (item.online = false));
  state.session.exercise = { ...state.session.exercise, pickOne: true };
  const started = applyRoomEvent(state, { event: "start_openanswer_round", data: {} }, { socketId: "host-1", role: "host", now: 2000, pick: () => 0, caps: SPEECH });
  assert.equal(started.ack.target, null);
});
