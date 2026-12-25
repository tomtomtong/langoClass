// Everyone Answers in the old host's look (public/host.html #screen-host-openanswer,
// open-answer.css): "Everyone answers" over the purple glass card with the question, how many have
// answered and the countdown; the orange "Open answers" button; then each student's answer as it is
// marked.
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { FocusPressable } from "../FocusPressable.tsx";
import { openRows, openStatusKey, openVerdictKey } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../HostSession.tsx";
import { mediaUrl } from "../mediaUrl.ts";
import { ExerciseStageFrame, GlassCard, LightButton, PromptButton, RingCountdown } from "./ExerciseStage.tsx";
import { C, PillButton, RoomBar, T } from "./kit.tsx";
import { Enter } from "./Impact.tsx";
import { useSoundHold } from "../sound.ts";
import type { HostOpen } from "../useHostOpen.ts";

export function OpenStage({ open, onStop, onFinish, left }: { open: HostOpen; onStop: () => void; onFinish: () => void; left: number | null }) {
  const { t } = useI18n();
  const { origin } = useHostSession();
  useSoundHold("duck", !!open.speaking);
  const p = open.payload;
  const answering = p?.phase === "answering";
  const done = p?.phase === "done";
  const total = p?.totalQuestions || 1;
  const rows = openRows(p);
  const image = mediaUrl(origin, p?.image);

  const footer = done ? (
    p?.hasNextQuestion ? (
      <PillButton label={t("openAnswer.nextQuestion")} onPress={open.nextQuestion} disabled={open.busy} tone="ghost" next preferred balanced testID="next" />
    ) : (
      <PillButton label={t("openAnswer.finish")} onPress={onFinish} disabled={open.busy} tone="ghost" next preferred balanced testID="finish" />
    )
  ) : null;

  return (
    <ExerciseStageFrame title={t("openAnswer.title")} titleSize={50} titleTop={76} onStop={onStop} footer={footer}>
      <ScrollView style={s.column} contentContainerStyle={s.columnInner}>
        <GlassCard key={`card${p?.questionIndex || 0}`} style={s.card}>
          <View style={s.topRow}>
            <T size={22} color="#FFFFFF">
              {total > 1 ? t("openAnswer.questionOf", { n: (p?.questionIndex || 0) + 1, total }) : t("openAnswer.title")}
            </T>
            <T size={22} color="#FECA57">
              {t("openAnswer.upTo", { n: 300 })}
            </T>
          </View>
          {!!image && <Image source={{ uri: image }} style={s.image} resizeMode="contain" accessibilityIgnoresInvertColors />}
          <T w={700} size={33} color="#FFFFFF" style={[s.center, { lineHeight: 42 }]} accessibilityRole="header" testID="open-topic">
            {p?.topic || ""}
          </T>
          {/* host.html: the ring sits under the question, in the middle. */}
          {answering && left != null && (
            <View style={{ alignItems: "center" }}>
              <RingCountdown seconds={left} size={120} border={12} font={64} />
            </View>
          )}
          {!!p && (
            <T size={24} color="#FFFFFF" style={s.center}>
              {t("openAnswer.answeredCount", { n: p.submittedCount || 0, total: p.totalStudents || 0 })}
            </T>
          )}
          {done && !!p?.correctAnswer && open.answerShown && (
            <T size={28} color="#FECA57" style={s.center} testID="answer-key">
              {t("openAnswer.answerKey", { answer: p.correctAnswer })}
            </T>
          )}
        </GlassCard>
        {/* .host-openanswer-actions: the buttons sit under the card. */}
        {answering && <LightButton label={t("openAnswer.closeAnswers")} onPress={open.closeWindow} disabled={open.busy} testID="close-answers" />}
        {done && !!p?.correctAnswer && !open.answerShown && <LightButton label={t("buzzin.showAnswer")} onPress={open.showAnswer} testID="show-answer" />}
        {p?.phase === "ready" && (
          <View style={{ alignItems: "center" }}>
            <PromptButton label={t("openAnswer.openAnswers")} onPress={open.openWindow} disabled={open.speaking || open.busy} idle={open.speaking} width={365} height={108} size={40} testID="open-answers" />
          </View>
        )}
        <T w={800} size={20} color="#FFFFFF" style={[s.center, s.status]} accessibilityLiveRegion="polite" testID="open-status">
          {open.error || t(openStatusKey(p, open.speaking))}
        </T>
        {rows.map((entry) => {
          const verdict = entry.analysisStatus === "done" ? entry.answerVerdict : null;
          const color = verdict === "correct" ? "#22C55E" : verdict === "partial" ? "#F59E0B" : verdict === "incorrect" ? "#E94560" : "#C8D5E6";
          return (
            <Enter key={`${entry.playerId}:${entry.at}`} style={[s.row, { borderColor: color }]} from={{ x: -32, scale: 0.96 }} duration={520} ease="back" testID="open-row">
              <View style={{ flex: 1, gap: 4 }}>
                <View style={s.rowHead}>
                  <T size={26} color={C.inkStrong}>
                    {entry.displayName || ""}
                  </T>
                  <View style={[s.badge, { backgroundColor: color }]}>
                    <T size={18} color={verdict ? "#FFFFFF" : C.ink}>
                      {t(openVerdictKey(entry))}
                    </T>
                  </View>
                  {(entry.points || 0) > 0 && (
                    <T size={22} color="#EA580C">
                      {t("openAnswer.points", { n: entry.points || 0 })}
                    </T>
                  )}
                </View>
                {!!entry.text && (
                  <T w={700} size={24} color={C.ink}>
                    {entry.text}
                  </T>
                )}
                {!!entry.spokenFeedback && (
                  <T w={700} size={18} color="#64748B">
                    {entry.spokenFeedback}
                  </T>
                )}
              </View>
              {!!entry.responseAudio && (
                <FocusPressable onPress={() => open.play(entry)} accessibilityRole="button" accessibilityLabel={t("openAnswer.playRecording")} style={s.play}>
                  <T size={22} color="#FFFFFF">
                    ▶
                  </T>
                </FocusPressable>
              )}
            </Enter>
          );
        })}
      </ScrollView>
      <RoomBar />
    </ExerciseStageFrame>
  );
}

const s = StyleSheet.create({
  column: { position: "absolute", left: 480, width: 960, top: 140, bottom: 130 },
  columnInner: { paddingHorizontal: 50, paddingTop: 18, paddingBottom: 30, gap: 18 },
  // Not in the old page's 1.5x box (.host-openanswer-card): its own edge.
  card: { paddingVertical: 28, paddingHorizontal: 36, gap: 12, borderRadius: 40, borderWidth: 4 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  image: { width: "100%", height: 200, borderRadius: 20 },
  center: { textAlign: "center" },
  status: { textShadowColor: "rgba(116,60,155,0.6)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 0 },
  row: { flexDirection: "row", alignItems: "center", gap: 16, padding: 18, borderRadius: 28, borderWidth: 3, backgroundColor: "rgba(255,253,248,0.95)" },
  rowHead: { flexDirection: "row", alignItems: "center", gap: 12, flexWrap: "wrap" },
  badge: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 3 },
  play: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.primary, alignItems: "center", justifyContent: "center" },
});
