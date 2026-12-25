// Building blocks for the plain host screens (sign-in in the apps, pairing, writing) and what the
// exercises share. In the elderly look each one draws as that look's own (src/tabs/elderly.tsx).
// Big-screen first: an iPad in landscape, a TV, a classroom browser.
import type { ReactNode } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { Image } from "expo-image";
import { TOKENS, useI18n, useTokens, type Tokens } from "@lango/ui";
import { HOST_LOCALES, useHostSession } from "./HostSession.tsx";
import { Dialog, RoomTag } from "./elderlyRoom.tsx";
import { Big, Choice, E, ElderlyPage, H, P, Panel } from "./tabs/elderly.tsx";
import { TV_SAFE, useBackButton } from "./tv.ts";

// The old host's rainbow sky (public/assets/class/bg.jpg).
const SKY = require("../assets/scene/sky.webp");
// Rounded type like the old host's Nunito, where the system has it.
const FONT = Platform.select({ web: "Nunito, ui-rounded, system-ui, sans-serif", ios: "System", default: undefined });

// A lesson with a look of its own (paper collage) keeps it, also when the host is in the elderly look.
export function useElderly(): boolean {
  return useTokens() === TOKENS["hk-elderly"];
}

export function useStyles() {
  const tokens = useTokens();
  return { tokens, s: makeStyles(tokens) };
}

type ScreenProps = { title: string; onBack?: () => void; children: ReactNode; footer?: ReactNode };

export function Screen(props: ScreenProps) {
  const { user } = useHostSession();
  if (useElderly()) return <ElderlyPage {...props} trailing={user ? <RoomTag settings /> : <HeaderTools />} />;
  return <PlainScreen {...props} />;
}

function PlainScreen({ title, onBack, children, footer }: ScreenProps) {
  const { s } = useStyles();
  const { t } = useI18n();
  useBackButton(onBack);
  return (
    <View style={[s.page, TV_SAFE]}>
      <Image source={SKY} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} accessibilityIgnoresInvertColors pointerEvents="none" />
      <View style={s.header}>
        {onBack ? <Chip label={`‹ ${t("common.back")}`} onPress={onBack} testID="back" /> : <View />}
        <HeaderTools />
      </View>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.column}>
          {/* On the picture the title sits on a frosted label so it stays readable;
              the cards below are solid. */}
          <View style={s.titlePanel}>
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
      {/* The elderly look draws its own tick on what is chosen. */}
      <Chip label={prefs.elderly ? t("host.elderlyMode") : `☐ ${t("host.elderlyMode")}`} active={prefs.elderly} onPress={() => setPrefs({ elderly: !prefs.elderly })} testID="elderly" />
      {user && <Chip label={t("common.logout")} onPress={() => void signOut()} testID="logout" />}
    </View>
  );
}

export function Chip({ label, onPress, active, testID }: { label: string; onPress: () => void; active?: boolean; testID?: string }) {
  const { s } = useStyles();
  if (useElderly()) return <Choice label={label} on={!!active} onPress={onPress} testID={testID} small />;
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

export function Card({ children }: { children: ReactNode }) {
  const { s } = useStyles();
  if (useElderly()) return <Panel>{children}</Panel>;
  return <View style={s.card}>{children}</View>;
}

export function Heading({ children }: { children: ReactNode }) {
  const { s } = useStyles();
  if (useElderly()) return <H>{children}</H>;
  return <Text style={s.heading}>{children}</Text>;
}

export function Body({ children, tone = "ink", live }: { children: ReactNode; tone?: "ink" | "muted" | "correct" | "wrong"; live?: boolean }) {
  const { s, tokens } = useStyles();
  if (useElderly())
    return (
      <P color={{ ink: E.ink, muted: E.soft, correct: E.good, wrong: E.wrong }[tone]} live={live}>
        {children}
      </P>
    );
  return <Text style={[s.body, { color: tokens.color[tone] }]} accessibilityLiveRegion={live ? "polite" : undefined}>{children}</Text>;
}

// `back` and `next`: which way it goes, shown as an arrow; `preferred`: the button a TV remote starts
// on when the screen opens.
export function Button({ label, onPress, disabled, quiet, back, next, testID, preferred }: { label: string; onPress: () => void; disabled?: boolean; quiet?: boolean; back?: boolean; next?: boolean; testID?: string; preferred?: boolean }) {
  const { s } = useStyles();
  if (useElderly()) return <Big label={label} onPress={onPress} disabled={disabled} quiet={quiet} back={back} still={!next} preferred={preferred} testID={testID} />;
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
      <Text style={[s.buttonText, quiet && s.buttonQuietText]}>
        {back ? "‹ " : ""}
        {label}
        {next ? " ›" : ""}
      </Text>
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
  if (useElderly())
    return (
      <Dialog open={open} onClose={onCancel}>
        <H>{title}</H>
        <P>{body}</P>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, paddingTop: 8 }}>
          <Big label={cancelLabel} onPress={onCancel} quiet preferred testID="confirm-cancel" style={{ flexGrow: 1, flexBasis: 220 }} />
          <Big label={confirmLabel} onPress={onConfirm} stop testID="confirm-ok" style={{ flexGrow: 1, flexBasis: 220 }} />
        </View>
      </Dialog>
    );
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
    footer: { padding: t.space.lg, borderTopWidth: 1, borderTopColor: t.color.line, backgroundColor: "rgba(255,253,248,0.95)" },
    title: { fontFamily: FONT, fontSize: t.font.display * 0.8, fontWeight: "900", color: t.color.ink },
    heading: { fontFamily: FONT, fontSize: t.font.title, fontWeight: "800", color: t.color.ink },
    body: { fontFamily: FONT, fontSize: t.font.body, lineHeight: Math.round(t.font.body * 1.4) },
    label: { fontFamily: FONT, fontSize: t.font.body, fontWeight: "700", color: t.color.ink },
    input: { minHeight: t.minTouch, borderWidth: 2, borderColor: t.color.line, borderRadius: t.radius.md, paddingHorizontal: t.space.md, fontSize: t.font.body, color: t.color.ink, backgroundColor: t.color.surface },
    // At least the look's touch size.
    chip: { minHeight: t.minTouch, paddingHorizontal: t.space.md, borderRadius: 999, borderWidth: 2, borderColor: t.color.line, backgroundColor: t.color.surface, justifyContent: "center", ...SHADOW_SMALL },
    chipActive: { borderColor: t.color.primary, backgroundColor: t.color.primary },
    chipText: { fontFamily: FONT, fontSize: Math.max(15, Math.round(t.font.body * 0.8)), fontWeight: "700", color: t.color.ink },
    chipTextActive: { color: t.color.onPrimary },
    // The old host's cards: well rounded, a soft shadow, a white rim.
    card: { backgroundColor: t.color.surface, borderRadius: 32, borderWidth: 2, borderColor: "rgba(255,255,255,0.9)", padding: t.space.lg, gap: t.space.sm, minHeight: t.minTouch, ...SHADOW },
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
