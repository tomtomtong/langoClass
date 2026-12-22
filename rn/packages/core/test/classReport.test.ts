import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_REPORT, hasReport, pronunciationFrom, quizEntriesFromFast, quizEntry, quizTally, sayDetail, sayScore, upsert } from "../src/room/classReport.ts";

test("a quiz result keeps the question, my answer and the right one", () => {
  const entry = quizEntry(2, { questionIndex: 0, text: "谁在叫？", options: ["猫", "狗"] }, 1, { correct: false, answerIndex: 0 });
  assert.deepEqual(entry, { key: "2:0", text: "谁在叫？", options: ["猫", "狗"], correctIndex: 1, answerIndex: 0, correct: false });
  assert.equal(quizEntry(2, null, 1, { correct: true, answerIndex: 1 }), null, "no question, nothing to keep");
});

test("the same question twice is kept once", () => {
  const a = quizEntry(1, { questionIndex: 3, text: "Q", options: [] }, null, { correct: false, answerIndex: null })!;
  const b = { ...a, correctIndex: 2, correct: true };
  assert.deepEqual(upsert(upsert([], a), b), [b]);
});

test("a fast quiz review gives one entry for each question, with nothing answered as blank", () => {
  const review = [
    { questionIndex: 0, text: "A?", options: ["x", "y"], correctIndex: 0 },
    { questionIndex: 1, text: "B?", options: ["x", "y"], correctIndex: 1 },
  ];
  const history = [[{ playerId: "me", answerIndex: 0, correct: true }], [{ playerId: "other", answerIndex: 1, correct: true }]];
  const entries = quizEntriesFromFast(1, review, history, "me");
  assert.deepEqual(entries.map((e) => [e.answerIndex, e.correct]), [[0, true], [null, false]]);
  assert.deepEqual(quizTally({ ...EMPTY_REPORT, quiz: entries }), { right: 1, total: 2 });
});

test("the room's pronunciation summary is read carefully", () => {
  assert.deepEqual(pronunciationFrom({ pronunciation: { goes: 3, level: "great", progress: 91.4, beatPercent: 80 } }), { goes: 3, level: "great", progress: 91.4, beatPercent: 80 });
  assert.equal(pronunciationFrom({ pronunciation: { goes: 3, level: "almost", progress: 60, beatPercent: 30 } })?.beatPercent, undefined, "a comparison under half is never shown");
  assert.equal(pronunciationFrom({ pronunciation: { goes: 0, level: "great" } }), null);
  assert.equal(pronunciationFrom({ pronunciation: { goes: 2, level: "bad" } }), null);
  assert.equal(pronunciationFrom(null), null);
});

test("an empty class has no report", () => {
  assert.equal(hasReport(EMPTY_REPORT), false);
  assert.equal(hasReport({ ...EMPTY_REPORT, say: [{ key: "1", sentence: "你好", verdict: "tried", score: null, detail: null }] }), true);
});

test("a spoken go keeps its score between 0 and 100, or nothing", () => {
  assert.equal(sayScore(86.4), 86);
  assert.equal(sayScore(140), 100);
  assert.equal(sayScore(null), null);
  assert.equal(sayScore("abc"), null);
});

test("a go's dimensions and weak words are read carefully", () => {
  assert.deepEqual(sayDetail({ pronunciation: 85.4, fluency: "70", rhythm: 140, bogus: 5, weak: ["奶", "茶", "冰", "糖"] }), { pronunciation: 85, fluency: 70, rhythm: 100, weak: ["奶", "茶", "冰"] });
  assert.equal(sayDetail(null), null);
  assert.equal(sayDetail({}), null);
  assert.deepEqual(pronunciationFrom({ pronunciation: { goes: 2, level: "great", progress: 80, dimensions: { fluency: 71.2, tone: "x" } } })?.dimensions, { fluency: 71 });
});

import { askEntry, lessonFrom, openEntry, reportOf, spellEntry } from "../src/room/classReport.ts";

test("Ask Tommy keeps the question as heard and Tommy's answer, only once it is answered", () => {
  assert.deepEqual(askEntry({ id: "a1", state: "answering", question: "Why?", answer: "Because." }), { key: "a1", question: "Why?", answer: "Because." });
  assert.equal(askEntry({ id: "a1", state: "queued" }), null);
  assert.equal(askEntry({ id: "a1", state: "answering" }), null, "an older room sends no words");
});

test("a spelling race marks each word spelled or not", () => {
  const words = [{ word: "bird", emoji: "🐦" }, { word: "bee" }];
  assert.deepEqual(spellEntry(words, { id: "r1", solved: [1], points: 150 }), {
    key: "r1",
    words: [{ word: "bird", emoji: "🐦", solved: false }, { word: "bee", solved: true }],
    points: 150,
  });
  assert.equal(spellEntry(undefined, { id: "r1", solved: [] }), null, "the words never came");
});

test("an open answer keeps the student's own words, but not a repeat-after-me go", () => {
  assert.deepEqual(openEntry("1:2", "What do you like?", { text: "I like tea", answerVerdict: "correct", analysis: "Nice." }), {
    key: "1:2", question: "What do you like?", text: "I like tea", verdict: "correct", feedback: "Nice.",
  });
  assert.equal(openEntry("1:2", "Say it", { text: "hello", practiceVerdict: "great" }), null);
  assert.equal(openEntry("1:2", "Q", { text: "" }), null);
});

test("the lesson summary and an older saved report both read safely", () => {
  const lesson = lessonFrom({ title: "Animal homes", summary: [{ emoji: "🐦", label: "Bird", text: "nest" }, {}], students: 5, minutes: 30, endedAt: 9 });
  assert.deepEqual(lesson, { title: "Animal homes", language: "", summary: [{ emoji: "🐦", label: "Bird", text: "nest" }], students: 5, minutes: 30, endedAt: 9 });
  const old = reportOf({ quiz: [], say: [], pronunciation: null });
  assert.deepEqual(old, EMPTY_REPORT);
  assert.equal(hasReport({ ...EMPTY_REPORT, asks: [{ key: "a", question: "q", answer: "a" }] }), true);
});

import { cornEntry, cornKind, machineEntry, pollEntry, roleplayEntry } from "../src/room/classReport.ts";

test("round two: a vote, a role-play turn, a machine and corn each read safely", () => {
  assert.deepEqual(pollEntry({ id: "p1", question: "Best?", options: ["a", "b"], index: 1, counts: [3, 2] }), { key: "p1", question: "Best?", options: ["a", "b"], index: 1, counts: [3, 2] });
  assert.equal(pollEntry({ id: "p1", question: "Best?", options: ["a"], index: 4 }), null);
  assert.deepEqual(roleplayEntry({ cue: "嚟啦", said: "幾錢？", reply: "廿蚊" }), { key: "嚟啦|幾錢？", cue: "嚟啦", said: "幾錢？", reply: "廿蚊" });
  assert.equal(roleplayEntry({ said: "x" }), null);
  assert.deepEqual(machineEntry({ id: "w1", figure: "write", title: "", steps: ["人", "口"], done: 9 }), { key: "w1", title: "", write: true, steps: ["人", "口"], done: 2 });
  assert.deepEqual(cornEntry({ exerciseId: "e1", exerciseType: "spellrace", corn: 30 }), { key: "e1", type: "spellrace", corn: 30 });
  assert.equal(cornEntry({ exerciseId: "e1", corn: 0 }), null);
  assert.equal(cornKind("buzzin"), "buzz");
  assert.equal(cornKind("weird"), "other");
});

import { appTipKey } from "../src/room/classReport.ts";

test("the last tip offers the Cantonese app lessons only for a Cantonese lesson, or one that did not say", () => {
  const lesson = (language: string) => ({ ...EMPTY_REPORT, lesson: lessonFrom({ title: "x", language, summary: [], students: 1 }) });
  assert.equal(appTipKey(lesson("yue")), "report.nextApp");
  assert.equal(appTipKey(lesson("")), "report.nextApp");
  assert.equal(appTipKey(EMPTY_REPORT), "report.nextApp");
  assert.equal(appTipKey(lesson("en")), "report.nextAppOther");
  assert.equal(lessonFrom({ language: "English!!" })?.language, "", "only a language code is kept");
});

test("a go's weak sounds come through, at most three, and junk is dropped", () => {
  const d = sayDetail({ sounds: [{ word: "一", sound: "yi1", score: 30, tone: true }, { word: "", sound: "x", score: 1 }, { word: "coffee", sound: "ɑ", score: 42.4 }] });
  assert.deepEqual(d?.sounds, [{ word: "一", sound: "yi1", score: 30, tone: true }, { word: "coffee", sound: "ɑ", score: 42 }]);
});
