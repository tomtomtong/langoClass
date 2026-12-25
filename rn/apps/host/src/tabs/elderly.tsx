// The pages in the elderly look, the tabs and the class screens (src/elderlyRoom.tsx): the same sky,
// cream cards and purple tab bar as the standard look, but still. The pages scroll at the window's own size (they are not on the scaled stage), so
// the type is always this big: 24 and up, targets at least 64 (most are 72), text contrast at least
// 7:1, and one gold button a page. A page only fades in; nothing slides, flies or floats.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import type { CourseSummary } from "@lango/core";
import { useI18n } from "@lango/ui";
import { ElderlyTabBar } from "../HomeTabs.tsx";
import type { HomeTab } from "../HostSession.tsx";
import { TV_SAFE, useBackButton } from "../tv.ts";
import { prefersReducedMotion } from "../stage/Impact.tsx";
import { BACKGROUNDS, T } from "../stage/kit.tsx";
import { Poster } from "../stage/Poster.tsx";
import { web } from "../stage/css.ts";

export const E = {
  ink: "#1A1A1A",
  soft: "#333333",
  purple: "#46178F",
  night: "#1F164A",
  cream: "#FFFDF8",
  lilac: "#F4EBF9",
  line: "#8A7A9E",
  good: "#00564F",
  wrong: "#8E1B38",
  focus: "#0B4F9C",
};
const WIDE = 1240;
// The bar and the room under it, kept clear at the end of a page.
export const BAR = 88;
const BAR_GAP = 18;

// How many of something fit in a row.
export function useFit(min: number, most: number): number {
  const { width } = useWindowDimensions();
  return Math.max(1, Math.min(most, Math.floor((Math.min(width - 48, WIDE) + 20) / (min + 20))));
}

// The sky, paler than in the standard look so nothing in the picture competes with the words, and the
// page fading in over it.
function Sky({ children }: { children: ReactNode }) {
  const shown = useRef(new Animated.Value(prefersReducedMotion() ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(shown, { toValue: 1, duration: prefersReducedMotion() ? 0 : 220, useNativeDriver: Platform.OS !== "web" }).start();
  }, [shown]);
  return (
    <>
      <Image source={BACKGROUNDS.sky} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(234,243,255,0.74)" }]} pointerEvents="none" />
      <Animated.View style={[{ flex: 1, opacity: shown }, TV_SAFE]}>{children}</Animated.View>
    </>
  );
}

function Title({ children, small }: { children: string; small?: boolean }) {
  return (
    <T size={small ? 36 : 46} color={E.ink} style={{ lineHeight: small ? 46 : 60, flexShrink: 1 }} accessibilityRole="header">
      {children}
    </T>
  );
}

export function ElderlyTab({ tab, title, onBack, children }: { tab: HomeTab; title?: string; onBack?: () => void; children: ReactNode }) {
  const { t } = useI18n();
  useBackButton(onBack);
  return (
    <View style={s.page}>
      <Sky>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <View style={s.column}>
            {onBack && <Big label={t("common.back")} onPress={onBack} quiet back testID="back" style={{ alignSelf: "flex-start" }} />}
            {!!title && <Title>{title}</Title>}
            {children}
          </View>
        </ScrollView>
      </Sky>
      <LinearGradient colors={["rgba(234,243,255,0)", "rgba(234,243,255,0.96)"]} locations={[0, 0.55]} style={s.foot} pointerEvents="none" />
      <View style={s.dock} pointerEvents="box-none">
        <ElderlyTabBar active={tab} height={BAR} />
      </View>
    </View>
  );
}

// A page outside the tabs. Where it goes back to and its name stay on top, `footer` (the page's
// buttons, the gold one last) stays at the bottom, and what is between scrolls when it is too long.
// `leading` takes the place of Back; `trailing` is at the right end of the top; `bar`: the bottom has
// words too, so it is as wide as the page; `center`: short content sits in the middle of the page.
export function ElderlyPage({ title, onBack, leading, trailing, footer, bar, center, children }: { title?: string; onBack?: (() => void) | null; leading?: ReactNode; trailing?: ReactNode; footer?: ReactNode; bar?: boolean; center?: boolean; children: ReactNode }) {
  const { t } = useI18n();
  useBackButton(onBack);
  // On a narrow window the title goes under the buttons.
  const narrow = useWindowDimensions().width < 900;
  return (
    <View style={s.page}>
      <Sky>
        <View style={s.top}>
          <View style={s.topRow}>
            {leading ?? (onBack ? <Big label={t("common.back")} onPress={onBack} quiet back testID="back" /> : null)}
            <View style={{ flex: 1 }}>{!!title && !narrow && <Title small>{title}</Title>}</View>
            {trailing}
          </View>
          {!!title && narrow && <Title small>{title}</Title>}
        </View>
        <View style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={[s.between, center && { justifyContent: "center" }]} keyboardShouldPersistTaps="handled">
            <View style={s.column}>
              {children}
            </View>
          </ScrollView>
          {/* What is longer than the page fades out above the buttons, so it is seen to go on. */}
          {!!footer && <LinearGradient colors={["rgba(214,232,251,0)", "rgba(214,232,251,0.98)"]} style={s.fade} pointerEvents="none" />}
        </View>
        {!!footer && (
          <View style={s.actions}>
            <View style={s.actionRoom}>
              <View style={[s.actionBar, SHADOW, bar && { width: "100%" }]}>{footer}</View>
            </View>
          </View>
        )}
      </Sky>
    </View>
  );
}

// A button's ring shows for a TV remote and the keyboard, and is not left behind by a mouse or finger.
export function Press({ style, ...props }: Omit<PressableProps, "style"> & { style?: StyleProp<ViewStyle> }) {
  const [ring, setRing] = useState(false);
  return (
    <Pressable
      {...props}
      onFocus={(event) => setRing(Platform.OS !== "web" || !!(event.target as unknown as Element)?.matches?.(":focus-visible"))}
      onBlur={() => setRing(false)}
      style={({ pressed }) => [style, pressed && { opacity: 0.82 }, ring && FOCUS]}
    />
  );
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.panel, SHADOW, style]}>{children}</View>;
}

// A heading, and running text.
export function H({ children, color = E.ink }: { children: ReactNode; color?: string }) {
  return (
    <T size={32} color={color} style={{ lineHeight: 44 }} accessibilityRole="header">
      {children}
    </T>
  );
}
export function P({ children, color = E.soft, live }: { children: ReactNode; color?: string; live?: boolean }) {
  return (
    <T w={700} size={24} color={color} style={{ lineHeight: 36 }} {...(live ? { accessibilityLiveRegion: "polite" as const } : {})}>
      {children}
    </T>
  );
}
export const Wrong = ({ children }: { children: ReactNode }) => (
  <Panel>
    <P color={E.wrong} live>
      {children}
    </P>
  </Panel>
);

const ARROW = "M7 4.6v14.8c0 1 1.1 1.6 2 1.1l12-7.4c.8-.5.8-1.7 0-2.2L9 3.5c-.9-.5-2 .1-2 1.1Z";
const BACK = "M15.5 4 7.5 12l8 8";
const TICK = "M5 12.8l4.6 4.6L19.5 7.5";
export function Play({ color = E.purple, size = 26 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={ARROW} fill={color} />
    </Svg>
  );
}
export const Tick = ({ color = "#FFFFFF", size = 28 }: { color?: string; size?: number }) => <Line d={TICK} color={color} size={size} />;
function Line({ d, color, size = 28 }: { d: string; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={d} stroke={color} strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

// The page's one main button is gold with dark words; every other one is `quiet`.
// `still`: the gold one without its arrow (it finishes something, it does not go on); `stop`: ends
// something for the class, asked in a dialog; `play`: it plays something; `preferred`: where a TV
// remote starts.
export function Big({ label, onPress, disabled, quiet, back, play, still, stop, preferred, testID, style }: { label: string; onPress: () => void; disabled?: boolean; quiet?: boolean; back?: boolean; play?: boolean; still?: boolean; stop?: boolean; preferred?: boolean; testID?: string; style?: StyleProp<ViewStyle> }) {
  const ink = stop ? "#FFFFFF" : quiet ? E.purple : "#2A1238";
  return (
    <Press
      {...(preferred ? ({ hasTVPreferredFocus: true } as object) : {})}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      testID={testID}
      style={[s.big, stop ? s.stop : quiet ? s.quiet : s.gold, disabled && { opacity: 0.5 }, style]}
    >
      {back && <Line d={BACK} color={ink} />}
      {play && <Play color={ink} />}
      <T size={quiet || stop ? 26 : 32} color={ink} style={{ textAlign: "center", flexShrink: 1 }}>
        {label}
      </T>
      {!quiet && !still && !stop && <Play color={ink} />}
    </Press>
  );
}

// One of a few to choose from: a tick as well as the colour shows which one is on.
export function Choice({ label, on, onPress, small, testID, style }: { label: string; on: boolean; onPress: () => void; small?: boolean; testID?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Press onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: on }} testID={testID} style={[s.choice, small && s.choiceSmall, on && s.choiceOn, style]}>
      {on && <Tick />}
      <T size={small ? 24 : 28} color={on ? "#FFFFFF" : E.ink} style={{ flexShrink: 1 }}>
        {label}
      </T>
    </Press>
  );
}

// One step of a list to choose from: its number, or a tick once it is done. The one chosen is filled.
export function Pick({ on, done, number, icon, title, note, disabled, onPress, testID }: { on: boolean; done: boolean; number: number; icon?: ReactNode; title: string; note?: string; disabled?: boolean; onPress: () => void; testID?: string }) {
  return (
    <Press onPress={onPress} disabled={disabled} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: !!disabled }} testID={testID} style={[s.choice, on && s.choiceOn, disabled && s.shut]}>
      <View style={[s.number, done && { backgroundColor: E.good }, on && !done && { backgroundColor: "#FFFFFF" }, disabled && { backgroundColor: "transparent" }]}>
        {icon ??
          (done ? (
            <Tick />
          ) : (
            <T size={26} color={E.purple}>
              {number}
            </T>
          ))}
      </View>
      <View style={{ flex: 1 }}>
        <T size={28} color={on ? "#FFFFFF" : E.ink} style={{ lineHeight: 38 }}>
          {title}
        </T>
        {!!note && <P color={on ? "#FFFFFF" : E.soft}>{note}</P>}
      </View>
    </Press>
  );
}
export function Lock({ color = E.soft, size = 30 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7.5 11V7.6a4.5 4.5 0 0 1 9 0V11" stroke={color} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <Path d="M6.4 10.4h11.2c1 0 1.8.8 1.8 1.8v7c0 1-.8 1.8-1.8 1.8H6.4c-1 0-1.8-.8-1.8-1.8v-7c0-1 .8-1.8 1.8-1.8Z" fill={color} />
    </Svg>
  );
}

// A switch as a wide button that says in words whether it is on.
export function OnOff({ on, label, onPress, testID }: { on: boolean; label: string; onPress: () => void; testID?: string }) {
  const { t } = useI18n();
  return (
    <Press
      onPress={onPress}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      testID={testID}
      style={[s.choice, { justifyContent: "center" }, on && { backgroundColor: E.good, borderColor: E.good }]}
    >
      {on && <Tick />}
      <T size={30} color={on ? "#FFFFFF" : E.ink}>
        {t(on ? "settings.on" : "settings.off")}
      </T>
    </Press>
  );
}

// A whole row to press.
export function Row({ title, note, action, onPress, disabled, testID }: { title: string; note?: string; action?: string; onPress: () => void; disabled?: boolean; testID?: string }) {
  return (
    <Press onPress={onPress} disabled={disabled} accessibilityRole="button" testID={testID} style={[s.row, SHADOW, disabled && { opacity: 0.5 }]}>
      {/* On one line when they fit, so a page shows as many classes as it can. */}
      <View style={s.rowWords}>
        <T size={34} color={E.ink} style={{ lineHeight: 44 }}>
          {title}
        </T>
        {!!note && <P>{note}</P>}
      </View>
      {!!action && (
        <T size={26} color={E.purple}>
          {action}
        </T>
      )}
      <Play />
    </Press>
  );
}

// Things side by side, as many as fit, all as tall as the tallest.
export function Fit({ children, columns }: { children: ReactNode[]; columns: number }) {
  return (
    <View style={s.fit}>
      {children.map((child, index) => (
        <View key={index} style={{ width: `${100 / columns}%`, padding: 10 }}>
          {child}
        </View>
      ))}
    </View>
  );
}

// A course's cover, whole and as wide as its place.
export function Cover({ course, style }: { course: CourseSummary; style?: StyleProp<ViewStyle> }) {
  return <Poster course={course} height={240} style={[{ width: "100%", height: "auto", aspectRatio: 16 / 9, borderRadius: 24 }, style]} />;
}

// `flat`: the cover small, beside the name; `on`: the course the class is in.
export function CourseCard({ course, note, onPress, testID, flat, on }: { course: CourseSummary; note: string; onPress: () => void; testID?: string; flat?: boolean; on?: boolean }) {
  const { t } = useI18n();
  return (
    <Press onPress={onPress} accessibilityRole="button" testID={testID} style={[s.course, SHADOW, flat && s.recent, on && { borderColor: E.purple }]}>
      <Cover course={course} style={[{ borderRadius: 20 }, flat && { width: 220 }]} />
      <View style={[{ paddingHorizontal: 8, paddingBottom: 6, gap: 4 }, flat && { flex: 1 }]}>
        <T size={28} color={E.ink} lines={2} style={{ lineHeight: 38 }}>
          {course.name || t("common.course")}
        </T>
        <P>{note}</P>
      </View>
    </Press>
  );
}

export const SHADOW = web({ boxShadow: "0 2px 6px rgba(43,38,96,0.1), 0 14px 34px rgba(43,38,96,0.16)" }) || { shadowColor: "#2B2660", shadowOpacity: 0.16, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 4 };
const FOCUS = { outlineWidth: 5, outlineColor: E.focus, outlineStyle: "solid", outlineOffset: 3 } as const;

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#D6E8FB", overflow: "hidden" },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 20, paddingBottom: BAR + BAR_GAP * 2 + 16 },
  column: { width: "100%", maxWidth: WIDE, alignSelf: "center", gap: 16 },
  top: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 8, gap: 10 },
  topRow: { width: "100%", maxWidth: WIDE, alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 16 },
  fade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 30 },
  between: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 8, paddingBottom: 24 },
  actions: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 16, alignItems: "center" },
  actionRoom: { width: "100%", maxWidth: WIDE + 16, alignItems: "flex-end" },
  actionBar: { maxWidth: "100%", borderRadius: 46, backgroundColor: E.cream, padding: 10, flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end", gap: 12 },
  foot: { position: "absolute", left: 0, right: 0, bottom: 0, height: BAR + BAR_GAP + 30 },
  dock: { position: "absolute", left: 16, right: 16, bottom: BAR_GAP, alignItems: "center" },
  panel: { backgroundColor: E.cream, borderRadius: 32, padding: 28, gap: 16 },
  big: { minHeight: 76, maxWidth: "100%", borderRadius: 999, paddingHorizontal: 32, paddingVertical: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 14 },
  gold: { backgroundColor: "#FFC94F", borderBottomWidth: 6, borderBottomColor: "#A86400" },
  stop: { backgroundColor: E.wrong, borderBottomWidth: 6, borderBottomColor: "#4E0C1C" },
  quiet: { minHeight: 68, paddingHorizontal: 26, backgroundColor: E.cream, borderWidth: 3, borderColor: E.purple },
  choice: { minHeight: 76, borderRadius: 24, borderWidth: 3, borderColor: E.line, backgroundColor: "#FFFFFF", paddingHorizontal: 22, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 14 },
  shut: { borderStyle: "dashed", backgroundColor: "transparent" },
  number: { width: 48, height: 48, borderRadius: 24, backgroundColor: E.lilac, alignItems: "center", justifyContent: "center" },
  choiceSmall: { minHeight: 64, paddingHorizontal: 18, paddingVertical: 6 },
  choiceOn: { backgroundColor: E.purple, borderColor: E.purple },
  row: { flexGrow: 1, minHeight: 84, borderRadius: 28, backgroundColor: E.cream, paddingHorizontal: 28, paddingVertical: 12, flexDirection: "row", alignItems: "center", gap: 14 },
  rowWords: { flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 18 },
  recent: { flexDirection: "row", alignItems: "center", gap: 20 },
  fit: { flexDirection: "row", flexWrap: "wrap", margin: -10 },
  course: { flexGrow: 1, borderRadius: 30, borderWidth: 5, borderColor: E.cream, backgroundColor: E.cream, padding: 7, gap: 14 },
});
