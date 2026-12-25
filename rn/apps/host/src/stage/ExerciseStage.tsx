// Pieces the exercise screens share on top of the stage (show.tsx): the frame with Dashboard and its
// question, the big orange prompt button, the small button on the cream board ("Show answer") and the
// flash when Buzz In opens.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { FocusPressable } from "../FocusPressable.tsx";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { useI18n } from "@lango/ui";
import { Confirm } from "../kit.tsx";
import { Burst, Enter, prefersReducedMotion, useSquash } from "./Impact.tsx";
import { C, PillButton, T, nunito } from "./kit.tsx";
import { ShowStage, type ShowFact } from "./show.tsx";

// Everything round an exercise: the stage and its title, Dashboard (asks first, then stops the
// exercise), what is happening and the screen's own buttons.
export function ExerciseStageFrame({ title, points, facts, step, steps, canStop = true, onStop, status, actions, children }: { title: string; points?: string; facts?: ShowFact[]; step?: number; steps?: number; canStop?: boolean; onStop: () => void; status?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const { t } = useI18n();
  const [confirm, setConfirm] = useState(false);
  const ask = canStop ? () => setConfirm(true) : null;
  return (
    <>
      <ShowStage title={title} points={points} facts={facts} step={step} steps={steps} onBack={ask} status={status} actions={actions} home={canStop ? <PillButton label={t("common.dashboard")} onPress={() => setConfirm(true)} tone="ghost" height={76} size={30} back testID="stop" /> : null}>
        {children}
      </ShowStage>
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

// The small button on a cream board ("Show answer", "Play feedback").
export function LightButton({ label, onPress, disabled, testID, play }: { label: string; onPress: () => void; disabled?: boolean; testID?: string; play?: boolean }) {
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
      style={{ opacity: disabled ? 0.55 : 1 }}
    >
      <Animated.View style={squash.style}>
        <View style={s.light}>
          {play && <PlayMark size={24} color={C.primaryDeep} />}
          <T size={28} color={C.primaryDeep}>
            {label}
          </T>
        </View>
        <Burst bursts={bursts} color="#F5D0FE" size={200} />
      </Animated.View>
    </FocusPressable>
  );
}

export function PlayMark({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z" fill={color} />
    </Svg>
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
  promptEdge: { backgroundColor: "#A85C23" },
  promptFace: { borderColor: "rgba(255,255,255,0.45)", alignItems: "center", justifyContent: "center", paddingHorizontal: 30 },
  promptLabel: { color: "#FFFFFF", letterSpacing: 1, textShadowColor: "rgba(168,92,35,0.55)", textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 0 },
  light: { flexDirection: "row", gap: 12, height: 68, borderRadius: 34, borderWidth: 3, borderColor: "#CDB3DE", backgroundColor: "#F7EFFA", alignItems: "center", justifyContent: "center", paddingHorizontal: 30 },
  flashWrap: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  flash: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0, backgroundColor: "rgba(255,240,200,0.9)" },
  flashRing: { width: 1326, height: 1326, borderRadius: 663, borderWidth: 10, borderColor: "#FFFFFF" },
});
