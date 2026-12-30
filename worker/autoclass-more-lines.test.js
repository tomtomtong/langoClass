// The shared extra lines for the results pages (lib/autoclass-more-lines.mjs).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { moreResultLineTexts, moreResultLines, withMoreResultLines } from "../lib/autoclass-more-lines.mjs";
import { ANALYSIS_BANKS, validateLessonScript } from "../lib/autoclass-script.mjs";

const lesson = (id) => validateLessonScript(JSON.parse(readFileSync(new URL(`../autoclass-video/lessons/${id}.json`, import.meta.url), "utf8"))).script;

test("a Cantonese class has enough lines for all its questions, in every situation", () => {
  const script = lesson("kids-trivia-1-animals");
  const played = withMoreResultLines(script, () => true);
  for (const group of ["analysis", "speakAnalysis"]) {
    for (const bank of ANALYSIS_BANKS) {
      const lines = played[group][bank];
      assert.ok(lines.length >= 5, `${group}.${bank}`);
      assert.equal(new Set(lines).size, lines.length, `${group}.${bank} has no line twice`);
      assert.deepEqual(lines.slice(0, script[group][bank].length), script[group][bank], "the lesson's own lines stay");
    }
  }
  assert.equal(script.speakAnalysis.allRight.length, 1, "the lesson itself is not changed");
});

test("the lines fit any age and are short enough to say in one go", () => {
  const texts = moreResultLineTexts(lesson("kids-trivia-1-animals"));
  assert.equal(new Set(texts).size, texts.length);
  for (const text of texts) {
    assert.ok(text.length <= 30, text);
    assert.doesNotMatch(text, /小朋友|[0-9]|<|⏸/, text);
  }
});

test("only a Cantonese lesson, and only for the questions it asks", () => {
  assert.deepEqual(moreResultLines(lesson("christmas-english")), { analysis: {}, speakAnalysis: {} });
  const noSpeaking = moreResultLines(lesson("hk-nostalgia"));
  assert.deepEqual(noSpeaking.speakAnalysis, {});
  assert.ok(noSpeaking.analysis.leadIn.length);
});

test("a line with no recording yet is left out", () => {
  const script = lesson("kids-trivia-1-animals");
  const [ready] = moreResultLines(script).speakAnalysis.allRight;
  const played = withMoreResultLines(script, (line) => line === ready);
  assert.deepEqual(played.speakAnalysis.allRight, [...script.speakAnalysis.allRight, ready]);
  assert.deepEqual(played.speakAnalysis.mixed, script.speakAnalysis.mixed);
});
