import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const { candidates, codeFor, hkDate } = createRequire(import.meta.url)("../public/autoclass-group-code.js");

test("the date is the Hong Kong date", () => {
  // 20:00 UTC on the 26th is already 04:00 on the 27th in Hong Kong.
  assert.equal(hkDate(Date.UTC(2026, 10, 26, 20, 0, 0)), "2026-11-27");
  assert.equal(hkDate(Date.UTC(2026, 10, 26, 15, 59, 59)), "2026-11-26");
  assert.match(hkDate(), /^\d{4}-\d{2}-\d{2}$/);
});

test("the same lesson on the same day always gives the same four digits", () => {
  const code = codeFor("animal-homes", "2026-11-27");
  assert.match(code, /^\d{4}$/);
  assert.equal(codeFor("animal-homes", "2026-11-27"), code);
  assert.notEqual(codeFor("animal-homes", "2026-11-28"), code, "another day, another group");
  assert.notEqual(codeFor("hk-nostalgia", "2026-11-27"), code, "another lesson, another group");
});

test("the lessons spread over the codes", () => {
  const lessons = ["animal-homes", "dont-get-fooled-by-ai", "hk-nostalgia", "japanese-1-hello", "japanese-3-animals-colors", "japanese-6-anime-classics"];
  const codes = new Set(lessons.map((id) => codeFor(id, "2026-11-27")));
  assert.equal(codes.size, lessons.length);
});

test("if a code is taken the next ones are tried, wrapping round", () => {
  const list = candidates("animal-homes", "2026-11-27");
  assert.equal(list.length, 5);
  assert.equal(list[0], codeFor("animal-homes", "2026-11-27"));
  assert.deepEqual(list.map((code) => (Number(code) - Number(list[0]) + 10000) % 10000), [0, 1, 2, 3, 4]);
  for (const code of list) assert.match(code, /^\d{4}$/);
});
