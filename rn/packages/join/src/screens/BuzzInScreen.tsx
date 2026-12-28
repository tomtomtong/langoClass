// Buzz In: wait, buzz, then (if first) answer out loud. Others watch the big
// screen; nobody is told they were wrong, and the phone makes no sound.
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useI18n, type Tokens } from "@lango/ui";
import type { BuzzInRoom } from "../activities/useBuzzIn.ts";
import { BALANCED, Body, Card, Clock as TimeLeft, Heading, Title, css, useStyles } from "./kit.tsx";

type Clock = { toLocal(serverTime: unknown): number };

function useSecondsTo(localDeadline: number): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!localDeadline) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [localDeadline]);
  return localDeadline ? Math.max(0, Math.ceil((localDeadline - now) / 1000)) : 0;
}

// The one thing to press on this screen, so it is as big as the phone allows; a ring breathes round it
// while the first tap still counts.
function BuzzButton({ onPress, disabled }: { onPress: () => void; disabled: boolean }) {
  const { t } = useI18n();
  const { width, height } = useWindowDimensions();
  const ring = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (disabled) return;
    let loop: Animated.CompositeAnimation | null = null;
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled?.().then(
      (reduce) => {
        if (!live || reduce) return;
        loop = Animated.loop(Animated.timing(ring, { toValue: 1, duration: 1400, useNativeDriver: Platform.OS !== "web" }));
        loop.start();
      },
      () => {}
    );
    return () => {
      live = false;
      loop?.stop();
      ring.setValue(0);
    };
  }, [disabled, ring]);
  const { adult } = useStyles();
  const size = Math.round(Math.min(264, width - 110, height * (height < 720 ? 0.31 : 0.36)));
  const label = t("buzzin.buzzInBtn");
  const font = [...label].length <= 4 ? size * 0.24 : Math.min(size * 0.2, (size * 1.45) / [...label].length);
  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={{ alignItems: "center", justifyContent: "center", height: size + 44 }}>
      {!disabled && (
        <Animated.View
          pointerEvents="none"
          style={[b.ring, round, { opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0] }), transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] }) }] }]}
        />
      )}
      <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        testID="buzz"
        style={({ pressed }) => [
          b.buzz,
          round,
          !adult && css({ backgroundImage: "radial-gradient(circle at 36% 26%, #FFE9A8, #FECA57 45%, #FF9F43)", boxShadow: pressed ? "0 3px 0 #A85C23" : "0 12px 0 #A85C23, 0 22px 34px rgba(0,0,0,0.3)" }),
          disabled && { opacity: 0.4 },
          pressed && { transform: [{ translateY: 8 }] },
        ]}
      >
        <Text style={[b.buzzText, { fontSize: Math.round(font), lineHeight: Math.round(font * 1.3) }]}>{label}</Text>
      </Pressable>
    </View>
  );
}

export function BuzzInScreen({ room, title, clock, myName = "" }: { room: BuzzInRoom; title: string; clock: Clock; myName?: string }) {
  const { t } = useI18n();
  const { tokens, night } = useStyles();
  const { height } = useWindowDimensions();
  const s = makeStyles(tokens, night);
  const { view, payload, record } = room;
  const joinEndsAt = view.kind === "canBuzz" && view.joinEndsAt ? clock.toLocal(view.joinEndsAt) : 0;
  const joinLeft = useSecondsTo(joinEndsAt);
  const n = Number(payload?.questionIndex);
  const total = Number(payload?.totalQuestions);
  const heading = Number.isFinite(n) && total > 1 ? t("buzzin.titleN", { n: n + 1, total }) : t("buzzin.title");
  const topic = payload?.topic || title;
  const waiting = view.kind === "wait";
  const canBuzz = view.kind === "canBuzz";
  const mine = view.kind === "myTurn";

  // What is happening now, then at most one more line of what to do about it.
  let status = "";
  let more = "";
  switch (view.kind) {
    case "wait":
      status = t("buzzin.waitTeacher");
      break;
    case "canBuzz":
      status = t("buzzin.tapBuzz");
      break;
    case "tooLate":
      status = view.name ? t("buzzin.buzzedFirst", { name: view.name }) : t("buzzin.anotherBuzzed");
      more = view.name ? t("buzzin.watchHintLate") : "";
      break;
    case "watching":
      status = view.name ? t("buzzin.isAnswering", { name: view.name }) : t("buzzin.watchHintLate");
      more = view.name ? t("buzzin.watchHintLate") : "";
      break;
    case "noOne":
      status = t("buzzin.noOneBuzzed");
      break;
    case "myTurn":
      status = view.waitingForTommy
        ? t("buzzin.announcementWait")
        : view.retry
          ? t("buzzin.tryAgainRecord")
          : view.announced
            ? t("buzzin.tapWhenFinished")
            : t("buzzin.speakAnswer");
      break;
    case "analyzing":
      status = t("buzzin.analyzingAnswer");
      break;
    case "retryWait":
      status = view.partial ? t("buzzin.retryOfferPartial") : t("buzzin.retryOfferIncorrect");
      more = t("buzzin.waitingTeacherRetry");
      break;
    case "submitted":
      status = t("buzzin.submitted");
      break;
    case "roundComplete":
      status = t("buzzin.roundComplete");
      break;
  }

  return (
    <>
      <Heading timed side={canBuzz && joinLeft > 0 ? <TimeLeft seconds={joinLeft} urgent={joinLeft <= 3} of={joinEndsAt} label={`${t("buzzin.timerLabel")} ${joinLeft}`} testID="buzz-timer" /> : undefined}>{heading}</Heading>
      <Card>
        {mine && (view.waitingForTommy || !myName) && (
          <View style={s.badge}>
            <Text style={s.badgeText}>{t("buzzin.youBuzzed")}</Text>
          </View>
        )}
        {/* A short phone shows only the question while the student speaks. */}
        {mine && !!myName && !view.waitingForTommy && (record.phase === "idle" || height >= 720) && <Title>{t("buzzin.nameYoureUp", { name: myName })}</Title>}
        {!!topic && <Text style={s.topic}>{topic}</Text>}
        {!(mine && record.phase !== "idle") && !waiting && !canBuzz && <Body live>{status}</Body>}
        {!!more && <Body tone="muted">{more}</Body>}
        {/* A short phone keeps its room for the question; the line above already says what to press. */}
        {mine && !view.waitingForTommy && record.phase === "idle" && height >= 720 && (
          <View style={s.steps}>
            {["buzzin.stepRecord", "buzzin.stepSpeak", "buzzin.stepSubmit"].map((key, index) => (
              <View key={key} style={s.stepRow}>
                <Text style={s.stepN}>{index + 1}</Text>
                <Text style={s.step}>{t(key)}</Text>
              </View>
            ))}
          </View>
        )}
        {!!room.messageKey && <Body live>{t(room.messageKey)}</Body>}
      </Card>
      {(waiting || canBuzz) && (
        <>
          <BuzzButton onPress={room.buzz} disabled={!canBuzz || room.buzzing} />
          <Text style={s.under} accessibilityLiveRegion="polite">
            {status}
          </Text>
        </>
      )}
    </>
  );
}

const b = StyleSheet.create({
  buzz: { alignItems: "center", justifyContent: "center", backgroundColor: "#FEB84D", borderWidth: 6, borderColor: "#FFFDF8" },
  buzzText: { color: "#3A1450", fontWeight: "900", textAlign: "center" },
  ring: { position: "absolute", borderWidth: 8, borderColor: "#FECA57" },
});

function makeStyles(t: Tokens, night: boolean) {
  return StyleSheet.create({
    topic: { fontSize: t.font.title, lineHeight: Math.round(t.font.title * 1.35), color: t.color.ink, textAlign: "center", fontWeight: "800", ...BALANCED },
    badge: { alignSelf: "center", backgroundColor: t.color.correct, paddingHorizontal: t.space.md, paddingVertical: t.space.xs, borderRadius: 999 },
    badgeText: { fontSize: t.font.body, fontWeight: "900", color: "#FFFFFF" },
    under: { fontSize: t.font.body, lineHeight: Math.round(t.font.body * 1.4), fontWeight: "800", textAlign: "center", color: night ? "#FFFFFF" : t.color.ink, ...BALANCED },
    steps: { gap: t.space.sm, padding: t.space.md, borderRadius: t.radius.md, backgroundColor: t.color.page },
    stepRow: { flexDirection: "row", gap: t.space.sm },
    stepN: { minWidth: Math.round(t.font.body * 1.1), fontSize: t.font.body, lineHeight: Math.round(t.font.body * 1.4), fontWeight: "900", color: t.color.primary },
    step: { flex: 1, fontSize: t.font.body, lineHeight: Math.round(t.font.body * 1.4), fontWeight: "700", color: t.color.ink },
  });
}
