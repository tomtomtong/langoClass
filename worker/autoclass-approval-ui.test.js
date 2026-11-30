// The admin approval page and its CMS link, and the longer intro with a microphone lesson (the phone card
// that teaches the taps).
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { lessonWarnings, validateLessonScript } from "../lib/autoclass-script.mjs";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");

test("the CMS links to the approval page, which asks the API for the list and approves by id", () => {
  assert.match(read("../public/cms.html"), /id="nav-autoclass-approval" href="\/autoclass-approval\.html"/);
  const page = read("../public/autoclass-approval.js");
  assert.match(page, /\/api\/autoclass\/lessons"/);
  assert.match(page, /\/approve`/);
  assert.match(page, /lango_host_prefs/);
  assert.match(read("../public/autoclass-approval.html"), /autoclass-approval\.js/);
});

test("the kids lessons open with a longer intro that teaches the microphone, and still follow the rules", () => {
  for (const id of ["kids-trivia-1-animals", "kids-trivia-2-body", "kids-trivia-3-space-earth"]) {
    const result = validateLessonScript(JSON.parse(read(`../autoclass-video/lessons/${id}.json`)));
    assert.deepEqual(result.errors, [], id);
    const say = result.script.intro.say;
    assert.equal(say.length, 4, `${id}: greeting, the card, the taps, ready`);
    assert.match(say.join(""), /咪高峰/);
    assert.match(say.join(""), /允許/);
    assert.deepEqual(lessonWarnings(result.script), []);
  }
});

test("the phone's microphone card is a pop-up with three steps and a picture of the Allow box, in every language", () => {
  const script = read("../public/join-awake.js");
  for (const key of ["micStep1", "micStep2", "micStep3", "micMockAsk", "micAllow", "micDeny", "micReload", "micBlockedIos", "micBlockedAndroid"]) {
    assert.equal(read("../public/i18n.js").match(new RegExp(`"join\\.${key}"`, "g")).length, 4, `${key} in 4 languages`);
  }
  assert.match(script, /join-mic-steps/);
  assert.match(script, /join-mic-mock/);
  assert.match(script, /aria-modal/);
  const css = read("../public/join-awake.css");
  assert.match(css, /\.join-mic-backdrop/);
  assert.match(css, /max-height: calc\(100dvh - 32px\)/, "it scrolls inside itself on a small screen");
});
