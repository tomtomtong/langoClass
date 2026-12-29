import { test } from "node:test";
import assert from "node:assert/strict";
import { initialPlayerState, lookLocale, playerReducer, type PlayerAction, type PlayerState } from "../src/index.ts";

const run = (actions: PlayerAction[], from: PlayerState = initialPlayerState()) => actions.reduce(playerReducer, from);
const ev = (event: string, data?: unknown): PlayerAction => ({ type: "event", event, data });
const joined: PlayerAction = { type: "joined", ack: { ok: true, roomId: "123456", userId: "web_a", displayName: "陳太", sessionStatus: "lobby", theme: "elderly", uiLocale: "en" } };
const mcExercise = { exercise: { id: 1, type: "mc_quiz", title: "Quiz", items: [] } };
const question = { questionIndex: 0, totalQuestions: 2, text: "1+1?", options: ["1", "2", "3"], timeLimit: 15, endsAt: 20000, serverNow: 5000 };

test("joining seats the student in the waiting room with the room's look", () => {
  const state = run([{ type: "joining" }, joined]);
  assert.deepEqual(state.screen, { name: "waiting", statusKey: "join.inClassWaiting" });
  assert.equal(state.seat?.userId, "web_a");
  assert.equal(lookLocale(state.look), "yue", "elderly rooms default to Cantonese");
});

test("tutor updates override the join snapshot in delivery order and reset on leave", () => {
  const vivana = { enabled: true, presenter: "vivana" };
  const state = run([joined, ev("tutor_state", vivana)]);
  assert.deepEqual(state.tutor, vivana);
  assert.deepEqual(run([ev("tutor_state", { enabled: true })], state).tutor, { enabled: true });
  assert.equal(run([{ type: "leave" }], state).tutor, null);
});

test("a closed room goes to the ended screen; other failures back to the form", () => {
  assert.deepEqual(run([{ type: "joinFailed", ack: { ok: false, errorCode: "session_ended" } }]).screen, { name: "ended", statusKey: "join.endedStatus" });
  assert.deepEqual(run([{ type: "joinFailed", ack: { ok: false, error: "Room not found." } }]).screen, { name: "ended", statusKey: "join.roomGone" });
});

test("a guest can correct the code or nickname without losing the other field", () => {
  const draft = { pin: "123456", name: "陳太" };
  const attempt = run([{ type: "joining", draft }]);
  for (const ack of [{ ok: false, error: "Room not found." }, { ok: false, errorCode: "room_not_found" }]) {
    assert.deepEqual(run([{ type: "joinFailed", ack }], attempt).screen, { name: "join", draft, errorKey: "join.checkRoom" });
  }
  const taken = { ok: false, error: "Name already taken in this class." };
  assert.deepEqual(run([{ type: "joinFailed", ack: taken }], attempt).screen, { name: "join", draft, errorKey: "join.nameInUse" });
  assert.deepEqual(run([{ type: "joinFailed", ack: { ok: false, errorCode: "session_ended" } }], attempt).screen, { name: "ended", statusKey: "join.endedStatus" });
  assert.deepEqual(run([joined, { type: "leave" }], attempt).screen, { name: "join" });
});

test("an MC quiz: get ready, quiz seat, read, answer, results, finished", () => {
  let state = run([joined, ev("session_started", mcExercise)]);
  assert.equal(state.quizWanted, true);
  assert.deepEqual(state.screen, { name: "waiting", statusKey: "status.getReady" });
  state = run([{ type: "quizJoined", playerId: "web_a" }], state);
  assert.deepEqual(state.screen, { name: "waiting", statusKey: "status.waitNextQ" });

  state = run([ev("question_speaking", { ...question, endsAt: undefined })], state);
  assert.equal(state.screen.name === "question" && state.screen.phase, "speaking");
  state = run([{ type: "answer", index: 1 }], state);
  assert.equal(state.screen.name === "question" && state.screen.answerIndex, null, "options are view-only while Tommy reads");

  state = run([ev("question_start", question), { type: "answer", index: 1 }, { type: "answer", index: 2 }, ev("answer_received")], state);
  assert.equal(state.screen.name, "question");
  if (state.screen.name === "question") {
    assert.equal(state.screen.answerIndex, 1, "the first tap counts");
    assert.equal(state.screen.feedbackKey, "mcq.waitingOthers");
  }

  state = run(
    [ev("question_results", { questionIndex: 0, correctIndex: 1, results: [{ playerId: "web_a", name: "陳太", correct: true, points: 1000, answerIndex: 1 }], leaderboard: [{ id: "web_a", name: "陳太", score: 1000 }] })],
    state
  );
  assert.equal(state.screen.name, "results");
  if (state.screen.name === "results") {
    assert.deepEqual(state.screen.mine, { correct: true, points: 1000, answerIndex: 1 });
    assert.equal(state.screen.question?.text, "1+1?");
  }

  state = run([ev("game_finished", { leaderboard: [{ id: "web_a", name: "陳太", score: 1000 }], answerReview: [{}, {}], semesterLeaderboard: [] })], state);
  assert.equal(state.screen.name, "finished");
  if (state.screen.name === "finished") assert.equal(state.screen.totalQuestions, 2);
  assert.equal(state.quizWanted, false);
});

const autoQuestion = ev("session_started", { exercise: { id: "autoclass-cafe-q12", type: "mcquiz", title: "Café · Q12", items: [{}] } });
const autoWatch = ev("session_started", { exercise: { id: "autoclass-watch-cafe", type: "video", title: "Café", items: [] } });
const autoResult = (answerIndex: number | null) => ev("question_results", {
  ...question, totalQuestions: 1, correctIndex: 1,
  results: [{ playerId: "web_a", answerIndex, correct: answerIndex === 1 }],
});

test("AutoClass goes straight to watch on each frame and keeps the answer for the report", () => {
  for (const index of [1, 0, null]) {
    let state = run([joined, autoWatch, autoQuestion, ev("question_start", question)]);
    const epoch = state.exerciseEpoch;
    if (index !== null) state = run([{ type: "answer", index }, ev("answer_received")], state);
    else {
      state = run([{ type: "timeUp" }], state);
      assert.equal(state.screen.name, "watch");
    }
    for (const action of [autoResult(index), ev("game_finished"), ev("room_quiz_cleared"), autoWatch]) {
      state = run([action], state);
      assert.deepEqual(state.screen, { name: "watch", title: "Café" });
      assert.equal(state.quizWanted, false);
      assert.deepEqual(state.autoClassAnswer, {
        key: `${epoch}:0`, text: question.text, options: question.options, answerIndex: index, correctIndex: 1, correct: index === 1,
      });
    }
    const normal = run([ev("session_started", mcExercise), autoResult(index)], state);
    assert.equal(normal.screen.name, "results");
    assert.equal(run([ev("game_finished")], normal).screen.name, "finished");
  }
});

test("late AutoClass quiz frames cannot replace the next scene or change the report key", () => {
  const start = run([joined, autoQuestion, ev("question_start", question)]);
  const next = run([autoWatch, ev("openanswer_round_started", { topic: "Next" })], start);
  const late = run([autoResult(0), ev("game_finished"), ev("room_quiz_cleared")], next);
  assert.deepEqual(late.screen, next.screen);
  assert.equal(late.autoClassAnswer?.key, `${start.exerciseEpoch}:0`);
  assert.equal(late.autoClassAnswer?.answerIndex, 0);
  assert.equal(run([ev("game_finished")], start).screen.name, "watch");
  assert.equal(run([ev("room_quiz_cleared")], start).screen.name, "watch");
});

test("time's up shows a result before the server's, then the server's replaces it", () => {
  let state = run([joined, ev("session_started", mcExercise), { type: "quizJoined", playerId: "web_a" }, ev("question_start", question), { type: "timeUp" }]);
  assert.equal(state.screen.name, "results");
  if (state.screen.name === "results") assert.equal(state.screen.correctIndex, null);
  state = run([ev("question_results", { questionIndex: 0, correctIndex: 1, results: [], leaderboard: [] })], state);
  if (state.screen.name === "results") assert.equal(state.screen.correctIndex, 1);
});

test("a phone that reloads on the results still gets the question and the right answer", () => {
  const state = run([joined, ev("session_started", mcExercise), ev("question_results", { questionIndex: 1, totalQuestions: 2, text: "2+2?", options: ["3", "4"], correctIndex: 1, results: [], leaderboard: [] })]);
  assert.equal(state.screen.name, "results");
  if (state.screen.name === "results") {
    assert.equal(state.screen.question?.text, "2+2?");
    assert.deepEqual(state.screen.question?.options, ["3", "4"]);
  }
});

test("a fast quiz keeps going between questions and ends on its own results", () => {
  const fast = { exercise: { id: 2, type: "fast_mc_quiz", items: [] } };
  let state = run([joined, ev("session_started", fast), ev("game_starting", { fastMode: true }), ev("question_start", { ...question, fastMode: true }), { type: "answer", index: 0 }, ev("answer_received")]);
  if (state.screen.name === "question") assert.equal(state.screen.feedbackKey, "fast.answerSaved");
  state = run([ev("question_between", { isLast: true }), { type: "timeUp" }], state);
  assert.equal(state.screen.name, "question", "no time's-up card in fast mode");
  assert.equal(state.screen.name === "question" && state.screen.closed, true, "the timer stops between questions");
  state = run([ev("question_results", { correctIndex: 0, results: [], leaderboard: [] })], state);
  assert.equal(state.screen.name, "question", "fast mode ignores per-question results");
  state = run([ev("game_finished", { leaderboard: [], answerReview: [], answerHistory: [] })], state);
  assert.equal(state.screen.name, "fastResults");
  state = run([ev("room_exercise_wrap_up", { exerciseLeaderboard: [{ id: "web_a", name: "陳太", score: 5 }] })], state);
  assert.equal(state.screen.name, "fastResults", "stays on its results when the teacher wraps up");
});

test("wrap-up with scores shows the leaderboard, without scores the waiting room", () => {
  const seated = run([joined, ev("session_started", { exercise: { type: "video", title: "Song", items: [] } })]);
  assert.deepEqual(seated.screen, { name: "watch", title: "Song" });
  assert.deepEqual(run([ev("room_exercise_wrap_up", {})], seated).screen, { name: "waiting", statusKey: "join.inClassWaiting" });
  assert.equal(run([ev("room_exercise_wrap_up", { exerciseLeaderboard: [{ id: "x", name: "x", score: 1 }] })], seated).screen.name, "finished");
});

test("events before joining are ignored; ending a class always shows ended", () => {
  assert.equal(run([ev("session_started", mcExercise)]).screen.name, "join");
  assert.deepEqual(run([joined, ev("session_ended")]).screen, { name: "ended", statusKey: "join.endedStatus" });
});

test("a reconnect re-join leaves a student on the question they were on", () => {
  let state = run([joined, ev("session_started", mcExercise), { type: "quizJoined", playerId: "web_a" }, ev("question_start", question)]);
  state = run([joined], state);
  assert.equal(state.screen.name, "question");
});

test("the quiz being cleared mid-question goes back to get ready", () => {
  const state = run([joined, ev("session_started", mcExercise), ev("question_start", question), ev("room_quiz_cleared")]);
  assert.deepEqual(state.screen, { name: "waiting", statusKey: "status.getReady" });
});

test("a Buzz In or open answer round opens its screen with the topic", () => {
  let state = playerReducer(initialPlayerState(), { type: "joined", ack: { ok: true, roomId: "123456", userId: "u1", displayName: "May", poll: { open: true } } as any });
  assert.equal((state.joinAck as any).poll.open, true);
  state = playerReducer(state, { type: "event", event: "buzzin_round_started", data: { topic: "What colour is the sky?" } });
  assert.deepEqual(state.screen, { name: "activity", kind: "buzzin", title: "What colour is the sky?" });
  state = playerReducer(state, { type: "event", event: "openanswer_round_started", data: { topic: "Say hello" } });
  assert.deepEqual(state.screen, { name: "activity", kind: "openAnswer", title: "Say hello" });
});

test("the lesson's practice reaches the phone, and another exercise puts it away until the class ends", () => {
  const practice = { url: "https://app.lango.ai/", title: "Lesson 1", note: "", open: true };
  let state = run([joined, ev("session_lobby_update", { practice })]);
  assert.deepEqual(state.look.practice, practice);
  state = run([ev("session_lobby_update", { theme: "workplace" })], state);
  assert.equal(state.look.practice?.open, true, "an update that says nothing keeps it");
  state = run([ev("session_started", mcExercise)], state);
  assert.equal(state.look.practice?.open, false);
  assert.equal(run([ev("session_ended")], state).look.practice?.title, "Lesson 1");
  assert.equal(run([ev("session_lobby_update", { practice: null })], state).look.practice, null);
});
