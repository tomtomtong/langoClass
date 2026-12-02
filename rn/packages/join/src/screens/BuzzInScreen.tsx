// Buzz In: wait, buzz, then (if first) answer out loud. Others watch the big
// screen; nobody is told they were wrong, and the phone makes no sound.
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useI18n, type Tokens } from "@lango/ui";
import type { BuzzInRoom } from "../activities/useBuzzIn.ts";
import { RecordButton } from "./RecordButton.tsx";
import { Body, Card, Title, css, useGlass, useStyles } from "./kit.tsx";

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

export function BuzzInScreen({ room, title, clock, myName = "" }: { room: BuzzInRoom; title: string; clock: Clock; myName?: string }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const glass = useGlass();
  const { height } = useWindowDimensions();
  const { view, payload, record } = room;
  const joinEndsAt = view.kind === "canBuzz" && view.joinEndsAt ? clock.toLocal(view.joinEndsAt) : 0;
  const joinLeft = useSecondsTo(joinEndsAt);
  const n = Number(payload?.questionIndex);
  const total = Number(payload?.totalQuestions);
  const heading = Number.isFinite(n) && total > 1 ? t("buzzin.titleN", { n: n + 1, total }) : t("buzzin.title");
  const topic = payload?.topic || title;

  let status = "";
  let tone: "ink" | "correct" = "ink";
  let body = null;
  switch (view.kind) {
    case "wait":
      status = t("buzzin.waitTeacher");
      break;
    case "canBuzz":
      status = t("buzzin.tapBuzz");
      body = (
        <Pressable
          onPress={room.buzz}
          disabled={room.buzzing}
          accessibilityRole="button"
          testID="buzz"
          style={({ pressed }) => [s.buzz, room.buzzing && s.disabled, pressed && s.pressed]}
        >
          <Text style={s.buzzText}>{t("buzzin.buzzInBtn")}</Text>
          {joinLeft > 0 && <Text style={s.buzzTime}>{joinLeft}s</Text>}
        </Pressable>
      );
      break;
    case "tooLate":
      status = view.name ? t("buzzin.buzzedFirst", { name: view.name }) : t("buzzin.anotherBuzzed");
      body = <Body>{t("buzzin.watchHintLate")}</Body>;
      break;
    case "watching":
      status = view.name ? t("buzzin.isAnswering", { name: view.name }) : t("buzzin.watchHintLate");
      body = <Body>{t("buzzin.watchHintLate")}</Body>;
      break;
    case "noOne":
      status = t("buzzin.noOneBuzzed");
      break;
    case "myTurn": {
      tone = "correct";
      status = view.waitingForTommy
        ? t("buzzin.announcementWait")
        : view.retry
          ? t("buzzin.tryAgainRecord")
          : view.announced
            ? t("buzzin.tapWhenFinished")
            : t("buzzin.speakAnswer");
      body = (
        <>
          {!view.waitingForTommy && record.phase === "idle" && (
            <View style={s.steps}>
              {["buzzin.stepRecord", "buzzin.stepSpeak", "buzzin.stepSubmit"].map((key, index) => (
                <Text key={key} style={s.step}>
                  {index + 1}. {t(key)}
                </Text>
              ))}
            </View>
          )}
          <RecordButton {...record} disabled={view.waitingForTommy} onPress={room.toggleRecord} />
        </>
      );
      break;
    }
    case "analyzing":
      status = t("buzzin.analyzingAnswer");
      break;
    case "retryWait":
      status = view.partial ? t("buzzin.retryOfferPartial") : t("buzzin.retryOfferIncorrect");
      body = <Body>{t("buzzin.waitingTeacherRetry")}</Body>;
      break;
    case "submitted":
      status = t("buzzin.submitted");
      break;
    case "roundComplete":
      status = t("buzzin.roundComplete");
      break;
  }

  // The standard look is the old join page's (public/style.css .join-page #screen-room-buzzin): the
  // title at the top, then a white card in the middle with its own title, the question, one
  // status line and the orange Buzz In button (there, but greyed, until the teacher opens it).
  if (glass) {
    const cardTitle =
      view.kind === "tooLate" ? t("buzzin.tooLate") : view.kind === "watching" ? t("buzzin.watchListen") : view.kind === "myTurn" && record.phase === "recording"
            ? t("buzzin.recordingTitle")
            : view.kind === "myTurn" && view.retry
              ? t("buzzin.retryPromptLabel")
              : view.kind === "myTurn" && !view.waitingForTommy
                ? t("buzzin.nameYoureUp", { name: myName || t("leaderboard.player") })
                : t("buzzin.recordTitle");
    const myTurnReady = view.kind === "myTurn" && !view.waitingForTommy;
    const canBuzz = view.kind === "canBuzz";
    const outline = css({ WebkitTextStroke: "3px #d17bea", paintOrder: "stroke fill", textShadow: "2px 2px 4px rgba(0,0,0,0.3)" });
    return (
      <View style={[b.shell, { minHeight: Math.max(480, height - 76) }]}>
        <Text style={[b.title, outline]} accessibilityRole="header" accessibilityLabel={heading}>
          {t("buzzin.title")}
        </Text>
        <View style={b.main}>
          <View style={[b.panel, css({ boxShadow: "2px 4px 30px #ffb1ed", backdropFilter: "blur(100px)" })]}>
            <View style={b.cardTitle}>
              <Text style={[b.title, outline]}>{cardTitle}</Text>
              {!!topic && <Text style={b.topic}>{topic}</Text>}
            </View>
            {view.kind === "myTurn" && view.waitingForTommy && <Text style={b.selected}>{t("buzzin.youBuzzed")}</Text>}
            {view.kind !== "myTurn" || record.phase === "idle" ? (
              <Text style={[b.status, myTurnReady && b.turnStatus]} accessibilityLiveRegion="polite">
                {status}
              </Text>
            ) : null}
            {view.kind === "myTurn" && <RecordButton {...record} disabled={view.waitingForTommy} onPress={room.toggleRecord} />}
            {canBuzz && joinLeft > 0 && (
              <View style={[b.timer, css({ backgroundImage: "linear-gradient(180deg, #feca57 0%, #ff9f43 100%)", boxShadow: "inset 0 -2px 2px rgba(0,0,0,0.1), 0 8px 0 rgba(0,0,0,0.18)" })]} accessibilityLabel={`${t("buzzin.timerLabel")} ${joinLeft}`} testID="buzz-timer">
                <Text style={[b.timerLabel, css({ textShadow: "0 2px 0 rgba(0,0,0,0.15)" })]}>{t("buzzin.timerLabel")}</Text>
                <Text style={[b.timerValue, css({ textShadow: "0 2px 0 rgba(0,0,0,0.15)" })]}>{joinLeft}</Text>
              </View>
            )}
            {(view.kind === "wait" || canBuzz) && (
              <Pressable
                onPress={room.buzz}
                disabled={!canBuzz || room.buzzing}
                accessibilityRole="button"
                accessibilityState={{ disabled: !canBuzz || room.buzzing }}
                testID="buzz"
                style={({ pressed }) => [
                  b.buzz,
                  css({ backgroundImage: "linear-gradient(180deg, #feca57 0%, #ff9f43 100%)", boxShadow: pressed && canBuzz ? "inset 0 -2px 2px rgba(0,0,0,0.1), 0 4px 0 rgba(0,0,0,0.2), 0 2px 1px rgba(0,0,0,0.2)" : "inset 0 -2px 2px rgba(0,0,0,0.1), 0 10px 0 rgba(0,0,0,0.2), 0 4px 1px rgba(0,0,0,0.25)" }),
                  (!canBuzz || room.buzzing) && { opacity: 0.55 },
                ]}
              >
                <Text style={[b.buzzText, css({ textShadow: "0 2px 0 rgba(0,0,0,0.15)" })]}>
                  {t("buzzin.buzzInBtn")}
                </Text>
              </Pressable>
            )}
            {(view.kind === "tooLate" || view.kind === "watching" || view.kind === "retryWait") && <Text style={b.hint}>{view.kind === "retryWait" ? t("buzzin.waitingTeacherRetry") : t("buzzin.watchHintLate")}</Text>}
            {!!room.messageKey && (
              <Text style={b.hint} accessibilityLiveRegion="polite">
                {t(room.messageKey)}
              </Text>
            )}
          </View>
        </View>
      </View>
    );
  }

  return (
    <Card>
      <Title>{heading}</Title>
      {!!topic && <Text style={s.topic}>{topic}</Text>}
      {view.kind === "myTurn" && <Text style={s.badge}>{t("buzzin.youBuzzed")}</Text>}
      <Body live tone={tone}>
        {status}
      </Body>
      {body}
      {!!room.messageKey && <Body live>{t(room.messageKey)}</Body>}
    </Card>
  );
}

const b = StyleSheet.create({
  shell: { alignItems: "center", marginHorizontal: -2 },
  title: { color: "#FFFFFF", fontSize: 28, fontWeight: "900", letterSpacing: 0.9, textAlign: "center" },
  main: { flex: 1, alignSelf: "stretch", justifyContent: "center", paddingTop: 28, paddingBottom: 20 },
  panel: { minHeight: 236, paddingVertical: 28, paddingHorizontal: 22, borderWidth: 7, borderColor: "rgba(162,89,255,0.6)", borderRadius: 46, alignItems: "center", justifyContent: "center", gap: 10, backgroundColor: "rgba(255,255,255,0.9)" },
  cardTitle: { alignSelf: "stretch", alignItems: "center", gap: 10 },
  topic: { alignSelf: "stretch", paddingVertical: 14, paddingHorizontal: 16, borderRadius: 22, backgroundColor: "#F4EDFF", color: "#4B2A6E", fontSize: 16, fontWeight: "800", textAlign: "center" },
  selected: { color: "#2F8A2A", fontSize: 16, fontWeight: "900", textAlign: "center", marginVertical: 10 },
  status: { color: "#B11980", fontSize: 16, fontWeight: "900", textAlign: "center" },
  turnStatus: { color: "#526579", fontWeight: "700" },
  hint: { color: "#5B1848", fontSize: 15, fontWeight: "800", textAlign: "center" },
  buzz: { alignSelf: "stretch", marginTop: 14, minHeight: 64, paddingTop: 12, paddingBottom: 20, paddingHorizontal: 18, borderRadius: 100, borderWidth: 3, borderColor: "rgba(255,255,255,0.5)", backgroundColor: "#FFB54D", alignItems: "center", justifyContent: "center" },
  timer: { marginTop: 14, minWidth: 168, minHeight: 60, paddingTop: 10, paddingBottom: 14, paddingHorizontal: 22, borderRadius: 100, borderWidth: 3, borderColor: "rgba(255,255,255,0.5)", backgroundColor: "#FFB54D", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  timerLabel: { color: "#FFFFFF", fontSize: 18, fontWeight: "900", letterSpacing: 0.36 },
  timerValue: { color: "#FFFFFF", fontSize: 30, fontWeight: "900", lineHeight: 30 },
  buzzText: { color: "#FFFFFF", fontSize: 22, fontWeight: "900", lineHeight: 28, letterSpacing: 0.48 },
});

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    topic: { fontSize: t.font.title, color: t.color.ink, textAlign: "center", fontWeight: "700" },
    badge: { alignSelf: "center", fontSize: t.font.body, fontWeight: "800", color: t.color.onPrimary, backgroundColor: t.color.correct, paddingHorizontal: t.space.md, paddingVertical: t.space.xs, borderRadius: t.radius.md, overflow: "hidden" },
    buzz: {
      minHeight: Math.max(140, t.minTouch * 2.2),
      borderRadius: t.radius.lg,
      backgroundColor: t.color.primary,
      alignItems: "center",
      justifyContent: "center",
      gap: t.space.xs,
    },
    buzzText: { color: t.color.onPrimary, fontSize: t.font.display, fontWeight: "900" },
    buzzTime: { color: t.color.onPrimary, fontSize: t.font.body, fontWeight: "700" },
    disabled: { opacity: 0.45 },
    pressed: { transform: [{ scale: 0.97 }] },
    steps: { gap: t.space.xs },
    step: { fontSize: t.font.body, color: t.color.ink },
  });
}
