// The Courses tab's list in the standard look, like a streaming app: one course up top in a big
// banner (the last one used, else the first), then rows that scroll sideways: recently used, the
// teacher's own, autoclass lessons and everything. On a TV the D-pad moves along a row and
// scrolls it; on the web the arrows beside each row's title scroll it too. The banner scrolls away
// with the rows, shrinking and fading as it goes, so the rows get the whole screen.
import { useRef, useState } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Svg, { Path } from "react-native-svg";
import { courseKey, type CourseSummary } from "@lango/core";
import { useI18n } from "@lango/ui";
import { C, PillButton, T } from "./kit.tsx";
import { Enter, prefersReducedMotion } from "./Impact.tsx";
import { Poster } from "./Poster.tsx";
import { web } from "./css.ts";

export type CourseRow = { key: string; title: string; courses: CourseSummary[] };

const CARD = 300;
const GAP = 22;
const SIDE = 100;
const HERO = 340;

export function CourseRows({
  hero,
  heroLabel,
  rows,
  countLine,
  onOpen,
}: {
  hero: CourseSummary | null;
  // What the banner is: "Continue / recently used", or nothing for the first course.
  heroLabel: string;
  rows: CourseRow[];
  countLine: (course: CourseSummary) => string;
  onOpen: (course: CourseSummary) => void;
}) {
  const { t } = useI18n();
  const y = useRef(new Animated.Value(0)).current;
  // As the banner scrolls out it lags behind the rows (they slide over it), shrinks and fades.
  const still = prefersReducedMotion();
  const away = still
    ? undefined
    : {
        opacity: y.interpolate({ inputRange: [0, HERO * 0.85], outputRange: [1, 0], extrapolate: "clamp" }),
        transform: [
          { translateY: y.interpolate({ inputRange: [0, HERO], outputRange: [0, HERO * 0.45], extrapolate: "clamp" }) },
          { scale: y.interpolate({ inputRange: [0, HERO], outputRange: [1, 0.86], extrapolate: "clamp" }) },
        ],
      };
  return (
    <Animated.ScrollView
      style={[s.scroller, FADE_Y]}
      contentContainerStyle={{ paddingTop: EDGE, paddingBottom: 72 }}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: false })}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
    >
      {hero && (
        <Animated.View style={away}>
          <Enter style={[s.hero, HERO_SHADOW]} from={{ y: 22 }} duration={550} ease="expo">
            <View style={s.heroText}>
              {!!heroLabel && (
                <T w={800} size={24} color={hero.lessonId ? C.teal : C.primary}>
                  {heroLabel}
                </T>
              )}
              <T size={48} color={C.title} lines={2} style={{ lineHeight: 56 }} accessibilityRole="header">
                {hero.name || t("common.course")}
              </T>
              <T w={800} size={24} color={C.inkStrong}>
                {hero.lessonId ? `${t("host.autoclass")} · ${countLine(hero)}` : countLine(hero)}
              </T>
              {!!hero.description && (
                <T w={700} size={22} color={C.ink} lines={2} style={{ lineHeight: 30 }}>
                  {hero.description}
                </T>
              )}
              <View style={{ flex: 1 }} />
              <PillButton label={t("library.open")} onPress={() => onOpen(hero)} height={72} size={28} width={400} next preferred testID="library-hero" />
            </View>
            <Poster course={hero} height={272} style={s.heroPoster} />
          </Enter>
        </Animated.View>
      )}
      <View style={{ gap: 26 }}>
        {rows.map((row, index) => (
          <Row key={row.key} row={row} index={index} countLine={countLine} onOpen={onOpen} />
        ))}
      </View>
    </Animated.ScrollView>
  );
}

function Row({ row, index, countLine, onOpen }: { row: CourseRow; index: number; countLine: (course: CourseSummary) => string; onOpen: (course: CourseSummary) => void }) {
  const { t } = useI18n();
  const list = useRef<ScrollView>(null);
  const [x, setX] = useState(0);
  // The row's own size and its cards' width, as laid out; until both are known there are no arrows.
  const [width, setWidth] = useState(0);
  const [content, setContent] = useState(0);
  const overflows = width > 0 && content > width + 4;
  const canLeft = overflows && x > 4;
  const canRight = overflows && x + width < content - 4;
  // A page is the cards that fit, less one, so the last card seen stays in sight.
  const page = Math.max(CARD + GAP, width - (CARD + GAP));
  const scroll = (dir: 1 | -1) => list.current?.scrollTo({ x: Math.max(0, x + dir * page), animated: true });
  return (
    <Enter from={{ y: 18 }} delay={120 + index * 80} duration={500} ease="expo">
      <View style={s.rowHead}>
        <T size={34} color="#FFFFFF" style={s.glow} accessibilityRole="header">
          {row.title}
        </T>
        <T w={800} size={22} color="rgba(255,255,255,0.8)" style={s.glow}>
          {row.courses.length}
        </T>
        <View style={{ flex: 1 }} />
        {overflows && (
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Arrow dir={-1} on={canLeft} label={t("common.back")} onPress={() => scroll(-1)} testID={`row-${row.key}-left`} />
            <Arrow dir={1} on={canRight} label={t("common.next")} onPress={() => scroll(1)} testID={`row-${row.key}-right`} />
          </View>
        )}
      </View>
      <ScrollView
        ref={list}
        horizontal
        style={FADE_X}
        showsHorizontalScrollIndicator={false}
        onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
        onContentSizeChange={(contentWidth: number) => setContent(contentWidth)}
        onScroll={(event: NativeSyntheticEvent<NativeScrollEvent>) => setX(event.nativeEvent.contentOffset.x)}
        scrollEventThrottle={32}
        contentContainerStyle={{ gap: GAP, paddingHorizontal: SIDE, paddingVertical: 10 }}
      >
        {row.courses.map((course) => (
          <Pressable
            key={courseKey(course)}
            onPress={() => onOpen(course)}
            accessibilityRole="button"
            accessibilityLabel={course.lessonId ? `${course.name} · ${t("host.autoclass")}` : course.name}
            testID={`library-course-${row.key}-${courseKey(course)}`}
            style={({ pressed, focused }: any) => [s.card, !!course.lessonId && s.lessonCard, (pressed || focused) && s.cardFocus]}
          >
            <Poster course={course} height={168} />
            {!!course.lessonId && (
              <View style={s.tag}>
                <T w={800} size={15} color="#FFFFFF">
                  {t("host.autoclass")}
                </T>
              </View>
            )}
            <T size={24} color={C.ink} lines={2} style={{ lineHeight: 30 }}>
              {course.name || t("common.course")}
            </T>
            <T w={800} size={17} color={C.inkStrong}>
              {countLine(course)}
            </T>
          </Pressable>
        ))}
      </ScrollView>
    </Enter>
  );
}

function Arrow({ dir, on, label, onPress, testID }: { dir: 1 | -1; on: boolean; label: string; onPress: () => void; testID: string }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!on}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !on }}
      testID={testID}
      style={({ pressed, focused }: any) => [s.arrow, !on && { opacity: 0.4 }, (pressed || focused) && s.arrowFocus]}
    >
      <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
        <Path d={dir === 1 ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} stroke={C.primaryDeep} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Pressable>
  );
}

// The scroll areas fade out at their edges instead of cutting the cards off: the rows at the top
// and above the tab bar, each row at the sides (inside its side margin, so a row at rest is clear).
const EDGE = 20;
const fade = (dir: string, stops: string) => {
  const mask = `linear-gradient(${dir}, ${stops})`;
  return web({ WebkitMaskImage: mask, maskImage: mask });
};
const FADE_Y = fade("to bottom", `transparent 0, #000 ${EDGE}px, #000 calc(100% - 110px), transparent 100%`);
const FADE_X = fade("to right", `transparent 0, #000 ${SIDE - 40}px, #000 calc(100% - ${SIDE - 40}px), transparent 100%`);
const HERO_SHADOW = web({ boxShadow: "inset 0 0 0 3px rgba(255,255,255,0.55), 0 18px 40px rgba(0,0,0,0.16)" });

const s = StyleSheet.create({
  // From under the top bar to above the tab bar; the banner sits at its top, the rows below.
  scroller: { position: "absolute", top: 60 - EDGE, left: 0, right: 0, height: 876 + EDGE + 40 },
  // At least HERO tall, taller when a long name and description need it, so the button stays inside.
  hero: { marginHorizontal: SIDE, marginBottom: 24, minHeight: HERO, flexDirection: "row", gap: 40, padding: 30, borderRadius: 36, borderWidth: 4, borderColor: "rgba(162,89,255,0.35)", backgroundColor: "rgba(255,255,255,0.95)" },
  heroText: { flex: 1, gap: 10, paddingLeft: 14, paddingVertical: 6 },
  heroPoster: { width: 560, alignSelf: "center" },
  rowHead: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: SIDE, marginBottom: 4 },
  // Row titles sit on the dimmed picture (app/library.tsx), so they are white with a dark shadow.
  glow: { textShadowColor: "rgba(0,0,0,0.45)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 10 },
  arrow: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.92)", borderWidth: 2, borderColor: "rgba(162,89,255,0.3)" },
  arrowFocus: { borderColor: "#2D73B5", borderWidth: 4 },
  card: { width: CARD, padding: 14, gap: 8, borderRadius: 24, borderWidth: 2, borderColor: "rgba(162,89,255,0.35)", backgroundColor: "rgba(255,255,255,0.95)" },
  lessonCard: { borderColor: C.teal, backgroundColor: C.tealSoft },
  cardFocus: { borderColor: "#2D73B5", borderWidth: 3, transform: [{ translateY: -4 }, { scale: 1.03 }] },
  tag: { position: "absolute", top: 24, left: 24, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: C.teal },
});
