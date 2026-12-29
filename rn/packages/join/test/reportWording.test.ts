import assert from "node:assert/strict";
import test from "node:test";
import { createI18n } from "@lango/core";
import yue from "../../core/src/i18n/messages/yue.ts";
import en from "../../core/src/i18n/messages/en.ts";
import { wording } from "../src/report/pdf.ts";

test("the English report counts, lists and quotes as English does", () => {
  const { count, list, quote } = wording(createI18n({ locale: "en" }).t);
  assert.equal(count("report.goodQuiz", 1, { right: 1 }), "You got 1 quiz question right.");
  assert.equal(count("report.goodQuiz", 3, { right: 3 }), "You got 3 quiz questions right.");
  assert.equal(count("report.nextQuiz", 1), "1 question is worth another look. The answers are below.");
  assert.equal(count("report.goodMachine", 2), "You finished 2 hands-on activities.");
  assert.equal(list(["walk", "planned"]), "walk, planned");
  assert.equal(quote("Hello."), "“Hello.”");
});

test("the Chinese report keeps its own marks", () => {
  const { count, list, quote } = wording(createI18n({ locale: "yue", messages: { yue } }).t);
  assert.equal(count("report.goodAsk", 1), "你問咗 Tommy 1 條問題，好有好奇心！");
  assert.equal(list(["早晨", "你好"]), "早晨、你好");
  assert.equal(quote("早晨"), "「早晨」");
});

test("every report line with a choice of words is one the report counts", () => {
  const counted = ["kpiPron", "goodQuiz", "goodSay", "goodAsk", "goodSpell", "goodOpen", "goodRoleplay", "goodMachine", "goodPoll", "nextQuiz", "nextSay"].map((k) => `report.${k}`);
  assert.deepEqual(Object.keys(en).filter((k) => /\[[^\]]*\|/.test((en as Record<string, string>)[k])).sort(), counted.sort());
});
