// Pieces the exercise screens share in the old host's look (public/host.html #screen-host-buzzin,
// #screen-host-openanswer; host-lango3-theme.css): the white title on the blurred classroom, the
// purple glass card, the big orange prompt button, the light "Close answers" button, the gold
// countdown ring and the flash when Buzz In opens.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { FocusPressable } from "../FocusPressable.tsx";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { useI18n } from "@lango/ui";
import { Confirm } from "../kit.tsx";
import { Burst, Enter, EnterFill, prefersReducedMotion, useSquash } from "./Impact.tsx";
import { ART, Dock, DrainRing, PillButton, Stage, T, nunito } from "./kit.tsx";

// Everything round an exercise: the classroom, the title, the dock with Dashboard (asks first, then
// stops the exercise) and the screen's own buttons.
export function ExerciseStageFrame({ title, titleSize = 50, titleTop = 30, canStop = true, onStop, footer, children, dockLeft }: { title: string; titleSize?: number; titleTop?: number; canStop?: boolean; onStop: () => void; footer?: ReactNode; children: ReactNode; dockLeft?: number }) {
  const { t } = useI18n();
  const [confirm, setConfirm] = useState(false);
  const ask = canStop ? () => setConfirm(true) : null;
  return (
    <>
      <Stage background="classroomBlur" onBack={ask}>
        {!!title && (
          <Enter key={title} style={[s.titleRow, { top: titleTop }]} pointerEvents="none" from={{ y: -10 }} duration={520}>
            <T size={titleSize} color="#FFFFFF" style={s.title} accessibilityRole="header">
              {title}
            </T>
          </Enter>
        )}
        {children}
        <Dock left={dockLeft}>
          {canStop && <PillButton label={t("common.dashboard")} onPress={() => setConfirm(true)} tone="ghost" back balanced testID="stop" />}
          {footer}
        </Dock>
      </Stage>
      <Confirm
        open={confirm}
        title={t("host.stopTitle")}
        body={t("host.stopBody")}
        confirmLabel={t("host.stopConfirm")}
        cancelLabel={t("host.stay")}
        onConfirm={() => {
          setConfirm(false);
          onStop();
        }}
        onCancel={() => setConfirm(false)}
      />
    </>
  );
}

// The purple glass card (.host-buzzin-card, .host-openanswer-card).
// It comes up from below as it appears (lango-gsap.js playBuzzinEmptyEnter).
export function GlassCard({ style, children, sparkle }: { style?: StyleProp<ViewStyle>; children: ReactNode; sparkle?: boolean }) {
  const card = (
    <LinearGradient colors={["rgba(177,25,128,0.8)", "rgba(116,60,155,0.8)"]} start={{ x: 0, y: 0.45 }} end={{ x: 1, y: 0.55 }} style={[s.glass, style]}>
      {sparkle && <Image source={ART.sparkle} style={s.sparkle} contentFit="contain" accessible={false} />}
      {children}
    </LinearGradient>
  );
  const placed = StyleSheet.flatten(style)?.position === "absolute";
  return placed ? (
    <EnterFill from={{ y: 18 }} delay={80} duration={620} ease="expo">
      {card}
    </EnterFill>
  ) : (
    <Enter from={{ y: 18 }} delay={80} duration={620} ease="expo">
      {card}
    </Enter>
  );
}

// The big orange button under the card ("Get ready", "Open answers"): it breathes while it waits,
// squashes when pressed and bursts.
export function PromptButton({ label, onPress, width, height, size = 60, disabled, testID, idle }: { label: string; onPress?: () => void; width: number; height: number; size?: number; disabled?: boolean; testID?: string; idle?: boolean }) {
  const squash = useSquash();
  const [bursts, setBursts] = useState(0);
  const busy = useRef(false);
  const breathe = useRef(new Animated.Value(0)).current;
  const big = height > 150;
  useEffect(() => {
    if (!onPress || disabled || prefersReducedMotion()) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(breathe, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [breathe, onPress, disabled]);
  const fire = () => {
    if (!onPress || busy.current) return;
    busy.current = true;
    setBursts((n) => n + 1);
    setTimeout(() => {
      busy.current = false;
      onPress();
    }, 170);
  };
  const scale = breathe.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] });
  const edge = big ? 18 : 12;
  return (
    <Enter from={{ y: 30, scale: 0.7 }} delay={220} duration={560} ease="back">
    <FocusPressable
      onPress={fire}
      onPressIn={squash.press}
      onPressOut={squash.release}
      disabled={disabled || !onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled || !onPress }}
      testID={testID}
      style={{ width, opacity: disabled ? 0.55 : 1 }}
    >
      {({ pressed }: { pressed: boolean }) => (
        <Animated.View style={{ transform: [{ scale }, ...squash.style.transform] }}>
          <View style={[s.promptEdge, { borderRadius: big ? 120 : 48, paddingBottom: pressed ? edge / 2 : edge, marginTop: pressed ? edge / 2 : 0 }]}>
            <LinearGradient colors={idle ? ["#FFE9A8", "#FFC98A"] : ["#FECA57", "#FF9F43"]} style={[s.promptFace, { height: height - edge, borderRadius: big ? 120 : 48, borderWidth: big ? 10.5 : 6 }]}>
              <Text style={[nunito(900), s.promptLabel, { fontSize: size }]} numberOfLines={1}>
                {label}
              </Text>
            </LinearGradient>
          </View>
          <Burst bursts={bursts} color="#FFE08A" ink="#7A3B0C" size={Math.max(320, height * 2.4)} />
        </Animated.View>
      )}
    </FocusPressable>
    </Enter>
  );
}

// The light button inside the card ("Close answers", "Show answer").
export function LightButton({ label, onPress, disabled, testID, align = "center" }: { label: string; onPress: () => void; disabled?: boolean; testID?: string; align?: "center" | "flex-start" }) {
  const squash = useSquash();
  const [bursts, setBursts] = useState(0);
  return (
    <FocusPressable
      onPress={() => {
        setBursts((n) => n + 1);
        onPress();
      }}
      onPressIn={squash.press}
      onPressOut={squash.release}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      style={{ alignSelf: align, opacity: disabled ? 0.55 : 1 }}
    >
      <Animated.View style={squash.style}>
        <View style={s.light}>
          <T size={22} color="#FFFFFF">
            {label}
          </T>
        </View>
        <Burst bursts={bursts} color="#F5D0FE" size={200} />
      </Animated.View>
    </FocusPressable>
  );
}

// The gold countdown ring (.host-buzzin-countdown 238, .host-openanswer-countdown 120).
export function RingCountdown({ seconds, size, border, font }: { seconds: number; size: number; border: number; font: number }) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (seconds > 5 || prefersReducedMotion()) return;
    pulse.setValue(1.12);
    Animated.spring(pulse, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  }, [seconds, pulse]);
  return (
    <Enter from={{ scale: 0.3 }} duration={480} ease="spring">
    <Animated.View
      style={[s.ring, { width: size, height: size, borderRadius: size / 2, borderWidth: border, transform: [{ scale: pulse }] }, seconds <= 5 && { borderColor: "#FF6B6B" }]}
      testID="countdown"
      accessibilityLiveRegion="polite"
    >
      <DrainRing seconds={seconds} band={border} />
      <T size={font} color={seconds <= 5 ? "#E94560" : "#FF9F43"}>
        {seconds}
      </T>
    </Animated.View>
    </Enter>
  );
}

// The flash when Buzz In opens (.host-buzzin-start-burst): the screen lights up and a white ring
// races out from the middle.
export function StartFlash({ play }: { play: number }) {
  const t = useRef(new Animated.Value(1)).current;
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!play || prefersReducedMotion()) return;
    setShown(true);
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: 760, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(({ finished }) => finished && setShown(false));
  }, [play, t]);
  if (!shown) return null;
  return (
    <View style={s.flashWrap} pointerEvents="none">
      <Animated.View style={[s.flash, { opacity: t.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.75, 0] }) }]} />
      <Animated.View
        style={[
          s.flashRing,
          { opacity: t.interpolate({ inputRange: [0, 0.2, 1], outputRange: [1, 0.9, 0] }), transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.08, 1] }) }] },
        ]}
      />
    </View>
  );
}

const s = StyleSheet.create({
  titleRow: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  title: { letterSpacing: 0.5, textShadowColor: "rgba(116,60,155,0.6)", textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 0 },
  glass: { overflow: "visible", borderRadius: 60, borderWidth: 6, borderColor: "#FC7DBA", shadowColor: "#FF69B4", shadowOpacity: 0.5, shadowRadius: 25, shadowOffset: { width: 0, height: 0 } },
  sparkle: { position: "absolute", right: -18, top: -24, width: 72, height: 72 },
  promptEdge: { backgroundColor: "#A85C23" },
  promptFace: { borderColor: "rgba(255,255,255,0.45)", alignItems: "center", justifyContent: "center", paddingHorizontal: 30 },
  promptLabel: { color: "#FFFFFF", letterSpacing: 1, textShadowColor: "rgba(168,92,35,0.55)", textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 0 },
  light: { height: 56, borderRadius: 40, borderWidth: 4, borderColor: "rgba(255,255,255,0.6)", backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center", paddingHorizontal: 24 },
  ring: { backgroundColor: "#FFFFFF", borderColor: "#FECA57", alignItems: "center", justifyContent: "center", shadowColor: "#FF69B4", shadowOpacity: 0.5, shadowRadius: 12 },
  flashWrap: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  flash: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0, backgroundColor: "rgba(255,240,200,0.9)" },
  flashRing: { width: 1326, height: 1326, borderRadius: 663, borderWidth: 10, borderColor: "#FFFFFF" },
});
