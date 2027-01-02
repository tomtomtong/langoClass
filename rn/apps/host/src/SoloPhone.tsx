// A solo lesson on a phone on its side (src/phone.ts). The buttons stand left and right of the stage, under the
// thumbs, so the stage has the phone's height; one line under it is for the words. A question takes the whole room
// between the buttons, with options big enough to press.
import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { fitWords, openAnswerResult, phoneColumns, type Autoclass } from "@lango/core";
import { openAnswerCanRecord, type OpenAnswerRoom } from "@lango/join";
import { useI18n, type Tokens } from "@lango/ui";
import { SERIF, useAdultLook } from "./AdultLesson.tsx";
import { LessonIcon, usePhoneRoom, type LessonIconName } from "./LessonShell.tsx";
import { Dots, Meter } from "./SoloTalk.tsx";
import { Enter } from "./motion.tsx";
import { useStyles } from "./kit.tsx";
import { phoneSizes } from "./phone.ts";
import { web } from "./stage/css.ts";
import { nunito } from "./stage/kit.tsx";
import { CHOICES } from "./stage/LessonPages.tsx";

const isBig = (t: Tokens) => t.minTouch >= 64;
export const useLessonSizes = () => phoneSizes(isBig(useStyles().tokens));

// One button of a rail: its icon over its name.
export function RailButton({ icon, label, onPress, main, disabled, testID }: { icon: LessonIconName; label: string; onPress(): void; main?: boolean; disabled?: boolean; testID?: string }) {
  const { tokens } = useStyles();
  const z = useLessonSizes();
  const color = main ? tokens.color.onPrimary : tokens.color.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-disabled={!!disabled}
      testID={testID}
      style={({ pressed, focused }: any) => [s.rail, { minHeight: z.touch + (main ? 20 : 4), backgroundColor: main ? tokens.color.primary : tokens.color.surface, borderColor: focused ? tokens.color.selection : main ? tokens.color.primary : tokens.color.line }, disabled && { opacity: 0.55 }, pressed && { transform: [{ scale: 0.96 }] }]}
    >
      <LessonIcon name={icon} size={main ? 26 : 22} color={color} />
      <Text style={{ fontSize: z.note, lineHeight: Math.round(z.note * 1.2), fontWeight: "800", color, textAlign: "center" }} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

// The recording button, beside the question it is for; in its place the wait.
export function RailRecord({ talk }: { talk: OpenAnswerRoom }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const z = useLessonSizes();
  const { record, mine } = talk;
  const recording = record.phase === "recording";
  if (record.phase === "sending" || mine?.analysisStatus === "pending")
    return (
      <View style={[s.rail, s.record, { backgroundColor: tokens.color.surface, borderColor: tokens.color.line }]} testID="solo-talk-wait">
        <Dots color={tokens.color.primary} size={10} />
      </View>
    );
  if (mine || !openAnswerCanRecord(talk)) return null;
  return (
    <Pressable
      onPress={() => void talk.toggleRecord()}
      disabled={record.phase === "starting"}
      accessibilityRole="button"
      aria-pressed={recording}
      testID="solo-record"
      style={({ pressed, focused }: any) => [s.rail, s.record, { backgroundColor: recording ? tokens.color.wrong : tokens.color.primary, borderColor: focused ? tokens.color.ink : "#FFFFFF" }, record.phase === "starting" && { opacity: 0.6 }, pressed && { transform: [{ scale: 0.96 }] }]}
    >
      {recording ? <Meter level={record.level} u={7} /> : <LessonIcon name="mic" size={34} color="#FFFFFF" />}
      <Text style={{ fontSize: z.note + 1, lineHeight: Math.round((z.note + 1) * 1.2), fontWeight: "900", color: "#FFFFFF", textAlign: "center" }} numberOfLines={2}>
        {t(recording ? "play.recordDone" : "play.record")}
      </Text>
    </Pressable>
  );
}

export function RailClock({ left }: { left: number }) {
  const { tokens } = useStyles();
  return (
    <View style={[s.clock, { backgroundColor: left <= 5 ? tokens.color.wrong : tokens.color.primary }]} testID="lesson-clock">
      <Text style={{ fontSize: 24, fontWeight: "900", color: tokens.color.onPrimary, fontVariant: ["tabular-nums"] }}>{left}</Text>
    </View>
  );
}

// The line under the stage: what Tommy says, or (with an icon) what to do now.
export function PhoneLine({ text, icon, testID }: { text: string; icon?: LessonIconName; testID?: string }) {
  const { tokens } = useStyles();
  const z = useLessonSizes();
  const room = useWindowDimensions().width - 2 * (z.rail + 16) - 28 - (icon ? 32 : 0);
  if (!text) return null;
  const size = fitWords(text, room, { lines: 2, most: z.text + 4, least: z.note });
  return (
    <View style={[s.line, { backgroundColor: tokens.color.surface, borderColor: tokens.color.line }]} pointerEvents="none" testID={testID}>
      {icon && <LessonIcon name={icon} size={24} color={tokens.color.primary} />}
      <Text style={{ flexShrink: 1, fontSize: size, lineHeight: Math.round(size * 1.2), fontWeight: "800", color: tokens.color.ink, textAlign: "center" }} numberOfLines={3} accessibilityLiveRegion={icon ? "polite" : "none"}>
        {text}
      </Text>
    </View>
  );
}

// How a marked answer went, once it is known.
export function talkVerdict(talk: OpenAnswerRoom, t: (key: string) => string): string {
  return talk.mine && talk.mine.analysisStatus !== "pending" && talk.mine.practiceVerdict ? t(openAnswerResult(talk.mine).verdictKey) : "";
}

export type PhoneChoice = { text: string; mark: string; look: "idle" | "picked" | "right" | "dim"; note?: string; testID: string };

// The options as buttons, one or two in a row.
export function usePhoneColumns(options: number): 1 | 2 {
  return phoneColumns(options, usePhoneRoom()?.height || 0, useLessonSizes().touch);
}
// `night`: on the waiting room's night sky, each letter in the colour it has on the big screen.
export function PhoneChoices({ choices, open, onPick, night = false }: { choices: PhoneChoice[]; open: boolean; onPick(index: number): void; night?: boolean }) {
  const { tokens } = useStyles();
  const z = useLessonSizes();
  const columns = usePhoneColumns(choices.length);
  const longest = Math.max(0, ...choices.map((choice) => choice.text.length));
  const size = z.text + (longest > 44 ? 0 : 2);
  return (
    <View style={s.choices}>
      {choices.map((choice, i) => {
        const { look } = choice;
        const filled = look === "picked";
        const tone = look === "right" ? tokens.color.correct : tokens.color.primary;
        const letter = night && look !== "right" && !filled ? CHOICES[i % CHOICES.length] : null;
        return (
          <Enter key={i} delay={120 + i * 70} rise={8} style={{ flexGrow: 1, flexBasis: columns > 1 ? "45%" : "100%" }}>
            <Pressable
              onPress={() => onPick(i)}
              disabled={!open}
              accessibilityRole="button"
              aria-pressed={look === "picked" || !!choice.note}
              accessibilityLabel={`${choice.mark} ${choice.text}`}
              testID={choice.testID}
              style={({ pressed, focused }: any) => [s.choice, { minHeight: z.touch, flexGrow: 1, borderColor: look === "dim" ? tokens.color.line : tone, backgroundColor: filled ? tokens.color.primary : tokens.color.surface, opacity: look === "dim" && !night ? 0.55 : 1 }, night && [{ borderColor: look === "right" ? "#5FE0BD" : filled ? "#FFFFFF" : "transparent", backgroundColor: filled ? tokens.color.primary : look === "dim" ? "#CFC2E2" : "#FFFDF8" }, web({ boxShadow: "0 3px 0 #B9A4E4, 0 8px 18px rgba(11,14,44,0.35)" })], open && focused && { outlineWidth: 3, outlineStyle: "solid", outlineColor: tokens.color.selection }, pressed && { transform: [{ scale: 0.985 }] }]}
            >
              <View style={[s.mark, { backgroundColor: letter ? letter.bg : filled ? "#FFFFFF" : tone }, letter && look === "dim" && { opacity: 0.6 }]}>
                <Text style={{ fontSize: 16, fontWeight: "900", color: letter ? letter.fg : filled ? tokens.color.primary : "#FFFFFF" }}>{look === "right" || filled ? "✓" : choice.mark}</Text>
              </View>
              <Text style={{ flex: 1, fontSize: size, lineHeight: Math.round(size * 1.2), fontWeight: "800", color: filled ? tokens.color.onPrimary : tokens.color.ink }}>{choice.text}</Text>
              {!!choice.note && <Text style={{ fontSize: z.note, fontWeight: "900", color: look === "right" ? tokens.color.correct : tokens.color.ink }} testID="own-pick">{choice.note}</Text>}
            </Pressable>
          </Enter>
        );
      })}
    </View>
  );
}

// A question over the whole room: its words on top, its picture (if it has one) beside the options.
export function PhoneAsk({ question, tone, picture, testID, children, night = false }: { night?: boolean; question: string; tone?: string; picture?: ReactNode; testID?: string; children: ReactNode }) {
  const { tokens } = useStyles();
  const z = useLessonSizes();
  const adult = useAdultLook();
  const room = usePhoneRoom();
  const size = fitWords(question, (room?.width || 0) - 12, { lines: 2, most: z.text + 4, least: z.text - 2 });
  // Very long options can still be taller than the room: then an arrow says there is more below, until it is reached.
  const [content, setContent] = useState(0);
  const [at, setAt] = useState(0);
  const more = !!room && content > 0 && at + room.height < content - 12;
  return (
    <>
      <ScrollView style={StyleSheet.absoluteFill} contentContainerStyle={s.ask} onContentSizeChange={(_, height) => setContent(height)} onScroll={(e) => setAt(e.nativeEvent.contentOffset.y)} scrollEventThrottle={50} testID={testID}>
        <Text style={[{ fontSize: size, lineHeight: Math.round(size * 1.25), fontWeight: "900", color: tone || (night ? "#FFFFFF" : tokens.color.ink) }, adult && SERIF, night && nunito(900)]} accessibilityRole="header">
          {question}
        </Text>
        <View style={s.beside}>
          {picture}
          <View style={{ flex: 1 }}>{children}</View>
        </View>
      </ScrollView>
      {more && (
        <View style={[s.more, { backgroundColor: tokens.color.ink }]} pointerEvents="none" testID="phone-more">
          <Text style={{ color: "#FFFFFF", fontSize: 18, lineHeight: 22, fontWeight: "900" }}>↓</Text>
        </View>
      )}
    </>
  );
}

export function quizChoices(view: Extract<Autoclass.LiveView, { kind: "quiz" }>, chosen: { q: string; index: number } | null, yours: string): PhoneChoice[] {
  const mine = chosen?.q === view.q ? chosen.index : -1;
  return view.options.map((option, i) => ({
    text: option.text,
    mark: option.letter,
    look: view.revealed ? (i === view.correct ? "right" : i === mine ? "idle" : "dim") : mine < 0 ? "idle" : i === mine ? "picked" : "dim",
    note: view.revealed && i === mine ? yours : undefined,
    testID: `own-option-${i}`,
  }));
}

const s = StyleSheet.create({
  rail: { alignSelf: "stretch", alignItems: "center", justifyContent: "center", gap: 2, paddingVertical: 4, paddingHorizontal: 3, borderRadius: 18, borderWidth: 1.5 },
  record: { minHeight: 96, borderWidth: 4, borderRadius: 26, gap: 4 },
  clock: { alignSelf: "center", minWidth: 52, height: 48, borderRadius: 24, paddingHorizontal: 8, alignItems: "center", justifyContent: "center" },
  line: { maxWidth: "100%", flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 18, borderWidth: 1, paddingHorizontal: 14, minHeight: 40, justifyContent: "center" },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 16, borderWidth: 2.5, paddingHorizontal: 10, paddingVertical: 5 },
  mark: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  ask: { flexGrow: 1, justifyContent: "center", gap: 10, paddingHorizontal: 6, paddingVertical: 4 },
  more: { position: "absolute", right: 4, bottom: 4, width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  beside: { flexDirection: "row", alignItems: "center", gap: 14 },
});
