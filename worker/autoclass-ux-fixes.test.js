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

test("answers shown while Tommy reads are greyed and carry a hint in every language", () => {
  const css = read("../public/style.css");
  assert.match(css, /#screen-player-question\.is-viewing \.player-options \.option \{[^}]*pointer-events: none;[^}]*opacity: 0\.5;[^}]*grayscale/s);
  const quiz = read("../public/join-room-quiz.js");
  assert.match(quiz, /viewOnly \? uiT\("mcq\.viewOnlyHint"\)/);
  assert.equal(read("../public/i18n-exercise.js").match(/"mcq\.viewOnlyHint"/g).length, 4, "English, two Traditional, Simplified");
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
