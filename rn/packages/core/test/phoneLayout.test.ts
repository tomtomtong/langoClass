import assert from "node:assert/strict";
import test from "node:test";
import { fitWords, isPhoneOnItsSide, phoneColumns, widestStage } from "../src/host/phoneLayout.ts";

test("only a phone on its side gets the phone layout", () => {
  for (const [w, h] of [[844, 390], [844, 342], [667, 331], [932, 430], [740, 320]]) assert.equal(isPhoneOnItsSide(w!, h!), true, `${w}x${h}`);
  // Upright (it is asked to turn), an iPad with the browser's bars, an iPad upright, a laptop.
  for (const [w, h] of [[390, 844], [1133, 660], [1024, 768], [820, 1180], [1280, 720], [400, 400]]) assert.equal(isPhoneOnItsSide(w!, h!), false, `${w}x${h}`);
});

test("the stage is the widest 16:9 that fits the room", () => {
  assert.deepEqual(widestStage({ width: 660, height: 280 }), { width: 497, height: 279 });
  assert.deepEqual(widestStage({ width: 320, height: 280 }), { width: 320, height: 180 });
  assert.deepEqual(widestStage({ width: 0, height: 0 }), { width: 0, height: 0 });
});

test("options that do not fit under each other go two in a row", () => {
  assert.deepEqual([2, 3, 4, 6].map((n) => phoneColumns(n, 274, 48)), [1, 1, 2, 2]);
  // The elderly look's larger buttons, on a small phone and on a large one.
  assert.deepEqual([2, 3, 4].map((n) => phoneColumns(n, 251, 64)), [1, 2, 2]);
  assert.equal(phoneColumns(3, 340, 64), 1);
});

test("long words get smaller type, and never smaller than can be read", () => {
  const size = { lines: 2, most: 20, least: 14 };
  assert.equal(fitWords("撳你嘅答案", 500, size), 20);
  assert.equal(fitWords("a".repeat(100), 500, size), 17);
  assert.equal(fitWords("a".repeat(400), 500, size), 14);
  assert.equal(fitWords("", 0, size), 14);
});
