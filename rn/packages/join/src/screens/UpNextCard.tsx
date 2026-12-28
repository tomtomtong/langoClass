// The card before an exercise (public/common.js showSectionTransitionCard, style.css
// .host-section-transition): the look's sky, Uncle Tommy, and a cream card with "Up next" and the
// exercise's name, or "Section 2", its name and "First up: …" when class moves into a new section.
// It covers the whole page for its time, so nothing sits under it. Plain React Native only (the
// join module adds no native modules).
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Image, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useI18n } from "@lango/ui";
import { AdultTommy, NAVY, NightSky, useStyles } from "./kit.tsx";
import type { UpNextInfo } from "../usePlayerRoom.ts";

export function UpNextCard({ info, origin }: { info: UpNextInfo | null; origin: string }) {
  const { t } = useI18n();
  const { width, height } = useWindowDimensions();
  const [shown, setShown] = useState<UpNextInfo | null>(null);
  const { night, adult, tokens } = useStyles();
  const fade = useRef(new Animated.Value(0)).current;
  const quick = useRef(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled?.().then((on) => (quick.current = on), () => {});
  }, []);

  useEffect(() => {
    const duration = quick.current ? 0 : 300;
    if (info) {
      setShown(info);
      fade.setValue(0);
      Animated.timing(fade, { toValue: 1, duration, useNativeDriver: true }).start();
    } else if (shown) {
      Animated.timing(fade, { toValue: 0, duration, useNativeDriver: true }).start(({ finished }) => finished && setShown(null));
      // In a background tab animation frames stop; the card still goes away on time.
      const timer = setTimeout(() => setShown(null), 450);
      return () => clearTimeout(timer);
    }
  }, [info]);

  const base = origin.replace(/\/+$/, "");
  const tommySrc = { uri: `${base}/assets/transitions/user_uncletommy_1.png` };
  // Loaded up front so the card never comes up without Uncle Tommy.
  if (!shown && adult) return <View style={s.preload}><AdultTommy origin={base} pose="wave" size={2} /></View>;
  if (!shown) return <Image source={tommySrc} style={s.preload} accessible={false} />;

  const section = shown.kind === "section";
  const kicker = section ? (shown.index != null ? t("section.transitionKicker", { n: shown.index }) : "") : t("section.upNextKicker");
  const narrow = width < 600;
  const tommy = Math.round(Math.min(narrow ? 180 : 320, Math.max(140, Math.min(width, height) * 0.36)));
  const titleSize = narrow ? 36 : 52;
  const cardY = fade.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });
  const tommyX = fade.interpolate({ inputRange: [0, 1], outputRange: [-40, 0] });
  return (
    <Animated.View style={[s.layer, { opacity: fade }]} accessibilityRole="alert" accessibilityLiveRegion="polite" testID="up-next">
      {night ? (
        <NightSky />
      ) : adult ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: NAVY }]} />
      ) : (
        <>
          <Image source={{ uri: `${base}/assets/class/bg.jpg` }} style={StyleSheet.absoluteFill} resizeMode="cover" accessible={false} />
          <View style={[StyleSheet.absoluteFill, s.wash]} />
        </>
      )}
      <View style={[s.row, { flexDirection: narrow ? "column" : "row" }]}>
        <Animated.View style={{ transform: [{ translateX: tommyX }] }}>
          {adult ? <AdultTommy origin={base} pose="present" size={tommy} zoom={1.3} /> : <Image source={tommySrc} style={{ width: tommy, height: tommy }} resizeMode="contain" accessible={false} />}
        </Animated.View>
        <Animated.View style={[s.card, { maxWidth: Math.min(576, width - 32), transform: [{ translateY: cardY }] }]}>
          {!!kicker && (
            <View style={[s.kicker, adult && { backgroundColor: tokens.color.primary }]}>
              <Text style={s.kickerText}>{kicker}</Text>
            </View>
          )}
          <Text style={[s.title, adult && { color: NAVY }, { fontSize: titleSize, lineHeight: Math.round(titleSize * 1.2) }]} accessibilityRole="header">
            {shown.title || t("section.upNextFallback")}
          </Text>
          {section && !!shown.exerciseTitle && <Text style={[s.first, adult && { color: tokens.color.primary }]}>{t("section.transitionFirst", { title: shown.exerciseTitle })}</Text>}
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  preload: { position: "absolute", left: -10, top: -10, width: 2, height: 2, opacity: 0 },
  layer: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0, zIndex: 900, backgroundColor: "#DDE9FF", overflow: "hidden" },
  wash: { backgroundColor: "rgba(139,160,249,0.52)" },
  row: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 16 },
  card: {
    borderRadius: 32,
    backgroundColor: "#FFFDF8",
    alignItems: "center",
    paddingHorizontal: 28,
    paddingVertical: 24,
    shadowColor: "#344356",
    shadowOpacity: 0.25,
    shadowRadius: 40,
    shadowOffset: { width: 0, height: 24 },
    elevation: 8,
  },
  kicker: { borderRadius: 999, paddingHorizontal: 18, paddingVertical: 6, marginBottom: 10, backgroundColor: "#8B3194" },
  kickerText: { color: "#FFFFFF", fontSize: 22, fontWeight: "900", letterSpacing: 1.4 },
  title: { color: "#344356", fontWeight: "900", textAlign: "center" },
  first: { color: "#743C9B", fontSize: 26, fontWeight: "800", textAlign: "center", marginTop: 12 },
});
