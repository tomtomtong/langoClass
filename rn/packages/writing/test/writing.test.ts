import { test } from "node:test";
import assert from "node:assert/strict";
import { bundledCharacters, resolveTarget } from "../src/dataset.ts";
import { gradeFree } from "../src/gradeFree.ts";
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

test("parallel strokes traced a little off target are not called out of order", () => {
  const [home] = resolveTarget("家").characters;
  const strokes = home.strokes;
  // Every stroke in the right order, each a little off (under 7% of the square), as a finger would.
  const off = [[-17, 9], [-40, 16], [24, -16], [11, 38], [-63, -60], [-23, -51], [-44, -54], [5, 53], [28, 9], [30, -48]];
  const drawn = strokes.map((stroke, i) => stroke.map((p) => ({ x: p.x + off[i][0], y: p.y + off[i][1] })));
  assert.equal(gradeTrace(strokes, drawn, { canvasSize: 1024, slack: 1.25 }).orderViolations, 0);
});

test("strokes really drawn in another order are still caught", () => {
  for (const [char, order] of [["十", [1, 0]], ["三", [2, 1, 0]], ["家", [0, 1, 2, 3, 5, 4, 6, 7, 8, 9]]] as const) {
    const strokes = resolveTarget(char).characters[0].strokes;
    const grade = gradeTrace(strokes, order.map((i) => strokes[i]), { canvasSize: 1024, slack: 1.25 });
    assert.ok(grade.orderViolations > 0, char);
    assert.ok(grade.problems.includes("out_of_order"), char);
  }
});

// "On my own" (gradeFree.ts): no guide, so where and how big it is written costs nothing.
const place = (strokes: { x: number; y: number }[][], scale: number, dx: number, dy: number) => strokes.map((stroke) => stroke.map((p) => ({ x: p.x * scale + dx, y: p.y * scale + dy })));

test("a character written on its own passes wherever it sits in the square", () => {
  for (const c of "人大天你日月明早水汁家十") {
    const { strokes } = resolveTarget(c).characters[0];
    for (const [scale, dx, dy] of [[1, 0, 0], [0.7, 10, 90], [0.6, 120, 20], [1, 25, -15]]) {
      const { grade } = gradeFree(strokes, place(draw(strokes, 3), scale, dx, dy), SIZE);
      assert.ok(grade.overall >= 80, `${c} at ${scale},${dx},${dy}: ${grade.overall}`);
    }
  }
});

test("on its own, a missing, a reversed and a wrong character are still caught", () => {
  const { strokes } = resolveTarget("明").characters[0];
  assert.equal(gradeFree(strokes, draw(strokes).slice(0, -1), SIZE).grade.missingStrokes, 1);
  const reversed = draw(strokes);
  reversed[0] = [...reversed[0]].reverse();
  assert.ok(gradeFree(strokes, reversed, SIZE).grade.problems.includes("reversed"));
  for (const [asked, wrote] of ["人十", "日月", "月日", "大天", "天大", "水人", "明早"]) {
    const { grade } = gradeFree(resolveTarget(asked).characters[0].strokes, draw(resolveTarget(wrote).characters[0].strokes), SIZE);
    assert.ok(grade.overall < 70, `${wrote} for ${asked}: ${grade.overall}`);
  }
  assert.equal(gradeFree(strokes, [[{ x: 5, y: 5 }]], SIZE).grade.overall, 0);
});

test("the right character is shown where the learner wrote", () => {
  const { strokes } = resolveTarget("月").characters[0];
  const { template } = gradeFree(strokes, place(draw(strokes), 0.7, 100, 5), SIZE);
  const first = template[0][0];
  const wrote = { x: (strokes[0][0].x * 0.7) + (100 * 1024) / SIZE, y: (strokes[0][0].y * 0.7) + (5 * 1024) / SIZE };
  assert.ok(Math.hypot(first.x - wrote.x, first.y - wrote.y) < 5, `${first.x},${first.y} vs ${wrote.x},${wrote.y}`);
});
