// The big screen during Buzz In (public/host-room-quiz.js): the topic,
// Get ready, the buzz countdown, then the student who buzzed first answers
// and Tommy marks it; Lucky Draw when nobody buzzed. Finish shows the boards.
import { useState } from "react";
import { Redirect } from "expo-router";
import { nav } from "../src/stage/Transition.tsx";
import { Image, Text, View } from "react-native";
import { latestBuzzResponse } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { Body, Button, Card, useStyles } from "../src/kit.tsx";
import { ExerciseFrame, WrapUpBoards, exerciseStyles, mediaUrl, useSecondsLeft } from "../src/exerciseKit.tsx";
import type { WrapUp } from "../src/useExerciseRun.ts";
import { BuzzStage } from "../src/stage/BuzzStage.tsx";
import { WrapUpStage } from "../src/stage/Podium.tsx";

export default function Buzz() {
  useKeepAwake();
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const { user, room, run, buzz, origin, prefs } = useHostSession();
  const [wrap, setWrap] = useState<WrapUp | null>(null);
  // Finish closes the exercise first, then shows the boards; no redirect in between.
  const [finishing, setFinishing] = useState(false);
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
  if (!prefs.elderly) return <BuzzStage onStop={stop} onFinish={finish} left={left} />;
  if (wrap) {
    return (
      <ExerciseFrame meta="" canStop={false} onStop={stop} footer={<Button label={t("host.backToSections")} onPress={() => nav.replace("/sections")} testID="back-sections" />}>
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
    <Button label={t("openAnswer.nextQuestion")} onPress={buzz.nextQuestion} disabled={buzz.busy} testID="next" />
  ) : (
    <Button label={t("openAnswer.finish")} onPress={finish} disabled={buzz.busy} testID="finish" />
  );
  let footer = null;
  if (stage.kind === "ready") footer = <Button label={t("buzzin.promptReady")} onPress={buzz.openJoin} disabled={buzz.busy} testID="get-ready" />;
  else if (stage.kind === "retryChoice")
    footer = (
      <View style={s.footerRow}>
        <View style={{ flex: 1 }}>
          <Button label={t("buzzin.hostSkipRetry")} onPress={() => buzz.retry(false)} disabled={buzz.busy} quiet testID="skip-retry" />
        </View>
        <View style={{ flex: 1 }}>
          <Button label={t("buzzin.hostRetry", { name: stage.name })} onPress={() => buzz.retry(true)} disabled={buzz.busy} testID="retry" />
        </View>
      </View>
    );
  else if (stage.kind === "empty")
    footer = (
      <View style={s.footerRow}>
        <View style={{ flex: 1 }}>
          <Button label={`🍀 ${t("buzzin.luckyDraw")}`} onPress={buzz.luckyDraw} disabled={buzz.busy} quiet testID="lucky-draw" />
        </View>
        <View style={{ flex: 1 }}>{next}</View>
      </View>
    );
  else if (stage.kind === "answered") footer = next;

  return (
    <ExerciseFrame meta={`${title} · ${t("mcq.pts", { n: 300 })}`} canStop onStop={stop} footer={footer}>
      <View style={{ gap: tokens.space.lg }}>
        {!!image && <Image source={{ uri: image }} style={s.image} resizeMode="contain" accessibilityIgnoresInvertColors />}
        <Text style={s.topic} accessibilityRole="header" testID="buzz-topic">
          {p?.topic || ""}
        </Text>
        {stage.kind === "join" && left != null && (
          <View style={[s.timer, { alignSelf: "center" }, left <= 5 && s.timerUrgent]} testID="countdown">
            <Text style={s.timerText}>{left}</Text>
          </View>
        )}
        <Text style={s.status} accessibilityLiveRegion="polite" testID="buzz-status">
          {status}
        </Text>
        {stage.kind === "empty" && <Body tone="muted">{t("buzzin.emptySub")}</Body>}
        {!!latest && stage.kind !== "reading" && (
          <Card>
            <View style={s.rowHead}>
              <Text style={s.rowName}>{latest.displayName}</Text>
              {latest.analysisStatus === "done" && latest.answerVerdict && (
                <Text style={[s.badge, { backgroundColor: latest.answerVerdict === "correct" ? tokens.color.correct : latest.answerVerdict === "partial" ? tokens.color.primary : tokens.color.wrong, color: "#FFFFFF" }]}>
                  {t(latest.answerVerdict === "correct" ? "buzzin.verdictCorrect" : latest.answerVerdict === "partial" ? "buzzin.verdictPartial" : "buzzin.verdictIncorrect")}
                </Text>
              )}
            </View>
            <Text style={s.said}>“{latest.text}”</Text>
            {!!latest.spokenFeedback && <Text style={s.feedback}>{latest.spokenFeedback}</Text>}
            {(latest.responseAudio || latest.analysisAudio) && latest.analysisStatus !== "pending" && (
              <Button label={`▶ ${t("buzzin.playFeedback")}`} onPress={buzz.replay} quiet testID="replay" />
            )}
          </Card>
        )}
        {ended && !!p?.correctAnswer && (buzz.answerShown ? (
          <Text style={s.key} testID="answer-key">
            {t("openAnswer.answerKey", { answer: p.correctAnswer })}
          </Text>
        ) : (
          <Button label={t("buzzin.showAnswer")} onPress={buzz.showAnswer} quiet testID="show-answer" />
        ))}
        {!!buzz.error && <Body tone="muted">{buzz.error}</Body>}
      </View>
    </ExerciseFrame>
  );
}
