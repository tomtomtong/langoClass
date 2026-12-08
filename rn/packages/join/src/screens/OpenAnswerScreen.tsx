// "Everyone answers": record a spoken answer while the window is open, then
// see a kind result. Warm-ups and "say it with me" only say thank you.
import { StyleSheet, Text, View } from "react-native";
import { openAnswerResult, openAnswerStatusKey } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import type { OpenAnswerRoom } from "../activities/useOpenAnswer.ts";
import { RecordButton } from "./RecordButton.tsx";
import { Body, Card, ListenBar, Title, css, useGlass, useStyles } from "./kit.tsx";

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
  const canRecord = answering && !mine && room.turn !== "other" && (seconds > 0 || record.phase !== "idle");
  const result = mine ? openAnswerResult(mine) : null;
  const toneColor = result?.tone === "correct" ? tokens.color.correct : result?.tone === "partial" ? tokens.color.selection : tokens.color.ink;
  const glass = useGlass();

  // The standard look is the old join page's (public/style.css .openanswer-*): the title, a white
  // card with the question, one line and the gold clock; the record button is in the bar below.
  if (glass)
    return (
      <View style={o.shell}>
        <Text style={[o.title, css({ WebkitTextStroke: "4px #d17bea", paintOrder: "stroke fill", textShadow: "2px 2px 4px rgba(0,0,0,0.3)" })]} accessibilityRole="header">
          {t("openAnswer.title")}
        </Text>
        <View style={[o.card, css({ boxShadow: "2px 4px 30px #ffb1ed" })]}>
          {Number.isFinite(n) && total > 1 && <Text style={o.meta}>{t("openAnswer.questionOf", { n: n + 1, total })}</Text>}
          {!!(round?.topic || title) && <Text style={o.topic}>{round?.topic || title}</Text>}
          {record.phase !== "recording" && (
            <Text style={o.status} accessibilityLiveRegion="polite">
              {t(status.key, status.vars)}
            </Text>
          )}
          {answering && !mine && room.turn !== "other" && record.phase === "idle" && (
            <View style={o.ring} accessibilityLabel={`${seconds}`}>
              <Text style={[o.ringText, seconds <= 5 && { color: "#E11D48" }]}>{seconds}</Text>
            </View>
          )}
          {!!room.messageKey && <Text style={o.status}>{t(room.messageKey)}</Text>}
          {result && (
            <View style={o.result} testID="openanswer-result">
              <Text style={[o.verdict, { color: result.tone === "correct" ? "#2F8A2A" : result.tone === "partial" ? "#C2410C" : "#743C9B" }]}>{t(result.verdictKey)}</Text>
              {!!result.noteKey && <Text style={o.note}>{t(result.noteKey)}</Text>}
              {result.points > 0 && <Text style={o.points}>{t("openAnswer.points", { n: result.points })}</Text>}
              {!!result.said && (
                <View style={o.block}>
                  <Text style={o.label}>{t("openAnswer.youSaid")}</Text>
                  <Text style={[o.note, { fontStyle: "italic" }]}>“{result.said}”</Text>
                </View>
              )}
              {result.scores.map((row) => (
                <View key={row.metric} style={o.block}>
                  <Text style={o.label}>
                    {t(row.key)}
                    {row.score !== null ? ` ${row.score}` : ""}
                  </Text>
                  {!!row.note && <Text style={o.note}>{row.note}</Text>}
                </View>
              ))}
              {!!result.analysis && <Text style={o.note}>{result.analysis}</Text>}
              {!!result.feedback && (
                <View style={o.block}>
                  <Text style={o.label}>{t("buzzin.uncleSays")}</Text>
                  <Text style={o.note}>{result.feedback}</Text>
                </View>
              )}
            </View>
          )}
        </View>
      </View>
    );

  return (
    <Card>
      <Title>{t("openAnswer.title")}</Title>
      {Number.isFinite(n) && total > 1 && <Text style={s.meta}>{t("openAnswer.questionOf", { n: n + 1, total })}</Text>}
      {!!(round?.topic || title) && <Text style={s.topic}>{round?.topic || title}</Text>}
      {answering && !mine && room.turn !== "other" && record.phase === "idle" && (
        <Text style={[s.timer, seconds <= 5 && { color: tokens.color.wrong }]} accessibilityLabel={`${seconds}`}>
          {seconds}s
        </Text>
      )}
      {!(record.phase === "recording") && <Body live>{t(status.key, status.vars)}</Body>}
      {canRecord && <RecordButton {...record} onPress={room.toggleRecord} />}
      {!!room.messageKey && <Body live>{t(room.messageKey)}</Body>}
      {result && (
        <View style={s.result} testID="openanswer-result">
          <Text style={[s.verdict, { color: toneColor }]}>{t(result.verdictKey)}</Text>
          {!!result.noteKey && <Body>{t(result.noteKey)}</Body>}
          {result.points > 0 && <Text style={[s.points, { color: tokens.color.correct }]}>{t("openAnswer.points", { n: result.points })}</Text>}
          {!!result.said && (
            <View style={s.block}>
              <Text style={s.label}>{t("openAnswer.youSaid")}</Text>
              <Text style={s.said}>“{result.said}”</Text>
            </View>
          )}
          {result.scores.map((row) => (
            <View key={row.metric} style={s.scoreRow}>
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
      )}
    </Card>
  );
}

// The bar under an open question: the record button while the student can answer, else "Listen first".
export function OpenAnswerBar({ room }: { room: OpenAnswerRoom }) {
  const { round, mine, record } = room;
  const seconds = Math.ceil(room.remainingMs / 1000);
  const canRecord = round?.phase === "answering" && !mine && room.turn !== "other" && (seconds > 0 || record.phase !== "idle");
  if (!canRecord) return <ListenBar hintKey="join.barSoon" />;
  return (
    <ListenBar>
      <RecordButton {...record} bar onPress={room.toggleRecord} />
    </ListenBar>
  );
}

const o = StyleSheet.create({
  shell: { alignItems: "center", gap: 24, marginTop: 8, marginHorizontal: -2 },
  title: { color: "#FFFFFF", fontSize: 36, fontWeight: "900", textAlign: "center" },
  card: { alignSelf: "stretch", paddingVertical: 28, paddingHorizontal: 24, borderWidth: 8, borderColor: "rgba(162,89,255,0.6)", borderRadius: 48, backgroundColor: "rgba(255,255,255,0.92)", alignItems: "center", gap: 18 },
  meta: { color: "#5C3A78", fontSize: 15, fontWeight: "800", textAlign: "center" },
  topic: { color: "#743C9B", fontSize: 24, fontWeight: "900", lineHeight: 30, textAlign: "center" },
  status: { color: "#5C3A78", fontSize: 17, fontWeight: "800", lineHeight: 24, textAlign: "center" },
  ring: { width: 88, height: 88, borderRadius: 44, borderWidth: 8, borderColor: "#FECA57", backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  ringText: { color: "#FF9F43", fontSize: 40, fontWeight: "900" },
  result: { alignSelf: "stretch", gap: 10, borderTopWidth: 2, borderStyle: "dashed", borderTopColor: "rgba(162,89,255,0.35)", paddingTop: 14 },
  verdict: { fontSize: 24, fontWeight: "900", textAlign: "center" },
  points: { color: "#FF9F43", fontSize: 24, fontWeight: "900", textAlign: "center" },
  block: { gap: 2 },
  label: { color: "#743C9B", fontSize: 15, fontWeight: "900" },
  note: { color: "#3B1F55", fontSize: 15, fontWeight: "700", lineHeight: 21 },
});

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    meta: { fontSize: t.font.body, color: t.color.muted, textAlign: "center" },
    topic: { fontSize: t.font.title, color: t.color.ink, textAlign: "center", fontWeight: "700" },
    timer: { fontSize: t.font.display, color: t.color.ink, textAlign: "center", fontWeight: "900" },
    result: { gap: t.space.sm, borderTopWidth: 1, borderTopColor: t.color.line, paddingTop: t.space.md },
    verdict: { fontSize: t.font.title, fontWeight: "800", textAlign: "center" },
    points: { fontSize: t.font.title, fontWeight: "800", textAlign: "center" },
    block: { gap: t.space.xs },
    label: { fontSize: t.font.body, color: t.color.ink, fontWeight: "800" },
    said: { fontSize: t.font.body, color: t.color.ink, fontStyle: "italic" },
    scoreRow: { gap: 2 },
    note: { fontSize: t.font.body, color: t.color.ink, lineHeight: Math.round(t.font.body * 1.4) },
  });
}
