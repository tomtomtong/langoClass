// The big screen during an MC / Fast MC exercise (public/host-room-quiz.js):
// Tommy reads -> answers open with a countdown and the count coming in ->
// results in two steps (answer and spread, then who got it right) -> the
// round's leaderboard. Fast MC shows only "next question coming" between.
import { useState } from "react";
import { Redirect } from "expo-router";
import { nav } from "../src/stage/Transition.tsx";
import { View, useWindowDimensions } from "react-native";
import { answerSpread } from "@lango/core";
import { useI18n } from "@lango/ui";
import { Board, BoardsTitle, ExerciseFrame, scoreRows, useSecondsLeft } from "../src/exerciseKit.tsx";
import { mediaUrl } from "../src/mediaUrl.ts";
import { useHostSession } from "../src/HostSession.tsx";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { Answer, Name, Names, Now, Option, Pair, Picture, Question, Share } from "../src/elderlyRoom.tsx";
import { Confirm, useStyles } from "../src/kit.tsx";
import { Big, H, P, Panel } from "../src/tabs/elderly.tsx";
import { PillButton } from "../src/stage/kit.tsx";
import { AnswerPills, CorrectBoard, Countdown, QuestionCard, QuizFrame, QuizTitle, ResultsCards, ResultsFooter, quizStyles } from "../src/stage/QuizStage.tsx";
import { T } from "../src/stage/kit.tsx";
import { BoardsFooter, RoundComplete, toPodiumRows } from "../src/stage/Podium.tsx";
import { useSoundHold } from "../src/sound.ts";

export default function Quiz() {
  useKeepAwake();
  const { t } = useI18n();
  const { tokens } = useStyles();
  const { width } = useWindowDimensions();
  const { user, room, quiz, run, origin, prefs } = useHostSession();
  const [confirmStop, setConfirmStop] = useState(false);
  const { state } = quiz;
  // The music dips while Uncle Tommy reads the question.
  useSoundHold("duck", state.phase === "speaking");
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

  // The standard look is the old web host's; the elderly look (src/elderlyRoom.tsx) follows.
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

  const image = q ? mediaUrl(origin, q.image) : "";
  let body;
  if (state.endedReason) {
    body = (
      <Panel>
        <H>{t("status.quizEnded")}</H>
      </Panel>
    );
  } else if (state.phase === "starting" || !q) {
    body = (
      <Panel>
        <Question center>{t("mcq.getReady")}</Question>
      </Panel>
    );
  } else if (state.phase === "finished" && state.finished) {
    const f = state.finished;
    body = (
      <>
        <BoardsTitle />
        <Pair>
          {state.fastMode ? (
            <Board
              title={t("fast.accuracyTitle")}
              rows={f.accuracyLeaderboard.map((r) => ({ id: r.id, name: r.name, value: t("leaderboard.correctOfTotal", { correct: r.correctAnswers, total: f.totalQuestions }) }))}
            />
          ) : (
            <Board title={t("leaderboard.currentSession")} rows={scoreRows(f.exerciseLeaderboard, t)} />
          )}
          {f.semesterLeaderboard.length > 0 && <Board title={t("leaderboard.overall")} rows={scoreRows(f.semesterLeaderboard, t)} />}
        </Pair>
      </>
    );
  } else if (state.phase === "results" && state.results) {
    const r = state.results;
    const answer = (
      <Answer label={t("mcq.correctAnswer")} testID="correct-answer">
        {q.options[r.correctIndex] || ""}
      </Answer>
    );
    if (state.resultsStep === 1) {
      const responses = r.answerCounts.reduce((sum, n) => sum + n, 0);
      body = (
        <Panel>
          <Question testID="question-text">{q.text}</Question>
          {answer}
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 20 }}>
            <H>{t("mcq.howClassAnswered")}</H>
            <P>{t(responses === 1 ? "mcq.responseCountOne" : "mcq.responseCount", { n: responses })}</P>
          </View>
          {answerSpread(q.options, r.answerCounts, r.correctIndex).map((row) => (
            <Share key={row.index} index={row.index} text={row.text} right={row.correct} share={row.share} count={row.count} />
          ))}
        </Panel>
      );
    } else {
      const right = r.results.filter((row) => row.correct);
      body = (
        <>
          {answer}
          <Pair>
            <Panel>
              <H>{`${t("mcq.gotItRight")} ${right.length}`}</H>
              {right.length ? (
                <Names>
                  {right.map((row) => (
                    <Name key={row.playerId}>{row.name}</Name>
                  ))}
                </Names>
              ) : (
                <P>{t(isLast ? "mcq.encourageNextTime" : "mcq.encourageTryNext")}</P>
              )}
            </Panel>
            <Board title={t("leaderboard.currentSession")} rows={scoreRows(r.leaderboard.slice(0, 5), t)} />
          </Pair>
        </>
      );
    }
  } else {
    // speaking, preview, question, between
    const options = state.phase === "question" || state.phase === "speaking" ? q.options : [];
    body = (
      <Panel>
        <Question seconds={state.phase === "question" ? left : null} testID="question-text">
          {q.text}
        </Question>
        {/* One answer a line; with a picture, beside it when there is room. */}
        <View style={wide ? { flexDirection: "row", gap: 24 } : { gap: 16 }}>
          {!!image && <Picture uri={image} height={wide ? 340 : 260} style={wide ? { flex: 1 } : undefined} />}
          {options.length > 0 && (
            <View style={[{ gap: 12 }, wide && { flex: 1 }]}>
              {options.map((text, index) => (
                <Option key={index} index={index} color={tokens.options[index % tokens.options.length].bg}>
                  {text}
                </Option>
              ))}
            </View>
          )}
        </View>
        <Now share={state.phase === "question" && state.players ? state.answered / state.players : undefined}>
          {state.phase === "speaking"
            ? t("mcq.uncleReading")
            : state.phase === "preview"
              ? `${t("mcq.readQuestion")}${left != null ? ` ${left}` : ""}`
              : state.phase === "between"
                ? t(state.isLastBetween ? "fast.calculatingFinal" : "mcq.nextComing")
                : state.players
                  ? t("host.answeredOf", { answered: state.answered, total: state.players })
                  : t("mcq.studentsAnswering")}
        </Now>
      </Panel>
    );
  }

  const footer =
    state.phase === "results" ? (
      <Big label={state.resultsStep === 1 ? t("common.next") : isLast ? t("quiz.showFinalResults") : t("quiz.nextQuestion")} onPress={quiz.next} preferred testID="next" />
    ) : state.phase === "finished" || state.endedReason ? (
      <Big label={t("host.backToSections")} onPress={leave} preferred testID="back-sections" />
    ) : null;

  return (
    <ExerciseFrame
      meta={q ? `${t("mcq.questionOf", { n: q.index + 1, total: q.total })} · ${t("mcq.pts", { n: q.points })}` : run.running?.exercise.title || ""}
      canStop={state.phase !== "finished"}
      onStop={leave}
      footer={footer}
    >
      {body}
    </ExerciseFrame>
  );
}

// The quiz in the old web host's look (src/stage/QuizStage.tsx).
function QuizStageScreen({ leave, askStop, left, isLast }: { leave: () => void; askStop: () => void; left: number | null; isLast: boolean }) {
  const { t } = useI18n();
  const { quiz, origin } = useHostSession();
  const { state } = quiz;
  const q = state.question;
  const finished = state.phase === "finished";
  const dashboard = <PillButton label={t("common.dashboard")} onPress={finished ? leave : askStop} tone="ghost" back balanced testID={finished ? "back-sections" : "stop"} />;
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
        <QuizTitle>{t("mcq.getReady")}</QuizTitle>
      </QuizFrame>
    );
  }
  if (finished && state.finished) {
    const f = state.finished;
    if (state.fastMode) {
      // Fast MC ends on its own "Accuracy" board (host-room-quiz.js renderFastAccuracyLeaderboard):
      // each child's share right, most right first, with no class-total tab.
      const total = f.totalQuestions;
      const rows = f.accuracyLeaderboard
        .map((r) => {
          const correct = Math.max(0, Number(r.correctAnswers) || 0);
          const percent = Math.max(0, Math.min(100, Number((r as { accuracyPercent?: number }).accuracyPercent) || (total ? Math.round((correct / total) * 100) : 0)));
          return { id: r.id, name: r.name || t("host.studentFallback"), correct, percent };
        })
        .sort((a, b) => b.correct - a.correct || b.percent - a.percent || a.name.localeCompare(b.name));
      const perfect = rows.filter((row) => total && row.correct >= total).length;
      const average = rows.length ? Math.round(rows.reduce((sum, row) => sum + row.percent, 0) / rows.length) : 0;
      return (
        <RoundComplete
          title={t("fast.accuracyTitle")}
          current={rows.map((row) => ({ id: row.id, name: row.name, score: row.percent, label: `${row.percent}%` }))}
          chips={rows.length ? [{ value: String(perfect), label: t("fast.perfectCount") }, { value: `${average}%`, label: t("fast.classAvg") }] : undefined}
          empty={t("fast.noResponses")}
          onBack={leave}
          footer={<BoardsFooter onBack={leave} />}
        />
      );
    }
    return <RoundComplete current={toPodiumRows(f.exerciseLeaderboard)} overall={toPodiumRows(f.semesterLeaderboard)} onBack={leave} footer={<BoardsFooter onBack={leave} />} />;
  }
  if (state.phase === "results" && state.results) {
    const r = state.results;
    const footer = <ResultsFooter onHome={askStop} onNext={quiz.next} nextLabel={state.resultsStep === 1 ? t("common.next") : isLast ? t("quiz.showFinalResults") : t("quiz.nextQuestion")} homeTestID="stop" />;
    if (state.resultsStep === 1) {
      return (
        <QuizFrame onBack={askStop} footer={footer} dock={false}>
          <QuizTitle results>{t("mcq.resultsTitle")}</QuizTitle>
          <ResultsCards q={q} points={q.points} correctIndex={r.correctIndex} spread={answerSpread(q.options, r.answerCounts, r.correctIndex)} />
        </QuizFrame>
      );
    }
    // Faster right answers earn more points, so they lead.
    const right = r.results.filter((row) => row.correct).sort((a, b) => (b.points || 0) - (a.points || 0));
    return (
      <QuizFrame onBack={askStop} footer={footer} dock={false}>
        <QuizTitle results>{t("mcq.resultsTitle")}</QuizTitle>
        <CorrectBoard answer={q.options[r.correctIndex] || ""} letter={`${"ABCDEFGH"[r.correctIndex] || ""}.`} names={right.map((row) => row.name)} empty={t("mcq.noCorrectYet")} />
      </QuizFrame>
    );
  }
  // speaking, preview: Uncle Tommy reads the question on the bigger card; then the answers and the clock.
  const reading = state.phase === "speaking" || state.phase === "preview";
  // Disabled while the question runs, but full colour, like the old page (style.css .host-mcq-next-btn:disabled).
  const skip = <PillButton label={t("common.next")} onPress={() => {}} next balanced disabled style={{ opacity: 1 }} testID="skip" />;
  return (
    <QuizFrame progress={reading ? undefined : progress} onBack={askStop} footer={<>{dashboard}{skip}</>}>
      <QuizTitle key={`t${q.index}`}>{t("mcq.questionN", { n: q.index + 1 })}</QuizTitle>
      <QuestionCard key={`q${q.index}${reading ? "r" : ""}`} q={q} image={mediaUrl(origin, q.image)} points={q.points} reading={reading} readShare={readShare(state.phase, left)} fast={state.fastMode} />
      {/* Fast MC keeps the answers on the phones only (style.css .fast-mode .host-mcq-options). */}
      {!reading && !state.fastMode && <AnswerPills key={`a${q.index}`} options={q.options} />}
      {state.phase === "question" && left != null && <Countdown seconds={left} fast={state.fastMode} />}
    </QuizFrame>
  );
}

// How far the reading bar has filled: none while Uncle Tommy speaks, then over the read time.
const readStart: { left: number | null } = { left: null };
function readShare(phase: string, left: number | null): number {
  if (phase !== "preview" || left == null) {
    readStart.left = null;
    return 0;
  }
  if (readStart.left == null || left > readStart.left) readStart.left = left;
  return readStart.left > 0 ? 1 - left / readStart.left : 1;
}
