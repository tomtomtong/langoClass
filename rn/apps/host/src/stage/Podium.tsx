// "Round complete!" in the old host's look (public/host.html #screen-host-quiz-finished,
// host-leaderboard.css, common.js renderHostBoard, lango-gsap.js playLeaderboardReveal): the
// classroom, the top three on gold, silver and bronze plinths, everyone else on a cream sheet below,
// Uncle Tommy cheering, and "This round" / "Class total" tabs. The plinths rise third, second, first
// and the points count up; with "reduce motion" on, it all just shows.
import { web } from "./css.ts";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, ScrollView, StyleSheet, View } from "react-native";
import { FocusPressable } from "../FocusPressable.tsx";
import { LinearGradient } from "expo-linear-gradient";
import type { LeaderboardRow } from "@lango/core";
import { useI18n } from "@lango/ui";
import { Burst, prefersReducedMotion } from "./Impact.tsx";
import Svg, { Defs, LinearGradient as SvgGradient, Polygon, Stop } from "react-native-svg";
import { Dock, PillButton, RoomBar, Stage, T, Toast, TommySprite } from "./kit.tsx";
import { useHostSession } from "../HostSession.tsx";
import { useNextStep } from "../useNextStep.ts";

export type PodiumRow = { id: string; name: string; score: number; label?: string };

export function toPodiumRows(rows: LeaderboardRow[]): PodiumRow[] {
  return rows.map((row) => ({ id: row.id, name: row.name, score: Number(row.score) || 0 }));
}

export function RoundComplete({
  current,
  overall,
  footer,
  title,
  onBack,
  chips,
  empty,
}: {
  current: PodiumRow[];
  overall?: PodiumRow[];
  footer: ReactNode;
  title?: string;
  onBack?: (() => void) | null;
  // Fast MC's "N perfect" and "N% class avg" beside the room bar (host-fast-result.css .host-fast-result-pulse).
  chips?: { value: string; label: string }[];
  empty?: string;
}) {
  const { t } = useI18n();
  const hasOverall = !!overall && overall.length > 0;
  // Like the old board (common.js setHostView), it always opens on this round, even an empty one.
  const [view, setView] = useState<"current" | "overall">("current");
  const rows = view === "overall" && overall ? overall : current;
  // The fast board brings its own chips; the others show "N players scored" and "N class pts"
  // for the tab on show (common.js classPulseHtml).
  const fast = !!empty;
  const pulse = fast
    ? chips
    : rows.length
      ? [
          { value: String(rows.filter((row) => Number(row.score) > 0).length || rows.length), label: t("leaderboard.playersScored") },
          { value: rows.reduce((sum, row) => sum + Math.max(0, Number(row.score) || 0), 0).toLocaleString(), label: t("leaderboard.classPts") },
        ]
      : undefined;
  return (
    <Stage background="classroom" onBack={onBack}>
      <LinearGradient colors={["rgba(90,20,70,0.2)", "rgba(55,12,55,0.45)"]} style={s.fill} pointerEvents="none" />
      <View style={s.spot} pointerEvents="none" />
      <T size={46} color="#FFFFFF" style={s.title} accessibilityRole="header">
        {title || t(view === "overall" ? "leaderboard.overallResults" : "leaderboard.exerciseResults")}
      </T>
      <View style={s.board}>{rows.length ? <Arena key={view} rows={rows} /> : <T size={empty ? 20 : 26} color="#FFFFFF" style={[s.empty, !!empty && s.fastEmpty]}>{empty || t("leaderboard.noScores")}</T>}</View>
      <Cheer />
      {!!pulse?.length && (
        <View style={[s.chips, !fast && { gap: 8 }]}>
          {pulse.map((chip) => (
            <View key={chip.label} style={[s.chip, !fast && { gap: 7 }, web({ boxShadow: fast ? undefined : "0 4px 0 rgba(140,40,110,0.14)" })]}>
              <T size={fast ? 16 : 24} color="#5B1848">
                {chip.value}
              </T>
              <T w={800} size={fast ? 11 : 16} color="#5B1848" style={{ opacity: fast ? 0.72 : 0.85 }}>
                {chip.label}
              </T>
            </View>
          ))}
        </View>
      )}
      <Dock>{footer}</Dock>
      <RoomBar />
      {hasOverall && (
        <View style={s.tabs}>
          {(["current", "overall"] as const).map((key) => {
            const active = key === view;
            return (
              <FocusPressable key={key} onPress={() => setView(key)} accessibilityRole="tab" accessibilityState={{ selected: active }} testID={`board-${key}`}>
                {active ? (
                  <LinearGradient colors={["#8B5CF6", "#6D28D9"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.tab, s.tabActive]}>
                    <T size={18} color="#FFFFFF">
                      {t(key === "current" ? "leaderboard.currentSession" : "leaderboard.overall")}
                    </T>
                  </LinearGradient>
                ) : (
                  <View style={[s.tab, s.tabIdle]}>
                    <T size={18}>{t(key === "current" ? "leaderboard.currentSession" : "leaderboard.overall")}</T>
                  </View>
                )}
              </FocusPressable>
            );
          })}
        </View>
      )}
    </Stage>
  );
}

const PLINTHS = [
  { height: 190, colors: ["#FFE27A", "#FFC44D", "#F09A28"] as const, width: 274, avatar: 104, name: 30 },
  { height: 148, colors: ["#F7F4EE", "#E4D7C4", "#CBB89A"] as const, width: 229, avatar: 88, name: 26 },
  { height: 118, colors: ["#F6D0A0", "#E0A56A", "#C47D38"] as const, width: 229, avatar: 88, name: 26 },
];
// Rise order: third, second, first (lango-gsap.js data-reveal-order).
const RISE_DELAY = [520, 260, 0];

function Arena({ rows }: { rows: PodiumRow[] }) {
  const { t } = useI18n();
  const top = rows.slice(0, 3);
  const rest = rows.slice(3);
  const sheet = useRise(780, 48);
  // Left to right: second, first, third.
  const order = [1, 0, 2].filter((i) => i < top.length);
  return (
    <View style={{ flex: 1 }}>
      <View style={s.spotlight}>
        <View style={s.podium}>
          {order.map((i) => (
            <PodiumPlace key={top[i].id || i} row={top[i]} rank={i + 1} />
          ))}
        </View>
      </View>
      <Animated.View style={[s.sheet, sheet.style]}>
        <View style={s.handle} />
        <ScrollView contentContainerStyle={{ gap: 2, paddingTop: 8 }}>
          {rest.length ? (
            rest.map((row, index) => (
              <View key={row.id || index} style={[s.rankRow, index % 2 === 0 && s.rankRowOdd]}>
                <View style={s.rankNum}>
                  <T size={20} color="#7A1D61">
                    {index + 4}
                  </T>
                </View>
                <LinearGradient colors={["#F0A3D0", "#B11980"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.rankAvatar}>
                  <T size={20} color="#FFFFFF">
                    {initial(row.name)}
                  </T>
                </LinearGradient>
                <T size={26} color="#5B1848" lines={1} style={{ flex: 1 }}>
                  {row.name}
                </T>
                <CountUp value={row.score} delay={900} size={24} color="#A01874" label={row.label} />
              </View>
            ))
          ) : (
            <T w={800} size={22} color="#7A1D61" style={{ textAlign: "center", paddingVertical: 18 }}>
              {t("leaderboard.noOtherScores")}
            </T>
          )}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

function PodiumPlace({ row, rank }: { row: PodiumRow; rank: number }) {
  const look = PLINTHS[rank - 1];
  const rise = useRise(RISE_DELAY[rank - 1], rank === 1 ? 48 : 36, rank === 1 ? 0.84 : 0.92);
  // The winner lands with a gold burst.
  const [bursts, setBursts] = useState(0);
  useEffect(() => {
    if (rank !== 1 || prefersReducedMotion()) return;
    const timer = setTimeout(() => setBursts(1), RISE_DELAY[0] + 320);
    return () => clearTimeout(timer);
  }, [rank]);
  return (
    <Animated.View style={[{ width: look.width, alignItems: "center" }, rise.style]}>
      <View style={s.person}>
        {rank === 1 && <Crown />}
        <View>
          <LinearGradient
            colors={["#F0A3D0", "#B11980"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[s.avatar, { width: look.avatar, height: look.avatar, borderRadius: look.avatar / 2 }, rank === 1 && s.avatarFirst]}
          >
            <T size={rank === 1 ? 40 : 34} color="#FFFFFF">
              {initial(row.name)}
            </T>
          </LinearGradient>
          {rank === 1 && <Burst bursts={bursts} color="#FFE27A" ink="#7A1D61" size={300} />}
        </View>
        <View style={s.namePill}>
          <T size={look.name} color="#FFFFFF" lines={1}>
            {row.name}
          </T>
        </View>
        <View style={s.scorePill}>
          <CountUp value={row.score} delay={RISE_DELAY[rank - 1] + 200} size={22} color="#5B1848" label={row.label} />
        </View>
      </View>
      <LinearGradient colors={look.colors} style={[s.plinth, { height: look.height }]}>
        <T size={84} color="rgba(255,255,255,0.92)" style={s.plinthNum}>
          {rank}
        </T>
      </LinearGradient>
    </Animated.View>
  );
}

// The crown over first place (.host-leaderboard__crown's clip-path, 36 x 28, gold).
function Crown() {
  return (
    <Svg width={36} height={28} viewBox="0 0 100 100" style={s.crown}>
      <Defs>
        <SvgGradient id="crown" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFE27A" />
          <Stop offset="1" stopColor="#F0B420" />
        </SvgGradient>
      </Defs>
      <Polygon points="8,100 0,35 22,55 35,10 50,45 65,10 78,55 100,35 92,100" fill="url(#crown)" />
    </Svg>
  );
}

function Cheer() {
  const { t } = useI18n();
  const rise = useRise(0, 28, 0.92);
  return (
    <Animated.View style={[s.cheer, rise.style]} pointerEvents="none">
      <View style={s.caption}>
        <T size={20} color="#5B1848" style={{ textAlign: "center" }}>
          {t("leaderboard.tommyCheer")}
        </T>
      </View>
      <View style={s.captionTail} />
      <TommySprite width={132} />
    </Animated.View>
  );
}

// Points that count up from 0 once the place has risen (lango-gsap.js data-score-value).
function CountUp({ value, delay, size, color, label }: { value: number; delay: number; size: number; color: string; label?: string }) {
  const { t } = useI18n();
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0));
  useEffect(() => {
    if (prefersReducedMotion() || label) {
      setShown(value);
      return;
    }
    const n = new Animated.Value(0);
    const id = n.addListener(({ value: v }) => setShown(Math.round(v)));
    const anim = Animated.timing(n, { toValue: value, duration: 900, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    anim.start();
    return () => {
      anim.stop();
      n.removeListener(id);
    };
  }, [value, delay, label]);
  return (
    <T size={size} color={color} style={{ fontVariant: ["tabular-nums"] }}>
      {label || t("leaderboard.pts", { n: shown })}
    </T>
  );
}

function useRise(delay: number, dy: number, from = 1) {
  const v = useRef(new Animated.Value(prefersReducedMotion() ? 1 : 0)).current;
  useEffect(() => {
    if (prefersReducedMotion()) return;
    Animated.timing(v, { toValue: 1, duration: 620, delay, easing: Easing.out(Easing.back(1.55)), useNativeDriver: true }).start();
  }, [v, delay]);
  return {
    style: {
      opacity: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1], extrapolate: "clamp" }),
      transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [dy, 0] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [from, 1] }) }],
    },
  };
}

function initial(name: string): string {
  return (String(name || "").trim()[0] || "?").toUpperCase();
}

const s = StyleSheet.create({
  chips: { position: "absolute", top: 34, right: 520, flexDirection: "row", gap: 6, zIndex: 8 },
  chip: { minHeight: 44, paddingHorizontal: 12, borderRadius: 999, borderWidth: 2, borderColor: "rgba(255,255,255,0.55)", backgroundColor: "rgba(255,245,252,0.95)", flexDirection: "row", alignItems: "center", gap: 6 },
  fill: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0 },
  spot: { position: "absolute", left: 960 - 560, top: 194 - 560, width: 1120, height: 1120, borderRadius: 560, backgroundColor: "rgba(255,160,220,0.16)" },
  // .host-leaderboard__title and .host-fast-result-title: clamp(32px, 3.6vw, 48px), 46 on a 1280 screen.
  title: { position: "absolute", left: 36, top: 27, letterSpacing: -0.46, lineHeight: 46, ...web({ WebkitTextStroke: "3.45px rgba(177,25,128,0.88)", paintOrder: "stroke fill", textShadow: "0 4px 0 rgba(116,60,155,0.4), 0 10px 22px rgba(15,23,42,0.28)" }) },
  board: { position: "absolute", left: 344, top: 96, width: 1232, height: 864 },
  empty: { position: "absolute", top: 400, left: 0, right: 0, textAlign: "center" },
  fastEmpty: { top: 0, lineHeight: 80 },
  spotlight: { height: 518, justifyContent: "flex-end", paddingLeft: 185, paddingRight: 74, paddingTop: 8 },
  podium: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 14 },
  person: { alignItems: "center", gap: 6, marginBottom: 8 },
  crown: { marginBottom: -4 },
  avatar: { borderWidth: 4, borderColor: "#FFFFFF", alignItems: "center", justifyContent: "center", shadowColor: "#8C236E", shadowOpacity: 0.26, shadowRadius: 0, shadowOffset: { width: 0, height: 4 } },
  avatarFirst: { shadowColor: "#FC7DBA", shadowOpacity: 0.65, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  namePill: { maxWidth: 360, borderRadius: 999, backgroundColor: "rgba(91,24,72,0.82)", paddingHorizontal: 16, paddingTop: 2, paddingBottom: 4 },
  scorePill: { borderRadius: 999, backgroundColor: "rgba(255,245,252,0.94)", paddingHorizontal: 16, paddingVertical: 4, shadowColor: "#781E5A", shadowOpacity: 0.14, shadowRadius: 0, shadowOffset: { width: 0, height: 2 } },
  plinth: {
    width: "100%",
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.45)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#8C286E",
    shadowOpacity: 0.18,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 8 },
  },
  plinthNum: { lineHeight: 90, textShadowColor: "rgba(90,20,70,0.22)", textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 0 },
  sheet: {
    height: 346,
    marginTop: -6,
    paddingTop: 22,
    paddingHorizontal: 18,
    paddingBottom: 10,
    borderWidth: 4,
    borderColor: "rgba(162,89,255,0.45)",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    backgroundColor: "#FFFAFD",
    shadowColor: "#FFB1ED",
    shadowOpacity: 0.55,
    shadowRadius: 30,
    overflow: "hidden",
  },
  handle: { position: "absolute", top: 10, left: "50%", marginLeft: -24, width: 48, height: 5, borderRadius: 999, backgroundColor: "rgba(177,25,128,0.22)" },
  rankRow: { minHeight: 58, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 4, borderRadius: 16 },
  rankRowOdd: { backgroundColor: "rgba(255,200,230,0.35)" },
  rankNum: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(177,25,128,0.16)", alignItems: "center", justifyContent: "center", marginRight: 4 },
  rankAvatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 3, borderColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  cheer: { position: "absolute", left: 354, top: 280, width: 132, alignItems: "center" },
  caption: { zIndex: 2, borderWidth: 3, borderColor: "#FFFFFF", borderRadius: 18, backgroundColor: "#FFF5FB", paddingHorizontal: 12, paddingVertical: 8 },
  captionTail: { width: 0, height: 0, borderLeftWidth: 9, borderRightWidth: 9, borderTopWidth: 11, borderLeftColor: "transparent", borderRightColor: "transparent", borderTopColor: "#FFFFFF", marginTop: -1 },
  tabs: {
    position: "absolute",
    left: 813,
    top: 976,
    flexDirection: "row",
    gap: 8,
    padding: 8,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.22)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.5)",
  },
  tab: { minWidth: 134, height: 48, borderRadius: 999, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  tabActive: { shadowColor: "#581C87", shadowOpacity: 0.28, shadowRadius: 0, shadowOffset: { width: 0, height: 4 } },
  tabIdle: { backgroundColor: "rgba(255,245,252,0.92)", shadowColor: "#781E5A", shadowOpacity: 0.14, shadowRadius: 0, shadowOffset: { width: 0, height: 4 } },
});


// After Finish on Buzz In, Everyone Answers, video, slides and lectures: the round's board and the
// class's, with Dashboard back to the exercises.
export function WrapUpStage({ wrap, onBack, onNextStarted }: { wrap: { exerciseLeaderboard: LeaderboardRow[]; semesterLeaderboard: LeaderboardRow[] }; onBack: () => void; onNextStarted?: () => void }) {
  return <RoundComplete current={toPodiumRows(wrap.exerciseLeaderboard)} overall={toPodiumRows(wrap.semesterLeaderboard)} onBack={onBack} footer={<BoardsFooter onBack={onBack} onNextStarted={onNextStarted} />} />;
}

// Dashboard, and the gold "Next exercise: …" / "Next section: …" when the course has one
// (.host-leaderboard__nav). `onNextStarted` lets the screen drop its boards when the next
// exercise opens on the same screen.
export function BoardsFooter({ onBack, onNextStarted }: { onBack: () => void; onNextStarted?: () => void }) {
  const { t } = useI18n();
  const next = useNextStep();
  const { startError, startBusy } = useHostSession();
  return (
    <>
      <PillButton label={t("common.dashboard")} onPress={onBack} tone="ghost" back preferred={!next.step} testID="back-sections" />
      {!!next.step && (
        <PillButton
          label={(next.busy || startBusy) && next.step.type === "section" ? t("quiz.startingNextSection") : next.label}
          onPress={() => void next.go(onNextStarted)}
          disabled={next.busy || startBusy}
          tone="gold"
          next
          preferred
          testID="next-exercise"
        />
      )}
      {!!(startError || next.error) && <Toast text={startError || next.error} tone="wrong" />}
    </>
  );
}
