import { useMemo, useRef } from 'react';
import { PanResponder, Platform, StyleSheet, View } from 'react-native';
import { G, Line, Path, Polyline, Svg } from './svg.ts';
import type { Point, Polyline as PolylineType } from './geometry.ts';
import { polylineLength, REFERENCE_UNITS } from './geometry.ts';
import type { WritingGrade } from './gradeTrace.ts';

export interface StrokeInk {
  points: Point[];
  /** Reference stroke index this ink was matched to, once graded. */
  matchedIndex?: number;
  /** 0–100 for the matched reference stroke, once graded. */
  score?: number;
}

/**
 * A stroke being demonstrated before the learner writes.
 *
 * `progress` runs 0→1 and reveals the stroke from its start point, the way a
 * teacher's hand would move. Values above 1 are clamped, so a caller that
 * overshoots on a slow frame cannot overdraw.
 */
export interface StrokeDemo {
  strokeIndex: number;
  progress: number;
}

export interface WritingCanvasProps {
  /** Square edge length in pixels. */
  size: number;
  /** Reference medians in 1024-unit space, drawn as the trace template. */
  template: readonly PolylineType[];
  strokes: StrokeInk[];
  onStrokeStart: (point: Point) => void;
  onStrokeMove: (point: Point) => void;
  onStrokeEnd: () => void;
  /** Omit to hide the grid (cleaner for the result screen). */
  showGrid?: boolean;
  /** When set, each drawn stroke is tinted by its score instead of the ink colour. */
  grade?: WritingGrade | null;
  /** The stroke currently being drawn is not yet in `strokes`. */
  activeStroke?: Point[] | null;
  /**
   * Rendered under the template. Used for the "start here" ring on the next
   * stroke to trace.
   */
  highlight?: { strokeIndex: number; ringAtStart?: boolean } | null;
  interactive?: boolean;
  /**
   * Stroke-by-stroke demonstration. While set, the template is hidden and only
   * the strokes already demonstrated are drawn, so the learner watches the
   * character being built rather than seeing it finished.
   */
  demo?: { revealed: number; active: StrokeDemo | null } | null;
}

/** Grid colour that reads on white without competing with the template. */
const GRID = '#D8E4F2';
/** The square's edge: with no template in it, the learner still has to see where to write. */
const EDGE = '#B4C6DB';
const CORNER = 24;
const TEMPLATE = '#C6D6E8';
const HIGHLIGHT = '#5AA9F0';
/** Strokes already finished in a demonstration: solid, but calm. */
const DEMO_DONE = '#8FA8C4';
const INK = '#344356';

/**
 * Returns the first `progress` (0–1) of a stroke's length.
 *
 * Revealing by arc length rather than by point index matters because median
 * points are unevenly spaced: index-based reveal makes some strokes snap to
 * done in two frames while others crawl.
 */
function truncatedPoints(stroke: PolylineType, progress: number): Point[] {
  if (progress >= 1) return [...stroke];
  if (progress <= 0 || stroke.length < 2) return [];
  const target = polylineLength(stroke) * progress;
  const out: Point[] = [stroke[0]];
  let travelled = 0;
  for (let i = 1; i < stroke.length; i += 1) {
    const a = stroke[i - 1];
    const b = stroke[i];
    const segment = Math.hypot(b.x - a.x, b.y - a.y);
    if (travelled + segment >= target) {
      const ratio = segment === 0 ? 0 : (target - travelled) / segment;
      out.push({ x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio });
      return out;
    }
    travelled += segment;
    out.push(b);
  }
  return out;
}

/**
 * Tints one learner stroke by score: green for a clean stroke, amber for
 * "nearly", coral for "look again". Deliberately not a continuous gradient —
 * a learner needs three states they can name, not a colour ramp.
 */
export function strokeColor(score: number | undefined): string {
  if (score === undefined) return INK;
  if (score >= 80) return '#3FA96B';
  if (score >= 55) return '#E0A02E';
  return '#E2654F';
}

export function WritingCanvas({
  size,
  template,
  strokes,
  onStrokeStart,
  onStrokeMove,
  onStrokeEnd,
  showGrid = true,
  grade = null,
  activeStroke = null,
  highlight = null,
  interactive = true,
  demo = null,
}: WritingCanvasProps) {
  // PanResponder holds the latest callbacks in refs, so it must never be
  // recreated mid-gesture or the in-flight stroke is lost.
  const handlers = useRef({ onStrokeStart, onStrokeMove, onStrokeEnd, interactive });
  handlers.current = { onStrokeStart, onStrokeMove, onStrokeEnd, interactive };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => handlers.current.interactive,
        onMoveShouldSetPanResponder: () => handlers.current.interactive,
        // A second finger must not start a new stroke mid-draw.
        onStartShouldSetPanResponderCapture: () => handlers.current.interactive,
        onPanResponderGrant: (event) => {
          const { locationX, locationY } = event.nativeEvent;
          handlers.current.onStrokeStart({ x: locationX, y: locationY });
        },
        onPanResponderMove: (event) => {
          const { locationX, locationY } = event.nativeEvent;
          handlers.current.onStrokeMove({ x: locationX, y: locationY });
        },
        onPanResponderRelease: () => handlers.current.onStrokeEnd(),
        onPanResponderTerminate: () => handlers.current.onStrokeEnd(),
        onPanResponderTerminationRequest: () => false,
      }),
    [],
  );

  const scale = size / REFERENCE_UNITS;
  const gridSize = size / 2;
  const ringStroke = template[highlight?.strokeIndex ?? -1]?.[0];

  return (
    <View style={[styles.frame, { width: size, height: size }]} {...responder.panHandlers}>
      <Svg width={size} height={size}>
        {showGrid ? (
          <G>
            {/* 米字格: the guides a Chinese exercise book gives a learner. */}
            <Line x1={gridSize} y1={0} x2={gridSize} y2={size} stroke={GRID} strokeWidth={1} strokeDasharray="6 8" />
            <Line x1={0} y1={gridSize} x2={size} y2={gridSize} stroke={GRID} strokeWidth={1} strokeDasharray="6 8" />
            <Line x1={0} y1={0} x2={size} y2={size} stroke={GRID} strokeWidth={0.75} strokeDasharray="3 10" opacity={0.6} />
            <Line x1={size} y1={0} x2={0} y2={size} stroke={GRID} strokeWidth={0.75} strokeDasharray="3 10" opacity={0.6} />
          </G>
        ) : null}

        {showGrid ? <Path d={edgePath(size)} fill="none" stroke={EDGE} strokeWidth={2} /> : null}

        {/* Template: each median drawn as a thick round-capped line, which is
            exactly the shape a tracing guide should have.
            During a demonstration the finished template is withheld — showing
            it would give away the answer before the learner has watched. */}
        {demo
          ? template.map((stroke, index) => {
              if (index >= demo.revealed) return null;
              const isActive = demo.active?.strokeIndex === index;
              const points = isActive
                ? truncatedPoints(stroke, Math.min(1, Math.max(0, demo.active!.progress)))
                : stroke;
              if (points.length < 2) return null;
              return (
                <Polyline
                  key={`demo-${index}`}
                  points={points.map((point) => point.x * scale + ',' + point.y * scale).join(' ')}
                  fill="none"
                  stroke={isActive ? HIGHLIGHT : DEMO_DONE}
                  strokeWidth={Math.max(10, size * 0.062)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })
          : template.map((stroke, index) => (
              <Polyline
                key={`template-${index}`}
                points={stroke.map((point) => point.x * scale + ',' + point.y * scale).join(' ')}
                fill="none"
                stroke={highlight?.strokeIndex === index ? HIGHLIGHT : TEMPLATE}
                strokeWidth={Math.max(10, size * 0.062)}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={highlight && highlight.strokeIndex !== index ? 0.45 : 1}
              />
            ))}

        {!demo && highlight?.ringAtStart && ringStroke ? (
          <Path
            d={ringPath(
              ringStroke.x * scale,
              ringStroke.y * scale,
              Math.max(14, size * 0.075),
            )}
            fill="none"
            stroke={HIGHLIGHT}
            strokeWidth={3}
            opacity={0.85}
          />
        ) : null}

        {/* Learner ink goes on top of the template. */}
        {strokes.map((stroke, index) => {
          const scored = grade?.strokes.find((entry) => entry.index === stroke.matchedIndex);
          return (
            <Polyline
              key={`ink-${index}`}
              points={stroke.points.map((point) => point.x + ',' + point.y).join(' ')}
              fill="none"
              stroke={strokeColor(stroke.matchedIndex === undefined ? undefined : scored?.score)}
              strokeWidth={Math.max(7, size * 0.032)}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          );
        })}

        {activeStroke && activeStroke.length > 1 ? (
          <Polyline
            points={activeStroke.map((point) => point.x + ',' + point.y).join(' ')}
            fill="none"
            stroke={INK}
            strokeWidth={Math.max(7, size * 0.032)}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.9}
          />
        ) : null}
      </Svg>
    </View>
  );
}

// Just inside the frame, so its rounded corners do not clip the line.
function edgePath(size: number): string {
  const r = CORNER - 1;
  const side = size - 2 - r * 2;
  return `M ${1 + r} 1 h ${side} a ${r} ${r} 0 0 1 ${r} ${r} v ${side} a ${r} ${r} 0 0 1 ${-r} ${r} h ${-side} a ${r} ${r} 0 0 1 ${-r} ${-r} v ${-side} a ${r} ${r} 0 0 1 ${r} ${-r} Z`;
}

function ringPath(cx: number, cy: number, radius: number): string {
  // A ring drawn as two arcs; a Circle would be simpler but the highlight is
  // sometimes shown over the template and needs its own stroke weight.
  const r = radius;
  return [
    `M ${cx - r} ${cy}`,
    `a ${r} ${r} 0 1 0 ${r * 2} 0`,
    `a ${r} ${r} 0 1 0 ${-r * 2} 0`,
  ].join(' ');
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: '#FFFFFF',
    borderRadius: CORNER,
    overflow: 'hidden',
    // On the web a finger drawing on the page must not scroll or select it.
    ...(Platform.OS === 'web' ? ({ touchAction: 'none', userSelect: 'none' } as object) : null),
  },
});
