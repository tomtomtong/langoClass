import { test } from "node:test";
import assert from "node:assert/strict";
import { stepsToReport } from "../src/activities/applianceSteps.ts";

const steps = [{ id: "c1" }, { id: "c2" }, { id: "c3" }];

test("the next character is reported alone", () => {
  assert.deepEqual(stepsToReport(steps, 0, 0), ["c1"]);
  assert.deepEqual(stepsToReport(steps, 1, 1), ["c2"]);
});

test("a phone that is behind reports every step up to this one, in order", () => {
  // the answer for c1 has not come back, and the student has already checked c2
  assert.deepEqual(stepsToReport(steps, 0, 1), ["c1", "c2"]);
  assert.deepEqual(stepsToReport(steps, 0, 2), ["c1", "c2", "c3"]);
});

test("a character the room has already counted is not reported again", () => {
  assert.deepEqual(stepsToReport(steps, 2, 0), []);
  assert.deepEqual(stepsToReport(steps, 2, 1), []);
});

test("an index outside the steps reports nothing", () => {
  assert.deepEqual(stepsToReport(steps, 0, -1), []);
  assert.deepEqual(stepsToReport(steps, 0, 3), []);
  assert.deepEqual(stepsToReport([], 0, 0), []);
});
