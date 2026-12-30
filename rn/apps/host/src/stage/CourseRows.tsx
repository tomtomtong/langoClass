// The Courses tab's list in the standard look, like a streaming app: one course up top in a big
// banner (today's pick of the lessons), then rows that scroll sideways: recently used, one for each
// theme (packages/core/src/host/courseThemes.ts), the teacher's own and everything. A row has its own
// kind of card (RowLook), so the page is not the same row over and over. On a TV the D-pad moves along a row and
// scrolls it; on the web the arrows beside each row's title scroll it too. The banner scrolls away
// with the rows, shrinking and fading as it goes, so the rows get the whole screen.
// The course picker of a class in progress (src/stage/CoursesStage.tsx) is the same list, with how
// far the class got in each course.
import { useRef, useState, type ReactNode } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Svg, { Path } from "react-native-svg";
import { courseKey, courseTags, episodeOf, libraryRows, themeRows, type CourseSummary, type CourseTag, type LibraryRow, type RowLook } from "@lango/core";
import { useI18n } from "@lango/ui";
import { FocusPressable } from "../FocusPressable.tsx";
import { Tick } from "./charts.tsx";
import { C, PillButton, STAGE_H, T } from "./kit.tsx";
import { Enter, prefersReducedMotion } from "./Impact.tsx";
import { Poster, PosterGlow } from "./Poster.tsx";
import { web } from "./css.ts";
import { shrinkBar } from "../tabs/travel.tsx";

export type CourseRow = { key: string; title: string; courses: CourseSummary[]; look?: RowLook };

// The rows by theme, with their titles; `above` is the look of the row right above them.
export const themedRows = (courses: CourseSummary[], t: (key: string) => string, above: RowLook | "" = ""): CourseRow[] => themeRows(courses, above).map(({ theme, look, courses: list }) => ({ key: theme, title: t(`library.theme.${theme}`), courses: list, look }));

// The Courses tab's rows, with their titles.
const FIXED: Partial<Record<LibraryRow["key"], string>> = { recent: "library.recent", mine: "library.myCourses", all: "library.all" };
export const courseRows = (courses: CourseSummary[], recent: CourseSummary[], t: (key: string) => string): CourseRow[] => libraryRows(courses, recent).map((row) => ({ ...row, title: t(FIXED[row.key] || `library.theme.${row.key}`) }));

// How much of a course the class did, 0 to 1, and in words.
export type CourseShare = { share: number; line: string };
type ShareOf = (course: CourseSummary) => CourseShare | null;

export type Box = { x: number; y: number; width: number; height: number };
function measure(view: View | null | undefined, then: (box: Box | null) => void) {
  if (!view) return then(null);
  view.measureInWindow((x, y, width, height) => then(width > 0 ? { x, y, width, height } : null));
}

// A card's width by its row's look. Its picture is as wide and always whole, 16:9 like a lesson's
// cover, so the lettering on it is never cut off; a tall card fills the rest with the picture's colours.
const CARD: Record<RowLook, number> = { wide: 400, small: 304, feature: 640, tall: 368 };
const TALL_HEAD = 92;
const TALL = 464;
const FEATURE = 512;
const GAP = 24;
const SIDE = 100;
const HERO = 430;
// Without the tab bar the Back button is under the list: a lower banner, so the title of the next
// row still shows above it.
const HERO_LOW = 350;
const pictureWidth = (height: number) => Math.round((height * 16) / 9);

export function CourseRows({
  hero,
  heroLabel,
  rows,
  filter,
  countLine,
  onOpen,
  shareOf = () => null,
  badgeOf = () => "",
  action,
  top = 60,
  bottom = 72,
  tabBar = true,
  cardId = (row, key) => `library-course-${row}-${key}`,
}: {
  hero: CourseSummary | null;
  // What the banner is: "Today's pick", or nothing for the first course.
  heroLabel: string;
  rows: CourseRow[];
  // The courses to filter and the tags to do it with (tagFilters); no filter without it.
  filter?: { courses: CourseSummary[]; tags: CourseTag[] };
  countLine: (course: CourseSummary) => string;
  // `from`: the pressed picture's place in the window, for it to fly from (src/stage/CourseDetail.tsx).
  onOpen: (course: CourseSummary, from: Box | null) => void;
  shareOf?: ShareOf;
  // A few words over a card's picture: that it is free for now, or when it opens.
  badgeOf?: (course: CourseSummary) => string;
  // The banner's button; on the Courses tab it opens the course.
  action?: { label: string; testID: string };
  // Where the list starts on the stage, and the room under its last row.
  top?: number;
  bottom?: number;
  // The tab bar is under the list, and shrinks as it scrolls.
  tabBar?: boolean;
  cardId?: (row: string, key: string) => string;
}) {
  const { t } = useI18n();
  const heroShare = hero ? shareOf(hero) : null;
  const high = tabBar ? HERO : HERO_LOW;
  const heroSide = pictureWidth(high);
  const heroPicture = useRef<View>(null);
  // Scrolling down shrinks the tab bar to its icons; scrolling up, or back at the top, opens it.
  const lastY = useRef(0);
  const onScrolled = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!tabBar) return;
    const now = event.nativeEvent.contentOffset.y;
    const moved = now - lastY.current;
    if (Math.abs(moved) < 8 && now > 40) return;
    lastY.current = now;
    shrinkBar(now > 40 && moved > 0);
  };
  const y = useRef(new Animated.Value(0)).current;
  // What is inside, and that it is an autoclass lesson: the card has no badge over its picture.
  const metaLine = (course: CourseSummary) => (course.lessonId ? `${t("host.autoclass")} · ${countLine(course)}` : countLine(course));
  // On a card: its first three tags, all that a small one has room for, and what is inside when there
  // is nothing to say but how it is taught.
  const tagLine = (course: CourseSummary) => {
    const tags = courseTags(course).slice(0, 3).map((tag) => t(`library.tag.${tag}`));
    return tags.length > 1 ? tags.join(" · ") : metaLine(course);
  };
  const [picked, setPicked] = useState<CourseTag | null>(null);
  // The tag can go when the list is loaded again.
  const tag = picked && filter?.tags.includes(picked) ? picked : null;
  const found = tag ? filter!.courses.filter((course) => courseTags(course).includes(tag)) : [];
  const still = prefersReducedMotion();
  // A tag brings the filter to the top, out from under the banner, so the courses get the screen.
  const page = useRef<ScrollView>(null);
  const under = hero ? high + (tabBar ? 28 : 20) : 0;
  const pick = (next: CourseTag | null) => {
    setPicked(next);
    if (next) page.current?.scrollTo({ y: under, animated: !still });
  };
  // As the banner scrolls out it lags behind the rows (they slide over it), shrinks and fades.
  const away = still
    ? undefined
    : {
        opacity: y.interpolate({ inputRange: [0, high * 0.85], outputRange: [1, 0], extrapolate: "clamp" }),
        transform: [
          { translateY: y.interpolate({ inputRange: [0, high], outputRange: [0, high * 0.45], extrapolate: "clamp" }) },
          { scale: y.interpolate({ inputRange: [0, high], outputRange: [1, 0.86], extrapolate: "clamp" }) },
        ],
      };
  return (
    <Animated.ScrollView
      ref={page}
      style={[s.scroller, { top: top - EDGE, height: (tabBar ? STAGE_H - 104 : FOOT) - top + EDGE }, tabBar ? FADE_Y : FADE_Y_LOW]}
      contentContainerStyle={{ paddingTop: EDGE, paddingBottom: bottom }}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: false, listener: onScrolled })}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
    >
      {hero && (
        <Animated.View style={away}>
          <Enter style={[s.hero, { height: high, marginBottom: tabBar ? 28 : 20 }, HERO_SHADOW]} from={{ y: 22 }} duration={550} ease="expo">
            {/* The banner takes its colour from the picture: a blurred, darkened copy behind it. */}
            <PosterGlow course={hero} style={s.heroGlow} />
            <View ref={heroPicture} collapsable={false} style={[s.heroPoster, { width: heroSide }, HERO_EDGE]}>
              <Poster course={hero} height={high} style={{ borderRadius: 0 }} />
            </View>
            <View style={[s.heroText, { width: 1720 - heroSide, height: high, gap: tabBar ? 12 : 8 }]}>
              {!!heroLabel && (
                <T w={800} size={24} color={C.yellow}>
                  {heroLabel}
                </T>
              )}
              <T size={tabBar ? 56 : 48} color="#FFFFFF" lines={tabBar ? 3 : 2} style={[{ lineHeight: tabBar ? 68 : 58 }, s.glow]} accessibilityRole="header">
                {hero.name || t("common.course")}
              </T>
              {!!badgeOf(hero) && (
                <View style={[s.badge, { position: "relative", left: 0, top: 0, alignSelf: "flex-start" }]}>
                  <T w={800} size={22} color={BADGE_INK}>
                    {badgeOf(hero)}
                  </T>
                </View>
              )}
              {(tabBar || !heroShare) && (
                <T w={800} size={24} color={SOFT} lines={tabBar ? undefined : 1}>
                  {metaLine(hero)}
                </T>
              )}
              {tabBar && !!hero.description && (
                <T w={700} size={22} color={SOFT} lines={2} style={{ lineHeight: 30 }}>
                  {hero.description}
                </T>
              )}
              {!!heroShare && (
                <View style={{ gap: 12, marginTop: 6 }}>
                  <ShareBar share={heroShare.share} height={12} />
                  <T w={800} size={22} color="#FFFFFF" lines={1}>
                    {heroShare.line}
                  </T>
                </View>
              )}
              <View style={{ marginTop: tabBar ? 18 : 10 }}>
                <PillButton label={action?.label ?? t("library.open")} onPress={() => measure(heroPicture.current, (from) => onOpen(hero, from))} height={76} size={30} width={400} tone={action ? "gold" : "purple"} next preferred testID={action?.testID ?? "library-hero"} />
              </View>
            </View>
          </Enter>
        </Animated.View>
      )}
      {!!filter?.tags.length && <Filter tags={filter.tags} on={tag} onPick={pick} />}
      {tag ? (
        <Enter key={tag} style={s.found} from={{ y: 18 }} duration={400} ease="expo">
          <RowHead title={t(`library.tag.${tag}`)} count={found.length} />
          <View style={s.grid}>
            {found.map((course) => (
              <CardButton key={courseKey(course)} course={course} look="wide" meta={tagLine(course)} share={shareOf(course)} badge={badgeOf(course)} onOpen={onOpen} testID={cardId("filter", courseKey(course))} />
            ))}
          </View>
        </Enter>
      ) : (
        <View style={{ gap: 26 }}>
          {rows.map((row, index) => (
            <Row key={row.key} row={row} index={index} metaLine={tagLine} onOpen={onOpen} shareOf={shareOf} badgeOf={badgeOf} cardId={cardId} />
          ))}
        </View>
      )}
    </Animated.ScrollView>
  );
}

// How far the class got, along the foot of a picture.
function ShareBar({ share, height }: { share: number; height: number }) {
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: "rgba(255,255,255,0.34)", overflow: "hidden" }}>
      <View style={{ width: `${Math.round(share * 100)}%`, height, borderRadius: height / 2, backgroundColor: C.yellow }} />
    </View>
  );
}

function RowHead({ title, count, children }: { title: string; count: number; children?: ReactNode }) {
  return (
    <View style={s.rowHead}>
      <T size={34} color="#FFFFFF" style={s.glow} accessibilityRole="header">
        {title}
      </T>
      <T w={800} size={22} color="rgba(255,255,255,0.8)" style={s.glow}>
        {count}
      </T>
      <View style={{ flex: 1 }} />
      {children}
    </View>
  );
}

function Row({ row, index, metaLine, onOpen, shareOf, badgeOf, cardId }: { row: CourseRow; index: number; metaLine: (course: CourseSummary) => string; onOpen: (course: CourseSummary, from: Box | null) => void; shareOf: ShareOf; badgeOf: (course: CourseSummary) => string; cardId: (row: string, key: string) => string }) {
  const look = row.look ?? "wide";
  const card = CARD[look];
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
  const page = Math.max(card + GAP, width - (card + GAP));
  const scroll = (dir: 1 | -1) => list.current?.scrollTo({ x: Math.max(0, x + dir * page), animated: true });
  return (
    <Enter from={{ y: 18 }} delay={120 + index * 80} duration={500} ease="expo">
      <RowHead title={row.title} count={row.courses.length}>
        {overflows && (
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Arrow dir={-1} on={canLeft} label={t("common.back")} onPress={() => scroll(-1)} testID={`row-${row.key}-left`} />
            <Arrow dir={1} on={canRight} label={t("common.next")} onPress={() => scroll(1)} testID={`row-${row.key}-right`} />
          </View>
        )}
      </RowHead>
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
          <CardButton key={courseKey(course)} course={course} look={look} meta={metaLine(course)} share={shareOf(course)} badge={badgeOf(course)} onOpen={onOpen} testID={cardId(row.key, courseKey(course))} />
        ))}
      </ScrollView>
    </Enter>
  );
}

// A card to press; it opens the course from its own picture.
function CardButton({ course, look, meta, share, badge, onOpen, testID }: { course: CourseSummary; look: RowLook; meta: string; share: CourseShare | null; badge: string; onOpen: (course: CourseSummary, from: Box | null) => void; testID: string }) {
  const { t } = useI18n();
  const picture = useRef<View | null>(null);
  return (
    <Pressable
      onPress={() => measure(picture.current, (from) => onOpen(course, from))}
      accessibilityRole="button"
      accessibilityLabel={[course.name, course.lessonId ? t("host.autoclass") : "", badge, share?.line].filter(Boolean).join(" · ")}
      testID={testID}
      style={({ pressed, focused, hovered }: any) => [{ width: CARD[look] }, LIFT, NO_OUTLINE, (pressed || focused || hovered) && s.cardLift]}
    >
      {({ pressed, focused }: any) => <Card course={course} look={look} meta={meta} share={share} badge={badge} focused={pressed || focused} picture={(view) => void (picture.current = view)} />}
    </Pressable>
  );
}

// The filter: one button for each tag worth having, in a line that scrolls sideways. One is on at a
// time; pressing it again, or "All", brings the rows back.
function Filter({ tags, on, onPick }: { tags: CourseTag[]; on: CourseTag | null; onPick: (tag: CourseTag | null) => void }) {
  const { t } = useI18n();
  return (
    <ScrollView horizontal style={[FADE_X, s.filter]} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: SIDE, paddingVertical: 8 }} accessibilityRole="radiogroup" accessibilityLabel={t("library.filter")}>
      {[null, ...tags].map((tag) => (
        <FocusPressable
          key={tag ?? "all"}
          onPress={() => onPick(tag === on ? null : tag)}
          accessibilityRole="radio"
          accessibilityState={{ checked: tag === on }}
          aria-checked={tag === on}
          testID={`library-filter-${tag ?? "all"}`}
          style={({ pressed, focused, hovered }: any) => [s.chip, NO_OUTLINE, hovered && s.chipHover, tag === on && s.chipOn, (pressed || focused) && s.chipFocus]}
        >
          <T w={800} size={24} color={tag === on ? C.primaryDeep : "#FFFFFF"} style={{ lineHeight: 32 }}>
            {t(tag ? `library.tag.${tag}` : "library.all")}
          </T>
        </FocusPressable>
      ))}
    </ScrollView>
  );
}

// One card. `picture` gets the picture itself, for the detail page to fly it from.
function Card({ course, look, meta, share, badge, focused, picture }: { course: CourseSummary; look: RowLook; meta: string; share: CourseShare | null; badge: string; focused: boolean; picture: (view: View | null) => void }) {
  const { t } = useI18n();
  const name = course.name || t("common.course");
  const height = Math.round((CARD[look] * 9) / 16);
  const line = share?.line || meta;
  const marks = (
    <>
      {!!badge && (
        <View style={s.badge}>
          <T w={800} size={18} color={BADGE_INK} lines={1}>
            {badge}
          </T>
        </View>
      )}
      {!!share && share.share > 0 && (
        <View style={s.cardShare}>
          <ShareBar share={share.share} height={10} />
        </View>
      )}
      {!!share && share.share >= 1 && (
        <View style={s.cardDone}>
          <Tick size={44} />
        </View>
      )}
    </>
  );
  if (look === "wide" || look === "small") {
    const small = look === "small";
    return (
      <View style={{ gap: 12 }}>
        <View ref={picture} collapsable={false} style={[s.picture, PICTURE_SHADOW, focused && s.pictureFocus]}>
          <Poster course={course} height={height} style={s.cardPoster} />
          {marks}
        </View>
        <View style={{ gap: 2, paddingHorizontal: 4 }}>
          <T size={small ? 20 : 24} color="#FFFFFF" lines={2} style={[{ lineHeight: small ? 27 : 31 }, s.glow]}>
            {name}
          </T>
          <T w={800} size={18} color={SOFT} lines={1} style={s.glow}>
            {line}
          </T>
        </View>
      </View>
    );
  }
  const tall = look === "tall";
  const number = tall ? episodeOf(course.name) : null;
  return (
    <View style={[s.picture, s.whole, PICTURE_SHADOW, focused && s.pictureFocus]}>
      <View style={[s.inside, { height: tall ? TALL : FEATURE }]}>
        <PosterGlow course={course} style={StyleSheet.absoluteFill} light />
        {tall && (
          <View style={s.tallHead}>
            {number != null && (
              <T size={76} color="#FFFFFF" style={[{ lineHeight: 88 }, s.glow]}>
                {number}
              </T>
            )}
          </View>
        )}
        <View ref={picture} collapsable={false} style={tall ? MELT_BOTH : MELT_FOOT}>
          <Poster course={course} height={height} style={{ borderRadius: 0 }} />
          {marks}
        </View>
        <View style={[s.words, tall && s.wordsTall]}>
          <T size={tall ? 26 : 32} color="#FFFFFF" lines={tall ? 3 : 2} style={[{ lineHeight: tall ? 34 : 42 }, tall && s.centred, s.glow]}>
            {name}
          </T>
          <T w={800} size={tall ? 18 : 21} color={SOFT} lines={1} style={[tall && s.centred, s.glow]}>
            {line}
          </T>
        </View>
      </View>
    </View>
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
// The list ends right above the Back button.
const FOOT = 946;
const FADE_Y_LOW = fade("to bottom", `transparent 0, #000 ${EDGE}px, #000 calc(100% - 24px), transparent 100%`);
const FADE_X = fade("to right", `transparent 0, #000 ${SIDE - 40}px, #000 calc(100% - ${SIDE - 40}px), transparent 100%`);
// The banner's picture melts into the glow at its left edge, before the lettering on a cover starts.
const HERO_EDGE = fade("to right", "transparent 0, #000 56px");
// A picture inside a card melts into the card's colour the same way.
const MELT_FOOT = fade("to bottom", "#000 calc(100% - 28px), transparent 100%");
const MELT_BOTH = fade("to bottom", "transparent 0, #000 18px, #000 calc(100% - 18px), transparent 100%");
const HERO_SHADOW = web({ boxShadow: "0 22px 50px rgba(0,0,0,0.38)" });
const PICTURE_SHADOW = web({ boxShadow: "0 10px 24px rgba(0,0,0,0.35)" });
const LIFT = prefersReducedMotion() ? null : web({ transition: "transform 180ms ease-out" });
// The ring on the picture shows the focus, not the browser's own box around the whole card.
const NO_OUTLINE = web({ outlineStyle: "none" });
// The banner's own colour, and the quieter text on it and on the dimmed picture.
const NIGHT = "#0E142C";
const SOFT = "rgba(255,255,255,0.82)";
const BADGE_INK = "#2A1238";

const s = StyleSheet.create({
  // From under the top bar to above the tab bar; the banner sits at its top, the rows below.
  scroller: { position: "absolute", left: 0, right: 0 },
  hero: { marginHorizontal: SIDE, borderRadius: 32, overflow: "hidden", backgroundColor: NIGHT },
  heroGlow: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  heroPoster: { position: "absolute", top: 0, right: 0 },
  heroText: { justifyContent: "center", paddingLeft: 56, paddingRight: 32 },
  // It ends before the sound button, which is beside it once the banner is scrolled away.
  filter: { marginBottom: 14, marginRight: 90 },
  chip: { height: 56, borderRadius: 28, paddingHorizontal: 21, justifyContent: "center", borderWidth: 3, borderColor: "transparent", backgroundColor: "rgba(255,255,255,0.14)" },
  chipHover: { backgroundColor: "rgba(255,255,255,0.24)" },
  chipOn: { backgroundColor: "#FFFFFF" },
  chipFocus: { borderColor: C.yellow },
  // High enough to scroll the banner away, however few courses there are.
  found: { minHeight: 780 },
  // Four wide cards to a line.
  grid: { flexDirection: "row", flexWrap: "wrap", columnGap: GAP, rowGap: 34, paddingHorizontal: SIDE, paddingTop: 16 },
  rowHead: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: SIDE, marginBottom: 4 },
  // Row titles sit on the dimmed picture (app/library.tsx), so they are white with a dark shadow.
  glow: { textShadowColor: "rgba(0,0,0,0.45)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 10 },
  arrow: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.92)", borderWidth: 2, borderColor: "rgba(162,89,255,0.3)" },
  arrowFocus: { borderColor: "#2D73B5", borderWidth: 4 },
  cardLift: { transform: [{ scale: 1.04 }] },
  // The ring sits outside the picture, so focusing a card on a TV never covers the cover.
  picture: { borderRadius: 18, borderWidth: 4, borderColor: "transparent", margin: -4 },
  pictureFocus: { borderColor: "#FFFFFF" },
  cardPoster: { borderRadius: 14 },
  whole: { borderRadius: 28 },
  inside: { borderRadius: 24, overflow: "hidden", backgroundColor: NIGHT },
  tallHead: { height: TALL_HEAD, paddingLeft: 22, justifyContent: "center" },
  words: { flex: 1, justifyContent: "center", gap: 8, paddingHorizontal: 30, paddingBottom: 12 },
  wordsTall: { alignItems: "center", paddingHorizontal: 22 },
  centred: { textAlign: "center" },
  cardShare: { position: "absolute", left: 14, right: 14, bottom: 14 },
  // Clear of the tick in the other corner.
  badge: { position: "absolute", left: 12, top: 12, maxWidth: "80%", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 5, backgroundColor: C.yellow },
  cardDone: { position: "absolute", right: 12, top: 12, borderRadius: 22, backgroundColor: "#FFFFFF" },
});
