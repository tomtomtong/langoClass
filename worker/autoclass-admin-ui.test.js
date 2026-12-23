// Admin's autoclass lesson list (approval is gone), and the longer intro with a microphone lesson (the phone card
// that teaches the taps).
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { lessonWarnings, validateLessonScript } from "../lib/autoclass-script.mjs";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");

test("approval is gone: the CMS has no approval link, the old page sends admins to Admin, which lists and takes down lessons", () => {
  assert.doesNotMatch(read("../public/cms.html"), /autoclass-approval/);
  assert.match(read("../public/autoclass-approval.html"), /admin\.html#lessons/);
  const admin = read("../public/admin.js");
  assert.match(admin, /\/api\/autoclass\/lessons"/);
  assert.match(admin, /\/takedown`/);
  assert.match(read("../public/admin.html"), /data-nav="lessons"/);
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

test("the phone's microphone card is a short pop-up with a picture of the Allow box, in every language", () => {
  const script = read("../public/join-awake.js");
  for (const key of ["micMockAsk", "micAllow", "micDeny", "micReload", "micBlockedIos", "micBlockedAndroid"]) {
    assert.equal(read("../public/i18n.js").match(new RegExp(`"join\\.${key}"`, "g")).length, 4, `${key} in 4 languages`);
  }
  assert.match(script, /join-mic-mock/);
  assert.match(script, /aria-modal/);
  const css = read("../public/join-awake.css");
  assert.match(css, /\.join-mic-backdrop/);
  assert.match(css, /max-height: calc\(100dvh - 32px\)/, "it scrolls inside itself on a small screen");
});

test("a course section can play an autoclass lesson", () => {
  const html = read("../public/cms.html");
  const cms = read("../public/cms.js");
  assert.match(html, /data-add-exercise="autoclass"/);
  assert.match(html, /<option value="autoclass"/);
  assert.match(cms, /api\("\/api\/autoclass\/library"\)/);
  assert.match(cms, /_collectItems = \(\) => \(lessonId \? \[\{ lessonId \}\] : \[\]\)/);
  assert.match(read("../public/exercise-utils.js"), /function autoclassLessonIdOf/);
  assert.match(read("../public/host.js"), /\/autoclass\.html\?/);
});

test("the section's lesson list has the teacher's lessons with no rendered video, and none that was taken down", () => {
  const cms = read("../public/cms.js");
  assert.match(cms, /api\("\/api\/autoclass\/mine"\)/);
  const source = cms.match(/function pickableAutoclassLessons[\s\S]*?\n}\n/)[0];
  const pickable = new Function(`${source}; return pickableAutoclassLessons;`)();
  const mine = [
    { id: "json-only", title: "New", published: null, takenDown: null },
    { id: "rendered", title: "Old", published: { at: "2026-12-01" }, takenDown: null },
    { id: "down", title: "Down", published: null, takenDown: { at: "2026-12-02", reason: "" } },
  ];
  const library = [
    { id: "rendered", title: "Old", mine: true },
    { id: "theirs", title: "Theirs", mine: false },
  ];
  assert.deepEqual(
    pickable(mine, library).map((lesson) => [lesson.id, lesson.mine]),
    [["json-only", true], ["rendered", true], ["theirs", false]],
  );
  assert.deepEqual(pickable([], []), []);
});
