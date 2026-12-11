// An MC question: Tommy reads it (question only, options hidden), then answers open.
import { useState } from "react";
import { Image, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import type { QuestionPayload, QuestionPhase } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import { Body, Card, useGlass, useStyles } from "./kit.tsx";

const LABELS = ["A.", "B.", "C.", "D.", "E.", "F."];

export function mediaUrl(origin: string, path: string | null | undefined): string {
  if (!path) return "";
  try {
    return new URL(path, origin).toString();
  } catch {
    return "";
  }
}

export function QuestionScreen({
  phase,
  question,
  answerIndex,
  feedbackKey,
  secondsLeft,
  elderly,
  origin,
  onAnswer,
}: {
  phase: QuestionPhase;
  question: QuestionPayload;
  answerIndex: number | null;
  feedbackKey: string;
  secondsLeft: number | null;
  elderly: boolean;
  origin: string;
  onAnswer: (index: number) => void;
}) {
  const { t } = useI18n();
  const { s: kit, tokens } = useStyles();
  const s = makeStyles(tokens);
  const [imageFailed, setImageFailed] = useState(false);
  const options = phase === "open" ? question.options || [] : [];
  const open = phase === "open" && answerIndex === null && (secondsLeft === null || secondsLeft > 0);
  const n = question.questionIndex + 1;
  const heading =
    phase === "open" ? t("mcq.questionOf", { n, total: question.totalQuestions }) : t("mcq.questionN", { n });
  const meta = phase === "preview" ? t("mcq.readQuestion") : phase === "speaking" ? t("mcq.listenQuestion") : "";
  const image = imageFailed ? "" : mediaUrl(origin, question.image);
  const urgent = secondsLeft !== null && secondsLeft <= (phase === "open" ? 5 : 1);
  const glass = useGlass();
  // On a short phone screen (an iOS in-app browser leaves ~680pt) the picture, the gaps and the title
  // give way so the question and all four answers sit on one screen without scrolling.
  const { height: screenHeight } = useWindowDimensions();
  const compact = screenHeight < 820;

  // The standard look is the old join page's (public/style.css .player-mcq-*): the title, the purple
  // card with the gold clock on its corner, and round 3D answer pills in the old colours.
  if (glass)
    return (
      <View style={[kit.column, g.column]}>
        <Text style={[g.title, compact && g.titleCompact]} accessibilityRole="header">
          {t("mcq.title")}
        </Text>
        {compact && <View style={g.ringRoom} />}
        <View style={[g.card, compact && g.cardCompact, compact && !image && g.cardCompactNoImage, web({ backgroundImage: "linear-gradient(91.93deg, rgba(177,25,128,0.8) 11%, rgba(116,60,155,0.8) 97%)", backgroundColor: "transparent", boxShadow: "0 0 25px rgba(255,105,180,0.5), inset 0 0 12px rgba(255,255,255,0.5)" })]}>
          {!!image && <Image source={{ uri: image }} style={[s.image, compact && { height: Math.max(84, Math.round(screenHeight * 0.13)) }]} resizeMode="contain" onError={() => setImageFailed(true)} accessibilityIgnoresInvertColors />}
          <Text style={g.question} testID="question-text">
            {question.text}
          </Text>
          {!!meta && <Text style={g.meta}>{meta}</Text>}
          <View style={[g.ring, web({ boxShadow: "0 0 10px rgba(255,105,180,0.5)" })]} accessibilityLabel={secondsLeft === null ? heading : `${heading}, ${secondsLeft}`} testID="question-timer">
            <Text style={[g.ringText, urgent && { color: "#E11D48" }]}>{secondsLeft === null ? "…" : secondsLeft}</Text>
          </View>
        </View>
        {options.length > 0 && (
          <View style={[g.options, compact && g.optionsCompact]} accessibilityRole="radiogroup">
            {options.map((option, index) => {
              const color = PILLS[index % PILLS.length];
              const chosen = answerIndex === index;
              const faded = answerIndex !== null && !chosen;
              return (
                <Pressable
                  key={`${index}-${option}`}
                  onPress={() => onAnswer(index)}
                  disabled={!open}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: chosen, disabled: !open }}
                  testID={`option-${index}`}
                  style={({ pressed }) => [
                    g.option,
                    { backgroundColor: color.bg },
                    web({ boxShadow: pressed && open ? "inset 0 -2px 2px rgba(0,0,0,0.1), 0 4px 0 rgba(0,0,0,0.2)" : "inset 0 -2px 2px rgba(0,0,0,0.1), 0 10px 0 rgba(0,0,0,0.2)" }),
                    pressed && open && { transform: [{ translateY: 6 }] },
                    chosen && { borderColor: "#FFFFFF", borderWidth: 5 },
                    faded && s.faded,
                  ]}
                >
                  <Text style={[g.optionText, { color: color.fg }]}>
                    {elderly ? "" : `${LABELS[index] || `${index + 1}.`} `}
                    {option}
                    {chosen ? "  ✓" : ""}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
        {!!feedbackKey && (
          <Text style={g.feedback} accessibilityLiveRegion="polite">
            {t(feedbackKey)}
          </Text>
        )}
      </View>
    );

  return (
    <View style={kit.column}>
      <View style={s.header}>
        <View style={s.headerText}>
          <Text style={s.heading} accessibilityRole="header">
            {heading}
          </Text>
          {!!meta && <Text style={s.meta}>{meta}</Text>}
        </View>
        <View
          style={[s.timer, urgent && s.timerUrgent]}
          accessibilityLabel={secondsLeft === null ? undefined : `${secondsLeft}`}
          testID="question-timer"
        >
          <Text style={[s.timerText, urgent && s.timerTextUrgent]}>{secondsLeft === null ? "…" : secondsLeft}</Text>
        </View>
      </View>

      <Card>
        {!!image && (
          <Image source={{ uri: image }} style={s.image} resizeMode="contain" onError={() => setImageFailed(true)} accessibilityIgnoresInvertColors />
        )}
        <Text style={s.question} testID="question-text">
          {question.text}
        </Text>
      </Card>

      {options.length > 0 && (
        <View style={s.options} accessibilityRole="radiogroup">
          {options.map((option, index) => {
            const color = tokens.options[index % tokens.options.length];
            const chosen = answerIndex === index;
            const faded = answerIndex !== null && !chosen;
            return (
              <Pressable
                key={`${index}-${option}`}
                onPress={() => onAnswer(index)}
                disabled={!open}
                accessibilityRole="radio"
                accessibilityState={{ selected: chosen, disabled: !open }}
                testID={`option-${index}`}
                style={({ pressed }) => [
                  s.option,
                  { backgroundColor: color.bg },
                  chosen && { borderColor: tokens.color.ink, borderWidth: 4 },
                  faded && s.faded,
                  pressed && open && s.pressed,
                ]}
              >
                <Text style={[s.optionText, { color: color.fg }]}>
                  {elderly ? "" : `${LABELS[index] || `${index + 1}.`} `}
                  {option}
                </Text>
                {chosen && <Text style={[s.check, { color: color.fg }]}>✓</Text>}
              </Pressable>
            );
          })}
        </View>
      )}

      {!!feedbackKey && <Body live>{t(feedbackKey)}</Body>}
    </View>
  );
}

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    header: { flexDirection: "row", alignItems: "center", gap: t.space.md },
    headerText: { flex: 1, gap: t.space.xs },
    heading: { fontSize: t.font.title, fontWeight: "800", color: t.color.ink },
    meta: { fontSize: t.font.body, color: t.color.muted },
    timer: {
      width: t.minTouch * 1.4,
      height: t.minTouch * 1.4,
      borderRadius: t.minTouch,
      borderWidth: 5,
      borderColor: t.color.primary,
      backgroundColor: t.color.surface,
      alignItems: "center",
      justifyContent: "center",
    },
    timerUrgent: { borderColor: t.color.wrong },
    timerText: { fontSize: t.font.title, fontWeight: "800", color: t.color.ink },
    timerTextUrgent: { color: t.color.wrong },
    image: { width: "100%", height: 200, borderRadius: t.radius.md },
    question: { fontSize: t.font.title, lineHeight: Math.round(t.font.title * 1.35), color: t.color.ink, fontWeight: "700", textAlign: "center" },
    // One column: easiest to read and to hit, and required for the elderly look.
    options: { gap: t.space.sm },
    option: {
      minHeight: Math.max(t.minTouch, 56),
      borderRadius: t.radius.md,
      paddingVertical: t.space.sm,
      paddingHorizontal: t.space.md,
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 4,
      borderColor: "transparent",
    },
    optionText: { flex: 1, fontSize: t.font.body * 1.1, fontWeight: "800" },
    check: { fontSize: t.font.title, fontWeight: "900", marginLeft: t.space.sm },
    faded: { opacity: 0.4 },
    pressed: { transform: [{ scale: 0.98 }] },
  });
}

const web = (style: Record<string, unknown>): any => (Platform.OS === "web" ? style : null);
// .player-btn colours, A to D.
const PILLS = [
  { bg: "#E838A8", fg: "#FFFFFF" },
  { bg: "#FFE566", fg: "#4B2E83" },
  { bg: "#5C3A9E", fg: "#FFFFFF" },
  { bg: "#45E0E8", fg: "#1A3D42" },
];
const g = StyleSheet.create({
  column: { paddingHorizontal: 18, gap: 0, marginTop: -23 },
  title: { color: "#FFFFFF", fontSize: 27.3, fontWeight: "900", textAlign: "center", marginBottom: 56 },
  card: { minHeight: 220, borderRadius: 40, borderWidth: 4, borderColor: "#FC7DBA", backgroundColor: "rgba(150,40,140,0.8)", alignItems: "center", justifyContent: "center", paddingHorizontal: 24, paddingVertical: 28, gap: 10 },
  question: { color: "#FFFFFF", fontSize: 20, fontWeight: "800", textAlign: "center", lineHeight: 27 },
  meta: { color: "rgba(255,255,255,0.9)", fontSize: 15, fontWeight: "700", textAlign: "center" },
  ring: { position: "absolute", top: -40, right: -40, width: 88, height: 88, borderRadius: 44, borderWidth: 12, borderColor: "#FECA57", backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  ringText: { color: "#FF9F43", fontSize: 48, fontWeight: "900" },
  options: { gap: 30, marginTop: 32 },
  // Short screens: the ring on the card's corner still needs ~44pt above the card; the gaps shrink, the 62pt answers do not.
  titleCompact: { position: "absolute", width: 1, height: 1, opacity: 0 }, // still read out, no longer drawn
  ringRoom: { height: 46 },
  cardCompact: { minHeight: 0, paddingVertical: 16 },
  // No picture: the timer ring on the corner would sit on the first line, so the text starts below it.
  cardCompactNoImage: { paddingTop: 44 },
  feedback: { color: "#FFFFFF", fontSize: 20, fontWeight: "800", lineHeight: 26, textAlign: "center", marginTop: 14 },
  optionsCompact: { gap: 14, marginTop: 20 },
  option: { minHeight: 62, borderRadius: 100, borderWidth: 3, borderColor: "rgba(255,255,255,0.5)", alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  optionText: { fontSize: 20, fontWeight: "900", textAlign: "center" },
});
