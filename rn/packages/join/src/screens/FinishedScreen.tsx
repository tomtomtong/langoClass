// The end of an exercise: the board for this round and the class total;
// a fast quiz also lists each question with the student's answer.
import { StyleSheet, Text, View } from "react-native";
import type { AccuracyRow, AnswerHistoryEntry, AnswerReview, LeaderboardRow } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import { Body, Card, Title, useStyles } from "./kit.tsx";
import { Leaderboard } from "./Leaderboard.tsx";

function rankLine(rows: LeaderboardRow[], playerId: string, t: (key: string, vars?: Record<string, string | number>) => string) {
  const at = rows.findIndex((row) => row.id === playerId || row.playerId === playerId);
  if (at < 0) return t("leaderboard.getOnBoard");
  if (at === 0) return t("leaderboard.firstPlace");
  if (at < 3) return t("leaderboard.podium");
  return t("leaderboard.encourage");
}

export function FinishedScreen({
  exerciseLeaderboard,
  semesterLeaderboard,
  accuracyLeaderboard,
  totalQuestions,
  playerId,
}: {
  exerciseLeaderboard: LeaderboardRow[];
  semesterLeaderboard: LeaderboardRow[];
  accuracyLeaderboard: AccuracyRow[];
  totalQuestions: number;
  playerId: string;
}) {
  const { t } = useI18n();
  const mine = accuracyLeaderboard.find((row) => row.id === playerId);
  return (
    <>
      <Card>
        <Title>{t("leaderboard.exerciseResults")}</Title>
        <Body>{rankLine(exerciseLeaderboard, playerId, t)}</Body>
        {mine && totalQuestions > 0 && <Body tone="correct">{t("leaderboard.correctOfTotal", { correct: mine.correctAnswers, total: totalQuestions })}</Body>}
        <Text style={{ height: 4 }} />
        <Body tone="muted">{t("leaderboard.currentSession")}</Body>
        <Leaderboard rows={exerciseLeaderboard} highlightId={playerId} />
      </Card>
      {semesterLeaderboard.length > 0 && (
        <Card>
          <Body tone="muted">{t("leaderboard.overall")}</Body>
          <Leaderboard rows={semesterLeaderboard} highlightId={playerId} />
        </Card>
      )}
    </>
  );
}

export function FastResultsScreen({
  answerReview,
  answerHistory,
  leaderboard,
  playerId,
  elderly,
}: {
  answerReview: AnswerReview[];
  answerHistory: AnswerHistoryEntry[][];
  leaderboard: LeaderboardRow[];
  playerId: string;
  elderly: boolean;
}) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const label = (index: number) => (elderly ? "" : `${"ABCDEF"[index] || index + 1}. `);
  return (
    <>
      <Card>
        <Title>{t("fast.resultTitle")}</Title>
        <Leaderboard rows={leaderboard} highlightId={playerId} />
      </Card>
      {answerReview.length === 0 ? (
        <Card>
          <Body tone="muted">{t("fast.noReview")}</Body>
        </Card>
      ) : (
        answerReview.map((review) => {
          const entry = (answerHistory[review.questionIndex] || []).find((row) => row.playerId === playerId);
          const answered = entry?.answerIndex !== null && entry?.answerIndex !== undefined;
          const status = !answered ? t("fast.statusNoAnswer") : entry?.correct ? t("fast.statusCorrect") : t("fast.statusIncorrect");
          return (
            <Card key={review.questionIndex}>
              <Text style={s.heading}>{t("fast.questionN", { n: review.questionIndex + 1 })}</Text>
              <Body>{review.text}</Body>
              <View style={s.line}>
                <Text style={s.key}>{t("fast.yourAnswer")}</Text>
                <Text style={s.value}>{answered ? `${label(entry!.answerIndex!)}${review.options[entry!.answerIndex!] ?? ""}` : t("fast.noAnswerSubmitted")}</Text>
              </View>
              <View style={s.line}>
                <Text style={s.key}>{t("fast.correctAnswer")}</Text>
                <Text style={s.value}>{`${label(review.correctIndex)}${review.options[review.correctIndex] ?? ""}`}</Text>
              </View>
              <Text style={[s.status, { color: entry?.correct ? tokens.color.correct : tokens.color.muted }]}>{status}</Text>
            </Card>
          );
        })
      )}
    </>
  );
}

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    heading: { fontSize: t.font.body, fontWeight: "800", color: t.color.muted },
    line: { gap: 2 },
    key: { fontSize: t.font.body * 0.9, color: t.color.muted },
    value: { fontSize: t.font.body, color: t.color.ink, fontWeight: "700" },
    status: { fontSize: t.font.body, fontWeight: "800" },
  });
}
