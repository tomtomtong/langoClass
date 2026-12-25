// The big screen during Everyone Answers (public/host-open-answer.js):
// Tommy reads the question, the teacher opens answers, everyone records,
// and the board fills in as each answer is marked.
import { useState } from "react";
import { Redirect } from "expo-router";
import { nav } from "../src/stage/Transition.tsx";
import { StyleSheet, View } from "react-native";
import { openRows, openStatusKey, openVerdictKey } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { Answer, Mark, Now, Picture, Question } from "../src/elderlyRoom.tsx";
import { ExerciseFrame, WrapUpBoards, useKept, useSecondsLeft } from "../src/exerciseKit.tsx";
import { mediaUrl } from "../src/mediaUrl.ts";
import { Big, E, H, P, Panel, Play, Press } from "../src/tabs/elderly.tsx";
import type { WrapUp } from "../src/useExerciseRun.ts";
import { OpenStage } from "../src/stage/OpenStage.tsx";
import { WrapUpStage } from "../src/stage/Podium.tsx";

export default function OpenAnswer() {
  useKeepAwake();
  const { t } = useI18n();
  const { user, room, run, open: live, origin, prefs } = useHostSession();
  const [wrap, setWrap] = useState<WrapUp | null>(null);
  // Finish closes the exercise first, then shows the boards; no redirect in between.
  const [finishing, setFinishing] = useState(false);
  const open = useKept(live, finishing);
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
  if (!prefs.elderly) return <OpenStage open={open} onStop={stop} onFinish={finish} left={left} />;
  if (wrap) {
    return (
      <ExerciseFrame meta="" canStop={false} onStop={stop} footer={<Big label={t("host.backToSections")} onPress={() => nav.replace("/sections")} preferred testID="back-sections" />}>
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
  if (p?.phase === "ready") footer = <Big label={t("openAnswer.openAnswers")} onPress={open.openWindow} disabled={open.speaking || open.busy} preferred testID="open-answers" />;
  else if (answering) footer = <Big label={t("openAnswer.closeAnswers")} onPress={open.closeWindow} disabled={open.busy} quiet testID="close-answers" />;
  else if (done)
    footer = p?.hasNextQuestion ? (
      <Big label={t("openAnswer.nextQuestion")} onPress={open.nextQuestion} disabled={open.busy} preferred testID="next" />
    ) : (
      <Big label={t("openAnswer.finish")} onPress={finish} disabled={open.busy} still preferred testID="finish" />
    );

  return (
    <ExerciseFrame meta={meta} canStop onStop={stop} footer={footer}>
      <Panel>
        {!!image && <Picture uri={image} />}
        <Question seconds={answering ? left : null} urgent={5} testID="open-topic">
          {p?.topic || ""}
        </Question>
        <Now share={answering && p?.totalStudents ? (p.submittedCount || 0) / p.totalStudents : undefined} testID="open-status">
          {[t(openStatusKey(p, open.speaking)), p && p.phase !== "ready" ? t("openAnswer.answeredCount", { n: p.submittedCount || 0, total: p.totalStudents || 0 }) : ""].filter(Boolean).join(" ")}
        </Now>
        {done &&
          !!p?.correctAnswer &&
          (open.answerShown ? (
            <Answer label={t("openAnswer.answerKey", { answer: p.correctAnswer })} testID="answer-key" />
          ) : (
            <Big label={t("buzzin.showAnswer")} onPress={open.showAnswer} quiet testID="show-answer" style={{ alignSelf: "flex-start" }} />
          ))}
        {!!open.error && <P color={E.wrong}>{open.error}</P>}
      </Panel>
      {rows.length > 0 && (
        <Panel style={{ gap: 0 }}>
          <H>{t("openAnswer.title")}</H>
          {rows.map((entry) => {
            const verdict = entry.analysisStatus === "done" ? entry.answerVerdict : null;
            return (
              <View key={`${entry.playerId}:${entry.at}`} style={s.row} testID="open-row">
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: 14, rowGap: 6 }}>
                    <H>{entry.displayName}</H>
                    <Mark tone={verdict === "correct" ? "good" : verdict === "partial" ? "part" : verdict === "incorrect" ? "wrong" : "wait"}>{t(openVerdictKey(entry))}</Mark>
                    {(entry.points || 0) > 0 && <P color={E.purple}>{t("openAnswer.points", { n: entry.points || 0 })}</P>}
                  </View>
                  <P color={E.ink}>{entry.text}</P>
                  {!!entry.spokenFeedback && <P>{entry.spokenFeedback}</P>}
                </View>
                {!!entry.responseAudio && (
                  <Press onPress={() => open.play(entry)} accessibilityRole="button" accessibilityLabel={`${t("openAnswer.playRecording")} ${entry.displayName}`} style={s.play}>
                    <Play size={30} />
                  </Press>
                )}
              </View>
            );
          })}
        </Panel>
      )}
    </ExerciseFrame>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 18, paddingVertical: 14, borderTopWidth: 2, borderTopColor: "#E4D9EE", marginTop: 12 },
  play: { width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: E.purple, backgroundColor: E.cream, alignItems: "center", justifyContent: "center" },
});
