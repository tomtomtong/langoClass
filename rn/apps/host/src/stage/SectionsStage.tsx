// The course's sections in the old host's look (public/host.html #screen-section): numbered
// islands joined by rope bridges, "3 out of 3 Sections Completed", and the exercises of the
// picked section in a panel that slides over from the right.
import { useEffect, useRef } from "react";
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";
import { exerciseSubtitleKey, hostModeOf, normalizeExerciseType, type CmsExercise, type SectionCard } from "@lango/core";
import { useI18n } from "@lango/ui";
import { Enter, prefersReducedMotion } from "./Impact.tsx";
import { Lottie, exerciseLottie } from "./Lottie.tsx";
import { useHostSession } from "../HostSession.tsx";
import { mediaUrl } from "../exerciseKit.tsx";
import { ART, C, CornerTitle, Dock, PillButton, Stage, T, Toast, UtilityBar } from "./kit.tsx";
import { web } from "./css.ts";

const NODE = 280;
const STEP_X = 440;
const TOP_Y = 304;
const LOW_Y = 484;
const FIRST_X = 150;

// public/host.js sectionBanner.
function bannerOf(section: unknown): string {
  const x = (section || {}) as Record<string, unknown>;
  return String(x.banner || x.bannerUrl || x.thumbnail || x.image || "");
}

// public/host.js exercisePointsValue.
export function exercisePoints(exercise: CmsExercise): number {
  const type = normalizeExerciseType(exercise?.type);
  if (type === "video") return 200;
  if (type === "slides" || type === "autoclass") return 0;
  if (type === "fastmcquiz") return 500;
  if (type === "buzzin" || type === "openanswer" || type === "mcquiz") return 300;
  return 100 * Math.max(1, (exercise?.items || []).length);
}

// Stand-ins for the old page's animated icons (public/assets/lottie/*.json).
function exerciseIcon(exercise: CmsExercise): string {
  switch (normalizeExerciseType(exercise?.type)) {
    case "mcquiz":
      return "ABC";
    case "fastmcquiz":
      return "⚡";
    case "buzzin":
      return "🔔";
    case "openanswer":
      return "🎤";
    case "video":
      return "▶";
    case "slides":
      return "🖼";
    case "autoclass":
      return "🎓";
    default:
      return "★";
  }
}

export function SectionsStage({
  className,
  roomCode,
  online,
  cards,
  loading,
  error,
  selectedId,
  unlockingId = null,
  panelOpen,
  exercises,
  chosenId,
  isDone,
  startBusy,
  startError,
  onSection,
  onExercise,
  onStart,
  onClosePanel,
  onRetry,
  onBack,
}: {
  className: string;
  roomCode: string;
  online?: { joined: number; total: number };
  cards: SectionCard[];
  loading: boolean;
  error: string;
  selectedId: number | null;
  // The section opening up as the class moves into it (style.css .section-road-card--unlocking).
  unlockingId?: number | null;
  panelOpen: boolean;
  exercises: CmsExercise[];
  chosenId: number | null;
  isDone: (exercise: CmsExercise) => boolean;
  startBusy: boolean;
  startError: string;
  onSection: (card: SectionCard) => void;
  onExercise: (exercise: CmsExercise) => void;
  onStart: () => void;
  onClosePanel: () => void;
  onRetry: () => void;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const { origin } = useHostSession();
  const done = cards.filter((card) => card.complete).length;
  const width = FIRST_X * 2 + Math.max(0, cards.length - 1) * STEP_X + NODE;
  const chosen = exercises.find((exercise) => Number(exercise.id) === chosenId) || null;
  const canStart = !!chosen && !!hostModeOf(chosen) && !startBusy;
  return (
    <Stage background="sky" onBack={panelOpen ? onClosePanel : onBack}>
      <CornerTitle journey>{t("section.journey")}</CornerTitle>

      <ScrollView horizontal style={s.road} contentContainerStyle={{ width: Math.max(width, 1795), height: 700 }} showsHorizontalScrollIndicator={false}>
        {cards.slice(0, -1).map((card, index) => (
          <Enter key={`bridge-${card.section.id}`} style={[s.bridge, { left: FIRST_X + 135 + index * STEP_X - 63 }]} from={{ opacity: 0 }} delay={260 + index * 140} duration={500} pointerEvents="none">
            <Image
              source={index % 2 === 0 ? ART.road1 : ART.road2}
              style={{ width: 360, height: 243, transform: index % 2 === 0 ? [{ scaleX: -1 }] : undefined }}
              contentFit="contain"
              accessible={false}
            />
          </Enter>
        ))}
        {cards.map((card, index) => {
          const selected = Number(card.section.id) === selectedId;
          return (
            <Pressable
              key={card.section.id}
              onPress={card.unlocked ? () => onSection(card) : undefined}
              disabled={!card.unlocked}
              accessibilityRole="button"
              accessibilityLabel={`${card.number}. ${card.section.title || ""}${card.unlocked ? "" : ` (${t("host.locked")})`}`}
              accessibilityState={{ disabled: !card.unlocked, selected }}
              testID={`section-${card.section.id}`}
              style={({ pressed, focused }: any) => [
                s.node,
                { left: FIRST_X + index * STEP_X - 63, top: (index % 2 === 0 ? TOP_Y : LOW_Y) - 304 },
                (selected || pressed || focused) && { transform: [{ scale: 1.03 }, { translateY: -4 }] },
              ]}
            >
              <Enter from={{ y: 40, scale: 0.6 }} delay={150 + index * 140} duration={600} ease="back">
              {/* The section's picture, else its number; a lock over it while locked (host.js renderSectionRoadCard). */}
              <View style={s.nodeEdge}>
                {bannerOf(card.section) ? (
                  <Image source={{ uri: mediaUrl(origin, bannerOf(card.section)) }} style={[s.nodeFace, selected && s.nodeSelected]} contentFit="cover" accessible={false} />
                ) : (
                  <LinearGradient colors={["#F6C34A", "#E38A2B", "#C96A1C"]} locations={[0, 0.58, 1]} style={[s.nodeFace, selected && s.nodeSelected]}>
                    <T size={64} color="#FFFFFF" style={s.nodeNumber}>
                      {String(card.number)}
                    </T>
                  </LinearGradient>
                )}
                {!card.unlocked && Number(card.section.id) !== unlockingId && (
                  <View style={s.lock}>
                    <LockIcon />
                  </View>
                )}
                {Number(card.section.id) === unlockingId && <Unlocking />}
              </View>
              </Enter>
            </Pressable>
          );
        })}
      </ScrollView>

      {cards.length > 0 && <Progress done={done} total={cards.length} />}
      {loading && <Toast text={t("section.loading")} />}
      {!loading && !error && !cards.length && <Toast text={t("section.none")} />}
      {!!error && (
        <>
          <Toast text={error} tone="wrong" />
          <View style={{ position: "absolute", top: 200, left: 830 }}>
            <PillButton label={t("host.retry")} onPress={onRetry} tone="ghost" width={260} />
          </View>
        </>
      )}

      <Dock>
        <PillButton label={t("common.course")} onPress={onBack} tone="ghost" back testID="back" />
      </Dock>

      {panelOpen && (
        <View style={StyleSheet.absoluteFill}>
          <Enter style={s.backdrop} from={{ opacity: 0 }} duration={200}>
            <Pressable style={{ flex: 1 }} onPress={onClosePanel} accessibilityLabel={t("common.cancel")} />
          </Enter>
          <Enter style={s.panel} from={{ x: 24 }} duration={280}>
            <LinearGradient colors={["rgba(255,247,254,0.96)", "rgba(239,245,255,0.96)"]} style={s.panelInner}>
              <T size={60} color="#FFFFFF" style={s.panelTitle} accessibilityRole="header">
                {t("section.quizzes")}
              </T>
              <ScrollView style={{ flex: 1 }} contentContainerStyle={s.list}>
                {exercises.map((exercise, index) => {
                  const active = Number(exercise.id) === chosenId;
                  const finished = isDone(exercise);
                  const sub = exerciseSubtitleKey(exercise);
                  const points = exercisePoints(exercise);
                  return (
                    <Enter key={exercise.id} from={{ y: 14 }} delay={80 + index * 50} duration={360}>
                    <Pressable onPress={() => onExercise(exercise)} accessibilityRole="button" accessibilityState={{ selected: active }} testID={`exercise-${exercise.id}`}>
                      {({ pressed, focused }: any) => (
                        <LinearGradient
                          colors={active ? ["#B11980", "#743C9B"] : ["#B19CD9", "#DDA0DD"]}
                          start={{ x: 0, y: 0.4 }}
                          end={{ x: 1, y: 0.6 }}
                          style={[s.item, (pressed || focused) && !active && { opacity: 0.8, transform: [{ translateY: -3 }] }]}
                        >
                          <T size={30} color="#FFFFFF">
                            {index + 1}.
                          </T>
                          <Lottie
                            path={exerciseLottie(normalizeExerciseType(exercise?.type))}
                            origin={origin}
                            style={Platform.OS === "web" ? [s.lottie, normalizeExerciseType(exercise?.type) === "mcquiz" && { transform: [{ scale: 1.28 }] }] : s.icon}
                            fallback={
                              <T size={exerciseIcon(exercise).length > 2 ? 26 : 40} color={C.magenta}>
                                {exerciseIcon(exercise)}
                              </T>
                            }
                          />
                          <View style={{ flex: 1, gap: 6 }}>
                            <T size={30} color={active ? "#FFFFFF" : "#8D4ACB"} lines={2} style={[s.itemTitle, !active && STROKE_4]}>
                              {exercise.title || t("section.upNextFallback")}
                            </T>
                            {!!(sub.text || sub.key) && (
                              <T size={24} color={active ? "rgba(255,255,255,0.92)" : "#6B6B6B"} lines={2} style={[s.itemSub, !active && STROKE_2]}>
                                {sub.text || t(sub.key!)}
                              </T>
                            )}
                          </View>
                          {/* Points, done or not, as the old list shows them (host.js renderExerciseItem). */}
                          <T size={30} color="#FF9F43" style={[s.points, !active && STROKE_2]}>
                            {points ? `${points} pts` : ""}
                          </T>
                        </LinearGradient>
                      )}
                    </Pressable>
                    </Enter>
                  );
                })}
              </ScrollView>
              {!!startError && (
                <T w={800} size={22} color="#B92D4F" accessibilityLiveRegion="polite">
                  {startError}
                </T>
              )}
              {!!chosen && !hostModeOf(chosen) && (
                <T w={800} size={22} color={C.ink}>
                  {t("host.exerciseSoon")}
                </T>
              )}
              <View style={s.actions}>
                <PillButton label={t("common.cancel")} onPress={onClosePanel} tone="ghost" width={162} testID="cancel-exercises" />
                <PillButton label={startBusy ? t("section.starting") : t("section.startExercise")} onPress={onStart} disabled={!canStart} height={79} style={{ flex: 1 }} preferred testID="start-exercise" />
              </View>
            </LinearGradient>
          </Enter>
        </View>
      )}
      {/* Above the panel's dark layer, as on the old page. */}
      <UtilityBar className={className} roomCode={roomCode} online={online} />
    </Stage>
  );
}

// "3 out of 3 Sections Completed" with a ring.
function Progress({ done, total }: { done: number; total: number }) {
  const { t } = useI18n();
  const pct = total ? Math.round((done / total) * 100) : 0;
  const size = 93;
  const stroke = 18;
  const r = (size - stroke) / 2;
  const round = 2 * Math.PI * r;
  return (
    <Enter style={s.progressPos} from={{ y: 24, scale: 0.9 }} delay={420} duration={520} ease="back">
    <LinearGradient colors={["#B11980", "#743C9B"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={s.progress}>
      <View style={s.ring}>
        <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke="#FFF1D6" strokeWidth={stroke} fill="none" />
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.orange} strokeWidth={stroke} fill="none" strokeDasharray={`${round} ${round}`} strokeDashoffset={round * (1 - pct / 100)} />
        </Svg>
        <T size={18} color={C.orange}>
          {pct}%
        </T>
      </View>
      <T size={24} color="#FFFFFF" style={s.progressText}>
        {done} {t("section.progressOutOf")} {total} {t("section.progressLabel")}
      </T>
    </LinearGradient>
    </Enter>
  );
}

// The idle rows' white outline round the letters (style.css .exercise-item-title / -sub / -pts).
const STROKE_4 = web({ WebkitTextStroke: "4px #fff", paintOrder: "stroke fill" });
const STROKE_2 = web({ WebkitTextStroke: "2px #fff", paintOrder: "stroke fill" });

function LockIcon() {
  return (
    <Svg width={43} height={43} viewBox="0 0 24 24">
      <Path fill="#FFFFFF" d="M7 10V8a5 5 0 0 1 10 0v2h1.25A1.75 1.75 0 0 1 20 11.75v8.5A1.75 1.75 0 0 1 18.25 22H5.75A1.75 1.75 0 0 1 4 20.25v-8.5A1.75 1.75 0 0 1 5.75 10H7Zm2.5 0h5V8a2.5 2.5 0 0 0-5 0v2Zm2.5 3.5a2 2 0 0 0-1 3.73V19h2v-1.77a2 2 0 0 0-1-3.73Z" />
    </Svg>
  );
}

// The lock shakes, lifts off and fades while a gold burst opens behind it
// (style.css sectionUnlockLock 1.1s, sectionUnlockBurst 0.9s from 0.35s).
function Unlocking() {
  const lock = useRef(new Animated.Value(0)).current;
  const burst = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (prefersReducedMotion()) {
      lock.setValue(1);
      return;
    }
    Animated.parallel([
      // After the map's cards have come in (their Enter), like the old page waiting for the map.
      Animated.timing(lock, { toValue: 1, duration: 1100, delay: 700, easing: Easing.bezier(0.3, 0.7, 0.3, 1), useNativeDriver: true }),
      Animated.timing(burst, { toValue: 1, duration: 900, delay: 1050, easing: Easing.out(Easing.quad), useNativeDriver: true }),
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
        <LockIcon />
      </Animated.View>
    </>
  );
}

const s = StyleSheet.create({
  burst: {
    position: "absolute",
    left: 80,
    top: 75,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255,224,102,0.7)",
    borderWidth: 4,
    borderColor: "rgba(255,224,102,0.8)",
    ...web({ background: "radial-gradient(circle, rgba(255,244,163,0.95) 0 22%, rgba(255,214,79,0.6) 40%, transparent 70%)", boxShadow: "0 0 36px 10px rgba(255,214,79,0.7)" }),
  },
  road: { position: "absolute", left: 63, top: 304, width: 1795, height: 700 },
  bridge: { position: "absolute", top: 100, width: 360, height: 243 },
  node: { position: "absolute", width: NODE, height: NODE },
  nodeEdge: { width: NODE, height: NODE, borderRadius: 36, backgroundColor: "#9A4D12", paddingBottom: 10, shadowColor: "#344356", shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 12 } },
  nodeFace: { flex: 1, borderRadius: 36, alignItems: "center", justifyContent: "center", padding: 18 },
  nodeSelected: { borderWidth: 6, borderColor: "#FFFFFF" },
  nodeNumber: { textShadowColor: "rgba(120,52,8,0.35)", textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 0 },
  lock: { position: "absolute", left: 96, top: 91, width: 88, height: 88, borderRadius: 44, borderWidth: 5, borderColor: "rgba(255,255,255,0.8)", backgroundColor: "rgba(52,67,86,0.82)", alignItems: "center", justifyContent: "center" },
  progressPos: { position: "absolute", left: 700, top: 795 },
  progress: { width: 520, height: 132, borderRadius: 28, borderWidth: 4, borderColor: "rgba(184,128,255,0.82)", flexDirection: "row", alignItems: "center", gap: 18, paddingHorizontal: 22 },
  ring: { width: 93, height: 93, borderRadius: 47, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  progressText: { flex: 1, textShadowColor: "rgba(0,0,0,0.3)", textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 4 },
  backdrop: { position: "absolute", top: -1500, left: -1500, right: -1500, bottom: -1500, backgroundColor: "rgba(15,39,58,0.72)", ...web({ backdropFilter: "blur(9px)" }) },
  // public/style.css .section-exercise-panel: 780 x 960 at the right, rows 649 x 128, 24 apart.
  panel: { position: "absolute", left: 1104, top: 96, width: 780, height: 960, borderRadius: 75, borderWidth: 15, borderColor: "rgba(162,89,255,0.6)", backgroundColor: "rgba(255,255,255,0.9)", shadowColor: "#FFB1ED", shadowOpacity: 1, shadowRadius: 45, shadowOffset: { width: 3, height: 6 } },
  panelInner: { flex: 1, borderRadius: 60, padding: 30, gap: 16 },
  panelTitle: { letterSpacing: 1.35, textShadowColor: "rgba(0,0,0,0.3)", textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 6 },
  list: { gap: 24, paddingBottom: 12 },
  item: { minHeight: 128, borderRadius: 30, borderWidth: 3, borderColor: "#C4C3DD", flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 15, paddingLeft: 18, paddingRight: 20, shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 3, shadowOffset: { width: 0, height: 6 } },
  lottie: { width: 90, height: 90 },
  icon: { width: 84, height: 84, borderRadius: 42, backgroundColor: "rgba(255,255,255,0.9)", alignItems: "center", justifyContent: "center" },
  itemTitle: { lineHeight: 33, textShadowColor: "rgba(0,0,0,0.3)", textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 6 },
  itemSub: { lineHeight: 26.4, textShadowColor: "rgba(0,0,0,0.25)", textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 3 },
  points: { minWidth: 130, textAlign: "center" },
  actions: { flexDirection: "row", alignItems: "center", gap: 20, padding: 10, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.42)", borderWidth: 1, borderColor: "rgba(255,255,255,0.7)" },
});
