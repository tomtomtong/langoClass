// The bar at the bottom of the students' phone (public/join-bar.js) and the microphone card that must never
// sit over a question (public/join-awake.js).
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");

test("the join page loads the bar after the tutor button and the microphone card", () => {
  const html = read("../public/join.html");
  assert.match(html, /<link rel="stylesheet" href="\/join-bar\.css" \/>/);
  const scripts = [...html.matchAll(/<script src="\/([\w-]+)\.js"><\/script>/g)].map((m) => m[1]);
  assert.ok(scripts.indexOf("join-bar") > scripts.indexOf("join-tutor"), "the bar reads the ask button join-tutor.js makes");
  assert.ok(scripts.indexOf("join-bar") < scripts.indexOf("join"), "and is ready before join.js runs");
});

test("every bar line is in English, Cantonese, Traditional and Simplified Chinese", () => {
  const i18n = read("../public/i18n.js");
  for (const key of ["join.barAskHint", "join.barListen", "join.barListenHint", "join.barSoon", "join.barWait", "join.barWaitHint"]) {
    assert.equal(i18n.split(`"${key}":`).length - 1, 4, key);
  }
  const bar = read("../public/join-bar.js");
  for (const key of [...bar.matchAll(/"(join\.bar\w+)"/g)].map((m) => m[1])) assert.ok(i18n.includes(`"${key}":`), `${key} is defined`);
});

test("the bar shows only where something can be said, and the record controls go back to their card", () => {
  const bar = read("../public/join-bar.js");
  assert.match(bar, /screen-room-passive-waiting/);
  assert.match(bar, /screen-player-question/);
  assert.match(bar, /screen-room-openanswer/);
  assert.match(bar, /room-openanswer-record-area/);
  assert.match(bar, /home\.parent\.insertBefore\(area, home\.next\)/, "off the open-question screen the controls return to the card");
  const css = read("../public/join-bar.css");
  assert.match(css, /body\.has-join-bar \.tutor-ask-btn \{\s*display: none;/, "the bar replaces the floating ask button");
  assert.match(css, /body\.has-join-bar \.reaction-toggle \{\s*bottom: calc\(var\(--join-bar-h\)/, "the reactions button sits above the bar");
});

test("the microphone card goes when a question opens, and a tap on the dimmed page closes it", () => {
  const awake = read("../public/join-awake.js");
  assert.match(awake, /QUESTION_SCREENS = \["screen-player-question", "screen-room-openanswer", "screen-room-buzzin"\]/);
  assert.match(awake, /backdrop\.addEventListener\("click", removeCard\)/);
});
