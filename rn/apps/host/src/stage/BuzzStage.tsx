// Buzz In on the big screen (host-room-quiz.js): the question on the board, then under it one thing at
// a time: Uncle Tommy reading, the big "Get ready" button, the clock sending out rings while the class
// races to buzz, the name of the student who got there first, and what they said with Tommy's verdict.
// Nobody buzzed: Uncle Tommy says so, with Lucky Draw beside Next.
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { latestBuzzResponse, type HostBuzzResponse } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../HostSession.tsx";
import { mediaUrl } from "../mediaUrl.ts";
import { ExerciseStageFrame, LightButton, PromptButton, StartFlash } from "./ExerciseStage.tsx";
import { C, PillButton, T } from "./kit.tsx";
import { Burst, Enter, prefersReducedMotion } from "./Impact.tsx";
import { Board, Clock, Face, GOLD, QuestionBoard, RightAnswer, SHOW, StatusLine, TommySays, VERDICTS, VerdictMark, Wave, fitText, type Verdict } from "./show.tsx";
import { useSoundHold } from "../sound.ts";
import type { HostBuzz } from "../useHostBuzz.ts";

const BOARD_H = 340;
const UNDER = SHOW.top + BOARD_H + 28;

export function BuzzStage({ buzz, onStop, onFinish, left }: { buzz: HostBuzz; onStop: () => void; onFinish: () => void; left: number | null }) {
  const { t } = useI18n();
  const { origin } = useHostSession();
  useSoundHold("duck", buzz.stage.kind === "reading");
  const p = buzz.payload;
  const stage = buzz.stage;
  const [flash, setFlash] = useState(0);
  useEffect(() => {
    if (stage.kind === "join") setFlash((n) => n + 1);
  }, [stage.kind]);

  const latest = latestBuzzResponse(p);
  const ended = stage.kind === "answered" || stage.kind === "empty";

  const next = p?.hasNextQuestion ? (
    <PillButton label={t("openAnswer.nextQuestion")} onPress={buzz.nextQuestion} disabled={buzz.busy} tone="gold" height={76} size={30} next preferred testID="next" />
  ) : (
    <PillButton label={t("openAnswer.finish")} onPress={onFinish} disabled={buzz.busy} tone="gold" height={76} size={30} next preferred testID="finish" />
  );
  let actions = null;
  if (stage.kind === "retryChoice")
    actions = (
      <>
        <PillButton label={t("buzzin.hostSkipRetry")} onPress={() => buzz.retry(false)} disabled={buzz.busy} tone="ghost" height={76} size={30} testID="skip-retry" />
        <PillButton label={t("buzzin.hostRetry", { name: stage.name })} onPress={() => buzz.retry(true)} disabled={buzz.busy} tone="gold" height={76} size={30} preferred testID="retry" />
      </>
    );
  else if (ended)
    actions = (
      <>
        {!!p?.correctAnswer && !buzz.answerShown && <PillButton label={t("buzzin.showAnswer")} onPress={buzz.showAnswer} tone="ghost" height={76} size={30} testID="show-answer" />}
        {stage.kind === "empty" && <PillButton label={t("buzzin.luckyDraw")} onPress={buzz.luckyDraw} disabled={buzz.busy} tone="ghost" height={76} size={30} testID="lucky-draw" />}
        {next}
      </>
    );

  let status = "";
  if (stage.kind === "ready") status = t("buzzin.tapGetReady");
  else if (stage.kind === "join") status = t("buzzin.joinCountdown", { n: left ?? p?.joinSecondsRemaining ?? 20 });
  else if (stage.kind === "retryChoice") status = t("buzzin.waitingRetryChoice", { name: stage.name });
  else if (stage.kind === "answered") status = t("buzzin.hasAnswered", { name: stage.name });

  let under = null;
  switch (stage.kind) {
    case "reading":
      under = <TommySays key="reading" text={t("buzzin.uncleReading")} talking top={UNDER + 6} width={250} live testID="buzz-status" />;
      break;
    case "ready":
      under = (
        <View key="ready" style={s.centre} pointerEvents="box-none">
          <PromptButton label={t("buzzin.promptReady")} onPress={buzz.openJoin} disabled={buzz.busy} width={720} height={201} size={90} testID="get-ready" />
        </View>
      );
      break;
    case "join":
      under = (
        <View key="join" style={[s.centre, { flexDirection: "row", gap: 90 }]} pointerEvents="none">
          <View style={s.clock}>
            <Rings />
            {left != null && <Clock seconds={left} size={330} urgent={5} />}
          </View>
          <Enter from={{ x: 60 }} delay={120} duration={520} ease="expo">
            <T size={120} color="#FFFFFF" lines={1} style={{ letterSpacing: -2 }}>
              {t("buzzin.promptNow")}
            </T>
          </Enter>
        </View>
      );
      break;
    case "empty":
      under = <TommySays key="empty" text={t("buzzin.emptyHeadline")} sub={t("buzzin.emptySub")} top={UNDER + 6} width={250} live testID="buzz-status" />;
      break;
    case "calling":
    case "recording":
      under = <NamePlate key={`name${stage.name}`} name={stage.name} live={stage.kind === "recording"} status={stage.kind === "calling" ? t("buzzin.callingOn", { name: stage.name }) : t(stage.retry ? "buzzin.retryRecording" : "buzzin.waitingRecord", { name: stage.name })} />;
      break;
    default:
      under = latest ? <Said key={`${latest.playerId}:${latest.at || ""}`} answer={latest} onPlay={buzz.replay} /> : null;
  }

  return (
    <ExerciseStageFrame
      title={t("buzzin.title")}
      points={t("mcq.pts", { n: 300 })}
      step={p?.questionIndex || 0}
      steps={p?.totalQuestions || 1}
      onStop={onStop}
      actions={actions}
      status={
        buzz.error ? (
          <StatusLine testID="buzz-status">{buzz.error}</StatusLine>
        ) : ended && buzz.answerShown && p?.correctAnswer ? (
          <RightAnswer text={t("openAnswer.answerKey", { answer: p.correctAnswer })} testID="answer-key" />
        ) : status ? (
          <StatusLine testID="buzz-status">{status}</StatusLine>
        ) : null
      }
    >
      <QuestionBoard key={p?.questionIndex || 0} text={p?.topic || ""} image={mediaUrl(origin, p?.image)} height={BOARD_H} testID="buzz-topic" />
      {under}
      <StartFlash play={flash} />
    </ExerciseStageFrame>
  );
}

// Rings going out from the clock while anyone can still buzz.
function Rings() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 2100, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v]);
  if (prefersReducedMotion()) return null;
  return (
    <>
      {[0, 1, 2].map((i) => {
        // Each ring runs the same course a third of the loop later.
        const at = Array.from({ length: 13 }, (_, k) => k / 12);
        const part = (x: number) => (x + i / 3) % 1;
        return (
          <Animated.View
            key={i}
            style={[s.ring, { opacity: v.interpolate({ inputRange: at, outputRange: at.map((x) => (1 - part(x)) * (part(x) < 0.05 ? 0 : 0.6)) }), transform: [{ scale: v.interpolate({ inputRange: at, outputRange: at.map((x) => 1 + part(x) * 0.62) }) }] }]}
          />
        );
      })}
    </>
  );
}

// The student whose turn it is, as big as the stage allows.
function NamePlate({ name, status, live }: { name: string; status: string; live: boolean }) {
  const [bursts, setBursts] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setBursts(1), 260);
    return () => clearTimeout(timer);
  }, []);
  return (
    <View style={s.centre} pointerEvents="none">
      <Enter style={s.plate} from={{ scale: 1.7, rotate: -3 }} duration={420} ease="expo">
        <View style={{ alignItems: "center", justifyContent: "center" }}>
          <Burst bursts={bursts} color={GOLD} ink="#3A1C66" size={520} />
          <Face name={name} size={210} color={GOLD} ink={C.title} />
        </View>
        <View style={{ gap: 8, maxWidth: 1200 }}>
          <T size={fitText(name, 1180, 150, 104)} color="#FFFFFF" lines={1} style={{ letterSpacing: -1.5 }}>
            {name}
          </T>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 26, minHeight: 72 }}>
            {live && <Wave color={GOLD} height={64} />}
            <T w={800} size={38} color="#FFFFFF" accessibilityLiveRegion="polite" testID="buzz-status">
              {status}
            </T>
          </View>
        </View>
      </Enter>
    </View>
  );
}

// What the student said and how it was marked.
function Said({ answer, onPlay }: { answer: HostBuzzResponse; onPlay: () => void }) {
  const { t } = useI18n();
  const verdict = (answer.analysisStatus === "done" && answer.answerVerdict ? answer.answerVerdict : null) as Verdict | null;
  const look = verdict ? VERDICTS[verdict] : null;
  const height = SHOW.bottom - UNDER;
  const quote = answer.text ? `“${answer.text}”` : "";
  return (
    <Board top={UNDER} height={height}>
      <View style={{ flex: 1, flexDirection: "row" }}>
        <View style={[s.mark, { backgroundColor: look ? look.soft : "#EFE1F5" }]}>
          {verdict && look ? (
            <Enter key={verdict} from={{ scale: 0.3 }} duration={480} ease="spring" style={{ alignItems: "center", gap: 14 }}>
              <VerdictMark verdict={verdict} size={170} />
              <T size={46} color={look.ink} style={{ textAlign: "center" }}>
                {t(verdict === "correct" ? "buzzin.verdictCorrect" : verdict === "partial" ? "buzzin.verdictPartial" : "buzzin.verdictIncorrect")}
              </T>
            </Enter>
          ) : (
            <>
              <Wave color={C.primaryDeep} height={110} bars={7} />
              <T size={32} color={C.title} style={{ textAlign: "center" }} accessibilityLiveRegion="polite" testID="buzz-status">
                {t("buzzin.analyzing")}
              </T>
            </>
          )}
        </View>
        <View style={s.words}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 20 }}>
            <Face name={answer.displayName || ""} size={64} />
            <T size={38} color={C.title} lines={1} style={{ flex: 1 }}>
              {answer.displayName || ""}
            </T>
            {(answer.responseAudio || answer.analysisAudio) && answer.analysisStatus !== "pending" && <LightButton label={t("buzzin.playFeedback")} play onPress={onPlay} testID="replay" />}
          </View>
          {!!quote && (
            <T size={fitText(quote, 1180, 170, 62)} color={C.title} lines={4}>
              {quote}
            </T>
          )}
          {!!answer.spokenFeedback && (
            <T w={700} size={fitText(answer.spokenFeedback, 1180, 88, 32)} color={C.ink} lines={3}>
              {answer.spokenFeedback}
            </T>
          )}
        </View>
      </View>
    </Board>
  );
}

const s = StyleSheet.create({
  centre: { position: "absolute", left: SHOW.left, width: SHOW.width, top: UNDER, height: SHOW.bottom - UNDER, alignItems: "center", justifyContent: "center" },
  clock: { width: 330, height: 330, alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", left: 0, top: 0, width: 330, height: 330, borderRadius: 165, borderWidth: 8, borderColor: GOLD },
  plate: { flexDirection: "row", alignItems: "center", gap: 48 },
  mark: { width: 400, alignItems: "center", justifyContent: "center", gap: 28, padding: 24 },
  words: { flex: 1, justifyContent: "center", gap: 20, paddingHorizontal: 52 },
});
