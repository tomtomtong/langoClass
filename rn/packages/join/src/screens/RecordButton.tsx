// The big record button for spoken answers: tap to start, tap again to send.
// A bar shows the phone hears the voice; a kind line asks to speak up.
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useI18n, type Tokens } from "@lango/ui";
import type { RecordPhase } from "../activities/common.ts";
import { css, useGlass, useStyles } from "./kit.tsx";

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
  bar = false,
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
  // In the bottom bar (Everyone Answers): the old page's bigger pill with the brown edge.
  bar?: boolean;
}) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const recording = phase === "recording";
  const busy = phase === "starting" || phase === "sending";
  const left = Math.max(0, Math.ceil((limitMs - elapsedMs) / 1000));
  const glass = useGlass();
  const label = recording ? t("buzzin.stepSubmit") : phase === "sending" ? t("buzzin.submitting") : glass ? t(idleKey) : `🎤 ${t(idleKey)}`;
  return (
    <View style={[s.wrap, glass && { alignSelf: "stretch", marginTop: bar ? 0 : 14 }]}>
      <Pressable
        onPress={onPress}
        disabled={disabled || busy}
        accessibilityRole="button"
        accessibilityState={{ disabled: !!(disabled || busy), busy }}
        testID={testID}
        style={({ pressed }) =>
          glass
            ? [g.button, bar && g.barButton, css({ backgroundImage: "linear-gradient(180deg, #feca57 0%, #ff9f43 100%)", boxShadow: bar ? (recording || pressed ? "0 2px 0 #a85c23" : "0 6px 0 #a85c23") : recording || pressed ? "inset 0 -2px 2px rgba(0,0,0,0.1), 0 4px 0 rgba(0,0,0,0.2), 0 2px 1px rgba(0,0,0,0.2)" : "inset 0 -2px 2px rgba(0,0,0,0.1), 0 10px 0 rgba(0,0,0,0.2), 0 4px 1px rgba(0,0,0,0.25)" }), (disabled || busy) && { opacity: 0.55 }]
            : [s.button, recording && s.recording, (disabled || busy) && s.disabled, pressed && s.pressed]
        }
      >
        <Text style={glass ? [g.label, bar && { fontSize: 24 }, css({ textShadow: "0 2px 0 rgba(0,0,0,0.15)" })] : s.label}>{label}</Text>
      </Pressable>
      {recording && (
        <View style={s.meter} accessibilityLiveRegion="polite">
          <View style={s.track}>
            <View style={[s.fill, { width: `${Math.round(Math.min(1, 0.06 + level * 9) * 100)}%` }]} />
          </View>
          <Text style={[s.time, glass && g.ink]}>{t("buzzin.recordingTitle")} · {left}s</Text>
          {quiet && <Text style={[s.quiet, glass && g.ink]}>{t("openAnswer.noSound")}</Text>}
        </View>
      )}
    </View>
  );
}

// The old join page's orange pill (public/style.css .join-page #screen-room-buzzin .buzzin-record-btn).
const g = StyleSheet.create({
  button: { alignSelf: "stretch", minHeight: 64, paddingTop: 12, paddingBottom: 20, paddingHorizontal: 18, borderRadius: 100, borderWidth: 3, borderColor: "rgba(255,255,255,0.5)", backgroundColor: "#FFB54D", alignItems: "center", justifyContent: "center" },
  label: { color: "#FFFFFF", fontSize: 22, fontWeight: "900", lineHeight: 28, letterSpacing: 0.48, textAlign: "center" },
  barButton: { minHeight: 68, paddingTop: 12, paddingBottom: 14, borderWidth: 0 },
  ink: { color: "#5B1848" },
});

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
