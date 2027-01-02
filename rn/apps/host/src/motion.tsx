// The lesson stage's movement, as public/autoclass-live.css does it on the web page (ls-fade-in,
// ls-chip-pop, ls-emoji-bob, ls-explain-pop, ls-fact-drift), with React Native's Animated so it runs
// the same on an iPad and in the browser. Calm and short, for the older learners
// (docs/autoclass-lesson-rules.md); with Reduce Motion on, everything simply shows.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, Platform, type StyleProp, type ViewStyle } from "react-native";

const native = Platform.OS !== "web";
const OUT = Easing.bezier(0.2, 0.7, 0.2, 1);
const POP = Easing.bezier(0.34, 1.56, 0.64, 1);

let reduced = false;
let checked = false;
export function useReducedMotion() {
  const [value, setValue] = useState(reduced);
  useEffect(() => {
    if (!checked) {
      checked = true;
      AccessibilityInfo.isReduceMotionEnabled?.().then(
        (on) => {
          reduced = !!on;
          setValue(reduced);
        },
        () => {},
      );
    }
    const sub = AccessibilityInfo.addEventListener?.("reduceMotionChanged", (on: boolean) => {
      reduced = !!on;
      setValue(reduced);
    });
    return () => sub?.remove();
  }, []);
  return value;
}

// Fades and rises in when it first shows (a scene, a teaching card, a step, a line).
export function Enter({ children, delay = 0, rise = 18, style }: { children?: ReactNode; delay?: number; rise?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const t = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) return t.setValue(1);
    const anim = Animated.timing(t, {
      toValue: 1,
      duration: 380,
      delay,
      easing: OUT,
      useNativeDriver: native,
    });
    anim.start();
    return () => anim.stop();
  }, [t, delay, still]);
  const translateY = t.interpolate({
    inputRange: [0, 1],
    outputRange: [rise, 0],
  });
  return <Animated.View style={[style, { opacity: t, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

// Pops in a little past full size and settles (a chip, the right answer's tick, a card).
export function Pop({ children, delay = 0, from = 0.6, style }: { children?: ReactNode; delay?: number; from?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const t = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) return t.setValue(1);
    const anim = Animated.timing(t, {
      toValue: 1,
      duration: 600,
      delay,
      easing: POP,
      useNativeDriver: native,
    });
    anim.start();
    return () => anim.stop();
  }, [t, delay, still]);
  const scale = t.interpolate({ inputRange: [0, 1], outputRange: [from, 1] });
  const opacity = t.interpolate({
    inputRange: [0, 0.4, 1],
    outputRange: [0, 1, 1],
  });
  return <Animated.View style={[style, { opacity, transform: [{ scale }] }]}>{children}</Animated.View>;
}

// Shows or fades out in place, keeping its room (a hint pill, an explained line, a dimmed bar).
export function Reveal({ shown, children, dim = 0, rise = 12, style }: { shown: boolean; children?: ReactNode; dim?: number; rise?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const t = useRef(new Animated.Value(shown ? 1 : 0)).current;
  useEffect(() => {
    if (still) return t.setValue(shown ? 1 : 0);
    const anim = Animated.timing(t, {
      toValue: shown ? 1 : 0,
      duration: 420,
      easing: OUT,
      useNativeDriver: native,
    });
    anim.start();
    return () => anim.stop();
  }, [t, shown, still]);
  const opacity = t.interpolate({ inputRange: [0, 1], outputRange: [dim, 1] });
  const translateY = t.interpolate({
    inputRange: [0, 1],
    outputRange: [rise, 0],
  });
  return <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

// Bobs gently, for as long as it shows (the big emoji of a question or a word to say).
export function Bob({ children, height = 8, style }: { children?: ReactNode; height?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return t.setValue(0);
    const ease = Easing.inOut(Easing.sin);
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(t, {
          toValue: 1,
          duration: 1200,
          easing: ease,
          useNativeDriver: native,
        }),
        Animated.timing(t, {
          toValue: 0,
          duration: 1200,
          easing: ease,
          useNativeDriver: native,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [t, still]);
  const translateY = t.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -height],
  });
  return <Animated.View style={[style, { transform: [{ translateY }] }]}>{children}</Animated.View>;
}

// A slow push in on a picture while it shows (a fact's photo).
export function Drift({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return t.setValue(0);
    const anim = Animated.timing(t, {
      toValue: 1,
      duration: 14000,
      easing: Easing.linear,
      useNativeDriver: native,
    });
    anim.start();
    return () => anim.stop();
  }, [t, still]);
  const scale = t.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  return <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>;
}

// One scene's layer: fades and rises in, and when a new scene comes it fades out over it (public/autoclass-live.css
// ls-scene-out), so the stage is never blank between two scenes. It is one component for both, so the scene inside
// stays mounted as it was: its pictures and cards do not start their entrance again while it leaves.
export function Swap({ leaving, onGone, rise = 18, children, style }: { leaving: boolean; onGone: () => void; rise?: number; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const t = useRef(new Animated.Value(still ? 1 : 0)).current;
  const gone = useRef(onGone);
  gone.current = onGone;
  useEffect(() => {
    if (still) {
      t.setValue(leaving ? 0 : 1);
      if (leaving) gone.current();
      return;
    }
    const anim = Animated.timing(t, { toValue: leaving ? 0 : 1, duration: leaving ? 320 : 380, easing: OUT, useNativeDriver: native });
    anim.start(({ finished }) => {
      if (finished && leaving) gone.current();
    });
    return () => anim.stop();
  }, [t, leaving, still]);
  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [leaving ? 0 : rise, 0] });
  return <Animated.View style={[style, { opacity: t, transform: [{ translateY }] }]}>{children}</Animated.View>;
}
