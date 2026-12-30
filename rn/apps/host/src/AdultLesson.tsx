// The look of the lessons for adult learners (Autoclass.isAdultLesson) on the big screen: navy, cream and teal,
// all in English, with the grown-up cast in place of the cartoon Uncle Tommy (public/autoclass-ielts.css is the
// same look on the web page).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, Image, Platform, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Autoclass } from "@lango/core";
import { I18nProvider, ThemeProvider, TOKENS, useTokens } from "@lango/ui";
import { ENGLISH, useHostSession } from "./HostSession.tsx";

export const NAVY = "#142E40";
export const MINT = "#B6D3CE";
export const SERIF: TextStyle = { fontFamily: Platform.select({ web: 'Georgia, "Times New Roman", serif', ios: "Georgia", default: "serif" }), fontWeight: "400" };

export function AdultLook({ on, children }: { on: boolean; children: ReactNode }) {
  if (!on) return <>{children}</>;
  return (
    <ThemeProvider variant="workplace">
      <I18nProvider i18n={ENGLISH}>{children}</I18nProvider>
    </ThemeProvider>
  );
}

export function useAdultLook(): boolean {
  return useTokens() === TOKENS.workplace;
}

// One of the cast in a square `size` wide (core autoclass/adult.ts castCrop). `bleed`, a share of `size`, leaves room at
// both sides for an open hand: the window is that much wider, and the figure stays where it was.
export function CastPhoto({ who, look, pose, size, zoom = 1, bleed = 0, origin, style, testID }: { who: Autoclass.CastName; look: Autoclass.CastLook; pose: Autoclass.CastPose; size: number; zoom?: number; bleed?: number; origin?: string; style?: StyleProp<ViewStyle>; testID?: string }) {
  const session = useHostSession();
  const base = origin || process.env.EXPO_PUBLIC_LANGO_LESSON_ORIGIN || session.origin;
  const crop = Autoclass.castCrop(pose, size, zoom);
  return (
    <View pointerEvents="none" accessible={false} style={[{ width: size * (1 + 2 * bleed), height: size, overflow: "hidden" }, style]} testID={testID}>
      <Image
        source={{ uri: Autoclass.lessonMediaUrl(base, Autoclass.castArt(who, look)) }}
        style={{ position: "absolute", ...crop, left: crop.left + bleed * size }}
        resizeMode="stretch"
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

// One of the cast, alive: they breathe, and a new pose comes in over the old one with a small lift. `flip` turns them
// to face the other way. Under reduced motion only the pose changes.
export function CastActor({ pose, flip, style, testID, ...photo }: Parameters<typeof CastPhoto>[0] & { flip?: boolean }) {
  const [poses, setPoses] = useState({ now: pose, before: pose });
  if (poses.now !== pose) setPoses({ now: pose, before: poses.now });
  const swap = useRef(new Animated.Value(1)).current;
  const breath = useRef(new Animated.Value(0)).current;
  const still = useRef(false);
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      still.current = on;
      if (on || !live) return;
      const half = (toValue: number) => Animated.timing(breath, { toValue, duration: 1900, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== "web" });
      loop = Animated.loop(Animated.sequence([half(1), half(0)]));
      loop.start();
    }, () => {});
    return () => {
      live = false;
      loop?.stop();
    };
  }, [breath]);
  useEffect(() => {
    if (poses.now === poses.before || still.current) return swap.setValue(1);
    swap.setValue(0);
    const anim = Animated.timing(swap, { toValue: 1, duration: 280, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== "web" });
    anim.start();
    return () => anim.stop();
  }, [poses, swap]);
  const lift = photo.size * 0.012;
  const side = photo.size * (photo.bleed || 0);
  const width = photo.size + 2 * side;
  const move = [
    { translateY: Animated.add(breath.interpolate({ inputRange: [0, 1], outputRange: [lift, 0] }), swap.interpolate({ inputRange: [0, 1], outputRange: [lift * 1.6, 0] })) },
    { scaleX: flip ? -1 : 1 },
  ];
  return (
    <View pointerEvents="none" accessible={false} style={[{ width, height: photo.size, marginHorizontal: -side, overflow: "hidden" }, style]} testID={testID} {...(Platform.OS === "web" ? { dataSet: { pose } } : {})}>
      <Animated.View style={{ width, height: photo.size + 2 * lift, transform: move }}>
        {poses.before !== poses.now && <Animated.View style={[StyleSheet.absoluteFill, { opacity: swap.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 0, 0] }) }]}><CastPhoto {...photo} pose={poses.before} /></Animated.View>}
        <Animated.View style={{ opacity: swap.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.2, 1, 1] }) }}><CastPhoto {...photo} pose={poses.now} /></Animated.View>
      </Animated.View>
    </View>
  );
}

// Tommy's pose for what he is saying now. He keeps the last one for a breath between two sentences, then rests.
export function useCoachPose(sentence: string, rest: Autoclass.CastPose): Autoclass.CastPose {
  const count = useRef(0);
  const [pose, setPose] = useState(rest);
  useEffect(() => {
    if (sentence) return setPose(Autoclass.coachPose(sentence, count.current++));
    const timer = setTimeout(() => setPose(rest), 900);
    return () => clearTimeout(timer);
  }, [sentence, rest]);
  return pose;
}

// The two people in a listening clip, side by side with their names, across a `width`. While the clip plays (`src`,
// `running`) the one who is heard gestures and the other listens. The one on the right is turned to face the other.
export function CastPair({ cast, width, origin, src = "", running = false }: { cast: Autoclass.CastShot[]; width: number; origin: string; src?: string; running?: boolean }) {
  const each = width / Math.max(1, cast.length);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => setSeconds(0), [src]);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setSeconds((s) => s + 0.2), 200);
    return () => clearInterval(timer);
  }, [running]);
  const turn = running ? Autoclass.clipTurn(src, seconds) : null;
  return (
    <View style={{ width, flexDirection: "row", borderRadius: width * 0.03, overflow: "hidden", backgroundColor: MINT }} testID="live-pair">
      {cast.map(({ name, who, look, pose }, i) => (
        <View key={who} style={{ width: each }}>
          <CastActor who={who} look={look} pose={turn ? (turn.who === who ? turn.pose : "think") : pose} size={each} zoom={1.9} bleed={0.16} flip={i > 0} origin={origin} />
          <Text style={{ backgroundColor: turn?.who === who ? "#09695F" : NAVY, color: "#fff", fontWeight: "700", fontSize: Math.max(12, each * 0.09), lineHeight: Math.max(17, each * 0.16), textAlign: "center" }}>{name}</Text>
        </View>
      ))}
    </View>
  );
}

// The waiting room's backdrop before such a lesson: a plain navy evening.
export function Evening() {
  return <LinearGradient colors={["#0E2230", NAVY, "#1D4A55"]} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} pointerEvents="none" />;
}
