// The big screen during Everyone Answers (public/host-open-answer.js):
// Tommy reads the question, the teacher opens answers, everyone records,
// and the board fills in as each answer is marked.
import { useState } from "react";
import { Redirect } from "expo-router";
import { nav } from "../src/stage/Transition.tsx";
import { Image, Text, View } from "react-native";
import { FocusPressable } from "../src/FocusPressable.tsx";
import { openRows, openStatusKey, openVerdictKey } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { Body, Button, Card, Heading, useStyles } from "../src/kit.tsx";
import { ExerciseFrame, WrapUpBoards, exerciseStyles, mediaUrl, useSecondsLeft } from "../src/exerciseKit.tsx";
import type { WrapUp } from "../src/useExerciseRun.ts";
import { OpenStage } from "../src/stage/OpenStage.tsx";
import { WrapUpStage } from "../src/stage/Podium.tsx";

export default function OpenAnswer() {
  useKeepAwake();
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const { user, room, run, open, origin, prefs } = useHostSession();
  const [wrap, setWrap] = useState<WrapUp | null>(null);
  // Finish closes the exercise first, then shows the boards; no redirect in between.
  const [finishing, setFinishing] = useState(false);
  const p = open.payload;
  const answering = p?.phase === "answering";
  const left = useSecondsLeft(answering && p?.endsAt ? open.clock.toLocal(p.endsAt) : null);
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
  if (!prefs.elderly) return <OpenStage onStop={stop} onFinish={finish} left={left} />;
  if (wrap) {
    return (
      <ExerciseFrame meta="" canStop={false} onStop={stop} footer={<Button label={t("host.backToSections")} onPress={() => nav.replace("/sections")} testID="back-sections" />}>
        <WrapUpBoards wrap={wrap} />
      </ExerciseFrame>
    );
  }

  const total = p?.totalQuestions || 1;
  const meta = [total > 1 ? t("openAnswer.questionOf", { n: (p?.questionIndex || 0) + 1, total }) : t("openAnswer.title"), t("openAnswer.upTo", { n: 300 })].join(" · ");
  const rows = openRows(p);
  const image = mediaUrl(origin, p?.image);
  const done = p?.phase === "done";

  let footer = null;
  if (p?.phase === "ready") footer = <Button label={t("openAnswer.openAnswers")} onPress={open.openWindow} disabled={open.speaking || open.busy} testID="open-answers" />;
  else if (answering) footer = <Button label={t("openAnswer.closeAnswers")} onPress={open.closeWindow} disabled={open.busy} quiet testID="close-answers" />;
  else if (done)
    footer = p?.hasNextQuestion ? (
      <Button label={t("openAnswer.nextQuestion")} onPress={open.nextQuestion} disabled={open.busy} testID="next" />
    ) : (
      <Button label={t("openAnswer.finish")} onPress={finish} disabled={open.busy} testID="finish" />
    );

  return (
    <ExerciseFrame meta={meta} canStop onStop={stop} footer={footer}>
      <View style={{ gap: tokens.space.lg }}>
        {!!image && <Image source={{ uri: image }} style={s.image} resizeMode="contain" accessibilityIgnoresInvertColors />}
        <View style={s.questionTop}>
          <Text style={[s.topic, { flex: 1 }]} accessibilityRole="header" testID="open-topic">
            {p?.topic || ""}
          </Text>
          {answering && left != null && (
            <View style={[s.timer, left <= 5 && s.timerUrgent]} testID="countdown">
              <Text style={s.timerText}>{left}</Text>
            </View>
          )}
        </View>
        <Text style={s.status} accessibilityLiveRegion="polite" testID="open-status">
          {t(openStatusKey(p, open.speaking))}
        </Text>
        {!!p && p.phase !== "ready" && (
          <Body tone="muted">{t("openAnswer.answeredCount", { n: p.submittedCount || 0, total: p.totalStudents || 0 })}</Body>
        )}
        {done && !!p?.correctAnswer && (open.answerShown ? (
          <Text style={s.key} testID="answer-key">
            {t("openAnswer.answerKey", { answer: p.correctAnswer })}
          </Text>
        ) : (
          <Button label={t("buzzin.showAnswer")} onPress={open.showAnswer} quiet testID="show-answer" />
        ))}
        {rows.length > 0 && (
          <Card>
            <Heading>{t("openAnswer.title")}</Heading>
            {rows.map((entry) => {
              const verdict = entry.analysisStatus === "done" ? entry.answerVerdict : null;
              const color = verdict === "correct" ? tokens.color.correct : verdict === "partial" ? tokens.color.primary : verdict === "incorrect" ? tokens.color.wrong : tokens.color.line;
              return (
                <View key={`${entry.playerId}:${entry.at}`} style={s.row} testID="open-row">
                  <View style={s.rowBody}>
                    <View style={s.rowHead}>
                      <Text style={s.rowName}>{entry.displayName}</Text>
                      <Text style={[s.badge, { backgroundColor: color, color: verdict ? "#FFFFFF" : tokens.color.ink }]}>{t(openVerdictKey(entry))}</Text>
                      {(entry.points || 0) > 0 && <Text style={s.rowName}>{t("openAnswer.points", { n: entry.points || 0 })}</Text>}
                    </View>
                    <Text style={s.said}>{entry.text}</Text>
                    {!!entry.spokenFeedback && <Text style={s.feedback}>{entry.spokenFeedback}</Text>}
                  </View>
                  {!!entry.responseAudio && (
                    <FocusPressable onPress={() => open.play(entry)} accessibilityRole="button" accessibilityLabel={t("openAnswer.playRecording")} style={s.play}>
                      <Text style={s.playText}>▶</Text>
                    </FocusPressable>
                  )}
                </View>
              );
            })}
          </Card>
        )}
        {!!open.error && <Body tone="muted">{open.error}</Body>}
      </View>
    </ExerciseFrame>
  );
}
