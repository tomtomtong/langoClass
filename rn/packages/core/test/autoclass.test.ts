import { test } from "node:test";
import assert from "node:assert/strict";
import { Autoclass } from "../src/index.ts";

const { summarize, plan, makePicker, classStep, cueKind, resultSounds } = Autoclass;

test("results are summed up from the answers, silence is not a wrong answer", () => {
  const s = summarize([{ answerIndex: 1 }, { answerIndex: 1 }, { answerIndex: 0 }, { answerIndex: null }], 4, 1);
  assert.deepEqual([s.total, s.answered, s.right, s.silent, s.wrongTop, s.situation], [4, 3, 2, 1, 0, "mixed"]);
  assert.equal(summarize([], 4, 0).situation, "noAnswers");
  assert.equal(summarize([{ answerIndex: 2 }], 4, 2).situation, "singleRight");
  assert.equal(summarize([{ answerIndex: 2 }, { answerIndex: 2 }, { answerIndex: 2 }, { answerIndex: 2 }], 3, 2).situation, "allRight");
});

test("Tommy leads in, says how it went, then one more thing at most", () => {
  const banks = { leadIn: [{ text: "Let's see" }], mixed: [{ text: "Half and half" }], someSilent: [{ text: "Take your time" }] };
  const wrong = { 0: [{ text: "Not the octopus" }] };
  const s = summarize([{ answerIndex: 0 }, { answerIndex: 0 }, { answerIndex: 1 }, { answerIndex: 1 }], 4, 1);
  assert.deepEqual(plan(s, banks, wrong, makePicker(), { questionKey: "q1" }).lines.map((l) => l.kind), ["leadIn", "mixed", "wrong"]);
  const silent = summarize([{ answerIndex: 1 }, { answerIndex: null }, { answerIndex: null }], 4, 1);
  assert.deepEqual(plan(silent, { ...banks, singleRight: [{ text: "One!" }] }).lines.map((l) => l.text), ["Let's see", "One!", "Take your time"]);
  const picker = makePicker(() => 0.5);
  const bank = [{ text: "a" }, { text: "b" }, { text: "c" }];
  const seen = [picker.next("k", bank), picker.next("k", bank), picker.next("k", bank)].map((l) => l!.text).sort();
  assert.deepEqual(seen, ["a", "b", "c"]);
});

test("the class clock previews, pauses on a question and shows the results when due", () => {
  const mc = { at: 118, previewAt: 107, result: { at: 126 }, exercise: { id: 1, type: "mcquiz" } };
  const base = { playing: true, busy: false, previewing: false, resultAt: null, cue: mc };
  assert.equal(cueKind(mc), "mc");
  assert.equal(cueKind({ at: 3, poll: {} }), "poll");
  assert.equal(classStep({ ...base, time: 100 }).kind, "none");
  assert.equal(classStep({ ...base, time: 108 }).kind, "preview");
  assert.equal(classStep({ ...base, time: 108, previewing: true }).kind, "none");
  assert.equal(classStep({ ...base, time: 118.05 }).kind, "pause");
  assert.equal(classStep({ ...base, time: 118.05, busy: true }).kind, "none");
  assert.equal(classStep({ ...base, time: 126.1, resultAt: 126, cue: undefined }).kind, "result");
  assert.equal(classStep({ ...base, time: 140, resultAt: 126, cue: undefined }).kind, "dropResult");
  assert.equal(resultSounds("allRight").length, 2);
  assert.equal(resultSounds("noneRight").length, 0);
});
