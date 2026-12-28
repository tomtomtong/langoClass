// "Everyone answers": record a spoken answer while the window is open, then
// see a kind result. Warm-ups and "say it with me" only say thank you.
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, StyleSheet, Text, View } from "react-native";
import { openAnswerResult, openAnswerStatusKey } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import type { OpenAnswerRoom } from "../activities/useOpenAnswer.ts";
import { BALANCED, Body, Card, Clock, Heading, HintBar, useStyles, isAdult } from "./kit.tsx";

export function OpenAnswerScreen({ room, title }: { room: OpenAnswerRoom; title: string }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const { round, mine, record } = room;
  const answering = round?.phase === "answering";
  const status = openAnswerStatusKey(round, mine, room.myId);
  const n = Number(round?.questionIndex);
  const total = Number(round?.totalQuestions);
  const seconds = Math.ceil(room.remainingMs / 1000);
  const result = mine ? openAnswerResult(mine) : null;
  const toneColor = result?.tone === "correct" ? tokens.color.correct : result?.tone === "partial" ? tokens.color.selection : tokens.color.ink;
  const timed = answering && !mine && room.turn !== "other" && (record.phase === "idle" || record.phase === "recording");

  return (
    <>
      <Heading timed note={Number.isFinite(n) && total > 1 ? t("openAnswer.questionOf", { n: n + 1, total }) : ""} side={timed ? <Clock seconds={seconds} urgent={seconds <= 5} of={`${n}`} /> : undefined}>
        {t("openAnswer.title")}
      </Heading>
      <Card>
        {!!(round?.topic || title) && <Text style={s.topic}>{round?.topic || title}</Text>}
        {!(record.phase === "recording") && <Body live>{t(status.key, status.vars)}</Body>}
        {record.phase === "sending" ? <ProcessingSteps /> : !!room.messageKey && <Body live>{t(room.messageKey)}</Body>}
      </Card>
      {result && (
        <Card>
          <View style={s.result} testID="openanswer-result">
            <Text style={[s.verdict, { color: toneColor }]}>{t(result.verdictKey)}</Text>
            {!!result.noteKey && <Body>{t(result.noteKey)}</Body>}
            {result.points > 0 && <Text style={s.points}>{t("openAnswer.points", { n: result.points })}</Text>}
            {!!result.said && (
              <View style={s.block}>
                <Text style={s.label}>{t("openAnswer.youSaid")}</Text>
                <Text style={s.note}>“{result.said}”</Text>
              </View>
            )}
            {result.scores.map((row) => (
              <View key={row.metric} style={s.block}>
                <Text style={s.label}>
                  {t(row.key)}
                  {row.score !== null ? ` ${row.score}` : ""}
                </Text>
                {!!row.note && <Text style={s.note}>{row.note}</Text>}
              </View>
            ))}
            {!!result.analysis && <Text style={s.note}>{result.analysis}</Text>}
            {!!result.feedback && (
              <View style={s.block}>
                <Text style={s.label}>{t("buzzin.uncleSays")}</Text>
                <Text style={s.note}>{result.feedback}</Text>
              </View>
            )}
          </View>
        </Card>
      )}
    </>
  );
}

// After "stop" the recording is sent and written down, which takes a few seconds. Instead of one grey line the
// student sees the steps go by, so the phone never looks stuck. The steps are a guess at the wait (the room answers
// when it is done); after a while it asks them kindly to keep the screen open. The step in progress breathes slowly,
// and stays still under reduced motion.
const PROC_KEYS = ["openAnswer.procSend", "openAnswer.procListen", "openAnswer.procSoon"];
export function ProcessingSteps() {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const [stage, setStage] = useState(0);
  const [slow, setSlow] = useState(false);
  const breathe = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const timers = [setTimeout(() => setStage(1), 1500), setTimeout(() => setStage(2), 6000), setTimeout(() => setSlow(true), 9000)];
    let loop: Animated.CompositeAnimation | null = null;
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled?.().then(
      (reduce) => {
        if (!live || reduce) return;
        loop = Animated.loop(Animated.sequence([Animated.timing(breathe, { toValue: 1.25, duration: 800, useNativeDriver: false }), Animated.timing(breathe, { toValue: 1, duration: 800, useNativeDriver: false })]));
        loop.start();
      },
      () => {}
    );
    return () => {
      live = false;
      timers.forEach(clearTimeout);
      loop?.stop();
    };
  }, [breathe]);
  const ink = tokens.color.ink;
  const done = tokens.color.correct;
  const now = isAdult(tokens) ? tokens.color.primary : "#B11980";
  const size = Math.round(tokens.font.body * 1.4);
  return (
    <View style={p.box} accessibilityLiveRegion="polite" testID="openanswer-processing">
      {PROC_KEYS.map((key, i) => (
        <View key={key} style={[p.row, { opacity: i <= stage ? 1 : 0.4 }]}>
          {i < stage ? (
            <View style={[p.mark, { width: size, height: size, borderRadius: size / 2, backgroundColor: done, borderColor: done }]}>
              <Text style={p.tick}>✓</Text>
            </View>
          ) : (
            <Animated.View style={[p.mark, { width: size, height: size, borderRadius: size / 2, borderColor: i === stage ? now : ink }, i === stage && { transform: [{ scale: breathe }] }]}>
              {i === stage && <View style={[{ backgroundColor: now, width: size / 2, height: size / 2, borderRadius: size / 4 }]} />}
            </Animated.View>
          )}
          <Text style={[p.text, { color: ink, fontSize: Math.round(tokens.font.body * 1.15) }]}>{t(key)}</Text>
        </View>
      ))}
      {slow && <Text style={[p.text, { color: ink, fontSize: tokens.font.body }]}>{t("openAnswer.procSlow")}</Text>}
    </View>
  );
}

const p = StyleSheet.create({
  box: { alignSelf: "stretch", gap: 12, paddingVertical: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  mark: { borderWidth: 3, alignItems: "center", justifyContent: "center" },
  tick: { color: "#FFFFFF", fontWeight: "900", fontSize: 14, lineHeight: 16 },
  text: { fontWeight: "800", flexShrink: 1 },
});

// Whether the student can record an answer right now. The big round button at the bottom
// then records it (JoinRoom); otherwise the bar under the question says it is coming.
export function openAnswerCanRecord(room: OpenAnswerRoom): boolean {
  const { round, mine, record } = room;
  const seconds = Math.ceil(room.remainingMs / 1000);
  return round?.phase === "answering" && !mine && room.turn !== "other" && (seconds > 0 || record.phase !== "idle");
}

export function OpenAnswerBar({ room }: { room: OpenAnswerRoom }) {
  // Only while it really is coming: not once the student has answered or the time is up.
  if (openAnswerCanRecord(room) || room.mine || (room.round && room.round.phase !== "ready")) return null;
  return <HintBar hintKey="join.barSoon" />;
}

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    topic: { fontSize: t.font.title, lineHeight: Math.round(t.font.title * 1.35), color: t.color.ink, textAlign: "center", fontWeight: "800", ...BALANCED },
    result: { gap: t.space.md },
    verdict: { fontSize: Math.round(t.font.title * 1.15), lineHeight: Math.round(t.font.title * 1.5), fontWeight: "900", textAlign: "center" },
    points: { fontSize: Math.round(t.font.display * 0.85), fontWeight: "900", textAlign: "center", color: t.color.primary },
    block: { gap: t.space.xs, padding: t.space.md, borderRadius: t.radius.md, backgroundColor: t.color.page },
    label: { fontSize: t.font.body, color: t.color.ink, fontWeight: "900" },
    note: { fontSize: t.font.body, color: t.color.ink, lineHeight: Math.round(t.font.body * 1.45) },
  });
}
