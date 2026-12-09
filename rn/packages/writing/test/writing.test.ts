import { test } from "node:test";
import assert from "node:assert/strict";
import { bundledCharacters, resolveTarget } from "../src/dataset.ts";
import { gradeTrace } from "../src/gradeTrace.ts";
import { writingT } from "../src/messages.ts";

const SIZE = 360;
// What a learner draws: the reference strokes scaled to the canvas, nudged by `jitter` pixels.
function draw(strokes: readonly (readonly { x: number; y: number }[])[], jitter = 0) {
  return strokes.map((stroke) => stroke.map((p, i) => ({ x: (p.x * SIZE) / 1024 + (i % 2 ? jitter : -jitter), y: (p.y * SIZE) / 1024 + jitter })));
}

test("every bundled character has strokes", () => {
  const chars = bundledCharacters();
  assert.ok(chars.length > 100);
  for (const c of chars) assert.ok(resolveTarget(c).characters[0].strokes.length >= 1, c);
});

test("a word splits into characters and reports what it cannot draw", () => {
  const { characters, unsupported } = resolveTarget("學校");
  assert.deepEqual(characters.map((c) => c.character), ["學", "校"]);
  assert.deepEqual(unsupported, []);
  assert.deepEqual(resolveTarget("abc").characters, []);
});

test("a clean trace scores high; a missing stroke and a reversed stroke are caught", () => {
  const { strokes } = resolveTarget("學").characters[0];
  const clean = gradeTrace(strokes, draw(strokes, 2), { canvasSize: SIZE, slack: 1.25 });
  assert.ok(clean.overall >= 85, `clean ${clean.overall}`);
  const missing = gradeTrace(strokes, draw(strokes).slice(0, -1), { canvasSize: SIZE, slack: 1.25 });
  assert.ok(missing.overall < clean.overall);
  assert.ok(missing.problems.includes("missing"));
  const flipped = draw(strokes);
  flipped[0] = [...flipped[0]].reverse();
  const reversed = gradeTrace(strokes, flipped, { canvasSize: SIZE, slack: 1.25 });
  assert.ok(reversed.overall < clean.overall);
});

test("copy follows the locale and fills values", () => {
  assert.equal(writingT("en")("strokeProgress", { current: 2, total: 5 }), "Stroke 2 of 5");
  assert.equal(writingT("yue")("strokeProgress", { current: 2, total: 5 }), "第 2 / 5 筆");
  assert.equal(writingT("zh-TW")("back"), "返回");
  assert.equal(writingT("fr")("back"), "Back");
});
