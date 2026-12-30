// Moving between the tabs before a class (src/HomeTabs.tsx). The five tabs are five places along one
// wide sky: changing tab pans the sky, slides the page out one way and the next one in from the
// other, and moves the tab bar's pill, all from the shared values here, so the movement carries on
// while one route is swapped for the next. The Courses tab is the same sky at night.
// With "reduce motion" on, and in the elderly look, tabs change at once.
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { Animated, Easing, PanResponder, Platform, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import type { HomeTab } from "../HostSession.tsx";
import { FAMILY } from "../family.ts";
import { ART, BACKGROUNDS, Stage } from "../stage/kit.tsx";
import { Float, prefersReducedMotion } from "../stage/Impact.tsx";

// The Courses tab is /library: /courses is the class's course picker once a room is open.
export const TAB_PATHS: Record<HomeTab, "/home" | "/library" | "/classes" | "/progress" | "/account" | "/play" | "/play/courses" | "/play/settings"> = FAMILY
  ? { home: "/play", courses: "/play/courses", classes: "/play", progress: "/play", account: "/play/settings" }
  : {
      home: "/home",
      courses: "/library",
      classes: "/classes",
      progress: "/progress",
      account: "/account",
    };
// The family host has no classes or progress.
export const TAB_ORDER: HomeTab[] = FAMILY ? ["home", "courses", "account"] : ["home", "courses", "classes", "progress", "account"];
const NIGHT_TAB: HomeTab = "courses";

// Two routes' views share these while one replaces the other, so they stay on the JS driver.
const JS = { useNativeDriver: false } as const;
// Where the world is, in tabs: 0 is Home, the last is Settings.
export const place = new Animated.Value(0);
// The page: 0 at rest, -1 gone to the left, 1 gone to the right.
const travel = new Animated.Value(0);
// A page opened from somewhere else (sign-in, the end of a class) rises into place.
const rise = new Animated.Value(1);
// 1 on the Courses tab.
export const night = new Animated.Value(0);
// 1 while the tab bar is shrunk to its icons (the Courses rows are being scrolled).
export const compact = new Animated.Value(0);
// Plays the icon of the tab being opened.
export const iconPlay = new Animated.Value(1);

// React Native stops a value's animation when the last view using it goes, which is what happens
// between one route and the next. This view (app/_layout.tsx) never goes, so the movement carries on.
export function TravelKeeper() {
  return <Animated.View style={{ position: "absolute", width: 0, height: 0, opacity: rise, transform: [place, travel, night, compact, iconPlay].map((value) => ({ translateX: value })) }} pointerEvents="none" />;
}

const LEAVE_MS = 130;
const ARRIVE_MS = 520;
const GLIDE = Easing.bezier(0.22, 1, 0.36, 1);

// The tab on its way, and which side it comes from.
let going: { tab: HomeTab; dir: 1 | -1 } | null = null;
let swap: ReturnType<typeof setTimeout> | null = null;

export function goTab(tab: HomeTab, active: HomeTab) {
  if (tab === (going?.tab ?? active)) return;
  if (swap) clearTimeout(swap);
  if (tab === active) {
    // Pressed the way back before the page had left.
    going = null;
    settle(active);
    return;
  }
  const index = TAB_ORDER.indexOf(tab);
  if (prefersReducedMotion()) {
    router.replace(TAB_PATHS[tab]);
    return;
  }
  const dir = index > TAB_ORDER.indexOf(active) ? 1 : -1;
  going = { tab, dir };
  iconPlay.setValue(0);
  Animated.parallel([
    Animated.timing(place, { toValue: index, duration: 620, easing: GLIDE, ...JS }),
    Animated.timing(night, { toValue: tab === NIGHT_TAB ? 1 : 0, duration: 420, easing: Easing.inOut(Easing.quad), ...JS }),
    Animated.timing(compact, { toValue: 0, duration: 260, easing: GLIDE, ...JS }),
    Animated.timing(iconPlay, { toValue: 1, duration: 720, easing: Easing.linear, ...JS }),
  ]).start();
  Animated.timing(travel, { toValue: -dir, duration: LEAVE_MS, easing: Easing.in(Easing.quad), ...JS }).start();
  // On a timer, not the animation's end: animation frames stop in a background window.
  swap = setTimeout(() => {
    swap = null;
    router.replace(TAB_PATHS[tab]);
  }, LEAVE_MS);
}

// Back to rest on `tab`.
function settle(tab: HomeTab) {
  Animated.parallel([
    Animated.timing(place, { toValue: TAB_ORDER.indexOf(tab), duration: 360, easing: GLIDE, ...JS }),
    Animated.timing(travel, { toValue: 0, duration: 360, easing: GLIDE, ...JS }),
    Animated.timing(night, { toValue: tab === NIGHT_TAB ? 1 : 0, duration: 240, ...JS }),
  ]).start();
}

function arrive(tab: HomeTab) {
  if (going?.tab === tab) {
    const { dir } = going;
    going = null;
    rise.setValue(1);
    travel.stopAnimation();
    travel.setValue(dir);
    Animated.timing(travel, { toValue: 0, duration: ARRIVE_MS, easing: GLIDE, ...JS }).start();
    return;
  }
  going = null;
  for (const value of [place, travel, night, compact]) value.stopAnimation();
  place.setValue(TAB_ORDER.indexOf(tab));
  travel.setValue(0);
  night.setValue(tab === NIGHT_TAB ? 1 : 0);
  compact.setValue(0);
  iconPlay.setValue(1);
  if (prefersReducedMotion()) {
    rise.setValue(1);
    return;
  }
  rise.setValue(0);
  Animated.timing(rise, { toValue: 1, duration: 680, easing: GLIDE, ...JS }).start();
}

let shrunk = false;
export function shrinkBar(on: boolean) {
  if (on === shrunk) return;
  shrunk = on;
  Animated.timing(compact, { toValue: on ? 1 : 0, duration: prefersReducedMotion() ? 0 : 320, easing: GLIDE, ...JS }).start();
}

// A finger can drag the page to the next tab. Not with a mouse, where a drag selects or scrolls.
const TOUCH = Platform.OS === "web" ? typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches : !Platform.isTV;

function useSwipe(tab: HomeTab, enabled: boolean) {
  const { width } = useWindowDimensions();
  const at = useRef({ tab, width });
  at.current = { tab, width };
  return useMemo(() => {
    if (!TOUCH || !enabled) return {};
    const neighbour = (dx: number): HomeTab | undefined => TAB_ORDER[TAB_ORDER.indexOf(at.current.tab) + (dx < 0 ? 1 : -1)];
    const back = () => settle(at.current.tab);
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => !going && Math.abs(g.dx) > 18 && Math.abs(g.dx) > Math.abs(g.dy) * 1.8,
      onPanResponderMove: (_, g) => {
        // At the first and last tab the page gives a little and no more.
        const part = (g.dx / at.current.width) * (neighbour(g.dx) ? 1 : 0.2);
        travel.setValue(Math.max(-0.8, Math.min(0.8, part * 1.4)));
        place.setValue(TAB_ORDER.indexOf(at.current.tab) - part);
      },
      onPanResponderRelease: (_, g) => {
        const next = neighbour(g.dx);
        const far = Math.abs(g.dx) > at.current.width * 0.18 || Math.abs(g.vx) > 0.5;
        if (next && far && Math.sign(g.vx || g.dx) === Math.sign(g.dx)) goTab(next, at.current.tab);
        else back();
      },
      onPanResponderTerminate: back,
    }).panHandlers;
  }, [enabled]);
}

// One tab's page: the sky behind it (panned to this tab) and the 1920 x 1080 stage.
export function TabStage({ tab, children, onBack, swipe = true }: { tab: HomeTab; children: ReactNode; onBack?: (() => void) | null; swipe?: boolean }) {
  // Before the first paint, so the page never shows at rest and then jumps.
  useLayoutEffect(() => {
    shrunk = false;
    arrive(tab);
  }, [tab]);
  const handlers = useSwipe(tab, swipe);
  return (
    <View style={{ flex: 1 }} {...handlers}>
      <Stage backdrop={<World />} onBack={onBack}>
        <Stars />
        {children}
      </Stage>
    </View>
  );
}

const PAN = 0.14;
function World() {
  const { width, height } = useWindowDimensions();
  const last = TAB_ORDER.length - 1;
  const x = place.interpolate({ inputRange: [0, last], outputRange: [0, -width * PAN], extrapolate: "clamp" });
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: "hidden", backgroundColor: "#7DB6EC" }]} pointerEvents="none">
      <Animated.View style={{ position: "absolute", top: 0, left: 0, width: width * (1 + PAN), height, transform: [{ translateX: x }] }}>
        <Image source={BACKGROUNDS.sky} style={{ width: "100%", height: "100%" }} contentFit="cover" accessible={false} />
      </Animated.View>
      {/* Clear sky behind the page's title. */}
      <LinearGradient colors={["rgba(98,180,234,0.96)", "rgba(110,187,235,0.82)", "rgba(120,192,236,0)"]} locations={[0, 0.55, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, height: height * 0.34 }} />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: night }]}>
        <LinearGradient colors={["#0B1030", "#171A44", "#35205F"]} style={[StyleSheet.absoluteFill, { opacity: 0.95 }]} />
      </Animated.View>
    </View>
  );
}

// The stars sit nearer than the sky, so they pass by faster. They are out of the way at night.
function Stars() {
  const last = TAB_ORDER.length - 1;
  const x = place.interpolate({ inputRange: [0, last], outputRange: [90, -620] });
  const opacity = night.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity, transform: [{ translateX: x }] }]} pointerEvents="none">
      <Float style={{ position: "absolute", top: 70, left: 1560, width: 90, height: 90 }} delay={400}>
        <Image source={ART.star1} style={{ width: 90, height: 90 }} contentFit="contain" accessible={false} />
      </Float>
      <Float style={{ position: "absolute", top: 128, left: 1330, width: 52, height: 52 }}>
        <Image source={ART.sparkle} style={{ width: 52, height: 52 }} contentFit="contain" accessible={false} />
      </Float>
      <Float style={{ position: "absolute", top: 60, left: 2080, width: 64, height: 64 }} delay={900}>
        <Image source={ART.sparkle} style={{ width: 64, height: 64 }} contentFit="contain" accessible={false} />
      </Float>
    </Animated.View>
  );
}

// A piece of a tab's page. It travels with the page; a deeper piece starts further away, so the
// pieces come in one after the other.
export function Slide({ depth = 0, style, children, pointerEvents, testID }: { depth?: number; style?: StyleProp<ViewStyle>; children?: ReactNode; pointerEvents?: "box-none" | "none" | "auto"; testID?: string }) {
  const motion = useMemo(() => {
    const far = 150 + depth * 130;
    return {
      opacity: Animated.multiply(
        travel.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0], extrapolate: "clamp" }),
        rise.interpolate({ inputRange: [0, 0.6], outputRange: [0, 1], extrapolate: "clamp" })
      ),
      transform: [
        { translateX: travel.interpolate({ inputRange: [-1, 0, 1], outputRange: [-far, 0, far] }) },
        { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [30 + depth * 26, 0] }) },
      ],
    };
  }, [depth]);
  return (
    <Animated.View style={[style, motion]} pointerEvents={pointerEvents} testID={testID}>
      {children}
    </Animated.View>
  );
}

// Runs `play` once the page has come to rest, so a chart draws where it can be seen.
export function useArrived(play: () => void | (() => void), deps: unknown[]) {
  useEffect(() => {
    let stop: void | (() => void);
    const timer = setTimeout(() => (stop = play()), prefersReducedMotion() ? 0 : 220);
    return () => {
      clearTimeout(timer);
      stop?.();
    };
  }, deps);
}
