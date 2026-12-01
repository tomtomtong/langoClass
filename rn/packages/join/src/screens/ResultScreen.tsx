// After one MC question: how the student did, the right answer, the board.
import { StyleSheet, Text, View } from "react-native";
import type { LeaderboardRow, QuestionPayload } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import { Body, Card, useStyles } from "./kit.tsx";
import { Leaderboard } from "./Leaderboard.tsx";

const LABELS = ["A", "B", "C", "D", "E", "F"];

export function ResultScreen({
  question,
  correctIndex,
  mine,
  leaderboard,
  playerId,
  elderly,
}: {
  question: QuestionPayload | null;
  correctIndex: number | null;
  mine: { correct: boolean; points: number; answerIndex: number | null };
  leaderboard: LeaderboardRow[];
  playerId: string;
  elderly: boolean;
}) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const answered = mine.answerIndex !== null;
  // Never a blaming word: a miss is "so close", no answer is "time's up".
  const kind = mine.correct ? "correct" : answered ? "close" : "timesUp";
  const icon = kind === "correct" ? "✓" : kind === "close" ? "✕" : "⏰";
  const message = kind === "correct" ? t("mcq.resultCorrect") : kind === "close" ? t("mcq.resultClose") : t("mcq.timesUpShort");
  const encourage =
    kind === "correct" ? t("mcq.encourageKeepGoing") : kind === "close" ? t("mcq.encourageNextTime") : t("mcq.encourageTryNext");
  const total = leaderboard.find((row) => row.id === playerId || row.playerId === playerId)?.score;
  const correctText = correctIndex !== null ? question?.options?.[correctIndex] : "";

  return (
    <>
      <Card>
        <View style={[s.badge, { backgroundColor: kind === "correct" ? tokens.color.correct : tokens.color.muted }]} accessibilityElementsHidden>
          <Text style={s.badgeText}>{icon}</Text>
        </View>
        <Text style={[s.message, { color: kind === "correct" ? tokens.color.correct : tokens.color.ink }]} accessibilityRole="header" testID="result-message">
          {message}
        </Text>
        <Text style={s.points}>{t("mcq.pts", { n: mine.correct ? mine.points : 0 })}</Text>
        <Body tone="muted">{encourage}</Body>
        {total !== undefined && <Body>{t("mcq.scoreLabel", { n: total })}</Body>}
      </Card>
      {!!question?.text && !!correctText && (
        <Card>
          <Body tone="muted">{question.text}</Body>
          <Body>
            {t("mcq.correctAnswer")} {elderly ? "" : `${LABELS[correctIndex!] || ""} `}
            {correctText}
          </Body>
        </Card>
      )}
      {leaderboard.length > 0 && (
        <Card>
          <Leaderboard rows={leaderboard} highlightId={playerId} />
        </Card>
      )}
    </>
  );
}

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    badge: { alignSelf: "center", width: t.minTouch * 1.5, height: t.minTouch * 1.5, borderRadius: t.minTouch, alignItems: "center", justifyContent: "center" },
    badgeText: { color: "#FFFFFF", fontSize: t.font.display * 0.8, fontWeight: "900" },
    message: { fontSize: t.font.title, fontWeight: "800", textAlign: "center" },
    points: { fontSize: t.font.display * 0.7, fontWeight: "900", color: t.color.primary, textAlign: "center" },
  });
}
