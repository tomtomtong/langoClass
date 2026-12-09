// Building blocks for the host screens, sized from the theme tokens (the
// elderly look gets bigger type and 64pt targets). Big-screen first: an iPad
// in landscape, a TV, a classroom browser.
import { useEffect, useRef, type ReactNode } from "react";
import * as RN from "react-native";
import { BackHandler, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type TextInputProps } from "react-native";
import { Image } from "expo-image";
import { useI18n, useTokens, type Tokens } from "@lango/ui";
import { HOST_LOCALES, useHostSession } from "./HostSession.tsx";

// The old host's pictures (public/assets/class/bg.jpg, public/assets/course/courseBG.png): the
// rainbow sky behind the class and section lists, the classroom behind the waiting room, the
// courses and the exercises. The elderly look keeps its plain light-blue page.
export type Scene = "sky" | "classroom";
const SCENES = {
  sky: require("../assets/scene/sky.webp"),
  classroom: require("../assets/scene/classroom.webp"),
};
// Rounded type like the old host's Nunito, where the system has it.
const FONT = Platform.select({ web: "Nunito, ui-rounded, system-ui, sans-serif", ios: "System", default: undefined });

export function useScene(scene: Scene | undefined): Scene | null {
  const { prefs } = useHostSession();
  return scene && !prefs.elderly ? scene : null;
}

export function SceneBackground({ scene }: { scene: Scene | null }) {
  if (!scene) return null;
  return <Image source={SCENES[scene]} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} accessibilityIgnoresInvertColors pointerEvents="none" />;
}

// A TV keeps its picture inside a safe border (overscan): about 5% on each side.
export const TV_SAFE = Platform.isTV ? { paddingHorizontal: "5%" as const, paddingVertical: "3%" as const } : null;

// The remote's Back (Android TV) or Menu (Apple TV) button, and Android's own Back, on a screen
// that has somewhere to go back to: `onBack` runs instead of leaving the app. On the Apple TV
// the Menu button is only taken while such a screen is open, so on the first screen it still
// goes home, as Apple requires.
export function useBackButton(onBack: (() => void) | undefined | null) {
  const latest = useRef(onBack);
  latest.current = onBack;
  const active = !!onBack;
  useEffect(() => {
    // The web has no hardware back button (react-native-web's BackHandler only warns).
    if (!active || Platform.OS === "web") return;
    const tv = (RN as any).TVEventControl;
    tv?.enableTVMenuKey?.();
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      latest.current?.();
      return true;
    });
    return () => {
      sub.remove();
      tv?.disableTVMenuKey?.();
    };
  }, [active]);
}

export function useStyles() {
  const tokens = useTokens();
  return { tokens, s: makeStyles(tokens) };
}

// Cards per row for the width: one on a phone, up to four on a TV.
export function useColumns(min = 280): number {
  const { width } = useWindowDimensions();
  return Math.max(1, Math.min(4, Math.floor((Math.min(width, 1400) - 48) / min)));
}

export function Screen({ title, kicker, onBack, children, footer, wide, scene = "sky" }: { title: string; kicker?: string; onBack?: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean; scene?: Scene }) {
  const { s } = useStyles();
  const { t } = useI18n();
  const shown = useScene(scene);
  useBackButton(onBack);
  return (
    <View style={[s.page, TV_SAFE]}>
      <SceneBackground scene={shown} />
      <View style={s.header}>
        {onBack ? <Chip label={`‹ ${t("common.back")}`} onPress={onBack} testID="back" /> : <View />}
        <HeaderTools />
      </View>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={[s.column, wide && s.columnWide]}>
          {/* On a picture the title sits on a frosted label so it stays readable;
              the cards below are solid. */}
          <View style={shown ? s.titlePanel : null}>
            {!!kicker && <Text style={s.kicker}>{kicker}</Text>}
            <Text style={s.title} accessibilityRole="header">
              {title}
            </Text>
          </View>
          {children}
        </View>
      </ScrollView>
      {footer && <View style={s.footer}>{footer}</View>}
    </View>
  );
}

// Language, elderly look, and who is signed in.
function HeaderTools() {
  const { s } = useStyles();
  const { t } = useI18n();
  const { prefs, setPrefs, user, signOut } = useHostSession();
  return (
    <View style={s.tools}>
      {HOST_LOCALES.map((item) => (
        <Chip key={item.code} label={item.label} active={prefs.locale === item.code} onPress={() => setPrefs({ locale: item.code })} testID={`lang-${item.code}`} />
      ))}
      <Chip label={`${prefs.elderly ? "☑" : "☐"} ${t("host.elderlyMode")}`} active={prefs.elderly} onPress={() => setPrefs({ elderly: !prefs.elderly })} testID="elderly" />
      {user && <Chip label={t("common.logout")} onPress={() => void signOut()} testID="logout" />}
    </View>
  );
}

export function Chip({ label, onPress, active, testID }: { label: string; onPress: () => void; active?: boolean; testID?: string }) {
  const { s } = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      testID={testID}
      style={({ pressed, focused }: any) => [s.chip, active && s.chipActive, (pressed || focused) && s.focus]}
    >
      <Text style={[s.chipText, active && s.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, onPress, disabled, testID, active }: { children: ReactNode; onPress?: () => void; disabled?: boolean; testID?: string; active?: boolean }) {
  const { s } = useStyles();
  if (!onPress) return <View style={[s.card, active && s.cardActive]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, selected: !!active }}
      testID={testID}
      style={({ pressed, focused }: any) => [s.card, active && s.cardActive, disabled && s.disabled, (pressed || focused) && s.focus]}
    >
      {children}
    </Pressable>
  );
}

export function Grid({ children, min }: { children: ReactNode; min?: number }) {
  const { s } = useStyles();
  const columns = useColumns(min);
  const items = Array.isArray(children) ? children.flat() : [children];
  return (
    <View style={s.grid}>
      {items.map((child, index) => (
        <View key={index} style={{ width: `${100 / columns}%`, padding: 8 }}>
          {child}
        </View>
      ))}
    </View>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  const { s } = useStyles();
  return <Text style={s.heading}>{children}</Text>;
}

export function Body({ children, tone = "ink", live }: { children: ReactNode; tone?: "ink" | "muted" | "correct" | "wrong"; live?: boolean }) {
  const { s, tokens } = useStyles();
  return <Text style={[s.body, { color: tokens.color[tone] }]} accessibilityLiveRegion={live ? "polite" : undefined}>{children}</Text>;
}

// `preferred`: the button a TV remote starts on when the screen opens.
export function Button({ label, onPress, disabled, quiet, testID, preferred }: { label: string; onPress: () => void; disabled?: boolean; quiet?: boolean; testID?: string; preferred?: boolean }) {
  const { s } = useStyles();
  const tv = preferred ? ({ hasTVPreferredFocus: true } as object) : {};
  return (
    <Pressable
      {...tv}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      testID={testID}
      style={({ pressed, focused }: any) => [s.button, quiet && s.buttonQuiet, disabled && s.disabled, (pressed || focused) && s.focus]}
    >
      <Text style={[s.buttonText, quiet && s.buttonQuietText]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, ...input }: TextInputProps & { label: string }) {
  const { s, tokens } = useStyles();
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={tokens.color.muted} style={s.input} {...input} />
    </View>
  );
}

export function Confirm({ open, title, body, confirmLabel, cancelLabel, onConfirm, onCancel }: { open: boolean; title: string; body: string; confirmLabel: string; cancelLabel: string; onConfirm: () => void; onCancel: () => void }) {
  const { s } = useStyles();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={s.backdrop}>
        <View style={s.dialog} accessibilityViewIsModal>
          <Text style={s.heading}>{title}</Text>
          <Body>{body}</Body>
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Button label={cancelLabel} onPress={onCancel} quiet testID="confirm-cancel" />
            </View>
            <View style={{ flex: 1 }}>
              <Button label={confirmLabel} onPress={onConfirm} testID="confirm-ok" />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const SHADOW = { shadowColor: "#344356", shadowOpacity: 0.14, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 4 };
const SHADOW_SMALL = { shadowColor: "#344356", shadowOpacity: 0.16, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 2 };

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: t.color.page, overflow: "hidden" },
    header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: t.space.sm, paddingHorizontal: t.space.lg, paddingTop: t.space.md, paddingBottom: t.space.sm },
    tools: { flexDirection: "row", flexWrap: "wrap", gap: t.space.sm, justifyContent: "flex-end", flexShrink: 1 },
    scroll: { flexGrow: 1, padding: t.space.lg },
    column: { width: "100%", maxWidth: 1100, alignSelf: "center", gap: t.space.md },
    titlePanel: { alignSelf: "flex-start", backgroundColor: "rgba(255,253,248,0.92)", borderRadius: 24, paddingHorizontal: t.space.lg, paddingVertical: t.space.sm, ...SHADOW_SMALL },
    columnWide: { maxWidth: 1400 },
    footer: { padding: t.space.lg, borderTopWidth: 1, borderTopColor: t.color.line, backgroundColor: "rgba(255,253,248,0.95)" },
    kicker: { fontFamily: FONT, fontSize: t.font.body, fontWeight: "800", color: t.color.muted },
    title: { fontFamily: FONT, fontSize: t.font.display * 0.8, fontWeight: "900", color: t.color.ink },
    heading: { fontFamily: FONT, fontSize: t.font.title, fontWeight: "800", color: t.color.ink },
    body: { fontFamily: FONT, fontSize: t.font.body, lineHeight: Math.round(t.font.body * 1.4) },
    label: { fontFamily: FONT, fontSize: t.font.body, fontWeight: "700", color: t.color.ink },
    input: { minHeight: t.minTouch, borderWidth: 2, borderColor: t.color.line, borderRadius: t.radius.md, paddingHorizontal: t.space.md, fontSize: t.font.body, color: t.color.ink, backgroundColor: t.color.surface },
    // At least the look's touch size: 48 in the standard look, 64 in the elderly look.
    chip: { minHeight: t.minTouch, paddingHorizontal: t.space.md, borderRadius: 999, borderWidth: 2, borderColor: t.color.line, backgroundColor: t.color.surface, justifyContent: "center", ...SHADOW_SMALL },
    chipActive: { borderColor: t.color.primary, backgroundColor: t.color.primary },
    chipText: { fontFamily: FONT, fontSize: Math.max(15, Math.round(t.font.body * 0.8)), fontWeight: "700", color: t.color.ink },
    chipTextActive: { color: t.color.onPrimary },
    // The old host's cards: well rounded, a soft shadow, a white rim.
    card: { backgroundColor: t.color.surface, borderRadius: 32, borderWidth: 2, borderColor: "rgba(255,255,255,0.9)", padding: t.space.lg, gap: t.space.sm, minHeight: t.minTouch, ...SHADOW },
    cardActive: { borderColor: t.color.primary, borderWidth: 3 },
    grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -8 },
    // The old host's raised pill buttons: a darker edge underneath, like a key you can press.
    button: { minHeight: t.minTouch, borderRadius: 999, backgroundColor: t.color.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: t.space.lg, borderBottomWidth: 5, borderBottomColor: "rgba(60,20,80,0.45)", ...SHADOW_SMALL },
    buttonQuiet: { backgroundColor: t.color.surface, borderWidth: 2, borderBottomWidth: 5, borderColor: t.color.primary },
    buttonText: { fontFamily: FONT, color: t.color.onPrimary, fontSize: t.font.body, fontWeight: "800" },
    buttonQuietText: { color: t.color.primary },
    disabled: { opacity: 0.45 },
    // Pressed, or focused by a TV remote or keyboard: a clear ring and a little lift.
    // On a TV, seen from across the room: a thicker ring, a bigger lift and a shadow.
    focus: Platform.isTV
      ? { borderColor: t.color.selection, borderWidth: 4, transform: [{ scale: 1.08 }], shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8 }
      : { borderColor: t.color.selection, transform: [{ scale: 1.02 }] },
    row: { flexDirection: "row", gap: t.space.md },
    backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", padding: t.space.lg },
    dialog: { width: "100%", maxWidth: 520, backgroundColor: t.color.surface, borderRadius: 32, padding: t.space.lg, gap: t.space.md },
  });
}
