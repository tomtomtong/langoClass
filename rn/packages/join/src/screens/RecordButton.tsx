// The big record button for spoken answers: tap to start, tap again to send.
// A bar shows the phone hears the voice; a kind line asks to speak up.
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useI18n, type Tokens } from "@lango/ui";
import type { RecordPhase } from "../activities/common.ts";
import { useStyles } from "./kit.tsx";

export function RecordButton({
  phase,
  elapsedMs,
  limitMs,
  level,
  quiet,
  disabled,
  onPress,
  idleKey = "buzzin.record",
  testID = "record",
}: {
  phase: RecordPhase;
  elapsedMs: number;
  limitMs: number;
  level: number;
  quiet: boolean;
  disabled?: boolean;
  onPress: () => void;
  idleKey?: string;
  testID?: string;
}) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const recording = phase === "recording";
  const busy = phase === "starting" || phase === "sending";
  const left = Math.max(0, Math.ceil((limitMs - elapsedMs) / 1000));
  const label = recording ? t("buzzin.stepSubmit") : phase === "sending" ? t("buzzin.submitting") : `🎤 ${t(idleKey)}`;
  return (
    <View style={s.wrap}>
      <Pressable
        onPress={onPress}
        disabled={disabled || busy}
        accessibilityRole="button"
        accessibilityState={{ disabled: !!(disabled || busy), busy }}
        testID={testID}
        style={({ pressed }) => [s.button, recording && s.recording, (disabled || busy) && s.disabled, pressed && s.pressed]}
      >
        <Text style={s.label}>{label}</Text>
      </Pressable>
      {recording && (
        <View style={s.meter} accessibilityLiveRegion="polite">
          <View style={s.track}>
            <View style={[s.fill, { width: `${Math.round(Math.min(1, 0.06 + level * 9) * 100)}%` }]} />
          </View>
          <Text style={s.time}>{t("buzzin.recordingTitle")} · {left}s</Text>
          {quiet && <Text style={s.quiet}>{t("openAnswer.noSound")}</Text>}
        </View>
      )}
    </View>
  );
}

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    wrap: { gap: t.space.sm },
    button: {
      minHeight: Math.max(88, t.minTouch * 1.4),
      borderRadius: t.radius.lg,
      backgroundColor: t.color.correct,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: t.space.md,
    },
    recording: { backgroundColor: t.color.wrong },
    disabled: { opacity: 0.45 },
    pressed: { transform: [{ scale: 0.98 }] },
    label: { color: "#FFFFFF", fontSize: t.font.title, fontWeight: "800", textAlign: "center" },
    meter: { gap: t.space.xs },
    track: { height: 14, borderRadius: 7, backgroundColor: t.color.line, overflow: "hidden" },
    fill: { height: 14, backgroundColor: t.color.correct },
    time: { fontSize: t.font.body, color: t.color.ink, textAlign: "center", fontWeight: "700" },
    quiet: { fontSize: t.font.body, color: t.color.ink, textAlign: "center" },
  });
}
