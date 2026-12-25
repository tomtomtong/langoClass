// The end of an exercise: the student's own place first, then the board for this round and the class
// total; a fast quiz also lists each question with the student's answer.
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { AccuracyRow, AnswerHistoryEntry, AnswerReview, LeaderboardRow } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import { AnswerLine, Body, Card, Heading, css, useStyles } from "./kit.tsx";
import { Leaderboard, placeOf, placeText } from "./Leaderboard.tsx";

type T = (key: string, vars?: Record<string, string | number>) => string;

function cheerFor(rows: LeaderboardRow[], place: number, t: T): string {
  if (!place) return t("leaderboard.getOnBoard");
  if (place === 1) return t("leaderboard.firstPlace");
  if (place <= 3) return t("leaderboard.podium");
  if (place <= Math.ceil(rows.length * 0.3)) return t("leaderboard.topClassEncourage");
  const gap = Number(rows[place - 2]?.score || 0) - Number(rows[place - 1]?.score || 0);
  return gap > 0 ? t("leaderboard.ptsToClimb", { n: gap.toLocaleString() }) : t("leaderboard.stillClimbing");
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
  const { tokens, big } = useStyles();
  const s = makeStyles(tokens);
  const [overall, setOverall] = useState(false);
  const correct = accuracyLeaderboard.find((row) => row.id === playerId)?.correctAnswers ?? null;
  const hasClass = semesterLeaderboard.length > 0;
  // The elderly look shows both boards under each other: nothing behind a tab.
  if (big)
    return (
      <>
        <Heading>{t("leaderboard.title")}</Heading>
        <MyPlace rows={exerciseLeaderboard} playerId={playerId} correct={correct} total={totalQuestions} />
        <Card>
          <Text style={s.label}>{t("leaderboard.currentSession")}</Text>
          <Leaderboard rows={exerciseLeaderboard} highlightId={playerId} />
        </Card>
        {hasClass && (
          <Card>
            <Text style={s.label}>{t("leaderboard.overall")}</Text>
            <Leaderboard rows={semesterLeaderboard} highlightId={playerId} />
          </Card>
        )}
      </>
    );

  const showClass = overall && hasClass;
  const rows = showClass ? semesterLeaderboard : exerciseLeaderboard;
  const tabs = [
    { key: "current", label: t("leaderboard.currentSession"), on: !showClass },
    { key: "overall", label: t("leaderboard.overall"), on: showClass },
  ];
  return (
    <>
      <Heading>{t("leaderboard.title")}</Heading>
      {hasClass && (
        <View style={s.tabs} accessibilityRole="tablist">
          {tabs.map((tab) => (
            <Pressable key={tab.key} onPress={() => setOverall(tab.key === "overall")} accessibilityRole="tab" accessibilityState={{ selected: tab.on }} testID={`leaderboard-tab-${tab.key}`} style={[s.tab, tab.on && s.tabOn]}>
              <Text style={[s.tabText, tab.on && s.tabTextOn]}>{tab.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <MyPlace rows={rows} playerId={playerId} correct={showClass ? null : correct} total={totalQuestions} />
      <Card>
        <Text style={s.label}>{placeOf(rows, playerId) > 3 ? t("leaderboard.nearYou") : t("leaderboard.topOfClass")}</Text>
        <Leaderboard rows={rows} highlightId={playerId} near />
      </Card>
    </>
  );
}

// The student's own place, gold for the first three.
function MyPlace({ rows, playerId, correct, total }: { rows: LeaderboardRow[]; playerId: string; correct: number | null; total: number }) {
  const { t, locale } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const place = placeOf(rows, playerId);
  const podium = place > 0 && place <= 3;
  return (
    <View style={[s.me, podium && s.mePodium, podium && css({ backgroundImage: "linear-gradient(160deg, #FFF3C9, #FECA57)" })]} testID="leaderboard-me">
      <Text style={s.meLabel}>{t("leaderboard.yourPlace")}</Text>
      <Text style={s.place}>{place ? placeText(locale, place) : "—"}</Text>
      <Text style={s.points}>{t("leaderboard.pts", { n: Number(rows[place - 1]?.score || 0).toLocaleString() })}</Text>
      {correct !== null && <Text style={s.meLine}>{total > 0 ? t("leaderboard.correctOfTotal", { correct, total }) : t("leaderboard.correctCount", { correct })}</Text>}
      <Text style={s.meLine}>{cheerFor(rows, place, t)}</Text>
    </View>
  );
}

export function FastResultsScreen({
  answerReview,
  answerHistory,
  leaderboard,
  playerId,
}: {
  answerReview: AnswerReview[];
  answerHistory: AnswerHistoryEntry[][];
  leaderboard: LeaderboardRow[];
  playerId: string;
}) {
  const { t } = useI18n();
  const { tokens, big } = useStyles();
  const s = makeStyles(tokens);
  const mineOf = (index: number) => (answerHistory[index] || []).find((row) => row.playerId === playerId);
  const correctCount = answerReview.filter((review) => mineOf(review.questionIndex)?.correct).length;
  const score = Number(leaderboard[placeOf(leaderboard, playerId) - 1]?.score || 0);
  return (
    <>
      <Heading>{t("fast.resultTitle")}</Heading>
      <Card>
        <View style={s.sums}>
          <View style={s.sum}>
            <Text style={s.meLabel}>{t("fast.correctAnswers")}</Text>
            <Text style={s.sumNumber} testID="fast-correct-count">{`${correctCount} / ${answerReview.length}`}</Text>
          </View>
          <View style={s.sum}>
            <Text style={s.meLabel}>{t("leaderboard.yourPoints")}</Text>
            <Text style={s.sumNumber} testID="fast-points">{score.toLocaleString()}</Text>
          </View>
        </View>
      </Card>
      {answerReview.length === 0 ? (
        <Card>
          <Body tone="muted">{t("fast.noReview")}</Body>
        </Card>
      ) : (
        answerReview.map((review) => {
          const entry = mineOf(review.questionIndex);
          const picked = entry?.answerIndex ?? null;
          const right = !!entry?.correct;
          return (
            <Card key={review.questionIndex}>
              <View style={s.head}>
                <Text style={s.number}>{t("fast.questionN", { n: review.questionIndex + 1 })}</Text>
                <Text style={[s.status, { color: right ? tokens.color.correct : picked !== null ? tokens.color.wrong : tokens.color.muted }]}>
                  {right ? t("fast.statusCorrect") : picked !== null ? t("fast.statusIncorrect") : t("fast.statusNoAnswer")}
                </Text>
              </View>
              {!!review.text && <Text style={s.asked}>{review.text}</Text>}
              <Text style={s.label}>{right ? t("fast.yourAnswerCorrect") : t("fast.correctAnswer")}</Text>
              <AnswerLine index={review.correctIndex} text={review.options[review.correctIndex] ?? ""} />
              {!right && picked !== null && (
                <>
                  <Text style={s.label}>{t("fast.yourAnswer")}</Text>
                  <AnswerLine index={picked} text={review.options[picked] ?? ""} />
                </>
              )}
            </Card>
          );
        })
      )}
      {big && leaderboard.length > 0 && (
        <Card>
          <Leaderboard rows={leaderboard} highlightId={playerId} />
        </Card>
      )}
    </>
  );
}

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    tabs: { flexDirection: "row", alignSelf: "center", gap: 4, padding: 4, borderRadius: 999, backgroundColor: t.color.page },
    tab: { minHeight: 48, minWidth: 116, paddingHorizontal: t.space.md, borderRadius: 999, alignItems: "center", justifyContent: "center" },
    tabOn: { backgroundColor: t.color.primary },
    tabText: { fontSize: t.font.body, fontWeight: "800", color: t.color.ink },
    tabTextOn: { color: t.color.onPrimary },
    me: { alignItems: "center", gap: 2, paddingVertical: t.space.lg, paddingHorizontal: t.space.md, borderRadius: t.radius.lg, borderWidth: 3, borderColor: t.color.line, backgroundColor: t.color.surface },
    mePodium: { backgroundColor: "#FFE08A", borderColor: "#FECA57" },
    meLabel: { fontSize: t.font.body, fontWeight: "800", color: t.color.muted, textAlign: "center" },
    place: { fontSize: Math.round(t.font.display * 1.1), lineHeight: Math.round(t.font.display * 1.35), fontWeight: "900", color: t.color.primary, textAlign: "center" },
    points: { fontSize: t.font.title, lineHeight: Math.round(t.font.title * 1.3), fontWeight: "900", color: t.color.ink },
    meLine: { marginTop: t.space.xs, fontSize: t.font.body, lineHeight: Math.round(t.font.body * 1.4), fontWeight: "700", color: t.color.ink, textAlign: "center" },
    label: { fontSize: t.font.body, fontWeight: "800", color: t.color.muted },
    sums: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-around", gap: t.space.md },
    sum: { alignItems: "center", gap: 2 },
    sumNumber: { fontSize: Math.round(t.font.display * 0.9), lineHeight: Math.round(t.font.display * 1.15), fontWeight: "900", color: t.color.primary, fontVariant: ["tabular-nums"] },
    head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: t.space.sm },
    number: { fontSize: t.font.body, fontWeight: "900", color: t.color.ink },
    status: { fontSize: t.font.body, fontWeight: "900" },
    asked: { fontSize: t.font.body, lineHeight: Math.round(t.font.body * 1.4), fontWeight: "700", color: t.color.ink },
  });
}
