// Everyone Answers on the big screen: the question with the clock on the board; under it, once answers
// are open, how much of the class has answered and how the answers were marked on the left, and each
// student's answer on the right as it comes in.
import { useRef, useState } from "react";
import { Animated, Platform, ScrollView, StyleSheet, View } from "react-native";
import { FocusPressable } from "../FocusPressable.tsx";
import { openRows, openStatusKey, openVerdictKey, type HostOpenResponse } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../HostSession.tsx";
import { mediaUrl } from "../mediaUrl.ts";
import { ExerciseStageFrame, PlayMark, PromptButton } from "./ExerciseStage.tsx";
import { C, PillButton, T } from "./kit.tsx";
import { Enter, prefersReducedMotion } from "./Impact.tsx";

import { Board, Clock, CountUp, CREAM, Face, QuestionBoard, RightAnswer, SHOW, StatusLine, TommySays, VERDICTS, VerdictMark, useGlide, type Verdict } from "./show.tsx";
import { useSoundHold } from "../sound.ts";
import type { HostOpen } from "../useHostOpen.ts";

const BOARD_H = 252;
const UNDER = SHOW.top + BOARD_H + 28;
const SIDE_W = 456;

export function OpenStage({ open, onStop, onFinish, left }: { open: HostOpen; onStop: () => void; onFinish: () => void; left: number | null }) {
  const { t } = useI18n();
  const { origin } = useHostSession();
  useSoundHold("duck", !!open.speaking);
  const p = open.payload;
  const answering = p?.phase === "answering";
  const done = p?.phase === "done";
  const rows = openRows(p);

  let actions = null;
  if (answering) actions = <PillButton label={t("openAnswer.closeAnswers")} onPress={open.closeWindow} disabled={open.busy} tone="ghost" height={76} size={30} testID="close-answers" />;
  else if (done)
    actions = (
      <>
        {!!p?.correctAnswer && !open.answerShown && <PillButton label={t("buzzin.showAnswer")} onPress={open.showAnswer} tone="ghost" height={76} size={30} testID="show-answer" />}
        {p?.hasNextQuestion ? (
          <PillButton label={t("openAnswer.nextQuestion")} onPress={open.nextQuestion} disabled={open.busy} tone="gold" height={76} size={30} next preferred testID="next" />
        ) : (
          <PillButton label={t("openAnswer.finish")} onPress={onFinish} disabled={open.busy} tone="gold" height={76} size={30} next preferred testID="finish" />
        )}
      </>
    );
  // The newest answer is always in view while they come in.
  const list = useRef<ScrollView>(null);
  const [scrolled, setScrolled] = useState(false);
  const follow = () => answering && list.current?.scrollToEnd({ animated: !prefersReducedMotion() });
  const reading = !p || open.speaking;
  const status = open.error || t(openStatusKey(p, open.speaking));

  return (
    <ExerciseStageFrame
      title={t("openAnswer.title")}
      points={t("openAnswer.upTo", { n: 300 })}
      step={p?.questionIndex || 0}
      steps={p?.totalQuestions || 1}
      onStop={onStop}
      actions={actions}
      status={done && open.answerShown && p?.correctAnswer && !open.error ? <RightAnswer text={t("openAnswer.answerKey", { answer: p.correctAnswer })} testID="answer-key" /> : reading && !open.error ? null : <StatusLine testID="open-status">{status}</StatusLine>}
    >
      <QuestionBoard key={p?.questionIndex || 0} text={p?.topic || ""} image={mediaUrl(origin, p?.image)} height={BOARD_H} max={80} side={answering && left != null ? <Clock seconds={left} size={188} urgent={5} /> : done ? undefined : null} testID="open-topic" />
      {reading && <TommySays text={t("buzzin.uncleReading")} talking width={250} top={UNDER + 20} live testID="open-status" />}
      {p?.phase === "ready" && !open.speaking && (
        <View style={s.centre} pointerEvents="box-none">
          <PromptButton label={t("openAnswer.openAnswers")} onPress={open.openWindow} disabled={open.busy} width={720} height={201} size={84} testID="open-answers" />
        </View>
      )}
      {(answering || done) && (
        <>
          <Meter n={p?.submittedCount || 0} total={p?.totalStudents || 0} rows={rows} />
          <ScrollView ref={list} onContentSizeChange={follow} scrollEventThrottle={50} onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 4)} style={[s.answers, scrolled && FADE]} contentContainerStyle={s.answersInner} showsVerticalScrollIndicator={false}>
            {rows.map((entry) => (
              <AnswerCard key={`${entry.playerId}:${entry.at}`} entry={entry} onPlay={() => open.play(entry)} />
            ))}
            {!rows.length && (
              <View style={s.waiting}>
                <T size={40} color="#FFFFFF">
                  {t("buzzin.waitingAnswer")}
                </T>
              </View>
            )}
          </ScrollView>
        </>
      )}
    </ExerciseStageFrame>
  );
}

// Once the list has scrolled, answers fade out at the top edge instead of leaving a cut-off card
// (web only). At rest nothing fades, so the first cards stay whole.
const EDGE = "linear-gradient(to bottom, transparent 0, #000 36px)";
const FADE = (Platform.OS === "web" ? { WebkitMaskImage: EDGE, maskImage: EDGE } : null) as object | null;

const KINDS: { verdict: Verdict; label: string }[] = [
  { verdict: "correct", label: "openAnswer.verdictCorrect" },
  { verdict: "partial", label: "openAnswer.verdictPartial" },
  { verdict: "incorrect", label: "openAnswer.verdictIncorrect" },
];
const verdictOf = (entry: HostOpenResponse) => (entry.analysisStatus === "done" ? (entry.answerVerdict as Verdict | null) : null);

// The class so far: how many have answered, and how many answers got each mark.
function Meter({ n, total, rows }: { n: number; total: number; rows: HostOpenResponse[] }) {
  const { t } = useI18n();
  return (
    <Board top={UNDER} height={SHOW.bottom - UNDER} style={s.meter}>
      <View style={{ gap: 10 }} accessible accessibilityLabel={t("openAnswer.answeredCount", { n, total })}>
        <View style={{ flexDirection: "row", alignItems: "baseline" }}>
          <CountUp value={n} size={96} color={C.title} />
          <T size={48} color={C.ink}>
            {" "}
            / {total}
          </T>
        </View>
        <ShareBar share={total ? n / total : 0} color="#F9A826" track="#F3E6CF" height={24} />
        <T w={800} size={26} color={C.inkStrong} lines={1}>
          {t("openAnswer.answeredCount", { n, total })}
        </T>
      </View>
      <View style={{ gap: 14 }}>
        {KINDS.map(({ verdict, label }) => {
          const count = rows.filter((entry) => verdictOf(entry) === verdict).length;
          return (
            <View key={verdict} style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <VerdictMark verdict={verdict} size={40} />
              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <T w={800} size={24} color={C.title} lines={1}>
                    {t(label)}
                  </T>
                  <T size={26} color={C.title}>
                    {count}
                  </T>
                </View>
                <ShareBar share={rows.length ? count / rows.length : 0} color={VERDICTS[verdict].ink} track={VERDICTS[verdict].soft} height={12} />
              </View>
            </View>
          );
        })}
      </View>
    </Board>
  );
}

function ShareBar({ share, color, track, height }: { share: number; color: string; track: string; height: number }) {
  const v = useGlide(share, 700);
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: "hidden" }}>
      <Animated.View style={{ height, borderRadius: height / 2, backgroundColor: color, width: v.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }} />
    </View>
  );
}

function AnswerCard({ entry, onPlay }: { entry: HostOpenResponse; onPlay: () => void }) {
  const { t } = useI18n();
  const verdict = verdictOf(entry);
  const look = verdict ? VERDICTS[verdict] : null;
  return (
    <Enter style={s.card} from={{ y: 60, scale: 0.9 }} duration={520} ease="back" testID="open-row">
      <View style={s.cardHead}>
        <Face name={entry.displayName || ""} size={56} />
        <T size={30} color={C.title} lines={1} style={{ flex: 1 }}>
          {entry.displayName || ""}
        </T>
        <View style={[s.verdict, { backgroundColor: look ? look.soft : "#EFE1F5" }]}>
          {verdict && <VerdictMark verdict={verdict} size={34} />}
          <T size={26} color={look ? look.ink : C.title} lines={1}>
            {(entry.points || 0) > 0 ? t("openAnswer.points", { n: entry.points || 0 }) : t(entry.analysisStatus === "pending" ? "buzzin.analyzing" : openVerdictKey(entry))}
          </T>
        </View>
        {!!entry.responseAudio && (
          <FocusPressable onPress={onPlay} accessibilityRole="button" accessibilityLabel={t("openAnswer.playRecording")} style={s.play}>
            <PlayMark size={26} color="#FFFFFF" />
          </FocusPressable>
        )}
      </View>
      {!!entry.text && (
        <T w={800} size={32} color={C.title} style={{ lineHeight: 42 }}>
          {entry.text}
        </T>
      )}
      {!!entry.spokenFeedback && (
        <T w={700} size={24} color={C.ink} style={{ lineHeight: 34 }}>
          {entry.spokenFeedback}
        </T>
      )}
    </Enter>
  );
}

const s = StyleSheet.create({
  centre: { position: "absolute", left: SHOW.left, width: SHOW.width, top: UNDER, height: SHOW.bottom - UNDER, alignItems: "center", justifyContent: "center" },
  meter: { width: SIDE_W, paddingVertical: 28, paddingHorizontal: 40, justifyContent: "space-between" },
  answers: { position: "absolute", left: SHOW.left + SIDE_W + 24, width: SHOW.width - SIDE_W - 24, top: UNDER, height: SHOW.bottom - UNDER, borderRadius: 32 },
  answersInner: { flexDirection: "row", flexWrap: "wrap", gap: 20, alignItems: "flex-start" },
  waiting: { width: "100%", height: SHOW.bottom - UNDER, alignItems: "center", justifyContent: "center" },
  card: { width: (SHOW.width - SIDE_W - 24 - 20) / 2, borderRadius: 32, backgroundColor: CREAM, padding: 22, gap: 8 },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 16 },
  verdict: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, maxWidth: 300 },
  play: { width: 64, height: 64, borderRadius: 32, backgroundColor: C.primary, alignItems: "center", justifyContent: "center" },
});
