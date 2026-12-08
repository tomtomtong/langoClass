// Tommy's AI lines in Chinese (a tutor answer, a poll summary, an open-question highlight) carry
// no Jyutping or pinyin: the voice cannot read it, and the class sees it on screen (room-core.js).
import assert from "node:assert/strict";
import test from "node:test";
import { dropRomanisation, NO_ROMANISATION, stripSpeechTags } from "./room-core.js";
import { parseTutorReply, tutorPrompt } from "./room-tutor.js";
import { pollSummaryPrompt } from "./room-poll.js";
import { highlightsPrompt } from "./room-highlights.js";
import { buzzFeedbackPrompt, parseBuzzFeedback } from "./buzz-feedback.js";

test("Jyutping and pinyin are taken out of a Chinese line", () => {
  assert.equal(
    dropRomanisation("好似「唔該」m4 goi1、「凍奶茶」dung3 naai5 caa4，一齊嚟試吓啦！"),
    "好似「唔該」、「凍奶茶」，一齊嚟試吓啦！"
  );
  assert.equal(dropRomanisation("你好（nǐ hǎo）係普通話。"), "你好係普通話。");
  assert.equal(dropRomanisation("酸菜魚讀 Syun1 coi3 jyu4 好易記！"), "酸菜魚讀好易記！");
});

test("language and markup tags like <yue>, 《yue》, 【yue】 are stripped from AI replies", () => {
  assert.equal(stripSpeechTags("你講得好，試下講《yue》唔該《/yue》啦！"), "你講得好，試下講唔該啦！");
  assert.equal(dropRomanisation("做得好！下次點餐講<yue>凍奶茶走冰</yue>或者【zh】不要冰【/zh】！"), "做得好！下次點餐講凍奶茶走冰或者不要冰！");
  assert.equal(dropRomanisation("Great job saying <yue>hello</yue> today!"), "Great job saying hello today!");
  assert.equal(dropRomanisation('小明講得好！記住<voice language="yue-HK">凍奶茶走冰</voice>。'), "小明講得好！記住凍奶茶走冰。");
  assert.equal(dropRomanisation("下次講<粵語>唔該</粵語>，唔好講<普通話>谢谢</普通話>。"), "下次講唔該，唔好講谢谢。");
  assert.equal(dropRomanisation("<|yue|>早晨！（語言：粵語）"), "早晨！");
  assert.equal(stripSpeechTags("記住<12-25字，用自然香港廣東話口語>呢句。"), "記住呢句。");
  assert.equal(dropRomanisation("5 < 10 is fine"), "5 < 10 is fine");
});

test("English words, names, acronyms and numbers are left alone", () => {
  assert.equal(dropRomanisation("我哋搭MTR去 Tommy 屋企，買咗3D眼鏡同MP3機。"), "我哋搭MTR去 Tommy 屋企，買咗3D眼鏡同MP3機。");
  assert.equal(dropRomanisation("Say goi1 please"), "Say goi1 please", "an English line is not touched");
});

test("the tutor's answer keeps no romanisation or voice tags", () => {
  const reply = parseTutorReply(
    JSON.stringify({ ok: true, question: "酸菜魚點講？", answer: "酸菜魚係《yue》酸菜魚《/yue》 syun1 coi3 jyu4，記落去幾易啊！" })
  );
  assert.equal(reply.answer, "酸菜魚係酸菜魚，記落去幾易啊！");
});

test("buzz / open-answer feedback strips Jyutping and 《yue》 tags", () => {
  const raw = [
    "Verdict: Correct",
    "✅ Correctness (95): 答得好準確！",
    "🧩 Completeness (90): 完整清晰",
    "🗣️ Fluency (92): 語氣自然",
    "Spoken Feedback: 小明答得超棒！记住了《yue》凍奶茶走冰《/yue》 dung3 naai5 caa4，下次去茶餐厅稳了！",
  ].join("\n");
  const parsed = parseBuzzFeedback(raw, "小明", "zh");
  assert.equal(parsed.spokenFeedback, "小明答得超棒！记住了凍奶茶走冰，下次去茶餐厅稳了！");
  assert.ok(buzzFeedbackPrompt({ topic: "点餐", studentName: "小明", responseText: "走冰", hasAudio: true, language: "zh" }).includes(NO_ROMANISATION));
  assert.ok(buzzFeedbackPrompt({ topic: "點餐", studentName: "阿明", responseText: "走冰", hasAudio: true, language: "yue" }).includes(NO_ROMANISATION));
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
