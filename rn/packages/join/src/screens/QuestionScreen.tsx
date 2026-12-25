// An MC question: Tommy reads it (question only, options hidden), then answers open. Each answer has
// the letter and colour it has on the big screen, since Tommy says "A, B, C, D".
import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import type { QuestionPayload, QuestionPhase } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import { BALANCED, Card, Clock, Heading, Letter, css, useStyles } from "./kit.tsx";

export function mediaUrl(origin: string, path: string | null | undefined): string {
  if (!path) return "";
  try {
    return new URL(path, origin).toString();
  } catch {
    return "";
  }
}

// About how many lines some words take: a Chinese character is as wide as the type is tall, a letter about half.
function lines(text: string, width: number, font: number): number {
  const wide = (text.match(/[\u3000-\u9fff\uff00-\uffef]/g) || []).length;
  return Math.max(1, Math.ceil(((wide + (text.length - wide) * 0.55) * font) / width));
}

export function QuestionScreen({
  phase,
  question,
  answerIndex,
  feedbackKey,
  secondsLeft,
  asking = false,
  origin,
  onAnswer,
}: {
  phase: QuestionPhase;
  question: QuestionPayload;
  answerIndex: number | null;
  feedbackKey: string;
  secondsLeft: number | null;
  // Ask Tommy has its row under the answers.
  asking?: boolean;
  origin: string;
  onAnswer: (index: number) => void;
}) {
  const { t } = useI18n();
  const { tokens, night, big } = useStyles();
  const s = makeStyles(tokens, big);
  const [imageFailed, setImageFailed] = useState(false);
  const options = phase === "open" ? question.options || [] : [];
  const open = phase === "open" && answerIndex === null && (secondsLeft === null || secondsLeft > 0);
  const n = question.questionIndex + 1;
  const heading = phase === "open" ? t("mcq.questionOf", { n, total: question.totalQuestions }) : t("mcq.questionN", { n });
  const meta = phase === "preview" ? t("mcq.readQuestion") : phase === "speaking" ? t("mcq.listenQuestion") : "";
  const image = imageFailed ? "" : mediaUrl(origin, question.image);
  const urgent = secondsLeft !== null && secondsLeft <= (phase === "open" ? 5 : 1);
  // The question and all its answers should sit on one screen without scrolling, so the picture gets
  // the room the words, the answers and the rows at the bottom leave, and long words a smaller size.
  const { width, height } = useWindowDimensions();
  const compact = height < 820;
  const inner = Math.min(width, 560) - 80;
  const long = lines(question.text, inner, tokens.font.title) > 2;
  const size = long ? Math.round(tokens.font.title * 0.8) : tokens.font.title;
  const optionFont = Math.round(tokens.font.body * 1.15);
  const optionLine = Math.round(tokens.font.body * 1.45);
  const gap = compact ? 10 : 14;
  const answers = (question.options || []).reduce((sum, option) => sum + Math.max(big ? 72 : 64, lines(option, inner - 88, optionFont) * optionLine + 24) + gap, 0);
  const taken = 48 + 32 + 20 + 92 + 32 + 48 + 16 + lines(question.text, inner, size) * Math.round(size * 1.35) + answers + (night ? 56 : 0) + (asking ? tokens.minTouch + 26 : 0);
  const room = height - taken;
  const imageHeight = Math.round(Math.max(84, Math.min(180, room)));
  // No room even for a small one: once the answers are open they come first (the picture was up while
  // Tommy read the question, and is on the big screen).
  const showImage = !!image && (phase !== "open" || room >= 84);

  return (
    <>
      <Heading timed side={secondsLeft === null ? undefined : <Clock seconds={secondsLeft} urgent={urgent} of={`${n}-${phase}`} label={`${heading}, ${secondsLeft}`} testID="question-timer" />}>{heading}</Heading>
      <Card>
        <View style={[s.words, { minHeight: compact ? 0 : 96 }]}>
          {showImage && <Image source={{ uri: image }} style={[s.image, { height: imageHeight }]} resizeMode="contain" onError={() => setImageFailed(true)} accessibilityIgnoresInvertColors />}
          <Text style={[s.question, { fontSize: size, lineHeight: Math.round(size * 1.35) }]} testID="question-text">
            {question.text}
          </Text>
          {!!meta && <Text style={s.meta}>{meta}</Text>}
        </View>
      </Card>

      {options.length > 0 && (
        <View style={[s.options, { gap }]} accessibilityRole="radiogroup">
          {options.map((option, index) => {
            const color = tokens.options[index % tokens.options.length]!;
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
                  css({ boxShadow: pressed && open ? "inset 0 0 0 99px rgba(0,0,0,0.06), 0 2px 0 rgba(0,0,0,0.25)" : "0 5px 0 rgba(0,0,0,0.25)" }),
                  chosen && { borderColor: night ? "#FFFFFF" : tokens.color.ink },
                  faded && s.faded,
                  pressed && open && s.pressed,
                ]}
              >
                <Letter index={index} size={big ? 46 : 42} />
                <Text style={[s.optionText, { color: color.fg }]}>{option}</Text>
                {/* Its place is kept from the start, so the words do not move when the answer is picked. */}
                <Text style={[s.check, { color: color.fg, opacity: chosen ? 1 : 0 }]} aria-hidden>✓</Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {!!feedbackKey && (
        <Text style={[s.feedback, { color: night ? "#FECA57" : tokens.color.ink }]} accessibilityLiveRegion="polite">
          {t(feedbackKey)}
        </Text>
      )}
    </>
  );
}

function makeStyles(t: Tokens, big: boolean) {
  return StyleSheet.create({
    words: { alignItems: "center", justifyContent: "center", gap: t.space.sm },
    image: { width: "100%", borderRadius: t.radius.md },
    question: { color: t.color.ink, fontWeight: "800", textAlign: "center", ...BALANCED },
    meta: { fontSize: t.font.body, lineHeight: Math.round(t.font.body * 1.4), fontWeight: "700", color: t.color.muted, textAlign: "center" },
    // One column: easiest to read and to hit, and required for the elderly look.
    options: {},
    option: {
      minHeight: big ? 72 : 64,
      borderRadius: 22,
      paddingVertical: t.space.sm,
      paddingHorizontal: 12,
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      borderWidth: 4,
      borderColor: "transparent",
    },
    optionText: { flex: 1, fontSize: Math.round(t.font.body * 1.15), lineHeight: Math.round(t.font.body * 1.45), fontWeight: "900", ...BALANCED },
    check: { fontSize: t.font.title, fontWeight: "900", marginRight: t.space.xs },
    faded: { opacity: 0.4 },
    pressed: { transform: [{ translateY: 3 }] },
    feedback: { fontSize: Math.round(t.font.body * 1.1), lineHeight: Math.round(t.font.body * 1.5), fontWeight: "900", textAlign: "center" },
  });
}
