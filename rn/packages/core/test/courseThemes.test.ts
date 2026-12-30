import test from "node:test";
import assert from "node:assert/strict";
import { courseTheme, episodeOf, themeRows, type CourseSummary } from "../src/index.ts";

let id = 0;
const course = (name: string, lessonId = "", banner: string | null = "/x.webp"): CourseSummary => ({ id: lessonId ? 0 : ++id, name, description: "", banner, langCode: "en", exerciseCount: 1, sectionCount: 1, classIds: [], ...(lessonId ? { lessonId } : {}) });

test("a course's theme comes from its name and lesson id", () => {
  const cases: [string, string, string][] = [
    ["廣東話學日文（一）：打招呼", "japanese-1-hello", "japanese"],
    ["廣東話學日文（三）：動物同顏色", "japanese-3-animals-colors", "japanese"],
    ["廣東話學日文：聖誕老人大執位", "christmas-japanese", "festive"],
    ["AI 呃人偵探隊（一）：Jessica 打嚟借錢？", "ai-scam-story-1-voice", "ai"],
    ["Demo：唔好俾 AI 呃到你", "", "ai"],
    ["P2 Animals and plants", "", "school"],
    ["6A", "", "school"],
    ["Animal Homes", "animal-homes", "science"],
    ["びっくり科学1 ラッコのひみつ", "science-trivia-1-otters-japanese", "science"],
    ["夾公仔機｜點解夾到又跌？", "machine-lab-1-claw", "science"],
    ["Before the First Call", "ielts-adults-01", "skills"],
    ["香港老友記：估估佢係乜", "hk-nostalgia", "hongkong"],
    ["小一字詞 第 1 課：人企喺度", "hanzi-p1-01-ren", "chinese"],
    ["Paint the Town", "", "more"],
  ];
  for (const [name, lessonId, theme] of cases) assert.equal(courseTheme(course(name, lessonId)), theme, name);
});

test("the number in a series is read from the name", () => {
  assert.equal(episodeOf("冷知識小學堂（三）：地球同太空"), 3);
  assert.equal(episodeOf("小一字詞 第 2 課：日同月"), 2);
  assert.equal(episodeOf("Wow Science 4: A Day on Venus"), 4);
  assert.equal(episodeOf("P1 School days"), null);
  assert.equal(episodeOf("The 1970 Time Machine"), null);
});

test("every course is in one theme row, a series stands up in order", () => {
  const list = [
    course("廣東話學日文（三）", "japanese-3"),
    course("廣東話學日文（一）", "japanese-1"),
    course("AI in class"),
    course("AI at home"),
    course("P1 School days"),
    course("P1 Colours"),
    course("Debate Basics"),
    course("Something else"),
  ];
  const rows = themeRows(list);
  assert.deepEqual(rows.map((row) => [row.theme, row.look, row.courses.length]), [
    ["ai", "feature", 2],
    ["japanese", "tall", 2],
    ["school", "feature", 2],
    ["more", "wide", 2],
  ]);
  assert.deepEqual(rows[1]!.courses.map((item) => item.lessonId), ["japanese-1", "japanese-3"]);
  assert.equal(new Set(rows.flatMap((row) => row.courses)).size, list.length);
});

test("rows next to each other never look the same, with or without pictures", () => {
  for (const banner of ["/x.webp", null]) {
    const looks = themeRows(["AI one", "AI two", "P1 a", "P1 b", "Debate a", "Debate b", "香港 a", "香港 b", "Other a", "Other b"].map((name) => course(name, "", banner))).map((row) => row.look);
    assert.equal(looks.length, 5);
    for (let i = 1; i < looks.length; i++) assert.notEqual(looks[i], looks[i - 1], looks.join());
  }
});

test("two series in one theme are not numbered, and big cards need pictures", () => {
  assert.notEqual(themeRows([course("冷知識（一）"), course("科學（一）")])[0]!.look, "tall");
  assert.equal(themeRows([course("AI one", "", null), course("AI two", "", null)])[0]!.look, "wide");
  assert.deepEqual(themeRows([]), []);
});
