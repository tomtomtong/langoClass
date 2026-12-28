// Lango IELTS lesson 1: its saved script is sound, and every line its player asks for is one the server will voice.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { spokenLines, validateLessonScript } from "../lib/autoclass-script.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const checked = validateLessonScript(JSON.parse(read("autoclass-video/lessons/ielts-adults-01.json")));

test("the lesson script is valid", () => {
  assert.equal(checked.ok, true, JSON.stringify(checked.errors));
});

test("Tommy's lead-in to a listening clip is one of the lines that get a voice", () => {
  const lines = spokenLines(checked.script);
  const intros = checked.script.scenes.filter((s) => s.clip).map((s) => s.intro);
  assert.equal(intros.length, 2);
  for (const intro of intros) assert.ok(lines.includes(intro), intro);
});

test("every picture and recording the page names for this lesson is in the site", () => {
  const css = read("public/autoclass-ielts.css");
  const files = [...css.matchAll(/url\("(\/assets\/[^"]+)"\)/g)].map((m) => m[1]);
  assert.ok(files.length >= 6);
  for (const file of [...files, "/assets/autoclass/ielts-01/question.mp3", "/assets/autoclass/ielts-01/transfer.mp3"]) {
    assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), file);
  }
});
