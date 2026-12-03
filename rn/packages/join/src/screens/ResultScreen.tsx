// After one MC question: how the student did, the right answer, the board.
import { Platform, StyleSheet, Text, View } from "react-native";
import type { LeaderboardRow, QuestionPayload } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import { Body, Card, useGlass, useStyles } from "./kit.tsx";
import { Lottie } from "./Lottie.tsx";
import { Leaderboard } from "./Leaderboard.tsx";

const LABELS = ["A", "B", "C", "D", "E", "F"];
// The old page's answer marks (public/common.js OPTION_LABELS).
const SHAPES = ["▲", "◆", "●", "■", "★", "⬡"];

export function ResultScreen({
  question,
  correctIndex,
  mine,
  leaderboard,
  playerId,
  elderly,
  origin = "",
}: {
  question: QuestionPayload | null;
  correctIndex: number | null;
  mine: { correct: boolean; points: number; answerIndex: number | null };
  leaderboard: LeaderboardRow[];
  playerId: string;
  elderly: boolean;
  origin?: string;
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
  const glass = useGlass();

  // The standard look is the old join page's result (public/style.css #screen-player-results):
  // "Quick Questions" over a light card with the message, the tick or cross (Lottie) or the alarm
  // clock, the points when right, then the question and the right answer.
  if (glass) {
    const lottie = kind === "correct" ? "tick-optimized.json" : kind === "close" ? "cross.json" : "";
    const base = origin.replace(/\/+$/, "");
    return (
      <View style={g.column}>
        <Text style={g.title} accessibilityRole="header">
          {t("mcq.quickQuestions")}
        </Text>
        <View style={[g.card, web({ backgroundImage: "linear-gradient(165deg, #FDF9FF 0%, #F3ECFF 55%, #E9F4FF 100%)", boxShadow: "0 14px 42px rgba(155,123,255,0.32), inset 0 0 0 1px rgba(255,255,255,0.85)" })]}>
          <Text
            style={[g.message, web({ backgroundImage: kind === "correct" ? "linear-gradient(92deg, #FF4D9D 0%, #C04DF0 55%, #7C5CFF 100%)" : "linear-gradient(92deg, #8F5CF0 0%, #5F7CF9 100%)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextFillColor: "transparent" })]}
            accessibilityRole="header"
            testID="result-message"
          >
            {message}
          </Text>
          {lottie && !!base ? (
            <Lottie url={`${base}/assets/lottie/${lottie}`} style={g.icon} fallback={<Text style={g.emoji}>{icon}</Text>} />
          ) : (
            <Text style={g.emoji} accessibilityElementsHidden>
              ⏰
            </Text>
          )}
          {kind === "correct" && (
            <Text style={[g.points, web({ backgroundImage: "linear-gradient(180deg, #FECA57 0%, #FF9F43 100%)", WebkitBackgroundClip: "text", backgroundClip: "text", WebkitTextFillColor: "transparent", WebkitTextStroke: "4px #fff", paintOrder: "stroke fill" })]}>
              {t("mcq.pts", { n: mine.points })}
            </Text>
          )}
          <Text style={g.encourage}>{encourage}</Text>
          {!!question?.text && !!correctText && (
            <View style={g.info}>
              <Text style={g.question}>{question.text}</Text>
              <Text style={g.correctLabel}>
                {t("mcq.correctAnswer")} <Text style={g.correctValue}>{`${elderly ? "" : `${SHAPES[correctIndex!] || ""} `}${correctText}`}</Text>
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  }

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

const web = (style: Record<string, unknown>): any => (Platform.OS === "web" ? style : null);
const g = StyleSheet.create({
  column: { paddingHorizontal: 0, gap: 0 },
  title: { color: "#FFFFFF", fontSize: 26.13, fontWeight: "900", textAlign: "center", marginBottom: 20 },
  card: { borderRadius: 51, borderWidth: 7, borderColor: "rgba(155,123,255,0.5)", backgroundColor: "#F5F0FF", alignItems: "center", paddingHorizontal: 18, paddingVertical: 22, gap: 12 },
  message: { color: "#7C5CFF", fontSize: 28, fontWeight: "900", textAlign: "center" },
  icon: { width: 154, height: 154 },
  emoji: { fontSize: 78, lineHeight: 96, textAlign: "center" },
  points: { color: "#FF9F43", fontSize: 48, fontWeight: "900", textAlign: "center" },
  encourage: { color: "#7C3AED", fontSize: 25.35, fontWeight: "900", textAlign: "center" },
  info: { alignSelf: "stretch", alignItems: "center", gap: 8, paddingTop: 14, borderTopWidth: 2, borderStyle: "dashed", borderColor: "rgba(162,89,255,0.35)" },
  question: { color: "#743C9B", fontSize: 16.38, fontWeight: "800", textAlign: "center" },
  correctLabel: { color: "#2F2A3A", fontSize: 15.6, fontWeight: "700", textAlign: "center" },
  correctValue: { color: "#12A150", fontWeight: "900" },
});
