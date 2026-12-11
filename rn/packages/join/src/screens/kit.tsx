// Small building blocks for the join screens, sized from the theme tokens so
// the elderly look gets 64pt targets and big type without extra code.
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { useI18n, useTokens, type Tokens } from "@lango/ui";

export function useStyles() {
  const tokens = useTokens();
  return { tokens, s: makeStyles(tokens) };
}

// The standard look (with the photo behind the page) is the old join page's: purple glass cards with
// white type, white rounded fields and the gradient pill button (public/style.css .join-page .screen).
const GlassContext = createContext(false);
export function useGlass() {
  return useContext(GlassContext);
}
const WEB = Platform.OS === "web";
export const css = (style: Record<string, unknown>): any => (WEB ? style : null);
const GLASS_INK = "#FFFFFF";
const GLASS_TONE = { ink: "#FFFFFF", muted: "rgba(255,255,255,0.92)", correct: "#BBF7D0", wrong: "#FFD4D4" } as const;

// The page: the "You: name" strip at the top, in the flow, so nothing sits
// under it; the content scrolls below it and never runs off the screen.
// `backdrop`: the standard look's photo behind the page (public/style.css body.join-page), with
// the same warm wash; the "mist" and elderly looks are the plain light-blue page.
// The old join page's typeface (Nunito, with Noto Sans TC for Chinese), for the standard look on web.
let glassFontAdded = false;
function useGlassFont(active: boolean) {
  useEffect(() => {
    if (!active || glassFontAdded || Platform.OS !== "web" || typeof document === "undefined") return;
    glassFontAdded = true;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@500;700;900&family=Nunito:wght@600;700;800;900&display=swap";
    document.head.appendChild(link);
    const style = document.createElement("style");
    style.textContent = '#lango-glass, #lango-glass * { font-family: "Nunito", "Noto Sans TC", sans-serif !important; }';
    document.head.appendChild(style);
  }, [active]);
}

export function Page({ name, offline, children, overlay, backdrop, footer, top }: { name?: string; offline?: boolean; children: ReactNode; overlay?: ReactNode; backdrop?: string; footer?: ReactNode; top?: boolean }) {
  const { s } = useStyles();
  const { t } = useI18n();
  useGlassFont(!!backdrop);
  return (
    <GlassContext.Provider value={!!backdrop}>
    <View style={s.page} nativeID={backdrop ? "lango-glass" : undefined}>
      {!!backdrop && (
        <>
          <Image source={{ uri: backdrop }} style={[StyleSheet.absoluteFill, css({ filter: "blur(10px)", transform: "scale(1.06)" })]} resizeMode="cover" accessibilityIgnoresInvertColors testID="join-backdrop" />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(255, 180, 140, 0.15)" }, css({ backgroundImage: "linear-gradient(rgba(255,196,120,0.18), rgba(255,140,190,0.12))", backgroundColor: "transparent" })]} />
        </>
      )}
      {!!name && (
        <View style={[s.strip, !!backdrop && glassStyles.badgeRow]} accessibilityRole="summary">
          <Text style={[s.stripText, !!backdrop && glassStyles.badge]} numberOfLines={1}>
            {t("join.youAre", { name })}
          </Text>
        </View>
      )}
      {offline && (
        <View style={s.banner} accessibilityLiveRegion="polite">
          <Text style={s.bannerText}>{t("join.reconnecting")}</Text>
        </View>
      )}
      <ScrollView contentContainerStyle={[s.scroll, top && { justifyContent: "flex-start" }]} keyboardShouldPersistTaps="handled">
        <View style={s.column}>{children}</View>
      </ScrollView>
      {footer}
      {/* The pop-ups (mic, reactions, polls) have their own light cards. */}
      <GlassContext.Provider value={false}>{overlay}</GlassContext.Provider>
    </View>
    </GlassContext.Provider>
  );
}

export function Card({ children, top, tall }: { children: ReactNode; top?: ReactNode; tall?: boolean }) {
  const { s } = useStyles();
  const glass = useGlass();
  if (!glass) return <View style={s.card}>{children}</View>;
  return (
    <View style={[glassStyles.card, css({ backgroundImage: "linear-gradient(155deg, rgba(162,89,255,0.6) 0%, rgba(255,107,107,0.6) 100%)", backgroundColor: "transparent", boxShadow: "0 8px 32px rgba(31,38,135,0.37)", backdropFilter: "blur(10px)" }), !!top && { paddingTop: 108 }, tall && glassStyles.tall]}>
      {top}
      {children}
    </View>
  );
}

export function Title({ children }: { children: ReactNode }) {
  const { s } = useStyles();
  return (
    <Text style={[s.title, useGlass() && glassStyles.title]} accessibilityRole="header">
      {children}
    </Text>
  );
}

export function Body({ children, tone = "ink", live }: { children: ReactNode; tone?: "ink" | "muted" | "correct" | "wrong"; live?: boolean }) {
  const { s, tokens } = useStyles();
  return (
    <Text style={[s.body, { color: tokens.color[tone] }, useGlass() && [glassStyles.body, { color: GLASS_TONE[tone] }]]} accessibilityLiveRegion={live ? "polite" : undefined}>
      {children}
    </Text>
  );
}

// "quiet" is the second choice on a card (Later, Close): outlined, so the main one stands out.
export function Button({ label, onPress, disabled, testID, quiet }: { label: string; onPress: () => void; disabled?: boolean; testID?: string; quiet?: boolean }) {
  const { s } = useStyles();
  const glass = useGlass();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      testID={testID}
      style={({ pressed }) => [
        s.button,
        quiet && s.buttonQuiet,
        glass && (quiet ? glassStyles.buttonQuiet : [glassStyles.button, css({ backgroundImage: "linear-gradient(91.9deg, #B11980 11%, #743C9B 97%)", boxShadow: pressed ? "0 3px 0 rgba(0,0,0,0.2), inset 0 -2px 2px rgba(0,0,0,0.1)" : "0 8px 0 rgba(0,0,0,0.2), inset 0 -2px 2px rgba(0,0,0,0.1)" })]),
        disabled && s.disabled,
        pressed && (glass ? { transform: [{ translateY: 5 }] } : s.pressed),
      ]}
    >
      <Text style={[s.buttonText, quiet && s.buttonQuietText, glass && (quiet ? glassStyles.buttonQuietText : glassStyles.buttonText)]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, ...input }: TextInputProps & { label: string }) {
  const { s, tokens } = useStyles();
  const glass = useGlass();
  return (
    <View style={s.field}>
      <Text style={[s.label, glass && glassStyles.label]}>{label}</Text>
      <TextInput {...input} accessibilityLabel={label} placeholderTextColor={tokens.color.muted} style={[s.input, glass && [glassStyles.input, css({ boxShadow: "0 6px 14px rgba(108,60,171,0.18)" })], input.style]} />
    </View>
  );
}

// public/style.css .join-page .screen, h2, .connection-status, label span, input, .btn.primary.
const glassStyles = StyleSheet.create({
  card: { borderRadius: 34, borderWidth: 8, borderColor: "rgba(255,255,255,0.2)", backgroundColor: "rgba(190,100,200,0.72)", paddingHorizontal: 28, paddingVertical: 28, gap: 14 },
  title: { color: GLASS_INK, fontSize: 27.2, fontWeight: "900" },
  // .join-name-badge: a dark pill at the top, still in the flow so nothing sits under it.
  badgeRow: { backgroundColor: "transparent", alignItems: "center", paddingTop: 10, paddingBottom: 0, minHeight: 0 },
  badge: { backgroundColor: "rgba(0,0,0,0.7)", color: "#FFFFFF", fontSize: 15.2, fontWeight: "800", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 5, overflow: "hidden", maxWidth: "90%" },
  bar: { backgroundColor: "#FFFDF8", borderTopWidth: 2, borderColor: "rgba(116,60,155,0.18)", paddingHorizontal: 18, paddingTop: 14, paddingBottom: 14, gap: 8 },
  // A question's own bar: one line of hint, no button that cannot be pressed (it used to take a quarter of the screen).
  barSlim: { minHeight: 56, justifyContent: "center", paddingTop: 12, paddingBottom: 12 },
  barButton: { height: 72, borderRadius: 999, backgroundColor: "#ECE8F1", alignItems: "center", justifyContent: "center" },
  barButtonText: { color: "#6B6478", fontSize: 24, fontWeight: "800" },
  barHint: { color: "#5E5670", fontSize: 20, fontWeight: "800", textAlign: "center" },
  // .general-waiting-ui__message-card
  tall: { minHeight: 574, borderRadius: 52, borderWidth: 7, justifyContent: "center" },
  bigText: { fontSize: 30, lineHeight: 43, fontWeight: "900" },
  body: { fontSize: 15.2, fontWeight: "700" },
  label: { color: GLASS_INK, fontSize: 13.6, fontWeight: "800" },
  input: { minHeight: 61, borderRadius: 22, borderWidth: 3, borderColor: "transparent", color: "#4A2D6B", fontSize: 18.4, fontWeight: "700" },
  button: { minHeight: 64, borderRadius: 999, borderWidth: 3, borderColor: "rgba(255,255,255,0.5)", backgroundColor: "#952A8E" },
  buttonText: { color: "#FFFFFF", fontSize: 20.8, fontWeight: "900" },
  buttonQuiet: { minHeight: 64, borderRadius: 999, borderWidth: 3, borderColor: "rgba(255,255,255,0.7)", backgroundColor: "rgba(255,255,255,0.92)" },
  buttonQuietText: { color: "#743C9B", fontSize: 20.8, fontWeight: "900" },
});

// The bar at the bottom of the phone (public/join-bar.js): on a multiple-choice question it says
// "Listen first" and to tap an answer above. In the flow under the page, so nothing hides behind it.
// The old page's bar at the bottom (public/join-bar.js): "Listen first" on a question, or the
// record controls of an open question while it is open (`children`).
export function ListenBar({ hintKey = "join.barListenHint", children, hint }: { hintKey?: string; children?: ReactNode; hint?: string }) {
  const { t } = useI18n();
  // Room for the phone's home bar under the text (the page sits under the browser's bottom toolbar on iOS).
  const inset = css({ paddingBottom: "max(14px, env(safe-area-inset-bottom))", boxShadow: "0 -6px 20px rgba(40,20,60,0.12)" });
  if (!children)
    return (
      <View style={[glassStyles.bar, glassStyles.barSlim, inset]}>
        <Text style={glassStyles.barHint} accessibilityLiveRegion="polite">
          {hint ?? t(hintKey)}
        </Text>
      </View>
    );
  return (
    <View style={[glassStyles.bar, inset]}>
      {children}
      {!!hint && (
        <Text style={glassStyles.barHint} accessibilityLiveRegion="polite">
          {hint}
        </Text>
      )}
    </View>
  );
}

// The bar's own button (public/join-bar.css .join-bar-btn): purple, or grey while it can't be used.
export function BarButton({ label, onPress, disabled, testID }: { label: string; onPress: () => void; disabled?: boolean; testID?: string }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      testID={testID}
      style={({ pressed }) => [glassStyles.barButton, !disabled && [{ backgroundColor: "#8A3196" }, css({ backgroundImage: "linear-gradient(135deg, #a1268e, #743c9b)", boxShadow: "0 6px 16px rgba(40,20,60,0.22)" })], pressed && !disabled && { opacity: 0.9 }]}
    >
      <Text style={[glassStyles.barButtonText, !disabled && { color: "#FFFFFF" }]}>{label}</Text>
    </Pressable>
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
