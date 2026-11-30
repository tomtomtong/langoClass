// Phase 0 screen: type a room code, connect, see the heartbeat answered.
// Used by the host app and the guest join web to prove the pipeline.
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { formatRoomCode, normalizePin } from "@lango/core";
import { useTokens } from "./theme.tsx";
import { useRoomConnection } from "./useRoomConnection.ts";

export function ConnectionCheck({ title, initialPin = "", origin }: { title: string; initialPin?: string; origin?: string }) {
  const tokens = useTokens();
  const [draft, setDraft] = useState(initialPin);
  const [pin, setPin] = useState(normalizePin(initialPin).length === 6 ? normalizePin(initialPin) : "");
  const { status, lastPongMs, error, ping } = useRoomConnection(pin, origin ? { origin } : {});
  const styles = makeStyles(tokens);

  return (
    <View style={styles.page}>
      <View style={styles.card}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <TextInput
          value={formatRoomCode(draft)}
          onChangeText={(text) => setDraft(normalizePin(text))}
          placeholder="123 456"
          keyboardType="number-pad"
          maxLength={7}
          style={styles.input}
          accessibilityLabel="Room code"
          testID="room-code"
        />
        <Pressable
          onPress={() => setPin(normalizePin(draft))}
          disabled={normalizePin(draft).length !== 6}
          style={({ pressed, focused }: { pressed: boolean; focused?: boolean }) => [
            styles.button,
            normalizePin(draft).length !== 6 && styles.disabled,
            (pressed || focused) && styles.buttonActive,
          ]}
          accessibilityRole="button"
          testID="connect"
        >
          <Text style={styles.buttonText}>Connect</Text>
        </Pressable>
        <Text style={styles.status} testID="status">
          {pin ? `${formatRoomCode(pin)}: ${status}` : "Not connected"}
        </Text>
        {lastPongMs !== null && (
          <Text style={styles.detail} testID="pong">
            pong in {lastPongMs} ms
          </Text>
        )}
        {status === "connected" && (
          <Pressable onPress={ping} style={styles.link} accessibilityRole="button" testID="ping">
            <Text style={styles.linkText}>Ping again</Text>
          </Pressable>
        )}
        {!!error && status !== "connected" && <Text style={styles.error}>{error}</Text>}
      </View>
    </View>
  );
}

function makeStyles(t: ReturnType<typeof useTokens>) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: t.color.page, alignItems: "center", justifyContent: "center", padding: t.space.lg },
    card: {
      width: "100%",
      maxWidth: 480,
      backgroundColor: t.color.surface,
      borderRadius: t.radius.lg,
      padding: t.space.lg,
      gap: t.space.md,
      borderWidth: 1,
      borderColor: t.color.line,
    },
    title: { fontSize: t.font.title, fontWeight: "700", color: t.color.ink },
    input: {
      minHeight: t.minTouch,
      fontSize: t.font.display * 0.8,
      letterSpacing: 4,
      textAlign: "center",
      color: t.color.ink,
      borderWidth: 2,
      borderColor: t.color.line,
      borderRadius: t.radius.md,
    },
    button: {
      minHeight: t.minTouch,
      borderRadius: t.radius.md,
      backgroundColor: t.color.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    buttonActive: { transform: [{ scale: 1.04 }] },
    disabled: { opacity: 0.45 },
    buttonText: { color: t.color.onPrimary, fontSize: t.font.body, fontWeight: "700" },
    status: { fontSize: t.font.body, color: t.color.ink, textAlign: "center" },
    detail: { fontSize: t.font.body, color: t.color.correct, textAlign: "center" },
    error: { fontSize: t.font.body, color: t.color.wrong, textAlign: "center" },
    link: { minHeight: t.minTouch, alignItems: "center", justifyContent: "center" },
    linkText: { fontSize: t.font.body, color: t.color.selection, fontWeight: "600" },
  });
}
