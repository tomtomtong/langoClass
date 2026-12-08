/**
 * Stroke geometry for the handwriting exercise.
 *
 * All coordinates live in the same 1024×1024, y-down space as the reference
 * data (see `scripts/build-hanzi-data.mjs`), which matches SVG's coordinate
 * system so templates can be drawn without a transform.
 *
 * The learner draws on a canvas of arbitrary pixel size, so every comparison
 * happens after mapping the drawing back into reference space. Pure functions
 * only: no React, no platform APIs, so this is unit-testable in Node.
 */

export type Point = { x: number; y: number };
export type Polyline = readonly Point[];

/** The reference square that authored stroke data is expressed in. */
export const REFERENCE_UNITS = 1024;

/**
 * A stroke drawn *backwards* is a real, common mistake (right-to-left, or
 * bottom-to-top) and must not score well. Measured as the cosine between the
 * start→end chords; −1 is a perfect reversal.
 */
const REVERSED_COSINE = -0.45;

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function polylineLength(points: Polyline): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += distance(points[i - 1], points[i]);
  }
  return total;
}

/** Shortest distance from `point` to the segment `a`→`b`. */
export function distanceToSegment(point: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return distance(point, a);
  // Project onto the segment, clamped to its ends.
  let t = ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy));
}

/** Shortest distance from `point` to anywhere on `polyline`. */
export function distanceToPolyline(point: Point, polyline: Polyline): number {
  if (polyline.length === 0) return Number.POSITIVE_INFINITY;
  if (polyline.length === 1) return distance(point, polyline[0]);
  let best = Number.POSITIVE_INFINITY;
  for (let i = 1; i < polyline.length; i += 1) {
    const segmentDistance = distanceToSegment(point, polyline[i - 1], polyline[i]);
    if (segmentDistance < best) best = segmentDistance;
  }
  return best;
}

/**
 * Resamples a polyline into exactly `count` points spaced evenly along its
 * arc length. Comparing two strokes by arc-length-parameterised samples
 * removes the effect of drawing speed and of how many touch events the
 * platform happened to deliver.
 */
export function resample(polyline: Polyline, count: number): Point[] {
  if (polyline.length === 0) return [];
  if (polyline.length === 1) {
    return Array.from({ length: count }, () => ({ ...polyline[0] }));
  }
  const total = polylineLength(polyline);
  if (total === 0) {
    return Array.from({ length: count }, () => ({ ...polyline[0] }));
  }

  const step = total / (count - 1);
  const result: Point[] = [{ ...polyline[0] }];
  let travelled = 0;
  let segmentStart = 0;
  let carry = 0;

  for (let i = 1; i < count - 1; i += 1) {
    const target = step * i;
    while (segmentStart < polyline.length - 1) {
      const a = polyline[segmentStart];
      const b = polyline[segmentStart + 1];
      const segmentLength = distance(a, b);
      if (travelled + segmentLength - carry >= target) {
        const remaining = target - (travelled - carry);
        const ratio = segmentLength === 0 ? 0 : remaining / segmentLength;
        result.push({
          x: a.x + (b.x - a.x) * ratio,
          y: a.y + (b.y - a.y) * ratio,
        });
        break;
      }
      travelled += segmentLength;
      segmentStart += 1;
    }
    // A degenerate polyline (all points identical) can exhaust the segments.
    if (result.length === i) result.push({ ...polyline[polyline.length - 1] });
  }

  result.push({ ...polyline[polyline.length - 1] });
  return result;
}

/** Axis-aligned bounds; used for stroke-relative tolerances and centring. */
export function bounds(polyline: Polyline) {
  if (polyline.length === 0) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of polyline) {
    if (point.x < minX) minX = point.x;
    if (point.y < minY) minY = point.y;
    if (point.x > maxX) maxX = point.x;
    if (point.y > maxY) maxY = point.y;
  }
  return { minX, minY, maxX, maxY };
}

/** Length of the diagonal of the stroke's bounding box. */
export function extent(polyline: Polyline): number {
  const box = bounds(polyline);
  return Math.hypot(box.maxX - box.minX, box.maxY - box.minY);
}

/** Unit chord from the first sample to the last, or null for a dot. */
export function chordDirection(polyline: Polyline): Point | null {
  if (polyline.length < 2) return null;
  const start = polyline[0];
  const end = polyline[polyline.length - 1];
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const magnitude = Math.hypot(dx, dy);
  if (magnitude < 1e-6) return null;
  return { x: dx / magnitude, y: dy / magnitude };
}

/** Cosine similarity of two unit chords, in [−1, 1]. */
export function directionCosine(a: Polyline, b: Polyline): number | null {
  const chordA = chordDirection(a);
  const chordB = chordDirection(b);
  if (!chordA || !chordB) return null;
  const dot = chordA.x * chordB.x + chordA.y * chordB.y;
  return Math.max(-1, Math.min(1, dot));
}

/**
 * Mean distance from every point of `from` to the polyline `to`. Resamples
 * first so a 400-sample finger trace cannot outvote a 4-point reference.
 */
export function meanDistanceToPolyline(
  from: Polyline,
  to: Polyline,
  samples = 24,
): number {
  const sampled = resample(from, samples);
  if (sampled.length === 0) return Number.POSITIVE_INFINITY;
  let total = 0;
  for (const point of sampled) total += distanceToPolyline(point, to);
  return total / sampled.length;
}

/** Symmetric chamfer distance: neither stroke can hide by being tiny. */
export function chamferDistance(a: Polyline, b: Polyline, samples = 24): number {
  return (meanDistanceToPolyline(a, b, samples) + meanDistanceToPolyline(b, a, samples)) / 2;
}

export function isReversed(a: Polyline, b: Polyline): boolean {
  const cosine = directionCosine(a, b);
  return cosine !== null && cosine <= REVERSED_COSINE;
}
