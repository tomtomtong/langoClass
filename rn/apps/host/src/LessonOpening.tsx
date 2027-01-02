// Before an autoclass lesson starts: its cover, and under it the loading bar with Tommy walking along, which becomes
// the Start button in the same place. A lesson the waiting room got ready (lessonWarm.ts) shows Start straight away.
// It is still the waiting room's evening (LessonShell `scenery`), with the cover as the screen on its wall.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Platform, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Autoclass } from "@lango/core";
import { useI18n } from "@lango/ui";
import { CastPhoto, SERIF, useAdultLook } from "./AdultLesson.tsx";
import { LessonButton, usePhoneRoom, useStageTokens } from "./LessonShell.tsx";
import { Pop, Reveal, useReducedMotion } from "./motion.tsx";
import { web } from "./stage/css.ts";
import { Enter } from "./stage/Impact.tsx";
import { PillButton, nunito } from "./stage/kit.tsx";
import { TommyActor, TOMMY_RATIO, warmTommy } from "./stage/TommyActor.tsx";

const WALK = require("../assets/tommy/point.webp");
const WAVE = require("../assets/tommy/wave.webp");
// A wait shorter than this shows no bar at all, so nothing flashes by.
const QUIET_MS = 300;
const FILL_MS = 320;
const LINE_MS = 2600;
const GLOW = web({ filter: "blur(34px)" });
const LINES = ["host.autoclassPacking", "host.autoclassWalking", "host.autoclassNearly"];

// Tommy's pictures, fetched before the bar needs them: here and in the waiting room, ahead of the lesson's sounds.
export function OpeningArt() {
  useEffect(() => warmTommy(""), []);
  return (
    <View style={{ position: "absolute", width: 1, height: 1, opacity: 0, overflow: "hidden" }} pointerEvents="none" accessible={false} aria-hidden>
      <Image source={WALK} style={{ width: 1, height: 1 }} />
      <Image source={WAVE} style={{ width: 1, height: 1 }} />
    </View>
  );
}

// `percent`: null once the lesson is ready. `byItself`: it starts without anyone pressing, so no button comes up;
// nor does one without `onStart` (something else is asked first).
export function LessonOpening({ title, cover, percent, origin, disabled, byItself, onStart }: { title: string; cover: string; percent: number | null; origin: string; disabled?: boolean; byItself?: boolean; onStart?(): void }) {
  const { t } = useI18n();
  const { tokens, u } = useStageTokens();
  const phone = usePhoneRoom();
  const adult = useAdultLook();
  const still = useReducedMotion();
  const loading = percent != null;

  // The bar, once the wait is long enough to show one; then it fills to its end before Start takes its place.
  const [barred, setBarred] = useState(false);
  const fill = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!loading || barred) return;
    const timer = setTimeout(() => setBarred(true), QUIET_MS);
    return () => clearTimeout(timer);
  }, [loading, barred]);
  useEffect(() => {
    const anim = Animated.timing(fill, { toValue: loading ? percent / 100 : 1, duration: FILL_MS, easing: Easing.out(Easing.quad), useNativeDriver: false });
    anim.start();
    if (loading || !barred) return () => anim.stop();
    const timer = setTimeout(() => setBarred(false), FILL_MS + 120);
    return () => {
      anim.stop();
      clearTimeout(timer);
    };
  }, [fill, percent, loading, barred]);

  const [line, setLine] = useState(0);
  useEffect(() => {
    if (!barred) return setLine(0);
    const timer = setInterval(() => setLine((n) => Math.min(n + 1, LINES.length - 1)), LINE_MS);
    return () => clearInterval(timer);
  }, [barred]);

  // Once Start is up, a short check (the teacher picks lecture mode) leaves it there.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (barred) setShown(false);
    else if (!loading) setShown(true);
  }, [barred, loading]);
  const ready = !barred && (!loading || shown);
  // Sizes from the stage; on a phone on its side from the room between the buttons.
  const height = phone ? phone.height : u * (900 / 16);
  const width = phone ? phone.width : u * 100;
  const coverH = height * (phone ? 0.42 : 0.5);
  const walker = height * (phone ? 0.17 : 0.15);
  const track = Math.min(width * 0.62, height * 1.15);
  const thick = Math.max(14, height * 0.04);
  const text = Math.max(phone ? 16 : tokens.font.body, height * 0.036);
  const at = fill.interpolate({ inputRange: [0, 1], outputRange: [0, track] });
  const said = ready ? (byItself || disabled || !onStart ? "" : t("host.autoclassAllSet")) : barred ? t(adult ? "host.autoclassLoading" : LINES[line]!) : "";

  return (
    <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center", gap: height * 0.028 }]} pointerEvents="box-none" testID="lesson-opening">
      {!adult && <OpeningArt />}
      {!!cover && (
        <Enter style={{ height: coverH, width: (coverH * 16) / 9 }} from={{ scale: 0.94 }} duration={700} ease="expo">
        {/* Light from the picture falls on the wall behind it. */}
        <View style={[{ position: "absolute", top: -coverH * 0.07, right: -coverH * 0.07, bottom: -coverH * 0.07, left: -coverH * 0.07, opacity: 0.55 }, GLOW]} pointerEvents="none">
          {Platform.OS === "web" && <Image source={{ uri: Autoclass.lessonMediaUrl(origin, cover) }} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />}
        </View>
        <Image
          source={{ uri: Autoclass.lessonMediaUrl(origin, cover) }}
          style={{ flex: 1, borderRadius: height * 0.028, backgroundColor: "#0B1030" }}
          contentFit="cover"
          transition={200}
          accessible={false}
          accessibilityIgnoresInvertColors
        />
        </Enter>
      )}
      <Text style={[{ maxWidth: "88%", fontSize: text * 1.75, lineHeight: text * 2.3, color: "#FFFFFF", textAlign: "center" }, nunito(900), adult && SERIF]} numberOfLines={2} accessibilityRole="header">
        {title}
      </Text>
      {/* One place for the bar and then the button, so nothing moves. */}
      <View style={{ width: track, height: walker + thick, justifyContent: barred ? "flex-end" : "center" }}>
        {barred && (
          <View accessibilityRole="progressbar" accessibilityLabel={t("host.autoclassLoading")} accessibilityValue={{ min: 0, max: 100, now: percent ?? 100 }} testID="lesson-loading">
            <Animated.View style={{ width: walker, height: walker, marginLeft: -walker / 2, transform: [{ translateX: still ? track / 2 : at }] }}>
              <Steps still={still || adult}>
                {adult ? <CastPhoto who="tommy" look="suit" pose="present" size={walker} origin={origin} /> : <TommyActor pose={loading ? "point" : "wave"} width={walker / TOMMY_RATIO} origin={origin} />}
              </Steps>
            </Animated.View>
            <View style={{ height: thick, borderRadius: thick, backgroundColor: "rgba(255,255,255,0.18)", padding: thick * 0.16 }}>
              <Animated.View style={{ height: "100%", width: at, maxWidth: "100%", borderRadius: thick, overflow: "hidden" }}>
                <LinearGradient colors={adult ? ["#ABE0D7", "#7CC4B8"] : ["#FDD889", "#F9B545"]} style={{ flex: 1 }} />
              </Animated.View>
            </View>
          </View>
        )}
        {ready && !byItself && !!onStart && (
          <Pop from={0.85} style={{ alignItems: "center" }}>
            {phone ? (
              <LessonButton icon="play" label={t("host.autoclassStart")} onPress={onStart} disabled={disabled || loading} main wide preferred testID="lesson-start" />
            ) : (
              <PillButton label={t("host.autoclassStart")} onPress={onStart} disabled={disabled || loading} tone="gold" height={Math.max(tokens.minTouch, height * 0.105)} size={Math.max(tokens.font.title, height * 0.046)} width={height * 0.56} next preferred testID="lesson-start" />
            )}
          </Pop>
        )}
      </View>
      <Text style={[{ minHeight: text * 1.5, fontSize: text, lineHeight: text * 1.5, color: "#FFFFFF", textAlign: "center" }, nunito(800)]} accessibilityLiveRegion="polite">
        {said}
      </Text>
    </View>
  );
}

// Small hops, as if walking.
function Steps({ still, children }: { still: boolean; children: ReactNode }) {
  const hop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return hop.setValue(0);
    const half = (toValue: number) => Animated.timing(hop, { toValue, duration: 230, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== "web" });
    const loop = Animated.loop(Animated.sequence([half(1), half(0), half(-1), half(0)]));
    loop.start();
    return () => loop.stop();
  }, [hop, still]);
  const translateY = hop.interpolate({ inputRange: [-1, 0, 1], outputRange: [-5, 0, -5] });
  const rotate = hop.interpolate({ inputRange: [-1, 1], outputRange: ["-4deg", "4deg"] });
  return <Animated.View style={{ transform: [{ translateY }, { rotate }] }}>{children}</Animated.View>;
}

// The opening gives way to the lesson's first page: one fades out while the other fades in.
export function OpeningSwap({ opening, page, children }: { opening: boolean; page: ReactNode; children: ReactNode }) {
  const [gone, setGone] = useState(!opening);
  useEffect(() => {
    if (opening) return setGone(false);
    const timer = setTimeout(() => setGone(true), 450);
    return () => clearTimeout(timer);
  }, [opening]);
  return (
    <>
      <Reveal shown={!opening} rise={0} style={StyleSheet.absoluteFill}>
        {children}
      </Reveal>
      {!gone && (
        <View style={StyleSheet.absoluteFill} pointerEvents={opening ? "box-none" : "none"}>
          <Reveal shown={opening} rise={0} style={StyleSheet.absoluteFill}>
            {page}
          </Reveal>
        </View>
      )}
    </>
  );
}
