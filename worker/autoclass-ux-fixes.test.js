// Three fixes from a class run: a host's refresh keeps the room, answers that cannot be tapped yet
// are greyed with a hint, and a spoken answer that has the key idea is marked right.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { buzzFeedbackPrompt } from "./buzz-feedback.js";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");

test("the marking prompt is generous: key idea, other number forms, speech slips, benefit of the doubt", () => {
  const yue = buzzFeedbackPrompt({ topic: "心臟一日跳幾多下？", correctAnswer: "大約十萬下", studentName: "阿明", responseText: "10萬下", language: "yue" });
  assert.match(yue, /10萬/, "another way of writing the number counts");
  assert.match(yue, /寬鬆/);
  assert.match(yue, /偏向俾學生 Correct/);
  assert.doesNotMatch(yue, /只有學生答案符合預期意思先標為 Correct/, "the strict wording is gone");

  const en = buzzFeedbackPrompt({ topic: "How many hearts?", correctAnswer: "three", studentName: "Ann", responseText: "3", language: "en" });
  assert.match(en, /be generous/);
  assert.match(en, /benefit of the doubt/);
  assert.doesNotMatch(en, /only when the student's answer matches the expected meaning/);
  // No key: still judged on relevance.
  assert.match(buzzFeedbackPrompt({ topic: "x", studentName: "A", responseText: "y", language: "en" }), /relevant, sensible answer/);
});

test("MC options stay hidden on phones while Tommy reads the question", () => {
  const quiz = read("../public/join-room-quiz.js");
  const speaking = quiz.slice(quiz.indexOf('socket.on("question_speaking"'), quiz.indexOf('socket.on("question_start"'));
  assert.match(speaking, /\$\("#player-options"\)\.innerHTML = ""/);
  assert.doesNotMatch(speaking, /renderOptions\(/);
  assert.match(speaking, /uiT\("buzzin\.uncleReading"\)/);

  const rnQuestion = read("../rn/packages/join/src/screens/QuestionScreen.tsx");
  assert.match(rnQuestion, /const options = phase === "open" \? question\.options \|\| \[\] : \[\];/);
});

test("a refreshed host page is offered its room back, and the saved room is dropped when the class ends", () => {
  const source = read("../public/autoclass.js");
  assert.match(source, /else offerResume\(\)/);
  assert.match(source, /sessionStorage\.setItem\(HOST_KEY/);
  assert.match(source, /function showFinalBoard\(\) \{\s*clearInterval\(hostSaveTimer\);\s*forgetHost\(\)/);
  assert.match(source, /state\.ended = true;\s*clearInterval\(hostSaveTimer\);\s*forgetHost\(\)/);

  // resumePoint: carry on just after the last question finished; one that was open is asked again.
  const body = source.slice(source.indexOf("function resumePoint"), source.indexOf("function offerResume"));
  const resumePoint = new Function("state", `${body}; return resumePoint;`)({
    lesson: { cues: [{ at: 20 }, { at: 60, resumeAt: 63 }, { at: 120 }] },
  });
  assert.deepEqual(resumePoint(5), { index: 0, at: 0 }, "before any question: from the start");
  assert.deepEqual(resumePoint(60), { index: 1, at: 20 }, "paused on the second question: ask it again");
  assert.deepEqual(resumePoint(75), { index: 2, at: 63 }, "past the second question: carry on after it");
  assert.deepEqual(resumePoint(500), { index: 3, at: 120 });
});

test("Tommy's lines on the results page show no voice tags and every voice of a tagged line is played", () => {
  const source = read("../public/autoclass-live.js");
  const body = source.slice(source.indexOf("const voiceUrls = "), source.indexOf("const mapBank = "));
  const voices = {
    "中招啦！<yue>唔該</yue>是麻烦别人。": { parts: [{ url: "/a.mp3" }, { url: "/b.mp3" }, { url: "/c.mp3" }] },
    "一句": { url: "/one.mp3" },
  };
  const { resultLine } = new Function("voices", `${body}; return { resultLine };`)(voices);
  const tagged = resultLine("中招啦！<yue>唔該</yue>是麻烦别人。");
  assert.equal(tagged.text, "中招啦！唔該是麻烦别人。");
  assert.deepEqual(tagged.urls, ["/a.mp3", "/b.mp3", "/c.mp3"]);
  assert.equal(tagged.url, "/a.mp3");
  assert.deepEqual(resultLine("一句").urls, ["/one.mp3"]);
  assert.equal(resultLine("沒錄音").url, null);

  assert.match(read("../public/autoclass.js"), /for \(const url of line\.urls\?\.length \? line\.urls : \[line\.url\]\) await playClip\(run, url\)/);
});
