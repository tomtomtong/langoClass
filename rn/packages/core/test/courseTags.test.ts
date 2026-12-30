import test from "node:test";
import assert from "node:assert/strict";
import { courseAudience, courseKey, courseTags, courseTheme, knownCourse, tagFilters, type CourseSummary } from "../src/index.ts";
import en from "../src/i18n/messages/en.ts";
import yue from "../src/i18n/messages/yue.ts";
import zhTW from "../src/i18n/messages/zh-TW.ts";
import zhCN from "../src/i18n/messages/zh-CN.ts";

const course = (name: string, lessonId = "", description = ""): CourseSummary => ({ id: 1, name, description, banner: null, langCode: "en", exerciseCount: 1, sectionCount: 1, classIds: [], ...(lessonId ? { lessonId } : {}) });

test("who a course is for is read from it, and left out when it does not say", () => {
  const cases: [CourseSummary, string | null][] = [
    [course("P1 Shapes and numbers"), "primary"],
    [course("小一字詞 第 1 課：人企喺度", "hanzi-p1-01-ren"), "primary"],
    [course("冷知識小學堂（一）：動物", "kids-trivia-1-animals"), "primary"],
    [course("Big Brothers", "", "Primary 2 English."), "primary"],
    [course("AI 智慧生活（學生版）", "", "專為中學至大專學生而設"), "secondary"],
    [course("AI 智慧生活", "", "一個俾大眾嘅廣東話 AI 素養課程。"), "everyone"],
    [course("Before the First Call", "ielts-adults-01"), "adults"],
    [course("Research Interview Skills"), "adults"],
    [course("香港老友記：估估佢係乜", "hk-nostalgia"), "seniors"],
    [course("廣東話學日文（一）", "japanese-1-hello"), "everyone"],
    [course("唔好俾 AI 呃到你", "dont-get-fooled-by-ai"), "everyone"],
    [course("Animal Homes"), null],
    [course("Debate Basics: Motions and PEEL"), null],
  ];
  for (const [item, audience] of cases) assert.equal(courseAudience(item), audience, item.name);
});

test("a card's tags: theme, audience, kind", () => {
  assert.deepEqual(courseTags(course("冷知識小學堂（一）：動物", "kids-trivia-1-animals")), ["theme.science", "audience.primary", "form.auto"]);
  assert.deepEqual(courseTags(course("P1 School days")), ["audience.primary", "form.exercises"]);
  assert.deepEqual(courseTags(course("P2 In the park", "", "Primary 2 English.")), ["theme.english", "audience.primary", "form.exercises"]);
  assert.deepEqual(courseTags(course("Something else")), ["form.exercises"]);
});

test("a filter is there for tags on two courses or more, not on all of them", () => {
  const list = [course("P1 a"), course("P2 b"), course("AI one"), course("香港老友記", "hk-nostalgia")];
  assert.deepEqual(tagFilters(list), ["audience.primary", "form.exercises"]);
  assert.deepEqual(tagFilters([course("P1 a"), course("P2 b")]), []);
  assert.deepEqual(tagFilters([]), []);
});

test("every tag has a name in the host's languages", () => {
  const tags = ["audience.primary", "audience.secondary", "audience.adults", "audience.seniors", "audience.everyone", "theme.english", "theme.ai", "theme.japanese", "theme.science", "theme.skills", "theme.chinese", "theme.hongkong", "theme.festive", "form.auto", "form.exercises"];
  for (const messages of [en, yue, zhTW, zhCN]) for (const tag of tags) assert.ok(messages[`library.tag.${tag}`], tag);
});

test("our own courses have their tags set, whatever they are called", () => {
  const washing: CourseSummary = { ...course("P1 AI 日文"), id: -88 };
  assert.equal(courseKey(washing), "-88");
  assert.deepEqual(courseTags(washing), ["theme.skills", "audience.seniors", "form.exercises"]);
  assert.equal(courseTheme(washing), "skills");
  assert.deepEqual(courseTags(course("Animal Homes", "animal-homes")), ["theme.science", "theme.english", "audience.primary", "form.auto"]);
  // The same number without the minus is another course, and so is a name that JavaScript knows.
  assert.equal(knownCourse({ ...washing, id: 88 }), null);
  assert.equal(knownCourse(course("x", "constructor")), null);
});
