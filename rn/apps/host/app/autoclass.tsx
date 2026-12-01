// An autoclass lesson on the big screen (public/autoclass.html): the lesson video, its
// questions, polls and spelling races, Tommy answering the students' own questions, the results
// pages and the class's points at the end.
import { useState } from "react";
import { Redirect, router } from "expo-router";
import { Text, View } from "react-native";
import { useEvent } from "expo";
import { VideoView, useVideoPlayer } from "expo-video";
import { Autoclass, type Participant, type RoomSocket } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { Body, Button, Card, Field, Heading, Screen, useStyles } from "../src/kit.tsx";
import { Board, ExerciseFrame, exerciseStyles, useSecondsLeft } from "../src/exerciseKit.tsx";
import { useAutoclass, type Live, type PollView, type ResultView, type TutorView } from "../src/useAutoclass.ts";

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

  if (chosen) return <Stage lessonId={chosen} lessonOrigin={LESSON_ORIGIN || origin} socket={run.socket} roomId={room.roomId} participants={room.participants} onLeave={() => setChosen("")} />;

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

function Stage({
  lessonId,
  lessonOrigin,
  socket,
  roomId,
  participants,
  onLeave,
}: {
  lessonId: string;
  lessonOrigin: string;
  socket: RoomSocket;
  roomId: string;
  participants: Participant[];
  onLeave(): void;
}) {
  useKeepAwake();
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const player = useVideoPlayer(null, (p) => {
    p.loop = false;
  });
  const { isPlaying } = useEvent(player, "playingChange", { isPlaying: player.playing });
  const ac = useAutoclass({ socket, roomId, lessonOrigin, lessonId, player, participants });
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
          <Button label={`${t("host.autoclassSkip")} ›`} onPress={ac.skip} disabled={ac.status !== "question" && ac.status !== "result" && ac.status !== "tutor"} quiet testID="lesson-skip" />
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
            {ac.poll && <PollBoard poll={ac.poll} />}
            {ac.result && <ResultPage view={ac.result} />}
            {ac.tutor && <TutorCard view={ac.tutor} />}
          </View>
          {ac.hands && !ac.tutor && (
            <Text style={[s.status, { color: tokens.color.primary }]} accessibilityLiveRegion="polite" testID="lesson-hands">
              ✋ {ac.hands.count === 1 ? t("host.autoclassHand", { name: ac.hands.first || "?" }) : t("host.autoclassHands", { n: ac.hands.count })}
            </Text>
          )}
          {ac.live && <LiveStrip live={ac.live} left={left} />}
        </View>
      )}
    </ExerciseFrame>
  );
}

// While the class answers: how many are in, the clock, and for a warm-up the names as they speak.
function LiveStrip({ live, left }: { live: Live; left: number | null }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const count = live.total ? t("host.answeredOf", { answered: live.answered, total: live.total }) : "";
  const join = (...parts: string[]) => parts.filter(Boolean).join(" · ");
  let text = count;
  switch (live.phase) {
    case "marking":
      text = t("host.autoclassMarking");
      break;
    case "spoken":
      text = t("host.autoclassSpoken");
      break;
    case "voted":
      text = live.answered ? t("host.autoclassVoteThanks") : t("host.autoclassNoVotes");
      break;
    case "timeUp":
      text = t("host.autoclassTimeUp");
      break;
    case "poll":
      text = join(t("host.autoclassVotePhone"), live.total ? t("host.autoclassVoted", { n: live.answered, total: live.total }) : "");
      break;
    case "spell":
      text = join(
        t("host.autoclassSpellPhone"),
        t("host.autoclassSpelled", { n: live.spelled || 0 }),
        live.finished ? t("host.autoclassSpelledAll", { n: live.finished }) : ""
      );
      break;
    case "ask":
    case "speak":
      text = live.everyone ? t("host.autoclassEveryone") : join(t(live.phase === "ask" ? "host.autoclassAnswerPhone" : "host.autoclassSayPhone"), count);
      break;
    default:
      text = live.everyone ? t("host.autoclassEveryone") : count;
  }
  return (
    <View style={{ gap: tokens.space.sm }} testID="lesson-live">
      <View style={s.footerRow}>
        <Text style={[s.status, { flex: 1 }]} accessibilityLiveRegion="polite">
          {text}
        </Text>
        {left != null && !live.everyone && (
          <View style={[s.timer, { width: 72, height: 72 }, left <= 5 && s.timerUrgent]}>
            <Text style={[s.timerText, { fontSize: 32 }]}>{left}</Text>
          </View>
        )}
      </View>
      {live.names.length > 0 && (
        <View style={[s.names, { justifyContent: "center" }]} testID="lesson-names">
          {live.names.map((name, index) => (
            <View key={`${name}-${index}`} style={[s.name, { backgroundColor: tokens.color.primary }]}>
              <Text style={[s.nameText, { fontSize: tokens.font.title }]}>👋 {name}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

// Tommy answering a student's question, over the paused video: who asked, the question, and the
// answer lighting up as he says it.
function TutorCard({ view }: { view: TutorView }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  let n = 0;
  return (
    <View
      style={{ position: "absolute", right: tokens.space.md, top: tokens.space.md, bottom: tokens.space.md, width: "62%", overflow: "hidden", backgroundColor: tokens.color.surface, borderRadius: tokens.radius.lg, padding: tokens.space.lg, gap: tokens.space.sm, borderWidth: 2, borderColor: tokens.color.primary }}
      testID="tutor-card"
    >
      <Text style={[s.status, { color: tokens.color.primary, textAlign: "left" }]}>🐻 {view.name ? t("host.autoclassAsks", { name: view.name }) : t("host.autoclassAQuestion")}</Text>
      {view.showText && (
        <>
          {!!view.question && <Text style={[s.said, { fontStyle: "italic" }]}>“{view.question}”</Text>}
          <Text style={{ fontSize: tokens.font.body, fontWeight: "800", lineHeight: Math.round(tokens.font.body * 1.35) }} accessibilityLabel={view.pieces.join("")} testID="tutor-answer">
            {view.pieces.map((piece, index) => {
              if (!/\S/.test(piece)) return piece;
              n += 1;
              return (
                <Text key={index} style={{ color: n <= view.lit ? tokens.color.ink : tokens.color.line }}>
                  {piece}
                </Text>
              );
            })}
          </Text>
        </>
      )}
    </View>
  );
}

// A poll over the paused video: each bar is that option's share of the class, so it only grows.
function PollBoard({ poll }: { poll: PollView }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  return (
    <View style={{ position: "absolute", inset: 0, backgroundColor: tokens.color.surface, padding: tokens.space.lg, gap: tokens.space.md, justifyContent: "center" }} testID="poll">
      <Text style={[s.status, { color: tokens.color.primary }]}>{t("host.autoclassPollTag")}</Text>
      <Heading>{poll.question}</Heading>
      {poll.options.map((text, index) => (
        <View key={index} style={s.barRow}>
          <Text style={s.barLabel} numberOfLines={2}>
            {text}
          </Text>
          <View style={s.barTrack}>
            <View style={[s.barFill, { width: `${(poll.shares[index] || 0) * 100}%`, backgroundColor: tokens.color.primary }]} />
          </View>
          <Text style={s.barCount}>{poll.counts[index] || 0}</Text>
        </View>
      ))}
    </View>
  );
}

// The results page over the paused video: (1) how the class answered, (2) who got it right.
// Bars stand in for the web page's donut for now.
function ResultPage({ view }: { view: ResultView }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const most = Math.max(1, ...view.summary.counts);
  const own: Partial<Record<ResultView["kind"], string[]>> = {
    ask: [`✅ ${t("host.autoclassGot")}`, `👍 ${t("host.autoclassPartly")}`, `💪 ${t("host.autoclassNotYet")}`],
    speak: [`🌟 ${t("host.autoclassGreat")}`, `👍 ${t("host.autoclassAlmost")}`, `💪 ${t("host.autoclassGoodTry")}`],
    spell: [`🏆 ${t("host.autoclassAllWords")}`, `✏️ ${t("host.autoclassSomeWords")}`, `💪 ${t("host.autoclassNoneYet")}`],
  };
  const options = own[view.kind] || view.options;
  const tag = view.kind === "speak" ? t("host.autoclassSpeakTag") : view.kind === "spell" ? t("host.autoclassSpellTag") : view.tag;
  // Speaking has no right answer to show; a race shows the word the class found hardest.
  const answer = !view.answer ? "" : view.kind === "spell" ? t("host.autoclassHardest", { word: view.answer }) : t("openAnswer.answerKey", { answer: view.answer });
  const total = view.summary.total;
  const headline =
    view.kind === "speak"
      ? `${t("host.autoclassGreatSpeaking")} · ${t("host.autoclassHadGo", { n: view.summary.answered, total })}`
      : view.kind === "spell"
        ? `${t("host.autoclassTopSpellers")} · ${view.summary.right} / ${total}`
        : t("host.autoclassRight", { n: view.summary.right, total });
  return (
    <View style={{ position: "absolute", inset: 0, backgroundColor: tokens.color.surface, padding: tokens.space.lg, gap: tokens.space.md, justifyContent: "center" }} testID={`result-page-${view.page}`}>
      {!!tag && <Text style={[s.status, { color: tokens.color.primary }]}>{tag}</Text>}
      {view.kind === "warm" ? (
        <>
          <Text style={s.topic} accessibilityRole="header">
            {view.question}
          </Text>
        </>
      ) : view.page === 1 ? (
        <>
          <Heading>{view.question || t("host.autoclassClass")}</Heading>
          {!!answer && <Text style={s.key}>{answer}</Text>}
          {options.map((text, index) => {
            const right = view.kind !== "speak" && index === view.correctIndex;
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
            {view.names.length ? headline : t("host.autoclassNobody")}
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
          {view.caption.startsWith("💬") ? "" : view.mood === "excited" ? "🎉 " : "🐻 "}
          {view.caption}
        </Text>
      )}
    </View>
  );
}
