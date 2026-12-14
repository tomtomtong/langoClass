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

// animCJK's baseline is 900, not 1024; flipping with 1024 put every character 124 units too low and
// cut off the bottom strokes (筆 reached y 1112). The trace is thick and the canvas clips at its edge,
// so every stroke also keeps a margin from it.
test("every bundled stroke is inside the canvas, and the characters are centred in it", () => {
  const ys: number[] = [];
  for (const c of bundledCharacters()) {
    const { strokes } = resolveTarget(c).characters[0];
    let low = Infinity;
    let high = -Infinity;
    for (const stroke of strokes) for (const p of stroke) {
      assert.ok(p.x >= 40 && p.x <= 984 && p.y >= 40 && p.y <= 984, `${c} point ${p.x},${p.y} is too near the edge of the canvas`);
      low = Math.min(low, p.y);
      high = Math.max(high, p.y);
    }
    ys.push((low + high) / 2);
  }
  ys.sort((a, b) => a - b);
  const middle = ys[Math.floor(ys.length / 2)];
  assert.ok(Math.abs(middle - 512) < 60, `characters are centred at y ${middle}, not near 512`);
});

test("the phone's stroke data is the big screen's", async () => {
  const { readFileSync } = await import("node:fs");
  const page = JSON.parse(readFileSync(new URL("../../../../public/figures/hanzi-strokes.json", import.meta.url), "utf8")).characters;
  for (const c of bundledCharacters()) {
    const phone = resolveTarget(c).characters[0].strokes.map((s) => s.map((p) => [p.x, p.y]));
    assert.deepEqual(phone, page[c].m, c);
  }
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
