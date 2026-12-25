// The old web host's look (public/host.html, style.css, host-lango3-theme.css), for the standard
// look of the React host. The old page lays every screen out on a 1920 x 1080 stage and scales the
// whole stage to fit the window (public/host.js HOST_STAGE_WIDTH); <Stage> does the same, so the
// sizes here are the old page's own pixel sizes. The elderly look keeps the plain screens in
// src/kit.tsx (docs/autoclass-lesson-rules.md).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { FocusPressable } from "../FocusPressable.tsx";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { QrCode, useI18n } from "@lango/ui";
import { formatRoomCode, lobbyRows } from "@lango/core";
import { useHostSession } from "../HostSession.tsx";
import { useBackButton } from "../kit.tsx";
import { useJoinUrl } from "../useJoinUrl.ts";
import { Burst, Enter, Float, Wedges, prefersReducedMotion, useImpactFrame, useSquash, type ImpactKind } from "./Impact.tsx";
import { nav } from "./Transition.tsx";
import { playEffect, setSound, useSound } from "../sound.ts";
import { web } from "./css.ts";

export const STAGE_W = 1920;
export const STAGE_H = 1080;

export const BACKGROUNDS = {
  sky: require("../../assets/scene/sky.webp"),
  classroom: require("../../assets/scene/classroom.webp"),
  classroomBlur: require("../../assets/scene/classroom-blur.webp"),
  login: require("../../assets/login/bg.webp"),
};
export type Background = keyof typeof BACKGROUNDS;

export const ART = {
  road1: require("../../assets/stage/road-1.svg"),
  road2: require("../../assets/stage/road-2.svg"),
  star1: require("../../assets/stage/star-1.svg"),
  star2: require("../../assets/stage/star-2.svg"),
  sparkle: require("../../assets/stage/sparkle.svg"),
  gift: require("../../assets/stage/gift.svg"),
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

// Narrower than this and standing up, the window is a phone held upright: the stage would be too
// small to use, so the host asks for it to be turned (phones upright are not supported; tablets are).
const PHONE_UPRIGHT_MAX_WIDTH = 600;

// The 1920 x 1080 stage, scaled to fit and centred; the picture behind fills the whole window.
// backdrop: drawn over the picture and under the stage, filling the window (the sign-in video).
export function Stage({ background, backdrop, children, onBack }: { background?: Background; backdrop?: ReactNode; children: ReactNode; onBack?: (() => void) | null }) {
  const { width, height } = useWindowDimensions();
  useBackButton(onBack);
  const scale = Math.min(width / STAGE_W, height / STAGE_H);
  const upright = height > width && width < PHONE_UPRIGHT_MAX_WIDTH;
  return (
    <View style={[s.window, NO_SCROLL]}>
      {background && <Image source={BACKGROUNDS[background]} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />}
      {backdrop}
      <View style={[s.stage, { left: (width - STAGE_W) / 2, top: (height - STAGE_H) / 2, transform: [{ scale }] }]} importantForAccessibility={upright ? "no-hide-descendants" : "auto"} aria-hidden={upright}>
        {children}
      </View>
      {upright && <TurnPhone />}
    </View>
  );
}

// "Turn your phone": covers the stage while a phone is held upright, and goes once it is turned.
function TurnPhone() {
  const { t } = useI18n();
  return (
    <View style={s.turn} accessibilityViewIsModal testID="turn-phone">
      <View style={s.turnCard}>
        <TurnIcon />
        <T size={30} color={C.title} style={{ textAlign: "center", lineHeight: 38 }} accessibilityRole="header">
          {t("host.turnTitle")}
        </T>
        <T w={700} size={19} color={C.ink} style={{ textAlign: "center", lineHeight: 28 }}>
          {t("host.turnBody")}
        </T>
      </View>
    </View>
  );
}

// The phone turns sideways along the arrow, holds, turns back, and goes again. The arrow fades
// while the phone is on its side. With reduce motion on, it stays still.
function TurnIcon() {
  const turn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const native = Platform.OS !== "web";
    const to = (value: number, duration: number) => Animated.timing(turn, { toValue: value, duration, easing: Easing.inOut(Easing.cubic), useNativeDriver: native });
    const loop = Animated.loop(Animated.sequence([Animated.delay(700), to(1, 800), Animated.delay(1000), to(0, 600)]));
    loop.start();
    return () => loop.stop();
  }, [turn]);
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "90deg"] });
  const arrow = turn.interpolate({ inputRange: [0, 1], outputRange: [1, 0.25] });
  return (
    <View style={{ width: 120, height: 120 }} accessible={false}>
      <Animated.View style={{ position: "absolute", top: 0, left: 0, opacity: arrow }}>
        <Svg width={120} height={120} viewBox="0 0 64 64" fill="none">
          <Path d="M48 30a14 14 0 0 1-6 22H24" stroke={C.orange} strokeWidth={3.5} strokeLinecap="round" />
          <Path d="M29 47l-5 5 5 5" stroke={C.orange} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Animated.View>
      {/* The phone's own box is centred on the phone (29,26), so it turns about its middle. */}
      <Animated.View style={{ position: "absolute", top: -11.25, left: -5.6, transform: [{ rotate }] }}>
        <Svg width={120} height={120} viewBox="-3 -6 64 64" fill="none">
          <Path d="M20 8h18a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4Z" stroke={C.primaryDeep} strokeWidth={3.5} strokeLinejoin="round" />
          <Path d="M26 38h6" stroke={C.primaryDeep} strokeWidth={3.5} strokeLinecap="round" />
        </Svg>
      </Animated.View>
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
// The old page's button faces and edges (host-lango3-theme.css .host-btn, .course-pick-select,
// .class-back-btn, .host-leaderboard__next), as CSS shadows on the web.
// The ink of the impact frame and the wedges (the burst outline, Impact.tsx).
const INK = "#2A1F5C";
const TONES: Record<Tone, { colors: [string, string]; horizontal: boolean; edge: string; depth: number; text: string; textShadow?: string; burst: string; shadow: string; pressedShadow: string }> = {
  purple: {
    colors: ["#A1268E", "#743C9B"],
    horizontal: true,
    edge: "rgba(116,60,155,0.55)",
    depth: 8,
    text: "#FFFFFF",
    burst: "#E9B8FF",
    shadow: "inset 0 -2px 0 rgba(0,0,0,0.12), inset 0 0 0 2px rgba(255,255,255,0.35), 0 8px 0 rgba(116,60,155,0.45), 0 12px 22px rgba(116,60,155,0.22)",
    pressedShadow: "inset 0 -2px 0 rgba(0,0,0,0.12), inset 0 0 0 2px rgba(255,255,255,0.35), 0 3px 0 rgba(116,60,155,0.45), 0 6px 12px rgba(116,60,155,0.22)",
  },
  orange: {
    colors: ["#FECA57", "#FF9F43"],
    horizontal: false,
    edge: "rgba(160,80,10,0.45)",
    depth: 10,
    text: "#FFFFFF",
    textShadow: "rgba(0,0,0,0.15)",
    burst: "#FFE08A",
    shadow: "inset 0 -2px 0 rgba(0,0,0,0.08), inset 0 0 0 2px rgba(255,255,255,0.42), 0 10px 0 rgba(160,80,10,0.45), 0 14px 22px rgba(255,159,67,0.28)",
    pressedShadow: "inset 0 -2px 0 rgba(0,0,0,0.08), inset 0 0 0 2px rgba(255,255,255,0.42), 0 4px 0 rgba(160,80,10,0.45), 0 6px 12px rgba(255,159,67,0.28)",
  },
  ghost: {
    colors: ["#FFFFFF", "#FFFFFF"],
    horizontal: true,
    edge: "rgba(52,67,86,0.16)",
    depth: 4,
    text: C.primary,
    burst: "#D9CCFF",
    shadow: "inset 0 0 0 2px #a1268e, 0 5px 10px rgba(52,67,86,0.16)",
    pressedShadow: "inset 0 0 0 2px #a1268e, 0 2px 5px rgba(52,67,86,0.16)",
  },
  gold: {
    colors: ["#FDD889", "#F9B545"],
    horizontal: false,
    edge: "rgba(180,120,20,0.55)",
    depth: 8,
    text: C.ink,
    burst: "#FFF1B8",
    shadow: "inset 0 -2px 0 rgba(0,0,0,0.08), inset 0 0 0 2px rgba(255,255,255,0.55), 0 8px 0 rgba(180,120,20,0.55), 0 12px 20px rgba(249,181,69,0.28)",
    pressedShadow: "inset 0 -2px 0 rgba(0,0,0,0.08), inset 0 0 0 2px rgba(255,255,255,0.55), 0 3px 0 rgba(180,120,20,0.55), 0 6px 12px rgba(249,181,69,0.28)",
  },
};
const WEB = Platform.OS === "web";

// The burst plays first and the press lands a moment later, so the effect is seen even when the
// press leaves the screen; a second tap in that moment is ignored.
// The hit: the burst and the impact frame play, the button tips over, and the press goes through
// once they have been seen.
function useFire(onPress: () => void, hit?: () => void) {
  const [bursts, setBursts] = useState(0);
  const busy = useRef(false);
  const fire = () => {
    if (busy.current) return;
    busy.current = true;
    setBursts((n) => n + 1);
    hit?.();
    setTimeout(() => {
      busy.current = false;
      onPress();
    }, 170);
  };
  return { bursts, fire };
}

// The old host's raised pill buttons (64 high: an icon face or arrow either side of the name, the
// name centred).
export function PillButton({
  label,
  onPress,
  tone = "purple",
  height = 64,
  size = 26,
  width,
  back,
  next,
  disabled,
  testID,
  preferred,
  style,
  balanced,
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
  // The exercise footers (host-leaderboard.css "button.host-buzzin-footer-btn" grid) keep a 36px
  // slot on both sides of the label, arrow or not, so the label sits in the middle.
  balanced?: boolean;
}) {
  const look = TONES[tone];
  const tv = preferred ? ({ hasTVPreferredFocus: true } as object) : {};
  // The white ghost buttons are the quiet ones: a small give and three corner wedges, no burst.
  const kind: ImpactKind = tone === "ghost" ? "secondary" : "primary";
  const squash = useSquash(kind);
  const frame = useImpactFrame();
  const { bursts, fire } = useFire(withSound(onPress, back, next), kind === "primary" ? () => (frame.flash(), squash.kick()) : undefined);
  const inv = frame.inverted;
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
          <View style={[s.edge, WEB ? { transform: [{ translateY: pressed ? look.depth / 2 : 0 }] } : { backgroundColor: look.edge, paddingBottom: pressed ? look.depth / 2 : look.depth, marginTop: pressed ? look.depth / 2 : 0 }, focused && s.focusRing]}>
            <LinearGradient
              colors={inv ? [INK, INK] : look.colors}
              start={look.horizontal ? { x: 0, y: 0.5 } : { x: 0.5, y: 0 }}
              end={look.horizontal ? { x: 1, y: 0.5 } : { x: 0.5, y: 1 }}
              style={[s.face, { minHeight: height }, WEB ? ({ boxShadow: pressed ? look.pressedShadow : look.shadow } as any) : tone === "ghost" ? s.ghostFace : s.shineFace]}
            >
              {/* The arrow slots only when there is an arrow, so a short button ("Cancel") keeps its label. */}
              {balanced && !back && <View style={s.slot} />}
              {back && (
              <View style={s.slot}>
                {(
                  <LinearGradient colors={["#8B5CF6", "#6D28D9"]} style={[s.arrowFace, WEB ? ({ boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.4), 0 2px 6px rgba(88,28,135,0.28)" } as any) : null]}>
                    <Arrow size={18} />
                  </LinearGradient>
                )}
              </View>
              )}
              <Text style={[nunito(900), s.label, { fontSize: size, color: inv ? "#FFFFFF" : look.text }, look.textShadow && !inv ? { textShadowColor: look.textShadow, textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 0 } : null]} numberOfLines={1}>
                {label}
              </Text>
              {next && <View style={[s.slot, { alignItems: "flex-end" }]}><Arrow size={22} flip color={tone === "ghost" || tone === "gold" ? look.text : "#fff"} /></View>}
              {balanced && !next && <View style={s.slot} />}
              <Wedges shown={pressed && !disabled && !inv} kind={kind} ink={tone === "purple" ? "#FFFFFF" : look.text} />
            </LinearGradient>
          </View>
          {kind === "primary" && <Burst bursts={bursts} color={look.burst} size={Math.max(160, height * 3)} />}
        </Animated.View>
      )}
    </Pressable>
  );
}

// Next and Back click like the old page's (host.js playPageNextSound, playPageBackSound).
function withSound(onPress: () => void, back?: boolean, next?: boolean) {
  return () => {
    if (next) playEffect("pageNext");
    else if (back) playEffect("pageBack");
    onPress();
  };
}

// The 3D purple and orange buttons on the quiz results (.host-mcq-result-footer .host-mcq-footer-btn).
const GAME = {
  purple: {
    colors: ["#D8B4FE", "#A855F7", "#9333EA", "#7E22CE"],
    locations: [0, 0.38, 0.72, 1],
    shadow: "inset 0 3px 0 rgba(255,255,255,0.38), inset 0 -5px 0 rgba(76,29,149,0.42), 0 10px 0 #5b21b6, 0 16px 26px rgba(88,28,135,0.38)",
    pressed: "inset 0 3px 0 rgba(255,255,255,0.38), inset 0 -5px 0 rgba(76,29,149,0.42), 0 4px 0 #5b21b6, 0 8px 14px rgba(88,28,135,0.38)",
    edge: "#5B21B6",
    text: "0 2px 0 rgba(76,29,149,0.45)",
  },
  orange: {
    colors: ["#FFE082", "#FFC947", "#FF9F43", "#F97316"],
    locations: [0, 0.4, 0.78, 1],
    shadow: "inset 0 4px 0 rgba(255,255,255,0.42), inset 0 -6px 0 rgba(234,88,12,0.38), 0 11px 0 #c2410c, 0 18px 30px rgba(249,115,22,0.42)",
    pressed: "inset 0 4px 0 rgba(255,255,255,0.42), inset 0 -6px 0 rgba(234,88,12,0.38), 0 4px 0 #c2410c, 0 8px 16px rgba(249,115,22,0.42)",
    edge: "#C2410C",
    text: "0 2px 0 rgba(194,65,12,0.4)",
  },
} as const;
export function GameButton({ tone, label, onPress, back, next, disabled, testID, preferred }: { tone: "purple" | "orange"; label: string; onPress: () => void; back?: boolean; next?: boolean; disabled?: boolean; testID?: string; preferred?: boolean }) {
  const look = GAME[tone];
  const tv = preferred ? ({ hasTVPreferredFocus: true } as object) : {};
  const squash = useSquash();
  const frame = useImpactFrame();
  const { bursts, fire } = useFire(withSound(onPress, back, next), () => (frame.flash(), squash.kick()));
  const inv = frame.inverted;
  return (
    <Pressable {...tv} onPress={fire} onPressIn={squash.press} onPressOut={squash.release} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} testID={testID} style={{ opacity: disabled ? 0.5 : tone === "orange" ? 0.95 : 1 }}>
      {({ pressed, focused }: any) => (
        <Animated.View style={squash.style}>
          <LinearGradient
            colors={inv ? [INK, INK] : (look.colors as unknown as [string, string, ...string[]])}
            locations={inv ? [0, 1] : (look.locations as unknown as [number, number, ...number[]])}
            style={[s.game, back ? { paddingLeft: 22, paddingRight: 41 } : { paddingLeft: 66, paddingRight: 22 }, { transform: [{ translateY: pressed ? 6 : 0 }] }, WEB ? ({ boxShadow: pressed ? look.pressed : look.shadow } as any) : { borderBottomWidth: 8, borderBottomColor: look.edge }, focused && s.focusRing]}
          >
            {back && (
              <LinearGradient colors={["#F3E8FF", "#C084FC", "#9333EA"]} locations={[0, 0.55, 1]} style={[s.gameFace, WEB ? ({ boxShadow: "inset 0 2px 0 rgba(255,255,255,0.55), inset 0 -3px 0 rgba(91,33,182,0.35), 0 4px 0 rgba(91,33,182,0.55)" } as any) : null]}>
                <Arrow size={22} />
              </LinearGradient>
            )}
            <Text style={[nunito(900), { fontSize: 28, color: "#FFFFFF", letterSpacing: 0.56 }, WEB ? ({ textShadow: look.text } as any) : null]} numberOfLines={1}>
              {label}
            </Text>
            {next && <Arrow size={22} flip />}
            <Wedges shown={pressed && !disabled && !inv} ink="#FFFFFF" />
          </LinearGradient>
          <Burst bursts={bursts} color={tone === "orange" ? "#FFE08A" : "#E9B8FF"} size={210} />
        </Animated.View>
      )}
    </Pressable>
  );
}

// The frosted pill in the bottom-left corner that holds Back / Start (.course-toolbar,
// .waiting-footer-dock, .host-mcq-footer).
export function Dock({ children, left = 36 }: { children: ReactNode; left?: number }) {
  if (!children) return null;
  return (
    <Enter style={[s.dock, { left }, WEB ? ({ boxShadow: "inset 0 0 0 1px rgba(116,60,155,0.08), 0 16px 32px rgba(15,23,42,0.16)", backdropFilter: "blur(16px)" } as any) : null]} from={{ y: 22 }} delay={320} duration={500} ease="expo">
      {children}
    </Enter>
  );
}

// The room bar on the exercise screens: room code, who is online, Settings and Sound.
export function RoomBar({ withClass }: { withClass?: boolean }) {
  const { room, classItem } = useHostSession();
  if (!room.roomId) return <UtilityBar />;
  const lobby = lobbyRows(classItem?.studentList || [], room.participants);
  return <UtilityBar className={withClass ? classItem?.name : undefined} roomCode={room.roomId} online={{ joined: lobby.rosterJoined, total: lobby.rosterTotal }} />;
}

// A big line in the middle: "Step 1 · Pick your class" over "Select level & Class".
export function StepTitle({ step, title, top = 172 }: { step?: string; title: string; top?: number }) {
  return (
    <Enter style={[s.stepTitle, { top }]} pointerEvents="none" from={{ y: -12 }} duration={500} ease="expo">
      {!!step && (
        <T w={800} size={45} color={C.title} style={[s.glow, { lineHeight: 50, textTransform: "capitalize" }]}>
          {step}
        </T>
      )}
      <T size={75} color={C.title} style={[s.glow, { letterSpacing: -1.5, marginTop: 16, lineHeight: 79 }]} accessibilityRole="header">
        {title}
      </T>
    </Enter>
  );
}

// The title in the top-left corner: "Waiting Room", "Continue journey".
// journey: the sections' smaller title (style.css .course-panel-header::before, 54px).
export function CornerTitle({ children, journey }: { children: string; journey?: boolean }) {
  return (
    <Enter style={[s.cornerTitle, journey && { left: 30, top: 30 }]} from={{ y: -12 }} duration={500} ease="expo" pointerEvents="none">
      <T size={journey ? 54 : 64} color={journey ? C.title : C.ink} style={[s.glow, journey ? { letterSpacing: 1.35, lineHeight: 60 } : { letterSpacing: -1.28, lineHeight: 61 }]} accessibilityRole="header">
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
// still: no entrance of its own (the tabs, where it stays put while the pages change).
export function UtilityBar({ className, roomCode, online, onSettings = false, still = false }: { className?: string; roomCode?: string; online?: { joined: number; total: number }; onSettings?: boolean; still?: boolean }) {
  const { t } = useI18n();
  // Without the room code the buttons carry their names, as on the old page. On Settings itself
  // the old dock drops the Settings button and keeps a plain round Sound button.
  const named = !roomCode && !online && !onSettings;
  const [qr, setQr] = useState(false);
  const [menu, setMenu] = useState(false);
  const sound = useSound();
  const soundOff = !sound.bgmOn && !sound.effectsOn;
  return (
    <Enter style={s.utility} from={{ y: -18, scale: 0.94 }} duration={420} still={still}>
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
          <FocusPressable onPress={() => setQr(true)} accessibilityRole="button" accessibilityLabel={t("waiting.qrHint")} testID="room-code-pill">
            <LinearGradient colors={["#FFF7ED", "#FFEDD5"]} style={s.codeFace}>
              <T size={18} color={C.magenta} style={{ letterSpacing: 2 }}>
                {formatRoomCode(roomCode)}
              </T>
              <T w={800} size={9} color="#C2410C">
                {t("waiting.qrHint")}
              </T>
            </LinearGradient>
          </FocusPressable>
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
      {!onSettings && (
      <RoundButton colors={["#C4B5FD", "#8B5CF6"]} label={t("settings.btnLabel")} named={named} onPress={() => nav.push("/settings")} testID="settings">
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path
            fill="#fff"
            d="M19.4 13.1c.04-.36.06-.73.06-1.1s-.02-.74-.06-1.1l2.04-1.58a.5.5 0 0 0 .12-.64l-1.93-3.34a.5.5 0 0 0-.6-.22l-2.4.96a8.2 8.2 0 0 0-1.9-1.1l-.36-2.55A.5.5 0 0 0 13.87 2h-3.74a.5.5 0 0 0-.5.43l-.36 2.55c-.68.27-1.32.63-1.9 1.1l-2.4-.96a.5.5 0 0 0-.6.22L2.44 8.68a.5.5 0 0 0 .12.64L4.6 10.9c-.04.36-.06.73-.06 1.1s.02.74.06 1.1L2.56 14.68a.5.5 0 0 0-.12.64l1.93 3.34a.5.5 0 0 0 .6.22l2.4-.96c.58.47 1.22.83 1.9 1.1l.36 2.55a.5.5 0 0 0 .5.43h3.74a.5.5 0 0 0 .5-.43l.36-2.55c.68-.27 1.32-.63 1.9-1.1l2.4.96a.5.5 0 0 0 .6-.22l1.93-3.34a.5.5 0 0 0-.12-.64L19.4 13.1ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z"
          />
        </Svg>
      </RoundButton>
      )}
      {(
        <RoundButton colors={["#FECA57", "#FF9F43"]} label={soundOff ? t("sound.settingsMuted") : t("sound.btnLabel")} named={named} onPress={() => setMenu((v) => !v)} testID="sound">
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
      {!!roomCode && <QrSheet open={qr} roomCode={roomCode} onClose={() => setQr(false)} />}
      {menu && <SoundMenu />}
    </Enter>
  );
}

function RoundButton({ colors, label, named, onPress, children, testID }: { colors: [string, string]; label: string; named?: boolean; onPress: () => void; children: ReactNode; testID?: string }) {
  return (
    <FocusPressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} testID={testID}>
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
    </FocusPressable>
  );
}

// The Sound menu under the Sound button (host.html #host-sound-menu): music and effects, each with
// its switch and volume.
function SoundMenu() {
  const { t } = useI18n();
  const sound = useSound();
  return (
    <View style={[s.soundMenu, web({ boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.7), 0 10px 28px rgba(0,0,0,0.16)" })]} accessibilityLabel={t("sound.settings")}>
      <SoundRow label={t("sound.bgm")} on={sound.bgmOn} volume={sound.bgmVolume} onToggle={() => setSound({ bgmOn: !sound.bgmOn })} onVolume={(v) => setSound({ bgmVolume: v })} testID="sound-bgm" />
      <SoundRow label={t("sound.effects")} on={sound.effectsOn} volume={sound.effectsVolume} onToggle={() => setSound({ effectsOn: !sound.effectsOn })} onVolume={(v) => setSound({ effectsVolume: v })} testID="sound-effects" />
    </View>
  );
}

function SoundRow({ label, on, volume, onToggle, onVolume, testID }: { label: string; on: boolean; volume: number; onToggle: () => void; onVolume: (v: number) => void; testID: string }) {
  const { t } = useI18n();
  const [width, setWidth] = useState(140);
  const set = (x: number) => onVolume(Math.round(Math.max(0, Math.min(1, x / width)) * 100));
  return (
    <View style={s.soundRow}>
      {/* .host-sound-menu-item (greyed while muted) with the red Muted / green On badge. */}
      <FocusPressable onPress={onToggle} accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }} testID={testID} style={[s.soundTop, s.soundItem, !on && s.soundItemMuted]}>
        <T w={700} size={15} color="#1F2937" style={{ flex: 1 }}>
          {label}
        </T>
        <LinearGradient colors={on ? ["#34D399", "#10B981"] : ["#F87171", "#EF4444"]} style={[s.soundState, web({ boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.45)" })]}>
          <T w={800} size={12} color="#FFFFFF">
            {on ? t("sound.on") : t("sound.muted")}
          </T>
        </LinearGradient>
      </FocusPressable>
      <View style={[s.soundTop, { paddingHorizontal: 10 }]}>
        <T w={700} size={12} color="#64748B" style={{ width: 58, textTransform: "uppercase", letterSpacing: 0.24 }} lines={1}>
          {t("sound.volume")}
        </T>
        <View
          style={s.slider}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width || 140)}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={(e) => set(e.nativeEvent.locationX)}
          onResponderMove={(e) => set(e.nativeEvent.locationX)}
          accessibilityRole="adjustable"
          accessibilityLabel={`${label} ${t("sound.volume")}`}
          accessibilityValue={{ min: 0, max: 100, now: volume }}
          accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
          onAccessibilityAction={(e) => onVolume(Math.max(0, Math.min(100, volume + (e.nativeEvent.actionName === "increment" ? 10 : -10))))}
        >
          <View style={s.sliderTrack} pointerEvents="none" />
          <View style={[s.sliderFill, { width: `${volume}%`, opacity: on ? 1 : 0.4 }]} pointerEvents="none" />
          <View style={[s.sliderKnob, { left: `${volume}%` }]} pointerEvents="none" />
        </View>
      </View>
    </View>
  );
}

// The big QR code and room code, from the room code pill ("Tap for QR").
export function QrSheet({ open, roomCode, onClose }: { open: boolean; roomCode: string; onClose: () => void }) {
  const { t } = useI18n();
  const { api, origin, prefs } = useHostSession();
  const url = useJoinUrl(api, origin, open ? roomCode : "", prefs.locale);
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

// "hidden" still lets a browser scroll the stage by itself, to bring a focused button into view.
const NO_SCROLL = web({ overflow: "clip" });

const s = StyleSheet.create({
  // .host-sound-menu: 248 wide with a purple edge, under the dock.
  soundMenu: { position: "absolute", top: 65, right: 0, width: 248, padding: 10, gap: 8, borderRadius: 18, borderWidth: 3, borderColor: "rgba(162,89,255,0.45)", backgroundColor: "rgba(255,255,255,0.96)", zIndex: 50 },
  soundRow: { borderRadius: 14, backgroundColor: "rgba(236,72,153,0.06)", padding: 4, gap: 6 },
  soundItem: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12 },
  soundItemMuted: { backgroundColor: "rgba(148,163,184,0.12)" },
  soundTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  soundState: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  slider: { flex: 1, height: 18, justifyContent: "center" },
  sliderTrack: { position: "absolute", left: 0, right: 0, height: 8, borderRadius: 4, backgroundColor: "#E2E8F0" },
  sliderFill: { position: "absolute", left: 0, height: 8, borderRadius: 4, backgroundColor: "#FF9F43" },
  sliderKnob: { position: "absolute", marginLeft: -9, width: 18, height: 18, borderRadius: 9, backgroundColor: "#FFFFFF", borderWidth: 3, borderColor: "#FF9F43" },
  window: { flex: 1, backgroundColor: "#EAF1FF", overflow: "hidden" },
  turn: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: "rgba(232,239,255,0.97)" },
  turnCard: { maxWidth: 420, alignItems: "center", gap: 16, padding: 32, borderRadius: 32, borderWidth: 3, borderColor: "rgba(162,89,255,0.3)", backgroundColor: "#FFFFFF" },
  stage: { position: "absolute", width: STAGE_W, height: STAGE_H },
  edge: { borderRadius: 999 },
  face: { borderRadius: 999, overflow: "hidden", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 16 },
  slot: { width: 36, alignItems: "flex-start", justifyContent: "center" },
  game: { height: 70, borderRadius: 999, flexDirection: "row", alignItems: "center", gap: 14, paddingTop: 4, paddingBottom: 2 },
  gameFace: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  shineFace: { borderWidth: 2, borderColor: "rgba(255,255,255,0.35)" },
  ghostFace: { borderWidth: 2, borderColor: C.primary, paddingLeft: 12 },
  arrowFace: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  label: { letterSpacing: 0.5, textAlign: "center" },
  focusRing: { outlineWidth: 4, outlineColor: "#2D73B5", outlineStyle: "solid" } as any,
  dock: {
    position: "absolute",
    left: 68,
    top: 966,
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
  cornerTitle: { position: "absolute", left: 36, top: 23 },
  topChipRow: { position: "absolute", top: 33, left: 0, right: 0, alignItems: "center" },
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

// The old countdown rings drain as the time runs out (style.css "::after" with --cd-p,
// lango-gsap.js startCountdownRing): a pale track sweeps clockwise over the gold band. Put it
// inside the ring with the ring's border width as `band`; the first number seen is the whole time.
// Web only, like the old page's mask; the app keeps the plain ring.
export function DrainRing({ seconds, band, track = "#F7E6BD" }: { seconds: number; band: number; track?: string }) {
  const total = useRef(Math.max(1, seconds));
  if (seconds > total.current) total.current = seconds;
  const changedAt = useRef(Date.now());
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    changedAt.current = Date.now();
  }, [seconds]);
  useEffect(() => {
    if (Platform.OS !== "web" || typeof requestAnimationFrame === "undefined") return;
    let frame = 0;
    const tick = () => {
      setNow(Date.now());
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  if (Platform.OS !== "web") return null;
  const smooth = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : Math.min(1, (now - changedAt.current) / 1000);
  const p = Math.max(0, Math.min(1, (seconds - smooth) / total.current));
  const mask = `radial-gradient(farthest-side, transparent calc(100% - ${band}px), #000 0)`;
  return (
    <View
      pointerEvents="none"
      style={[
        { position: "absolute", top: -band, left: -band, right: -band, bottom: -band, borderRadius: 9999 },
        web({ background: `conic-gradient(from 0deg, transparent ${p * 360}deg, ${track} 0)`, WebkitMask: mask, mask }),
      ]}
    />
  );
}
