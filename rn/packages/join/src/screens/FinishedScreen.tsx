// The end of an exercise: the board for this round and the class total;
// a fast quiz also lists each question with the student's answer.
import { useState } from "react";
import { Image, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import type { AccuracyRow, AnswerHistoryEntry, AnswerReview, LeaderboardRow } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import { Body, Card, Title, css, useGlass, useStyles } from "./kit.tsx";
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
  const glass = useGlass();
  if (glass) return <GlassFinished {...{ exerciseLeaderboard, semesterLeaderboard, totalQuestions, playerId, correct: mine?.correctAnswers ?? null }} />;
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

const sameId = (row: LeaderboardRow, id: string) => row.id === id || row.playerId === id;

function ordinal(rank: number) {
  const teen = rank % 100;
  if (teen >= 11 && teen <= 13) return `${rank}th`;
  return `${rank}${rank % 10 === 1 ? "st" : rank % 10 === 2 ? "nd" : rank % 10 === 3 ? "rd" : "th"}`;
}

// The old join page's "Your results" (public/player-leaderboard.css .player-leaderboard): the
// title over a white panel with the "This round" and "Class total" tabs, the gold card with the
// student's place, points and right answers, then the top three or the rows around the student.
function GlassFinished({ exerciseLeaderboard, semesterLeaderboard, totalQuestions, playerId, correct }: { exerciseLeaderboard: LeaderboardRow[]; semesterLeaderboard: LeaderboardRow[]; totalQuestions: number; playerId: string; correct: number | null }) {
  const { t } = useI18n();
  const { height } = useWindowDimensions();
  const hasSemester = semesterLeaderboard.length > 0;
  const [view, setView] = useState<"current" | "overall">("current");
  const overall = view === "overall" && hasSemester;
  const rows = overall ? semesterLeaderboard : exerciseLeaderboard;
  const at = rows.findIndex((row) => sameId(row, playerId));
  const rank = at >= 0 ? at + 1 : null;
  const score = Number(rows[at]?.score || 0);
  let cheer = t("leaderboard.getOnBoard");
  if (rank === 1) cheer = t("leaderboard.firstPlace");
  else if (rank === 2 || rank === 3) cheer = t("leaderboard.podium");
  else if (rank) {
    const ahead = rows[rank - 2];
    const gap = ahead ? Math.max(0, Number(ahead.score) - score) : 0;
    cheer = rank <= Math.max(3, Math.ceil(rows.length * 0.3)) ? t("leaderboard.topClassEncourage") : gap > 0 ? t("leaderboard.ptsToClimb", { n: gap.toLocaleString() }) : t("leaderboard.stillClimbing");
  }
  const start = !rank || rank <= 3 ? 0 : rank - 2;
  const shown = rows.slice(start, !rank || rank <= 3 ? 3 : rank + 1);
  const podium = rank !== null && rank <= 3;
  const tabs = [
    { key: "current" as const, label: t("leaderboard.currentSession") },
    ...(hasSemester ? [{ key: "overall" as const, label: t("leaderboard.overall") }] : []),
  ];
  return (
    <View style={f.shell}>
      <Text style={[f.title, css({ WebkitTextStroke: "3px rgba(190,81,205,0.72)", paintOrder: "stroke fill", textShadow: "2px 2px 4px rgba(0,0,0,0.3), 0 0 8px rgba(177,25,128,0.55)" })]} accessibilityRole="header">
        {t("leaderboard.title")}
      </Text>
      <View style={[f.panel, { minHeight: Math.max(560, height - 110) }, css({ boxShadow: "2px 4px 30px #ffb1ed", backdropFilter: "blur(28px)" })]}>
        <View style={f.tabs} accessibilityRole="tablist">
          {tabs.map((tab) => {
            const active = (overall ? "overall" : "current") === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setView(tab.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                testID={`leaderboard-tab-${tab.key}`}
                style={[f.tab, active ? css({ backgroundImage: "linear-gradient(180deg, #FECA57, #FF9F43)", boxShadow: "0 5px 0 rgba(120,30,90,0.2), inset 0 -2px 2px rgba(0,0,0,0.08)" }) : [f.tabIdle, css({ boxShadow: "0 4px 0 rgba(90,40,0,0.1)" })]]}
              >
                <Text style={[f.tabText, active ? css({ textShadow: "0 2px 0 rgba(0,0,0,0.14)" }) : { color: "#5B1848" }]}>{tab.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <View
          style={[
            f.me,
            podium && f.mePodium,
            rank === 1 && { borderColor: "#F5B430" },
            css({
              backgroundImage: podium ? "radial-gradient(circle at 78% 12%, rgba(255,255,255,0.75), transparent 42%), linear-gradient(180deg, #fff6d8, #ffd48a)" : "radial-gradient(circle at 78% 12%, rgba(255,255,255,0.7), transparent 42%), linear-gradient(180deg, #fff5fb, #f7c4e6)",
              boxShadow: rank === 1 ? "0 0 0 3px rgba(255,214,102,0.45), 0 12px 0 rgba(160,85,20,0.18)" : "0 10px 0 rgba(160,85,20,0.16)",
            }),
          ]}
          testID="leaderboard-me"
        >
          {Platform.OS === "web" && <Image source={{ uri: "/assets/login/sparkle.png" }} style={f.sparkle} resizeMode="contain" accessibilityElementsHidden />}
          <Text style={f.meLabel}>{t("leaderboard.yourPlace")}</Text>
          <Text style={f.rank}>{rank ? ordinal(rank) : "—"}</Text>
          <Text style={f.points}>{t("leaderboard.pts", { n: score.toLocaleString() })}</Text>
          {!overall && correct !== null && (
            <Text style={f.accuracy}>{totalQuestions > 0 ? t("leaderboard.correctOfTotal", { correct, total: totalQuestions }) : t("leaderboard.correctCount", { correct })}</Text>
          )}
          <Text style={f.cheer}>{cheer}</Text>
        </View>
        <Text style={f.boardLabel}>{rank && rank > 3 ? t("leaderboard.nearYou") : t("leaderboard.topOfClass")}</Text>
        <View style={[f.board, css({ boxShadow: "inset 0 0 0 1px rgba(180,110,40,0.1)" })]}>
          {shown.length === 0 ? (
            <Text style={f.empty}>{t("leaderboard.noScores")}</Text>
          ) : (
            shown.map((row, i) => {
              const place = start + i + 1;
              const me = sameId(row, playerId);
              return (
                <View
                  key={`${row.id}-${place}`}
                  style={[
                    f.row,
                    place === 1 ? css({ backgroundImage: "linear-gradient(90deg, rgba(254,202,87,0.5), rgba(255,159,67,0.22))" }) : place === 2 ? { backgroundColor: "rgba(220,228,238,0.72)" } : place === 3 ? { backgroundColor: "rgba(240,192,138,0.48)" } : null,
                    me && [f.rowMe, css({ backgroundImage: "none" })],
                  ]}
                >
                  <View style={f.badge}>
                    <Text style={f.badgeText}>{place}</Text>
                  </View>
                  <View style={[f.avatar, css({ backgroundImage: "linear-gradient(145deg, #F0A3D0, #B11980)", boxShadow: "0 2px 0 rgba(120,55,10,0.2)" })]}>
                    <Text style={f.avatarText}>{(row.name.trim()[0] || "?").toUpperCase()}</Text>
                  </View>
                  <Text style={f.name} numberOfLines={1}>
                    {row.name}
                  </Text>
                  <Text style={f.score}>{t("leaderboard.pts", { n: Number(row.score).toLocaleString() })}</Text>
                </View>
              );
            })
          )}
        </View>
      </View>
    </View>
  );
}

const f = StyleSheet.create({
  shell: { flexGrow: 1, alignItems: "center", gap: 19, marginTop: -13, marginHorizontal: -6 },
  title: { color: "#FFFFFF", fontSize: 30, fontWeight: "900", lineHeight: 33, textAlign: "center" },
  panel: { alignSelf: "stretch", flexGrow: 1, paddingVertical: 24, paddingHorizontal: 10, borderWidth: 5, borderColor: "rgba(162,89,255,0.6)", borderRadius: 43, alignItems: "center", gap: 12, backgroundColor: "rgba(255,255,255,0.92)" },
  tabs: { alignSelf: "stretch", minHeight: 42, flexDirection: "row", alignItems: "center", gap: 8 },
  tab: { minHeight: 42, paddingTop: 9, paddingBottom: 12, paddingHorizontal: 14, borderWidth: 3, borderColor: "rgba(255,255,255,0.55)", borderRadius: 100, backgroundColor: "#FF9F43" },
  tabIdle: { backgroundColor: "rgba(255,245,252,0.95)", opacity: 0.95 },
  tabText: { color: "#FFFFFF", fontSize: 14, fontWeight: "900", lineHeight: 20, letterSpacing: 0.3 },
  me: { alignSelf: "stretch", paddingTop: 25, paddingBottom: 19, paddingHorizontal: 16, borderWidth: 4, borderColor: "rgba(255,159,67,0.9)", borderRadius: 28, alignItems: "center", gap: 2, backgroundColor: "#FBDDEE", overflow: "hidden" },
  mePodium: { borderColor: "rgba(254,202,87,0.98)", backgroundColor: "#FFE5B0" },
  sparkle: { position: "absolute", top: 12, right: 18, width: 30, height: 30, opacity: 0.9 },
  meLabel: { color: "rgba(74,42,18,0.68)", fontSize: 12, fontWeight: "800", letterSpacing: 0.7 },
  rank: { marginTop: 2, color: "#B11980", fontSize: 40, fontWeight: "900", lineHeight: 40, letterSpacing: -0.8 },
  points: { marginTop: 2, color: "#7A4310", fontSize: 24, fontWeight: "900" },
  accuracy: { marginTop: 6, paddingVertical: 5, paddingHorizontal: 12, borderRadius: 999, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.62)", color: "rgba(74,42,18,0.82)", fontSize: 13, fontWeight: "800" },
  cheer: { marginTop: 8, color: "rgba(74,42,18,0.84)", fontSize: 14, fontWeight: "800", lineHeight: 19, textAlign: "center" },
  boardLabel: { alignSelf: "stretch", marginTop: 2, color: "rgba(122,58,16,0.72)", fontSize: 12, fontWeight: "800", letterSpacing: 0.5 },
  board: { alignSelf: "stretch", borderRadius: 22, backgroundColor: "rgba(255,253,248,0.94)", paddingVertical: 8, paddingHorizontal: 6, gap: 4 },
  row: { minHeight: 52, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16, flexDirection: "row", alignItems: "center", gap: 10 },
  rowMe: { backgroundColor: "rgba(255,236,180,0.72)", borderWidth: 2, borderColor: "#C866DA" },
  badge: { width: 28, height: 28, borderRadius: 14, marginRight: 4, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(180,120,50,0.14)" },
  badgeText: { color: "rgba(120,30,90,0.75)", fontSize: 13, fontWeight: "900" },
  avatar: { width: 36, height: 36, borderRadius: 18, borderWidth: 3, borderColor: "#FFFFFF", alignItems: "center", justifyContent: "center", backgroundColor: "#D460A8", marginRight: 4 },
  avatarText: { color: "#FFFFFF", fontSize: 15, fontWeight: "900" },
  name: { flex: 1, color: "#5B1848", fontSize: 14, fontWeight: "900" },
  score: { color: "#B11980", fontSize: 13, fontWeight: "900" },
  empty: { minHeight: 120, color: "rgba(122,58,16,0.65)", fontSize: 20, fontWeight: "900", lineHeight: 120, textAlign: "center" },
});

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
  const glass = useGlass();
  const label = (index: number) => (elderly ? "" : `${"ABCDEF"[index] || index + 1}. `);
  if (glass) return <GlassFastResults {...{ answerReview, answerHistory, leaderboard, playerId, label }} />;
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

const outline = (stroke: string) => css({ WebkitTextStroke: stroke, paintOrder: "stroke fill", textShadow: "2px 2px 4px rgba(0,0,0,0.3)" });

// The old join page's fast quiz result (public/player-leaderboard.css .player-fast-result): the
// title, a white panel with the right answers count, a card per question (green when right, red
// when wrong) with the right answer and the student's, and the points at the bottom.
function GlassFastResults({ answerReview, answerHistory, leaderboard, playerId, label }: { answerReview: AnswerReview[]; answerHistory: AnswerHistoryEntry[][]; leaderboard: LeaderboardRow[]; playerId: string; label: (index: number) => string }) {
  const { t } = useI18n();
  const { height } = useWindowDimensions();
  const mineOf = (index: number) => (answerHistory[index] || []).find((row) => row.playerId === playerId);
  const correctCount = answerReview.filter((review) => mineOf(review.questionIndex)?.correct).length;
  const score = Number(leaderboard.find((row) => sameId(row, playerId))?.score || 0);
  return (
    <View style={q.shell}>
      <Text style={[q.title, css({ WebkitTextStroke: "3px rgba(190,81,205,0.72)", paintOrder: "stroke fill", textShadow: "2px 2px 4px rgba(0,0,0,0.3), 0 0 8px rgba(177,25,128,0.55)" })]} accessibilityRole="header">
        {t("fast.resultTitle")}
      </Text>
      <View style={[q.panel, { minHeight: Math.max(560, height - 155) }, css({ boxShadow: "2px 4px 30px #ffb1ed", backdropFilter: "blur(28px)" })]}>
        <View style={q.summary}>
          <Text style={[q.summaryLabel, outline("3px rgba(255,159,67,0.86)")]}>{t("fast.correctAnswers")}</Text>
          <Text style={[q.summaryScore, outline("4px rgba(190,81,205,0.72)")]} testID="fast-correct-count">{`${correctCount} / ${answerReview.length}`}</Text>
        </View>
        <View style={q.answers}>
          {answerReview.length === 0 ? (
            <Text style={q.empty}>{t("fast.noReview")}</Text>
          ) : (
            answerReview.map((review) => {
              const entry = mineOf(review.questionIndex);
              const answered = entry?.answerIndex !== null && entry?.answerIndex !== undefined;
              const right = !!entry?.correct;
              const state = right ? "correct" : answered ? "incorrect" : "unanswered";
              const correctText = `${label(review.correctIndex)}${review.options[review.correctIndex] ?? ""}`;
              return (
                <View key={review.questionIndex} style={[q.answer, q[state], css({ backgroundImage: right ? "radial-gradient(circle at 86% 12%, rgba(255,255,255,0.8), transparent 46%), linear-gradient(180deg, #f3fff4, #d9f7df)" : answered ? "radial-gradient(circle at 86% 12%, rgba(255,255,255,0.8), transparent 46%), linear-gradient(180deg, #fff7f4, #ffd8d4)" : "radial-gradient(circle at 86% 12%, rgba(255,255,255,0.78), transparent 46%), linear-gradient(180deg, #fff8fc, #f7e4f4)", boxShadow: "0 6px 0 rgba(160,85,20,0.1)" })]}>
                  <View style={q.head}>
                    <Text style={q.number}>{t("fast.questionN", { n: review.questionIndex + 1 })}</Text>
                    <Text style={[q.status, right ? q.statusRight : answered ? q.statusWrong : null, css({ backgroundImage: right ? "linear-gradient(180deg, #7be07a, #45c937)" : answered ? "linear-gradient(180deg, #ff8a8a, #e5484d)" : "linear-gradient(180deg, #e2e8f0, #cbd5e1)", boxShadow: "0 2px 0 rgba(80,40,90,0.12)" })]}>
                      {right ? t("fast.statusCorrect") : answered ? t("fast.statusIncorrect") : t("fast.statusNoAnswer")}
                    </Text>
                  </View>
                  <View style={[q.line, { backgroundColor: "rgba(255,255,255,0.78)" }]}>
                    <Text style={[q.lineLabel, { color: "#155F30" }]}>{right ? t("fast.yourAnswerCorrect") : t("fast.correctAnswer")}</Text>
                    <Text style={[q.lineValue, { color: "#155F30" }]}>{correctText}</Text>
                  </View>
                  {!right && (
                    <View style={[q.line, { backgroundColor: "rgba(255,255,255,0.62)" }]}>
                      <Text style={[q.lineLabel, { color: answered ? "#9E272D" : "#6B3A5C" }]}>{t("fast.yourAnswer")}</Text>
                      <Text style={[q.lineValue, { color: answered ? "#9E272D" : "#6B3A5C" }]}>{answered ? `${label(entry!.answerIndex!)}${review.options[entry!.answerIndex!] ?? ""}` : t("fast.noAnswerSubmitted")}</Text>
                    </View>
                  )}
                </View>
              );
            })
          )}
        </View>
        <View style={q.footer}>
          <Text style={[q.pointsLabel, outline("3px rgba(190,81,205,0.72)")]}>{t("fast.yourPoints")}</Text>
          <Text style={[q.points, outline("3px rgba(255,159,67,0.92)")]} testID="fast-points">{t("mcq.pts", { n: score.toLocaleString() })}</Text>
        </View>
      </View>
    </View>
  );
}

const q = StyleSheet.create({
  shell: { flexGrow: 1, alignItems: "center", gap: 24, marginHorizontal: -4 },
  title: { minHeight: 55, color: "#FFFFFF", fontSize: 30, fontWeight: "900", lineHeight: 55, textAlign: "center" },
  panel: { alignSelf: "stretch", flexGrow: 1, paddingVertical: 30, paddingHorizontal: 16, borderWidth: 6, borderColor: "rgba(162,89,255,0.6)", borderRadius: 52, alignItems: "center", gap: 14, backgroundColor: "rgba(255,255,255,0.92)" },
  summary: { alignItems: "center" },
  summaryLabel: { color: "#FFFFFF", fontSize: 20, fontWeight: "900", letterSpacing: 0.9 },
  summaryScore: { color: "#FFFFFF", fontSize: 32, fontWeight: "900", letterSpacing: 0.9 },
  answers: { alignSelf: "stretch", flexGrow: 1, gap: 8, paddingTop: 4, paddingBottom: 8, paddingHorizontal: 2 },
  answer: { paddingVertical: 12, paddingHorizontal: 14, borderWidth: 3, borderRadius: 18, gap: 8, backgroundColor: "#FBEFF8" },
  correct: { borderColor: "rgba(69,201,55,0.72)", backgroundColor: "#E6FBEA" },
  incorrect: { borderColor: "rgba(255,107,107,0.72)", backgroundColor: "#FFE7E3" },
  unanswered: { borderColor: "rgba(196,110,211,0.28)" },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  number: { color: "#743C9B", fontSize: 15, fontWeight: "900" },
  status: { paddingVertical: 6, paddingHorizontal: 12, borderWidth: 3, borderColor: "#FFFFFF", borderRadius: 999, overflow: "hidden", backgroundColor: "#D7DEE8", color: "#475569", fontSize: 13, fontWeight: "900", lineHeight: 13 },
  statusRight: { backgroundColor: "#5FD45A", color: "#FFFFFF" },
  statusWrong: { backgroundColor: "#F2686B", color: "#FFFFFF" },
  line: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 9, paddingHorizontal: 11, borderRadius: 12 },
  lineLabel: { width: 92, fontSize: 13, fontWeight: "900" },
  lineValue: { flex: 1, fontSize: 14, fontWeight: "900", lineHeight: 18 },
  empty: { color: "#743C9B", fontSize: 16, fontWeight: "800", textAlign: "center", paddingVertical: 18 },
  footer: { minHeight: 82, justifyContent: "center", alignItems: "center" },
  pointsLabel: { color: "#FFFFFF", fontSize: 20, fontWeight: "900", letterSpacing: 0.9 },
  points: { color: "#FFFFFF", fontSize: 32, fontWeight: "900", letterSpacing: 0.9 },
});

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    heading: { fontSize: t.font.body, fontWeight: "800", color: t.color.muted },
    line: { gap: 2 },
    key: { fontSize: t.font.body * 0.9, color: t.color.muted },
    value: { fontSize: t.font.body, color: t.color.ink, fontWeight: "700" },
    status: { fontSize: t.font.body, fontWeight: "800" },
  });
}
