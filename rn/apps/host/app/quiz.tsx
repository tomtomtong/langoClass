// The big screen during an MC / Fast MC exercise (public/host-room-quiz.js):
// Tommy reads -> answers open with a countdown and the count coming in ->
// results in two steps (answer and spread, then who got it right) -> the
// round's leaderboard. Fast MC shows only "next question coming" between.
import { useState } from "react";
import { Redirect } from "expo-router";
import { nav } from "../src/stage/Transition.tsx";
import { Image, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { answerSpread, type HostQuestion } from "@lango/core";
import { useI18n } from "@lango/ui";
import { Board, exerciseStyles, mediaUrl, scoreRows, useSecondsLeft } from "../src/exerciseKit.tsx";
import { useHostSession } from "../src/HostSession.tsx";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { Body, Button, Card, Chip, Confirm, Heading, SceneBackground, useScene, useStyles } from "../src/kit.tsx";
import { PillButton } from "../src/stage/kit.tsx";
import { AnswerPills, BoardRows, CheeringTommy, Countdown, CreamCard, QuestionCard, QuizFrame, QuizTitle, ResultsCards, StatusLine, quizStyles } from "../src/stage/QuizStage.tsx";
import { T } from "../src/stage/kit.tsx";
import { RoundComplete, toPodiumRows, type PodiumRow } from "../src/stage/Podium.tsx";

export default function Quiz() {
  useKeepAwake();
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const { width } = useWindowDimensions();
  const { user, room, quiz, run, origin, prefs } = useHostSession();
  const [confirmStop, setConfirmStop] = useState(false);
  const scene = useScene("classroom");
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
  if (!run.running && state.phase === "idle") return <Redirect href="/sections" />;

  const leave = async () => {
    setConfirmStop(false);
    await run.end();
    nav.replace("/sections");
  };
  const wide = width >= 900;
  const isLast = !!q && q.index + 1 >= q.total;

  // The standard look is the old web host's; the elderly look keeps the plain screen below.
  if (!prefs.elderly) {
    return (
      <>
        <QuizStageScreen
          leave={leave}
          askStop={() => setConfirmStop(true)}
          left={left}
          isLast={isLast}
        />
        <Confirm
          open={confirmStop}
          title={t("host.stopTitle")}
          body={t("host.stopBody")}
          confirmLabel={t("host.stopConfirm")}
          cancelLabel={t("host.stay")}
          onConfirm={leave}
          onCancel={() => setConfirmStop(false)}
        />
      </>
    );
  }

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
      <SceneBackground scene={scene} />
      <View style={s.header}>
        {state.phase === "finished" ? <View /> : <Chip label={`‹ ${t("host.stopConfirm")}`} onPress={() => setConfirmStop(true)} testID="stop" />}
        <Text style={s.meta}>
          {q ? `${t("mcq.questionOf", { n: q.index + 1, total: q.total })} · ${t("mcq.pts", { n: q.points })}` : run.running?.exercise.title || ""}
        </Text>
      </View>
      <View style={s.body}>
        <View style={[s.column, scene && s.panel]}>{body}</View>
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

function QuestionText({ q, origin }: { q: HostQuestion; origin: string }) {
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const image = mediaUrl(origin, q.image);
  return (
    <View style={{ gap: tokens.space.md }}>
      {!!image && <Image source={{ uri: image }} style={s.image} resizeMode="contain" accessibilityIgnoresInvertColors />}
      <Text style={s.question} accessibilityRole="header" testID="question-text">
        {q.text}
      </Text>
    </View>
  );
}

// The quiz in the old web host's look (src/stage/QuizStage.tsx).
function QuizStageScreen({ leave, askStop, left, isLast }: { leave: () => void; askStop: () => void; left: number | null; isLast: boolean }) {
  const { t } = useI18n();
  const { quiz, origin } = useHostSession();
  const { state } = quiz;
  const q = state.question;
  const finished = state.phase === "finished";
  const dashboard = <PillButton label={t("common.dashboard")} onPress={finished ? leave : askStop} tone="ghost" back testID={finished ? "back-sections" : "stop"} />;
  const progress = q ? (q.index + (state.phase === "results" || state.phase === "between" ? 1 : 0)) / Math.max(1, q.total) : undefined;

  if (state.endedReason) {
    return (
      <QuizFrame footer={<PillButton label={t("host.backToSections")} onPress={leave} testID="back-sections" />}>
        <View style={quizStyles.big}>
          <T size={64} color="#FFFFFF">
            {t("status.quizEnded")}
          </T>
        </View>
      </QuizFrame>
    );
  }
  if (state.phase === "starting" || !q) {
    return (
      <QuizFrame footer={dashboard} onBack={askStop}>
        <QuizTitle size={72}>{t("mcq.getReady")}</QuizTitle>
      </QuizFrame>
    );
  }
  if (finished && state.finished) {
    const f = state.finished;
    const current: PodiumRow[] = state.fastMode
      ? f.accuracyLeaderboard.map((r) => ({ id: r.id, name: r.name, score: r.correctAnswers, label: t("leaderboard.correctOfTotal", { correct: r.correctAnswers, total: f.totalQuestions }) }))
      : toPodiumRows(f.exerciseLeaderboard);
    return <RoundComplete current={current} overall={toPodiumRows(f.semesterLeaderboard)} onBack={leave} footer={<PillButton label={t("common.dashboard")} onPress={leave} tone="ghost" back preferred testID="back-sections" />} />;
  }
  if (state.phase === "results" && state.results) {
    const r = state.results;
    const next = (
      <PillButton
        label={state.resultsStep === 1 ? t("common.next") : isLast ? t("quiz.showFinalResults") : t("quiz.nextQuestion")}
        onPress={quiz.next}
        next
        preferred
        testID="next"
      />
    );
    if (state.resultsStep === 1) {
      return (
        <QuizFrame progress={progress} onBack={askStop} footer={<>{dashboard}{next}</>}>
          <QuizTitle size={64}>{t("mcq.resultsTitle")}</QuizTitle>
          <ResultsCards q={q} points={q.points} correctIndex={r.correctIndex} spread={answerSpread(q.options, r.answerCounts, r.correctIndex)} />
        </QuizFrame>
      );
    }
    const right = r.results.filter((row) => row.correct);
    return (
      <QuizFrame progress={progress} onBack={askStop} footer={<>{dashboard}{next}</>}>
        <QuizTitle size={64}>{t("mcq.resultsTitle")}</QuizTitle>
        <View style={quizStyles.boards}>
          <CreamCard title={`${t("mcq.gotItRight")} · ${right.length}`}>
            <BoardRows rows={right.map((row) => ({ id: row.playerId, name: row.name, value: "✓" }))} empty={t(isLast ? "mcq.encourageNextTime" : "mcq.encourageTryNext")} />
          </CreamCard>
          <CreamCard title={t("leaderboard.currentSession")}>
            <BoardRows rows={scoreRows(r.leaderboard.slice(0, 5), t)} empty={t("leaderboard.noScores")} />
          </CreamCard>
        </View>
        <CheeringTommy />
      </QuizFrame>
    );
  }
  // speaking, preview, question, between
  const reading = state.phase === "speaking" || state.phase === "preview";
  const showOptions = state.phase === "question" || (state.phase === "speaking" && q.options.length > 0);
  return (
    <QuizFrame progress={progress} onBack={askStop} footer={dashboard}>
      <QuizTitle key={`t${q.index}`}>{t("mcq.questionN", { n: q.index + 1 })}</QuizTitle>
      <QuestionCard key={`q${q.index}`} q={q} image={mediaUrl(origin, q.image)} points={q.points} />
      {showOptions && <AnswerPills key={`a${q.index}`} options={q.options} dim={reading} />}
      {state.phase === "question" && left != null && <Countdown seconds={left} />}
      <StatusLine>
        {state.phase === "speaking"
          ? t("mcq.uncleReading")
          : state.phase === "preview"
            ? `${t("mcq.readQuestion")}${left != null ? ` · ${left}` : ""}`
            : state.phase === "between"
              ? t(state.isLastBetween ? "fast.calculatingFinal" : "mcq.nextComing")
              : state.players
                ? t("host.answeredOf", { answered: state.answered, total: state.players })
                : t("mcq.studentsAnswering")}
      </StatusLine>
    </QuizFrame>
  );
}
