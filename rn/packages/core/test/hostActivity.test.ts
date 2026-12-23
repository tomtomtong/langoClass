import { test } from "node:test";
import assert from "node:assert/strict";
import { autoclassExerciseHref, autoclassLessonOf, courseItemOf, hostBuzzStage, hostModeOf, lecturePageUrl, lectureUrlOf, openRows, openStatusKey, openVerdictKey, slideIsCard, slidesBack, slidesForward, slidesGo, slidesOf, slidesStart, videoUrlOf, type HostBuzzPayload } from "../src/index.ts";

test("the app runs quizzes, Buzz In, Everyone Answers and plain videos", () => {
  assert.equal(hostModeOf({ id: 1, type: "mc_quiz" }), "quiz");
  assert.equal(hostModeOf({ id: 1, type: "buzz_in", items: [{ topic: "Name a fruit" }] }), "buzzin");
  assert.equal(hostModeOf({ id: 1, type: "buzz_in", items: [] }), null);
  assert.equal(hostModeOf({ id: 1, type: "open_answer", items: [{ question: "Hi?" }] }), "openAnswer");
  assert.equal(hostModeOf({ id: 1, type: "video", items: [{ videoUrl: "https://x.test/a.mp4" }] }), "video");
  assert.equal(hostModeOf({ id: 1, type: "video", items: [{ videoUrl: "https://x.test/lecture.json" }] }), "lecture");
  assert.equal(hostModeOf({ id: 1, type: "slides", items: [{ title: "Hi" }] }), "slides");
  assert.equal(hostModeOf({ id: 1, type: "slides", items: [] }), null);
  assert.equal(hostModeOf({ id: 1, type: "autoclass", items: [{ lessonId: "animal-homes" }] }), "autoclass");
  assert.equal(hostModeOf({ id: 1, type: "autoclass", items: [] }), null);
  assert.equal(autoclassLessonOf({ id: 1, type: "autoclass", items: [{ lessonId: " animal-homes " }] }), "animal-homes");
  assert.equal(autoclassLessonOf({ id: 1, type: "video", items: [{ lessonId: "x" }] }), "");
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

test("lectures play in the web page; slides step through bullets, then slides", () => {
  assert.equal(lectureUrlOf({ id: 1, type: "video", items: [{ lectureUrl: "/uploads/lectures/a/lecture.json", videoUrl: "x.mp4" }] }), "/uploads/lectures/a/lecture.json");
  assert.equal(lectureUrlOf({ id: 1, type: "video", items: [{ videoUrl: "x.mp4" }] }), "");
  assert.equal(lecturePageUrl("https://class.lango.ai/", "/uploads/l/lecture.json"), "https://class.lango.ai/lecture.html?src=%2Fuploads%2Fl%2Flecture.json");
  const slides = slidesOf({
    id: 1,
    type: "slides",
    items: [{ title: "Animals" }, { title: "Homes", bullets: ["Nest", " ", "Hive"] }, { title: "Said", bullets: ["A", "B"], audioUrl: "/a.mp3" }, { title: "" }],
  });
  assert.equal(slides.length, 3, "an empty slide is dropped");
  assert.deepEqual(slides[1].bullets, ["Nest", "Hive"]);
  assert.ok(slideIsCard(slides[0]) && !slideIsCard(slides[1]));
  let s = slidesStart(slides, true);
  assert.deepEqual(s, { index: 0, shown: 0, ended: false });
  s = slidesForward(s, slides, true);
  assert.deepEqual(s, { index: 1, shown: 0, ended: false });
  s = slidesForward(s, slides, true);
  assert.equal(s.shown, 1, "Next shows the next bullet");
  assert.deepEqual(slidesBack(s, slides, true), { index: 1, shown: 0, ended: false });
  s = slidesForward(slidesForward(s, slides, true), slides, true);
  assert.deepEqual(s, { index: 2, shown: 2, ended: false }, "a slide with a voice shows all its bullets");
  assert.deepEqual(slidesBack(s, slides, true), { index: 1, shown: 2, ended: false }, "back on a voiced slide goes to the previous slide, complete");
  assert.deepEqual(slidesForward({ index: 1, shown: 2, ended: false }, slides, false), { index: 2, shown: 0, ended: false }, "without narration the bullets come one by one");
  assert.equal(slidesForward(s, slides, true).ended, true, "past the last slide the deck ends");
  assert.deepEqual(slidesGo(slides, 9, true), { index: 2, shown: 2, ended: false });
});

test("a course's autoclass item opens the lesson at once, and the link brings the item back", () => {
  const item = { id: 12, type: "autoclass", items: [{ lessonId: "hanzi-p1-01-ren" }] };
  const href = autoclassExerciseHref(item, 3);
  assert.equal(href, "/autoclass?lesson=hanzi-p1-01-ren&go=1&exercise=12&section=3");
  const params = Object.fromEntries(new URL(href, "https://x.test").searchParams);
  assert.deepEqual(courseItemOf(params), { exerciseId: 12, sectionId: 3 });
  assert.deepEqual(courseItemOf({ exercise: "12" }), { exerciseId: 12, sectionId: null });
  assert.equal(autoclassExerciseHref(item, null), "/autoclass?lesson=hanzi-p1-01-ren&go=1&exercise=12");
  // A lesson opened by itself (the class's course is the lesson) has no item to mark.
  assert.equal(courseItemOf({}), null);
  assert.equal(courseItemOf({ exercise: "" }), null);
  assert.equal(courseItemOf({ exercise: "abc" }), null);
});
