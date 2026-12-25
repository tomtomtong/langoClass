import assert from "node:assert/strict";
import test from "node:test";
import { createRoomState } from "./room-state.js";
import { applyRoomEvent, applyRoomTimer } from "./room-events.js";
import { awardOpenAnswer, queueOpenAnswerScores, queueOpenScores } from "./room-scores.js";

const QUIZ = {
  title: "Demo",
  questions: [
    { text: "2+2", options: ["3", "4"], correctIndex: 1, timeLimit: 15 },
    { text: "3+3", options: ["6", "7"], correctIndex: 0, timeLimit: 15 },
  ],
};

function room(exercise = { id: 11, type: "mcquiz", title: "Sums" }) {
  const state = createRoomState({
    roomId: "123456",
    teacherId: 835,
    classItem: { id: 62, name: "5A" },
    course: { id: 7, name: "Maths" },
    exercise,
    now: 1000,
  });
  state.session.participants = [
    { userId: "ada", displayName: "Ada", online: true, joinedAt: 1 },
    { userId: "bo", displayName: "Bo", online: true, joinedAt: 2 },
  ];
  return state;
}

const host = (now) => ({ socketId: "host-1", role: "host", now, pick: () => 0 });
const player = (id, now) => ({ socketId: `s-${id}`, role: "player", playerId: id, now, pick: () => 0 });

function send(state, event, data, ctx) {
  return applyRoomEvent(state, { event, data }, ctx).state;
}

// Starts the quiz and lets Ada answer the first question correctly; Bo never answers.
function quizAfterOneQuestion() {
  let state = room();
  state = send(state, "create_room_game", { quiz: QUIZ }, host(2000));
  state = send(state, "join_room_game", { userId: "ada" }, player("ada", 2100));
  state = send(state, "start_room_game", {}, host(3000));
  state = applyRoomTimer(state, state.timer.at).state;
  state = send(state, "submit_answer", { answerIndex: 1 }, player("ada", 9000));
  state = applyRoomTimer(state, state.timer.at).state;
  return state;
}

test("a finished quiz queues its scores once", () => {
  let state = quizAfterOneQuestion();
  state = send(state, "next_question", {}, host(30000));
  state = applyRoomTimer(state, state.timer.at).state;
  state = applyRoomTimer(state, state.timer.at).state;
  state = send(state, "next_question", {}, host(60000));
  assert.equal(state.game.status, "finished");
  assert.equal(state.pendingScores.length, 1);

  const [batch] = state.pendingScores;
  assert.equal(batch.teacherId, 835);
  assert.equal(batch.classId, 62);
  assert.equal(batch.courseId, 7);
  assert.equal(batch.exerciseId, 11);
  assert.equal(batch.exerciseType, "mcquiz");
  assert.equal(batch.roomId, "123456");
  assert.deepEqual(batch.scores, [{ studentUserId: "ada", displayName: "Ada", score: 300, result: { correct: 1 } }]);

  state = send(state, "end_room_exercise", { exerciseId: 11, exerciseType: "mcquiz" }, host(61000));
  assert.equal(state.pendingScores.length, 1);
  assert.equal(state.game, null);
});

test("ending a quiz early queues the points earned so far", () => {
  let state = quizAfterOneQuestion();
  const ended = applyRoomEvent(state, { event: "end_room_exercise", data: { exerciseId: 11 } }, host(31000));
  state = ended.state;
  assert.equal(ended.ack.ok, true);
  assert.equal(state.game, null);
  assert.equal(state.pendingScores.length, 1);
  assert.deepEqual(state.pendingScores[0].scores, [{ studentUserId: "ada", displayName: "Ada", score: 300, result: { correct: 1 } }]);
});

test("ending a video gives every student in the room 200 points", () => {
  let state = room({ id: 12, type: "video", title: "Clip" });
  state = send(state, "end_room_exercise", { exerciseId: 12, exerciseType: "video" }, host(5000));
  assert.equal(state.pendingScores.length, 1);
  assert.equal(state.pendingScores[0].exerciseType, "video");
  assert.deepEqual(
    state.pendingScores[0].scores.map((entry) => [entry.studentUserId, entry.score]),
    [["ada", 200], ["bo", 200]]
  );
});

test("a buzz-in winner gets 300 points and the rest get 0", () => {
  let state = room({ id: 13, type: "buzzin", items: [{ topic: "Say hello" }] });
  state = send(state, "start_buzzin_round", {}, host(5000));
  state = send(state, "open_buzzin_join", {}, host(6000));
  state = send(state, "buzz_in", {}, { ...player("bo", 6500), role: "session_player" });
  const ended = applyRoomEvent(state, { event: "end_room_exercise", data: { exerciseId: 13, exerciseType: "buzzin" } }, host(9000));
  state = ended.state;
  // The wrap-up screen the students see lists this exercise's points.
  assert.deepEqual(ended.ack.exerciseLeaderboard, [
    { id: "bo", name: "Bo", score: 300 },
    { id: "ada", name: "Ada", score: 0 },
  ]);
  assert.deepEqual(
    ended.broadcasts.find((frame) => frame.event === "room_exercise_wrap_up").data.exerciseLeaderboard.map((e) => e.id),
    ["bo", "ada"]
  );
  assert.equal(state.pendingScores.length, 1);
  assert.deepEqual(
    state.pendingScores[0].scores.map((entry) => [entry.studentUserId, entry.score]),
    [["ada", 0], ["bo", 300]]
  );
  assert.deepEqual(state.session.buzzinAwardedPlayers, []);
});

test("a host who does not return still has the quiz scores saved", () => {
  let state = quizAfterOneQuestion();
  state.sockets = {};
  state.timer = { kind: "host-grace", at: 90000 };
  state = applyRoomTimer(state, 90000).state;
  assert.equal(state.session.status, "ended");
  assert.equal(state.pendingScores.length, 1);
  assert.equal(state.pendingScores[0].scores[0].score, 300);
});

test("starting the next exercise queues the unfinished quiz", () => {
  let state = quizAfterOneQuestion();
  state = send(state, "start_next_exercise", { exercise: { id: 14, type: "video" } }, host(40000));
  assert.equal(state.pendingScores.length, 1);
  assert.equal(state.pendingScores[0].exerciseId, 11);
});

test("closing a session queues open scores but not an unconfirmed video", () => {
  const quiz = quizAfterOneQuestion();
  assert.equal(queueOpenScores(quiz, 50000), true);
  assert.equal(queueOpenScores(quiz, 50001), false);
  assert.equal(quiz.pendingScores.length, 1);

  const video = room({ id: 12, type: "video" });
  assert.equal(queueOpenScores(video, 50000), false);
  assert.equal(video.pendingScores, undefined);
});

// Wallet rewards (worker/reward-grants.js) need each student's result, the run and the class list.
test("a quiz batch carries what the wallet reward needs", () => {
  let state = quizAfterOneQuestion();
  state.session.studentList = [{ id: "ada", fullName: "Ada" }, { id: "5001", studentCode: "S-BO", fullName: "Bo" }];
  state = send(state, "end_room_exercise", { exerciseId: 11 }, host(31000));
  const [batch] = state.pendingScores;
  assert.equal(batch.rewardType, "mcquiz");
  assert.equal(batch.rewardRoomId, `123456-${(1000).toString(36)}`);
  assert.equal(batch.run, 1);
  assert.deepEqual(batch.rewardIds, { ada: "ada" });
  assert.deepEqual(batch.scores[0].result, { correct: 1 });
});

test("an exercise ended twice is one run; picking it again is the next run", () => {
  let state = room({ id: 12, type: "video", title: "Clip" });
  state = send(state, "end_room_exercise", { exerciseId: 12, exerciseType: "video" }, host(5000));
  state = send(state, "end_room_exercise", { exerciseId: 12, exerciseType: "video" }, host(6000));
  assert.deepEqual(state.pendingScores.map((batch) => batch.run), [1, 1]);
  assert.deepEqual(state.pendingScores[0].scores[0].result, { finished: true });
  state = send(state, "select_session_exercise", { exercise: { id: 12, type: "video", title: "Clip" } }, host(7000));
  state = send(state, "end_room_exercise", { exerciseId: 12, exerciseType: "video" }, host(8000));
  assert.equal(state.pendingScores[2].run, 2);
});

test("a buzz-in batch marks who won", () => {
  let state = room({ id: 13, type: "buzzin", items: [{ topic: "Say hello" }] });
  state = send(state, "start_buzzin_round", {}, host(5000));
  state = send(state, "open_buzzin_join", {}, host(6000));
  state = send(state, "buzz_in", {}, { ...player("bo", 6500), role: "session_player" });
  state = send(state, "end_room_exercise", { exerciseId: 13, exerciseType: "buzzin" }, host(9000));
  const results = Object.fromEntries(state.pendingScores[0].scores.map((entry) => [entry.studentUserId, entry.result]));
  assert.deepEqual(results, { ada: { won: false }, bo: { won: true } });
  assert.equal(state.pendingScores[0].rewardType, "buzzin");
});

test("an open answer batch counts right and partly right answers", () => {
  const exercise = { id: 14, type: "openanswer", title: "Talk" };
  const state = room(exercise);
  state.session.openAnswerExerciseId = 14;
  awardOpenAnswer(state, "ada", "Ada", 300);
  awardOpenAnswer(state, "ada", "Ada", 150);
  awardOpenAnswer(state, "cy", "Cy", 150);
  queueOpenAnswerScores(state, exercise, 9000);
  const results = Object.fromEntries(state.pendingScores[0].scores.map((entry) => [entry.studentUserId, entry.result]));
  assert.deepEqual(results, { ada: { correct: 1, partial: 1 }, bo: { correct: 0, partial: 0 }, cy: { correct: 0, partial: 1 } });
});

test("ending Everyone Answers lists the round's points for the wrap-up screens", () => {
  const state = room({ id: 14, type: "openanswer", title: "Talk" });
  state.session.openAnswerExerciseId = 14;
  awardOpenAnswer(state, "bo", "Bo", 300);
  awardOpenAnswer(state, "bo", "Bo", 150);
  // Cy answered, then left the room.
  awardOpenAnswer(state, "cy", "Cy", 150);
  const ended = applyRoomEvent(state, { event: "end_room_exercise", data: { exerciseId: 14, exerciseType: "openanswer" } }, host(9000));
  const board = [
    { id: "bo", name: "Bo", score: 450 },
    { id: "cy", name: "Cy", score: 150 },
    { id: "ada", name: "Ada", score: 0 },
  ];
  assert.deepEqual(ended.ack.exerciseLeaderboard, board);
  assert.deepEqual(ended.broadcasts.find((frame) => frame.event === "room_exercise_wrap_up").data.exerciseLeaderboard, board);
  // The same points are saved, once.
  assert.deepEqual(ended.state.pendingScores.map((batch) => batch.scores.map((entry) => [entry.studentUserId, entry.score])), [[["ada", 0], ["bo", 450], ["cy", 150]]]);
});

test("practice and autoclass questions show no round points", () => {
  for (const flag of ["practice", "autoclass"]) {
    const state = room({ id: 14, type: "openanswer", title: "Talk", [flag]: true });
    state.session.openAnswerExerciseId = 14;
    awardOpenAnswer(state, "ada", "Ada", 300);
    const ended = applyRoomEvent(state, { event: "end_room_exercise", data: { exerciseId: 14, exerciseType: "openanswer" } }, host(9000));
    assert.deepEqual(ended.ack.exerciseLeaderboard, [], flag);
    assert.equal(ended.state.pendingScores, undefined, flag);
  }
});

test("a student who joined with their school code (the Lango 3.0 app) is rewarded under their CMS user id", () => {
  let state = room({ id: 12, type: "video", title: "Clip" });
  state.session.studentList = [
    { id: "5001", studentCode: "S2024-07", username: "bo.chan", fullName: "Bo" },
    { id: "5002", studentCode: null, fullName: "Cy" },
  ];
  state.session.participants = [
    { userId: "s2024-07", displayName: "Bo", online: true, joinedAt: 1 },
    { userId: "5002", displayName: "Cy", online: true, joinedAt: 2 },
    { userId: "web_1_ab", displayName: "Guest", online: true, joinedAt: 3 },
  ];
  state = send(state, "end_room_exercise", { exerciseId: 12, exerciseType: "video" }, host(5000));
  assert.deepEqual(state.pendingScores[0].rewardIds, { "s2024-07": "5001", "5002": "5002" });
});
