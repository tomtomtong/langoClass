// The strip under a question fills up as the students answer, as on the web page (public/autoclass.css .live-fill): gold, then
// orange to pink from half way, then green when everyone is in, with a shine sweeping over it. Each answer makes the strip
// pop a little.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useAdultLook } from "./AdultLesson.tsx";
import { useReducedMotion } from "./motion.tsx";

// The adult look (AdultLesson.tsx) fills in its own quieter colours.
const ADULT = { low: ["#F8E3BF", "#F0C27E"], mid: ["#F0C27E", "#8CCBBB"], full: ["#7FD1A8", "#3FAE83"], done: ["#D5EBE4", "#A9D8CB"] } as const;
const LEVELS = { low: ["#FFE27A", "#FFB347"], mid: ["#FFB347", "#FF6FAE"], full: ["#52D68A", "#27B26B"], done: ["#B8F0E6", "#7BE3D2"] } as const;
export type FillLevel = keyof typeof LEVELS;
export const fillLevel = (share: number): FillLevel => (share >= 1 ? "full" : share >= 0.5 ? "mid" : "low");

function Layer({ colors, on }: { colors: readonly [string, string]; on: boolean }) {
  const v = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    const anim = Animated.timing(v, { toValue: on ? 1 : 0, duration: 400, useNativeDriver: false });
    anim.start();
    return () => anim.stop();
  }, [v, on]);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: v }]}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

export function StripFill({ share, level }: { share: number; level: FillLevel }) {
  const still = useReducedMotion();
  const adult = useAdultLook();
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const v = useRef(new Animated.Value(0)).current;
  const shine = useRef(new Animated.Value(0)).current;
  // Never narrower than it is high, so the first answer already shows as a round end.
  const width = share > 0 ? Math.max(room.height, room.width * Math.min(1, share)) : 0;
  useEffect(() => {
    if (still) return v.setValue(width);
    const anim = Animated.timing(v, { toValue: width, duration: 550, easing: Easing.bezier(0.2, 0.9, 0.3, 1.25), useNativeDriver: false });
    anim.start();
    return () => anim.stop();
  }, [v, width, still]);
  const sweeping = !still && share > 0 && level !== "done";
  useEffect(() => {
    if (!sweeping) return;
    shine.setValue(0);
    const anim = Animated.loop(Animated.timing(shine, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.ease), useNativeDriver: false }));
    anim.start();
    return () => anim.stop();
  }, [shine, sweeping]);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 999, overflow: "hidden" }]} onLayout={(e) => setRoom({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })} testID={`strip-fill-${level}`}>
      <Animated.View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: v, borderRadius: 999, overflow: "hidden" }}>
        {(Object.keys(LEVELS) as FillLevel[]).map((name) => (
          <Layer key={name} colors={(adult ? ADULT : LEVELS)[name]} on={name === level} />
        ))}
        {sweeping && (
          <Animated.View style={{ position: "absolute", top: 0, bottom: 0, width: "60%", left: shine.interpolate({ inputRange: [0, 1], outputRange: ["-60%", "100%"] }) }}>
            <LinearGradient colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.7)", "rgba(255,255,255,0)"]} start={{ x: 0, y: 0.4 }} end={{ x: 1, y: 0.6 }} style={StyleSheet.absoluteFill} />
          </Animated.View>
        )}
      </Animated.View>
    </View>
  );
}

// Pops when `count` goes up.
export function Bump({ count, style, children, testID }: { count: number; style?: StyleProp<ViewStyle>; children: ReactNode; testID?: string }) {
  const still = useReducedMotion();
  const v = useRef(new Animated.Value(1)).current;
  const last = useRef(count);
  useEffect(() => {
    const more = count > last.current;
    last.current = count;
    if (!more || still) return;
    const anim = Animated.sequence([
      Animated.timing(v, { toValue: 1.012, duration: 150, easing: Easing.out(Easing.quad), useNativeDriver: false }),
      Animated.timing(v, { toValue: 1, duration: 300, easing: Easing.bezier(0.2, 0.9, 0.3, 1.4), useNativeDriver: false }),
    ]);
    anim.start();
    return () => {
      anim.stop();
      v.setValue(1);
    };
  }, [count, still, v]);
  return (
    <Animated.View style={[style, { transform: [{ scale: v }] }]} testID={testID}>
      {children}
    </Animated.View>
  );
}
