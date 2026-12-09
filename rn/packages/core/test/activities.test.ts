import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applySpellState,
  buzzView,
  initialSpellState,
  openAnswerResult,
  openAnswerStatusKey,
  openAnswerTurn,
  parseOpenAnswerScores,
  skipWord,
  spellAnswered,
  spellWord,
  tapSlot,
  tapTile,
} from "../src/index.ts";

const me = "web_a";
const meBuzz = { playerId: me, displayName: "陳太" };
const other = { playerId: "web_b", displayName: "李生" };

test("buzz: join phase, buzz, too late, nobody", () => {
  assert.deepEqual(buzzView({ phase: "join", joinEndsAt: 9 }, me), { kind: "canBuzz", joinEndsAt: 9 });
  assert.deepEqual(buzzView({ phase: "typing", buzzes: [other] }, me), { kind: "tooLate", name: "李生" });
  assert.deepEqual(buzzView({ phase: "typing", buzzes: [other], answerAnnouncement: { playerId: "web_b" } }, me), { kind: "watching", name: "李生" });
  assert.deepEqual(buzzView({ phase: "done", buzzes: [] }, me), { kind: "noOne" });
  assert.deepEqual(buzzView({ phase: "ready" }, me), { kind: "wait" });
});

test("buzz: my turn waits for Tommy, then records; then analysing and submitted", () => {
  const turn = { phase: "typing" as const, buzzes: [meBuzz], currentTurn: meBuzz, announcementPending: true, answerAnnouncement: { playerId: me } };
  assert.deepEqual(buzzView(turn, me), { kind: "myTurn", waitingForTommy: true, retry: false, announced: true });
  assert.deepEqual(buzzView(turn, me, { announceWaitOver: true }), { kind: "myTurn", waitingForTommy: false, retry: false, announced: true });
  const answered = { ...turn, announcementPending: false, responses: [{ playerId: me, analysisStatus: "pending" as const }] };
  assert.deepEqual(buzzView(answered, me), { kind: "analyzing" });
  assert.deepEqual(buzzView({ ...answered, responses: [{ playerId: me, analysisStatus: "done" as const }], typingComplete: true, phase: "done" }, me), { kind: "submitted" });
});

test("buzz: the teacher decides a retry, then the student records again", () => {
  const base = { phase: "typing" as const, buzzes: [meBuzz], currentTurn: meBuzz, responses: [{ playerId: me, analysisStatus: "done" as const, answerVerdict: "partial" as const }] };
  assert.deepEqual(buzzView({ ...base, pendingRetryPlayerId: me }, me), { kind: "retryWait", partial: true });
  assert.equal(buzzView({ ...base, retryActivePlayerId: me }, me).kind, "myTurn");
});

test("open answer: status lines and results", () => {
  assert.equal(openAnswerStatusKey({ phase: "ready" }, null).key, "openAnswer.waitTeacher");
  assert.equal(openAnswerStatusKey({ phase: "answering" }, null).key, "openAnswer.answerNow");
  // A role-play turn: the picked student is told, everyone else listens and never sees a record button's prompt.
  const turn = { phase: "answering" as const, target: { playerId: "ada", displayName: "Ada" } };
  assert.equal(openAnswerStatusKey(turn, null, "ada").key, "openAnswer.yourTurnNow");
  assert.deepEqual(openAnswerStatusKey(turn, null, "bo"), { key: "openAnswer.listenTo", vars: { name: "Ada" } });
  assert.equal(openAnswerStatusKey({ ...turn, phase: "ready" }, null, "ada").key, "openAnswer.yourTurnReady");
  assert.equal(openAnswerTurn(turn, "bo"), "other");
  assert.equal(openAnswerTurn({ phase: "ready" }, "bo"), "all");
  assert.deepEqual(openAnswerStatusKey({ phase: "answering", submittedCount: 3, totalStudents: 9 }, { text: "hi" }), {
    key: "openAnswer.waitingOthers",
    vars: { n: 3, total: 9 },
  });
  assert.equal(openAnswerStatusKey({ phase: "closed" }, null).key, "openAnswer.noAnswer");

  assert.equal(openAnswerResult({ analysisStatus: "pending", text: "hi" }).verdictKey, "openAnswer.checking");
  assert.deepEqual(openAnswerResult({ warmup: true }).verdictKey, "openAnswer.warmupThanks");
  const practice = openAnswerResult({ practiceVerdict: "almost", text: "heard wrong" });
  assert.equal(practice.verdictKey, "openAnswer.practiceAlmost");
  assert.equal(practice.said, "", "practice never shows what was heard");
  const marked = openAnswerResult({
    analysisStatus: "done",
    answerVerdict: "correct",
    points: 80,
    text: "an apple",
    analysis: "✅ Correctness (90): Right\n📋 Completeness (70): Mostly\n🗣 Fluency (0): Not assessed",
  });
  assert.equal(marked.verdictKey, "openAnswer.verdictCorrect");
  assert.deepEqual(marked.scores.map((row) => [row.metric, row.score]), [["correctness", 90], ["completeness", 70], ["fluency", null]]);
  assert.equal(marked.analysis, "");
  assert.deepEqual(parseOpenAnswerScores("free text"), []);
});

test("spell: fill, take back, send, skip, answers", () => {
  const data = { open: true, id: "r1", seconds: 60, msLeft: 60000, puzzles: [{ letters: ["T", "A", "C"] }, { letters: ["O", "D", "G"] }] };
  let state = applySpellState(initialSpellState(), data, 0);
  state = tapTile(tapTile(state, 2), 1);
  state = tapSlot(state, 0);
  assert.deepEqual(state.filled, [1]);
  state = tapTile(tapTile(state, 2), 0);
  assert.equal(spellWord(state), "ACT");
  state = spellAnswered(state, 0, false);
  assert.deepEqual(state.filled, [], "a wrong word empties the boxes");
  state = spellAnswered(state, 0, true, 10);
  assert.deepEqual([state.solved, state.current, state.points], [[0], 1, 10]);
  assert.equal(skipWord(state).current, 1, "skip stays when it is the only word left");
  state = applySpellState(state, { open: false, id: "r1", words: [{ word: "CAT" }, { word: "DOG" }] }, 1);
  assert.deepEqual(state.answers?.map((w) => w.word), ["CAT", "DOG"]);
  assert.equal(applySpellState(state, { open: false, id: "other" }, 2).race, null);
});
