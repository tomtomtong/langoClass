// The big screen during an Uncle Tommy lecture (public/host-room-quiz.js showHostLectureExercise):
// a lecture.json is live HTML and animation, not a video file, so it plays in the site's own
// lecture page (lecture.html, with its own play, pause and replay). Students watch the big screen;
// Finish closes it (watching earns the points, as for a video).
import { useState } from "react";
import { Redirect } from "expo-router";
import { nav } from "../src/stage/Transition.tsx";
import { Text, View } from "react-native";
import { lecturePageUrl, lectureUrlOf } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { useStyles } from "../src/kit.tsx";
import { Foot, usePictureWidth } from "../src/elderlyRoom.tsx";
import { Big } from "../src/tabs/elderly.tsx";
import { ExerciseFrame, WrapUpBoards, exerciseStyles } from "../src/exerciseKit.tsx";
import { ExerciseStageFrame } from "../src/stage/ExerciseStage.tsx";
import { WrapUpStage } from "../src/stage/Podium.tsx";
import { PillButton } from "../src/stage/kit.tsx";
import { SCREEN, StatusLine } from "../src/stage/show.tsx";
import { LectureView, canPlayLecture } from "../src/lecture/LectureView";
import type { WrapUp } from "../src/useExerciseRun.ts";

export default function Lecture() {
  useKeepAwake();
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const { user, room, run, origin, prefs } = useHostSession();
  const [wrap, setWrap] = useState<WrapUp | null>(null);
  const [finishing, setFinishing] = useState(false);
  const pictureWidth = usePictureWidth();
  const exercise = run.running?.exercise || null;
  const lecture = lectureUrlOf(exercise);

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
  if (wrap) {
    return (
      <ExerciseFrame meta="" canStop={false} onStop={stop} footer={<Big label={t("host.backToSections")} onPress={() => nav.replace("/sections")} preferred testID="back-sections" />}>
        <WrapUpBoards wrap={wrap} />
      </ExerciseFrame>
    );
  }

  const title = String(exercise?.title || "");
  const points = t("mcq.pts", { n: 200 });
  const lecturer = !canPlayLecture ? (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: tokens.space.lg }}>
      <Text style={s.status}>{t("host.lectureNotOnTv")}</Text>
    </View>
  ) : (
    !!lecture && !finishing && <LectureView url={lecturePageUrl(origin, lecture)} title={title} />
  );
  // Nothing was watched on an Apple TV, so it only goes back: Finish would give everyone the points.
  if (!prefs.elderly) {
    return (
      <ExerciseStageFrame
        title={title}
        points={points}
        onStop={stop}
        status={!!exercise?.subTitle && <StatusLine>{String(exercise.subTitle)}</StatusLine>}
        actions={
          canPlayLecture ? (
            <PillButton label={t("openAnswer.finish")} onPress={finish} disabled={finishing} tone="gold" height={76} size={30} next testID="finish" />
          ) : (
            <PillButton label={t("host.backToSections")} onPress={stop} tone="gold" height={76} size={30} preferred testID="back-sections" />
          )
        }
      >
        <View style={{ position: "absolute", ...SCREEN, borderRadius: 40, overflow: "hidden", backgroundColor: "#F3EEFA" }}>{lecturer}</View>
      </ExerciseStageFrame>
    );
  }
  return (
    <ExerciseFrame
      meta={`${title} · ${points}`}
      canStop
      onStop={stop}
      bar
      footer={
        <>
          <Foot>{String(exercise?.subTitle || "")}</Foot>
          {canPlayLecture ? <Big label={t("openAnswer.finish")} onPress={finish} disabled={finishing} still testID="finish" /> : <Big label={t("host.backToSections")} onPress={stop} preferred testID="back-sections" />}
        </>
      }
    >
      <View style={{ gap: tokens.space.md, width: pictureWidth, alignSelf: "center" }}>
        <View style={[s.video, { backgroundColor: "#f3eefa" }]}>{lecturer}</View>
      </View>
    </ExerciseFrame>
  );
}
