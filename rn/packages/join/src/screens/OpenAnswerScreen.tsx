// "Everyone answers": record a spoken answer while the window is open, then
// see a kind result. Warm-ups and "say it with me" only say thank you.
import { StyleSheet, Text, View } from "react-native";
import { openAnswerResult, openAnswerStatusKey } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import type { OpenAnswerRoom } from "../activities/useOpenAnswer.ts";
import { RecordButton } from "./RecordButton.tsx";
import { Body, Card, Title, useStyles } from "./kit.tsx";

export function OpenAnswerScreen({ room, title }: { room: OpenAnswerRoom; title: string }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const { round, mine, record } = room;
  const answering = round?.phase === "answering";
  const status = openAnswerStatusKey(round, mine);
  const n = Number(round?.questionIndex);
  const total = Number(round?.totalQuestions);
  const seconds = Math.ceil(room.remainingMs / 1000);
  const canRecord = answering && !mine && (seconds > 0 || record.phase !== "idle");
  const result = mine ? openAnswerResult(mine) : null;
  const toneColor = result?.tone === "correct" ? tokens.color.correct : result?.tone === "partial" ? tokens.color.selection : tokens.color.ink;

  return (
    <Card>
      <Title>{t("openAnswer.title")}</Title>
      {Number.isFinite(n) && total > 1 && <Text style={s.meta}>{t("openAnswer.questionOf", { n: n + 1, total })}</Text>}
      {!!(round?.topic || title) && <Text style={s.topic}>{round?.topic || title}</Text>}
      {answering && !mine && record.phase === "idle" && (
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
