// The card between exercises (public/common.js showSectionTransitionCard, style.css
// .host-section-transition): the sky, Uncle Tommy, and a cream card with "Up next" and the
// exercise's name, or "Section 2", its name and "First up: …" when class moves into a new section.
// Four sparkles twinkle round it. `showUpNext` puts it up and returns a function that takes it
// down again.
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { useI18n } from "@lango/ui";
import { prefersReducedMotion } from "./Impact.tsx";
import { BACKGROUNDS, T } from "./kit.tsx";

export type UpNextInfo = { kind: "exercise" | "section"; title: string; index?: number | null; exerciseTitle?: string };

let shower: ((info: UpNextInfo | null) => void) | null = null;

export function showUpNext(info: UpNextInfo): () => void {
  shower?.(info);
  return () => shower?.(null);
}

const TOMMY = require("../../assets/stage/transition-tommy-1.webp");
const STARS = [
  { fill: "#F9B545", left: "12%", top: "18%", delay: 200 },
  { fill: "#FFFFFF", right: "14%", top: "22%", delay: 600 },
  { fill: "#F577A5", left: "20%", bottom: "16%", delay: 900 },
  { fill: "#FFF4A3", right: "18%", bottom: "20%", delay: 400 },
] as const;

export function UpNextLayer() {
  const { t } = useI18n();
  const [info, setInfo] = useState<UpNextInfo | null>(null);
  const [shown, setShown] = useState<UpNextInfo | null>(null);
  const fade = useRef(new Animated.Value(0)).current;
  const { width, height } = useWindowDimensions();

  useEffect(() => {
    shower = setInfo;
    return () => {
      if (shower === setInfo) shower = null;
    };
  }, []);

  useEffect(() => {
    const quick = prefersReducedMotion();
    if (info) {
      setShown(info);
      fade.setValue(0);
      Animated.timing(fade, { toValue: 1, duration: quick ? 0 : 300, useNativeDriver: true }).start();
    } else if (shown) {
      Animated.timing(fade, { toValue: 0, duration: quick ? 0 : 300, useNativeDriver: true }).start(({ finished }) => finished && setShown(null));
      // In a background tab animation frames stop; the card still goes away on time.
      const timer = setTimeout(() => setShown(null), 450);
      return () => clearTimeout(timer);
    }
  }, [info]);

  // Loaded up front so the card never comes up without its pictures.
  if (!shown)
    return (
      <View style={s.preload} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Image source={BACKGROUNDS.sky} style={{ width: 2, height: 2 }} />
        <Image source={TOMMY} style={{ width: 2, height: 2 }} />
      </View>
    );
  const vmin = Math.min(width, height) / 100;
  const tommy = Math.min(480, Math.max(240, 40 * vmin));
  const section = shown.kind === "section";
  const kicker = section ? (shown.index != null ? t("section.transitionKicker", { n: shown.index }) : "") : t("section.upNextKicker");
  // Tommy slides in from the left and the card rises, a beat after the sky fades in.
  const tommyX = fade.interpolate({ inputRange: [0, 1], outputRange: [-40, 0] });
  const scale = fade.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] });
  const cardY = fade.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });
  const cardScale = fade.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] });
  return (
    <Animated.View style={[s.layer, { opacity: fade }]} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Image source={BACKGROUNDS.sky} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
      <LinearGradient colors={["rgba(84,173,244,0.55)", "rgba(194,148,255,0.5)"]} style={StyleSheet.absoluteFill} />
      <View style={[s.glow, { width: width * 1.2, height: width * 1.2, borderRadius: width * 0.6, top: height * 0.38 - width * 0.6, left: width / 2 - width * 0.6 }]} />
      {STARS.map((star, index) => (
        <Twinkle key={index} fill={star.fill} delay={star.delay} size={Math.min(56, Math.max(26, 5 * vmin))} style={{ position: "absolute", ...(star as object) }} />
      ))}
      <View style={s.row}>
        <Animated.View style={{ transform: [{ translateX: tommyX }, { scale }] }}>
          <Image source={TOMMY} style={{ width: tommy, height: tommy, margin: -tommy * 0.1 }} contentFit="contain" accessible={false} />
        </Animated.View>
        <Animated.View style={[s.card, { maxWidth: Math.min(576, width * 0.9), paddingHorizontal: Math.min(48, Math.max(26, 4 * vmin)), paddingVertical: Math.min(34, Math.max(20, 3.2 * vmin)), transform: [{ translateY: cardY }, { scale: cardScale }] }]}>
          {!!kicker && (
            <LinearGradient colors={["#A1268E", "#743C9B"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={s.kicker}>
              <T size={Math.min(21, Math.max(14, 2.2 * vmin))} color="#FFFFFF" style={{ letterSpacing: 1.6 }}>
                {kicker.toUpperCase()}
              </T>
            </LinearGradient>
          )}
          <T size={Math.min(58, Math.max(29, 6 * vmin))} color="#344356" style={s.center} accessibilityRole="header">
            {shown.title || t("section.upNextFallback")}
          </T>
          {section && !!shown.exerciseTitle && (
            <T w={800} size={Math.min(27, Math.max(16, 2.8 * vmin))} color="#743C9B" style={[s.center, { marginTop: 12 }]}>
              {t("section.transitionFirst", { title: shown.exerciseTitle })}
            </T>
          )}
        </Animated.View>
      </View>
    </Animated.View>
  );
}

// A four-point sparkle fading and turning in and out (sectionTransitionTwinkle, 1.4 s).
function Twinkle({ fill, delay, size, style }: { fill: string; delay: number; size: number; style: object }) {
  const v = useRef(new Animated.Value(prefersReducedMotion() ? 0.8 : 0)).current;
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    const timer = setTimeout(() => loop.start(), delay);
    return () => {
      clearTimeout(timer);
      loop.stop();
    };
  }, [v, delay]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[style, { width: size, height: size, opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "20deg"] }) }] }]}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path fill={fill} stroke="rgba(116,60,155,0.35)" strokeWidth={0.8} d="M12 1.5C12.9 7.1 16.9 11.1 22.5 12C16.9 12.9 12.9 16.9 12 22.5C11.1 16.9 7.1 12.9 1.5 12C7.1 11.1 11.1 7.1 12 1.5Z" />
      </Svg>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  layer: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0, zIndex: 900, backgroundColor: "#DDE9FF", overflow: "hidden" },
  preload: { position: "absolute", left: -10, top: -10, width: 4, height: 4, opacity: 0, overflow: "hidden" },
  glow: { position: "absolute", backgroundColor: "rgba(255,255,255,0.35)" },
  row: { flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", alignContent: "center", justifyContent: "center", columnGap: 24, padding: 32 },
  card: {
    borderRadius: 32,
    backgroundColor: "#FFFDF8",
    alignItems: "center",
    shadowColor: "#344356",
    shadowOpacity: 0.25,
    shadowRadius: 40,
    shadowOffset: { width: 0, height: 24 },
    elevation: 8,
  },
  kicker: { borderRadius: 999, paddingHorizontal: 18, paddingVertical: 5, marginBottom: 10, shadowColor: "#743C9B", shadowOpacity: 0.35, shadowRadius: 0, shadowOffset: { width: 0, height: 4 } },
  center: { textAlign: "center" },
});

// "Next section" on the standard look lands on the journey map, like the old big screen
// (host.js showHostMapUnlock): the section the class moves into opens its lock there. The map
// takes the id when it shows.
let pendingUnlock: number | null = null;
export function markSectionUnlock(id: number | null) {
  pendingUnlock = id;
}
export function takeSectionUnlock(): number | null {
  const id = pendingUnlock;
  pendingUnlock = null;
  return id;
}
