// Buzz In in the old host's look (public/host.html #screen-host-buzzin, host-room-quiz.js): "Buzz in
// question 1 / 2" over the purple glass card with the topic, the big orange "Get ready" button, the
// gold countdown while students buzz, the student's answer and Tommy's verdict in the card; Uncle
// Tommy and Lucky Draw when nobody buzzed.
import { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { latestBuzzResponse } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../HostSession.tsx";
import { mediaUrl } from "../mediaUrl.ts";
import { ExerciseStageFrame, GlassCard, LightButton, PromptButton, RingCountdown, StartFlash } from "./ExerciseStage.tsx";
import { PillButton, RoomBar, T, TommySprite } from "./kit.tsx";
import { web } from "./css.ts";
import { Enter } from "./Impact.tsx";
import { useSoundHold } from "../sound.ts";
import type { HostBuzz } from "../useHostBuzz.ts";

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

  const total = p?.totalQuestions || 1;
  const index = p?.questionIndex || 0;
  const title = total > 1 ? t("buzzin.titleN", { n: index + 1, total }) : t("buzzin.title");
  const latest = latestBuzzResponse(p);
  const image = mediaUrl(origin, p?.image);
  const ended = stage.kind === "answered" || stage.kind === "empty";

  const next = p?.hasNextQuestion ? (
    <PillButton label={t("openAnswer.nextQuestion")} onPress={buzz.nextQuestion} disabled={buzz.busy} next preferred balanced testID="next" />
  ) : (
    <PillButton label={t("common.next")} onPress={onFinish} disabled={buzz.busy} next preferred balanced testID="finish" />
  );

  if (stage.kind === "empty") {
    return (
      <ExerciseStageFrame
        title={title}
        titleSize={75}
        dockLeft={36}
        onStop={onStop}
        footer={
          <>
            <PillButton label={t("buzzin.random")} onPress={buzz.luckyDraw} disabled={buzz.busy} tone="ghost" balanced testID="lucky-draw" />
            {next}
          </>
        }
      >
        <RoomBar />
        <GlassCard style={s.emptyCard} sparkle>
          <Enter from={{ x: -56, y: 28, rotate: -4 }} delay={160} duration={800} ease="expo" style={s.emptyTommy}>
            <TommySprite width={420} />
          </Enter>
          <View style={s.emptyText} pointerEvents="none">
            <T size={60} color="#FFFFFF" style={s.center} accessibilityLiveRegion="polite" testID="buzz-status">
              {t("buzzin.emptyHeadline")}
            </T>
            <T w={700} size={45} color="#FFFFFF" style={s.center}>
              {t("buzzin.emptySub")}
            </T>
          </View>
        </GlassCard>
        {!!buzz.error && <Status text={buzz.error} />}
      </ExerciseStageFrame>
    );
  }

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

  let footer = null;
  if (stage.kind === "retryChoice")
    footer = (
      <>
        <PillButton label={t("buzzin.hostSkipRetry")} onPress={() => buzz.retry(false)} disabled={buzz.busy} tone="ghost" testID="skip-retry" />
        <PillButton label={t("buzzin.hostRetry", { name: stage.name })} onPress={() => buzz.retry(true)} disabled={buzz.busy} preferred testID="retry" />
      </>
    );
  else if (stage.kind === "answered") footer = next;
  // While the question is up the old page's "Next" goes back to the exercises (host.js btn-host-buzzin-done).
  else footer = <PillButton label={t("common.next")} onPress={onStop} next balanced testID="buzz-done" />;

  const showPrompt = stage.kind === "ready" || stage.kind === "join" || stage.kind === "reading";
  const verdict = latest?.analysisStatus === "done" ? latest.answerVerdict : null;
  return (
    <ExerciseStageFrame title={title} titleSize={75} dockLeft={36} onStop={onStop} footer={footer}>
      <RoomBar />
      <GlassCard key={`card${index}`} style={s.card} sparkle>
        <T size={48} color="#FECA57" style={[s.points, web({ color: "transparent", backgroundImage: "linear-gradient(180deg,#feca57 0%,#ff9f43 100%)", WebkitBackgroundClip: "text", backgroundClip: "text" })]}>
          {t("mcq.pts", { n: 300 })}
        </T>
        {!!image && <Image source={{ uri: image }} style={s.image} resizeMode="contain" accessibilityIgnoresInvertColors />}
        <T w={700} size={image ? 36 : 44} color="#FFFFFF" style={s.topic} accessibilityRole="header" testID="buzz-topic">
          {p?.topic || ""}
        </T>
        {stage.kind === "join" && left != null && <RingCountdown seconds={left} size={238} border={15} font={100} />}
        {!!latest && !showPrompt && (
          <Enter key={`${latest.playerId}:${latest.at || ""}`} style={s.answer} from={{ y: 18, scale: 0.95 }} duration={520} ease="back">
            <View style={s.answerHead}>
              <T size={32} color="#FFFFFF">
                {latest.displayName || ""}
              </T>
              {verdict && (
                <Enter from={{ scale: 0.2 }} duration={460} ease="spring" style={[s.verdict, { backgroundColor: verdict === "correct" ? "#22C55E" : verdict === "partial" ? "#F59E0B" : "#E94560" }]}>
                  <T size={22} color="#FFFFFF">
                    {t(verdict === "correct" ? "buzzin.verdictCorrect" : verdict === "partial" ? "buzzin.verdictPartial" : "buzzin.verdictIncorrect")}
                  </T>
                </Enter>
              )}
            </View>
            {!!latest.text && (
              <T w={700} size={30} color="#FFFFFF" style={s.center}>
                “{latest.text}”
              </T>
            )}
            {!!latest.spokenFeedback && (
              <T w={700} size={22} color="rgba(255,255,255,0.85)" style={s.center}>
                {latest.spokenFeedback}
              </T>
            )}
            {(latest.responseAudio || latest.analysisAudio) && latest.analysisStatus !== "pending" && <LightButton label={`▶ ${t("buzzin.playFeedback")}`} onPress={buzz.replay} testID="replay" />}
          </Enter>
        )}
        {ended && !!p?.correctAnswer && <AnswerKey shown={buzz.answerShown} answer={p.correctAnswer} onShow={buzz.showAnswer} />}
      </GlassCard>
      {showPrompt && (
        <View style={s.prompt}>
          <PromptButton
            label={stage.kind === "join" ? t("buzzin.promptNow") : t("buzzin.promptReady")}
            onPress={stage.kind === "ready" ? buzz.openJoin : undefined}
            disabled={buzz.busy}
            idle={stage.kind === "reading"}
            width={720}
            height={201}
            size={90}
            testID="get-ready"
          />
        </View>
      )}
      <Status text={buzz.error || status} />
      <StartFlash play={flash} />
    </ExerciseStageFrame>
  );
}

function AnswerKey({ shown, answer, onShow, align }: { shown: boolean; answer: string; onShow: () => void; align?: "center" | "flex-start" }) {
  const { t } = useI18n();
  if (!shown) return <LightButton label={t("buzzin.showAnswer")} onPress={onShow} align={align} testID="show-answer" />;
  return (
    <T size={30} color="#FECA57" style={s.center} testID="answer-key">
      {t("openAnswer.answerKey", { answer })}
    </T>
  );
}

function Status({ text }: { text: string }) {
  if (!text) return null;
  return (
    <View style={s.statusRow} pointerEvents="none">
      <T w={800} size={33} color="rgba(255,255,255,0.92)" style={s.status} accessibilityLiveRegion="polite" testID="buzz-status">
        {text}
      </T>
    </View>
  );
}

const s = StyleSheet.create({
  card: { position: "absolute", left: 360, top: 136, width: 1200, height: 566, padding: 54, alignItems: "center", justifyContent: "center", gap: 18 },
  points: { lineHeight: 68, textAlign: "center" },
  image: { width: "100%", height: 220, borderRadius: 20 },
  topic: { textAlign: "center", lineHeight: 52 },
  center: { textAlign: "center" },
  answer: { alignSelf: "stretch", alignItems: "center", gap: 10, padding: 20, borderRadius: 28, backgroundColor: "rgba(255,255,255,0.14)", borderWidth: 2, borderColor: "rgba(255,255,255,0.35)" },
  answerHead: { flexDirection: "row", alignItems: "center", gap: 14 },
  verdict: { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 4 },
  prompt: { position: "absolute", left: 600, top: 731 },
  statusRow: { position: "absolute", left: 0, right: 0, top: 962, alignItems: "center" },
  status: { textAlign: "center", lineHeight: 46, textShadowColor: "rgba(116,60,155,0.6)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 0 },
  emptyCard: { position: "absolute", left: 30, top: 136, width: 1860, height: 818 },
  emptyTommy: { position: "absolute", left: 70, top: 88 },
  emptyText: { position: "absolute", left: 0, right: 0, top: 321, alignItems: "center", gap: 24 },
});
