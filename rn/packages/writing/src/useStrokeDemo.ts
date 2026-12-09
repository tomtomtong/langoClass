import { useCallback, useEffect, useRef, useState } from 'react';
import type { Polyline } from './geometry.ts';
import { polylineLength } from './geometry.ts';

/**
 * Drives the stroke-order demonstration.
 *
 * Before a learner traces a character they need to *see* it written. This plays
 * the strokes one at a time, revealing each along its length like a hand moving
 * across the page, then hands control back.
 *
 * Timing is derived from stroke length rather than fixed per stroke: a long
 * sweeping stroke gets longer on screen than a short dot, which is what makes
 * the animation readable. Lengths are normalised so the whole character lands
 * inside a comfortable total regardless of how many strokes it has.
 */
export interface DemoState {
  /** Number of strokes finished and permanently drawn. */
  revealed: number;
  /** The stroke currently being drawn, and how far along it is (0–1). */
  active: { strokeIndex: number; progress: number } | null;
  playing: boolean;
}

const MIN_STROKE_MS = 240;
const MAX_STROKE_MS = 900;
/** Gap between strokes so the order is legible rather than a blur. */
const STROKE_GAP_MS = 140;
const TOTAL_BUDGET_MS = 4200;

export function useStrokeDemo(strokes: readonly Polyline[]) {
  const [state, setState] = useState<DemoState>({ revealed: 0, active: null, playing: false });
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const cancelled = useRef(false);

  const stop = useCallback(() => {
    cancelled.current = true;
    if (timer.current !== null) {
      clearInterval(timer.current);
      timer.current = null;
    }
  }, []);

  const play = useCallback(() => {
    stop();
    cancelled.current = false;
    setState({ revealed: 0, active: null, playing: true });
    if (strokes.length === 0) {
      setState({ revealed: 0, active: null, playing: false });
      return;
    }

    // Scale every stroke by the same factor so the character's rhythm is
    // preserved while the total stays inside the budget.
    const lengths = strokes.map((stroke) => Math.max(1, polylineLength(stroke)));
    const total = lengths.reduce((sum, value) => sum + value, 0);
    const budget = Math.max(TOTAL_BUDGET_MS, strokes.length * (MIN_STROKE_MS + STROKE_GAP_MS));
    const durations = lengths.map((value) =>
      clamp((value / total) * budget, MIN_STROKE_MS, MAX_STROKE_MS),
    );

    // Progress is derived from wall-clock elapsed time on every tick, never
    // from a count of frames. An interval that fires late (background tab, a
    // busy main thread, a headless renderer with no compositor) therefore
    // still advances the animation correctly instead of freezing on stroke 1.
    const startedAt = now();
    let index = 0;
    let strokeStart = startedAt;

    const tick = () => {
      if (cancelled.current) return;
      const elapsed = now() - strokeStart;
      if (index >= strokes.length) {
        stop();
        setState({ revealed: strokes.length, active: null, playing: false });
        return;
      }
      const duration = durations[index] ?? MIN_STROKE_MS;

      if (elapsed < duration) {
        setState({
          revealed: index,
          active: { strokeIndex: index, progress: elapsed / duration },
          playing: true,
        });
      } else if (elapsed < duration + STROKE_GAP_MS) {
        // Hold the finished stroke for a beat before the next one starts.
        setState({ revealed: index + 1, active: null, playing: true });
      } else {
        index += 1;
        // Carry the overshoot into the next stroke so a late tick does not
        // stretch the whole animation.
        strokeStart += duration + STROKE_GAP_MS;
        if (index >= strokes.length) {
          stop();
          setState({ revealed: strokes.length, active: null, playing: false });
          return;
        }
        setState({ revealed: index, active: null, playing: true });
      }
    };

    // Run at ~40fps: enough for a smooth reveal, and cheap because every tick
    // only recomputes one interpolated point.
    tick();
    timer.current = setInterval(tick, 25);
  }, [stop, strokes]);

  useEffect(() => () => stop(), [stop]);

  const isDone = !state.playing && state.revealed >= strokes.length && strokes.length > 0;

  return { state, play, stop, isDone };
}

function now(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
