// Tommy says a line the way a teacher does: a stop after each sentence, time to think after a
// question, a beat between options and before the answer (video-container/autoclass/voice-segments.mjs
// pauseChunks; the live players wait `pause` ms after each chunk).
import assert from "node:assert/strict";
import test from "node:test";
import { PAUSE_MS, pauseChunks, stripVoiceTags } from "../video-container/autoclass/voice-segments.mjs";
import { lessonWarnings, validateLessonScript } from "../lib/autoclass-script.mjs";
import { readFileSync } from "node:fs";

const texts = (line) => pauseChunks(line).map((c) => c.text);
const pauses = (line) => pauseChunks(line).map((c) => c.pause);

test("a line with nothing to cut is one chunk, its own text, so it keeps its recording", () => {
  assert.deepEqual(pauseChunks("大家好"), [{ text: "大家好", pause: 0 }]);
  assert.deepEqual(pauseChunks("好開心見到大家！"), [{ text: "好開心見到大家！", pause: 0 }]);
  assert.deepEqual(pauseChunks(""), []);
});

test("a quiz question stops after the question and between the options", () => {
  const line = "第一題！人頭馬一開，好事自然來。係邊個牌子嘅廣告？A，人頭馬。B，藍妹啤酒。C，維他奶。用手機揀一個！";
  assert.deepEqual(texts(line), ["第一題！", "人頭馬一開，好事自然來。", "係邊個牌子嘅廣告？", "A，人頭馬。", "B，藍妹啤酒。", "C，維他奶。", "用手機揀一個！"]);
  assert.deepEqual(pauses(line), [PAUSE_MS.sentence, PAUSE_MS.sentence, PAUSE_MS.question, PAUSE_MS.option, PAUSE_MS.option, PAUSE_MS.option, 0]);
});

test("the answer comes after a beat of suspense", () => {
  assert.deepEqual(pauseChunks("答案係 B，香港電台！"), [
    { text: "答案係……", pause: PAUSE_MS.answer },
    { text: "B，香港電台！", pause: 0 },
  ]);
  assert.deepEqual(texts("The answer is a bee! Well done."), ["The answer is……", "a bee!", "Well done."]);
  // a question about the answer is not the answer
  assert.deepEqual(texts("答案係咪B呢？"), ["答案係咪B呢？"]);
});

test("⏸ is a pause the writer asks for, and is never read or shown", () => {
  assert.deepEqual(pauseChunks("我哋⏸慢慢嚟。"), [{ text: "我哋", pause: PAUSE_MS.mark }, { text: "慢慢嚟。", pause: 0 }]);
  assert.equal(stripVoiceTags("我哋⏸<zh>你好</zh>"), "我哋你好");
});

test("a trailing …… holds, a quoted question gets only a breath", () => {
  assert.deepEqual(pauses("今日好開心……真係！"), [PAUSE_MS.trail, 0]);
  assert.deepEqual(pauseChunks("「你好嗎？」佢問。"), [{ text: "「你好嗎？」", pause: PAUSE_MS.sentence }, { text: "佢問。", pause: 0 }]);
});

test("a cut never falls inside a <zh> tag", () => {
  assert.deepEqual(texts("大家跟我讀：<zh>你好！我叫Tommy。</zh>好叻！"), ["大家跟我讀：<zh>你好！我叫Tommy。</zh>好叻！"]);
  assert.deepEqual(texts("跟我講。<zh>你好</zh>！"), ["跟我講。", "<zh>你好</zh>！"]);
});

test("English: an option letter or a title is not the end of a sentence", () => {
  assert.deepEqual(texts("Mr. Chan has a cat. Is it big? A. Yes. B. No."), ["Mr. Chan has a cat.", "Is it big?", "A. Yes.", "B. No."]);
  assert.deepEqual(texts("It costs 3.5 dollars. Cheap!"), ["It costs 3.5 dollars.", "Cheap!"]);
});

test("a sentence too long for one breath is warned about when the lesson is saved", () => {
  const base = validateLessonScript(JSON.parse(readFileSync(new URL("../autoclass-video/lessons/hk-nostalgia.json", import.meta.url), "utf8")));
  assert.ok(base.ok);
  assert.equal(lessonWarnings(base.script).filter((w) => w.includes("one breath")).length, 0);
  const long = "以前啲人放工之後最鍾意就係同屋企人一齊坐喺客廳度睇電視食生果傾偈講吓今日喺公司發生咗咩事";
  const script = { ...base.script, intro: { ...base.script.intro, say: [long] } };
  const warnings = lessonWarnings(script).filter((w) => w.includes("one breath"));
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /⏸/);
});
