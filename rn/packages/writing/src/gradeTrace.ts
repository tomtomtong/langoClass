/**
 * Offline stroke grading for tracing exercises.
 *
 * A "trace" attempt is graded without any recognition model:
 *
 *  1. The learner's drawing is mapped from canvas pixels into the 1024-unit
 *     reference square the character data is authored in.
 *  2. Their pen strokes are matched to the reference strokes in order.
 *  3. Each pair is compared on four independent geometric signals.
 *
 * Recognition is deliberately out of scope: the learner is tracing a template,
 * so "did they follow the strokes that are there" is answerable from geometry
 * alone, offline, in a few milliseconds, with no per-call cost.
 */

import {
  chamferDistance,
  distance,
  extent,
  isReversed,
  polylineLength,
  REFERENCE_UNITS,
  resample,
  type Point,
  type Polyline,
} from './geometry.ts';

/** One stroke of the reference character, in reference units. */
export type ReferenceStroke = Polyline;

export interface StrokeComparison {
  /** Position in the character's canonical stroke order. */
  index: number;
  /** 0–100. */
  score: number;
  /** Distance from the learner's stroke start to the reference start, in units. */
  startError: number;
  endError: number;
  /**
   * Which signal dragged the score down, if any — drives the hint copy and the
   * per-stroke heat colour. `null` when the stroke was traced cleanly.
   */
  problem: StrokeProblem | null;
}

export type StrokeProblem =
  | 'start_position'
  | 'end_position'
  | 'direction'
  | 'shape'
  | 'reversed'
  | 'too_small'
  | 'missing'
  | 'extra'
  | 'out_of_order'
  | 'weak_stroke';

export interface WritingGrade {
  /** 0–100, the number the result card shows and the backend stores. */
  overall: number;
  strokes: StrokeComparison[];
  /** Learner drew more strokes than the character has. */
  extraStrokes: number;
  /** Reference strokes the learner never reached. */
  missingStrokes: number;
  /** Reference stroke count — 16 for 學. */
  strokeCount: number;
  /**
   * How many reference strokes were drawn in the wrong slot. Counted
   * separately from geometry because order is its own teaching objective.
   */
  orderViolations: number;
  /**
   * Everything the learner needs to act on, worst first. Empty means a clean
   * pass; the UI treats an empty list as "no hints to give".
   */
  problems: StrokeProblem[];
}

export interface GradeOptions {
  /** Canvas edge length in pixels; strokes are scaled by `REFERENCE_UNITS / canvasSize`. */
  canvasSize: number;
  /**
   * Horizontal/vertical offset of the character square inside the canvas, in
   * pixels. Zero when the canvas is exactly the drawing square.
   */
  offsetX?: number;
  offsetY?: number;
  /**
   * Extra slack in reference units. Kids' finger tracing is coarse, and a
   * tolerance that is too tight turns practice into a punishment.
   */
  slack?: number;
}

/** Per-signal tolerance, in reference units, at the default slack. */
const TOLERANCE = {
  /**
   * Start/end point distance.
   *
   * Calibrated against 3,814 recorded human strokes (HanziGuide fixture):
   * p50 = 45/60, p90 = 87/144, p99 = 182/231. Setting this at p99 would give
   * full marks to handwriting that visibly misses, so the scale sits near p90
   * and the falloff below does the discriminating.
   */
  endpoint: 105,
  /**
   * Mean symmetric chamfer distance across the whole stroke.
   * Recorded human p50 = 44, p90 = 90, p99 = 226.
   */
  shape: 78,
  /** Stroke length ratio, learner ÷ reference, outside [1/r, r] penalised. */
  lengthRatio: 1.9,
  /** A stroke shorter than this fraction of the reference is "too small". */
  minLengthRatio: 0.45,
} as const;

const WEIGHT = {
  start: 0.22,
  end: 0.22,
  shape: 0.36,
  length: 0.2,
} as const;

/** Below this, a stroke is treated as a stray tap rather than an attempt. */
const MIN_STROKE_UNITS = 28;

/**
 * A character has one canonical stroke order, and order is part of what the
 * learner is being taught. So reference stroke *n* is expected to be the
 * learner's *n*-th stroke.
 *
 * The whole character is matched at once, and another order is accepted only
 * when it fits clearly better than the order drawn. That records an order
 * violation, which is charged separately: without the charge, tracing 三
 * bottom-to-top would match perfectly by geometry and score 100.
 *
 * Matching one stroke at a time told correct writers their order was wrong:
 * neighbouring strokes can be near-copies (the slanting strokes of 家), and a
 * finger a little off target fits the next one better than its own.
 */
export function gradeTrace(
  referenceStrokes: readonly ReferenceStroke[],
  learnerStrokes: readonly Polyline[],
  options: GradeOptions,
): WritingGrade {
  const scale = REFERENCE_UNITS / Math.max(1, options.canvasSize);
  const offsetX = options.offsetX ?? 0;
  const offsetY = options.offsetY ?? 0;
  const slack = options.slack ?? 1;

  const mapped = learnerStrokes
    .map((stroke) =>
      stroke.map((point) => ({
        x: (point.x - offsetX) * scale,
        y: (point.y - offsetY) * scale,
      })),
    )
    // Drop taps and the accidental 1-pixel flicks a palm produces.
    .filter((stroke) => stroke.length > 0 && polylineLength(stroke) >= MIN_STROKE_UNITS);

  const comparisons: StrokeComparison[] = [];
  const used = new Set<number>();
  let orderViolations = 0;
  const matches = matchStrokes(referenceStrokes, mapped, slack);

  for (let index = 0; index < referenceStrokes.length; index += 1) {
    const reference = referenceStrokes[index];
    const chosen = matches[index];
    if (chosen === -1) {
      comparisons.push({
        index,
        score: 0,
        startError: Number.POSITIVE_INFINITY,
        endError: Number.POSITIVE_INFINITY,
        problem: 'missing',
      });
      continue;
    }
    if (chosen !== index) orderViolations += 1;

    used.add(chosen);
    const learner = mapped[chosen];
    const detail = describePair(reference, learner, slack);
    comparisons.push({
      index,
      ...detail,
      score: Math.round(scorePair(reference, learner, slack)),
    });
  }

  const extraStrokes = mapped.length - used.size;
  const missingStrokes = comparisons.filter((stroke) => stroke.problem === 'missing').length;

  const traced = comparisons.filter((stroke) => stroke.problem !== 'missing');
  const meanStrokeScore = traced.length
    ? traced.reduce((sum, stroke) => sum + stroke.score, 0) / traced.length
    : 0;
  const coverage = comparisons.length === 0 ? 0 : traced.length / comparisons.length;
  const extraPenalty = Math.min(1, extraStrokes * 0.08);

  // Cap the order penalty: order is worth roughly a letter grade, not the whole
  // exercise. A learner who draws the right strokes in a slightly wrong
  // sequence should still see that they can write the character.
  const orderPenalty = comparisons.length
    ? Math.min(MAX_ORDER_PENALTY, (orderViolations / comparisons.length) * ORDER_PENALTY_SCALE)
    : 0;

  const raw = meanStrokeScore * coverage * (1 - orderPenalty) * (1 - extraPenalty);

  /**
   * One badly missed stroke caps the whole character.
   *
   * Averaging alone punishes the same mistake 16× harder on 一 (1 stroke) than
   * on 學 (16 strokes): a single wrong stroke costs −83 on 一 but only −5 on
   * 學, so a 16-stroke character could score 95 while clearly containing a
   * stroke the learner cannot write. Capping keeps the total honest without
   * making long characters brutal — the score still reflects the other 15
   * strokes, it just cannot claim a pass while one stroke is genuinely wrong.
   */
  const worstStroke = traced.length
    ? Math.min(...traced.map((stroke) => stroke.score))
    : 0;
  const capped = worstStroke < WEAK_STROKE_SCORE ? Math.min(raw, WEAK_STROKE_CAP) : raw;

  const overall = capped;

  const problems: StrokeProblem[] = [];
  // Surfaced only when the cap actually bit, and first, because it is the
  // reason the score was capped — the learner needs to know that before any
  // generic shape complaint.
  if (worstStroke < WEAK_STROKE_SCORE) problems.push('weak_stroke');
  if (orderViolations > 0) problems.push('out_of_order');
  for (const stroke of comparisons) {
    if (stroke.problem && !problems.includes(stroke.problem)) problems.push(stroke.problem);
  }
  if (extraStrokes > 0 && !problems.includes('extra')) problems.push('extra');

  return {
    overall: Math.max(0, Math.min(100, Math.round(overall))),
    strokes: comparisons,
    extraStrokes: Math.max(0, extraStrokes),
    missingStrokes,
    strokeCount: referenceStrokes.length,
    orderViolations,
    problems,
  };
}

/** Points each stroke moved out of its slot must gain, on average, to be matched elsewhere. */
const SUBSTITUTE_MARGIN = 24;

/**
 * For each reference stroke, the learner stroke that goes with it, or -1 when
 * there are not enough strokes. Picks the one-to-one pairing with the highest
 * total score (Hungarian algorithm), where staying in slot earns the margin.
 */
function matchStrokes(
  references: readonly ReferenceStroke[],
  learners: readonly Polyline[],
  slack: number,
): number[] {
  const size = Math.max(references.length, learners.length);
  const cost = Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_, column) => {
      if (row >= references.length || column >= learners.length) return 0;
      const bonus = row === column ? SUBSTITUTE_MARGIN : 0;
      return -(scorePair(references[row], learners[column], slack) + bonus);
    }),
  );
  // Rows and columns are numbered from 1; 0 stands for "none yet".
  const rowPotential = new Array<number>(size + 1).fill(0);
  const columnPotential = new Array<number>(size + 1).fill(0);
  const rowOfColumn = new Array<number>(size + 1).fill(0);
  const cameFrom = new Array<number>(size + 1).fill(0);
  for (let row = 1; row <= size; row += 1) {
    rowOfColumn[0] = row;
    let column = 0;
    const slackness = new Array<number>(size + 1).fill(Infinity);
    const visited = new Array<boolean>(size + 1).fill(false);
    do {
      visited[column] = true;
      const current = rowOfColumn[column];
      let step = Infinity;
      let next = 0;
      for (let j = 1; j <= size; j += 1) {
        if (visited[j]) continue;
        const reduced = cost[current - 1][j - 1] - rowPotential[current] - columnPotential[j];
        if (reduced < slackness[j]) {
          slackness[j] = reduced;
          cameFrom[j] = column;
        }
        if (slackness[j] < step) {
          step = slackness[j];
          next = j;
        }
      }
      for (let j = 0; j <= size; j += 1) {
        if (visited[j]) {
          rowPotential[rowOfColumn[j]] += step;
          columnPotential[j] -= step;
        } else {
          slackness[j] -= step;
        }
      }
      column = next;
    } while (rowOfColumn[column] !== 0);
    while (column !== 0) {
      rowOfColumn[column] = rowOfColumn[cameFrom[column]];
      column = cameFrom[column];
    }
  }
  const matches = new Array<number>(references.length).fill(-1);
  for (let column = 1; column <= learners.length; column += 1) {
    const row = rowOfColumn[column] - 1;
    if (row < references.length) matches[row] = column - 1;
  }
  return matches;
}

const MAX_ORDER_PENALTY = 0.4;
const ORDER_PENALTY_SCALE = 0.9;

/**
 * A stroke scoring below this is "wrong", not "rough": the character cannot
 * pass no matter how good the others were.
 */
const WEAK_STROKE_SCORE = 50;
/** Ceiling applied when a weak stroke exists. Sits just under the 70 pass mark. */
const WEAK_STROKE_CAP = 69;

function describePair(
  reference: ReferenceStroke,
  learner: Polyline,
  slack: number,
): Omit<StrokeComparison, 'index' | 'score'> {
  const referenceStart = reference[0];
  const referenceEnd = reference[reference.length - 1];
  const learnerStart = learner[0];
  const learnerEnd = learner[learner.length - 1];

  // Compare against whichever orientation fits, so we can report "reversed"
  // as a distinct, teachable mistake rather than a generic shape failure.
  const reversed = isReversed(learner, reference);
  const startError = reversed
    ? distance(learnerEnd, referenceStart)
    : distance(learnerStart, referenceStart);
  const endError = reversed
    ? distance(learnerStart, referenceEnd)
    : distance(learnerEnd, referenceEnd);

  const referenceLength = polylineLength(reference) || extent(reference) || 1;
  const learnerLength = polylineLength(learner);
  const lengthRatio = learnerLength / referenceLength;

  const shapeError = chamferDistance(learner, reference);
  const shapeTolerance = TOLERANCE.shape * slack;

  let problem: StrokeProblem | null = null;
  if (lengthRatio < TOLERANCE.minLengthRatio) {
    problem = 'too_small';
  } else if (reversed) {
    problem = 'reversed';
  } else if (shapeError > shapeTolerance * 1.6) {
    problem = 'shape';
  } else if (startError > TOLERANCE.endpoint * slack * 1.5) {
    problem = 'start_position';
  } else if (endError > TOLERANCE.endpoint * slack * 1.5) {
    problem = 'end_position';
  }

  return { startError, endError, problem };
}

/** 0–100 for one reference/learner stroke pair. Never negative. */
export function scorePair(
  reference: ReferenceStroke,
  learner: Polyline,
  slack = 1,
): number {
  if (learner.length === 0) return 0;

  const reversed = isReversed(learner, reference);
  const referenceStart = reference[0];
  const referenceEnd = reference[reference.length - 1];
  const learnerStart = learner[0];
  const learnerEnd = learner[learner.length - 1];

  const startError = reversed
    ? distance(learnerEnd, referenceStart)
    : distance(learnerStart, referenceStart);
  const endError = reversed
    ? distance(learnerStart, referenceEnd)
    : distance(learnerEnd, referenceEnd);

  const referenceLength = polylineLength(reference) || extent(reference) || 1;
  const lengthRatio = polylineLength(learner) / referenceLength;

  // A stroke drawn backwards fails outright; there is no partial credit for
  // producing the right shape in the wrong direction.
  const directionFactor = reversed ? 0.15 : 1;

  const startScore = decay(startError, TOLERANCE.endpoint * slack);
  const endScore = decay(endError, TOLERANCE.endpoint * slack);
  const shapeScore = decay(chamferDistance(learner, reference), TOLERANCE.shape * slack);
  const lengthScore = decay(
    Math.abs(Math.log(Math.max(1e-3, lengthRatio))),
    Math.log(TOLERANCE.lengthRatio),
  );

  const weighted =
    startScore * WEIGHT.start +
    endScore * WEIGHT.end +
    shapeScore * WEIGHT.shape +
    lengthScore * WEIGHT.length;

  return Math.max(0, Math.min(100, weighted * 100 * directionFactor));
}

/**
 * Maps an error distance to 0–1 credit: full credit well inside tolerance,
 * falling off smoothly to zero at twice the tolerance. A hard threshold would
 * make the score jump wildly between two nearly identical attempts.
 */
/**
 * Maps an error distance to 0–1 credit.
 *
 * Exponential rather than a flat-then-smoothstep ramp. The old ramp gave FULL
 * credit out to 35% of tolerance, which — measured against real handwriting —
 * meant an 87-unit start error (p90 of ordinary humans) scored 100. Exponential
 * decay starts losing points immediately, so the score actually ranks one
 * attempt against another instead of saturating at 100.
 *
 * `errorScale` is where credit reaches 1/e (≈37%). Chosen so that typical,
 * tidy handwriting lands in the 85–95 band and a visibly-off stroke lands
 * under 70, leaving the middle of the scale meaningful.
 */
function decay(error: number, errorScale: number): number {
  if (!Number.isFinite(error)) return 0;
  const ratio = Math.max(0, error) / Math.max(1, errorScale);
  return Math.exp(-ratio * ratio * 1.35);
}

/**
 * Where the learner's pen first left the reference path, in reference units.
 * Used to place the "start here" ring on the template.
 */
export function firstDivergence(
  reference: ReferenceStroke,
  learner: Polyline,
  slack = 1,
): Point | null {
  const samples = resample(learner, 32);
  const tolerance = TOLERANCE.shape * 2 * slack;
  for (const point of samples) {
    let nearest = Number.POSITIVE_INFINITY;
    for (let i = 1; i < reference.length; i += 1) {
      const a = reference[i - 1];
      const b = reference[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const lengthSquared = dx * dx + dy * dy;
      let t = lengthSquared === 0 ? 0 : ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared;
      t = Math.max(0, Math.min(1, t));
      const candidate = Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy));
      if (candidate < nearest) nearest = candidate;
    }
    if (nearest > tolerance) return point;
  }
  return null;
}
