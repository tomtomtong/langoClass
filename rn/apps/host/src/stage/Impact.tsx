// Game-style press effects for the stage buttons, after the anime "sakuga" controls the user
// pointed to (https://sakuga-vfx.vercel.app/gallery/): the button squashes and springs back past
// its size, and a starburst, puffs of smoke and sparks pop out of it. Written here from scratch
// with React Native's Animated; with "reduce motion" on, nothing moves.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Circle, Line, Polygon } from "react-native-svg";

let reduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled()
  .then((on) => {
    reduceMotion = on;
  })
  .catch(() => {});
AccessibilityInfo.addEventListener?.("reduceMotionChanged", (on: boolean) => {
  reduceMotion = on;
});

export function prefersReducedMotion(): boolean {
  return reduceMotion;
}

// Squash on press, overshoot on release: scale the button with these. A "primary" button goes flat
// and wide while held and springs up tall past its size; on the hit (kick) it tips over a few
// degrees and rights itself. A "secondary" button only gives a little.
export type ImpactKind = "primary" | "secondary";
export function useSquash(kind: ImpactKind = "primary") {
  const x = useRef(new Animated.Value(1)).current;
  const y = useRef(new Animated.Value(1)).current;
  const tilt = useRef(new Animated.Value(0)).current;
  const low = kind === "primary" ? { x: 1.16, y: 0.72 } : { x: 1.05, y: 0.9 };
  const press = () => {
    if (reduceMotion) return;
    Animated.parallel([
      Animated.timing(x, { toValue: low.x, duration: 70, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(y, { toValue: low.y, duration: 70, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
  };
  const release = () => {
    if (reduceMotion) return;
    const friction = kind === "primary" ? 2.6 : 4;
    Animated.parallel([
      Animated.spring(x, { toValue: 1, friction, tension: 280, useNativeDriver: true }),
      Animated.spring(y, { toValue: 1, friction, tension: 280, useNativeDriver: true }),
    ]).start();
  };
  const kick = () => {
    if (reduceMotion || kind !== "primary") return;
    tilt.setValue(-1);
    Animated.spring(tilt, { toValue: 0, friction: 3.5, tension: 320, useNativeDriver: true }).start();
  };
  const rotate = tilt.interpolate({ inputRange: [-1, 1], outputRange: ["-4deg", "4deg"] });
  return { style: { transform: [{ rotate }, { scaleX: x }, { scaleY: y }] }, press, release, kick };
}

// The impact frame: for a blink after the hit the button draws in reverse (dark face, light name).
export function useImpactFrame() {
  const [inverted, setInverted] = useState(false);
  const flash = () => {
    if (reduceMotion) return;
    setInverted(true);
    setTimeout(() => setInverted(false), 70);
  };
  return { inverted, flash };
}

// Speed wedges on the press, drawn inside the button face (it clips them) so they never cover
// what is round the button, such as the clock card above the waiting-room dock: a fan coming down
// from the top edge (primary), or three small ones in the right end (secondary). They pop in and
// are gone again after a blink.
export function Wedges({ shown, kind = "primary", ink = "#2A1F5C" }: { shown: boolean; kind?: ImpactKind; ink?: string }) {
  const t = useRef(new Animated.Value(0)).current;
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!shown || reduceMotion) {
      setOn(false);
      return;
    }
    setOn(true);
    t.setValue(0);
    const anim = Animated.sequence([
      Animated.timing(t, { toValue: 1, duration: 80, easing: Easing.out(Easing.back(2)), useNativeDriver: true }),
      Animated.delay(90),
      Animated.timing(t, { toValue: 0, duration: 120, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]);
    anim.start(({ finished }) => finished && setOn(false));
    return () => anim.stop();
  }, [shown, t]);
  if (!on) return null;
  const scale = t.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  const wedges = kind === "primary" ? FAN : CORNER;
  const box = kind === "primary" ? { left: "12%" as const, right: "12%" as const, top: 0, height: "46%" as const } : { right: 12, top: 0, width: 24, height: "62%" as const };
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0, 0.85] }), transform: [{ scale }] }, box]}>
      <Svg width="100%" height="100%" viewBox={kind === "primary" ? "0 0 100 26" : "0 0 34 30"} preserveAspectRatio="none">
        {wedges.map((points, i) => (
          <Polygon key={i} points={points} fill={ink} />
        ))}
      </Svg>
    </Animated.View>
  );
}

// Thin at the button, wide away from it; the outer ones lean out.
const FAN = ["4,26 0,4 9,6", "26,26 22,0 31,1", "50,26 46,0 54,0", "74,26 69,1 78,0", "96,26 91,6 100,4"];
const CORNER = ["2,28 6,8 12,10", "8,30 22,14 26,20", "4,24 14,0 20,4"];

// One burst: a starburst, smoke puffs flying out and sparks. `bursts` counts the presses; each new
// count plays it again.
export function Burst({ bursts, color = "#C9B8FF", ink = "#2A1F5C", size = 220 }: { bursts: number; color?: string; ink?: string; size?: number }) {
  const t = useRef(new Animated.Value(1)).current;
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!bursts || reduceMotion) return;
    setShown(true);
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(({ finished }) => finished && setShown(false));
  }, [bursts, t]);
  if (!shown) return null;
  const half = size / 2;
  const star = starPoints(half, half, half * 0.62, half * 0.28, 12);
  const starScale = t.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0.2, 1.08, 1.2] });
  const starFade = t.interpolate({ inputRange: [0, 0.55, 1], outputRange: [1, 0.9, 0] });
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center", overflow: "visible" }]}>
      <Animated.View style={{ position: "absolute", width: size, height: size, opacity: starFade, transform: [{ scale: starScale }, { rotate: "8deg" }] }}>
        <Svg width={size} height={size}>
          <Polygon points={star} fill={color} stroke={ink} strokeWidth={4} strokeLinejoin="round" />
          {SPARKS.map((angle) => {
            const a = (angle * Math.PI) / 180;
            return <Line key={angle} x1={half + Math.cos(a) * half * 0.66} y1={half + Math.sin(a) * half * 0.66} x2={half + Math.cos(a) * half * 0.96} y2={half + Math.sin(a) * half * 0.96} stroke={ink} strokeWidth={4} strokeLinecap="round" />;
          })}
        </Svg>
      </Animated.View>
      {PUFFS.map((puff, index) => {
        const a = (puff.angle * Math.PI) / 180;
        const dx = t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(a) * puff.reach] });
        const dy = t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(a) * puff.reach * 0.6] });
        const scale = t.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.3, 1, 1.25] });
        const opacity = t.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 0.85, 0] });
        return (
          <Animated.View key={index} style={{ position: "absolute", opacity, transform: [{ translateX: dx }, { translateY: dy }, { scale }] }}>
            <Svg width={puff.r * 2 + 8} height={puff.r * 2 + 8}>
              <Circle cx={puff.r + 4} cy={puff.r + 4} r={puff.r} fill="#FFFFFF" stroke={ink} strokeWidth={3} />
              <Circle cx={puff.r * 0.75 + 4} cy={puff.r * 0.8 + 4} r={puff.r * 0.35} fill={color} />
            </Svg>
          </Animated.View>
        );
      })}
    </View>
  );
}

const SPARKS = [0, 45, 90, 135, 180, 225, 270, 315];
const PUFFS = [
  { angle: 180, reach: 170, r: 16 },
  { angle: 160, reach: 150, r: 12 },
  { angle: 200, reach: 150, r: 13 },
  { angle: 0, reach: 170, r: 16 },
  { angle: 20, reach: 150, r: 12 },
  { angle: 340, reach: 150, r: 13 },
];

function starPoints(cx: number, cy: number, outer: number, inner: number, spikes: number): string {
  const points: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer * (0.85 + ((i * 37) % 10) / 40) : inner;
    const a = (Math.PI * i) / spikes - Math.PI / 2;
    points.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return points.join(" ");
}

// An element coming on screen (the old host's GSAP entrances: lango-gsap.js playWaitingEnter,
// course-card-pop, section-panel-slide-in): it starts moved, scaled, turned and see-through, and
// settles in place. Give it the element's own style so it moves round its own middle.
export type EnterFrom = { x?: number; y?: number; scale?: number; rotate?: number; opacity?: number };
export function Enter({
  from = { y: 22 },
  delay = 0,
  duration = 500,
  ease = "out",
  style,
  children,
  pointerEvents,
  testID,
  still = false,
}: {
  // Already in place: nothing moves.
  still?: boolean;
  from?: EnterFrom;
  delay?: number;
  duration?: number;
  ease?: "out" | "back" | "expo" | "spring";
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  pointerEvents?: "box-none" | "none" | "auto" | "box-only";
  testID?: string;
}) {
  const v = useRef(new Animated.Value(reduceMotion || still ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion || still) {
      v.setValue(1);
      return;
    }
    const easing = ease === "back" ? Easing.out(Easing.back(1.5)) : ease === "expo" ? Easing.out(Easing.exp) : ease === "spring" ? Easing.out(Easing.back(2.2)) : Easing.out(Easing.cubic);
    const anim = Animated.timing(v, { toValue: 1, duration, delay, easing, useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [v, delay, duration, ease, still]);
  const transform: any[] = [];
  if (from.x) transform.push({ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [from.x, 0] }) });
  if (from.y) transform.push({ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from.y, 0] }) });
  if (from.scale != null) transform.push({ scale: v.interpolate({ inputRange: [0, 1], outputRange: [from.scale, 1] }) });
  if (from.rotate) transform.push({ rotate: v.interpolate({ inputRange: [0, 1], outputRange: [`${from.rotate}deg`, "0deg"] }) });
  const opacity = v.interpolate({ inputRange: [0, 0.45, 1], outputRange: [from.opacity ?? 0, 1, 1], extrapolate: "clamp" });
  return (
    <Animated.View style={[style, { opacity, transform }]} pointerEvents={pointerEvents} testID={testID}>
      {children}
    </Animated.View>
  );
}

// Something that bobs gently for ever (.course-decor's course-float: up 10 and turned 6deg, 4 s).
export function Float({ style, children, delay = 0, rise = 10, turn = 6, period = 4000 }: { style?: StyleProp<ViewStyle>; children?: ReactNode; delay?: number; rise?: number; turn?: number; period?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    const half = period / 2;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    const timer = setTimeout(() => loop.start(), delay);
    return () => {
      clearTimeout(timer);
      loop.stop();
    };
  }, [v, delay, period]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[style, { transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -rise] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ["0deg", `${turn}deg`] }) }] }]}
    >
      {children}
    </Animated.View>
  );
}

// The same, for an element placed absolutely on the stage: the wrapper covers the stage and lets
// touches through, so the element keeps its own place.
export function EnterFill(props: Omit<Parameters<typeof Enter>[0], "style" | "pointerEvents">) {
  return <Enter {...props} style={FILL} pointerEvents="box-none" />;
}
const FILL = { position: "absolute" as const, left: 0, top: 0, right: 0, bottom: 0 };
