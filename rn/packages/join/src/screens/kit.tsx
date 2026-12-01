// Small building blocks for the join screens, sized from the theme tokens so
// the elderly look gets 64pt targets and big type without extra code.
import type { ReactNode } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { useI18n, useTokens, type Tokens } from "@lango/ui";

export function useStyles() {
  const tokens = useTokens();
  return { tokens, s: makeStyles(tokens) };
}

// The page: the "You: name" strip at the top, in the flow, so nothing sits
// under it; the content scrolls below it and never runs off the screen.
// `backdrop`: the standard look's photo behind the page (public/style.css body.join-page), with
// the same warm wash; the "mist" and elderly looks are the plain light-blue page.
export function Page({ name, offline, children, overlay, backdrop }: { name?: string; offline?: boolean; children: ReactNode; overlay?: ReactNode; backdrop?: string }) {
  const { s } = useStyles();
  const { t } = useI18n();
  return (
    <View style={s.page}>
      {!!backdrop && (
        <>
          <Image source={{ uri: backdrop }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors testID="join-backdrop" />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(255, 180, 140, 0.15)" }]} />
        </>
      )}
      {!!name && (
        <View style={s.strip} accessibilityRole="summary">
          <Text style={s.stripText} numberOfLines={1}>
            {t("join.youAre", { name })}
          </Text>
        </View>
      )}
      {offline && (
        <View style={s.banner} accessibilityLiveRegion="polite">
          <Text style={s.bannerText}>{t("join.reconnecting")}</Text>
        </View>
      )}
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.column}>{children}</View>
      </ScrollView>
      {overlay}
    </View>
  );
}

export function Card({ children }: { children: ReactNode }) {
  const { s } = useStyles();
  return <View style={s.card}>{children}</View>;
}

export function Title({ children }: { children: ReactNode }) {
  const { s } = useStyles();
  return (
    <Text style={s.title} accessibilityRole="header">
      {children}
    </Text>
  );
}

export function Body({ children, tone = "ink", live }: { children: ReactNode; tone?: "ink" | "muted" | "correct" | "wrong"; live?: boolean }) {
  const { s, tokens } = useStyles();
  return (
    <Text style={[s.body, { color: tokens.color[tone] }]} accessibilityLiveRegion={live ? "polite" : undefined}>
      {children}
    </Text>
  );
}

// "quiet" is the second choice on a card (Later, Close): outlined, so the main one stands out.
export function Button({ label, onPress, disabled, testID, quiet }: { label: string; onPress: () => void; disabled?: boolean; testID?: string; quiet?: boolean }) {
  const { s } = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      testID={testID}
      style={({ pressed }) => [s.button, quiet && s.buttonQuiet, disabled && s.disabled, pressed && s.pressed]}
    >
      <Text style={[s.buttonText, quiet && s.buttonQuietText]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, ...input }: TextInputProps & { label: string }) {
  const { s, tokens } = useStyles();
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput {...input} accessibilityLabel={label} placeholderTextColor={tokens.color.muted} style={[s.input, input.style]} />
    </View>
  );
}

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: t.color.page },
    strip: { backgroundColor: t.color.primary, paddingHorizontal: t.space.md, paddingVertical: t.space.sm, minHeight: 44, justifyContent: "center" },
    stripText: { color: t.color.onPrimary, fontSize: t.font.body, fontWeight: "700", textAlign: "center" },
    banner: { backgroundColor: t.color.wrong, padding: t.space.sm },
    bannerText: { color: "#FFFFFF", fontSize: t.font.body, textAlign: "center", fontWeight: "600" },
    scroll: { flexGrow: 1, justifyContent: "center", padding: t.space.md },
    column: { width: "100%", maxWidth: 560, alignSelf: "center", gap: t.space.md },
    card: { backgroundColor: t.color.surface, borderRadius: t.radius.lg, padding: t.space.lg, gap: t.space.md, borderWidth: 1, borderColor: t.color.line },
    title: { fontSize: t.font.title, fontWeight: "800", color: t.color.ink, textAlign: "center" },
    body: { fontSize: t.font.body, lineHeight: Math.round(t.font.body * 1.4), textAlign: "center" },
    button: { minHeight: t.minTouch, borderRadius: t.radius.md, backgroundColor: t.color.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: t.space.md },
    buttonText: { color: t.color.onPrimary, fontSize: t.font.body, fontWeight: "800" },
    buttonQuiet: { backgroundColor: t.color.surface, borderWidth: 2, borderColor: t.color.primary },
    buttonQuietText: { color: t.color.primary },
    disabled: { opacity: 0.45 },
    pressed: { transform: [{ scale: 0.98 }] },
    field: { gap: t.space.xs },
    label: { fontSize: t.font.body, color: t.color.ink, fontWeight: "700" },
    input: {
      minHeight: t.minTouch,
      fontSize: t.font.body * 1.1,
      color: t.color.ink,
      backgroundColor: "#FFFFFF",
      borderWidth: 2,
      borderColor: t.color.line,
      borderRadius: t.radius.md,
      paddingHorizontal: t.space.md,
    },
  });
}
