// The big screen while an exercise runs, in the standard look: a dark purple stage (the same purple
// as the "start class" card on Home), a cream board with the question, and one row at the bottom with
// Dashboard on the left, what the class is doing in the middle and the next step on the right, in
// gold. Everything the exercise screens share is here; each screen adds its own picture of the class
// (answer tiles, the buzz clock, the answers coming in, the podium).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Image, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";
import { studentInitials } from "@lango/core";
import { C, DrainRing, RoomBar, STAGE_W, Stage, T, TommySprite } from "./kit.tsx";
import { Enter, prefersReducedMotion } from "./Impact.tsx";
import { web } from "./css.ts";

// Where things go on the 1920 x 1080 stage.
export const SHOW = { left: 100, top: 126, width: 1720, bottom: 916, foot: 944 } as const;
// The 16:9 screen of slides, video and lectures.
export const SCREEN = { left: 258, top: 126, width: 1404, height: 790 } as const;
export const CREAM = "#FFFDF8";
export const GOLD = "#FECA57";
export const SHADOW = web({ boxShadow: "0 2px 6px rgba(20,10,50,0.25), 0 26px 60px rgba(20,10,50,0.38)" });

export type ShowFact = { value: string; label: string };
export function ShowStage({ title, points, facts = [], step, steps, onBack, home, status, actions, children }: {
  title: string;
  points?: string;
  facts?: ShowFact[];
  // Question `step` of `steps`.
  step?: number;
  steps?: number;
  onBack?: (() => void) | null;
  home?: ReactNode;
  status?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Stage backdrop={<Lights />} onBack={onBack}>
      <View style={s.head} pointerEvents="none">
        <T size={54} color="#FFFFFF" lines={1} style={s.title} accessibilityRole="header">
          {title}
        </T>
        {!!steps && steps > 1 && steps <= 20 && <Steps step={step || 0} steps={steps} />}
        {!!points && (
          <T size={36} color={GOLD} lines={1}>
            {points}
          </T>
        )}
        {facts.map((fact) => (
          <View key={fact.label} style={s.fact}>
            <T size={40} color={GOLD}>
              {fact.value}
            </T>
            <T w={800} size={26} color="#FFFFFF">
              {fact.label}
            </T>
          </View>
        ))}
      </View>
      {children}
      <View style={s.foot} pointerEvents="box-none">
        {home}
        <View style={s.status} pointerEvents="box-none">
          {status}
        </View>
        <View style={s.actions} pointerEvents="box-none">
          {actions}
        </View>
      </View>
      <RoomBar />
    </Stage>
  );
}

// The stage light: rays standing up from under the bottom edge. They stay still; the class moves.
const RAYS = [-78, -56, -34, -12, 12, 34, 56, 78].map((deg) => {
  const at = (d: number) => `${960 + Math.sin((d * Math.PI) / 180) * 2200},${1240 - Math.cos((d * Math.PI) / 180) * 2200}`;
  return `M960,1240 L${at(deg - 5.5)} L${at(deg + 5.5)} Z`;
}).join(" ");
export function Lights() {
  const { width, height } = useWindowDimensions();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={["#8E2C92", "#5B2B93", "#2B1D62"]} locations={[0, 0.48, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Svg width={width} height={height} viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMax slice" style={StyleSheet.absoluteFill}>
        <Path d={RAYS} fill="#FFFFFF" opacity={0.055} />
      </Svg>
    </View>
  );
}

function Steps({ step, steps }: { step: number; steps: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
      {Array.from({ length: steps }, (_, i) => (
        <View key={i} style={{ width: i === step ? 44 : 16, height: 16, borderRadius: 8, backgroundColor: i <= step ? GOLD : "rgba(255,255,255,0.32)" }} />
      ))}
    </View>
  );
}

// ---- The cream board ----

export function Board({ height, top = SHOW.top, style, children }: { height: number; top?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <Enter style={[s.board, { top, height }, SHADOW, style]} from={{ y: 40, scale: 0.97 }} duration={560} ease="expo">
      {children}
    </Enter>
  );
}

// The biggest type that keeps `text` inside the box. Chinese and Japanese letters are as wide as they
// are tall, others about 0.56 of it.
const SIZES = [104, 92, 80, 70, 62, 54, 48, 42, 38, 35, 32, 30, 28, 26, 24];
export function fitText(text: string, width: number, height: number, max = 104): number {
  const wide = (ch: string) => (/[\u2E80-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\uFF00-\uFFEF\u3000-\u30FF]/.test(ch) ? 1.02 : /[A-Z0-9mwMW]/.test(ch) ? 0.68 : 0.56);
  for (const size of SIZES) {
    if (size > max) continue;
    let lines = 0;
    let fits = true;
    for (const line of String(text || "").split("\n")) {
      let x = 0;
      lines += 1;
      // A word moves to the next line whole; each Chinese letter is a word of its own.
      for (const word of line.match(/[\u2E80-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\uFF00-\uFFEF\u3000-\u30FF]|[^\s\u2E80-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\uFF00-\uFFEF\u3000-\u30FF]+\s*|\s+/g) || []) {
        const w = [...word].reduce((sum, ch) => sum + wide(ch), 0) * size;
        if (w > width) fits = false;
        if (x + w > width && x > 0) {
          lines += 1;
          x = 0;
        }
        x += w;
      }
    }
    if (fits && lines * size * 1.24 <= height) return size;
  }
  return SIZES[SIZES.length - 1];
}

// The question, its picture, and on the right the place for the clock (`side`), kept free so the
// words do not move when the clock comes.
const PAD = 56;
const SIDE = 212;
export function QuestionBoard({ text, image, height, side, top, max = 92, below, read, testID, children }: { text: string; image?: string; height: number; side?: ReactNode; top?: number; max?: number; below?: ReactNode; read?: number; testID?: string; children?: ReactNode }) {
  const inside = height - 72;
  const pictureW = image ? Math.min(560, Math.round((inside * 16) / 9)) : 0;
  const width = SHOW.width - PAD * 2 - (side === undefined ? 0 : SIDE + 44) - (image ? pictureW + 44 : 0);
  const size = fitText(text, width, inside - (below ? 64 : 0), max);
  return (
    <Board height={height} top={top}>
      <View style={s.boardRow}>
        <View style={{ width, gap: 16 }}>
          <T size={size} color={C.title} style={{ lineHeight: Math.round(size * 1.24), letterSpacing: -size * 0.01 }} testID={testID} accessibilityRole="header">
            {text}
          </T>
          {below}
        </View>
        {!!image && <Image source={{ uri: image }} style={{ width: pictureW, height: inside, borderRadius: 24, backgroundColor: "#F7EFFA" }} resizeMode="contain" accessibilityIgnoresInvertColors />}
        {side !== undefined && <View style={s.side}>{side}</View>}
      </View>
      {children}
      {read != null && <ReadBar share={read} />}
    </Board>
  );
}

// The time left to read the question, along the foot of the board.
function ReadBar({ share }: { share: number }) {
  const v = useGlide(Math.min(1, Math.max(0, share)), 1000, Easing.linear);
  return (
    <View style={s.read}>
      <Animated.View style={[s.readFill, { width: v.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />
    </View>
  );
}

// A value that runs to each new `to`.
export const GLIDE = Easing.bezier(0.22, 1, 0.36, 1);
export function useGlide(to: number, duration = 900, easing: (n: number) => number = GLIDE, delay = 0): Animated.Value {
  const v = useRef(new Animated.Value(prefersReducedMotion() ? to : 0)).current;
  useEffect(() => {
    if (prefersReducedMotion()) {
      v.setValue(to);
      return;
    }
    const run = Animated.timing(v, { toValue: to, duration, delay, easing, useNativeDriver: false });
    run.start();
    return () => run.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, v]);
  return v;
}

// A number that counts up to `value`.
export function CountUp({ value, size, color, delay = 0, text }: { value: number; size: number; color: string; delay?: number; text?: (n: number) => string }) {
  const v = useGlide(value, 900, Easing.out(Easing.cubic), delay);
  const [shown, setShown] = useState(prefersReducedMotion() ? value : 0);
  useEffect(() => {
    const id = v.addListener(({ value: n }) => setShown(Math.round(n)));
    return () => v.removeListener(id);
  }, [v]);
  return (
    <T size={size} color={color} lines={1} style={{ fontVariant: ["tabular-nums"], lineHeight: Math.round(size * 1.2) }}>
      {text ? text(shown) : shown}
    </T>
  );
}

// ---- Clocks ----

// The seconds left in a gold ring that empties; red for the last ones, which also beat.
export function Clock({ seconds, size = 200, urgent = 3, ink = C.title, face = "#FFFFFF" }: { seconds: number; size?: number; urgent?: number; ink?: string; face?: string }) {
  const beat = useRef(new Animated.Value(1)).current;
  const hot = seconds <= urgent && seconds > 0;
  useEffect(() => {
    if (!hot || prefersReducedMotion()) return;
    beat.setValue(1.1);
    Animated.spring(beat, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  }, [seconds, hot, beat]);
  const band = Math.round(size * 0.1);
  return (
    <Enter from={{ scale: 0.3 }} duration={480} ease="spring" testID="countdown">
      <Animated.View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: band, borderColor: hot ? "#E5484D" : "#F9A826", backgroundColor: face, alignItems: "center", justifyContent: "center", transform: [{ scale: beat }] }} accessibilityLiveRegion="polite">
        <DrainRing seconds={seconds} band={band} track="#F3E6CF" />
        <T size={size * 0.44} color={hot ? "#C22B33" : ink} style={{ lineHeight: size * 0.5, fontVariant: ["tabular-nums"] }}>
          {seconds}
        </T>
      </Animated.View>
    </Enter>
  );
}

// How many have answered: one seat each, filled as the answers come in.
export function Seats({ n, total, label, big }: { n: number; total: number; label: string; big?: boolean }) {
  const size = (total > 24 ? 20 : total > 14 ? 26 : 34) * (big ? 2 : 1);
  return (
    <View style={[s.seats, big && { flexDirection: "column", gap: 30 }]}>
      {total > 0 && total <= 40 && (
        <View style={[s.seatRow, { gap: size * 0.3 }, big && { maxWidth: 1240, justifyContent: "center" }]}>
          {Array.from({ length: total }, (_, i) => (
            <SeatDot key={i} on={i < n} size={size} />
          ))}
        </View>
      )}
      <T w={800} size={big ? 44 : 30} color="#FFFFFF" lines={1} accessibilityLiveRegion="polite">
        {label}
      </T>
    </View>
  );
}

function SeatDot({ on, size }: { on: boolean; size: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.36, borderWidth: 3, borderColor: "rgba(255,255,255,0.5)" }}>
      {on && (
        <Enter from={{ scale: 0.2 }} duration={420} ease="spring" style={{ position: "absolute", left: -3, top: -3, width: size, height: size, borderRadius: size * 0.36, backgroundColor: GOLD }} />
      )}
    </View>
  );
}

// ---- Uncle Tommy ----

// Uncle Tommy on the stage with a speech bubble. `talking` shows his voice as moving bars.
export function TommySays({ text, sub, width = 226, left, top, talking, live, testID }: { text: string; sub?: string; width?: number; left?: number; top: number; talking?: boolean; live?: boolean; testID?: string }) {
  return (
    <Enter style={[s.tommy, { top }, left == null ? { left: 0, right: 0, justifyContent: "center" } : { left }]} pointerEvents="none" from={{ y: 70 }} delay={140} duration={620} ease="back">
      <TommySprite width={width} />
      <View style={s.bubble}>
        <View style={s.bubbleTail} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 24 }}>
          {talking && <Wave color={C.primary} height={44} bars={5} />}
          <T size={44} color={C.title} style={{ lineHeight: 56, flexShrink: 1 }} testID={testID} {...(live ? { accessibilityLiveRegion: "polite" as const } : {})}>
            {text}
          </T>
        </View>
        {!!sub && (
          <T w={700} size={30} color={C.ink} style={{ lineHeight: 42 }}>
            {sub}
          </T>
        )}
      </View>
    </Enter>
  );
}

// A voice: bars rising and falling, one loop for all of them.
export function Wave({ color, height = 64, bars = 9 }: { color: string; height?: number; bars?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v]);
  const at = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1];
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: Math.max(6, height * 0.12), height }} accessible={false}>
      {Array.from({ length: bars }, (_, i) => {
        const scaleY = v.interpolate({ inputRange: at, outputRange: at.map((t) => 0.32 + 0.34 * (1 + Math.sin(2 * Math.PI * t + i * 1.7))) });
        return <Animated.View key={i} style={{ width: Math.max(7, height * 0.13), height, borderRadius: height, backgroundColor: color, transform: [{ scaleY }] }} />;
      })}
    </View>
  );
}

// ---- Students and verdicts ----

export function Face({ name, size, color = C.primaryDeep, ink = "#FFFFFF" }: { name: string; size: number; color?: string; ink?: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.36, backgroundColor: color, alignItems: "center", justifyContent: "center" }} accessible={false}>
      <T size={size * 0.38} color={ink} lines={1}>
        {studentInitials(name)}
      </T>
    </View>
  );
}

export type Verdict = "correct" | "partial" | "incorrect";
export const VERDICTS: Record<Verdict, { ink: string; soft: string }> = {
  correct: { ink: "#00706A", soft: "#D8F7F2" },
  partial: { ink: "#9A4B00", soft: "#FFEBC8" },
  incorrect: { ink: "#A82347", soft: "#FCE1E8" },
};
const MARKS: Record<Verdict, string> = {
  correct: "M7 12.4l3.4 3.4L17 9",
  partial: "M6.6 13.4c1.6-3 3.6-3 5.4-1.4s3.8 1.6 5.4-1.4",
  incorrect: "M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6",
};
export function VerdictMark({ verdict, size }: { verdict: Verdict; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <Circle cx={12} cy={12} r={11} fill={VERDICTS[verdict].ink} />
      <Path d={MARKS[verdict]} stroke="#FFFFFF" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

// The right answer, said in words.
export function RightAnswer({ text, testID }: { text: string; testID?: string }) {
  return (
    <Enter style={s.right} from={{ y: 18, scale: 0.9 }} duration={460} ease="back">
      <VerdictMark verdict="correct" size={44} />
      <T size={34} color={VERDICTS.correct.ink} lines={2} style={{ flexShrink: 1, lineHeight: 42 }} testID={testID}>
        {text}
      </T>
    </Enter>
  );
}

// One line of what is happening, in the middle of the bottom row.
export function StatusLine({ children, testID }: { children: string; testID?: string }) {
  return (
    <T w={800} size={32} color="#FFFFFF" lines={2} style={{ textAlign: "center", lineHeight: 42 }} accessibilityLiveRegion="polite" testID={testID}>
      {children}
    </T>
  );
}

const s = StyleSheet.create({
  head: { position: "absolute", left: SHOW.left, top: 24, height: 80, width: 1340, flexDirection: "row", alignItems: "center", gap: 32 },
  title: { letterSpacing: -0.8, lineHeight: 72, flexShrink: 1 },
  fact: { flexDirection: "row", alignItems: "baseline", gap: 10 },
  foot: { position: "absolute", left: SHOW.left, top: SHOW.foot, width: SHOW.width, height: 92, flexDirection: "row", alignItems: "center", gap: 32 },
  status: { flex: 1, alignItems: "center", justifyContent: "center" },
  actions: { flexDirection: "row", alignItems: "center", gap: 20 },
  board: { position: "absolute", left: SHOW.left, width: SHOW.width, borderRadius: 40, backgroundColor: CREAM, overflow: "hidden" },
  boardRow: { flex: 1, flexDirection: "row", alignItems: "center", gap: 44, paddingHorizontal: PAD },
  side: { width: SIDE, alignItems: "center", justifyContent: "center" },
  read: { position: "absolute", left: 0, right: 0, bottom: 0, height: 14, backgroundColor: "#F3E6CF" },
  readFill: { height: 14, backgroundColor: "#F9A826" },
  seats: { flexDirection: "row", alignItems: "center", gap: 24 },
  seatRow: { flexDirection: "row", flexWrap: "wrap", maxWidth: 560 },
  tommy: { position: "absolute", maxWidth: STAGE_W, flexDirection: "row", alignItems: "flex-start", gap: 26 },
  bubble: { marginTop: 46, maxWidth: 900, borderRadius: 32, backgroundColor: CREAM, paddingHorizontal: 40, paddingVertical: 26, gap: 6 },
  bubbleTail: { position: "absolute", left: -14, top: 44, width: 34, height: 34, borderRadius: 6, backgroundColor: CREAM, transform: [{ rotate: "45deg" }] },
  right: { flexDirection: "row", alignItems: "center", gap: 16, maxWidth: 1000, borderRadius: 999, backgroundColor: VERDICTS.correct.soft, paddingVertical: 14, paddingLeft: 18, paddingRight: 34 },
});
