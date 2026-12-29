// Grading a character written from memory, on an empty square. There is no guide to follow, so a good
// character that is a little smaller, or off to one side, must not lose marks for where it sits: the
// ink is first moved and scaled (evenly, never stretched) onto the reference, then graded as a trace.
import { bounds, polylineLength, REFERENCE_UNITS, type Point, type Polyline } from "./geometry.ts";
import { gradeTrace, type ReferenceStroke, type WritingGrade } from "./gradeTrace.ts";

// Looser than tracing: nobody writes from memory to within a few pixels.
const FREE_SLACK = 1.7;
// How far the ink may be scaled: a character under half the size is still told it is too small.
const MIN_FIT = 0.7;
const MAX_FIT = 2;
// A tap or a flick is not part of the character (same idea as gradeTrace's own filter).
const MIN_STROKE_UNITS = 28;

export type FreeGrade = {
  grade: WritingGrade;
  // The reference strokes laid where the learner wrote, so the result can show the right character
  // under their own ink.
  template: ReferenceStroke[];
};

export function gradeFree(reference: readonly ReferenceStroke[], ink: readonly Polyline[], canvasSize: number): FreeGrade {
  const units = REFERENCE_UNITS / Math.max(1, canvasSize);
  const strokes = ink.map((stroke) => stroke.map((p) => ({ x: p.x * units, y: p.y * units })));
  const grade = (drawn: readonly Polyline[]) => gradeTrace(reference, drawn, { canvasSize: REFERENCE_UNITS, slack: FREE_SLACK });
  const asDrawn: FreeGrade = { grade: grade(strokes), template: reference.map((stroke) => [...stroke]) };

  const written = strokes.filter((stroke) => polylineLength(stroke) >= MIN_STROKE_UNITS).flat();
  if (!written.length) return asDrawn;
  const from = box(written);
  const to = box(reference.flat());
  const scale = Math.min(MAX_FIT, Math.max(MIN_FIT, to.size / Math.max(1, from.size)));
  const onto = (p: Point): Point => ({ x: (p.x - from.x) * scale + to.x, y: (p.y - from.y) * scale + to.y });
  const back = (p: Point): Point => ({ x: (p.x - to.x) / scale + from.x, y: (p.y - to.y) / scale + from.y });
  const fitted: FreeGrade = { grade: grade(strokes.map((stroke) => stroke.map(onto))), template: reference.map((stroke) => stroke.map(back)) };
  // With a stroke missing the outline is not the character's, and the fit can make things worse.
  return fitted.grade.overall >= asDrawn.grade.overall ? fitted : asDrawn;
}

// The middle of the points and the longer side of the box around them.
function box(points: readonly Point[]) {
  const { minX, maxX, minY, maxY } = bounds(points);
  return { x: (minX + maxX) / 2, y: (minY + maxY) / 2, size: Math.max(maxX - minX, maxY - minY) };
}
