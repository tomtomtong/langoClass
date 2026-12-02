// The old web host's look (public/host.html, style.css, host-lango3-theme.css), for the standard
// look of the React host. The old page lays every screen out on a 1920 x 1080 stage and scales the
// whole stage to fit the window (public/host.js HOST_STAGE_WIDTH); <Stage> does the same, so the
// sizes here are the old page's own pixel sizes. The elderly look keeps the plain screens in
// src/kit.tsx (docs/autoclass-lesson-rules.md).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Modal, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { QrCode, useI18n } from "@lango/ui";
import { formatRoomCode } from "@lango/core";
import { HOST_LOCALES, useHostSession } from "../HostSession.tsx";
import { useBackButton } from "../kit.tsx";
import { useJoinUrl } from "../useJoinUrl.ts";
import { Burst, Enter, Float, useSquash } from "./Impact.tsx";

export const STAGE_W = 1920;
export const STAGE_H = 1080;

export const BACKGROUNDS = {
  sky: require("../../assets/scene/sky.webp"),
  classroom: require("../../assets/scene/classroom.webp"),
  classroomBlur: require("../../assets/scene/classroom-blur.webp"),
};
export type Background = keyof typeof BACKGROUNDS;

export const ART = {
  road1: require("../../assets/stage/road-1.svg"),
  road2: require("../../assets/stage/road-2.svg"),
  star1: require("../../assets/stage/star-1.png"),
  star2: require("../../assets/stage/star-2.png"),
  sparkle: require("../../assets/stage/sparkle.png"),
  gift: require("../../assets/stage/gift.png"),
  tommyIdle: require("../../assets/stage/tommy-idle.webp"),
};

// Nunito, as on the old page (loaded in app/_layout.tsx).
const NUNITO: Record<number, string> = { 700: "Nunito_700Bold", 800: "Nunito_800ExtraBold", 900: "Nunito_900Black" };
// On the web it is the same Google Fonts Nunito as the old page (linked in app/_layout.tsx), with the
// weight set too so Chinese text, which Nunito has no letters for, is bold like the old page's.
const WEB_FONT = 'Nunito, "PingFang HK", "Microsoft JhengHei", ui-rounded, system-ui, sans-serif';
export function nunito(weight: 700 | 800 | 900): TextStyle {
  if (Platform.OS === "web") return { fontFamily: WEB_FONT, fontWeight: String(weight) as TextStyle["fontWeight"] };
  return { fontFamily: NUNITO[weight] };
}

export const C = {
  ink: "#344356",
  inkStrong: "#243041",
  title: "#1E2A38",
  primary: "#A1268E",
  primaryDeep: "#743C9B",
  magenta: "#B11980",
  orange: "#FF9F43",
  yellow: "#FECA57",
  teal: "#007F78",
  tealSoft: "#D8F7F2",
  line: "#C8D5E6",
  surface: "#FFFDF8",
};

export function T({ w = 900, size, color = C.ink, style, children, lines, ...rest }: { w?: 700 | 800 | 900; size: number; color?: string; style?: StyleProp<TextStyle>; children: ReactNode; lines?: number; testID?: string; accessibilityRole?: "header"; accessibilityLiveRegion?: "polite" }) {
  return (
    <Text {...rest} numberOfLines={lines} style={[nunito(w), { fontSize: size, color }, style]}>
      {children}
    </Text>
  );
}

// The 1920 x 1080 stage, scaled to fit and centred; the picture behind fills the whole window.
export function Stage({ background, children, onBack }: { background?: Background; children: ReactNode; onBack?: (() => void) | null }) {
  const { width, height } = useWindowDimensions();
  useBackButton(onBack);
  const scale = Math.min(width / STAGE_W, height / STAGE_H);
  return (
    <View style={s.window}>
      {background && <Image source={BACKGROUNDS[background]} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />}
      <View style={[s.stage, { left: (width - STAGE_W) / 2, top: (height - STAGE_H) / 2, transform: [{ scale }] }]}>{children}</View>
    </View>
  );
}

// The star and two sparkles bobbing over the class and course screens (.course-decor).
export function Decor() {
  return (
    <>
      <Float style={{ position: "absolute", top: 151, right: 192, width: 90, height: 90 }} delay={400}>
        <Image source={ART.star1} style={{ width: 90, height: 90 }} contentFit="contain" accessible={false} />
      </Float>
      <Float style={{ position: "absolute", top: 238, left: 154, width: 52, height: 52 }}>
        <Image source={ART.sparkle} style={{ width: 52, height: 52 }} contentFit="contain" accessible={false} />
      </Float>
      <Float style={{ position: "absolute", bottom: 194, right: 269, width: 48, height: 48 }} delay={1200}>
        <Image source={ART.sparkle} style={{ width: 48, height: 48 }} contentFit="contain" accessible={false} />
      </Float>
    </>
  );
}

// The arrow on the Back / Dashboard buttons (public/assets/class/arrow-left.svg).
export function Arrow({ size = 21, color = "#fff", flip }: { size?: number; color?: string; flip?: boolean }) {
  return (
    <Svg width={size} height={size * (13.41 / 17.41)} viewBox="0 0 17.4142 13.4142" style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      <Path
        fill={color}
        d="M1.41421 6.70711L0.707107 6L0 6.70711L0.707107 7.41421L1.41421 6.70711ZM16.4142 7.70711C16.9665 7.70711 17.4142 7.25939 17.4142 6.70711C17.4142 6.15482 16.9665 5.70711 16.4142 5.70711V6.70711V7.70711ZM7.41421 0.707107L6.70711 0L0.707107 6L1.41421 6.70711L2.12132 7.41421L8.12132 1.41421L7.41421 0.707107ZM1.41421 6.70711L0.707107 7.41421L6.70711 13.4142L7.41421 12.7071L8.12132 12L2.12132 6L1.41421 6.70711ZM1.41421 6.70711V7.70711H16.4142V6.70711V5.70711H1.41421V6.70711Z"
      />
    </Svg>
  );
}

type Tone = "purple" | "orange" | "ghost" | "gold";
const TONES: Record<Tone, { colors: [string, string]; horizontal: boolean; edge: string; depth: number; text: string; textShadow?: string; burst: string }> = {
  // .host-btn primary: linear-gradient(90deg, #a1268e, #743c9b) with an 8px purple edge.
  purple: { colors: ["#A1268E", "#743C9B"], horizontal: true, edge: "rgba(116,60,155,0.55)", depth: 8, text: "#FFFFFF", burst: "#E9B8FF" },
  // .course-pick-select: linear-gradient(#feca57, #ff9f43) with a 12px dark edge.
  orange: { colors: ["#FECA57", "#FF9F43"], horizontal: false, edge: "rgba(160,80,10,0.45)", depth: 10, text: "#FFFFFF", textShadow: "rgba(0,0,0,0.15)", burst: "#FFE08A" },
  // .class-back-btn: white with a purple ring.
  ghost: { colors: ["#FFFFFF", "#FFFFFF"], horizontal: true, edge: "rgba(52,67,86,0.16)", depth: 4, text: C.primary, burst: "#D9CCFF" },
  // .host-leaderboard__next: linear-gradient(#fdd889, #f9b545) on an amber edge, dark text.
  gold: { colors: ["#FDD889", "#F9B545"], horizontal: false, edge: "rgba(180,120,20,0.55)", depth: 8, text: C.ink, burst: "#FFF1B8" },
};

// The old host's raised pill buttons: a gradient face on a darker edge that sinks when pressed.
export function PillButton({
  label,
  onPress,
  tone = "purple",
  height = 62,
  size = 26,
  width,
  back,
  next,
  disabled,
  testID,
  preferred,
  style,
}: {
  label: string;
  onPress: () => void;
  tone?: Tone;
  height?: number;
  size?: number;
  width?: number | `${number}%`;
  back?: boolean;
  next?: boolean;
  disabled?: boolean;
  testID?: string;
  preferred?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const look = TONES[tone];
  const tv = preferred ? ({ hasTVPreferredFocus: true } as object) : {};
  const squash = useSquash();
  const [bursts, setBursts] = useState(0);
  const busy = useRef(false);
  // The burst plays first and the press lands a moment later, so the effect is seen even when the
  // press leaves the screen; a second tap in that moment is ignored.
  const fire = () => {
    if (busy.current) return;
    busy.current = true;
    setBursts((n) => n + 1);
    setTimeout(() => {
      busy.current = false;
      onPress();
    }, 170);
  };
  return (
    <Pressable
      {...tv}
      onPress={fire}
      onPressIn={squash.press}
      onPressOut={squash.release}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      testID={testID}
      style={[{ width, opacity: disabled ? 0.5 : 1 }, style]}
    >
      {({ pressed, focused }: any) => (
        <Animated.View style={squash.style}>
          <View style={[s.edge, { backgroundColor: look.edge, paddingBottom: pressed ? look.depth / 2 : look.depth, marginTop: pressed ? look.depth / 2 : 0 }, focused && s.focusRing]}>
            <LinearGradient
              colors={look.colors}
              start={look.horizontal ? { x: 0, y: 0.5 } : { x: 0.5, y: 0 }}
              end={look.horizontal ? { x: 1, y: 0.5 } : { x: 0.5, y: 1 }}
              style={[s.face, { minHeight: height }, tone === "ghost" ? s.ghostFace : s.shineFace]}
            >
              {back && (
                <LinearGradient colors={["#8B5CF6", "#6D28D9"]} style={s.arrowFace}>
                  <Arrow />
                </LinearGradient>
              )}
              <Text style={[nunito(900), s.label, { fontSize: size, color: look.text }, look.textShadow ? { textShadowColor: look.textShadow, textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 0 } : null]} numberOfLines={1}>
                {label}
              </Text>
              {next && <Arrow flip />}
            </LinearGradient>
          </View>
          <Burst bursts={bursts} color={look.burst} size={Math.max(160, height * 3)} />
        </Animated.View>
      )}
    </Pressable>
  );
}

// The frosted pill in the bottom-left corner that holds Back / Start (.course-toolbar, .waiting-footer-dock).
export function Dock({ children }: { children: ReactNode }) {
  return (
    <Enter style={s.dock} from={{ y: 22 }} delay={320} duration={500} ease="expo">
      {children}
    </Enter>
  );
}

// A big line in the middle: "Step 1 · Pick your class" over "Select level & Class".
export function StepTitle({ step, title, top = 203 }: { step?: string; title: string; top?: number }) {
  return (
    <Enter style={[s.stepTitle, { top }]} pointerEvents="none" from={{ y: -12 }} duration={500} ease="expo">
      {!!step && (
        <T w={800} size={45} color={C.title} style={s.glow}>
          {step}
        </T>
      )}
      <T size={75} color={C.title} style={[s.glow, { letterSpacing: -1.5, marginTop: 16 }]} accessibilityRole="header">
        {title}
      </T>
    </Enter>
  );
}

// The title in the top-left corner: "Waiting Room", "Continue journey".
export function CornerTitle({ children }: { children: string }) {
  return (
    <Enter style={s.cornerTitle} from={{ y: -12 }} duration={500} ease="expo" pointerEvents="none">
      <T size={64} color={C.ink} style={[s.glow, { letterSpacing: -1.28 }]} accessibilityRole="header">
        {children}
      </T>
    </Enter>
  );
}

// A small white chip at the top centre: "Logged in as ALEX", "Class 5A".
export function TopChip({ label, value }: { label: string; value: string }) {
  return (
    <Enter style={s.topChipRow} pointerEvents="none" from={{ y: -14, scale: 0.9 }} duration={420} ease="back">
      <View style={s.topChip}>
        <T w={800} size={14} color={C.ink}>
          {label}{" "}
        </T>
        <T size={14} color={C.primary}>
          {value}
        </T>
      </View>
    </Enter>
  );
}

// The dock in the top-right corner (.host-utility-dock): class, room code, who is online, and the
// Settings and Sound buttons.
export function UtilityBar({ className, roomCode, online, onSound, soundOff }: { className?: string; roomCode?: string; online?: { joined: number; total: number }; onSound?: () => void; soundOff?: boolean }) {
  const { t } = useI18n();
  // With nothing else in the dock the buttons carry their names, as on the old page.
  const named = !className && !roomCode && !online;
  const [settings, setSettings] = useState(false);
  const [qr, setQr] = useState(false);
  return (
    <Enter style={s.utility} from={{ y: -18, scale: 0.94 }} duration={420}>
      {!!className && (
        <View style={s.metaPill}>
          <T w={800} size={11} color="#7C3AED" style={{ letterSpacing: 1.5 }}>
            {t("course.classPrefix").toUpperCase()}
          </T>
          <T size={18} color={C.magenta}>
            {className}
          </T>
        </View>
      )}
      {!!roomCode && (
        <View style={s.metaPill}>
          <T w={800} size={11} color="#C2410C" style={{ letterSpacing: 1.5 }}>
            {t("waiting.roomCode").toUpperCase()}
          </T>
          <Pressable onPress={() => setQr(true)} accessibilityRole="button" accessibilityLabel={t("waiting.qrHint")} testID="room-code-pill">
            <LinearGradient colors={["#FFF7ED", "#FFEDD5"]} style={s.codeFace}>
              <T size={18} color={C.magenta} style={{ letterSpacing: 2 }}>
                {formatRoomCode(roomCode)}
              </T>
              <T w={800} size={9} color="#C2410C">
                {t("waiting.qrHint")}
              </T>
            </LinearGradient>
          </Pressable>
        </View>
      )}
      {!!online && (
        <View style={[s.metaPill, s.onlinePill]}>
          <T w={800} size={11} color="#0F766E" style={{ letterSpacing: 1.5 }}>
            {t("waiting.onlinePrefix").toUpperCase()}
          </T>
          <T size={18} color="#0EA5E9">
            {online.joined}/{online.total}
          </T>
        </View>
      )}
      <RoundButton colors={["#C4B5FD", "#8B5CF6"]} label={t("settings.btnLabel")} named={named} onPress={() => setSettings(true)} testID="settings">
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path
            fill="#fff"
            d="M19.4 13.1c.04-.36.06-.73.06-1.1s-.02-.74-.06-1.1l2.04-1.58a.5.5 0 0 0 .12-.64l-1.93-3.34a.5.5 0 0 0-.6-.22l-2.4.96a8.2 8.2 0 0 0-1.9-1.1l-.36-2.55A.5.5 0 0 0 13.87 2h-3.74a.5.5 0 0 0-.5.43l-.36 2.55c-.68.27-1.32.63-1.9 1.1l-2.4-.96a.5.5 0 0 0-.6.22L2.44 8.68a.5.5 0 0 0 .12.64L4.6 10.9c-.04.36-.06.73-.06 1.1s.02.74.06 1.1L2.56 14.68a.5.5 0 0 0-.12.64l1.93 3.34a.5.5 0 0 0 .6.22l2.4-.96c.58.47 1.22.83 1.9 1.1l.36 2.55a.5.5 0 0 0 .5.43h3.74a.5.5 0 0 0 .5-.43l.36-2.55c.68-.27 1.32-.63 1.9-1.1l2.4.96a.5.5 0 0 0 .6-.22l1.93-3.34a.5.5 0 0 0-.12-.64L19.4 13.1ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z"
          />
        </Svg>
      </RoundButton>
      {onSound && (
        <RoundButton colors={["#FECA57", "#FF9F43"]} label={t("sound.btnLabel")} named={named} onPress={onSound} testID="sound">
          <Svg width={22} height={18} viewBox="0 0 28 24">
            <Path fill="#fff" d="M2 9h5.2L15 3v18l-7.8-6H2z" />
            {soundOff ? (
              <Path fill="none" stroke="#fff" strokeWidth={2.8} strokeLinecap="round" d="M19 8l7 8M26 8l-7 8" />
            ) : (
              <Path fill="none" stroke="#fff" strokeWidth={2.8} strokeLinecap="round" d="M18 8.2c1.3 1.1 2 2.4 2 3.8s-.7 2.7-2 3.8M21.2 5.4c2.3 1.8 3.6 4.2 3.6 6.6s-1.3 4.8-3.6 6.6" />
            )}
          </Svg>
        </RoundButton>
      )}
      <SettingsSheet open={settings} onClose={() => setSettings(false)} />
      {!!roomCode && <QrSheet open={qr} roomCode={roomCode} onClose={() => setQr(false)} />}
    </Enter>
  );
}

function RoundButton({ colors, label, named, onPress, children, testID }: { colors: [string, string]; label: string; named?: boolean; onPress: () => void; children: ReactNode; testID?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} testID={testID}>
      {({ pressed }: any) => (
        <View style={[s.roundEdge, { paddingBottom: pressed ? 3 : 6, marginTop: pressed ? 3 : 0 }]}>
          <LinearGradient colors={colors} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={[s.round, named && s.roundNamed]}>
            <View style={s.roundInner}>{children}</View>
            {named && (
              <T size={16} color="#FFFFFF" style={{ textShadowColor: "rgba(15,23,42,0.22)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 }}>
                {label}
              </T>
            )}
          </LinearGradient>
        </View>
      )}
    </Pressable>
  );
}

// Settings: language, the elderly look, sign out (the old page's settings screen holds these too).
function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const { prefs, setPrefs, user, signOut } = useHostSession();
  return (
    <Sheet open={open} onClose={onClose} title={t("settings.title")}>
      <View style={s.sheetRow}>
        {HOST_LOCALES.map((item) => (
          <PillButton key={item.code} label={item.label} tone={prefs.locale === item.code ? "purple" : "ghost"} height={52} size={22} onPress={() => setPrefs({ locale: item.code })} testID={`lang-${item.code}`} />
        ))}
      </View>
      <PillButton label={`${prefs.elderly ? "☑" : "☐"} ${t("host.elderlyMode")}`} tone="ghost" height={56} size={24} onPress={() => setPrefs({ elderly: !prefs.elderly })} testID="elderly" />
      {user && (
        <PillButton
          label={t("common.logout")}
          tone="ghost"
          height={56}
          size={24}
          onPress={() => {
            onClose();
            void signOut();
          }}
          testID="logout"
        />
      )}
      <PillButton label={t("join.askClose")} onPress={onClose} height={56} size={24} testID="settings-close" />
    </Sheet>
  );
}

// The big QR code and room code, from the room code pill ("Tap for QR").
export function QrSheet({ open, roomCode, onClose }: { open: boolean; roomCode: string; onClose: () => void }) {
  const { t } = useI18n();
  const { api, origin } = useHostSession();
  const url = useJoinUrl(api, origin, open ? roomCode : "");
  return (
    <Sheet open={open} onClose={onClose} title={t("waiting.scanToJoin")}>
      <View style={{ alignItems: "center", gap: 16 }}>
        {!!url && <QrCode value={url} size={Platform.isTV ? 420 : 360} label={url} />}
        <T size={56} color="#EA580C" style={{ letterSpacing: 8 }}>
          {formatRoomCode(roomCode)}
        </T>
      </View>
      <PillButton label={t("join.askClose")} onPress={onClose} height={56} size={24} testID="qr-close" />
    </Sheet>
  );
}

// A dialog in the old host's style: a white card in a lilac frame.
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <View style={s.sheet} accessibilityViewIsModal>
          <T size={36} color={C.magenta}>
            {title}
          </T>
          {children}
        </View>
      </View>
    </Modal>
  );
}

// Uncle Tommy blinking and breathing (public/uncle-tommy-sprite.css: ten frames, 1.8 seconds).
export function TommySprite({ width, style }: { width: number; style?: StyleProp<ViewStyle> }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setFrame((f) => (f + 1) % 10), 180);
    return () => clearInterval(timer);
  }, []);
  const height = width * (812 / 476);
  return (
    <View style={[{ width, height, overflow: "hidden" }, style]} pointerEvents="none" accessible={false}>
      <Image source={ART.tommyIdle} style={{ position: "absolute", top: 0, left: -frame * width, width: width * 10, height }} contentFit="fill" />
    </View>
  );
}

export function Toast({ text, tone = "info" }: { text: string; tone?: "info" | "wrong" }) {
  if (!text) return null;
  return (
    <View style={s.toastRow} pointerEvents="none">
      <Enter key={text} from={{ y: -16, scale: 0.86 }} duration={420} ease="back" style={[s.toast, tone === "wrong" && { borderColor: "#B92D4F" }]}>
        <T w={800} size={22} color={tone === "wrong" ? "#B92D4F" : C.primary} accessibilityLiveRegion="polite">
          {text}
        </T>
      </Enter>
    </View>
  );
}

const SHADOW = { shadowColor: "#344356", shadowOpacity: 0.14, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 4 };

const s = StyleSheet.create({
  window: { flex: 1, backgroundColor: "#EAF1FF", overflow: "hidden" },
  stage: { position: "absolute", width: STAGE_W, height: STAGE_H },
  edge: { borderRadius: 999 },
  face: { borderRadius: 999, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 22 },
  shineFace: { borderWidth: 2, borderColor: "rgba(255,255,255,0.35)" },
  ghostFace: { borderWidth: 2, borderColor: C.primary, paddingLeft: 12 },
  arrowFace: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  label: { letterSpacing: 0.5, textAlign: "center" },
  focusRing: { outlineWidth: 4, outlineColor: "#2D73B5", outlineStyle: "solid" } as any,
  dock: {
    position: "absolute",
    left: 68,
    bottom: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 10,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.22)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.5)",
    shadowColor: "#0F172A",
    shadowOpacity: 0.16,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: 16 },
  },
  stepTitle: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  glow: { textShadowColor: "rgba(255,255,255,0.9)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 14 },
  cornerTitle: { position: "absolute", left: 68, top: 60 },
  topChipRow: { position: "absolute", top: 69, left: 0, right: 0, alignItems: "center" },
  topChip: { flexDirection: "row", alignItems: "center", backgroundColor: "#FFFFFF", borderRadius: 999, borderWidth: 1, borderColor: C.line, paddingVertical: 5, paddingHorizontal: 15, ...SHADOW },
  utility: {
    position: "absolute",
    top: 22,
    right: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255,253,248,0.94)",
    borderWidth: 1,
    borderColor: C.line,
    ...SHADOW,
  },
  metaPill: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 58, paddingHorizontal: 12, borderRadius: 999, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: C.line },
  onlinePill: { minHeight: 44, backgroundColor: C.tealSoft, borderColor: C.teal },
  codeFace: { borderRadius: 999, paddingHorizontal: 12, paddingTop: 6, paddingBottom: 5, alignItems: "center" },
  roundEdge: { borderRadius: 999, backgroundColor: "rgba(0,0,0,0.14)" },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "rgba(255,255,255,0.42)" },
  roundNamed: { width: "auto" as any, flexDirection: "row", gap: 8, paddingLeft: 5, paddingRight: 16 },
  roundInner: { width: 34, height: 34, borderRadius: 17, backgroundColor: "rgba(255,255,255,0.22)", alignItems: "center", justifyContent: "center" },
  backdrop: { flex: 1, backgroundColor: "rgba(15,39,58,0.72)", alignItems: "center", justifyContent: "center", padding: 24 },
  sheet: { width: "100%", maxWidth: 640, backgroundColor: "#FFFFFF", borderRadius: 48, borderWidth: 10, borderColor: "rgba(162,89,255,0.6)", padding: 32, gap: 18 },
  sheetRow: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  toastRow: { position: "absolute", top: 120, left: 0, right: 0, alignItems: "center" },
  toast: { backgroundColor: "rgba(255,253,248,0.96)", borderRadius: 999, borderWidth: 2, borderColor: C.primary, paddingHorizontal: 28, paddingVertical: 10, ...SHADOW },
});
