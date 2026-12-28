// Small building blocks for the join screens. Every look draws the same screens: the standard one is
// the night sky and cream cards of the big screen ("night"), the elderly and "mist" ones a plain
// light page, and the lessons for adult learners (the workplace tokens) a cream one with navy. Sizes and colours come from the theme tokens, so the elderly look gets 64pt targets and
// big type without extra code.
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { AccessibilityInfo, Animated, Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type TextInputProps } from "react-native";
import { Autoclass, studentHue, studentInitials } from "@lango/core";
import { TOKENS, useI18n, useTokens, type Tokens } from "@lango/ui";

const WEB = Platform.OS === "web";
export const css = (style: Record<string, unknown>): any => (WEB ? style : null);

// Lines of about the same length, so a last word or character is not left on a line of its own.
export const BALANCED: object = WEB ? { textWrap: "balance" } : {};

export const GOLD = "#FECA57";
export const CREAM = "#FFFDF8";
const SKY = "linear-gradient(180deg, #0B1030 0%, #171A44 46%, #35205F 100%)";

const NightContext = createContext(false);
export function useNight() {
  return useContext(NightContext);
}

// The adult look's own colours, as on the big screen (rn/apps/host/src/AdultLesson.tsx).
export const NAVY = "#142E40";
export const MINT = "#B6D3CE";
export const isAdult = (t: Tokens) => t === TOKENS.workplace;
const SERIF = { fontFamily: Platform.select({ web: 'Georgia, "Times New Roman", serif', ios: "Georgia", default: "serif" }), fontWeight: "400" } as const;

// The grown-up Uncle Tommy, one pose in a square `size` wide.
export function AdultTommy({ origin, pose, size, zoom }: { origin: string; pose: Autoclass.CastPose; size: number; zoom?: number }) {
  return (
    <View style={{ width: size, height: size, overflow: "hidden" }} accessible={false} pointerEvents="none" testID="adult-tommy">
      <Image source={{ uri: Autoclass.lessonMediaUrl(origin, Autoclass.castArt("tommy", "suit")) }} style={{ position: "absolute", ...Autoclass.castCrop(pose, size, zoom) }} resizeMode="stretch" accessible={false} />
    </View>
  );
}

// The host's colours (rn/apps/host/src/stage): cream cards, purple ink, and A to D as on its tiles.
function nightTokens(t: Tokens): Tokens {
  return {
    ...t,
    color: { ...t.color, page: "#F3ECFF", surface: CREAM, ink: "#2E1B4E", muted: "#5F4C7D", line: "#E4D8F3", primary: "#8E2482", correct: "#00756D" },
    options: [
      { bg: "#E838A8", fg: "#FFFFFF" },
      { bg: "#FFE566", fg: "#4B2E83" },
      { bg: "#5C3A9E", fg: "#FFFFFF" },
      { bg: "#45E0E8", fg: "#1A3D42" },
      ...t.options.slice(4),
    ],
    font: { body: 18, title: 26, display: 44 },
    radius: { md: 16, lg: 28 },
  };
}

export function useStyles() {
  const base = useTokens();
  const night = useNight();
  return useMemo(() => {
    const tokens = night ? nightTokens(base) : base;
    // `big` is the elderly look: 64pt targets, nothing hidden behind a tab.
    return { tokens, night, big: tokens.minTouch >= 64, adult: isAdult(tokens), s: makeStyles(tokens, night) };
  }, [base, night]);
}

// The big screen's typeface (Nunito, with Noto Sans TC for Chinese), for the standard look on web.
let fontAdded = false;
function useNightFont(active: boolean) {
  useEffect(() => {
    if (!active || fontAdded || !WEB || typeof document === "undefined") return;
    fontAdded = true;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@500;700;900&family=Nunito:wght@600;700;800;900&display=swap";
    document.head.appendChild(link);
    const style = document.createElement("style");
    style.textContent = '#lango-night, #lango-night * { font-family: "Nunito", "Noto Sans TC", sans-serif !important; }';
    document.head.appendChild(style);
  }, [active]);
}

// Where the stars are, in percent of the page, and how big and bright.
const STARS = Array.from({ length: 34 }, (_, i) => ({
  left: (i * 61.8) % 100,
  top: (i * 37.3 + 4) % 82,
  size: 1.5 + ((i * 7) % 5) * 0.5,
  opacity: 0.25 + ((i * 11) % 6) * 0.1,
}));

export function NightSky() {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: "#1B1B49", overflow: "hidden" }, css({ backgroundImage: SKY })]} pointerEvents="none" testID="join-backdrop">
      {STARS.map((star, i) => (
        <View key={i} style={{ position: "absolute", left: `${star.left}%`, top: `${star.top}%`, width: star.size, height: star.size, borderRadius: star.size, backgroundColor: "#FFFFFF", opacity: star.opacity }} />
      ))}
    </View>
  );
}

// The student's round face: the same colour and letters as in the big screen's waiting room.
export function Avatar({ name, size, dot }: { name: string; size: number; dot?: boolean }) {
  const hue = studentHue(name);
  const mark = size * 0.23;
  return (
    <View
      accessible={false}
      style={[
        kit.avatar,
        { width: size, height: size, borderRadius: size / 2, borderWidth: Math.max(2, Math.round(size * 0.035)), backgroundColor: `hsl(${hue}, 62%, 46%)`, borderColor: dot ? "#2DD4BF" : "#FFFFFF" },
        css({ backgroundImage: `linear-gradient(145deg, hsl(${hue}, 80%, 84%) 0%, hsl(${hue}, 68%, 60%) 42%, hsl(${(hue + 34) % 360}, 66%, 48%) 100%)` }),
      ]}
    >
      <Text style={[kit.avatarText, { fontSize: Math.round(size * 0.35), lineHeight: Math.round(size * 0.46) }, css({ textShadow: "0 1px 4px rgba(20,10,50,0.55)" })]}>{studentInitials(name)}</Text>
      {dot && <View style={[kit.dot, { width: mark, height: mark, borderRadius: mark / 2 }]} />}
    </View>
  );
}

// The page: the "You: name" strip at the top, in the flow, so nothing sits under it; the content
// scrolls below it and never runs off the screen. `dock` is the round button under it (Overlays.tsx):
// in the flow while there is something to answer, so it never covers an answer; floating over the
// waiting and watch cards, which leave `reserveBottom` for it. `cueBelow`: an answer may be under the
// edge of a small phone, so a round arrow says there is more and goes there. `screenKey`: a new one starts at the top.
export function Page({ name, offline, children, overlay, night = false, footer, dock, screenKey = "", cueBelow, top, reserveBottom = 0 }: { name?: string; offline?: boolean; children: ReactNode; overlay?: ReactNode; night?: boolean; footer?: ReactNode; dock?: ReactNode; screenKey?: string; cueBelow?: boolean; top?: boolean; reserveBottom?: number }) {
  return (
    <NightContext.Provider value={night}>
      <PageBody {...{ name, offline, overlay, night, footer, dock, screenKey, cueBelow, top, reserveBottom }}>{children}</PageBody>
    </NightContext.Provider>
  );
}

function PageBody({ name, offline, children, overlay, night, footer, dock, screenKey, cueBelow, top, reserveBottom }: { name?: string; offline?: boolean; children: ReactNode; overlay?: ReactNode; night: boolean; footer?: ReactNode; dock?: ReactNode; screenKey: string; cueBelow?: boolean; top?: boolean; reserveBottom: number }) {
  const { s, tokens } = useStyles();
  const { t } = useI18n();
  const scroll = useRef<ScrollView>(null);
  const [view, setView] = useState({ height: 0, content: 0, y: 0 });
  const measure = (next: Partial<typeof view>) => setView((prev) => ({ ...prev, ...next }));
  const below = !!cueBelow && view.height > 0 && view.content - view.height - view.y > 36;
  useEffect(() => scroll.current?.scrollTo({ y: 0, animated: false }), [screenKey]);
  useNightFont(night);
  return (
    <View style={[s.page, night && { backgroundColor: "#171A44" }]} nativeID={night ? "lango-night" : undefined}>
      {night && <NightSky />}
      {!!name && (
        <View style={[s.strip, css({ paddingTop: "max(8px, env(safe-area-inset-top))" })]} accessibilityRole="summary">
          <Avatar name={name} size={Math.round(tokens.font.body * 1.7)} />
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
      <View style={{ flex: 1 }}>
        <ScrollView
          ref={scroll}
          style={{ flex: 1 }}
          contentContainerStyle={[s.scroll, top && { justifyContent: "flex-start" }, reserveBottom > 0 && { paddingBottom: reserveBottom }]}
          keyboardShouldPersistTaps="handled"
          onLayout={(event) => measure({ height: event.nativeEvent.layout.height })}
          onContentSizeChange={(_, content) => measure({ content })}
          onScroll={(event) => measure({ y: event.nativeEvent.contentOffset.y })}
          scrollEventThrottle={100}
        >
          <View style={s.column}>{children}</View>
        </ScrollView>
        {below && (
          <Pressable onPress={() => scroll.current?.scrollToEnd({ animated: true })} style={[s.more, { width: tokens.minTouch, height: tokens.minTouch, borderRadius: tokens.minTouch / 2 }]} accessible={false} testID="more-below">
            <Text style={s.moreText}>▼</Text>
          </Pressable>
        )}
      </View>
      {dock}
      {footer}
      {overlay}
    </View>
  );
}

// What the screen is, straight on the page. `timed`: a screen that has a clock at times, so its words
// keep their place at the left whether the clock is there or not.
export function Heading({ children, note, timed, side }: { children: ReactNode; note?: string; timed?: boolean; side?: ReactNode }) {
  const { s } = useStyles();
  const clock = useClockSize();
  const middle = !timed && ({ textAlign: "center" } as const);
  return (
    <View style={[s.headingRow, timed ? { minHeight: clock } : { justifyContent: "center" }]}>
      <View style={[{ gap: 2 }, timed && { flex: 1 }]}>
        <Text style={[s.heading, middle]} accessibilityRole="header">
          {children}
        </Text>
        {!!note && <Text style={[s.headingNote, middle]}>{note}</Text>}
      </View>
      {side}
    </View>
  );
}

// Smaller on a short phone, where the answers need the room.
function useClockSize(): number {
  const { big } = useStyles();
  return useWindowDimensions().height < 720 ? 66 : big ? 92 : 84;
}

// The clock: a round face whose gold edge runs down with the time, red for the last seconds.
// `of` is what is being timed; the longest time seen for it is a full ring.
export function Clock({ seconds, urgent, of = "", label, testID }: { seconds: number; urgent?: boolean; of?: string | number; label?: string; testID?: string }) {
  const { tokens, big, adult } = useStyles();
  const full = useRef({ of, most: 0 });
  if (full.current.of !== of) full.current = { of, most: 0 };
  if (seconds > full.current.most) full.current.most = seconds;
  const share = !full.current.most ? 1 : seconds / full.current.most;
  const size = useClockSize();
  const edge = urgent ? tokens.color.wrong : big || adult ? tokens.color.primary : GOLD;
  return (
    <View
      style={[kit.clock, { width: size, height: size, borderRadius: size / 2, backgroundColor: edge }, css({ backgroundImage: `conic-gradient(${edge} ${Math.round(share * 360)}deg, rgba(150,130,190,0.45) 0deg)` })]}
      accessibilityLabel={label ?? `${seconds}`}
      testID={testID}
    >
      <View style={[kit.clockFace, { width: size - 18, height: size - 18, borderRadius: size / 2 }]}>
        <Text style={[kit.clockText, { fontSize: Math.round(size * 0.41), lineHeight: Math.round(size * 0.5), color: urgent ? tokens.color.wrong : tokens.color.ink }]}>{seconds}</Text>
      </View>
    </View>
  );
}

export const LETTERS = "ABCDEFGH";
// The answer's letter in a white circle, on the answer's own colour.
export function Letter({ index, size }: { index: number; size: number }) {
  return (
    <View style={[kit.letter, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[kit.letterText, { fontSize: Math.round(size * 0.58), lineHeight: Math.round(size * 0.74) }]}>{LETTERS[index] || index + 1}</Text>
    </View>
  );
}

// One answer said back to the student (the right one, or theirs): its letter, colour and words.
export function AnswerLine({ index, text }: { index: number; text: string }) {
  const { tokens } = useStyles();
  const color = tokens.options[index % tokens.options.length]!;
  return (
    <View style={[kit.answerLine, { backgroundColor: color.bg, borderRadius: tokens.radius.md }]}>
      <Letter index={index} size={Math.round(tokens.font.body * 1.8)} />
      <Text style={[kit.answerText, { color: color.fg, fontSize: tokens.font.body, lineHeight: Math.round(tokens.font.body * 1.35) }]}>{text}</Text>
    </View>
  );
}

export function Card({ children }: { children: ReactNode }) {
  const { s } = useStyles();
  return <View style={s.card}>{children}</View>;
}

// The card of the pages with one thing on them (join, waiting): no wider than a phone.
export function ClassCard({ children }: { children: ReactNode }) {
  const { s } = useStyles();
  return <View style={[s.card, { alignSelf: "center", width: "100%", maxWidth: 460, borderRadius: 28 }]}>{children}</View>;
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
export function Button({ label, onPress, disabled, testID, quiet, prominent }: { label: string; onPress: () => void; disabled?: boolean; testID?: string; quiet?: boolean; prominent?: boolean }) {
  const { s, tokens, big, adult } = useStyles();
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
        prominent && { borderRadius: 32, minHeight: Math.max(58, tokens.minTouch) },
        !quiet && !big && !adult && css({ backgroundImage: "linear-gradient(100deg, #A1268E, #743C9B)", boxShadow: "0 4px 0 #572467" }),
        disabled && s.disabled,
        pressed && s.pressed,
      ]}
    >
      <Text style={[s.buttonText, prominent && { fontSize: Math.max(tokens.font.body, 20) }, quiet && s.buttonQuietText]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, inputRef, invalid, ...input }: TextInputProps & { label: string; inputRef?: Ref<TextInput>; invalid?: boolean }) {
  const { s, tokens } = useStyles();
  const [focused, setFocused] = useState(false);
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        {...input}
        ref={inputRef}
        accessibilityLabel={label}
        placeholderTextColor={tokens.color.muted}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[s.input, { minHeight: Math.max(54, tokens.minTouch), fontWeight: "700" }, css({ outlineStyle: "none" }), focused && { borderColor: tokens.color.primary, borderWidth: 3 }, invalid && { borderColor: tokens.color.wrong }, input.style]}
      />
    </View>
  );
}

// The bar at the bottom of the phone: one line of what to do now ("Tap an answer above"). In the flow
// under the page, so nothing hides behind it.
export function HintBar({ hintKey }: { hintKey: string }) {
  const { t } = useI18n();
  // Room for the phone's home bar under the text (the page sits under the browser's bottom toolbar on iOS).
  return (
    <View style={[kit.bar, css({ paddingBottom: "max(12px, env(safe-area-inset-bottom))" })]}>
      <Text style={kit.barText} accessibilityLiveRegion="polite">
        {t(hintKey)}
      </Text>
    </View>
  );
}

// Grows into place when it first shows (the student's face, the result's mark); still under reduced motion.
export function Pop({ children }: { children: ReactNode }) {
  const grow = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let live = true;
    const play = (reduce: boolean) => {
      if (!live || reduce) return;
      grow.setValue(0.6);
      Animated.spring(grow, { toValue: 1, friction: 5, tension: 110, useNativeDriver: !WEB }).start();
    };
    AccessibilityInfo.isReduceMotionEnabled?.().then(play, () => play(false));
    return () => {
      live = false;
    };
  }, [grow]);
  return <Animated.View style={{ alignItems: "center", transform: [{ scale: grow }] }}>{children}</Animated.View>;
}

const kit = StyleSheet.create({
  avatar: { alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#FFFFFF", fontWeight: "900", textAlign: "center" },
  dot: { position: "absolute", right: "2%", bottom: "2%", backgroundColor: "#10B981", borderWidth: 2, borderColor: "#FFFFFF" },
  clock: { alignItems: "center", justifyContent: "center" },
  clockFace: { backgroundColor: CREAM, alignItems: "center", justifyContent: "center" },
  clockText: { fontWeight: "900", fontVariant: ["tabular-nums"], textAlign: "center" },
  letter: { backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  letterText: { color: "#2E1B4E", fontWeight: "900", textAlign: "center" },
  answerLine: { alignSelf: "stretch", flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, paddingHorizontal: 14 },
  answerText: { flex: 1, fontWeight: "900", ...BALANCED },
  bar: { minHeight: 56, justifyContent: "center", paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12, backgroundColor: "rgba(11,16,48,0.72)", borderTopWidth: 1, borderColor: "rgba(255,255,255,0.14)" },
  barText: { color: GOLD, fontSize: 20, fontWeight: "900", textAlign: "center" },
});

function makeStyles(t: Tokens, night: boolean) {
  const adult = isAdult(t);
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: t.color.page },
    strip: { backgroundColor: night ? "rgba(255,255,255,0.1)" : adult ? NAVY : t.color.primary, paddingHorizontal: t.space.md, paddingVertical: t.space.sm, minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: t.space.sm },
    stripText: { flexShrink: 1, color: "#FFFFFF", fontSize: t.font.body, fontWeight: "800" },
    banner: { backgroundColor: t.color.wrong, padding: t.space.sm },
    bannerText: { color: "#FFFFFF", fontSize: t.font.body, textAlign: "center", fontWeight: "600" },
    scroll: { flexGrow: 1, justifyContent: "center", padding: t.space.md },
    more: { position: "absolute", right: t.space.sm, bottom: t.space.sm, alignItems: "center", justifyContent: "center", backgroundColor: GOLD, borderWidth: 3, borderColor: "#FFFFFF", shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 6 },
    moreText: { color: adult ? NAVY : "#3A1450", fontSize: Math.round(t.minTouch * 0.4), fontWeight: "900" },
    column: { width: "100%", maxWidth: 560, alignSelf: "center", gap: t.space.md },
    headingRow: { flexDirection: "row", alignItems: "center", gap: t.space.md, minHeight: 44 },
    heading: { fontSize: t.font.title, lineHeight: Math.round(t.font.title * 1.3), fontWeight: "900", color: night ? "#FFFFFF" : t.color.ink, ...(adult ? SERIF : null) },
    headingNote: { fontSize: t.font.body, lineHeight: Math.round(t.font.body * 1.35), fontWeight: "700", color: night ? "#D9CFF2" : t.color.muted },
    card: {
      backgroundColor: t.color.surface,
      borderRadius: t.radius.lg,
      padding: t.space.lg,
      gap: t.space.md,
      borderWidth: night ? 0 : 1,
      borderColor: t.color.line,
      ...(night ? css({ boxShadow: "0 14px 34px rgba(6,6,30,0.38)" }) : null),
    },
    title: { fontSize: t.font.title, lineHeight: Math.round(t.font.title * 1.3), fontWeight: "900", color: t.color.ink, textAlign: "center", ...BALANCED, ...(adult ? SERIF : null) },
    body: { fontSize: t.font.body, lineHeight: Math.round(t.font.body * 1.45), fontWeight: night ? "700" : "400", textAlign: "center", ...BALANCED },
    button: { minHeight: Math.max(t.minTouch, night ? 54 : 0), borderRadius: night ? 999 : t.radius.md, backgroundColor: t.color.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: t.space.md, paddingVertical: t.space.xs },
    buttonText: { color: t.color.onPrimary, fontSize: t.font.body, fontWeight: "800", textAlign: "center" },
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
