// The course as a journey, in the standard look: one road through the sky with a stop for each
// section. The ring round a stop is how much of it the class did, the road behind the class is gold,
// and Uncle Tommy stands at the stop the class is at. The gold button starts the next exercise at
// once; pressing a stop slides its exercises in from the right, with the road still in sight.
import { forwardRef, useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path, type CircleProps, type PathProps } from "react-native-svg";
import { exerciseSubtitleKey, hostModeOf, normalizeExerciseType, type CmsExercise, type SectionCard } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../HostSession.tsx";
import { mediaUrl } from "../mediaUrl.ts";
import { LILAC, LILAC_DEEP, PANEL_SHADOW } from "../tabs/parts.tsx";
import { Pips, Tick } from "./charts.tsx";
import { web } from "./css.ts";
import { Enter, prefersReducedMotion } from "./Impact.tsx";
import { BACKGROUNDS, C, PillButton, RoomBar, STAGE_W, Stage, T, Toast, TommySprite } from "./kit.tsx";
import { CREAM, GLIDE, SHOW, useGlide } from "./show.tsx";

// The map: stops go up and down along the road.
const FACE = 216;
const BAND = 18;
const RING = FACE + BAND * 2 + 12;
const HIGH = 392;
const LOW = 598;
const LABEL_W = 330;
const STEP_MIN = 346;
const STEP_MAX = 560;
const EDGE = SHOW.left + LABEL_W / 2;
const TOMMY = 128;
// Where the picked stop stands while its exercises are open, and the panel beside it.
const PICKED_X = 500;
const PANEL = { left: 1010, top: 112, width: 850, height: 940 } as const;

// public/host.js sectionBanner.
function bannerOf(section: unknown): string {
  const x = (section || {}) as Record<string, unknown>;
  return String(x.banner || x.bannerUrl || x.thumbnail || x.image || "");
}

// public/host.js exercisePointsValue.
function exercisePoints(exercise: CmsExercise): number {
  const type = normalizeExerciseType(exercise?.type);
  if (type === "video") return 200;
  if (type === "slides" || type === "autoclass") return 0;
  if (type === "fastmcquiz") return 500;
  if (type === "buzzin" || type === "openanswer" || type === "mcquiz") return 300;
  return 100 * Math.max(1, (exercise?.items || []).length);
}

export type NextUp = { card: SectionCard; exercise: CmsExercise };

export function SectionsStage({
  courseName,
  cards,
  loading,
  error,
  selectedId,
  unlockingId = null,
  panelOpen,
  exercises,
  chosenId,
  isDone,
  next,
  startBusy,
  startError,
  onSection,
  onExercise,
  onStart,
  onStartNext,
  onClosePanel,
  onRetry,
  onBack,
}: {
  courseName: string;
  cards: SectionCard[];
  loading: boolean;
  error: string;
  selectedId: number | null;
  // The section opening up as the class moves into it: its lock comes off here.
  unlockingId?: number | null;
  panelOpen: boolean;
  exercises: CmsExercise[];
  chosenId: number | null;
  isDone: (exercise: CmsExercise) => boolean;
  // The first exercise not done yet; null once the course is finished.
  next: NextUp | null;
  startBusy: boolean;
  startError: string;
  onSection: (card: SectionCard) => void;
  onExercise: (exercise: CmsExercise) => void;
  onStart: () => void;
  onStartNext: () => void;
  onClosePanel: () => void;
  onRetry: () => void;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const done = cards.filter((card) => card.complete).length;
  const picked = panelOpen ? cards.find((card) => Number(card.section.id) === selectedId) || null : null;
  return (
    <Stage backdrop={<DaySky />} onBack={panelOpen ? onClosePanel : onBack}>
      {cards.length > 0 && <Journey cards={cards} picked={picked} here={next?.card || null} unlockingId={unlockingId} onSection={onSection} onClose={onClosePanel} />}

      <Enter style={s.head} from={{ y: -14 }} duration={480} ease="expo" pointerEvents="none">
        <T size={54} color={C.title} lines={1} style={s.title} accessibilityRole="header">
          {courseName || t("section.journey")}
        </T>
        {cards.length > 0 && (
          <View style={s.fact}>
            <T size={40} color={C.title}>
              {`${done} / ${cards.length}`}
            </T>
            <T w={800} size={26} color={C.inkStrong}>
              {t("section.progressLabel")}
            </T>
          </View>
        )}
      </Enter>

      {!cards.length && !error && (
        <View style={s.message}>
          <View style={[s.pill, SOFT_SHADOW]}>
            <T size={34} color={C.title} accessibilityLiveRegion="polite">
              {t(loading ? "section.loading" : "section.none")}
            </T>
          </View>
        </View>
      )}
      {!!error && (
        <View style={s.message}>
          <View style={[s.pill, SOFT_SHADOW]}>
            <T size={30} color="#A82347" accessibilityLiveRegion="polite">
              {error}
            </T>
          </View>
          <PillButton label={t("host.retry")} onPress={onRetry} tone="ghost" width={260} height={76} size={30} testID="retry" />
        </View>
      )}

      <View style={s.foot} pointerEvents="box-none">
        <PillButton label={t("common.course")} onPress={onBack} tone="ghost" height={76} size={30} back testID="back" />
        <View style={s.status} pointerEvents="none">
          {!!next && !picked && (
            <Enter style={[s.pill, SOFT_SHADOW]} from={{ y: 18 }} delay={420} duration={480} ease="expo">
              <T w={800} size={26} color={C.primary} lines={1}>
                {t("section.upNextKicker")}
              </T>
              <T size={32} color={C.title} lines={1} style={{ flexShrink: 1 }}>
                {next.exercise.title || t("section.upNextFallback")}
              </T>
            </Enter>
          )}
        </View>
        {!!next && !picked && <PillButton label={startBusy ? t("section.starting") : t("section.startExercise")} onPress={onStartNext} disabled={startBusy} tone="gold" height={76} size={32} next preferred testID="start-next" />}
      </View>
      {!!startError && !picked && <Toast text={startError} tone="wrong" />}

      {picked && (
        <ExercisePanel
          key={picked.section.id}
          card={picked}
          exercises={exercises}
          chosenId={chosenId}
          isDone={isDone}
          startBusy={startBusy}
          startError={startError}
          onExercise={onExercise}
          onStart={onStart}
          onClose={onClosePanel}
        />
      )}
      <RoomBar withClass />
    </Stage>
  );
}

function DaySky() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image source={BACKGROUNDS.sky} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
      {/* Clear sky behind the title, and a little haze so the road stands out from the picture. */}
      <LinearGradient colors={["rgba(98,180,234,0.96)", "rgba(110,187,235,0.7)", "rgba(196,226,250,0.42)", "rgba(196,226,250,0.3)"]} locations={[0, 0.14, 0.34, 1]} style={StyleSheet.absoluteFill} />
    </View>
  );
}

// ---- The road and its stops ----

type Stop = { x: number; y: number };

// One stop to the next: level at both ends, so the road runs through every stop smoothly.
function roadPath(stops: Stop[]): string {
  return stops.map((to, i) => (i === 0 ? `M${to.x},${to.y}` : `C${(stops[i - 1].x + to.x) / 2},${stops[i - 1].y} ${(stops[i - 1].x + to.x) / 2},${to.y} ${to.x},${to.y}`)).join(" ");
}
function roadLength(stops: Stop[]): number {
  let sum = 0;
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1];
    const b = stops[i];
    const m = (a.x + b.x) / 2;
    let px = a.x;
    let py = a.y;
    for (let k = 1; k <= 40; k++) {
      const u = k / 40;
      const v = 1 - u;
      const x = v * v * v * a.x + 3 * v * v * u * m + 3 * v * u * u * m + u * u * u * b.x;
      const y = v * v * v * a.y + 3 * v * v * u * a.y + 3 * v * u * u * b.y + u * u * u * b.y;
      sum += Math.hypot(x - px, y - py);
      px = x;
      py = y;
    }
  }
  return sum;
}

function Journey({ cards, picked, here, unlockingId, onSection, onClose }: { cards: SectionCard[]; picked: SectionCard | null; here: SectionCard | null; unlockingId: number | null; onSection: (card: SectionCard) => void; onClose: () => void }) {
  const { t } = useI18n();
  const list = useRef<ScrollView>(null);
  const [x, setX] = useState(0);
  // A short course spreads over the whole screen; a long one scrolls.
  const gaps = Math.max(1, cards.length - 1);
  const step = Math.min(STEP_MAX, Math.max(STEP_MIN, (STAGE_W - EDGE * 2) / gaps));
  const span = step * (cards.length - 1);
  const fits = span <= STAGE_W - EDGE * 2 + 1;
  const first = fits ? (STAGE_W - span) / 2 : EDGE;
  const width = fits ? STAGE_W : span + EDGE * 2;
  const stops: Stop[] = cards.map((_, i) => ({ x: first + i * step, y: i % 2 === 0 ? HIGH : LOW }));
  const hereAt = here ? cards.indexOf(here) : -1;
  // The class walked as far as the stop it is at; a finished course is gold to the end.
  const walked = hereAt < 0 ? stops : stops.slice(0, hereAt + 1);

  // Opens on the stop the class is at.
  const start = Math.max(0, Math.min(width - STAGE_W, (stops[hereAt < 0 ? stops.length - 1 : hereAt]?.x ?? 0) - STAGE_W / 2));
  const placed = useRef(false);
  const place = () => {
    if (placed.current || fits) return;
    placed.current = true;
    list.current?.scrollTo({ x: start, animated: false });
    setX(start);
  };
  const page = (dir: 1 | -1) => list.current?.scrollTo({ x: Math.max(0, Math.min(width - STAGE_W, x + dir * step * 3)), animated: !prefersReducedMotion() });

  // The whole map glides over so the picked stop stands beside the panel.
  const at = picked ? cards.indexOf(picked) : -1;
  const shift = useGlide(at < 0 ? 0 : PICKED_X - (stops[at].x - x), 620);
  return (
    <Animated.View style={[s.map, { transform: [{ translateX: shift }] }]} pointerEvents="box-none">
      <ScrollView
        ref={list}
        horizontal
        // Wider than the stage on both sides, so windows that are not 16:9 and the glide show no edge.
        style={s.road}
        contentContainerStyle={{ width: width + SPILL * 2 }}
        onContentSizeChange={place}
        onScroll={(event: NativeSyntheticEvent<NativeScrollEvent>) => setX(event.nativeEvent.contentOffset.x)}
        scrollEventThrottle={32}
        scrollEnabled={!fits && !picked}
        showsHorizontalScrollIndicator={false}
      >
        <View style={{ width: width + SPILL * 2, height: MAP_H, paddingLeft: SPILL }}>
          {picked && <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t("common.cancel")} testID="map-close" />}
          <View style={{ width, height: MAP_H }} pointerEvents="box-none">
            <Road stops={stops} walked={walked} width={width} late={unlockingId != null} />
            {cards.map((card, i) => (
              <StopView
                key={card.section.id}
                card={card}
                stop={stops[i]}
                index={Math.max(0, i - Math.max(0, hereAt - 2))}
                here={i === hereAt}
                picked={i === at}
                quiet={at >= 0 && i !== at}
                unlocking={Number(card.section.id) === unlockingId}
                onPress={() => onSection(card)}
              />
            ))}
          </View>
        </View>
      </ScrollView>
      {!fits && !picked && (
        <>
          <MapArrow dir={-1} on={x > 4} label={t("common.back")} onPress={() => page(-1)} />
          <MapArrow dir={1} on={x < width - STAGE_W - 4} label={t("common.next")} onPress={() => page(1)} />
        </>
      )}
    </Animated.View>
  );
}
const SPILL = 700;
const MAP_H = 830;
const MAP_TOP = 104;

// Animated adds `collapsable`, which an SVG element on the web does not take.
const Line = Animated.createAnimatedComponent(forwardRef<Path, PathProps & { collapsable?: boolean }>(({ collapsable: _, ...props }, ref) => <Path ref={ref} {...props} />));
const Arc = Animated.createAnimatedComponent(forwardRef<Circle, CircleProps & { collapsable?: boolean }>(({ collapsable: _, ...props }, ref) => <Circle ref={ref} {...props} />));

function Road({ stops, walked, width, late }: { stops: Stop[]; walked: Stop[]; width: number; late: boolean }) {
  const all = roadPath(stops);
  const length = roadLength(walked);
  const v = useGlide(length, 1300, GLIDE, late ? 700 : 420);
  return (
    <Svg width={width} height={MAP_H} viewBox={`0 ${MAP_TOP} ${width} ${MAP_H}`} style={{ position: "absolute", left: 0, top: 0 }} pointerEvents="none">
      <Path d={all} stroke="rgba(52,40,110,0.2)" strokeWidth={50} strokeLinecap="round" fill="none" transform="translate(0 12)" />
      <Path d={all} stroke={CREAM} strokeWidth={46} strokeLinecap="round" fill="none" />
      <Path d={all} stroke="#D9C3E6" strokeWidth={6} strokeDasharray="4 26" strokeLinecap="round" fill="none" />
      {walked.length > 1 && (
        <Line d={roadPath(walked)} stroke="#F9A826" strokeWidth={26} strokeLinecap="round" fill="none" strokeDasharray={`${length} ${length + 40}`} strokeDashoffset={v.interpolate({ inputRange: [0, length], outputRange: [length, 0] })} />
      )}
    </Svg>
  );
}

function StopView({ card, stop, index, here, picked, quiet, unlocking, onPress }: { card: SectionCard; stop: Stop; index: number; here: boolean; picked: boolean; quiet: boolean; unlocking: boolean; onPress: () => void }) {
  const { t } = useI18n();
  const { origin } = useHostSession();
  const locked = !card.unlocked;
  const banner = bannerOf(card.section);
  const share = card.exerciseCount ? card.doneCount / card.exerciseCount : 0;
  const title = card.section.title || `${t("host.sectionFallback")} ${card.number}`;
  const count = locked ? "" : card.complete ? t("host.done") : t("progress.done", { done: card.doneCount, total: card.exerciseCount });
  const dim = useGlide(quiet ? 0.42 : 1, 300);
  const colors: [string, string] = locked ? ["#DAD0E8", "#B7A8D0"] : card.complete ? ["#A1268E", "#743C9B"] : ["#FFC247", "#F48A26"];
  return (
    <Animated.View style={{ position: "absolute", left: stop.x - LABEL_W / 2, top: stop.y - MAP_TOP - RING / 2, width: LABEL_W, alignItems: "center", opacity: dim }} pointerEvents="box-none">
      {here && !unlocking && (
        <Enter style={s.tommy} from={{ y: 90 }} delay={760} duration={560} ease="back" pointerEvents="none">
          <TommySprite width={TOMMY} />
        </Enter>
      )}
      <Pressable
        onPress={onPress}
        disabled={locked}
        accessibilityRole="button"
        accessibilityLabel={[`${card.number}. ${title}`, locked ? t("host.locked") : count].filter(Boolean).join(", ")}
        accessibilityState={{ disabled: locked, selected: picked }}
        testID={`section-${card.section.id}`}
        style={({ pressed, focused, hovered }: any) => [{ alignItems: "center" }, NO_OUTLINE, LIFT, (pressed || focused || hovered) && !locked && { transform: [{ scale: 1.04 }] }]}
      >
        {({ pressed, focused }: any) => (
          <Enter from={{ y: 30, scale: 0.6 }} delay={120 + Math.min(index, 7) * 90} duration={560} ease="back" style={{ alignItems: "center" }}>
            <View style={[s.ring, STOP_SHADOW, (picked || focused || pressed) && s.ringPicked]}>
              <StopRing share={share} />
              <LinearGradient colors={colors} style={s.face}>
                {!!banner && <Image source={{ uri: mediaUrl(origin, banner) }} style={[StyleSheet.absoluteFill, locked && { opacity: 0.45 }]} contentFit="cover" accessible={false} />}
                {!banner && !(locked && !unlocking) && (
                  <T size={104} color="#FFFFFF" style={s.number}>
                    {card.number}
                  </T>
                )}
                {locked && !unlocking && <LockIcon size={76} />}
              </LinearGradient>
              {card.complete && (
                <View style={s.done}>
                  <Tick size={62} />
                </View>
              )}
              {unlocking && <Unlocking />}
            </View>
            <View style={[s.label, SOFT_SHADOW, locked && s.labelLocked]}>
              <T size={28} color={locked ? "#574C6B" : C.title} lines={2} style={{ textAlign: "center", lineHeight: 36 }}>
                {title}
              </T>
              {!!count && (
                <T w={800} size={22} color={card.complete ? C.teal : C.ink} lines={1}>
                  {count}
                </T>
              )}
            </View>
          </Enter>
        )}
      </Pressable>
    </Animated.View>
  );
}

// The exercises done, as a ring round the stop.
function StopRing({ share }: { share: number }) {
  const v = useGlide(share, 900, GLIDE, 700);
  const r = (RING - BAND) / 2 - 3;
  const round = 2 * Math.PI * r;
  return (
    <Svg width={RING} height={RING} style={[StyleSheet.absoluteFill, { transform: [{ rotate: "-90deg" }] }]}>
      <Circle cx={RING / 2} cy={RING / 2} r={r} fill="none" stroke="#EADFF0" strokeWidth={BAND} />
      {share > 0 && <Arc cx={RING / 2} cy={RING / 2} r={r} fill="none" stroke={C.teal} strokeWidth={BAND} strokeLinecap="round" strokeDasharray={`${round} ${round}`} strokeDashoffset={v.interpolate({ inputRange: [0, 1], outputRange: [round, 0] })} />}
    </Svg>
  );
}

function MapArrow({ dir, on, label, onPress }: { dir: 1 | -1; on: boolean; label: string; onPress: () => void }) {
  if (!on) return null;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} testID={dir === 1 ? "map-right" : "map-left"} style={({ pressed, focused }: any) => [s.arrow, SOFT_SHADOW, dir === 1 ? { right: 24 } : { left: 24 }, (pressed || focused) && { borderColor: "#2D73B5" }]}>
      <Svg width={36} height={36} viewBox="0 0 24 24" fill="none">
        <Path d={dir === 1 ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} stroke={C.primaryDeep} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Pressable>
  );
}

function LockIcon({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill="#FFFFFF" d="M7 10V8a5 5 0 0 1 10 0v2h1.25A1.75 1.75 0 0 1 20 11.75v8.5A1.75 1.75 0 0 1 18.25 22H5.75A1.75 1.75 0 0 1 4 20.25v-8.5A1.75 1.75 0 0 1 5.75 10H7Zm2.5 0h5V8a2.5 2.5 0 0 0-5 0v2Zm2.5 3.5a2 2 0 0 0-1 3.73V19h2v-1.77a2 2 0 0 0-1-3.73Z" />
    </Svg>
  );
}

// The lock shakes, lifts off and fades while a gold burst opens behind it, once the road has
// reached the stop.
function Unlocking() {
  const lock = useRef(new Animated.Value(0)).current;
  const burst = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (prefersReducedMotion()) {
      lock.setValue(1);
      return;
    }
    Animated.parallel([
      Animated.timing(lock, { toValue: 1, duration: 1100, delay: 1400, easing: Easing.bezier(0.3, 0.7, 0.3, 1), useNativeDriver: true }),
      Animated.timing(burst, { toValue: 1, duration: 900, delay: 1750, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
  }, [lock, burst]);
  const rotate = lock.interpolate({ inputRange: [0, 0.1, 0.2, 0.3, 0.4, 1], outputRange: ["0deg", "-14deg", "12deg", "-10deg", "8deg", "0deg"] });
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[
          s.burst,
          {
            opacity: burst.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 0] }),
            transform: [{ scale: burst.interpolate({ inputRange: [0, 1], outputRange: [0.2, 3] }) }],
          },
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          s.lock,
          {
            opacity: lock.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateY: lock.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 0, -26] }) },
              { rotate },
              { scale: lock.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 1.08, 0.2] }) },
            ],
          },
        ]}
      >
        <LockIcon size={64} />
      </Animated.View>
    </>
  );
}

// ---- The exercises of one section ----

const ROW = 112;
const ROW_GAP = 14;

function ExercisePanel({ card, exercises, chosenId, isDone, startBusy, startError, onExercise, onStart, onClose }: {
  card: SectionCard;
  exercises: CmsExercise[];
  chosenId: number | null;
  isDone: (exercise: CmsExercise) => boolean;
  startBusy: boolean;
  startError: string;
  onExercise: (exercise: CmsExercise) => void;
  onStart: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const chosen = exercises.find((exercise) => Number(exercise.id) === chosenId) || null;
  const canStart = !!chosen && !!hostModeOf(chosen) && !startBusy;
  const note = startError || (chosen && !hostModeOf(chosen) ? t("host.exerciseSoon") : "");
  // Opens with the next exercise in sight, the one before it above it.
  const list = useRef<ScrollView>(null);
  const placed = useRef(false);
  const place = () => {
    if (placed.current) return;
    placed.current = true;
    const at = exercises.indexOf(chosen as CmsExercise);
    if (at > 2) list.current?.scrollTo({ y: (at - 1) * (ROW + ROW_GAP), animated: false });
  };
  return (
    <Enter style={[s.panel, PANEL_SHADOW]} from={{ x: 160 }} duration={520} ease="expo">
      <View style={s.panelHead}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 20 }}>
          <View style={s.badge}>
            <T size={36} color="#FFFFFF">
              {card.number}
            </T>
          </View>
          <T size={42} color={C.title} lines={2} style={{ flex: 1, lineHeight: 52 }} accessibilityRole="header">
            {card.section.title || t("host.sectionFallback")}
          </T>
        </View>
        <Pips done={card.doneCount} total={card.exerciseCount} />
      </View>
      <ScrollView ref={list} onContentSizeChange={place} style={[{ flex: 1 }, LIST_FADE]} contentContainerStyle={s.list} showsVerticalScrollIndicator={false}>
        {!exercises.length && (
          <T w={700} size={26} color={C.ink}>
            {t("section.exercisesEmpty")}
          </T>
        )}
        {exercises.map((exercise, index) => (
          <Enter key={exercise.id} from={{ x: 40 }} delay={90 + Math.min(index, 8) * 45} duration={420} ease="expo">
            <ExerciseRow exercise={exercise} number={index + 1} on={Number(exercise.id) === chosenId} done={isDone(exercise)} onPress={() => onExercise(exercise)} />
          </Enter>
        ))}
      </ScrollView>
      {!!note && (
        <T w={800} size={24} color={startError ? "#A82347" : C.ink} style={{ lineHeight: 34, paddingHorizontal: 40, paddingBottom: 12 }} accessibilityLiveRegion="polite">
          {note}
        </T>
      )}
      <View style={s.actions}>
        <PillButton label={t("common.cancel")} onPress={onClose} tone="ghost" height={84} size={30} width={190} testID="cancel-exercises" />
        <PillButton label={startBusy ? t("section.starting") : t("section.startExercise")} onPress={onStart} disabled={!canStart} tone="gold" height={84} size={36} next style={{ flex: 1 }} preferred testID="start-exercise" />
      </View>
    </Enter>
  );
}

function ExerciseRow({ exercise, number, on, done, onPress }: { exercise: CmsExercise; number: number; on: boolean; done: boolean; onPress: () => void }) {
  const { t } = useI18n();
  const sub = exerciseSubtitleKey(exercise);
  const line = sub.text || (sub.key ? t(sub.key) : "");
  const points = exercisePoints(exercise);
  const title = exercise.title || t("section.upNextFallback");
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={[`${number}. ${title}`, line, done ? t("host.done") : ""].filter(Boolean).join(", ")}
      testID={`exercise-${exercise.id}`}
      style={({ pressed, focused, hovered }: any) => [s.row, NO_OUTLINE, hovered && !on && { backgroundColor: LILAC_DEEP }, on && { backgroundColor: C.primaryDeep }, (pressed || focused) && { borderColor: "#2D73B5" }]}
    >
      <T size={30} color={on ? "#FFFFFF" : C.ink} style={{ width: 40, textAlign: "center" }}>
        {number}
      </T>
      <View style={[s.kind, on && { backgroundColor: "#FFFFFF" }]}>
        <KindIcon type={normalizeExerciseType(exercise.type)} color={on ? C.primaryDeep : "#FFFFFF"} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T size={30} color={on ? "#FFFFFF" : C.title} lines={1} style={{ lineHeight: 40 }}>
          {title}
        </T>
        {!!line && (
          <T w={700} size={22} color={on ? "rgba(255,255,255,0.9)" : C.ink} lines={1} style={{ lineHeight: 30 }}>
            {line}
          </T>
        )}
      </View>
      {points > 0 && (
        <T size={26} color={on ? C.yellow : C.primaryDeep} lines={1}>
          {t("mcq.pts", { n: points })}
        </T>
      )}
      <View style={{ width: 44 }}>{done && <Tick size={44} />}</View>
    </Pressable>
  );
}

// One picture for each kind of exercise.
function KindIcon({ type, color }: { type: string; color: string }) {
  const line = { stroke: color, strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  let art: ReactNode;
  if (type === "mcquiz") art = <Path {...line} d="M4 6.5l1.6 1.6L8.6 5M12 6.5h8M4 16.5l1.6 1.6 3-3.1M12 16.5h8" />;
  else if (type === "fastmcquiz") art = <Path fill={color} d="M13.6 2.5L5 13.4h5.6L9.4 21.5 19 9.9h-6.2z" />;
  else if (type === "buzzin") art = <Path {...line} d="M3.5 19.5h17M6 16a6 6 0 0 1 12 0zM12 10V7.5M8.4 4.2l.9 1.6M15.6 4.2l-.9 1.6" />;
  else if (type === "openanswer") art = <Path {...line} d="M12 3.5a3 3 0 0 1 3 3V11a3 3 0 0 1-6 0V6.5a3 3 0 0 1 3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3" />;
  else if (type === "video") art = <Path fill={color} stroke={color} strokeWidth={2} strokeLinejoin="round" d="M8 5.5v13l10.5-6.5z" />;
  else if (type === "slides") art = <Path {...line} d="M3.5 4.5h17v11.5h-17zM12 16v4M8.5 20.5h7M7.5 12l3-3 2.5 2.5 2-2 1.8 1.8" />;
  else if (type === "autoclass") art = <Path {...line} d="M2.5 9L12 4.5 21.5 9 12 13.5zM6.5 11v4.5c1.5 1.6 3.3 2.4 5.5 2.4s4-.8 5.5-2.4V11M21.5 9v5" />;
  else art = <Path fill={color} d="M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3.1 1.2-6.2L3 9.6l6.3-.8z" />;
  return (
    <Svg width={40} height={40} viewBox="0 0 24 24">
      {art}
    </Svg>
  );
}

const STOP_SHADOW = web({ boxShadow: "0 4px 10px rgba(43,38,96,0.16), 0 22px 44px rgba(43,38,96,0.28)" });
const SOFT_SHADOW = web({ boxShadow: "0 2px 6px rgba(43,38,96,0.12), 0 10px 24px rgba(43,38,96,0.18)" });
const NO_OUTLINE = web({ outlineStyle: "none" });
const LIFT = prefersReducedMotion() ? null : web({ transition: "transform 180ms ease-out" });
// More exercises below: the list fades out over the buttons.
const DOWN = "linear-gradient(to bottom, #000 calc(100% - 44px), transparent 100%)";
const LIST_FADE = web({ WebkitMaskImage: DOWN, maskImage: DOWN });

const s = StyleSheet.create({
  head: { position: "absolute", left: SHOW.left, top: 24, height: 80, width: 1180, flexDirection: "row", alignItems: "center", gap: 32 },
  title: { letterSpacing: -0.8, lineHeight: 72, flexShrink: 1 },
  fact: { flexDirection: "row", alignItems: "baseline", gap: 10 },
  message: { position: "absolute", top: 440, left: 0, right: 0, alignItems: "center", gap: 28 },
  pill: { maxWidth: 1000, flexDirection: "row", alignItems: "center", gap: 18, borderRadius: 999, backgroundColor: CREAM, paddingVertical: 16, paddingHorizontal: 34 },
  foot: { position: "absolute", left: SHOW.left, top: SHOW.foot, width: SHOW.width, height: 92, flexDirection: "row", alignItems: "center", gap: 32 },
  status: { flex: 1, alignItems: "center" },

  map: { position: "absolute", left: 0, top: MAP_TOP, width: STAGE_W, height: MAP_H },
  road: { position: "absolute", left: -SPILL, top: 0, width: STAGE_W + SPILL * 2, height: MAP_H },
  tommy: { position: "absolute", top: -112, left: (LABEL_W - TOMMY) / 2 },
  ring: { width: RING, height: RING, borderRadius: RING / 2, backgroundColor: CREAM, alignItems: "center", justifyContent: "center" },
  ringPicked: { outlineWidth: 8, outlineColor: "#FFFFFF", outlineStyle: "solid" } as object,
  face: { width: FACE, height: FACE, borderRadius: FACE / 2, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  number: { lineHeight: 124, letterSpacing: -3, textShadowColor: "rgba(60,20,70,0.28)", textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 0 },
  done: { position: "absolute", right: 0, top: 4, borderRadius: 31, backgroundColor: "#FFFFFF" },
  label: { marginTop: 14, maxWidth: LABEL_W, borderRadius: 26, backgroundColor: CREAM, paddingVertical: 10, paddingHorizontal: 22, alignItems: "center" },
  labelLocked: { backgroundColor: "#F0EAF6" },
  lock: { position: "absolute", left: (RING - 108) / 2, top: (RING - 108) / 2, width: 108, height: 108, borderRadius: 54, backgroundColor: "rgba(52,40,110,0.86)", alignItems: "center", justifyContent: "center" },
  burst: {
    position: "absolute",
    left: (RING - 120) / 2,
    top: (RING - 120) / 2,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255,224,102,0.7)",
    ...web({ background: "radial-gradient(circle, rgba(255,244,163,0.95) 0 22%, rgba(255,214,79,0.6) 40%, transparent 70%)" }),
  },
  arrow: { position: "absolute", top: (HIGH + LOW) / 2 - MAP_TOP - 40, width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: "transparent", backgroundColor: CREAM, alignItems: "center", justifyContent: "center" },

  panel: { position: "absolute", ...PANEL, borderRadius: 40, backgroundColor: CREAM, overflow: "hidden" },
  panelHead: { paddingHorizontal: 40, paddingTop: 34, paddingBottom: 18, gap: 22 },
  badge: { width: 68, height: 68, borderRadius: 24, backgroundColor: C.primary, alignItems: "center", justifyContent: "center" },
  list: { gap: ROW_GAP, paddingHorizontal: 40, paddingTop: 6, paddingBottom: 44 },
  row: { height: ROW, borderRadius: 28, borderWidth: 4, borderColor: "transparent", backgroundColor: LILAC, flexDirection: "row", alignItems: "center", gap: 18, paddingHorizontal: 18 },
  kind: { width: 72, height: 72, borderRadius: 24, backgroundColor: C.primaryDeep, alignItems: "center", justifyContent: "center" },
  actions: { flexDirection: "row", alignItems: "center", gap: 20, paddingHorizontal: 40, paddingTop: 4, paddingBottom: 36 },
});
