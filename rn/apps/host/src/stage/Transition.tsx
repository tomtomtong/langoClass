// The old host's screen change (public/common.js showScreen, lango-gsap.js playScreenTransition,
// style.css .host-page-transition): a purple, lavender and pink swirl spins open over the screen,
// sparks pop and Uncle Tommy (one of four poses) jumps up; the next screen is swapped in under the
// swirl, which then spins shut. The host's swirl is the short one (0.76 s, swapped at 0.52 s).
// `nav` wraps expo-router so every screen change goes through it; with no player mounted (the
// elderly look) or with "reduce motion" on, it changes screen at once.
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import Svg, { Circle, Path } from "react-native-svg";
import { prefersReducedMotion } from "./Impact.tsx";

const DURATION = 760;
const COVERED_AT = 520;

const TOMMY = [
  require("../../assets/stage/transition-tommy-1.webp"),
  require("../../assets/stage/transition-tommy-2.webp"),
  require("../../assets/stage/transition-tommy-3.webp"),
  require("../../assets/stage/transition-tommy-4.webp"),
];

type Player = (swap: () => void) => void;
let player: Player | null = null;
let pending: (() => void) | null = null;
let safety: ReturnType<typeof setTimeout> | null = null;

// Changes screen behind the swirl.
function go(swap: () => void) {
  if (!player || prefersReducedMotion()) {
    swap();
    return;
  }
  player(swap);
}

export const nav = {
  // `then` runs right after the screen changed, still under the swirl.
  replace: (href: Parameters<typeof router.replace>[0], then?: () => void) =>
    go(() => {
      router.replace(href);
      then?.();
    }),
  push: (href: Parameters<typeof router.push>[0]) => go(() => router.push(href)),
  back: () => go(() => router.back()),
};

export function ScreenTransition({ enabled }: { enabled: boolean }) {
  const t = useRef(new Animated.Value(0)).current;
  const [playing, setPlaying] = useState(false);
  const [pose, setPose] = useState(0);
  const { width, height } = useWindowDimensions();

  useEffect(() => {
    if (!enabled) {
      player = null;
      return;
    }
    const play: Player = (swap) => {
      // A second change while one plays replaces the first: only the last screen is shown.
      pending = swap;
      setPose((p) => {
        const next = Math.floor(Math.random() * TOMMY.length);
        return next === p ? (next + 1) % TOMMY.length : next;
      });
      setPlaying(true);
      t.stopAnimation();
      t.setValue(0);
      if (safety) clearTimeout(safety);
      let swapped = false;
      const swapNow = () => {
        if (swapped) return;
        swapped = true;
        const fn = pending;
        pending = null;
        fn?.();
      };
      const end = () => {
        if (safety) clearTimeout(safety);
        safety = null;
        setPlaying(false);
      };
      // In a background tab animation frames stop; the screen still changes and the swirl still
      // goes away on time.
      safety = setTimeout(() => {
        swapNow();
        safety = setTimeout(end, DURATION);
      }, COVERED_AT + 250);
      // First half: the swirl opens and covers the screen. The next screen is drawn under it, and
      // the second half starts only once it has been painted, so its first draw never stalls the
      // swirl closing.
      Animated.timing(t, { toValue: COVERED_AT, duration: COVERED_AT, easing: Easing.linear, useNativeDriver: true }).start(({ finished }) => {
        if (!finished) return;
        swapNow();
        requestAnimationFrame(() =>
          requestAnimationFrame(() =>
            Animated.timing(t, { toValue: DURATION, duration: DURATION - COVERED_AT, easing: Easing.linear, useNativeDriver: true }).start(({ finished: done }) => {
              if (done) end();
            }),
          ),
        );
      });
    };
    player = play;
    return () => {
      if (player === play) player = null;
    };
  }, [enabled, t]);

  if (!playing) return null;
  const d = DURATION;
  const big = Math.max(width, height) * 1.5;
  const scale = Math.min(width / 1920, height / 1080);
  const tommy = 760 * scale;
  const portalScale = t.interpolate({ inputRange: [0, d * 0.38, d * 0.76, d], outputRange: [0, 1.35, 1.35, 0], extrapolate: "clamp" });
  const portalRotate = t.interpolate({ inputRange: [0, d * 0.38, d * 0.76, d], outputRange: ["-28deg", "8deg", "18deg", "58deg"], extrapolate: "clamp" });
  const portalOpacity = t.interpolate({ inputRange: [0, d * 0.2, d * 0.76, d], outputRange: [0, 1, 1, 0], extrapolate: "clamp" });
  const sparkScale = t.interpolate({ inputRange: [d * 0.34, d * 0.68, d * 0.76, d], outputRange: [0.72, 1.08, 1.08, 0.72], extrapolate: "clamp" });
  const sparkOpacity = t.interpolate({ inputRange: [d * 0.34, d * 0.68, d * 0.76, d], outputRange: [0, 1, 1, 0], extrapolate: "clamp" });
  const tommyY = t.interpolate({ inputRange: [30, d * 0.34, d * 0.54, d * 0.74, d * 0.78, d * 0.98], outputRange: [0.42, -0.08, 0.02, 0, 0, -0.14].map((v) => v * tommy), extrapolate: "clamp" });
  const tommyScale = t.interpolate({ inputRange: [30, d * 0.34, d * 0.54, d * 0.74, d * 0.78, d * 0.98], outputRange: [0.52, 1.08, 0.98, 1, 1, 0.96], extrapolate: "clamp" });
  const tommyRotate = t.interpolate({ inputRange: [30, d * 0.34, d * 0.54, d * 0.74, d * 0.78, d * 0.98], outputRange: ["-5deg", "1deg", "-1deg", "0deg", "0deg", "2deg"], extrapolate: "clamp" });
  const tommyOpacity = t.interpolate({ inputRange: [30, d * 0.2, d * 0.78, d * 0.98], outputRange: [0, 1, 1, 0], extrapolate: "clamp" });
  const tint = t.interpolate({ inputRange: [0, d * 0.15, d * 0.85, d], outputRange: [0, 1, 1, 0], extrapolate: "clamp" });

  return (
    <View style={s.layer} pointerEvents="auto" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[s.fill, s.tint, { opacity: tint }]} />
      <Animated.View style={{ position: "absolute", width: big, height: big, opacity: portalOpacity, transform: [{ scale: portalScale }, { rotate: portalRotate }] }}>
        <Portal size={big} />
      </Animated.View>
      <Animated.View style={[s.fill, { opacity: sparkOpacity, transform: [{ scale: sparkScale }, { rotate: "-8deg" }] }]}>
        <Sparks width={width} height={height} />
      </Animated.View>
      <Animated.View style={{ position: "absolute", width: tommy, height: tommy, opacity: tommyOpacity, transform: [{ translateX: 0.03 * tommy }, { translateY: tommyY }, { scale: tommyScale }, { rotate: tommyRotate }] }}>
        <Image source={TOMMY[pose]} style={{ width: tommy, height: tommy }} contentFit="contain" />
      </Animated.View>
    </View>
  );
}

// repeating-conic-gradient(purple 0-24deg, lavender 24-48deg, pink 48-72deg) with a white ring.
const COLORS = ["#743C9B", "#C398FB", "#E4A0CE"];
function Portal({ size }: { size: number }) {
  const r = size / 2;
  const wedges = [];
  for (let i = 0; i < 15; i++) {
    const a0 = ((18 + i * 24 - 90) * Math.PI) / 180;
    const a1 = ((18 + (i + 1) * 24 - 90) * Math.PI) / 180;
    const p = `M${r},${r} L${r + Math.cos(a0) * r},${r + Math.sin(a0) * r} A${r},${r} 0 0 1 ${r + Math.cos(a1) * r},${r + Math.sin(a1) * r} Z`;
    wedges.push(<Path key={i} d={p} fill={COLORS[i % 3]} />);
  }
  return (
    <Svg width={size} height={size}>
      {wedges}
      <Circle cx={r} cy={r} r={r * 0.27} fill="none" stroke="rgba(255,255,255,0.92)" strokeWidth={r * 0.022} />
    </Svg>
  );
}

const SPARKS = [
  { x: 0.12, y: 0.24, core: 4, ring: 8, color: "#743C9B" },
  { x: 0.82, y: 0.18, core: 3, ring: 7, color: "#C398FB" },
  { x: 0.24, y: 0.78, core: 5, ring: 10, color: "#E4A0CE" },
  { x: 0.88, y: 0.72, core: 4, ring: 9, color: "#C398FB" },
  { x: 0.55, y: 0.12, core: 3, ring: 0, color: "#FFFFFF" },
  { x: 0.48, y: 0.88, core: 3, ring: 0, color: "#FFFFFF" },
];
function Sparks({ width, height }: { width: number; height: number }) {
  const k = Math.max(1, Math.min(width / 1920, height / 1080) * 2.2);
  return (
    <Svg width={width} height={height}>
      {SPARKS.map((p, i) => (
        <Circle key={i} cx={p.x * width} cy={p.y * height} r={(p.ring || p.core) * k} fill={p.ring ? p.color : "#FFFFFF"} />
      ))}
      {SPARKS.filter((p) => p.ring).map((p, i) => (
        <Circle key={`c${i}`} cx={p.x * width} cy={p.y * height} r={p.core * k} fill="#FFFFFF" />
      ))}
    </Svg>
  );
}

const s = StyleSheet.create({
  layer: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0, zIndex: 1000, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  fill: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0 },
  tint: { backgroundColor: "rgba(116,60,155,0.22)" },
});
