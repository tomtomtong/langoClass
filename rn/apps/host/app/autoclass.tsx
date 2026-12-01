// An autoclass lesson on the big screen (public/autoclass.html), first part: the lesson video and
// its multiple-choice questions, the results pages and the class's points at the end.
import { useState } from "react";
import { Redirect, router } from "expo-router";
import { Text, View } from "react-native";
import { useEvent } from "expo";
import { VideoView, useVideoPlayer } from "expo-video";
import { Autoclass } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { Body, Button, Card, Field, Heading, Screen, useStyles } from "../src/kit.tsx";
import { Board, ExerciseFrame, exerciseStyles, useSecondsLeft } from "../src/exerciseKit.tsx";
import { useAutoclass, type ResultView } from "../src/useAutoclass.ts";

// Rendered lessons live on the server that rendered them; a dev build can point elsewhere.
const LESSON_ORIGIN = process.env.EXPO_PUBLIC_LANGO_LESSON_ORIGIN || "";
const LESSON_ID = process.env.EXPO_PUBLIC_LANGO_LESSON_ID || "";

export default function AutoclassScreen() {
  const { t } = useI18n();
  const { user, room, origin, run } = useHostSession();
  const [lessonId, setLessonId] = useState(LESSON_ID);
  const [chosen, setChosen] = useState("");
  if (!user) return <Redirect href="/" />;
  if (!room.roomId) return <Redirect href="/classes" />;

  if (chosen) return <Stage lessonId={chosen} lessonOrigin={LESSON_ORIGIN || origin} socket={run.socket} roomId={room.roomId} onLeave={() => setChosen("")} />;

  const go = () => {
    const id = lessonId.trim();
    if (id) setChosen(id);
  };
  return (
    <Screen
      title={t("host.autoclass")}
      onBack={() => router.replace("/waiting")}
      footer={<Button label={`${t("common.start")} ›`} onPress={go} disabled={!lessonId.trim()} testID="lesson-go" />}
    >
      <Card>
        <Field label={t("host.autoclassLesson")} value={lessonId} onChangeText={setLessonId} autoCapitalize="none" autoCorrect={false} onSubmitEditing={go} testID="lesson-id" />
      </Card>
    </Screen>
  );
}

function Stage({ lessonId, lessonOrigin, socket, roomId, onLeave }: { lessonId: string; lessonOrigin: string; socket: any; roomId: string; onLeave(): void }) {
  useKeepAwake();
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const player = useVideoPlayer(null, (p) => {
    p.loop = false;
  });
  const { isPlaying } = useEvent(player, "playingChange", { isPlaying: player.playing });
  const ac = useAutoclass({ socket, roomId, lessonOrigin, lessonId, player });
  const left = useSecondsLeft(ac.live?.endsAt ?? null);

  const leave = async () => {
    await ac.stop();
    onLeave();
  };

  if (ac.status === "loading" || ac.status === "error") {
    return (
      <Screen title={t("host.autoclass")} onBack={onLeave}>
        <Body tone={ac.status === "error" ? "wrong" : "muted"} live>
          {ac.status === "error" ? ac.error : t("host.autoclassLoading")}
        </Body>
      </Screen>
    );
  }

  const lesson = ac.lesson!;
  const counts = Autoclass.lessonCounts(lesson);
  const ended = ac.status === "ended";
  let footer = null;
  if (ac.status === "ready") footer = <Button label={`▶ ${t("host.autoclassStart")}`} onPress={ac.start} testID="lesson-start" />;
  else if (ended) footer = <Button label={t("host.backToSections")} onPress={() => leave().then(() => router.replace("/waiting"))} testID="lesson-back" />;
  else
    footer = (
      <View style={s.footerRow}>
        <View style={{ flex: 1 }}>
          <Button label={isPlaying ? `❚❚ ${t("video.pause")}` : `▶ ${t("video.play")}`} onPress={ac.togglePause} disabled={ac.status !== "playing"} quiet testID="lesson-pause" />
        </View>
        <View style={{ flex: 1 }}>
          <Button label={`${t("host.autoclassSkip")} ›`} onPress={ac.skip} disabled={ac.status !== "question" && ac.status !== "result"} quiet testID="lesson-skip" />
        </View>
      </View>
    );

  const meta = ended ? "" : ac.status === "ready" ? t("host.autoclassCounts", { questions: counts.questions }) : lesson.title;
  return (
    <ExerciseFrame meta={meta} canStop={!ended} onStop={leave} footer={footer}>
      {ended ? (
        <View style={{ gap: tokens.space.lg }}>
          <Text style={s.big} accessibilityRole="header">
            {t("host.autoclassEnded")}
          </Text>
          <Board title={lesson.title} rows={ac.totals.map((row) => ({ id: row.id, name: row.name, value: t("mcq.pts", { n: row.score }) }))} />
        </View>
      ) : (
        <View style={{ gap: tokens.space.md }}>
          {ac.status === "ready" && (
            <Text style={s.topic} accessibilityRole="header">
              {lesson.title}
            </Text>
          )}
          <View style={s.video}>
            <VideoView player={player} style={{ width: "100%", height: "100%" }} contentFit="contain" nativeControls={false} />
            {ac.result && <ResultPage view={ac.result} />}
          </View>
          {ac.live && (
            <View style={s.footerRow} testID="lesson-live">
              <Text style={[s.status, { flex: 1 }]} accessibilityLiveRegion="polite">
                {ac.live.everyone ? t("host.autoclassEveryone") : ac.live.total ? t("host.answeredOf", { answered: ac.live.answered, total: ac.live.total }) : ""}
              </Text>
              {left != null && !ac.live.everyone && (
                <View style={[s.timer, { width: 72, height: 72 }, left <= 5 && s.timerUrgent]}>
                  <Text style={[s.timerText, { fontSize: 32 }]}>{left}</Text>
                </View>
              )}
            </View>
          )}
        </View>
      )}
    </ExerciseFrame>
  );
}

// The results page over the paused video: (1) how the class answered, (2) who got it right.
// Bars stand in for the web page's donut for now.
function ResultPage({ view }: { view: ResultView }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const most = Math.max(1, ...view.summary.counts);
  return (
    <View style={{ position: "absolute", inset: 0, backgroundColor: tokens.color.surface, padding: tokens.space.lg, gap: tokens.space.md, justifyContent: "center" }} testID={`result-page-${view.page}`}>
      {view.page === 1 ? (
        <>
          <Heading>{view.question || t("host.autoclassClass")}</Heading>
          {view.options.map((text, index) => {
            const right = index === view.correctIndex;
            const n = view.summary.counts[index] || 0;
            return (
              <View key={index} style={s.barRow}>
                <Text style={[s.barLabel, right && s.barLabelCorrect]} numberOfLines={2}>
                  {right ? "✓ " : ""}
                  {text}
                </Text>
                <View style={s.barTrack}>
                  <View style={[s.barFill, { width: `${(n / most) * 100}%`, backgroundColor: right ? tokens.color.correct : tokens.color.line }]} />
                </View>
                <Text style={s.barCount}>{n}</Text>
              </View>
            );
          })}
        </>
      ) : (
        <>
          <Text style={s.correct} accessibilityRole="header">
            {view.names.length ? t("host.autoclassRight", { n: view.summary.right, total: view.summary.total }) : t("host.autoclassNobody")}
          </Text>
          <View style={[s.names, { justifyContent: "center" }]}>
            {view.names.map((name, index) => (
              <View key={`${name}-${index}`} style={s.name}>
                <Text style={[s.nameText, { fontSize: tokens.font.title }]}>{name}</Text>
              </View>
            ))}
          </View>
        </>
      )}
      {!!view.caption && (
        <Text style={[s.status, { color: tokens.color.primary }]} accessibilityLiveRegion="polite" testID="tommy-says">
          {view.mood === "excited" ? "🎉 " : "🐻 "}
          {view.caption}
        </Text>
      )}
    </View>
  );
}
