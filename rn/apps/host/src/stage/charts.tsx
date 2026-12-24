// The small charts on the Home, Classes and Progress tabs. One colour does all the counting, so
// nothing is told by colour alone: a finished course has a tick, a student who missed a lesson has
// a hollow seat, and the lesson picked is the dark column.
import { forwardRef, useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, Path, type CircleProps } from "react-native-svg";
import { scoreCeiling, studentInitials } from "@lango/core";
import { C, T } from "./kit.tsx";
import { prefersReducedMotion } from "./Impact.tsx";
import { useArrived } from "../tabs/travel.tsx";
import { web } from "./css.ts";

const GLIDE = Easing.bezier(0.22, 1, 0.36, 1);
export const TINT = "rgba(161,38,142,0.13)";
const GRID = "#E5DFEA";

// A value that runs to `to` once the page has come to rest, and to each new value after that.
function useRun(to: number, duration = 900, delay = 0): Animated.Value {
  const v = useRef(new Animated.Value(prefersReducedMotion() ? to : 0)).current;
  useArrived(() => {
    const run = Animated.timing(v, { toValue: to, duration: prefersReducedMotion() ? 0 : duration, delay, easing: GLIDE, useNativeDriver: false });
    run.start();
    return () => run.stop();
  }, [to]);
  return v;
}

// A number that counts up with its chart.
function Count({ value, size, color, suffix = "" }: { value: Animated.Value; size: number; color: string; suffix?: string }) {
  const [shown, setShown] = useState(() => Math.round((value as any).__getValue()));
  useEffect(() => {
    const id = value.addListener(({ value: v }) => setShown(Math.round(v)));
    return () => value.removeListener(id);
  }, [value]);
  return (
    <T size={size} color={color} style={{ letterSpacing: -size * 0.03, lineHeight: size * 1.1 }}>
      {shown}
      <T size={size * 0.55} color={color}>
        {suffix}
      </T>
    </T>
  );
}

// Animated adds `collapsable`, which an SVG element on the web does not take.
const Arc = Animated.createAnimatedComponent(forwardRef<Circle, CircleProps & { collapsable?: boolean }>(({ collapsable: _, ...props }, ref) => <Circle ref={ref} {...props} />));
export function Ring({ percent, size, band, number, children, ink = C.title, color = C.primary, track = TINT, label }: { percent: number; size: number; band: number; number?: number; children?: ReactNode; ink?: string; color?: string; track?: string; label?: string }) {
  const v = useRun(percent);
  const r = (size - band) / 2;
  const round = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }} accessible accessibilityRole="image" accessibilityLabel={`${label ? `${label} ` : ""}${percent}%`}>
      <Svg width={size} height={size} style={[StyleSheet.absoluteFill, { transform: [{ rotate: "-90deg" }] }]}>
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={band} />
        {percent > 0 && (
          <Arc cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={band} strokeLinecap="round" strokeDasharray={`${round} ${round}`} strokeDashoffset={v.interpolate({ inputRange: [0, 100], outputRange: [round, 0] })} />
        )}
      </Svg>
      <Count value={v} size={number ?? size * 0.3} color={ink} suffix="%" />
      {children}
    </View>
  );
}

// A course's exercises, one block each, the finished ones filled. A long course gets a plain bar.
const PIPS_MAX = 40;
export function Pips({ done, total }: { done: number; total: number }) {
  const part = total ? Math.min(1, done / total) : 0;
  const v = useRun(part, 1000);
  const [width, setWidth] = useState(0);
  const pips = total > 0 && total <= PIPS_MAX ? total : 1;
  const row = (color: string) => (
    <View style={{ width, flexDirection: "row", gap: pips > 24 ? 3 : 5 }}>
      {Array.from({ length: pips }, (_, index) => (
        <View key={index} style={{ flex: 1, height: 16, borderRadius: 5, backgroundColor: color }} />
      ))}
    </View>
  );
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: 16 }}>
      {row(TINT)}
      <Animated.View style={{ position: "absolute", top: 0, left: 0, height: 16, overflow: "hidden", width: v.interpolate({ inputRange: [0, 1], outputRange: [0, width] }) }}>{row(C.primary)}</Animated.View>
    </View>
  );
}

// One column a lesson, oldest first. Pressing a column (or OK on a TV) picks that lesson.
export type ScoreColumn = { key: string; label: string; value: number; name: string };
export function ScoreColumns({ columns, picked, onPick, height }: { columns: ScoreColumn[]; picked: string; onPick: (key: string) => void; height: number }) {
  const top = scoreCeiling(columns.map((column) => column.value));
  const [hover, setHover] = useState("");
  return (
    <View style={{ height: height + 40, flexDirection: "row" }}>
      <View style={{ width: 60, height }} accessible={false}>
        {[top, top / 2, 0].map((tick, index) => (
          <T key={index} w={700} size={18} color={C.ink} style={{ position: "absolute", right: 14, top: (height * index) / 2 - 12, lineHeight: 24 }}>
            {tick}
          </T>
        ))}
      </View>
      <View style={{ flex: 1 }}>
        {[0, 1, 2].map((index) => (
          <View key={index} style={{ position: "absolute", left: 0, right: 0, top: (height * index) / 2, height: 1, backgroundColor: index === 2 ? "#BDB2C6" : GRID }} />
        ))}
        <View style={{ flexDirection: "row", height: height + 40, maxWidth: columns.length * 170 }}>
          {columns.map((column, index) => (
            <Column key={column.key} column={column} index={index} height={height} top={top} on={column.key === picked} named={column.key === picked || column.key === hover} onPick={() => onPick(column.key)} onHover={(inside) => setHover((prev) => (inside ? column.key : prev === column.key ? "" : prev))} />
          ))}
        </View>
      </View>
    </View>
  );
}

function Column({ column, index, height, top, on, named, onPick, onHover }: { column: ScoreColumn; index: number; height: number; top: number; on: boolean; named: boolean; onPick: () => void; onHover: (inside: boolean) => void }) {
  const size = Math.max(4, (Math.min(column.value, top) / top) * height);
  const v = useRun(size, 760, index * 45);
  return (
    <Pressable
      onPress={onPick}
      onHoverIn={() => onHover(true)}
      onHoverOut={() => onHover(false)}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={`${column.label} ${column.name} ${column.value}`}
      testID={`lesson-${column.key}`}
      style={({ focused, pressed }: any) => [s.slot, (focused || pressed) && s.slotFocus]}
    >
      <View style={{ height, justifyContent: "flex-end", alignItems: "center" }} pointerEvents="none">
        <T size={24} color={C.title} style={{ opacity: named ? 1 : 0, lineHeight: 30 }}>
          {column.value}
        </T>
        <Animated.View style={[s.column, { height: v, backgroundColor: on ? C.primary : named ? "#C77DBB" : "#DDB3D7" }]} />
      </View>
      <T w={on ? 900 : 700} size={18} color={on ? C.title : C.ink} lines={1} style={{ marginTop: 10, lineHeight: 24 }}>
        {column.label}
      </T>
    </Pressable>
  );
}

// A student's seat: filled came, hollow did not. `named` writes the whole name under it.
export function Seat({ name, absent, size = 52, label, named }: { name: string; absent?: boolean; size?: number; label?: string; named?: boolean }) {
  const seat = (
    <View style={[s.seat, { width: size, height: size, borderRadius: size * 0.36 }, absent ? s.seatEmpty : s.seatTaken]} accessible accessibilityLabel={label ?? name}>
      <T w={900} size={size * 0.36} color={absent ? C.ink : "#FFFFFF"}>
        {studentInitials(name)}
      </T>
    </View>
  );
  if (!named) return seat;
  return (
    <View style={{ width: 130, alignItems: "center", gap: 8 }}>
      {seat}
      <T w={800} size={18} color={C.inkStrong} lines={1} style={{ maxWidth: 130, lineHeight: 24 }}>
        {name}
      </T>
    </View>
  );
}

export function Tick({ size = 26 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={11} fill={C.teal} />
      <Path d="M7 12.4l3.4 3.4L17 9" stroke="#FFFFFF" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const s = StyleSheet.create({
  slot: { flex: 1, alignItems: "center", borderRadius: 14 },
  slotFocus: { backgroundColor: "rgba(116,60,155,0.08)" },
  column: { width: 34, borderTopLeftRadius: 6, borderTopRightRadius: 6, ...web({ transition: "background-color 180ms" }) },
  seat: { alignItems: "center", justifyContent: "center" },
  seatTaken: { backgroundColor: C.primaryDeep },
  seatEmpty: { backgroundColor: "transparent", borderWidth: 3, borderColor: "#A99BB6", borderStyle: "dashed" },
});
