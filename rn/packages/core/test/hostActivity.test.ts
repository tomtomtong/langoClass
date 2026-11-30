import { test } from "node:test";
import assert from "node:assert/strict";
import { hostBuzzStage, hostModeOf, openRows, openStatusKey, openVerdictKey, videoUrlOf, type HostBuzzPayload } from "../src/index.ts";

test("the app runs quizzes, Buzz In, Everyone Answers and plain videos", () => {
  assert.equal(hostModeOf({ id: 1, type: "mc_quiz" }), "quiz");
  assert.equal(hostModeOf({ id: 1, type: "buzz_in", items: [{ topic: "Name a fruit" }] }), "buzzin");
  assert.equal(hostModeOf({ id: 1, type: "buzz_in", items: [] }), null);
  assert.equal(hostModeOf({ id: 1, type: "open_answer", items: [{ question: "Hi?" }] }), "openAnswer");
  assert.equal(hostModeOf({ id: 1, type: "video", items: [{ videoUrl: "https://x.test/a.mp4" }] }), "video");
  assert.equal(hostModeOf({ id: 1, type: "video", items: [{ videoUrl: "https://x.test/lecture.json" }] }), null);
  assert.equal(hostModeOf({ id: 1, type: "slides", items: [] }), null);
  assert.equal(videoUrlOf({ id: 1, type: "video", items: [{ video_url: " https://x.test/b.mp4 " }] }), "https://x.test/b.mp4");
});

test("the Buzz In screen follows the round", () => {
  const seen = new Set<string>();
  const stage = (p: HostBuzzPayload | null, speaking = false) => hostBuzzStage(p, { speaking, reviewed: (k) => seen.has(k) }).kind;
  const may = { playerId: "p1", displayName: "May" };
  assert.equal(stage(null), "reading");
  assert.equal(stage({ phase: "ready" }, true), "reading");
  assert.equal(stage({ phase: "ready" }), "ready");
  assert.equal(stage({ phase: "join", buzzes: [] }), "join");
  assert.equal(stage({ phase: "done", buzzes: [] }), "empty");
  assert.equal(stage({ phase: "typing", buzzes: [may], currentTurn: may, announcementPending: true }), "calling");
  assert.equal(stage({ phase: "typing", buzzes: [may], currentTurn: may }), "recording");
  const answered = { playerId: "p1", displayName: "May", at: 5, text: "apple", analysisStatus: "done" as const, answerVerdict: "partial" as const };
  const retry: HostBuzzPayload = { phase: "typing", buzzes: [may], currentTurn: may, responses: [answered], pendingRetryPlayerId: "p1" };
  assert.equal(stage(retry), "checking");
  seen.add("p1:5");
  assert.deepEqual(hostBuzzStage(retry, { speaking: false, reviewed: (k) => seen.has(k) }), { kind: "retryChoice", name: "May" });
  assert.equal(stage({ ...retry, pendingRetryPlayerId: null, phase: "done", currentTurn: null }), "answered");
});

test("Everyone Answers lists answers in the order they came", () => {
  const rows = openRows({ responses: [{ playerId: "b", at: 9 }, { playerId: "a", at: 3 }] });
  assert.deepEqual(rows.map((r) => r.playerId), ["a", "b"]);
  assert.equal(openVerdictKey({ playerId: "a", analysisStatus: "pending" }), "openAnswer.checking");
  assert.equal(openVerdictKey({ playerId: "a", analysisStatus: "done", answerVerdict: "correct" }), "openAnswer.verdictCorrect");
  assert.equal(openVerdictKey({ playerId: "a", analysisStatus: "done" }), "openAnswer.submitted");
  assert.equal(openStatusKey({ phase: "done", closeReason: "all" }, false), "openAnswer.everyoneAnswered");
  assert.equal(openStatusKey({ phase: "ready" }, true), "buzzin.uncleReading");
});
