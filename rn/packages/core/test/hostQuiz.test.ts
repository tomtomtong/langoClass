import { test } from "node:test";
import assert from "node:assert/strict";
import { answerSpread, hostQuizReducer, initialHostQuizState, quizFromExercise, type HostQuizState } from "../src/index.ts";

const run = (events: [string, any?][], start: HostQuizState = initialHostQuizState()) =>
  events.reduce((state, [event, data]) => hostQuizReducer(state, { type: "event", event, data }), start);

test("CMS exercise to quiz: one right answer, empty options and short questions dropped", () => {
  const quiz = quizFromExercise({
    id: 1,
    type: "fast_mc_quiz",
    title: "Fruit",
    speakLangCode: "zh-HK",
    items: [
      { title: "Fruit?", options: [{ text: "Apple", isCorrect: true }, { text: " " }, { text: "Chair", isCorrect: true }], timeLimit: 10 },
      { title: "Only one", options: [{ text: "A", isCorrect: true }] },
      { question: "No right one", options: [{ text: "A" }, { text: "B" }], image: "x.png" },
    ],
  } as any)!;
  assert.equal(quiz.fastMode, true);
  assert.equal(quiz.speakLangCode, "zh");
  assert.deepEqual(quiz.questions, [
    { text: "Fruit?", options: ["Apple", "Chair"], correctIndex: 0, timeLimit: 10, image: null },
    { text: "No right one", options: ["A", "B"], correctIndex: 0, timeLimit: 15, image: "x.png" },
  ]);
  assert.equal(quizFromExercise({ id: 2, type: "buzz_in" } as any), null);
});

test("MC: Tommy reads, answers open, answers come in, results in two steps, finished", () => {
  let s = hostQuizReducer(initialHostQuizState(), { type: "started", fastMode: false, total: 2 });
  s = run(
    [
      ["game_starting", { fastMode: false, totalQuestions: 2 }],
      ["question_speaking", { questionIndex: 0, totalQuestions: 2, text: "1+1?", options: ["1", "2"], points: 300 }],
    ],
    s
  );
  assert.equal(s.phase, "speaking");
  assert.deepEqual(s.question?.options, ["1", "2"]);
  s = run([["question_start", { questionIndex: 0, totalQuestions: 2, text: "1+1?", options: ["1", "2"], timeLimit: 20, endsAt: 5000 }]], s);
  assert.equal(s.phase, "question");
  assert.equal(s.question?.endsAt, 5000);
  s = run([["answer_count", { questionIndex: 0, answered: 1, total: 3 }], ["answer_count", { questionIndex: 9, answered: 3, total: 3 }]], s);
  assert.deepEqual([s.answered, s.players], [1, 3]);
  s = run([["question_results", { correctIndex: 1, answerCounts: [1, 2], results: [{ playerId: "a", name: "A", correct: true, points: 300, answerIndex: 1 }], leaderboard: [{ id: "a", name: "A", score: 300 }] }]], s);
  assert.equal(s.phase, "results");
  assert.equal(s.resultsStep, 1);
  s = hostQuizReducer(s, { type: "revealBoard" });
  assert.equal(s.resultsStep, 2);
  s = run([["question_preview", { questionIndex: 1, totalQuestions: 2, text: "Sky?", previewSeconds: 5, previewEndsAt: 9000 }]], s);
  assert.deepEqual([s.phase, s.question?.text, s.answered, s.results], ["preview", "Sky?", 0, null]);
  s = run([["game_finished", { exerciseLeaderboard: [{ id: "a", name: "A", score: 600 }], answerReview: [{}, {}] }]], s);
  assert.equal(s.phase, "finished");
  assert.equal(s.finished?.totalQuestions, 2);
  // Clearing the room after the end keeps the final boards on screen.
  assert.equal(run([["room_quiz_cleared"]], s).phase, "finished");
});

test("Fast MC skips the results between questions", () => {
  let s = hostQuizReducer(initialHostQuizState(), { type: "started", fastMode: true, total: 2 });
  s = run([["question_start", { questionIndex: 0, totalQuestions: 2, text: "Q", options: ["a", "b"], fastMode: true }], ["question_between", { isLast: false }]], s);
  assert.equal(s.phase, "between");
  s = run([["question_results", { correctIndex: 0 }]], s);
  assert.equal(s.phase, "between");
  assert.equal(s.question?.points, 500);
});

test("answer spread shares and the right option", () => {
  assert.deepEqual(answerSpread(["a", "b", "c"], [1, 3], 1), [
    { index: 0, text: "a", count: 1, share: 0.25, correct: false },
    { index: 1, text: "b", count: 3, share: 0.75, correct: true },
    { index: 2, text: "c", count: 0, share: 0, correct: false },
  ]);
  assert.equal(answerSpread(["a"], [], 0)[0].share, 0);
});
