// After one MC question: how the student did, the right answer, the board.
import { StyleSheet, Text, View } from "react-native";
import type { LeaderboardRow, QuestionPayload } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import { AnswerLine, Body, Card, Heading, Pop, useStyles } from "./kit.tsx";
import { Lottie } from "./Lottie.tsx";
import { Leaderboard } from "./Leaderboard.tsx";

export function ResultScreen({
  question,
  correctIndex,
  mine,
  leaderboard,
  playerId,
  origin = "",
}: {
  question: QuestionPayload | null;
  correctIndex: number | null;
  mine: { correct: boolean; points: number; answerIndex: number | null };
  leaderboard: LeaderboardRow[];
  playerId: string;
  origin?: string;
}) {
  const { t } = useI18n();
  const { tokens, night } = useStyles();
  const s = makeStyles(tokens);
  const answered = mine.answerIndex !== null;
  // Never a blaming word: a miss is "so close", no answer is "time's up".
  const kind = mine.correct ? "correct" : answered ? "close" : "timesUp";
  const icon = kind === "correct" ? "✓" : kind === "close" ? "✕" : "⏰";
  const message = kind === "correct" ? t("mcq.resultCorrect") : kind === "close" ? t("mcq.resultClose") : t("mcq.timesUpShort");
  const encourage = kind === "correct" ? t("mcq.encourageKeepGoing") : kind === "close" ? t("mcq.encourageNextTime") : t("mcq.encourageTryNext");
  const total = leaderboard.find((row) => row.id === playerId || row.playerId === playerId)?.score;
  const correctText = correctIndex !== null ? question?.options?.[correctIndex] : "";
  // The tick is the big screen's own animation; the elderly look keeps a still one.
  const lottie = night && kind === "correct" && origin ? `${origin.replace(/\/+$/, "")}/assets/lottie/tick-optimized.json` : "";
  const badge = (
    <View style={[s.badge, { backgroundColor: kind === "correct" ? tokens.color.correct : kind === "close" ? tokens.color.muted : tokens.color.page }]} accessibilityElementsHidden>
      <Text style={s.badgeText}>{icon}</Text>
    </View>
  );

  return (
    <>
      {!!question && <Heading>{t("mcq.questionN", { n: question.questionIndex + 1 })}</Heading>}
      <Card>
        {lottie ? <Lottie url={lottie} style={s.lottie} fallback={badge} /> : <Pop>{badge}</Pop>}
        <Text style={[s.message, { color: kind === "correct" ? tokens.color.correct : tokens.color.ink }]} accessibilityRole="header" testID="result-message">
          {message}
        </Text>
        {/* Points only when there are some: "0" under a miss reads as a mark. */}
        {mine.correct && <Text style={s.points}>{t("mcq.pts", { n: mine.points })}</Text>}
        <Body tone="muted">{encourage}</Body>
        {!night && total !== undefined && <Body>{t("mcq.scoreLabel", { n: total })}</Body>}
      </Card>
      {!!question?.text && !!correctText && (
        <Card>
          <Body tone="muted">{question.text}</Body>
          <Text style={s.label}>{t("mcq.correctAnswer")}</Text>
          <AnswerLine index={correctIndex!} text={correctText} />
        </Card>
      )}
      {!night && leaderboard.length > 0 && (
        <Card>
          <Leaderboard rows={leaderboard} highlightId={playerId} />
        </Card>
      )}
    </>
  );
}

function makeStyles(t: Tokens) {
  const mark = Math.round(t.font.display * 2.2);
  return StyleSheet.create({
    badge: { width: mark, height: mark, borderRadius: mark / 2, alignItems: "center", justifyContent: "center" },
    badgeText: { color: "#FFFFFF", fontSize: Math.round(mark * 0.52), lineHeight: Math.round(mark * 0.68), fontWeight: "900" },
    lottie: { width: 132, height: 132, alignSelf: "center" },
    message: { fontSize: Math.round(t.font.title * 1.2), lineHeight: Math.round(t.font.title * 1.55), fontWeight: "900", textAlign: "center" },
    points: { fontSize: t.font.display, lineHeight: Math.round(t.font.display * 1.2), fontWeight: "900", color: t.color.primary, textAlign: "center" },
    label: { fontSize: t.font.body, fontWeight: "800", color: t.color.ink, textAlign: "center" },
  });
}
