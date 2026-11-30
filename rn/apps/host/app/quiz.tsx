// The big screen during an MC / Fast MC exercise (public/host-room-quiz.js):
// Tommy reads -> answers open with a countdown and the count coming in ->
// results in two steps (answer and spread, then who got it right) -> the
// round's leaderboard. Fast MC shows only "next question coming" between.
import { useEffect, useState } from "react";
import { Redirect, router } from "expo-router";
import { Image, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { answerSpread, secondsLeft, type HostQuestion, type LeaderboardRow } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { Body, Button, Card, Chip, Confirm, Heading, useStyles } from "../src/kit.tsx";

function useSecondsLeft(deadline: number | null): number | null {
  const [left, setLeft] = useState<number | null>(deadline == null ? null : secondsLeft(deadline));
  useEffect(() => {
    if (deadline == null) {
      setLeft(null);
      return;
    }
    const tick = () => setLeft(secondsLeft(deadline));
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [deadline]);
  return left;
}

export default function Quiz() {
  useKeepAwake();
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const { width } = useWindowDimensions();
  const { user, room, quiz, origin } = useHostSession();
  const [confirmStop, setConfirmStop] = useState(false);
  const { state } = quiz;
  const q = state.question;
  const deadline =
    state.phase === "question" && q
      ? quiz.clock.deadline(q.endsAt, q.timeLimit)
      : state.phase === "preview" && q
        ? quiz.clock.deadline(q.previewEndsAt, q.previewSeconds)
        : null;
  const left = useSecondsLeft(deadline);
  if (!user) return <Redirect href="/" />;
  if (!room.roomId) return <Redirect href="/classes" />;
  if (!quiz.running && state.phase === "idle") return <Redirect href="/sections" />;

  const leave = async () => {
    setConfirmStop(false);
    await quiz.close();
    router.replace("/sections");
  };
  const wide = width >= 900;
  const isLast = !!q && q.index + 1 >= q.total;

  let body;
  if (state.endedReason) {
    body = (
      <Card>
        <Heading>{t("status.quizEnded")}</Heading>
        <Button label={t("host.backToSections")} onPress={leave} testID="back-sections" />
      </Card>
    );
  } else if (state.phase === "starting" || !q) {
    body = <Text style={s.big}>{t("mcq.getReady")}</Text>;
  } else if (state.phase === "finished" && state.finished) {
    const f = state.finished;
    body = (
      <View style={{ gap: tokens.space.md }}>
        <Text style={s.big}>{t("leaderboard.exerciseResults")}</Text>
        <View style={[s.split, wide && s.splitWide]}>
          {state.fastMode ? (
            <Board
              title={t("fast.accuracyTitle")}
              rows={f.accuracyLeaderboard.map((r) => ({ id: r.id, name: r.name, value: t("leaderboard.correctOfTotal", { correct: r.correctAnswers, total: f.totalQuestions }) }))}
            />
          ) : (
            <Board title={t("leaderboard.currentSession")} rows={scoreRows(f.exerciseLeaderboard, t)} />
          )}
          {f.semesterLeaderboard.length > 0 && <Board title={t("leaderboard.overall")} rows={scoreRows(f.semesterLeaderboard, t)} />}
        </View>
      </View>
    );
  } else if (state.phase === "results" && state.results) {
    const r = state.results;
    const correctText = q.options[r.correctIndex] || "";
    if (state.resultsStep === 1) {
      const spread = answerSpread(q.options, r.answerCounts, r.correctIndex);
      const responses = r.answerCounts.reduce((sum, n) => sum + n, 0);
      body = (
        <View style={{ gap: tokens.space.md }}>
          <QuestionText q={q} origin={origin} />
          <Text style={s.correct} testID="correct-answer">
            {t("mcq.correctAnswer")} {correctText}
          </Text>
          <Card>
            <Heading>{t("mcq.howClassAnswered")}</Heading>
            {spread.map((row) => (
              <View key={row.index} style={s.barRow}>
                <Text style={[s.barLabel, row.correct && s.barLabelCorrect]} numberOfLines={2}>
                  {row.correct ? "✓ " : ""}
                  {row.text}
                </Text>
                <View style={s.barTrack}>
                  <View style={[s.barFill, { width: `${Math.round(row.share * 100)}%`, backgroundColor: row.correct ? tokens.color.correct : tokens.color.line }]} />
                </View>
                <Text style={s.barCount}>{row.count}</Text>
              </View>
            ))}
            <Body tone="muted">{t(responses === 1 ? "mcq.responseCountOne" : "mcq.responseCount", { n: responses })}</Body>
          </Card>
        </View>
      );
    } else {
      const right = r.results.filter((row) => row.correct);
      body = (
        <View style={{ gap: tokens.space.md }}>
          <Text style={s.correct}>
            {t("mcq.correctAnswer")} {correctText}
          </Text>
          <View style={[s.split, wide && s.splitWide]}>
            <Card>
              <Heading>
                {t("mcq.gotItRight")} · {right.length}
              </Heading>
              {right.length ? (
                <View style={s.names}>
                  {right.map((row) => (
                    <View key={row.playerId} style={s.name}>
                      <Text style={s.nameText} numberOfLines={1}>
                        {row.name}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Body tone="muted">{t(isLast ? "mcq.encourageNextTime" : "mcq.encourageTryNext")}</Body>
              )}
            </Card>
            <Board title={t("leaderboard.currentSession")} rows={scoreRows(r.leaderboard.slice(0, 5), t)} />
          </View>
        </View>
      );
    }
  } else {
    // speaking, preview, question, between
    const reading = state.phase === "speaking" || state.phase === "preview";
    body = (
      <View style={{ gap: tokens.space.md }}>
        <View style={s.questionTop}>
          <View style={{ flex: 1 }}>
            <QuestionText q={q} origin={origin} />
          </View>
          {state.phase === "question" && left != null && (
            <View style={[s.timer, left <= 3 && s.timerUrgent]} accessibilityLabel={`${left}`} testID="countdown">
              <Text style={s.timerText}>{left}</Text>
            </View>
          )}
        </View>
        {state.phase === "question" || (state.phase === "speaking" && q.options.length > 0) ? (
          <View style={s.options}>
            {q.options.map((text, index) => {
              const color = tokens.options[index % tokens.options.length];
              return (
                <View key={index} style={[s.option, { backgroundColor: color.bg, width: wide ? "48.5%" : "100%" }, reading && s.optionDim]}>
                  <Text style={[s.optionText, { color: color.fg }]}>{text}</Text>
                </View>
              );
            })}
          </View>
        ) : null}
        <Body tone="muted" live>
          {state.phase === "speaking"
            ? t("mcq.uncleReading")
            : state.phase === "preview"
              ? `${t("mcq.readQuestion")}${left != null ? ` · ${left}` : ""}`
              : state.phase === "between"
                ? t(state.isLastBetween ? "fast.calculatingFinal" : "mcq.nextComing")
                : state.players
                  ? t("host.answeredOf", { answered: state.answered, total: state.players })
                  : t("mcq.studentsAnswering")}
        </Body>
      </View>
    );
  }

  const footer =
    state.phase === "results" ? (
      <Button
        label={state.resultsStep === 1 ? t("common.next") : isLast ? t("quiz.showFinalResults") : t("quiz.nextQuestion")}
        onPress={quiz.next}
        testID="next"
      />
    ) : state.phase === "finished" || state.endedReason ? (
      <Button label={t("host.backToSections")} onPress={leave} testID="back-sections" />
    ) : null;

  return (
    <View style={s.page}>
      <View style={s.header}>
        {state.phase === "finished" ? <View /> : <Chip label={`‹ ${t("host.stopConfirm")}`} onPress={() => setConfirmStop(true)} testID="stop" />}
        <Text style={s.meta}>
          {q ? `${t("mcq.questionOf", { n: q.index + 1, total: q.total })} · ${t("mcq.pts", { n: q.points })}` : quiz.running?.exercise.title || ""}
        </Text>
      </View>
      <View style={s.body}>
        <View style={s.column}>{body}</View>
      </View>
      {footer && (
        <View style={s.footer}>
          <View style={s.footerInner}>{footer}</View>
        </View>
      )}
      <Confirm
        open={confirmStop}
        title={t("host.stopTitle")}
        body={t("host.stopBody")}
        confirmLabel={t("host.stopConfirm")}
        cancelLabel={t("host.stay")}
        onConfirm={leave}
        onCancel={() => setConfirmStop(false)}
      />
    </View>
  );
}

function scoreRows(rows: LeaderboardRow[], t: (key: string, vars?: Record<string, string | number>) => string) {
  return rows.map((row) => ({ id: row.id, name: row.name, value: t("leaderboard.pts", { n: row.score }) }));
}

function QuestionText({ q, origin }: { q: HostQuestion; origin: string }) {
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const image = q.image ? (/^https?:/i.test(q.image) ? q.image : `${origin.replace(/\/$/, "")}/${q.image.replace(/^\//, "")}`) : "";
  return (
    <View style={{ gap: tokens.space.md }}>
      {!!image && <Image source={{ uri: image }} style={s.image} resizeMode="contain" accessibilityIgnoresInvertColors />}
      <Text style={s.question} accessibilityRole="header" testID="question-text">
        {q.text}
      </Text>
    </View>
  );
}

function Board({ title, rows }: { title: string; rows: { id: string; name: string; value: string }[] }) {
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const { t } = useI18n();
  return (
    <View style={{ flex: 1 }}>
      <Card>
        <Heading>{title}</Heading>
        {rows.length ? (
          rows.slice(0, 10).map((row, index) => (
            <View key={row.id || index} style={s.boardRow}>
              <Text style={s.rank}>{index + 1}</Text>
              <Text style={s.boardName} numberOfLines={1}>
                {row.name}
              </Text>
              <Text style={s.boardValue}>{row.value}</Text>
            </View>
          ))
        ) : (
          <Body tone="muted">{t("leaderboard.noScores")}</Body>
        )}
      </Card>
    </View>
  );
}

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: t.color.page },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: t.space.md, paddingHorizontal: t.space.lg, paddingTop: t.space.md },
    meta: { fontSize: t.font.body, fontWeight: "800", color: t.color.muted },
    body: { flex: 1, padding: t.space.lg, justifyContent: "center" },
    column: { width: "100%", maxWidth: 1300, alignSelf: "center" },
    footer: { padding: t.space.lg, borderTopWidth: 1, borderTopColor: t.color.line, backgroundColor: t.color.surface },
    footerInner: { width: "100%", maxWidth: 520, alignSelf: "flex-end" },
    big: { fontSize: t.font.display, fontWeight: "900", color: t.color.ink, textAlign: "center" },
    question: { fontSize: t.font.display, fontWeight: "900", color: t.color.ink, lineHeight: Math.round(t.font.display * 1.2) },
    image: { width: "100%", height: 260, borderRadius: t.radius.lg, backgroundColor: t.color.surface },
    questionTop: { flexDirection: "row", alignItems: "flex-start", gap: t.space.lg },
    timer: { width: 120, height: 120, borderRadius: 60, backgroundColor: t.color.primary, alignItems: "center", justifyContent: "center" },
    timerUrgent: { backgroundColor: t.color.wrong },
    timerText: { fontSize: 56, fontWeight: "900", color: t.color.onPrimary },
    options: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: t.space.md },
    option: { minHeight: 96, borderRadius: t.radius.lg, padding: t.space.lg, justifyContent: "center" },
    optionDim: { opacity: 0.55 },
    optionText: { fontSize: t.font.title * 1.2, fontWeight: "900" },
    correct: { fontSize: t.font.title * 1.2, fontWeight: "900", color: t.color.correct },
    barRow: { flexDirection: "row", alignItems: "center", gap: t.space.md },
    barLabel: { width: "30%", fontSize: t.font.body, fontWeight: "700", color: t.color.ink },
    barLabelCorrect: { color: t.color.correct, fontWeight: "900" },
    barTrack: { flex: 1, height: 28, borderRadius: 14, backgroundColor: t.color.page, overflow: "hidden" },
    barFill: { height: 28, borderRadius: 14 },
    barCount: { width: 48, textAlign: "right", fontSize: t.font.body, fontWeight: "900", color: t.color.ink },
    split: { gap: t.space.md },
    splitWide: { flexDirection: "row", alignItems: "flex-start" },
    names: { flexDirection: "row", flexWrap: "wrap", gap: t.space.sm },
    name: { borderRadius: 999, paddingHorizontal: t.space.md, paddingVertical: t.space.sm, backgroundColor: t.color.correct },
    nameText: { fontSize: t.font.body, fontWeight: "800", color: "#FFFFFF" },
    boardRow: { flexDirection: "row", alignItems: "center", gap: t.space.md, paddingVertical: t.space.xs, borderTopWidth: 1, borderTopColor: t.color.line },
    rank: { width: 36, fontSize: t.font.body, fontWeight: "900", color: t.color.primary },
    boardName: { flex: 1, fontSize: t.font.body, fontWeight: "700", color: t.color.ink },
    boardValue: { fontSize: t.font.body, fontWeight: "800", color: t.color.muted },
  });
}
