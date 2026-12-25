// The big screen during Buzz In (public/host-room-quiz.js): the topic,
// Get ready, the buzz countdown, then the student who buzzed first answers
// and Tommy marks it; Lucky Draw when nobody buzzed. Finish shows the boards.
import { useState } from "react";
import { Redirect } from "expo-router";
import { nav } from "../src/stage/Transition.tsx";
import { View } from "react-native";
import { latestBuzzResponse } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { Answer, Mark, Now, Picture, Question } from "../src/elderlyRoom.tsx";
import { ExerciseFrame, WrapUpBoards, useKept, useSecondsLeft } from "../src/exerciseKit.tsx";
import { mediaUrl } from "../src/mediaUrl.ts";
import { Big, E, H, P, Panel } from "../src/tabs/elderly.tsx";
import type { WrapUp } from "../src/useExerciseRun.ts";
import { BuzzStage } from "../src/stage/BuzzStage.tsx";
import { WrapUpStage } from "../src/stage/Podium.tsx";

export default function Buzz() {
  useKeepAwake();
  const { t } = useI18n();
  const { user, room, run, buzz: live, origin, prefs } = useHostSession();
  const [wrap, setWrap] = useState<WrapUp | null>(null);
  // Finish closes the exercise first, then shows the boards; no redirect in between.
  const [finishing, setFinishing] = useState(false);
  const buzz = useKept(live, finishing);
  const p = buzz.payload;
  const stage = buzz.stage;
  const left = useSecondsLeft(stage.kind === "join" && p?.joinEndsAt ? buzz.clock.toLocal(p.joinEndsAt) : null);
  if (!user) return <Redirect href="/" />;
  if (!room.roomId) return <Redirect href="/classes" />;
  if (!run.running && !wrap && !finishing) return <Redirect href="/sections" />;

  const stop = async () => {
    await run.end();
    nav.replace("/sections");
  };
  const finish = async () => {
    setFinishing(true);
    run.markDone();
    const boards = await run.end();
    if (boards && (boards.exerciseLeaderboard.length || boards.semesterLeaderboard.length)) setWrap(boards);
    // The standard look always shows the boards, for "Next exercise" (host.js showHostExerciseFinishedScreen).
    else if (!prefs.elderly) setWrap({ exerciseLeaderboard: [], semesterLeaderboard: [] });
    else nav.replace("/sections");
  };

  if (wrap && !prefs.elderly)
    return (
      <WrapUpStage
        wrap={wrap}
        onBack={() => nav.replace("/sections")}
        onNextStarted={() => {
          setWrap(null);
          setFinishing(false);
        }}
      />
    );
  if (!prefs.elderly) return <BuzzStage buzz={buzz} onStop={stop} onFinish={finish} left={left} />;
  if (wrap) {
    return (
      <ExerciseFrame meta="" canStop={false} onStop={stop} footer={<Big label={t("host.backToSections")} onPress={() => nav.replace("/sections")} preferred testID="back-sections" />}>
        <WrapUpBoards wrap={wrap} />
      </ExerciseFrame>
    );
  }

  const total = p?.totalQuestions || 1;
  const index = p?.questionIndex || 0;
  const title = total > 1 ? t("buzzin.titleN", { n: index + 1, total }) : t("buzzin.title");
  const latest = latestBuzzResponse(p);
  const image = mediaUrl(origin, p?.image);
  const ended = stage.kind === "answered" || stage.kind === "empty";

  let status = "";
  switch (stage.kind) {
    case "reading":
      status = t("buzzin.uncleReading");
      break;
    case "ready":
      status = t("buzzin.tapGetReady");
      break;
    case "join":
      status = t("buzzin.joinCountdown", { n: left ?? p?.joinSecondsRemaining ?? 20 });
      break;
    case "empty":
      status = t("buzzin.emptyHeadline");
      break;
    case "calling":
      status = t("buzzin.callingOn", { name: stage.name });
      break;
    case "recording":
      status = t(stage.retry ? "buzzin.retryRecording" : "buzzin.waitingRecord", { name: stage.name });
      break;
    case "checking":
      status = t("buzzin.analyzing");
      break;
    case "retryChoice":
      status = t("buzzin.waitingRetryChoice", { name: stage.name });
      break;
    case "answered":
      status = t("buzzin.hasAnswered", { name: stage.name });
      break;
  }

  const next = p?.hasNextQuestion ? (
    <Big label={t("openAnswer.nextQuestion")} onPress={buzz.nextQuestion} disabled={buzz.busy} preferred testID="next" />
  ) : (
    <Big label={t("openAnswer.finish")} onPress={finish} disabled={buzz.busy} still preferred testID="finish" />
  );
  let footer = null;
  if (stage.kind === "ready") footer = <Big label={t("buzzin.promptReady")} onPress={buzz.openJoin} disabled={buzz.busy} preferred testID="get-ready" />;
  else if (stage.kind === "retryChoice")
    footer = (
      <>
        <Big label={t("buzzin.hostSkipRetry")} onPress={() => buzz.retry(false)} disabled={buzz.busy} quiet testID="skip-retry" />
        <Big label={t("buzzin.hostRetry", { name: stage.name })} onPress={() => buzz.retry(true)} disabled={buzz.busy} still preferred testID="retry" />
      </>
    );
  else if (stage.kind === "empty")
    footer = (
      <>
        <Big label={t("buzzin.luckyDraw")} onPress={buzz.luckyDraw} disabled={buzz.busy} quiet testID="lucky-draw" />
        {next}
      </>
    );
  else if (stage.kind === "answered") footer = next;

  const verdict = latest?.analysisStatus === "done" ? latest.answerVerdict : null;
  return (
    <ExerciseFrame meta={`${title} · ${t("mcq.pts", { n: 300 })}`} canStop onStop={stop} footer={footer}>
      <Panel>
        {!!image && <Picture uri={image} />}
        <Question seconds={stage.kind === "join" ? left : null} urgent={5} testID="buzz-topic">
          {p?.topic || ""}
        </Question>
        <Now testID="buzz-status">{status}</Now>
        {stage.kind === "empty" && <P>{t("buzzin.emptySub")}</P>}
        {ended &&
          !!p?.correctAnswer &&
          (buzz.answerShown ? (
            <Answer label={t("openAnswer.answerKey", { answer: p.correctAnswer })} testID="answer-key" />
          ) : (
            <Big label={t("buzzin.showAnswer")} onPress={buzz.showAnswer} quiet testID="show-answer" style={{ alignSelf: "flex-start" }} />
          ))}
        {!!buzz.error && <P color={E.wrong}>{buzz.error}</P>}
      </Panel>
      {!!latest && stage.kind !== "reading" && (
        <Panel>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <H>{latest.displayName}</H>
            {verdict && (
              <Mark tone={verdict === "correct" ? "good" : verdict === "partial" ? "part" : "wrong"}>
                {t(verdict === "correct" ? "buzzin.verdictCorrect" : verdict === "partial" ? "buzzin.verdictPartial" : "buzzin.verdictIncorrect")}
              </Mark>
            )}
          </View>
          <P color={E.ink}>“{latest.text}”</P>
          {!!latest.spokenFeedback && <P>{latest.spokenFeedback}</P>}
          {(latest.responseAudio || latest.analysisAudio) && latest.analysisStatus !== "pending" && (
            <Big label={t("buzzin.playFeedback")} onPress={buzz.replay} quiet play testID="replay" style={{ alignSelf: "flex-start" }} />
          )}
        </Panel>
      )}
    </ExerciseFrame>
  );
}
