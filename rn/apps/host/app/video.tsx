// The big screen during a video (public/host-room-quiz.js
// showHostVideoExercise): students watch the big screen; the teacher plays,
// pauses or starts over, and Finish closes it (watching earns the points).
import { useEffect, useState } from "react";
import { Redirect } from "expo-router";
import { nav } from "../src/stage/Transition.tsx";
import { View } from "react-native";
import { useEvent } from "expo";
import { VideoView, useVideoPlayer } from "expo-video";
import { captionTracksOf, videoUrlOf } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { Foot, usePictureWidth } from "../src/elderlyRoom.tsx";
import { Big } from "../src/tabs/elderly.tsx";
import { ExerciseFrame, WrapUpBoards } from "../src/exerciseKit.tsx";
import { mediaUrl } from "../src/mediaUrl.ts";
import { WrapUpStage } from "../src/stage/Podium.tsx";
import type { WrapUp } from "../src/useExerciseRun.ts";
import { ExerciseStageFrame } from "../src/stage/ExerciseStage.tsx";
import { VideoStage } from "../src/stage/VideoStage.tsx";
import { PillButton, Toast } from "../src/stage/kit.tsx";
import { useNextStep } from "../src/useNextStep.ts";
import { useSoundHold } from "../src/sound.ts";

export default function Video() {
  useKeepAwake();
  const { t } = useI18n();
  const pictureWidth = usePictureWidth();
  const { user, room, run, origin, prefs } = useHostSession();
  const [wrap, setWrap] = useState<WrapUp | null>(null);
  // Finish closes the exercise first, then shows the boards; no redirect in between.
  const [finishing, setFinishing] = useState(false);
  const [ended, setEnded] = useState(false);
  const exercise = run.running?.exercise || null;
  const url = mediaUrl(origin, videoUrlOf(exercise));
  const player = useVideoPlayer(url || null, (p) => {
    p.loop = false;
    p.play();
  });
  const { isPlaying } = useEvent(player, "playingChange", { isPlaying: player.playing });
  const next = useNextStep();
  // The music steps aside while the video plays (audio isolation).
  useSoundHold("duck", isPlaying);
  useEffect(() => {
    const sub = player.addListener("playToEnd", () => setEnded(true));
    return () => sub.remove();
  }, [player]);

  if (!user) return <Redirect href="/" />;
  if (!room.roomId) return <Redirect href="/classes" />;
  if (!run.running && !wrap && !finishing) return <Redirect href="/sections" />;

  const stop = async () => {
    player.pause();
    await run.end();
    nav.replace("/sections");
  };
  const finish = async () => {
    player.pause();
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

  if (!prefs.elderly) {
    // Next starts what comes next straight away (host-room-quiz.js handleHostVideoNextClick); with
    // nothing after it, Finish shows the boards.
    const goNext = async () => {
      player.pause();
      setFinishing(true);
      run.markDone();
      await run.end();
      await next.go(() => setFinishing(false));
    };
    return (
      <ExerciseStageFrame
        title={String(exercise?.title || "")}
        points={t("mcq.pts", { n: 200 })}
        onStop={stop}
        actions={
          next.step ? (
            <PillButton label={next.label} onPress={() => void goNext()} disabled={next.busy || finishing} tone="gold" height={76} size={30} next style={{ maxWidth: 1100 }} testID="next-exercise" />
          ) : (
            <PillButton label={t("openAnswer.finish")} onPress={finish} disabled={finishing} tone="gold" height={76} size={30} next testID="finish" />
          )
        }
      >
        <VideoStage
          player={player}
          tracks={captionTracksOf(exercise)}
          trackUrl={(track) => mediaUrl(origin, track.url)}
          ended={ended}
          onReplay={() => {
            player.currentTime = 0;
            setEnded(false);
            player.play();
          }}
        />
        {!!next.error && <Toast text={next.error} tone="wrong" />}
      </ExerciseStageFrame>
    );
  }

  const footer = (
    <>
      <Foot>{String(exercise?.subTitle || "")}</Foot>
      <Big
        label={isPlaying ? t("video.pause") : t("video.play")}
        onPress={() => {
          if (isPlaying) player.pause();
          else {
            if (ended) player.currentTime = 0;
            setEnded(false);
            player.play();
          }
        }}
        quiet
        play={!isPlaying}
        testID="play-pause"
      />
      <Big label={t("openAnswer.finish")} onPress={finish} still testID="finish" />
    </>
  );

  return (
    <ExerciseFrame meta={`${exercise?.title || ""} · ${t("mcq.pts", { n: 200 })}`} canStop onStop={stop} footer={footer} bar>
      <View style={{ width: pictureWidth, alignSelf: "center", aspectRatio: 16 / 9, borderRadius: 28, backgroundColor: "#000000", overflow: "hidden" }}>
        <VideoView player={player} style={{ width: "100%", height: "100%" }} contentFit="contain" nativeControls={false} />
      </View>
    </ExerciseFrame>
  );
}
