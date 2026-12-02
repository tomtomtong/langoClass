// Game-style press effects for the stage buttons, after the anime "sakuga" controls the user
// pointed to (https://sakuga-vfx.vercel.app/gallery/): the button squashes and springs back past
// its size, and a starburst, puffs of smoke and sparks pop out of it. Written here from scratch
// with React Native's Animated; with "reduce motion" on, nothing moves.
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from "react-native";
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

// Squash on press, overshoot on release: scale the button with these.
export function useSquash() {
  const x = useRef(new Animated.Value(1)).current;
  const y = useRef(new Animated.Value(1)).current;
  const press = () => {
    if (reduceMotion) return;
    Animated.parallel([
      Animated.timing(x, { toValue: 1.1, duration: 70, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(y, { toValue: 0.84, duration: 70, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
  };
  const release = () => {
    if (reduceMotion) return;
    Animated.parallel([
      Animated.spring(x, { toValue: 1, friction: 3.2, tension: 260, useNativeDriver: true }),
      Animated.spring(y, { toValue: 1, friction: 3.2, tension: 260, useNativeDriver: true }),
    ]).start();
  };
  return { style: { transform: [{ scaleX: x }, { scaleY: y }] }, press, release };
}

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
