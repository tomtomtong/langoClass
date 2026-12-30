// The tabs before a class starts (docs/host-tabs-plan.md): Home, Courses, Classes, Progress and Settings. Once a room
// is open the class screens are full screen and show no tabs.
// The standard look draws the bar on the 1920 x 1080 stage, a glass pill at the bottom like the
// Lango 3.0 app's tab bar: its purple pill slides to the tab pressed, that tab's icon plays, and the
// bar shrinks to its icons while the course rows are scrolled (src/tabs/travel.tsx). The elderly look
// has the same purple pill on three big tabs, and nothing in it moves or shrinks.
import { useEffect } from "react";
import { Animated, Platform, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { useI18n } from "@lango/ui";
import { useHostSession, type HomeTab } from "./HostSession.tsx";
import { T } from "./stage/kit.tsx";
import { web } from "./stage/css.ts";
import { TAB_ORDER, TAB_PATHS, compact, goTab, iconPlay, night, place } from "./tabs/travel.tsx";

export { TAB_PATHS } from "./tabs/travel.tsx";

export const LABELS: Record<HomeTab, string> = {
  home: "tabs.home",
  courses: "tabs.courses",
  classes: "tabs.classes",
  progress: "tabs.progress",
  account: "tabs.settings",
};

// The elderly look keeps three tabs (docs/host-tabs-plan.md): classes start from Home's list.
export const ELDERLY_TABS: HomeTab[] = ["home", "courses", "account"];

// Remembers the tab, so the app opens on it next time.
function useRememberTab(active: HomeTab) {
  const { setLastTab } = useHostSession();
  useEffect(() => setLastTab(active), [active, setLastTab]);
}

// Each icon is drawn in parts, and each part has its own small move when its tab is opened: the
// house lands, the book opens, the people hop, the bars grow and the gear turns.
type Part = { d: string; origin: string; move: (v: Animated.Value) => object[] };
const at = (v: Animated.Value, inputRange: number[], outputRange: (number | string)[]) => v.interpolate({ inputRange, outputRange: outputRange as number[], extrapolate: "clamp" });
const hop = (from: number) => (v: Animated.Value) => [{ translateY: at(v, [from, from + 0.2, from + 0.42, from + 0.55], [0, -7, 1.5, 0]) }];
const grow = (from: number) => (v: Animated.Value) => [{ scaleY: at(v, [from, from + 0.32, from + 0.5], [0.15, 1.14, 1]) }];
const GEAR =
  "M19.4 13.1c.04-.36.06-.73.06-1.1s-.02-.74-.06-1.1l2.04-1.58a.5.5 0 0 0 .12-.64l-1.93-3.34a.5.5 0 0 0-.6-.22l-2.4.96a8.2 8.2 0 0 0-1.9-1.1l-.36-2.55A.5.5 0 0 0 13.87 2h-3.74a.5.5 0 0 0-.5.43l-.36 2.55c-.68.27-1.32.63-1.9 1.1l-2.4-.96a.5.5 0 0 0-.6.22L2.44 8.68a.5.5 0 0 0 .12.64L4.6 10.9c-.04.36-.06.73-.06 1.1s.02.74.06 1.1L2.56 14.68a.5.5 0 0 0-.12.64l1.93 3.34a.5.5 0 0 0 .6.22l2.4-.96c.58.47 1.22.83 1.9 1.1l.36 2.55a.5.5 0 0 0 .5.43h3.74a.5.5 0 0 0 .5-.43l.36-2.55c.68-.27 1.32-.63 1.9-1.1l2.4.96a.5.5 0 0 0 .6-.22l1.93-3.34a.5.5 0 0 0-.12-.64L19.4 13.1ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z";
const ICONS: Record<HomeTab, Part[]> = {
  home: [
    {
      d: "M12 3 2 11.5h3V21h5.5v-6h3v6H19v-9.5h3L12 3Z",
      origin: "50% 88%",
      move: (v) => [{ translateY: at(v, [0, 0.28, 0.5], [0, -8, 0]) }, { scaleY: at(v, [0.45, 0.58, 0.78, 1], [1, 0.76, 1.08, 1]) }, { scaleX: at(v, [0.45, 0.58, 0.78, 1], [1, 1.12, 0.97, 1]) }],
    },
  ],
  courses: [
    { d: "M4 4.5C4 3.7 4.7 3 5.5 3H11v16H5.5A1.5 1.5 0 0 0 4 20.5v-16Z", origin: "50% 50%", move: (v) => [{ scaleX: at(v, [0, 0.4, 0.62, 0.85], [0.05, 1.12, 0.94, 1]) }] },
    { d: "M13 3h5.5c.8 0 1.5.7 1.5 1.5v16a1.5 1.5 0 0 0-1.5-1.5H13V3Z", origin: "50% 50%", move: (v) => [{ scaleX: at(v, [0.08, 0.48, 0.7, 0.92], [0.05, 1.12, 0.94, 1]) }] },
  ],
  classes: [
    { d: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM1 20c0-3.6 3.6-6.5 8-6.5s8 2.9 8 6.5v1H1v-1Z", origin: "50% 100%", move: hop(0) },
    { d: "M16.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm1.7 10v-1c0-2.2-1-4.2-2.6-5.6 4 .1 7.4 2.5 7.4 5.6v1h-4.8Z", origin: "50% 100%", move: hop(0.24) },
  ],
  progress: [
    { d: "M4 20V10h3.5v10H4Z", origin: "50% 83.3%", move: grow(0) },
    { d: "M10.25 20V4h3.5v16h-3.5Z", origin: "50% 83.3%", move: grow(0.14) },
    { d: "M16.5 20v-7H20v7h-3.5Z", origin: "50% 83.3%", move: grow(0.28) },
  ],
  account: [{ d: GEAR, origin: "50% 50%", move: (v) => [{ rotate: at(v, [0, 0.7, 1], ["-120deg", "10deg", "0deg"]) }] }],
};
const ICON = 32;
export function Icon({ tab, color, playing }: { tab: HomeTab; color: string; playing: boolean }) {
  return (
    <View style={{ width: ICON, height: ICON }}>
      {ICONS[tab].map((part, index) => (
        <Animated.View key={index} style={[StyleSheet.absoluteFill, { transformOrigin: part.origin } as object, playing && ({ transform: part.move(iconPlay) } as object)]}>
          <Svg width={ICON} height={ICON} viewBox="0 0 24 24">
            <Path fill={color} d={part.d} />
          </Svg>
        </Animated.View>
      ))}
    </View>
  );
}

// The bar's measures: a tab's step along it, open (icon and name) and shrunk (icon only).
const STEP = { open: 198, small: 92 };
const PAD = 10;
const COUNT = TAB_ORDER.length;
const step = compact.interpolate({ inputRange: [0, 1], outputRange: [STEP.open, STEP.small] });
const barWidth = compact.interpolate({ inputRange: [0, 1], outputRange: [STEP.open * COUNT + PAD * 2, STEP.small * COUNT + PAD * 2] });
const pillX = Animated.multiply(place, step);
const labelOpen = compact.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: "clamp" });
const labelWidth = compact.interpolate({ inputRange: [0, 1], outputRange: [140, 0] });
const lefts = TAB_ORDER.map((_, index) => Animated.multiply(step, index));

// The icons and names in one colour. The bar draws them twice: once on the glass, and once in white
// inside the pill, so a name turns white exactly as far as the pill has reached it.
function Row({ active, color }: { active: HomeTab; color: string }) {
  const { t } = useI18n();
  return (
    <>
      {TAB_ORDER.map((tab, index) => (
        <Animated.View key={tab} style={[s.cell, { left: lefts[index], width: step }]}>
          <Icon tab={tab} color={color} playing={tab === active} />
          <Animated.View style={{ maxWidth: labelWidth, opacity: labelOpen, overflow: "hidden" }}>
            <T size={25} color={color} lines={1} style={{ paddingLeft: 11 }}>
              {t(LABELS[tab])}
            </T>
          </Animated.View>
        </Animated.View>
      ))}
    </>
  );
}

// The bar on the stage (place it inside <TabStage>).
export function StageTabBar({ active }: { active: HomeTab }) {
  const { t } = useI18n();
  useRememberTab(active);
  const dark = active === "courses";
  return (
    <View style={s.dock} pointerEvents="box-none">
      <Animated.View style={[s.bar, { width: barWidth }]} accessibilityRole="tablist">
        {/* Light glass by day, dark glass at night (the Courses tab). */}
        <View style={[s.glass, DAY]} pointerEvents="none" />
        <Animated.View style={[s.glass, NIGHT, { opacity: night }]} pointerEvents="none" />
        <View style={s.track} pointerEvents="none" importantForAccessibility="no-hide-descendants" aria-hidden>
          <Row active={active} color={dark ? "rgba(255,255,255,0.86)" : "#4B2A6B"} />
        </View>
        <Animated.View style={[s.pill, PILL_SHADOW, { width: step, transform: [{ translateX: pillX }] }]} pointerEvents="none" importantForAccessibility="no-hide-descendants" aria-hidden>
          <LinearGradient colors={["#B02A9B", "#743C9B"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: Animated.multiply(pillX, -1) }] }]}>
            <Row active={active} color="#FFFFFF" />
          </Animated.View>
        </Animated.View>
        <View style={s.track}>
          {TAB_ORDER.map((tab, index) => (
            <Animated.View key={tab} style={[s.cell, { left: lefts[index], width: step }]}>
              <Pressable
                onPress={() => goTab(tab, active)}
                accessibilityRole="tab"
                accessibilityLabel={t(LABELS[tab])}
                accessibilityState={{ selected: tab === active }}
                testID={`tab-${tab}`}
                style={({ pressed, focused, hovered }: any) => [s.press, (pressed || hovered) && tab !== active && (dark ? s.pressDark : s.pressLight), focused && FOCUS]}
              />
            </Animated.View>
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

// The elderly look's bar (src/tabs/elderly.tsx places it): three big tabs, each with its icon and
// name, in words that keep 7:1 on the glass and on the pill.
export function ElderlyTabBar({ active, height }: { active: HomeTab; height: number }) {
  const { t } = useI18n();
  const { width } = useWindowDimensions();
  useRememberTab(active);
  // On a narrow window the name goes under the icon.
  const narrow = width < 640;
  return (
    <View style={[s.bigBar, BIG_SHADOW, { height }]} accessibilityRole="tablist">
      {ELDERLY_TABS.map((tab) => {
        const on = tab === active;
        const color = on ? "#FFFFFF" : "#46178F";
        return (
          <Pressable
            key={tab}
            onPress={() => !on && router.replace(TAB_PATHS[tab])}
            accessibilityRole="tab"
            accessibilityLabel={t(LABELS[tab])}
            accessibilityState={{ selected: on }}
            testID={`tab-${tab}`}
            style={({ pressed, focused }: any) => [s.bigTab, narrow && { flexDirection: "column", gap: 0 }, pressed && !on && s.pressLight, focused && FOCUS]}
          >
            {on && <LinearGradient colors={["#7A1F86", "#46178F"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 999 }]} />}
            <Icon tab={tab} color={color} playing={false} />
            <T size={narrow ? 22 : 30} color={color} lines={1}>
              {t(LABELS[tab])}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

const BIG_SHADOW = web({ boxShadow: "0 2px 6px rgba(43,38,96,0.14), 0 16px 40px rgba(43,38,96,0.26)" }) || { shadowColor: "#2B2660", shadowOpacity: 0.24, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 };
const DAY = [{ backgroundColor: "rgba(255,253,248,0.9)" }, web({ boxShadow: "inset 0 1px 0 #FFFFFF, 0 2px 6px rgba(43,38,96,0.12), 0 22px 48px rgba(43,38,96,0.26)", backdropFilter: "blur(20px)" })];
const NIGHT = [{ backgroundColor: "rgba(38,33,82,0.96)" }, web({ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.22), 0 22px 48px rgba(0,0,0,0.5)" })];
const PILL_SHADOW = web({ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.4), 0 6px 16px rgba(116,60,155,0.42)" });
// A TV remote or the keyboard; a mouse press does not draw it on the web.
const FOCUS = Platform.isTV ? { borderWidth: 5, borderColor: "#2D73B5" } : web({ outlineColor: "#2D73B5" });

const s = StyleSheet.create({
  dock: { position: "absolute", top: 950, left: 0, right: 0, height: 100, alignItems: "center" },
  bar: { height: 98 },
  glass: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, borderRadius: 999 },
  track: { position: "absolute", top: PAD, right: PAD, bottom: PAD, left: PAD },
  pill: { position: "absolute", top: PAD, bottom: PAD, left: PAD, borderRadius: 999, overflow: "hidden" },
  cell: { position: "absolute", top: 0, bottom: 0, flexDirection: "row", alignItems: "center", justifyContent: "center" },
  press: { position: "absolute", top: 0, right: 3, bottom: 0, left: 3, borderRadius: 999 },
  pressLight: { backgroundColor: "rgba(116,60,155,0.1)" },
  bigBar: { width: "100%", maxWidth: 860, flexDirection: "row", padding: 8, gap: 6, borderRadius: 999, backgroundColor: "#FFFDF8" },
  bigTab: { flex: 1, borderRadius: 999, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12 },
  pressDark: { backgroundColor: "rgba(255,255,255,0.12)" },
});
