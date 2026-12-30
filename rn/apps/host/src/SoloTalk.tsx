// A spoken answer on this screen, for one player (the phones have their own: packages/join OpenAnswerScreen.tsx):
// one big button under the question starts the recording and ends it, then a short word on how it went. An answer
// that was marked gets a page of its own, which stays until the player goes on. Before the first of these lessons a
// card asks for the microphone, so the browser's own box never comes up with a question open.
import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, ScrollView, Text, View } from "react-native";
import { openAnswerResult } from "@lango/core";
import { openAnswerCanRecord, type OpenAnswerRoom } from "@lango/join";
import { useI18n } from "@lango/ui";
import { SERIF, useAdultLook } from "./AdultLesson.tsx";
import { LessonButton, LessonIcon, usePhoneRoom, useStageTokens } from "./LessonShell.tsx";
import { Pop } from "./motion.tsx";
import type { SoloSeat } from "./useSoloSeat.ts";

// What went wrong with a recording, in the words of a player with one button.
const TROUBLE: Record<string, string> = {
  "buzzin.holdLonger": "play.recTooShort",
  "buzzin.noAudio": "play.recNothing",
  "buzzin.submitError": "play.recFailed",
};

// The line in the bottom bar while a spoken answer is asked for.
export function talkText(talk: OpenAnswerRoom, t: (key: string) => string): string {
  const { record, mine, messageKey, round } = talk;
  if (record.phase === "recording") return t(record.quiet ? "play.noSound" : "play.recording");
  if (record.phase === "sending") return t("openAnswer.procListen");
  if (mine) return mine.analysisStatus === "pending" ? t("openAnswer.checking") : t("play.heard");
  if (TROUBLE[messageKey]) return t(TROUBLE[messageKey]!);
  return t(round?.phase === "done" ? "openAnswer.noAnswer" : "play.tapRecord");
}

// Under the question: the button, and in its place the wait and the kind word.
export function SoloTalk({ talk }: { talk: OpenAnswerRoom }) {
  const { t } = useI18n();
  const { tokens, u } = useStageTokens();
  const { record, mine } = talk;
  const recording = record.phase === "recording";
  const height = Math.max(tokens.minTouch, 7.4 * u);
  const text = { fontSize: Math.max(tokens.font.body, 3 * u), lineHeight: Math.max(tokens.font.body, 3 * u) * 1.3, fontWeight: "900" as const };
  const pill = { height, minWidth: 25 * u, paddingHorizontal: 3 * u, borderRadius: height / 2, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 1.2 * u };
  let body = null;
  if (record.phase === "sending" || mine?.analysisStatus === "pending")
    body = (
      <View style={[pill, { backgroundColor: tokens.color.surface }]} testID="solo-talk-wait">
        <Dots color={tokens.color.primary} size={1.4 * u} />
        <Text style={[text, { color: tokens.color.ink }]}>{t(mine ? "openAnswer.checking" : "openAnswer.procListen")}</Text>
      </View>
    );
  else if (mine)
    body = (
      <Pop>
        <View style={[pill, { backgroundColor: tokens.color.surface }]} testID="solo-talk-heard" accessibilityLiveRegion="polite">
          <Text style={[text, { color: tokens.color.correct }]}>{mine.practiceVerdict ? t(openAnswerResult(mine).verdictKey) : `👂 ${t("play.heard")}`}</Text>
        </View>
      </Pop>
    );
  else if (openAnswerCanRecord(talk))
    body = (
      <Pressable
        onPress={() => void talk.toggleRecord()}
        disabled={record.phase === "starting"}
        accessibilityRole="button"
        aria-pressed={recording}
        testID="solo-record"
        style={({ pressed, focused }: any) => [
          pill,
          { backgroundColor: recording ? tokens.color.wrong : tokens.color.primary, borderWidth: 4, borderColor: focused ? tokens.color.ink : "#FFFFFF" },
          record.phase === "starting" && { opacity: 0.6 },
          pressed && { transform: [{ scale: 0.96 }] },
        ]}
      >
        {recording ? <Meter level={record.level} u={u} /> : <LessonIcon name="mic" size={3.8 * u} color={tokens.color.onPrimary} />}
        <Text style={[text, { color: recording ? "#FFFFFF" : tokens.color.onPrimary }]}>{t(recording ? "play.recordDone" : "play.record")}</Text>
      </Pressable>
    );
  if (!body) return null;
  // Under the question, which leaves room for Tommy on its right.
  return <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: 2.6 * u, paddingRight: 13 * u, alignItems: "center", zIndex: 6 }}>{body}</View>;
}

// Five bars that follow the voice, so the player sees that they are heard.
const BARS = [0.5, 0.8, 1, 0.8, 0.5];
export function Meter({ level, u }: { level: number; u: number }) {
  const loud = Math.min(1, level * 9);
  return (
    <View style={{ height: 3.8 * u, flexDirection: "row", alignItems: "center", gap: 0.5 * u }}>
      {BARS.map((share, i) => (
        <View key={i} style={{ width: 0.7 * u, height: (0.9 + 2.9 * loud * share) * u, borderRadius: u, backgroundColor: "#FFFFFF" }} />
      ))}
    </View>
  );
}

export function Dots({ color, size }: { color: string; size: number }) {
  const at = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(at, { toValue: 3, duration: 1200, useNativeDriver: false }));
    loop.start();
    return () => loop.stop();
  }, [at]);
  return (
    <View style={{ flexDirection: "row", gap: size * 0.5 }}>
      {[0, 1, 2].map((i) => (
        <Animated.View key={i} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity: at.interpolate({ inputRange: [i, i + 0.5, i + 1], outputRange: [0.3, 1, 0.3], extrapolate: "clamp" }) }} />
      ))}
    </View>
  );
}

// A marked answer: what the room heard, how it went and what to do next time. Read at one's own pace.
export function SoloHeard({ talk }: { talk: OpenAnswerRoom }) {
  const { t } = useI18n();
  const { tokens, u } = useStageTokens();
  const phone = usePhoneRoom();
  const adult = useAdultLook();
  if (!talk.mine) return null;
  const result = openAnswerResult(talk.mine);
  const tone = result.tone === "correct" ? tokens.color.correct : tokens.color.ink;
  const card = { flex: 1, minWidth: 0, gap: 1 * u, padding: 2 * u, borderRadius: 1.6 * u, backgroundColor: tokens.color.page };
  const label = { fontSize: Math.max(phone ? 15 : tokens.font.body, 1.9 * u), fontWeight: "800" as const, color: tokens.color.primary };
  const note = { fontSize: Math.max(tokens.font.body, 2.3 * u), lineHeight: Math.max(tokens.font.body, 2.3 * u) * 1.4, fontWeight: "700" as const, color: tokens.color.ink };
  return (
    <ScrollView style={{ position: "absolute", inset: 0, backgroundColor: tokens.color.surface, zIndex: 7 } as any} contentContainerStyle={{ flexGrow: 1, justifyContent: "center", gap: 2 * u, padding: (phone ? 2 : 4) * u }} testID="solo-heard">
      <Text style={[{ fontSize: 4.2 * u, lineHeight: 5.4 * u, fontWeight: "900", color: tone }, adult && SERIF]} accessibilityRole="header">
        {t(result.verdictKey)}
      </Text>
      <View style={{ flexDirection: "row", gap: 2 * u }}>
        {!!result.said && (
          <View style={card}>
            <Text style={label}>{t("openAnswer.youSaid")}</Text>
            <Text style={note}>“{result.said}”</Text>
          </View>
        )}
        {!!result.feedback && (
          <View style={card}>
            <Text style={label}>{t("buzzin.uncleSays")}</Text>
            <Text style={note}>{result.feedback}</Text>
          </View>
        )}
      </View>
      {!!result.scores.length && (
        <View style={{ flexDirection: "row", gap: 2 * u }}>
          {result.scores.map((row) => (
            <View key={row.metric} style={card}>
              <Text style={label}>
                {t(row.key)}
                {row.score !== null ? `  ${row.score}` : ""}
              </Text>
              {!!row.note && <Text style={note}>{row.note}</Text>}
            </View>
          ))}
        </View>
      )}
      {!!result.analysis && <Text style={note}>{result.analysis}</Text>}
    </ScrollView>
  );
}

// Before the lesson, once: may this screen listen? Playing without is just as fine.
export function SoloMicCard({ solo }: { solo: SoloSeat }) {
  const { t } = useI18n();
  const { tokens, u } = useStageTokens();
  const phone = usePhoneRoom();
  const [busy, setBusy] = useState(false);
  const refused = solo.mic === "refused";
  return (
    <View style={{ position: "absolute", inset: 0, zIndex: 8, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(31,26,36,0.45)" }} testID="solo-mic">
      <View style={{ width: phone ? 560 : 62 * u, maxWidth: "94%", alignItems: "center", gap: phone ? 10 : 2 * u, padding: phone ? 14 : 3.4 * u, borderRadius: 2.4 * u, backgroundColor: tokens.color.surface }} accessibilityLiveRegion="polite">
        {!phone && <View style={{ width: 9 * u, height: 9 * u, borderRadius: 5 * u, alignItems: "center", justifyContent: "center", backgroundColor: tokens.color.primary }}>
          <LessonIcon name={refused ? "talk" : "mic"} size={5 * u} color={tokens.color.onPrimary} />
        </View>}
        <Text style={{ fontSize: Math.max(tokens.font.title, 3.4 * u), lineHeight: Math.max(tokens.font.title, 3.4 * u) * 1.3, fontWeight: "900", textAlign: "center", color: tokens.color.ink }} accessibilityRole="header">
          {t(refused ? "play.micOffTitle" : "play.micTitle")}
        </Text>
        <Text style={{ fontSize: Math.max(tokens.font.body, 2.2 * u), lineHeight: Math.max(tokens.font.body, 2.2 * u) * 1.45, fontWeight: "700", textAlign: "center", color: tokens.color.ink }}>{t(refused ? "play.micOffBody" : "play.micBody")}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 1.6 * u }}>
          {refused ? (
            <LessonButton label={t("host.autoclassGoOn")} onPress={solo.noMic} main wide={!phone} preferred testID="solo-mic-go-on" />
          ) : (
            <>
              <LessonButton label={t("play.micLater")} onPress={solo.noMic} disabled={busy} testID="solo-mic-later" />
              <LessonButton
                icon="mic"
                label={t("play.micOn")}
                onPress={() => {
                  setBusy(true);
                  void solo.allowMic().finally(() => setBusy(false));
                }}
                disabled={busy}
                main
                wide={!phone}
                preferred
                testID="solo-mic-on"
              />
            </>
          )}
        </View>
      </View>
    </View>
  );
}
