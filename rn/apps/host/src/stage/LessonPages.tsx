// The pages an autoclass lesson does not write itself: how the class answered, who got it right, a poll, and Tommy
// answering a student. They are on the same stage as the waiting room and the exercises (show.tsx): the lesson's frame
// puts the stage lights behind them (LessonShell `scenery`), and each page is laid out on 1920 x 1080 and scaled to the
// lesson's stage. An adult lesson has them in navy and teal, a paper lesson on its own paper.
import { forwardRef, useEffect, useState, type ReactNode } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path, type CircleProps } from "react-native-svg";
import { Autoclass } from "@lango/core";
import { TOKENS, useI18n, useTokens } from "@lango/ui";
import { CastActor, MINT, NAVY, SERIF, useAdultLook, useCoachPose } from "../AdultLesson.tsx";
import { useStageTokens } from "../LessonShell.tsx";
import type { PollView, ResultView, TutorView } from "../useAutoclass.ts";
import { web } from "./css.ts";
import { Burst, Enter, prefersReducedMotion } from "./Impact.tsx";
import { C, STAGE_H, STAGE_W, T } from "./kit.tsx";
import { CountUp, CREAM, GOLD, SHADOW, VerdictMark, VERDICTS, Wave, fitText, useGlide } from "./show.tsx";
import { TommyActor, TOMMY_RATIO } from "./TommyActor.tsx";
import type { TommyPose } from "./tommyPoses.ts";
import { Bubble } from "./WaitingStage.tsx";

// What he does while he says it: the gesture goes with how the class did.
const MOODS: Record<ResultView["mood"], TommyPose> = { neutral: "explain", happy: "praise", excited: "cheer" };

// ---- The look ----

type Choice = { bg: string; fg: string; tint: string };
// The answer colours of the phones, A to F (core autoclass/look.ts OPTION_COLORS), each with its tint for a tile's fill.
export const CHOICES: Choice[] = [
  { bg: "#E838A8", fg: "#FFFFFF", tint: "#F9C4E4" },
  { bg: "#FFE566", fg: "#4B2E83", tint: "#FFF0A3" },
  { bg: "#5C3A9E", fg: "#FFFFFF", tint: "#D3C4EE" },
  { bg: "#45E0E8", fg: "#1A3D42", tint: "#B9F0F3" },
  { bg: "#C02888", fg: "#FFFFFF", tint: "#EBC0DC" },
  { bg: "#28C4CC", fg: "#12363A", tint: "#BCEAED" },
];
const PAPER = TOKENS["paper-collage"];
const STANDARD = { onBack: "#FFFFFF", gold: GOLD, board: CREAM, dim: "#D9CCE6", band: "#EFE1F5", ink: C.title, soft: C.ink, accent: C.primaryDeep, unlit: "#B9B0C6", good: VERDICTS.correct.ink, goodTrack: "#D3EFEB", win: GOLD, choices: CHOICES, round: 1, edge: null as string | null, serif: false };
const ADULT: typeof STANDARD = { ...STANDARD, gold: "#F9C688", board: "#FFFFFF", dim: "#C9D3D6", band: "#EDF3F0", ink: NAVY, soft: "#48606C", accent: "#09695F", unlit: "#A9B8BC", good: "#0B6B3C", win: "#F9C688", round: 0.5, serif: true };
const COLLAGE: typeof STANDARD = {
  ...STANDARD, onBack: PAPER.color.ink, gold: PAPER.color.wrong, board: PAPER.color.surface, dim: "#E9DCC8", band: "#EFDFC8", ink: PAPER.color.ink, soft: PAPER.color.muted, accent: PAPER.color.primary, unlit: "#B9A590",
  good: PAPER.color.correct, goodTrack: "#D5DCC6", win: "#C98A2B", choices: PAPER.options.map((o) => ({ bg: o.bg, fg: o.fg, tint: `${o.bg}88` })), round: 0.2, edge: PAPER.color.line,
};
function usePageLook() {
  const adult = useAdultLook();
  const paper = useTokens() === PAPER;
  return adult ? ADULT : paper ? COLLAGE : STANDARD;
}
type Look = typeof STANDARD;

// Wording shared with the phones starts with a picture letter; the pages draw their own marks.
const bare = (text: string) => text.replace(/^[\p{Extended_Pictographic}\u{FE0F}\u{200D}\s]+/u, "");

// No word left alone on a last line.
const BALANCE = web({ textWrap: "balance" });

// ---- Where things go ----

const LEFT = 60;
const TOP = 48;
// Beside Tommy, and above him beside the QR code in the corner.
const MAIN_W = 1370;
const WIDE_W = 1580;
const SAY_H = 176;
const SAY_TOP = STAGE_H - 34 - SAY_H;
const GAP = 20;

function Canvas({ children, testID }: { children: ReactNode; testID: string }) {
  const { u } = useStageTokens();
  const width = u * 100;
  const scale = width / STAGE_W;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none" testID={testID}>
      <View style={{ position: "absolute", width: STAGE_W, height: STAGE_H, left: (width - STAGE_W) / 2, top: (width * (STAGE_H / STAGE_W) - STAGE_H) / 2, transform: [{ scale }] }} pointerEvents="box-none">
        {children}
      </View>
    </View>
  );
}

function Panel({ box, children, style, delay = 0 }: { box: { left?: number; top: number; width: number; height: number }; children: ReactNode; style?: object; delay?: number }) {
  const look = usePageLook();
  return (
    <Enter style={[{ position: "absolute", left: LEFT, ...box, borderRadius: 40 * look.round, backgroundColor: look.board, overflow: "hidden" }, edge(look), SHADOW, style]} from={{ y: 40, scale: 0.97 }} delay={delay} duration={560} ease="expo">
      {children}
    </Enter>
  );
}
const edge = (look: Look) => (look.edge ? { borderWidth: 2, borderColor: look.edge } : null);

// A heading in the lesson's own type.
function Words({ children, size, color, lines, header, style, testID }: { children: ReactNode; size: number; color: string; lines?: number; header?: boolean; style?: object; testID?: string }) {
  const look = usePageLook();
  return (
    <T size={size} color={color} lines={lines} style={[{ lineHeight: Math.round(size * 1.26), letterSpacing: -size * 0.008 }, BALANCE, look.serif && header ? SERIF : null, style]} {...(header ? { accessibilityRole: "header" as const } : {})} testID={testID}>
      {children}
    </T>
  );
}

// What this page is, over its question.
function Kicker({ text, style }: { text: string; style?: object }) {
  const look = usePageLook();
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap: 16 }, style]}>
      <View style={{ width: 14, height: 34, borderRadius: 7, backgroundColor: look.gold }} />
      <T size={36} color={look.gold} lines={1} style={{ lineHeight: 46 }}>
        {text}
      </T>
    </View>
  );
}

// ---- Tommy ----

// He presents from a round spotlight with his name on it, which also closes off the foot of his picture.
function Presenter({ pose: gesture, words = "", height = 560, testID }: { pose: TommyPose; words?: string; height?: number; testID: string }) {
  const adult = useAdultLook();
  const look = usePageLook();
  const pose = useCoachPose(words, gesture === "praise" || gesture === "cheer" ? "thumbsUp" : "present");
  const plate = (
    <View style={[s.plate, { borderRadius: 999 * (look.round > 0.3 ? 1 : 0.01), backgroundColor: look.board }, edge(look), SHADOW]}>
      <T size={27} color={look.accent} lines={1} style={{ lineHeight: 36 }}>
        Uncle Tommy
      </T>
    </View>
  );
  if (adult)
    return (
      <Enter style={[s.presenter, { width: 400 }]} from={{ y: 60 }} delay={120} duration={620} ease="expo" pointerEvents="none">
        <View style={{ width: 400, height: 400, borderRadius: 28, overflow: "hidden", backgroundColor: MINT }}>
          <CastActor who="tommy" look="smart-casual" flip pose={pose} size={400} zoom={2} testID={testID} />
        </View>
        {plate}
      </Enter>
    );
  const width = height / TOMMY_RATIO;
  const disc = 380;
  return (
    <Enter style={[s.presenter, { width }]} from={{ y: 90 }} delay={120} duration={620} ease="back" pointerEvents="none">
      <LinearGradient colors={look === COLLAGE ? ["#E3C48A", "#D9AA91"] : ["#FFE9A8", "#F9B545"]} style={{ position: "absolute", top: 46, left: (width - disc) / 2, width: disc, height: disc, borderRadius: disc / 2, borderWidth: 10, borderColor: look.board }} />
      <TommyActor pose={gesture} width={width} style={{ marginBottom: 22 }} testID={testID} />
      <View style={{ position: "absolute", bottom: 0 }}>{plate}</View>
    </Enter>
  );
}

// What he is saying, pointing at him. `waiting`: his words are on their way.
function Says({ text, top = SAY_TOP, height = SAY_H, max = 50, waiting, testID }: { text: string; top?: number; height?: number; max?: number; waiting?: boolean; testID?: string }) {
  const look = usePageLook();
  if (!text && !waiting) return null;
  const size = fitText(text, MAIN_W - 2 * 48, height - 36, max);
  return (
    <Enter style={[s.says, { top, height, borderRadius: 36 * look.round, backgroundColor: look.board }, edge(look), SHADOW]} from={{ x: 30, scale: 0.94 }} duration={460} ease="back" pointerEvents="none">
      {!look.edge && <View style={[s.saysTail, { backgroundColor: look.board, top: height - 92 }]} />}
      {text ? (
        <T w={800} size={size} color={look.ink} style={{ lineHeight: Math.round(size * 1.3) }} accessibilityLiveRegion="polite" testID={testID}>
          {text}
        </T>
      ) : (
        <Wave color={look.accent} height={64} bars={7} />
      )}
    </Enter>
  );
}

// ---- Answers ----

// The ring of how the class answered: a slice per answer, in the tiles' colours, drawn round once.
function Donut({ rows, total, label, size }: { rows: { count: number; color: string }[]; total: number; label: string; size: number }) {
  const look = usePageLook();
  const band = Math.round(size * 0.17);
  const r = (size - band) / 2;
  const round = 2 * Math.PI * r;
  const v = useGlide(1, 1100, undefined, 260);
  const slices = Autoclass.donutSlices(rows);
  const gap = slices.length > 1 ? 5 : 0;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }} accessible accessibilityRole="image" accessibilityLabel={`${label}: ${total}`}>
      <Svg width={size} height={size} style={[StyleSheet.absoluteFill, { transform: [{ rotate: "-90deg" }] }]}>
        {slices.map((slice, index) => (
          <Circle key={index} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={slice.color} strokeWidth={band} strokeDasharray={`${Math.max(1, (slice.end - slice.start) * round - gap)} ${round}`} strokeDashoffset={-slice.start * round} />
        ))}
        <Cover cx={size / 2} cy={size / 2} r={r} fill="none" stroke={look.board} strokeWidth={band + 4} strokeDasharray={`${round} ${round}`} strokeDashoffset={v.interpolate({ inputRange: [0, 1], outputRange: [0, -round] })} />
      </Svg>
      <CountUp value={total} size={size * 0.3} color={look.ink} delay={260} />
      <T w={800} size={Math.round(size * (label.length > 8 ? 0.072 : 0.09))} color={look.soft} lines={2} style={{ textAlign: "center", maxWidth: size * 0.56 }}>
        {label}
      </T>
    </View>
  );
}
// Animated adds `collapsable`, which an SVG element on the web does not take (as charts.tsx).
const Cover = Animated.createAnimatedComponent(forwardRef<Circle, CircleProps & { collapsable?: boolean }>(({ collapsable: _, ...props }, ref) => <Circle ref={ref} {...props} />));

type Row = { text: string; share: number; count: string; mark?: ReactNode; choice: Choice; win?: boolean; dim?: boolean; testID?: string };

// One answer: its letter in its colour, its words over a fill as wide as its share, and how many.
function Tile({ row, box, delay, label }: { row: Row; box: { left: number; top: number; width: number; height: number }; delay: number; label?: ReactNode }) {
  const look = usePageLook();
  const fill = useGlide(Math.min(1, Math.max(0, row.share)), 900);
  const letterW = Math.min(124, box.height);
  const countW = row.count ? Math.max(96, row.count.length * 30 + 20) : 24;
  const size = fitText(row.text, box.width - letterW - 48 - countW, box.height - 16, 56);
  const radius = 30 * look.round;
  return (
    <Enter style={{ position: "absolute", ...box }} from={{ y: 60, scale: 0.94 }} delay={delay} duration={520} ease="back" testID={row.testID}>
      <View style={[s.tile, { borderRadius: radius, backgroundColor: row.dim ? look.dim : look.board }, edge(look), SHADOW]}>
        <View style={[s.letter, { width: letterW, backgroundColor: row.choice.bg, opacity: row.dim ? 0.55 : 1 }]}>{label}</View>
        <View style={{ flex: 1, justifyContent: "center" }}>
          <Animated.View style={[s.fill, { backgroundColor: row.choice.tint, opacity: row.dim ? 0.5 : 1, width: fill.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />
          <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: 30, paddingRight: 18 }}>
            <T w={800} size={size} color={look.ink} style={{ flex: 1, lineHeight: Math.round(size * 1.24) }}>
              {row.text}
            </T>
            <T size={Math.min(50, box.height * 0.44)} color={look.ink} lines={1} style={{ width: countW, textAlign: "center", fontVariant: ["tabular-nums"] }}>
              {row.count}
            </T>
          </View>
        </View>
      </View>
      {row.win && (
        <>
          <View style={[s.outline, { borderRadius: radius + 9, borderColor: row.mark ? "#5BE3C0" : look.win }]} pointerEvents="none" />
          {!!row.mark && (
            <Enter style={s.mark} from={{ scale: 0.2 }} duration={460} ease="spring" pointerEvents="none">
              {row.mark}
            </Enter>
          )}
        </>
      )}
    </Enter>
  );
}

// The boxes for `n` tiles: one under another, or two and two when there are more than three.
function tileBoxes(n: number, top: number, height: number, columns = n > 3 ? 2 : 1, tallest = 150) {
  const lines = Math.ceil(n / columns);
  const width = (MAIN_W - GAP * (columns - 1)) / columns;
  const h = Math.min(tallest * (columns > 1 ? 1.3 : 1), (height - GAP * (lines - 1)) / lines);
  return Array.from({ length: n }, (_, i) => ({ left: LEFT + (i % columns) * (width + GAP), top: top + Math.floor(i / columns) * (h + GAP), width, height: h }));
}

const Letter = ({ index, choice, size }: { index: number; choice: Choice; size: number }) => (
  <T size={size} color={choice.fg} style={{ lineHeight: size * 1.2 }}>
    {String.fromCharCode(65 + index)}
  </T>
);

// The right answer is marked once the tiles have filled.
function useTold(wait: number): boolean {
  const [told, setTold] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setTold(true), prefersReducedMotion() ? 0 : wait);
    return () => clearTimeout(timer);
  }, [wait]);
  return told;
}

// ---- Results ----

// (1) The question, its answer and how the class answered, (2) who got it right. A warm-up has no marks: only the
// question and the answers Tommy reads out.
export function ResultPage({ view }: { view: ResultView }) {
  return (
    <Canvas testID={`result-page-${view.page}`}>
      {view.kind === "warm" ? <WarmPage view={view} /> : view.page === 1 ? <AnswersPage view={view} /> : <RightPage view={view} />}
      <Presenter pose={MOODS[view.mood]} words={view.caption} testID={`tommy-${view.mood}`} />
      {view.kind !== "warm" && <Says text={bare(view.caption)} testID="tommy-says" />}
    </Canvas>
  );
}

function AnswersPage({ view }: { view: ResultView }) {
  const { t } = useI18n();
  const look = usePageLook();
  const told = useTold(1150);
  // An open question, a speaking round and a race have three outcomes of their own in place of options.
  const own: Partial<Record<ResultView["kind"], string[]>> = {
    ask: [t("host.autoclassGot"), t("host.autoclassPartly"), t("host.autoclassNotYet")],
    speak: [t("host.autoclassGreat"), t("host.autoclassAlmost"), t("host.autoclassGoodTry")],
    spell: [t("host.autoclassAllWords"), t("host.autoclassSomeWords"), t("host.autoclassNoneYet")],
  };
  const outcomes = own[view.kind];
  const options = outcomes || view.options;
  // Speaking has no right answer to show; a race shows the word the class found hardest.
  const answer = !view.answer ? "" : view.kind === "spell" ? t("host.autoclassHardest", { word: view.answer }) : t("openAnswer.answerKey", { answer: view.answer });
  const { answered, silent, counts } = view.summary;
  const most = Math.max(1, answered);
  const choice = (i: number) => (outcomes ? OUTCOMES[i % OUTCOMES.length]! : look.choices[i % look.choices.length]!);
  const slices = options.map((_, i) => ({ count: counts[i] || 0, color: choice(i).bg }));
  const ring = 236;
  const boardH = 308;
  const textW = WIDE_W - 2 * 52 - ring - 44;
  const question = view.question || t("host.autoclassClass");
  const tag = view.kind === "speak" ? t("host.autoclassSpeakTag") : view.kind === "spell" ? t("host.autoclassSpellTag") : t("host.autoclassClass");
  const size = fitText(question, textW, boardH - 64 - 54 - (answer ? 74 : 0), 72);
  const boxes = tileBoxes(options.length, TOP + boardH + 30, SAY_TOP - 30 - (TOP + boardH + 30));
  return (
    <>
      <Panel box={{ top: TOP, width: WIDE_W, height: boardH }}>
        <View style={s.board}>
          <View style={{ width: textW, gap: 10 }}>
            <T size={32} color={look.accent} lines={1} style={{ lineHeight: 42 }}>
              {bare(tag)}
            </T>
            <Words size={size} color={look.ink} header>
              {question}
            </Words>
            {!!answer && (
              <Enter style={{ flexDirection: "row", alignItems: "center", gap: 14 }} from={{ y: 14, scale: 0.94 }} delay={500} duration={460} ease="back">
                <VerdictMark verdict="correct" size={42} />
                <T size={38} color={look.good} lines={1} style={{ flexShrink: 1, lineHeight: 50 }}>
                  {answer}
                </T>
              </Enter>
            )}
          </View>
          <Donut rows={slices} total={answered} label={t("mcq.totalResponses")} size={ring} />
        </View>
      </Panel>
      <View style={StyleSheet.absoluteFill} pointerEvents="none" testID="result-legend">
        {options.map((text, i) => {
          const right = !outcomes && i === view.correctIndex;
          const box = boxes[i]!;
          return (
            <Tile
              key={i}
              box={box}
              delay={120 + i * 80}
              label={outcomes ? <OutcomeMark kind={view.kind} index={i} size={Math.min(64, box.height * 0.56)} /> : <Letter index={i} choice={choice(i)} size={Math.min(70, box.height * 0.5)} />}
              row={{ text, share: (counts[i] || 0) / most, count: String(counts[i] || 0), choice: choice(i), win: right && told, dim: !outcomes && !right && told, mark: <VerdictMark verdict="correct" size={70} /> }}
            />
          );
        })}
      </View>
      {/* A silent student is not a wrong answer: a quiet note, apart from the tiles. */}
      {silent > 0 && (
        <Enter style={[s.silent, { borderColor: look.onBack }]} delay={700} duration={420}>
          <T w={800} size={30} color={look.onBack} lines={1}>
            {t("host.autoclassNoAnswer")} {silent}
          </T>
        </Enter>
      )}
    </>
  );
}

// Three outcomes, best first, none of them drawn as a mistake.
const OUTCOMES: Choice[] = [
  { bg: "#00857D", fg: "#FFFFFF", tint: "#C4EBE6" },
  { bg: "#F9B545", fg: "#4A2C00", tint: "#FFE7B5" },
  { bg: "#8B6FC4", fg: "#FFFFFF", tint: "#DFD3F3" },
];
const OUTCOME_PATHS = {
  tick: "M5 12.8l4.6 4.6L19.4 7",
  star: "M12 3.2l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17.2l-5.4 2.9 1-6.1L3.2 9.7l6.1-.9z",
  near: "M4.5 14c2.2-4 5-4 7.5-2s5.3 2 7.5-2",
  up: "M12 19V6M6.2 11.4L12 5.6l5.8 5.8",
};
function OutcomeMark({ kind, index, size }: { kind: ResultView["kind"]; index: number; size: number }) {
  const path = OUTCOME_PATHS[index === 0 ? (kind === "ask" ? "tick" : "star") : index === 1 ? "near" : "up"];
  const color = OUTCOMES[index % OUTCOMES.length]!.fg;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={path} fill={path === OUTCOME_PATHS.star ? color : "none"} stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

// Everyone who got it right, with the face they had in the waiting room, popping in one by one.
function RightPage({ view }: { view: ResultView }) {
  const { t } = useI18n();
  const look = usePageLook();
  const { total, right, answered } = view.summary;
  const bandW = 372;
  const height = SAY_TOP - 30 - TOP;
  const headline =
    view.kind === "speak" ? `${bare(t("host.autoclassGreatSpeaking"))} · ${t("host.autoclassHadGo", { n: answered, total })}` : view.kind === "spell" ? bare(t("host.autoclassTopSpellers")) : t("mcq.gotItRight");
  const inner = MAIN_W - bandW - 2 * 44;
  return (
    <Panel box={{ top: TOP, width: MAIN_W, height }}>
      <View style={{ flex: 1, flexDirection: "row" }}>
        <View style={{ width: bandW, backgroundColor: look.band, alignItems: "center", justifyContent: "center", gap: 22, padding: 28 }}>
          <Share right={right} total={total} size={290} big={view.mood === "excited"} />
          <T size={33} color={look.ink} style={{ textAlign: "center", lineHeight: 44 }}>
            {t("host.autoclassRight", { n: right, total })}
          </T>
        </View>
        <View style={{ flex: 1, paddingHorizontal: 44, paddingVertical: 34, gap: 18 }}>
          <Words size={fitText(headline, inner, 70, 50)} color={look.ink} lines={1} header>
            {view.names.length ? headline : t("host.autoclassNobody")}
          </Words>
          <People names={view.names} counted={view.kind === "spell"} width={inner} height={height - 2 * 34 - 84} />
        </View>
      </View>
    </Panel>
  );
}

// How much of the class had it: the ring fills, the number in it is people, not a percentage.
function Share({ right, total, size, big }: { right: number; total: number; size: number; big: boolean }) {
  const look = usePageLook();
  const band = 32;
  const r = (size - band) / 2;
  const round = 2 * Math.PI * r;
  const v = useGlide(total ? right / total : 0, 1000, undefined, 200);
  const [bursts, setBursts] = useState(0);
  useEffect(() => {
    if (!big || prefersReducedMotion()) return;
    const timer = setTimeout(() => setBursts(1), 900);
    return () => clearTimeout(timer);
  }, [big]);
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Burst bursts={bursts} color={look.gold} size={size * 1.5} />
      <Svg width={size} height={size} style={[StyleSheet.absoluteFill, { transform: [{ rotate: "-90deg" }] }]}>
        <Circle cx={size / 2} cy={size / 2} r={r} fill={look.board} stroke={look.goodTrack} strokeWidth={band} />
        <Cover cx={size / 2} cy={size / 2} r={r} fill="none" stroke={look.good} strokeWidth={band} strokeLinecap="round" strokeDasharray={`${round} ${round}`} strokeDashoffset={v.interpolate({ inputRange: [0, 1], outputRange: [round, 0] })} opacity={right ? 1 : 0} />
      </Svg>
      <View style={{ flexDirection: "row", alignItems: "baseline" }}>
        <CountUp value={right} size={104} color={look.ink} delay={200} />
        <T w={800} size={42} color={look.soft}>
          /{total}
        </T>
      </View>
    </View>
  );
}

// Faces over names for up to twelve; more than that in lines, face beside name, so the names stay large.
function People({ names, counted, width, height }: { names: string[]; counted: boolean; width: number; height: number }) {
  const look = usePageLook();
  const n = names.length;
  const lines = n > 12;
  const columns = n <= 6 ? 3 : n <= 12 ? 4 : n <= 24 ? 3 : 4;
  const rows = Math.min(11, Math.ceil(n / columns));
  const room = columns * rows;
  const shown = n > room ? names.slice(0, room - 1) : names;
  // A paper card's edge takes a little of the width.
  const w = Math.floor((width - 6) / columns);
  const h = Math.min(height / rows, lines ? 88 : 270);
  const face = lines ? Math.min(62, h * 0.8) : n <= 3 ? 196 : n <= 6 ? 158 : Math.min(128, h - 62);
  const size = lines ? Math.min(columns > 3 ? 30 : 34, h * 0.52) : n <= 3 ? 42 : n <= 6 ? 38 : 32;
  const step = Math.min(90, 1200 / Math.max(1, n));
  return (
    <View style={{ height, flexDirection: "row", flexWrap: "wrap", alignContent: n <= 6 ? "center" : "flex-start" }}>
      {shown.map((full, i) => {
        // A race's names carry how many words each spelled.
        const cut = counted ? full.lastIndexOf(" · ") : -1;
        const name = cut > 0 ? full.slice(0, cut) : full;
        const words = cut > 0 ? full.slice(cut + 3) : "";
        return (
          <Enter key={`${full}-${i}`} style={[{ width: w, height: h, alignItems: "center" }, lines ? { flexDirection: "row", gap: 12 } : { justifyContent: "center", gap: 8 }]} from={lines ? { x: -20, scale: 0.9 } : { y: 40, scale: 0.4 }} delay={260 + i * step} duration={480} ease="back">
            <View>
              <Bubble name={name} size={face} rim={look.win} />
              {!!words && !lines && (
                <View style={[s.words, { backgroundColor: look.win }]}>
                  <T size={30} color="#4A2C00" style={{ lineHeight: 38 }}>
                    {words}
                  </T>
                </View>
              )}
            </View>
            <T w={800} size={size} color={look.ink} lines={1} style={lines ? { flex: 1, lineHeight: size * 1.35 } : { maxWidth: w - 16, lineHeight: size * 1.35 }}>
              {name}
              {lines && words ? ` · ${words}` : ""}
            </T>
          </Enter>
        );
      })}
      {n > shown.length && (
        <View style={{ width: w, height: h, justifyContent: "center" }}>
          <T size={size} color={look.accent}>
            +{n - shown.length}
          </T>
        </View>
      )}
    </View>
  );
}

function WarmPage({ view }: { view: ResultView }) {
  const look = usePageLook();
  const top = TOP + 60;
  const size = fitText(view.question, WIDE_W, 190, 76);
  const lineTop = top + 200 + 34;
  return (
    <>
      {!!view.tag && <Kicker text={bare(view.tag)} style={{ position: "absolute", left: LEFT, top: TOP }} />}
      <Enter style={{ position: "absolute", left: LEFT, top, width: WIDE_W, height: 200, justifyContent: "center" }} from={{ y: 24 }} duration={520} ease="expo">
        <Words size={size} color={look.onBack} header>
          {view.question}
        </Words>
      </Enter>
      <Says text={bare(view.caption)} waiting top={lineTop} height={STAGE_H - 60 - lineTop} max={80} testID="tommy-says" />
    </>
  );
}

// ---- Polls ----

// The vote as it comes in, then its result with Tommy talking about it. `onPick`: a lecture's hands-up poll (the
// teacher taps the answer with the most hands) or one player's own vote; `waiting`: not open yet.
export function PollPage({ poll, onPick, waiting = false }: { poll: PollView; onPick(index: number): void; waiting?: boolean }) {
  const { t } = useI18n();
  const look = usePageLook();
  const { tokens, u } = useStageTokens();
  const hands = poll.phase === "hands";
  const done = hands ? poll.picked != null : poll.phase === "result";
  const speaks = hands ? done && !!poll.summary : done;
  const max = Math.max(0, ...poll.counts);
  const total = poll.voters || poll.counts.reduce((sum, n) => sum + (n || 0), 0);
  const top = TOP + 60;
  const from = top + 176 + 24;
  // The rows keep their place when Tommy starts to talk under them.
  const least = hands ? (tokens.minTouch * STAGE_W) / Math.max(1, u * 100) : 0;
  const boxes = tileBoxes(poll.options.length, from, SAY_TOP - 26 - from, 1, 132).map((box, i) => {
    const height = Math.max(box.height, least);
    return { ...box, height, top: from + i * (height + (poll.options.length > 4 ? 14 : GAP)) };
  });
  return (
    <Canvas testID={hands ? "poll-hands" : "poll"}>
      <Kicker text={bare(done && !hands ? t("host.autoclassPollResults") : t("host.autoclassPollTag"))} style={{ position: "absolute", left: LEFT, top: TOP }} />
      <Enter style={{ position: "absolute", left: LEFT, top, width: WIDE_W, height: 176, justifyContent: "center" }} from={{ y: 24 }} duration={520} ease="expo" pointerEvents="none">
        <Words size={fitText(poll.question, WIDE_W, 168, 72)} color={look.onBack} header>
          {poll.question}
        </Words>
      </Enter>
      {poll.options.map((text, i) => {
        const count = poll.counts[i] || 0;
        const choice = look.choices[i % look.choices.length]!;
        const picked = poll.picked === i;
        const top1 = hands ? picked : done && max > 0 && count === max;
        const box = boxes[i]!;
        const tile = (at: typeof box) => (
          <Tile
            box={at}
            delay={i * 90}
            label={<Letter index={i} choice={choice} size={Math.min(64, box.height * 0.5)} />}
            row={{ text, share: hands ? (picked ? 1 : 0) : poll.shares[i] || 0, count: hands ? "" : done && total > 0 ? `${Math.round((count / total) * 100)}%` : String(count), choice, win: top1, dim: done && !top1, mark: hands ? <VerdictMark verdict="correct" size={64} /> : undefined }}
          />
        );
        if (!hands) return <View key={i} style={StyleSheet.absoluteFill} pointerEvents="none">{tile(box)}</View>;
        return (
          <Pressable
            key={i}
            onPress={() => onPick(i)}
            disabled={done || waiting}
            accessibilityRole="button"
            accessibilityLabel={text}
            aria-pressed={picked}
            testID={`hands-option-${i}`}
            style={({ pressed, focused }: any) => [{ position: "absolute", ...box, borderRadius: 30 * look.round, transform: [{ scale: pressed ? 0.985 : 1 }] }, focused && { outlineWidth: 8, outlineColor: look.gold, outlineStyle: "solid", outlineOffset: 4 } as any]}
          >
            {tile({ left: 0, top: 0, width: box.width, height: box.height })}
          </Pressable>
        );
      })}
      {speaks && <Says text={bare(poll.summary || "")} waiting testID="tommy-says" />}
      <Presenter pose={speaks ? "point" : waiting ? "ask" : "think"} words={poll.summary || ""} testID="poll-tommy" />
    </Canvas>
  );
}

// ---- Tommy answers a student ----

// The student's face and question at the top, and under it the answer, lighting up as he says it.
export function TutorPage({ view }: { view: TutorView }) {
  const { t } = useI18n();
  const look = usePageLook();
  const asks = view.name ? t("host.autoclassAsks", { name: view.name }) : t("host.autoclassAQuestion");
  const answer = view.pieces.join("");
  const face = 150;
  const askH = 236;
  const askW = WIDE_W - face - 44;
  const top = TOP + askH + 36;
  const height = STAGE_H - 44 - top;
  const size = fitText(answer, MAIN_W - 2 * 56, height - 2 * 40, 88);
  let n = 0;
  return (
    <Canvas testID="tutor-card">
      <Enter style={{ position: "absolute", left: LEFT, top: TOP + (askH - face) / 2 }} from={{ scale: 0.4 }} duration={560} ease="spring">
        <Bubble name={view.name || "?"} size={face} rim={look.gold} />
      </Enter>
      <Enter style={[s.ask, { left: LEFT + face + 44, top: TOP, width: askW, height: askH, borderRadius: 36 * look.round, backgroundColor: look.board }, edge(look), SHADOW]} from={{ x: -30, scale: 0.94 }} delay={120} duration={480} ease="back">
        {!look.edge && <View style={[s.askTail, { backgroundColor: look.board }]} />}
        <T size={34} color={look.accent} lines={1} style={{ lineHeight: 44 }}>
          {asks}
        </T>
        {view.showText && !!view.question ? (
          <Words size={fitText(view.question, askW - 2 * 48, askH - 48 - 52, 54)} color={look.ink}>
            {view.question}
          </Words>
        ) : (
          <Wave color={look.accent} height={60} bars={7} />
        )}
      </Enter>
      <Enter style={[s.says, { top, height, borderRadius: 40 * look.round, backgroundColor: look.board, paddingHorizontal: 56 }, edge(look), SHADOW]} from={{ x: 30, scale: 0.96 }} delay={260} duration={520} ease="expo">
        {!look.edge && <View style={[s.saysTail, { backgroundColor: look.board, top: height - 190 }]} />}
        {view.showText && answer ? (
          <Text accessibilityLabel={answer} testID="tutor-answer">
            {view.pieces.map((piece, index) => {
              if (/\S/.test(piece)) n += 1;
              return (
                <T key={index} w={800} size={size} color={n <= view.lit ? look.ink : look.unlit} style={{ lineHeight: Math.round(size * 1.36) }}>
                  {piece}
                </T>
              );
            })}
          </Text>
        ) : (
          <Wave color={look.accent} height={96} bars={9} />
        )}
      </Enter>
      <Presenter pose={view.showText ? "explain" : "listen"} words={view.pieces.slice(Math.max(0, view.lit - 1), view.lit).join("")} testID="tutor-tommy" />
    </Canvas>
  );
}

const s = StyleSheet.create({
  presenter: { position: "absolute", right: 20, bottom: 30, alignItems: "center", justifyContent: "flex-end" },
  plate: { alignSelf: "center", marginTop: -26, paddingHorizontal: 32, paddingVertical: 11 },
  says: { position: "absolute", left: LEFT, width: MAIN_W, justifyContent: "center", paddingHorizontal: 48 },
  saysTail: { position: "absolute", right: -13, width: 36, height: 36, borderRadius: 7, transform: [{ rotate: "45deg" }] },
  board: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 52 },
  tile: { flex: 1, flexDirection: "row", overflow: "hidden" },
  letter: { alignItems: "center", justifyContent: "center" },
  fill: { position: "absolute", left: 0, top: 0, bottom: 0 },
  outline: { position: "absolute", left: -9, top: -9, right: -9, bottom: -9, borderWidth: 8 },
  mark: { position: "absolute", left: -26, top: -28, borderRadius: 40, backgroundColor: "#FFFFFF" },
  silent: { position: "absolute", left: LEFT + MAIN_W + 40, width: 400, top: TOP + 338, alignItems: "center", paddingVertical: 12, borderRadius: 999, borderWidth: 3, borderStyle: "dashed" },
  words: { position: "absolute", right: -10, bottom: -4, minWidth: 48, paddingHorizontal: 12, borderRadius: 24, alignItems: "center" },
  ask: { position: "absolute", justifyContent: "center", paddingHorizontal: 48, gap: 8 },
  askTail: { position: "absolute", left: -13, top: 100, width: 36, height: 36, borderRadius: 7, transform: [{ rotate: "45deg" }] },
});
