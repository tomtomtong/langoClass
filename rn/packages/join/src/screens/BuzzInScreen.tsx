// Buzz In: wait, buzz, then (if first) answer out loud. Others watch the big
// screen; nobody is told they were wrong, and the phone makes no sound.
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useI18n, type Tokens } from "@lango/ui";
import type { BuzzInRoom } from "../activities/useBuzzIn.ts";
import { RecordButton } from "./RecordButton.tsx";
import { Body, Card, Title, useStyles } from "./kit.tsx";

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

export function BuzzInScreen({ room, title, clock }: { room: BuzzInRoom; title: string; clock: Clock }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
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
