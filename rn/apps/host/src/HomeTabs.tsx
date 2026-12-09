// The tabs before a class starts (docs/host-tabs-plan.md): Home, Courses, Classes, Progress and Settings. Once a room
// is open the class screens are full screen and show no tabs.
// The standard look draws the bar on the 1920 x 1080 stage, a glass pill at the bottom like the
// Lango 3.0 app's tab bar; the elderly look puts big plain buttons in the screen's footer.
import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { useI18n } from "@lango/ui";
import { useHostSession, type HomeTab } from "./HostSession.tsx";
import { useStyles } from "./kit.tsx";
import { T } from "./stage/kit.tsx";
import { web } from "./stage/css.ts";

// The Courses tab is /library: /courses is the class's course picker once a room is open.
export const TAB_PATHS: Record<HomeTab, "/home" | "/library" | "/classes" | "/progress" | "/account"> = {
  home: "/home",
  courses: "/library",
  classes: "/classes",
  progress: "/progress",
  account: "/account",
};
const TABS: { key: HomeTab; label: string }[] = [
  { key: "home", label: "tabs.home" },
  { key: "courses", label: "tabs.courses" },
  { key: "classes", label: "tabs.classes" },
  { key: "progress", label: "tabs.progress" },
  { key: "account", label: "tabs.settings" },
];

// The elderly look keeps three tabs (docs/host-tabs-plan.md): classes start from Home's list.
export const ELDERLY_TABS: HomeTab[] = ["home", "courses", "account"];

// Remembers the tab, so the app opens on it next time.
function useRememberTab(active: HomeTab) {
  const { setLastTab } = useHostSession();
  useEffect(() => setLastTab(active), [active, setLastTab]);
}

// Tabs change at once, without the swirl between class screens.
function go(tab: HomeTab, active: HomeTab) {
  if (tab !== active) router.replace(TAB_PATHS[tab]);
}

function Icon({ tab, color }: { tab: HomeTab; color: string }) {
  const d = {
    home: "M12 3 2 11.5h3V21h5.5v-6h3v6H19v-9.5h3L12 3Z",
    courses: "M4 4.5C4 3.7 4.7 3 5.5 3H11v16H5.5A1.5 1.5 0 0 0 4 20.5v-16ZM13 3h5.5c.8 0 1.5.7 1.5 1.5v16a1.5 1.5 0 0 0-1.5-1.5H13V3Z",
    classes: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7.5 0a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM1 20c0-3.6 3.6-6.5 8-6.5s8 2.9 8 6.5v1H1v-1Zm17.2 1v-1c0-2.2-1-4.2-2.6-5.6 4 .1 7.4 2.5 7.4 5.6v1h-4.8Z",
    progress: "M4 20V10h3.5v10H4Zm6.25 0V4h3.5v16h-3.5ZM16.5 20v-7H20v7h-3.5Z",
    account:
      "M19.4 13.1c.04-.36.06-.73.06-1.1s-.02-.74-.06-1.1l2.04-1.58a.5.5 0 0 0 .12-.64l-1.93-3.34a.5.5 0 0 0-.6-.22l-2.4.96a8.2 8.2 0 0 0-1.9-1.1l-.36-2.55A.5.5 0 0 0 13.87 2h-3.74a.5.5 0 0 0-.5.43l-.36 2.55c-.68.27-1.32.63-1.9 1.1l-2.4-.96a.5.5 0 0 0-.6.22L2.44 8.68a.5.5 0 0 0 .12.64L4.6 10.9c-.04.36-.06.73-.06 1.1s.02.74.06 1.1L2.56 14.68a.5.5 0 0 0-.12.64l1.93 3.34a.5.5 0 0 0 .6.22l2.4-.96c.58.47 1.22.83 1.9 1.1l.36 2.55a.5.5 0 0 0 .5.43h3.74a.5.5 0 0 0 .5-.43l.36-2.55c.68-.27 1.32-.63 1.9-1.1l2.4.96a.5.5 0 0 0 .6-.22l1.93-3.34a.5.5 0 0 0-.12-.64L19.4 13.1ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z",
  }[tab];
  return (
    <Svg width={30} height={30} viewBox="0 0 24 24">
      <Path fill={color} d={d} />
    </Svg>
  );
}

// The bar on the stage (place it inside <Stage>).
export function StageTabBar({ active }: { active: HomeTab }) {
  const { t } = useI18n();
  useRememberTab(active);
  return (
    <View style={[s.bar, web({ boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.7), 0 18px 40px rgba(52,67,86,0.22)", backdropFilter: "blur(18px)" })]} accessibilityRole="tablist">
      {TABS.map((tab) => {
        const on = tab.key === active;
        return (
          <Pressable
            key={tab.key}
            onPress={() => go(tab.key, active)}
            accessibilityRole="tab"
            accessibilityLabel={t(tab.label)}
            accessibilityState={{ selected: on }}
            testID={`tab-${tab.key}`}
            style={({ pressed, focused }: any) => [s.tab, (pressed || focused) && !on && s.tabFocus, focused && s.tabRing]}
          >
            {on && <LinearGradient colors={["#A1268E", "#743C9B"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />}
            <View style={s.tabFace}>
              <Icon tab={tab.key} color={on ? "#FFFFFF" : "#743C9B"} />
              <T size={24} color={on ? "#FFFFFF" : "#4B2A6B"}>
                {t(tab.label)}
              </T>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

// The elderly look's bar (pass it as the <Screen> footer): three big buttons in a row.
export function PlainTabBar({ active }: { active: HomeTab }) {
  const { t } = useI18n();
  const { s: ks, tokens } = useStyles();
  useRememberTab(active);
  return (
    <View style={{ flexDirection: "row", gap: tokens.space.md }} accessibilityRole="tablist">
      {TABS.filter((tab) => ELDERLY_TABS.includes(tab.key)).map((tab) => {
        const on = tab.key === active;
        return (
          <Pressable
            key={tab.key}
            onPress={() => go(tab.key, active)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            testID={`tab-${tab.key}`}
            style={({ pressed, focused }: any) => [ks.button, { flex: 1, alignItems: "center" }, !on && ks.buttonQuiet, (pressed || focused) && ks.focus]}
          >
            <Text style={[ks.buttonText, !on && ks.buttonQuietText]}>{t(tab.label)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    position: "absolute",
    top: 952,
    left: 460,
    width: 1000,
    height: 100,
    padding: 10,
    gap: 8,
    flexDirection: "row",
    borderRadius: 999,
    borderWidth: 2,
    borderColor: "rgba(162,89,255,0.25)",
    backgroundColor: "rgba(255,255,255,0.82)",
  },
  tab: { flex: 1, borderRadius: 999, overflow: "hidden", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  // Above the active tab's gradient.
  tabFace: { zIndex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  tabFocus: { backgroundColor: "rgba(162,89,255,0.12)" },
  tabRing: { borderWidth: 4, borderColor: "#2D73B5" },
});
