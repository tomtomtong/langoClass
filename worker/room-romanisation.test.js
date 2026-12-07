// Tommy's AI lines in Chinese (a tutor answer, a poll summary, an open-question highlight) carry
// no Jyutping or pinyin: the voice cannot read it, and the class sees it on screen (room-core.js).
import assert from "node:assert/strict";
import test from "node:test";
import { dropRomanisation, NO_ROMANISATION } from "./room-core.js";
import { parseTutorReply, tutorPrompt } from "./room-tutor.js";
import { pollSummaryPrompt } from "./room-poll.js";
import { highlightsPrompt } from "./room-highlights.js";

test("Jyutping and pinyin are taken out of a Chinese line", () => {
  assert.equal(
    dropRomanisation("好似「唔該」m4 goi1、「凍奶茶」dung3 naai5 caa4，一齊嚟試吓啦！"),
    "好似「唔該」、「凍奶茶」，一齊嚟試吓啦！"
  );
  assert.equal(dropRomanisation("你好（nǐ hǎo）係普通話。"), "你好係普通話。");
});

test("English words, names and numbers are left alone", () => {
  assert.equal(dropRomanisation("我哋搭MTR去 Tommy 屋企，買咗3D眼鏡。"), "我哋搭MTR去 Tommy 屋企，買咗3D眼鏡。");
  assert.equal(dropRomanisation("Say goi1 please"), "Say goi1 please", "an English line is not touched");
});

test("the tutor's answer keeps no romanisation", () => {
  const reply = parseTutorReply(JSON.stringify({ ok: true, question: "酸菜魚點講？", answer: "酸菜魚係 syun1 coi3 jyu4，記落去幾易啊！" }));
  assert.equal(reply.answer, "酸菜魚係，記落去幾易啊！");
});

test("every Chinese prompt asks for characters only", () => {
  const lesson = { title: "生活广东话", outline: "" };
  assert.ok(tutorPrompt({ question: "酸菜鱼用广东话怎么说？", lesson }).includes(NO_ROMANISATION));
  assert.ok(pollSummaryPrompt({ language: "yue", lesson, options: ["A"], counts: [1], voters: 1 }).includes(NO_ROMANISATION));
  assert.ok(pollSummaryPrompt({ language: "zh", lesson, options: ["A"], counts: [1], voters: 1 }).includes(NO_ROMANISATION));
  assert.ok(highlightsPrompt({ language: "yue", lesson, question: "?", answers: [], count: 2 }).includes(NO_ROMANISATION));
  assert.ok(highlightsPrompt({ language: "zh", lesson, question: "?", answers: [], count: 2 }).includes(NO_ROMANISATION));
  assert.match(highlightsPrompt({ language: "zh", lesson, question: "?", answers: [], count: 2 }), /natural spoken Mandarin/);
  assert.doesNotMatch(highlightsPrompt({ language: "zh", lesson, question: "?", answers: [], count: 2 }), /simple English/);
  assert.ok(tutorPrompt({ question: "酸菜鱼用广东话怎么说？", lesson: { ...lesson, language: "zh" } }).includes(NO_ROMANISATION));
  assert.match(tutorPrompt({ question: "酸菜鱼用广东话怎么说？", lesson: { ...lesson, language: "zh" } }), /natural spoken Mandarin/);
  assert.ok(!tutorPrompt({ question: "How do I say fish?", lesson }).includes(NO_ROMANISATION), "English answers are unchanged");
});
