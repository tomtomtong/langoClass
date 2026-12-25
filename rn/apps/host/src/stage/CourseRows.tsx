// The Courses tab's list in the standard look, like a streaming app: one course up top in a big
// banner (today's pick of the lessons), then rows that scroll sideways: recently used, autoclass
// lessons, the teacher's own and everything. On a TV the D-pad moves along a row and
// scrolls it; on the web the arrows beside each row's title scroll it too. The banner scrolls away
// with the rows, shrinking and fading as it goes, so the rows get the whole screen.
import { useRef, useState } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Svg, { Path } from "react-native-svg";
import { courseKey, type CourseSummary } from "@lango/core";
import { useI18n } from "@lango/ui";
import { C, PillButton, T } from "./kit.tsx";
import { Enter, prefersReducedMotion } from "./Impact.tsx";
import { Poster, PosterGlow } from "./Poster.tsx";
import { web } from "./css.ts";
import { shrinkBar } from "../tabs/travel.tsx";

export type CourseRow = { key: string; title: string; courses: CourseSummary[] };

export type Box = { x: number; y: number; width: number; height: number };
function measure(view: View | null | undefined, then: (box: Box | null) => void) {
  if (!view) return then(null);
  view.measureInWindow((x, y, width, height) => then(width > 0 ? { x, y, width, height } : null));
}

// The picture is the card: 16:9 like a lesson's cover, so the lettering on it is never cut off.
const CARD = 400;
const CARD_PICTURE = 225;
const GAP = 24;
const SIDE = 100;
const HERO = 430;
const HERO_PICTURE = Math.round((HERO * 16) / 9);

export function CourseRows({
  hero,
  heroLabel,
  rows,
  countLine,
  onOpen,
}: {
  hero: CourseSummary | null;
  // What the banner is: "Today's pick", or nothing for the first course.
  heroLabel: string;
  rows: CourseRow[];
  countLine: (course: CourseSummary) => string;
  // `from`: the pressed picture's place in the window, for it to fly from (src/stage/CourseDetail.tsx).
  onOpen: (course: CourseSummary, from: Box | null) => void;
}) {
  const { t } = useI18n();
  const heroPicture = useRef<View>(null);
  // Scrolling down shrinks the tab bar to its icons; scrolling up, or back at the top, opens it.
  const lastY = useRef(0);
  const onScrolled = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const now = event.nativeEvent.contentOffset.y;
    const moved = now - lastY.current;
    if (Math.abs(moved) < 8 && now > 40) return;
    lastY.current = now;
    shrinkBar(now > 40 && moved > 0);
  };
  const y = useRef(new Animated.Value(0)).current;
  // What is inside, and that it is an autoclass lesson: the card has no badge over its picture.
  const metaLine = (course: CourseSummary) => (course.lessonId ? `${t("host.autoclass")} · ${countLine(course)}` : countLine(course));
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
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: false, listener: onScrolled })}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
    >
      {hero && (
        <Animated.View style={away}>
          <Enter style={[s.hero, HERO_SHADOW]} from={{ y: 22 }} duration={550} ease="expo">
            {/* The banner takes its colour from the picture: a blurred, darkened copy behind it. */}
            <PosterGlow course={hero} style={s.heroGlow} />
            <View ref={heroPicture} collapsable={false} style={[s.heroPoster, HERO_EDGE]}>
              <Poster course={hero} height={HERO} style={{ borderRadius: 0 }} />
            </View>
            <View style={s.heroText}>
              {!!heroLabel && (
                <T w={800} size={24} color={C.yellow}>
                  {heroLabel}
                </T>
              )}
              <T size={56} color="#FFFFFF" lines={3} style={[{ lineHeight: 68 }, s.glow]} accessibilityRole="header">
                {hero.name || t("common.course")}
              </T>
              <T w={800} size={24} color={SOFT}>
                {metaLine(hero)}
              </T>
              {!!hero.description && (
                <T w={700} size={22} color={SOFT} lines={2} style={{ lineHeight: 30 }}>
                  {hero.description}
                </T>
              )}
              <View style={{ marginTop: 18 }}>
                <PillButton label={t("library.open")} onPress={() => measure(heroPicture.current, (from) => onOpen(hero, from))} height={76} size={30} width={400} next preferred testID="library-hero" />
              </View>
            </View>
          </Enter>
        </Animated.View>
      )}
      <View style={{ gap: 26 }}>
        {rows.map((row, index) => (
          <Row key={row.key} row={row} index={index} metaLine={metaLine} onOpen={onOpen} />
        ))}
      </View>
    </Animated.ScrollView>
  );
}

function Row({ row, index, metaLine, onOpen }: { row: CourseRow; index: number; metaLine: (course: CourseSummary) => string; onOpen: (course: CourseSummary, from: Box | null) => void }) {
  const pictures = useRef(new Map<string, View | null>());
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
        contentContainerStyle={{ gap: GAP, paddingHorizontal: SIDE, paddingVertical: 16 }}
      >
        {row.courses.map((course) => (
          <Pressable
            key={courseKey(course)}
            onPress={() => measure(pictures.current.get(courseKey(course)), (from) => onOpen(course, from))}
            accessibilityRole="button"
            accessibilityLabel={course.lessonId ? `${course.name} · ${t("host.autoclass")}` : course.name}
            testID={`library-course-${row.key}-${courseKey(course)}`}
            style={({ pressed, focused, hovered }: any) => [s.card, LIFT, NO_OUTLINE, (pressed || focused || hovered) && s.cardLift]}
          >
            {({ pressed, focused }: any) => (
              <>
                <View ref={(view) => void pictures.current.set(courseKey(course), view)} collapsable={false} style={[s.picture, PICTURE_SHADOW, (pressed || focused) && s.pictureFocus]}>
                  <Poster course={course} height={CARD_PICTURE} style={s.cardPoster} />
                </View>
                <View style={{ gap: 2, paddingHorizontal: 4 }}>
                  <T size={24} color="#FFFFFF" lines={2} style={[{ lineHeight: 31 }, s.glow]}>
                    {course.name || t("common.course")}
                  </T>
                  <T w={800} size={18} color={SOFT} lines={1} style={s.glow}>
                    {metaLine(course)}
                  </T>
                </View>
              </>
            )}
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
// The banner's picture melts into the glow at its left edge, before the lettering on a cover starts.
const HERO_EDGE = fade("to right", "transparent 0, #000 56px");
const HERO_SHADOW = web({ boxShadow: "0 22px 50px rgba(0,0,0,0.38)" });
const PICTURE_SHADOW = web({ boxShadow: "0 10px 24px rgba(0,0,0,0.35)" });
const LIFT = prefersReducedMotion() ? null : web({ transition: "transform 180ms ease-out" });
// The ring on the picture shows the focus, not the browser's own box around the whole card.
const NO_OUTLINE = web({ outlineStyle: "none" });
// The banner's own colour, and the quieter text on it and on the dimmed picture.
const NIGHT = "#0E142C";
const SOFT = "rgba(255,255,255,0.82)";

const s = StyleSheet.create({
  // From under the top bar to above the tab bar; the banner sits at its top, the rows below.
  scroller: { position: "absolute", top: 60 - EDGE, left: 0, right: 0, height: 876 + EDGE + 40 },
  hero: { marginHorizontal: SIDE, marginBottom: 28, height: HERO, borderRadius: 32, overflow: "hidden", backgroundColor: NIGHT },
  heroGlow: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  heroPoster: { position: "absolute", top: 0, right: 0, width: HERO_PICTURE },
  heroText: { width: 1720 - HERO_PICTURE, height: HERO, justifyContent: "center", gap: 12, paddingLeft: 56, paddingRight: 32 },
  rowHead: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: SIDE, marginBottom: 4 },
  // Row titles sit on the dimmed picture (app/library.tsx), so they are white with a dark shadow.
  glow: { textShadowColor: "rgba(0,0,0,0.45)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 10 },
  arrow: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.92)", borderWidth: 2, borderColor: "rgba(162,89,255,0.3)" },
  arrowFocus: { borderColor: "#2D73B5", borderWidth: 4 },
  card: { width: CARD, gap: 12 },
  cardLift: { transform: [{ scale: 1.04 }] },
  // The ring sits outside the picture, so focusing a card on a TV never covers the cover.
  picture: { borderRadius: 18, borderWidth: 4, borderColor: "transparent", margin: -4 },
  pictureFocus: { borderColor: "#FFFFFF" },
  cardPoster: { borderRadius: 14 },
});
