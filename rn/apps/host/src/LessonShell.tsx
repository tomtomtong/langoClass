// The frame around an autoclass lesson on the big screen: the lesson's background fills the whole
// window, a slim bar on top (what is on, Settings, End lesson), the 16:9 stage as big as the room left
// allows, and one bar at the bottom for what the teacher needs now. The bars keep their height, so
// the stage never moves or gets covered when a question opens (docs/autoclass-lesson-rules.md).
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type LayoutChangeEvent } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";
import { Autoclass, widestStage } from "@lango/core";
import { TOKENS, useI18n, type Tokens } from "@lango/ui";
import { Chip, Confirm, useStyles } from "./kit.tsx";
import { Evening, useAdultLook } from "./AdultLesson.tsx";
import { Reveal } from "./motion.tsx";
import { nunito } from "./stage/kit.tsx";
import { web } from "./stage/css.ts";
import { Night } from "./stage/Night.tsx";
import { Lights } from "./stage/show.tsx";
import { RailButton } from "./SoloPhone.tsx";
import { phoneSizes, usePhoneScreen } from "./phone.ts";
import { TV_SAFE, useBackButton } from "./tv.ts";
import type { useLessonLook } from "./useLessonLook.ts";

type Look = ReturnType<typeof useLessonLook>;
const STAGE_RATIO = 16 / 9;

// The stage's own width, for what is drawn over the scene (results, a poll, Tommy's answer).
const StageWidth = createContext(0);
// A solo lesson on a phone on its side (src/SoloPhone.tsx): the room between its buttons, which what is drawn over the
// scene may fill. Null on every other screen.
const PhoneRoom = createContext<{ width: number; height: number } | null>(null);
export const usePhoneRoom = () => useContext(PhoneRoom);

// The look's tokens grown with the stage, as the scenes are, so a results page reads from the back of
// the room on a projector too; never smaller than the look's own sizes. `u` is 1% of the stage.
export function useStageTokens(): { tokens: Tokens; u: number } {
  const { tokens } = useStyles();
  const u = useContext(StageWidth) / 100;
  const phone = usePhoneRoom();
  const { font, space } = tokens;
  if (phone) {
    const z = phoneSizes(isElderly(tokens));
    return { u, tokens: { ...tokens, font: { body: z.text + 1, title: z.title - 2, display: z.title + 4 } } };
  }
  const grow = Math.max(1, (u * 100) / 1100);
  return {
    u,
    tokens: {
      ...tokens,
      font: { body: Math.max(font.body, Math.round(2.1 * u)), title: Math.max(font.title, Math.round(2.9 * u)), display: Math.max(font.display, Math.round(4 * u)) },
      space: { xs: space.xs * grow, sm: space.sm * grow, md: space.md * grow, lg: space.lg * grow, xl: space.xl * grow },
    },
  };
}

const ICONS = {
  pause: "M8 5v14M16 5v14",
  play: "M7 4.5v15l12-7.5z",
  skip: "M5 5l9 7-9 7zM18.5 5v14",
  close: "M6 6l12 12M18 6L6 18",
  settings: "M4 8h7M17 8h3M4 16h3M13 16h7",
  phone: "M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3zM11 18h2",
  talk: "M4 5h16v11h-9l-5 4v-4H4z",
  mic: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7",
  tap: "M9 12V5.5a1.8 1.8 0 0 1 3.6 0V11l5 1.2a2 2 0 0 1 1.5 2.3L18.4 19a2.5 2.5 0 0 1-2.4 2h-4.2a3 3 0 0 1-2.3-1.1L5.6 15a1.6 1.6 0 0 1 2.3-2.2L9 13.8z",
};
export type LessonIconName = keyof typeof ICONS;

export function LessonIcon({ name, size = 22, color }: { name: LessonIconName; size?: number; color: string }) {
  const solid = name === "play" || name === "skip";
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessible={false}>
      <Path d={ICONS[name]} stroke={color} strokeWidth={name === "pause" ? 3.6 : 2.2} strokeLinecap="round" strokeLinejoin="round" fill={solid ? color : "none"} />
      {name === "settings" && (
        <>
          <Circle cx={14} cy={8} r={2.6} stroke={color} strokeWidth={2.2} />
          <Circle cx={10} cy={16} r={2.6} stroke={color} strokeWidth={2.2} />
        </>
      )}
    </Svg>
  );
}

// The bottom bar is for the class as well (how many are in, the clock), so it grows on a projector.
export function useBarStyles() {
  const { tokens } = useStyles();
  const { width, height } = useWindowDimensions();
  return shellStyles(tokens, Math.max(1, Math.min(1.6, width / 1280, height / 800)));
}

// A pill with its name on it (an iPad has no hover to explain a bare icon).
export function LessonButton({ label, icon, onPress, main, disabled, wide, large, preferred, testID }: { label: string; icon?: LessonIconName; onPress(): void; main?: boolean; disabled?: boolean; wide?: boolean; large?: boolean; preferred?: boolean; testID?: string }) {
  const { tokens } = useStyles();
  const s = shellStyles(tokens);
  const color = buttonInk(tokens, main);
  const tv = preferred ? ({ hasTVPreferredFocus: true } as object) : {};
  return (
    <Pressable
      {...tv}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      testID={testID}
      style={({ pressed, focused }: any) => [s.pill, s.button, main && s.buttonMain, wide && s.buttonWide, large && s.buttonLarge, disabled && s.disabled, (pressed || focused) && s.focus, pressed && s.pressed]}
    >
      {main && isStandard(tokens) && <LinearGradient colors={["#FDD889", "#F9B545"]} style={[StyleSheet.absoluteFill, { borderRadius: 999 }]} pointerEvents="none" />}
      {icon && (
        <View>
          <LessonIcon name={icon} size={large ? 30 : undefined} color={color} />
        </View>
      )}
      <Text style={[s.buttonText, large && { fontSize: tokens.font.title }, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export function LessonShell({
  title,
  detail,
  note,
  look,
  origin,
  paper,
  scenery = null,
  onStop,
  stopBody,
  settings,
  bottom,
  phone,
  children,
}: {
  title: string;
  detail?: string;
  // Something waiting for the class (hands up), beside the title.
  note?: string;
  look: Look;
  origin: string;
  // The paper-collage look's own background, unless the teacher chose another.
  paper?: boolean;
  // Behind a page of the lesson's frame, over the whole window: the night sky of the waiting room before Start, the
  // stage lights for results, polls and Tommy's answers (stage/LessonPages.tsx). A scene keeps the lesson's background.
  scenery?: Scenery;
  // Asks first, then ends the lesson; left out once it has ended.
  onStop?(): void;
  // What happens then, when it is not the waiting room again.
  stopBody?: string;
  settings?: ReactNode;
  bottom: ReactNode;
  // On a phone on its side: the buttons that stand left and right of the stage. `bottom` is then one line of words.
  phone?: { left: ReactNode; right: ReactNode } | null;
  children: ReactNode;
}) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = useBarStyles();
  const [confirm, setConfirm] = useState(false);
  const [open, setOpen] = useState(false);
  const [room, setRoom] = useState({ width: 0, height: 0 });
  // The remote's Back or Menu button asks first, like End lesson: it never ends the lesson at once.
  useBackButton(onStop ? () => setConfirm(true) : null);
  const screen = useWindowDimensions().width;
  // On a phone the elderly look's larger buttons leave the title no room, so it goes under them.
  const under = isElderly(tokens) && screen < 600;
  // An adult lesson's own background is its cream page, until the teacher picks another.
  const adult = useAdultLook();
  const stageW = Math.floor(Math.min(room.width, room.height * STAGE_RATIO));
  const measure = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setRoom((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
  };
  const z = phoneSizes(isElderly(tokens));
  return (
    <View style={[s.page, { backgroundColor: (adult && !look.background.id ? "" : look.background.color) || tokens.color.page }]}>
      <LessonBackground look={look} origin={origin} paper={paper} />
      <SceneryLayer scenery={scenery} adult={adult} />
      {phone ? (
        <View style={s.phone}>
          <View style={{ width: z.rail, gap: 6 }}>
            {onStop && <RailButton icon="close" label={t("host.autoclassEnd")} onPress={() => setConfirm(true)} testID="stop" />}
            {settings && <RailButton icon="settings" label={t("settings.btnLabel")} onPress={() => setOpen(true)} testID="lesson-settings" />}
            <View style={s.phoneScene}>
              <Text style={{ fontSize: z.note, fontWeight: "700", color: scenery ? "#FFFFFF" : tokens.color.ink, textAlign: "center" }} numberOfLines={2}>
                {detail}
              </Text>
            </View>
            {phone.left}
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
            <View style={s.phoneRoom} onLayout={measure} testID="lesson-stage">
              {room.width > 0 && (
                <PhoneRoom.Provider value={room}>
                  <StageWidth.Provider value={widestStage(room).width}>{children}</StageWidth.Provider>
                </PhoneRoom.Provider>
              )}
            </View>
            {/* It keeps its height with nothing to say, so the stage never moves. */}
            {bottom !== null && <View style={{ height: isElderly(tokens) ? 58 : 46, alignItems: "center", justifyContent: "center" }}>{bottom}</View>}
          </View>
          <View style={{ width: z.rail, gap: 6, justifyContent: "space-between" }}>{phone.right}</View>
        </View>
      ) : (
        <View style={[s.safe, TV_SAFE]}>
          <View style={[s.top, under && s.topPhone]}>
            <View style={[s.topLeft, under && s.topLeftPhone]}>
              <View style={[s.pill, s.titlePill]}>
                <Text style={s.title} numberOfLines={1} accessibilityRole="header">
                  {title}
                </Text>
                {!!detail && (
                  <Text style={s.detail} numberOfLines={1}>
                    {detail}
                  </Text>
                )}
              </View>
              {!!note && (
                <View style={[s.pill, s.notePill]}>
                  <Text style={s.note} numberOfLines={1} accessibilityLiveRegion="polite" testID="lesson-hands">
                    {note}
                  </Text>
                </View>
              )}
            </View>
            <View style={s.topRight}>
              {settings && <LessonButton icon="settings" label={t("settings.btnLabel")} onPress={() => setOpen(true)} testID="lesson-settings" />}
              {onStop && <LessonButton label={t("host.autoclassEnd")} onPress={() => setConfirm(true)} testID="stop" />}
            </View>
          </View>
          <View style={[s.room, s.center]} onLayout={measure}>
            {stageW > 0 && (
              <View style={[s.stage, { width: stageW, height: Math.floor(stageW / STAGE_RATIO) }]} testID="lesson-stage">
                <StageWidth.Provider value={stageW}>{children}</StageWidth.Provider>
              </View>
            )}
          </View>
          <View style={s.bottom}>{bottom}</View>
        </View>
      )}
      {settings && (
        <SettingsPanel open={open} onClose={() => setOpen(false)}>
          {settings}
        </SettingsPanel>
      )}
      <Confirm
        open={confirm}
        title={t("host.autoclassEndTitle")}
        body={stopBody || t("host.stopBody")}
        confirmLabel={t("host.autoclassEnd")}
        cancelLabel={t("host.stay")}
        onConfirm={() => {
          setConfirm(false);
          onStop?.();
        }}
        onCancel={() => setConfirm(false)}
      />
    </View>
  );
}

export type Scenery = "night" | "lights" | null;
// It fades in and out, so the last one stays while it goes.
function SceneryLayer({ scenery, adult }: { scenery: Scenery; adult: boolean }) {
  const [last, setLast] = useState<Scenery>(scenery);
  const [on, setOn] = useState(!!scenery);
  useEffect(() => {
    if (scenery) setLast(scenery);
    setOn(!!scenery);
  }, [scenery]);
  const shown = scenery || last;
  if (!shown) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Reveal shown={on} rise={0} style={StyleSheet.absoluteFill}>
        {adult ? <Evening /> : shown === "night" ? <Night /> : <Lights />}
      </Reveal>
    </View>
  );
}

// A colour, or a photo blurred and washed out so it never competes with the lesson.
function LessonBackground({ look, origin, paper }: { look: Look; origin: string; paper?: boolean }) {
  if (look.background.photo)
    return (
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}>
        <Image source={{ uri: Autoclass.lessonMediaUrl(origin, look.background.photo) }} style={StyleSheet.absoluteFill} resizeMode="cover" blurRadius={look.blur} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(255,255,255,0.3)" }]} />
      </View>
    );
  if (!paper || look.background.id) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: "hidden", backgroundColor: "#f6ead8" }]}>
      <View style={{ position: "absolute", left: "-6%", top: "-22%", width: "40%", height: "38%", backgroundColor: "#d9aa91", transform: [{ rotate: "-14deg" }] }} />
      <View style={{ position: "absolute", right: "-10%", bottom: "-23%", width: "68%", height: "31%", backgroundColor: "#bbc5aa", transform: [{ rotate: "-7deg" }] }} />
    </View>
  );
}

// One of two, side by side (interactive or a lecture), before Start.
export function LessonSwitch({ options, label }: { label: string; options: { label: string; active: boolean; onPress(): void; testID: string }[] }) {
  const { tokens } = useStyles();
  const s = shellStyles(tokens);
  return (
    <View style={[s.pill, s.switch]} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((option) => (
        <Pressable
          key={option.testID}
          onPress={option.onPress}
          accessibilityRole="radio"
          accessibilityState={{ checked: option.active }}
          testID={option.testID}
          style={({ pressed, focused }: any) => [s.switchOption, option.active && s.chosen, (pressed || focused) && s.focus]}
        >
          <Text style={[s.buttonText, { color: option.active ? tokens.color.onPrimary : tokens.color.ink }]} numberOfLines={1}>
            {option.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// Under the Settings button. The lesson stays in view behind it, so a choice shows at once.
function SettingsPanel({ open, onClose, children }: { open: boolean; onClose(): void; children: ReactNode }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = shellStyles(tokens);
  const { width, height } = useWindowDimensions();
  // On a phone on its side the panel needs the whole height.
  const phone = usePhoneScreen();
  const top = phone ? tokens.space.sm : tokens.minTouch + 2 * tokens.space.md;
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} supportedOrientations={["landscape", "portrait"]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} focusable={false} testID="lesson-settings-away" />
      <View style={[s.panel, { top, maxHeight: height - top - (phone ? tokens.space.sm : tokens.space.md), width: Math.min(width - 2 * tokens.space.md, tokens.minTouch > 48 ? 540 : 440) }]} accessibilityViewIsModal testID="lesson-settings-panel">
        <View style={s.panelHead}>
          <Text style={s.panelTitle} accessibilityRole="header">
            {t("settings.title")}
          </Text>
          <LessonButton icon="close" label={t("join.askClose")} onPress={onClose} preferred testID="lesson-settings-close" />
        </View>
        <ScrollView contentContainerStyle={s.panelBody}>{children}</ScrollView>
      </View>
    </Modal>
  );
}

function Setting({ label, children }: { label: string; children: ReactNode }) {
  const { tokens } = useStyles();
  const s = shellStyles(tokens);
  return (
    <View style={s.setting}>
      <Text style={s.settingLabel}>{label}</Text>
      <View style={s.choices}>{children}</View>
    </View>
  );
}

// What Tommy is saying, in the bottom bar: under the stage, so it never covers a question, its options or
// Tommy. A long sentence gets smaller type, so it stays inside the bar.
export function LessonCaption({ text }: { text: string }) {
  const { tokens } = useStyles();
  const s = useBarStyles();
  const [width, setWidth] = useState(0);
  const base = s.captionText.fontSize;
  // A Chinese character is one em wide, a letter about half.
  const ems = [...text].reduce((sum, ch) => sum + (ch > "\u2e80" ? 1 : 0.54), 0);
  // The size at which it takes that many lines.
  const at = (lines: number) => Math.floor((lines * (width - 2 * s.caption.paddingHorizontal)) / Math.max(1, ems));
  // Two lines; on a narrow screen three, before the type gets smaller than the look's own.
  const size = width > 0 ? Math.max(14, Math.min(base, Math.max(at(1.85), Math.min(tokens.font.body, at(2.7))))) : base;
  return (
    <View style={s.captionRoom} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} pointerEvents="none">
      {!!text && (
        <View style={s.caption} testID="lesson-caption">
          <Text style={[s.captionText, { fontSize: size, lineHeight: Math.round(size * 1.25) }]} numberOfLines={3}>
            {text}
          </Text>
        </View>
      )}
    </View>
  );
}

const BACKGROUND_NAMES: Record<string, string> = {
  "": "host.autoclassBg",
  sky: "host.autoclassBg",
  cream: "host.autoclassBgCream",
  mint: "host.autoclassBgMint",
  rose: "host.autoclassBgRose",
  lavender: "host.autoclassBgLavender",
  sunny: "host.autoclassBgSunny",
  classroom: "host.autoclassBgClassroom",
  meadow: "host.autoclassBgMeadow",
};
const BLUR_NAMES = ["host.autoclassBlurNone", "host.autoclassBlurLight", "host.autoclassBlurStrong"];
const PHONE_NAMES: Record<Autoclass.PhoneLook, string> = {
  "": "host.autoclassPhonesLesson",
  standard: "host.autoclassPhonesStandard",
  mist: "host.autoclassPhonesMist",
  elderly: "host.autoclassPhonesElderly",
};

const RATE_NAMES: Record<number, string> = { 0.8: "host.autoclassSpeedSlow", 1: "host.autoclassSpeedNormal", 1.2: "host.autoclassSpeedFast" };

// Subtitles, how fast Tommy talks, music, how the students' phones look (the lesson's own, standard, light blue, or big type for older
// learners), the background, and the places this class is linked to.
// With no `onPhones` nobody answers on a phone.
export function LessonSettings({ look, origin, phones, onPhones, places }: { look: Look; origin: string; phones: string; onPhones?(value: string): void; places?: ReactNode }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const adult = useAdultLook();
  const standard = isStandard(tokens);
  const s = shellStyles(tokens);
  return (
    <>
      <Setting label={t("host.autoclassSubtitles")}>
        <Chip label={t("settings.on")} active={look.subtitles} onPress={() => look.setSubtitles(true)} testID="lesson-subtitles-on" />
        <Chip label={t("settings.off")} active={!look.subtitles} onPress={() => look.setSubtitles(false)} testID="lesson-subtitles-off" />
      </Setting>
      <Setting label={t("host.autoclassSpeed")}>
        {Autoclass.SPEECH_RATES.map((rate) => (
          <Chip key={rate} label={`${t(RATE_NAMES[rate])} ${rate}×`} active={look.rate === rate} onPress={() => look.setRate(rate)} testID={`lesson-speed-${rate}`} />
        ))}
      </Setting>
      <Setting label={t("host.autoclassMusicLabel")}>
        <Chip label={t("settings.on")} active={!look.muted} onPress={() => look.muted && look.toggleMusic()} testID="lesson-music-on" />
        <Chip label={t("settings.off")} active={look.muted} onPress={() => !look.muted && look.toggleMusic()} testID="lesson-music-off" />
      </Setting>
      {onPhones && <Setting label={t("host.autoclassPhones")}>
        {Autoclass.PHONE_LOOKS.map((id) => (
          <Chip key={id || "lesson"} label={t(PHONE_NAMES[id])} active={phones === id} onPress={() => onPhones(id)} testID={`phones-${id || "lesson"}`} />
        ))}
      </Setting>}
      <Setting label={t("host.autoclassBackground")}>
        {Autoclass.BACKGROUNDS.filter((b) => standard || b.id !== "sky").map((b) => {
          const own = (adult || standard) && !b.id; // the lesson's own page: cream, or the night sky
          const active = look.background.id === b.id;
          return (
            <Pressable
              key={b.id || "default"}
              onPress={() => look.setBackground(b.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              testID={`bg-${b.id || "default"}`}
              style={({ pressed, focused }: any) => [s.swatch, (pressed || focused) && s.focus]}
            >
              <View style={[s.swatchFace, { backgroundColor: own ? (standard ? "#35205F" : tokens.color.page) : b.color }, active && s.swatchActive]}>
                {!!b.photo && <Image source={{ uri: Autoclass.lessonMediaUrl(origin, b.photo) }} style={StyleSheet.absoluteFill} resizeMode="cover" />}
              </View>
              <Text style={[s.swatchText, active && s.swatchTextActive]} numberOfLines={1}>
                {t(own ? "host.autoclassPhonesLesson" : BACKGROUND_NAMES[b.id])}
              </Text>
            </Pressable>
          );
        })}
      </Setting>
      {!!look.background.photo && (
        <Setting label={t("host.autoclassBlur")}>
          {Autoclass.BLUR_LEVELS.map((level, index) => (
            <Chip key={level} label={t(BLUR_NAMES[index])} active={look.blur === level} onPress={() => look.setBlur(level)} testID={`blur-${level}`} />
          ))}
        </Setting>
      )}
      {places && <Setting label={t("host.autoclassPlaces")}>{places}</Setting>}
    </>
  );
}

const SHADOW = { shadowColor: "#344356", shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 };

// The elderly look's buttons are its own (src/tabs/elderly.tsx): the main one gold with dark words, the
// others outlined in purple.
const isElderly = (t: Tokens) => t.minTouch >= 64;
// The standard look has the waiting room's buttons: raised, white with purple words, the main one gold.
const isStandard = (t: Tokens) => t === TOKENS.default;
function buttonInk(t: Tokens, main?: boolean) {
  if (isStandard(t)) return main ? "#344356" : t.color.primary;
  if (isElderly(t)) return main ? "#2A1238" : t.color.primary;
  return main ? t.color.onPrimary : t.color.ink;
}

// grow: how much larger the bottom bar is than the look's own sizes.
export function shellStyles(t: Tokens, grow = 1) {
  const bar = Math.round(t.minTouch * grow);
  const big = isElderly(t);
  const plain = isStandard(t);
  // A raised edge in the standard look, as the waiting room's buttons have; the other looks keep a soft shadow.
  const raised = (edge: string, depth: number) => (plain ? web({ boxShadow: `inset 0 0 0 2px rgba(255,255,255,0.6), 0 ${depth}px 0 ${edge}, 0 ${depth + 6}px 18px rgba(52,30,90,0.16)` }) : null);
  const cream = plain || big ? "#FFFDF8" : t.color.surface;
  const line = plain ? 0 : 1;
  return StyleSheet.create({
    page: { flex: 1, overflow: "hidden" },
    safe: { flex: 1 },
    phone: { flex: 1, flexDirection: "row", gap: 8, padding: 8 },
    phoneScene: { flex: 1, alignItems: "center", justifyContent: "center" },
    phoneRoom: { flex: 1, minHeight: 0, overflow: "hidden", borderRadius: 16 },
    top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: t.space.md, paddingHorizontal: t.space.md, paddingVertical: t.space.sm },
    topLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: t.space.sm, minWidth: 0 },
    topPhone: { flexDirection: "column-reverse", alignItems: "stretch", gap: t.space.sm },
    topLeftPhone: { flex: undefined },
    topRight: { justifyContent: "flex-end", flexDirection: "row", alignItems: "center", gap: t.space.sm },
    pill: { minHeight: t.minTouch, borderRadius: 999, borderWidth: line, borderColor: t.color.line, backgroundColor: cream, paddingHorizontal: t.space.md + (plain ? 4 : 0), flexDirection: "row", alignItems: "center", gap: t.space.sm, ...SHADOW, ...raised("rgba(116,60,155,0.10)", 2) },
    titlePill: { flexShrink: 1, minWidth: 0 },
    title: { flexShrink: 1, fontSize: t.font.body + (plain ? 2 : 0), ...nunito(900), color: t.color.ink },
    detail: { flexShrink: 0, fontSize: t.font.body, ...nunito(700), color: t.color.muted },
    notePill: { flexShrink: 1, minWidth: 0, backgroundColor: t.color.primary, borderColor: t.color.primary },
    note: { flexShrink: 1, fontSize: t.font.body, ...nunito(900), color: t.color.onPrimary },
    button: { justifyContent: "center", ...raised("rgba(116,60,155,0.26)", 4), ...(big ? { borderWidth: 3, borderColor: t.color.primary, paddingHorizontal: t.space.lg } : null) },
    buttonMain: big ? { backgroundColor: "#FFC94F", borderWidth: 0, borderBottomWidth: 6, borderBottomColor: "#A86400" } : plain ? { backgroundColor: "#F9B545", ...raised("rgba(180,120,20,0.6)", 5) } : { backgroundColor: t.color.primary, borderColor: t.color.primary },
    pressed: plain ? { transform: [{ translateY: 3 }] } : {},
    chosen: { backgroundColor: t.color.primary, borderColor: t.color.primary },
    buttonWide: { minWidth: 280 },
    buttonLarge: { minWidth: 340, minHeight: Math.round(t.minTouch * 1.35) },
    buttonText: { fontSize: t.font.body, ...nunito(900) },
    switch: { paddingHorizontal: 3, paddingVertical: 3, gap: 0 },
    switchOption: { minHeight: big ? t.minTouch : t.minTouch - 8, borderRadius: 999, borderWidth: 1, borderColor: "transparent", paddingHorizontal: t.space.md, alignItems: "center", justifyContent: "center" },
    disabled: { opacity: 0.55 },
    // The gold button has no border to colour, so the elderly look draws a ring round whatever is chosen.
    focus: big ? { outlineWidth: 5, outlineColor: t.color.selection, outlineStyle: "solid", outlineOffset: 3 } : plain ? ({ outlineWidth: 4, outlineColor: t.color.selection, outlineStyle: "solid", outlineOffset: 3 } as any) : { borderColor: t.color.selection, transform: [{ scale: 1.03 }] },
    room: { flex: 1, minHeight: 0 },
    center: { alignItems: "center", justifyContent: "center" },
    // The scenes are see-through, so the stage has no edge of its own; a full-screen scene is clipped round.
    stage: { overflow: "hidden", borderRadius: t.radius.lg },
    bottom: { height: bar + 2 * t.space.md, flexDirection: "row", alignItems: "center", gap: t.space.md, paddingHorizontal: t.space.md },
    // While the class answers: how many are in, how far along, the clock.
    strip: { flex: 1, minWidth: 0, minHeight: bar + t.space.sm, borderRadius: 999, borderWidth: line, borderColor: t.color.line, backgroundColor: cream, flexDirection: "row", alignItems: "center", gap: t.space.md, paddingLeft: t.space.xs, paddingRight: t.space.xs, ...SHADOW, ...raised("rgba(116,60,155,0.12)", 3) },
    stripIcon: { width: bar, height: bar, borderRadius: bar / 2, alignItems: "center", justifyContent: "center", overflow: "hidden" },
    stripText: { flexShrink: 1, fontSize: Math.round(t.font.body * 1.2 * grow), ...nunito(900), color: t.color.ink },
    // Dark on every colour of the fill behind it (src/StripFill.tsx).
    stripOnFill: { color: "#2A1C44" },
    captionRoom: { flex: 1, minWidth: 0, alignItems: "center", justifyContent: "center" },
    caption: { maxWidth: "100%", borderRadius: t.radius.lg + (plain ? 6 : 0), backgroundColor: cream, borderWidth: line, borderColor: t.color.line, paddingHorizontal: t.space.lg + (plain ? 6 : 0), paddingVertical: t.space.xs + (plain ? 3 : 0), ...SHADOW, ...raised("rgba(116,60,155,0.12)", 3) },
    captionText: { fontSize: Math.round(t.font.body * 1.4 * grow), ...nunito(800), color: t.color.ink, textAlign: "center" },
    // Names popping up as students speak, over the foot of the stage and clear of Tommy.
    names: { position: "absolute", left: "3%", right: "23%", bottom: "3%", flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: t.space.sm, zIndex: 5 },
    namePop: { backgroundColor: cream, ...raised("#CDB8EE", 5) },
    namePopText: { ...nunito(900), color: "#743C9B" },
    panel: { position: "absolute", right: t.space.md, backgroundColor: cream, borderRadius: big || plain ? 32 : t.radius.lg, borderWidth: plain ? 6 : 1, borderColor: plain ? "#D9C2F2" : t.color.line, overflow: "hidden", shadowColor: "#344356", shadowOpacity: 0.24, shadowRadius: 28, shadowOffset: { width: 0, height: 12 }, elevation: 10 },
    panelHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: t.space.lg, paddingRight: t.space.md, paddingVertical: t.space.md },
    panelTitle: { fontSize: t.font.title + (plain ? 4 : 0), ...nunito(900), color: plain ? "#B11980" : t.color.ink },
    panelBody: { paddingHorizontal: t.space.lg, paddingBottom: t.space.lg, gap: t.space.lg },
    setting: { gap: t.space.sm },
    settingLabel: { fontSize: t.font.body, ...nunito(900), color: t.color.ink },
    choices: { flexDirection: "row", flexWrap: "wrap", gap: t.space.sm },
    swatch: { width: "22.5%", minHeight: t.minTouch, alignItems: "center", gap: 4 },
    swatchFace: { width: "100%", height: 44, borderRadius: t.radius.md, borderWidth: 1, borderColor: t.color.line, overflow: "hidden" },
    swatchActive: { borderWidth: 4, borderColor: t.color.primary },
    swatchText: { fontSize: Math.max(14, Math.round(t.font.body * 0.8)), fontWeight: "600", color: t.color.ink },
    swatchTextActive: { fontWeight: "900", color: t.color.primary },
  });
}
