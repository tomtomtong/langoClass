// "Round complete!" in the standard look: the top three on their plinths, which rise third, second,
// first while the points count up; everyone else on a cream board beside them, each with a bar against
// the top score; "This round" / "Class total" at the bottom. With "reduce motion" on, it all just shows.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, ScrollView, StyleSheet, View } from "react-native";
import { FocusPressable } from "../FocusPressable.tsx";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import type { LeaderboardRow } from "@lango/core";
import { useI18n } from "@lango/ui";
import { Burst, Enter, prefersReducedMotion } from "./Impact.tsx";
import { C, PillButton, T, Toast, TommySprite } from "./kit.tsx";
import { Board, CountUp, CREAM, Face, GOLD, SHOW, ShowStage, fitText, useGlide, type ShowFact } from "./show.tsx";
import { useHostSession } from "../HostSession.tsx";
import { useNextStep } from "../useNextStep.ts";

export type PodiumRow = { id: string; name: string; score: number };

export function toPodiumRows(rows: LeaderboardRow[]): PodiumRow[] {
  return rows.map((row) => ({ id: row.id, name: row.name, score: Number(row.score) || 0 }));
}

export function RoundComplete({ current, overall, title, onBack, onNextStarted, facts, empty, percent }: {
  current: PodiumRow[];
  overall?: PodiumRow[];
  title?: string;
  onBack: () => void;
  // Lets the screen drop its boards when the next exercise opens on the same screen.
  onNextStarted?: () => void;
  // Fast MC's own facts; the others show how many scored and the class's points.
  facts?: ShowFact[];
  empty?: string;
  // The scores are shares, not points.
  percent?: boolean;
}) {
  const { t } = useI18n();
  const next = useNextStep();
  const { startError, startBusy } = useHostSession();
  const hasOverall = !!overall && overall.length > 0;
  // A round that gave no points (slides, a video) opens on the class total.
  const [view, setView] = useState<"current" | "overall">(!current.length && hasOverall ? "overall" : "current");
  const rows = view === "overall" && overall ? overall : current;
  const shownFacts =
    facts ||
    (rows.length
      ? [
          { value: String(rows.filter((row) => row.score > 0).length || rows.length), label: t("leaderboard.playersScored") },
          { value: rows.reduce((sum, row) => sum + Math.max(0, row.score), 0).toLocaleString(), label: t("leaderboard.classPts") },
        ]
      : []);
  const text = (n: number) => (percent ? `${n}%` : t("leaderboard.pts", { n }));
  return (
    <ShowStage
      title={title || t(view === "overall" && current.length ? "leaderboard.overallResults" : "leaderboard.exerciseResults")}
      facts={shownFacts}
      onBack={onBack}
      home={<PillButton label={t("common.dashboard")} onPress={onBack} tone="ghost" height={76} size={30} back preferred={!next.step} testID="back-sections" />}
      status={hasOverall && <Views view={view} onView={setView} />}
      actions={
        !!next.step && (
          <PillButton
            label={(next.busy || startBusy) && next.step.type === "section" ? t("quiz.startingNextSection") : next.label}
            onPress={() => void next.go(onNextStarted)}
            disabled={next.busy || startBusy}
            tone="gold"
            height={76}
            size={30}
            next
            preferred
            style={{ maxWidth: 760 }}
            testID="next-exercise"
          />
        )
      }
    >
      {rows.some((row) => row.score > 0) ? <Arena key={view} rows={rows} text={text} /> : <Nobody text={empty || t("leaderboard.noScores")} />}
      {!!(startError || next.error) && <Toast text={startError || next.error} tone="wrong" />}
    </ShowStage>
  );
}

// After Finish on Buzz In, Everyone Answers, video, slides and lectures.
export function WrapUpStage({ wrap, onBack, onNextStarted }: { wrap: { exerciseLeaderboard: LeaderboardRow[]; semesterLeaderboard: LeaderboardRow[] }; onBack: () => void; onNextStarted?: () => void }) {
  return <RoundComplete current={toPodiumRows(wrap.exerciseLeaderboard)} overall={toPodiumRows(wrap.semesterLeaderboard)} onBack={onBack} onNextStarted={onNextStarted} />;
}

function Views({ view, onView }: { view: "current" | "overall"; onView: (view: "current" | "overall") => void }) {
  const { t } = useI18n();
  return (
    <View style={s.tabs}>
      {(["current", "overall"] as const).map((key) => {
        const on = key === view;
        return (
          <FocusPressable key={key} onPress={() => onView(key)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[s.tab, on && { backgroundColor: CREAM }]} testID={`board-${key}`}>
            <T size={26} color={on ? C.primaryDeep : "#FFFFFF"}>
              {t(key === "current" ? "leaderboard.currentSession" : "leaderboard.overall")}
            </T>
          </FocusPressable>
        );
      })}
    </View>
  );
}

const PLINTHS = [
  { height: 400, colors: ["#FFE27A", "#F6AE2D"] as const, ink: "#8A4B00", face: 150, name: 38, score: 44 },
  { height: 276, colors: ["#F4EEFB", "#CFC0E4"] as const, ink: "#57427B", face: 118, name: 32, score: 36 },
  { height: 196, colors: ["#FBD3A8", "#DE9558"] as const, ink: "#7A3E10", face: 118, name: 32, score: 36 },
];
const COLUMN = 262;
const ROW_H = 92;
// Third, second, first.
const RISE_AT = [900, 450, 0];
const RISE_MS = 620;
// When the winner lands, for the applause.
export const WINNER_LANDS_MS = RISE_AT[0]! + RISE_MS;

// `host`: who stands beside the plinths, in place of Uncle Tommy. `accent`: the faces, scores and bars, in place of purple.
export function Arena({ rows, text, host, accent }: { rows: PodiumRow[]; text: (n: number) => string; host?: ReactNode; accent?: string }) {
  const { t } = useI18n();
  // Only points put a student on a plinth.
  const top = rows.slice(0, 3).filter((row) => row.score > 0);
  const rest = rows.slice(top.length);
  const best = Math.max(1, rows[0]?.score || 0);
  const restH = Math.min(SHOW.bottom - SHOW.top, rest.length * ROW_H + 40);
  return (
    <>
      <View style={[s.floor, { width: rest.length ? 1090 : SHOW.width }]}>
        <Enter style={{ alignItems: "center", marginRight: 26 }} pointerEvents="none" from={{ y: 60 }} duration={620} ease="back">
          <View style={s.bubble}>
            <T size={26} color={C.title} style={{ textAlign: "center", lineHeight: 34 }}>
              {t("leaderboard.tommyCheer")}
            </T>
          </View>
          {host || <TommySprite width={206} />}
        </Enter>
        {/* Left to right: second, first, third. */}
        {[1, 0, 2].filter((i) => i < top.length).map((i) => (
          <Place key={top[i]!.id || i} row={top[i]!} rank={i} text={text} accent={accent} />
        ))}
      </View>
      {rest.length > 0 && (
        <Board top={SHOW.bottom - restH} height={restH} style={s.rest}>
          <ScrollView contentContainerStyle={{ paddingVertical: 20, paddingHorizontal: 28 }}>
            {rest.map((row, i) => (
              <RestRow key={row.id || i} row={row} rank={top.length + i + 1} share={Math.max(0, row.score) / best} text={text} accent={accent} />
            ))}
          </ScrollView>
        </Board>
      )}
    </>
  );
}

function Place({ row, rank, text, accent = C.primaryDeep }: { row: PodiumRow; rank: number; text: (n: number) => string; accent?: string }) {
  const look = PLINTHS[rank]!;
  const at = RISE_AT[rank]!;
  const rise = useRef(new Animated.Value(prefersReducedMotion() ? 0 : look.height)).current;
  const [bursts, setBursts] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const run = Animated.timing(rise, { toValue: 0, duration: RISE_MS, delay: at, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: true });
    run.start();
    // The winner lands with a burst.
    const timer = rank === 0 ? setTimeout(() => setBursts(1), at + 620) : null;
    return () => {
      run.stop();
      if (timer) clearTimeout(timer);
    };
  }, [rise, at, rank]);
  return (
    <View style={{ width: COLUMN, alignItems: "center" }}>
      <Enter style={s.person} from={{ y: 80, scale: 0.4 }} delay={at + 300} duration={520} ease="back">
        {rank === 0 && <Crown />}
        <View style={{ alignItems: "center", justifyContent: "center" }}>
          {rank === 0 && <Burst bursts={bursts} color={GOLD} ink="#3A1C66" size={420} />}
          <Face name={row.name} size={look.face} color={CREAM} ink={accent} />
        </View>
        <T size={fitText(row.name, COLUMN - 14, 60, look.name)} color="#FFFFFF" lines={1} style={{ maxWidth: COLUMN - 10, marginTop: 8 }}>
          {row.name}
        </T>
        <CountUp value={row.score} size={look.score} color={GOLD} delay={at + 400} text={text} />
      </Enter>
      <View style={{ height: look.height, width: COLUMN - 14, overflow: "hidden", borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>
        <Animated.View style={{ flex: 1, transform: [{ translateY: rise }] }}>
          <LinearGradient colors={look.colors} style={s.plinth}>
            <T size={rank === 0 ? 150 : 110} color={look.ink} style={{ lineHeight: rank === 0 ? 170 : 126 }}>
              {rank + 1}
            </T>
          </LinearGradient>
        </Animated.View>
      </View>
    </View>
  );
}

function RestRow({ row, rank, share, text, accent = C.primaryDeep }: { row: PodiumRow; rank: number; share: number; text: (n: number) => string; accent?: string }) {
  const v = useGlide(share, 900, undefined, 700 + Math.min(8, rank) * 60);
  return (
    <View style={s.row}>
      <T size={30} color={C.ink} style={{ width: 46, textAlign: "center" }}>
        {row.score > 0 ? rank : ""}
      </T>
      <Face name={row.name} size={58} color={accent} />
      <View style={{ flex: 1, gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 14 }}>
          <T w={800} size={28} color={C.title} lines={1} style={{ flex: 1 }}>
            {row.name}
          </T>
          <T size={28} color={accent} style={{ fontVariant: ["tabular-nums"] }}>
            {text(row.score)}
          </T>
        </View>
        <View style={{ height: 10, borderRadius: 5, backgroundColor: "#EFE1F5" }}>
          <Animated.View style={{ height: 10, borderRadius: 5, backgroundColor: accent === C.primaryDeep ? C.primary : accent, width: v.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }} />
        </View>
      </View>
    </View>
  );
}

// No points to show: Uncle Tommy still thanks the class.
function Nobody({ text }: { text: string }) {
  const { t } = useI18n();
  return (
    <Enter style={s.nobody} pointerEvents="none" from={{ y: 60 }} duration={620} ease="back">
      <TommySprite width={400} />
      <View style={{ maxWidth: 900, gap: 14 }}>
        <T size={92} color="#FFFFFF" style={{ lineHeight: 112 }}>
          {t("leaderboard.tommyCheer")}
        </T>
        <T w={800} size={36} color="#FFFFFF">
          {text}
        </T>
      </View>
    </Enter>
  );
}

function Crown() {
  return (
    <Svg width={76} height={52} viewBox="0 0 76 52" style={{ marginBottom: 4 }}>
      <Path d="M8 48L3 14l18 13L38 3l17 24 18-13-5 34z" fill={GOLD} stroke="#F6AE2D" strokeWidth={4} strokeLinejoin="round" />
    </Svg>
  );
}

const s = StyleSheet.create({
  floor: { position: "absolute", left: SHOW.left, top: SHOW.top, height: SHOW.bottom - SHOW.top, flexDirection: "row", alignItems: "flex-end", justifyContent: "center" },
  bubble: { width: 230, borderRadius: 24, backgroundColor: CREAM, paddingHorizontal: 18, paddingVertical: 14, marginBottom: 14 },
  person: { alignItems: "center", paddingBottom: 16 },
  plinth: { flex: 1, alignItems: "center", paddingTop: 14 },
  rest: { left: SHOW.left + 1120, width: SHOW.width - 1120 },
  row: { flexDirection: "row", alignItems: "center", gap: 18, height: ROW_H },
  nobody: { position: "absolute", left: SHOW.left, width: SHOW.width, top: SHOW.top, height: SHOW.bottom - SHOW.top, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 70 },
  tabs: { flexDirection: "row", gap: 6, padding: 7, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.16)" },
  tab: { minWidth: 168, height: 64, borderRadius: 999, alignItems: "center", justifyContent: "center", paddingHorizontal: 26 },
});
