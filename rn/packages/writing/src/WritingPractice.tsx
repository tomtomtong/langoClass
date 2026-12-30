// The whole writing practice, as one self-contained view: pick a word, watch each character being
// written stroke by stroke, trace it, and get it graded (offline, see gradeTrace.ts).
// No router: the host app and the students' join page both render it and decide what "back" means.
// It draws on a white panel, so it reads the same on the host's sky, the join page's photo and the
// plain elderly page. The parent scrolls; nothing in here does.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";
import { useTokens, type Tokens } from "@lango/ui";
import { WritingCanvas, type StrokeInk } from "./WritingCanvas.tsx";
import { bundledCharacters, lookupCharacter, resolveTarget, type CharacterLookup } from "./dataset.ts";
import type { Point } from "./geometry.ts";
import { gradeFree } from "./gradeFree.ts";
import { gradeTrace, type ReferenceStroke, type StrokeProblem, type WritingGrade } from "./gradeTrace.ts";
import { isChineseLocale, writingT, type WritingT } from "./messages.ts";
import { svgAvailable } from "./svg.ts";
import { useStrokeDemo } from "./useStrokeDemo.ts";

const PASS_SCORE = 70;
const TRACE_SLACK = 1.25;

// Words a learner can pick. Only those whose every character the bundle can draw are shown.
const SAMPLE_WORDS = [
  { word: "我", meaning: "I / me" },
  { word: "你", meaning: "you" },
  { word: "好", meaning: "good" },
  { word: "學", meaning: "to learn" },
  { word: "寫", meaning: "to write" },
  { word: "字", meaning: "character" },
  { word: "一二三", meaning: "one two three" },
  { word: "學校", meaning: "school" },
  { word: "蘋果", meaning: "apple" },
  { word: "早餐", meaning: "breakfast" },
  { word: "香港", meaning: "Hong Kong" },
  { word: "廣東話", meaning: "Cantonese" },
  { word: "朋友", meaning: "friend" },
];

export type WritingPracticeProps = {
  // The app's language (copy is English, Cantonese or Traditional Chinese).
  locale?: string;
  // Leaves the practice from the word list (the host's and the join page's Back).
  onExit?: () => void;
  // Opens straight on this word, skipping the list.
  initialWord?: string;
  // Biggest canvas edge in points; the host uses a larger one on tablets and TVs.
  maxCanvas?: number;
  // The word list's own heading; a host screen that already has a title turns it off.
  showTitle?: boolean;
  // A class activity (an autoclass `write` scene): `initialWord` is the whole job. No word list, no
  // back arrow, the characters come in the order given (one that cannot be drawn is skipped with a
  // note, not dropped). Each character has two steps, "write along" (trace the guide) and then "on my
  // own" (an empty square); it is reported once the learner has checked the one written on their own.
  fixed?: boolean;
  // On a phone on its side, with a height that is already the canvas's own (`maxCanvas`): the canvas takes all of it,
  // the buttons go in one row, and the score takes the steps' place, so nothing has to scroll.
  tight?: boolean;
  // Where a fixed word starts, for a phone that comes back part way.
  startIndex?: number;
  onGraded?: (result: { index: number; character: string; score: number }) => void;
  // A fixed word has been written to its last character.
  onFinish?: () => void;
};

// Whether this build can draw the writing canvas (native builds need react-native-svg).
export const writingAvailable = svgAvailable;

export function WritingPractice({ locale, onExit, initialWord, maxCanvas = 360, showTitle = true, fixed = false, tight = false, startIndex = 0, onGraded, onFinish }: WritingPracticeProps) {
  const t = useMemo(() => writingT(locale), [locale]);
  const tokens = useTokens();
  const s = useMemo(() => makeStyles(tokens), [tokens]);
  const [word, setWord] = useState<string | null>(initialWord?.trim() || null);
  if (!svgAvailable) {
    return (
      <View style={s.panel}>
        <Text style={s.body}>{t("noSvg")}</Text>
        {!!onExit && <Btn s={s} label={t("back")} onPress={onExit} quiet />}
      </View>
    );
  }
  if (word === null && !fixed) return <WordList t={t} s={s} locale={locale} onPick={setWord} onExit={onExit} showTitle={showTitle} />;
  return (
    <Practice
      key={word ?? ""}
      word={word ?? ""}
      t={t}
      s={s}
      tokens={tokens}
      maxCanvas={maxCanvas}
      fixed={fixed}
      tight={tight}
      startIndex={startIndex}
      onGraded={onGraded}
      onDone={() => (fixed ? onFinish?.() : setWord(null))}
    />
  );
}

function WordList({ t, s, locale, onPick, onExit, showTitle }: { t: WritingT; s: Styles; locale?: string; onPick: (word: string) => void; onExit?: () => void; showTitle: boolean }) {
  const available = useMemo(() => new Set(bundledCharacters()), []);
  const samples = SAMPLE_WORDS.filter(({ word }) => [...word].every((c) => available.has(c)));
  const [typed, setTyped] = useState("");
  const typedTarget = useMemo(() => resolveTarget(typed), [typed]);
  const showMeaning = !isChineseLocale(locale);
  const missing = typed.trim() && typedTarget.characters.length === 0 ? typedTarget.unsupported[0] || typed.trim()[0] : typedTarget.unsupported[0];
  return (
    <View style={s.panel}>
      {showTitle && (
        <Text style={s.title} accessibilityRole="header">
          {t("title")}
        </Text>
      )}
      <Text style={s.body}>{t("tagline")}</Text>
      <Text style={s.label}>{t("choose")}</Text>
      <View style={s.grid}>
        {samples.map(({ word, meaning }) => (
          <Pressable key={word} style={s.tile} onPress={() => onPick(word)} accessibilityRole="button" accessibilityLabel={word} testID={`write-word-${word}`}>
            <Text style={s.tileWord}>{word}</Text>
            {showMeaning && <Text style={s.tileMeaning}>{meaning}</Text>}
          </Pressable>
        ))}
      </View>
      <Text style={s.label}>{t("typeWord")}</Text>
      <TextInput
        style={s.input}
        value={typed}
        onChangeText={(text) => setTyped(text.slice(0, 8))}
        placeholder={t("typePlaceholder")}
        placeholderTextColor={s.muted.color}
        maxLength={8}
        returnKeyType="go"
        onSubmitEditing={() => typedTarget.characters.length > 0 && onPick(typed.trim())}
        testID="write-input"
      />
      {!!typed.trim() && !!missing && <Text style={s.warn}>{t(/[㐀-䶿一-鿿]/.test(missing) ? "unsupported" : "notChinese", { character: missing })}</Text>}
      <Btn s={s} label={t("start")} onPress={() => onPick(typed.trim())} disabled={typedTarget.characters.length === 0} testID="write-start" />
      {!!onExit && <Btn s={s} label={t("back")} onPress={onExit} quiet testID="write-exit" />}
    </View>
  );
}

// The two steps of a character in a class.
type Step = "trace" | "own";

type PracticeProps = {
  word: string;
  t: WritingT;
  s: Styles;
  tokens: Tokens;
  maxCanvas: number;
  fixed: boolean;
  tight: boolean;
  startIndex: number;
  onGraded?: WritingPracticeProps["onGraded"];
  onDone: () => void;
};

function Practice({ word, t, s, tokens, maxCanvas, fixed, tight, startIndex, onGraded, onDone }: PracticeProps) {
  const { width, height } = useWindowDimensions();
  // A fixed word keeps every character in its place, so the index is the class's step number.
  const slots = useMemo<CharacterLookup[]>(() => (fixed ? [...word].map(lookupCharacter) : resolveTarget(word).characters.map((c) => ({ ok: true as const, ...c }))), [fixed, word]);
  const unsupported = useMemo(() => (fixed ? [] : resolveTarget(word).unsupported), [fixed, word]);
  const [index, setIndex] = useState(() => Math.max(0, Math.min(startIndex, slots.length - 1)));
  const slot = slots[index];
  const current = slot?.ok ? slot : null;

  const [strokes, setStrokes] = useState<StrokeInk[]>([]);
  const [active, setActive] = useState<Point[] | null>(null);
  const [grade, setGrade] = useState<WritingGrade | null>(null);
  const [step, setStep] = useState<Step>("trace");
  // Written on their own and checked: the right character, laid where the learner wrote theirs.
  const [answer, setAnswer] = useState<ReferenceStroke[] | null>(null);
  const own = fixed && step === "own";
  const demo = useStrokeDemo(current?.strokes ?? []);
  // The demonstration runs first, so a learner sees the stroke order before being asked to write it;
  // touching the canvas unlocks it, and it stays unlocked so a re-watch never traps them. In a class
  // (`fixed`) the big screen has already shown the stroke order, so the pad opens ready to write and
  // "Watch again" is only there if they want it.
  const [writing, setWriting] = useState(fixed);
  // Drawing writes to a ref and commits on stroke end: a state write per touch-move drops frames.
  const activeRef = useRef<Point[]>([]);

  const reset = useCallback(() => {
    activeRef.current = [];
    setActive(null);
    setStrokes([]);
    setGrade(null);
    setAnswer(null);
  }, []);
  // The two steps can be pressed in any order: a slow learner can go back to the guide.
  const goTo = useCallback(
    (to: Step) => {
      demo.stop();
      reset();
      setWriting(true);
      setStep(to);
    },
    [demo, reset]
  );
  const playDemo = useCallback(() => {
    setWriting(false);
    demo.play();
  }, [demo]);
  const startWriting = useCallback(() => {
    demo.stop();
    setWriting(true);
  }, [demo]);

  // Play the demonstration on arrival, so "watch first, then write" is the default path (not in a class).
  useEffect(() => {
    if (current && !fixed) {
      setWriting(false);
      demo.play();
    } else if (current) setWriting(true); // a class: straight to writing, even after a "Watch again" on the last character
    return () => demo.stop();
    // Keyed to the character only: re-running when `demo` changes would restart the animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.character]);

  // As wide as the panel lets it be (measured), up to `maxCanvas`; until measured, a guess from the window.
  const [room, setRoom] = useState(0);
  // In a class the pad has to fit the screen so nothing is cut off. A phone held sideways puts the
  // canvas and the buttons side by side; upright, the canvas takes what is left of the height once
  // the rest of the panel (measured, `chrome`) and the page around it are counted.
  const wide = fixed && width >= 560 && width > height * 1.15;
  const compact = wide || (fixed && height < 700);
  const [chrome, setChrome] = useState(0);
  // The page's own padding, plus the "n of total" count above the panel when there are several characters.
  const outside = tokens.space.md * 2 + (slots.length > 1 ? 72 : 0);
  const fitSize = !fixed
    ? Math.max(200, Math.min(room || width - tokens.space.md * 4, maxCanvas, height - 330))
    : wide && tight
      ? Math.max(140, Math.min(maxCanvas, Math.floor(width * 0.4)))
    : wide
      ? Math.max(140, Math.min(maxCanvas, Math.floor(width * 0.5), height - outside - tokens.space.md * 2))
      : Math.max(140, Math.min(room || width - tokens.space.md * 4, maxCanvas, height - outside - (chrome || 330)));
  // The ink is kept in canvas pixels and graded at the canvas size, so the canvas must not change size
  // while there is ink on it. Checking adds the score card, which changes the room the canvas is
  // fitted to: without this lock the canvas shrank on "Check" and the strokes landed off the template.
  const inking = strokes.length > 0 || active !== null || grade !== null;
  const lockedSize = useRef<number | null>(null);
  if (!inking) lockedSize.current = null;
  else if (lockedSize.current === null) lockedSize.current = fitSize;
  const canvasSize = lockedSize.current ?? fitSize;

  const handleStart = useCallback(
    (point: Point) => {
      if (grade) return;
      if (!writing) startWriting();
      activeRef.current = [point];
      setActive([point]);
    },
    [grade, writing, startWriting]
  );
  const handleMove = useCallback(
    (point: Point) => {
      if (grade) return;
      const points = activeRef.current;
      const last = points[points.length - 1];
      if (last && Math.hypot(point.x - last.x, point.y - last.y) < 2) return;
      points.push(point);
      setActive([...points]);
    },
    [grade]
  );
  const handleEnd = useCallback(() => {
    if (grade) return;
    const points = activeRef.current;
    activeRef.current = [];
    setActive(null);
    if (points.length === 0) return;
    setStrokes((previous) => [...previous, { points }]);
  }, [grade]);

  const check = useCallback(() => {
    if (!current || strokes.length === 0) return;
    const ink = strokes.map((stroke) => stroke.points);
    const free = own ? gradeFree(current.strokes, ink, canvasSize) : null;
    const result = free ? free.grade : gradeTrace(current.strokes, ink, { canvasSize, slack: TRACE_SLACK });
    setAnswer(free ? free.template : null);
    setStrokes((previous) =>
      previous.map((stroke, i) => {
        const entry = result.strokes[i];
        return entry && entry.problem !== "missing" ? { ...stroke, matchedIndex: i, score: entry.score } : stroke;
      })
    );
    setGrade(result);
    // In a class the character is done when it has been written without the guide.
    if (!fixed || own) onGraded?.({ index, character: current.character, score: result.overall });
  }, [canvasSize, current, fixed, index, onGraded, own, strokes]);

  const next = useCallback(() => {
    if (index + 1 < slots.length) {
      setIndex((value) => value + 1);
      setStep("trace");
      reset();
    } else onDone();
  }, [index, onDone, reset, slots.length]);

  if (!current) {
    const missing = slot?.character ?? unsupported[0] ?? word;
    // In a class a character that cannot be drawn must not hold the lesson up: it is reported as
    // done (score 0, nobody is marked on it) and the learner moves on.
    const skip = () => {
      onGraded?.({ index, character: missing, score: 0 });
      next();
    };
    return (
      <View style={s.panel}>
        <Text style={s.body}>{t("unsupported", { character: missing })}</Text>
        {fixed ? <Btn s={s} label={index + 1 >= slots.length ? t("finish") : t("nextCharacter")} onPress={skip} testID="write-skip" /> : <Btn s={s} label={t("back")} onPress={onDone} />}
      </View>
    );
  }

  const total = current.strokes.length;
  const strokeNo = Math.min(strokes.length + 1, total);
  const isLast = index + 1 >= slots.length;

  const undo = () => setStrokes((previous) => previous.slice(0, -1));
  const showAgain = () => {
    reset();
    playDemo();
  };
  const actions = grade ? (
    <View style={s.row}>
      <Btn s={s} label={t("tryAgain")} onPress={reset} quiet flex />
      {fixed && !own ? (
        <Btn s={s} label={`🌟 ${t("stepOwn")}`} onPress={() => goTo("own")} flex testID="write-to-own" />
      ) : (
        <Btn s={s} label={isLast ? t("finish") : t("nextCharacter")} onPress={next} flex testID="write-next" />
      )}
    </View>
  ) : !writing ? (
    <View style={s.row}>
      <Btn s={s} label={t("watchAgain")} onPress={playDemo} quiet flex />
      <Btn s={s} label={t("startWriting")} onPress={startWriting} flex testID="write-begin" />
    </View>
  ) : tight ? (
    <View style={s.row}>
      <Btn s={s} label={t("undo")} onPress={undo} disabled={strokes.length === 0} quiet flex />
      <Btn s={s} label={t("watchAgain")} onPress={showAgain} quiet flex />
      <Btn s={s} label={t("check")} onPress={check} disabled={strokes.length === 0} flex testID="write-check" />
    </View>
  ) : (
    // "Check" gets its own full-width row: three buttons side by side clip their words on a narrow phone.
    <>
      <Btn s={s} label={t("check")} onPress={check} disabled={strokes.length === 0} testID="write-check" />
      <View style={s.row}>
        <Btn s={s} label={t("undo")} onPress={undo} disabled={strokes.length === 0} quiet flex />
        <Btn
          s={s}
          label={t("watchAgain")}
          onPress={showAgain}
          quiet
          flex
        />
      </View>
    </>
  );
  const result = grade ? <ResultCard grade={grade} own={own} t={t} s={s} tokens={tokens} onRetry={reset} tight={tight} /> : null;

  // In a class the header is one short line (the character and which one it is). On a short phone, or
  // one held sideways, every point of height goes to the canvas and the buttons: the character moves
  // to the stroke count's line (on their own there is no guide, so it must always be on the screen).
  const header = fixed ? (
    compact ? null : (
      <View style={s.headerInline}>
        <Text style={[s.character, height < 760 && s.characterSmall]} accessibilityRole="header">
          {current.character}
        </Text>
        {slots.length > 1 && <Text style={s.muted}>{t("characterOf", { index: index + 1, total: slots.length })}</Text>}
      </View>
    )
  ) : (
    <>
      <View style={s.headerRow}>
        <Pressable onPress={onDone} hitSlop={12} accessibilityRole="button" accessibilityLabel={t("back")} testID="write-back" style={s.backHit}>
          <Text style={s.backArrow}>‹</Text>
        </Pressable>
        <Text style={s.character} accessibilityRole="header">
          {current.character}
        </Text>
        <View style={s.backHit} />
      </View>
      {slots.length > 1 && <Text style={s.muted}>{t("characterOf", { index: index + 1, total: slots.length })}</Text>}
    </>
  );
  const steps = fixed ? (
    <View style={s.row} accessibilityRole="tablist">
      <StepTab s={s} label={`☝️ ${t("stepTrace")}`} selected={!own} onPress={() => goTo("trace")} testID="write-step-trace" />
      <StepTab s={s} label={`🌟 ${t("stepOwn")}`} selected={own} onPress={() => goTo("own")} testID="write-step-own" />
    </View>
  ) : null;
  const canvas = (
    <View style={s.canvasBox} onLayout={(event) => setRoom(Math.floor(event.nativeEvent.layout.width))}>
      <WritingCanvas
        size={canvasSize}
        // On their own the square stays empty until it is checked; "Show me" still plays the strokes.
        template={own && writing ? answer ?? NO_GUIDE : current.strokes}
        strokes={strokes}
        onStrokeStart={handleStart}
        onStrokeMove={handleMove}
        onStrokeEnd={handleEnd}
        grade={grade}
        activeStroke={active}
        interactive={writing && !grade}
        highlight={!writing || grade || own ? null : { strokeIndex: strokes.length, ringAtStart: true }}
        demo={!writing && !grade ? { revealed: demo.state.revealed, active: demo.state.active } : null}
      />
    </View>
  );
  const controls = (
    <>
      {tight && grade ? null : writing ? (
        <Text style={s.status} accessibilityLiveRegion="polite">
          {compact && <Text style={s.statusCharacter}>{`${current.character}  `}</Text>}
          {t("strokeProgress", { current: grade ? strokes.length : strokeNo, total: grade ? grade.strokeCount : total })}
        </Text>
      ) : (
        <Pressable style={s.banner} onPress={startWriting} accessibilityRole="button">
          <Text style={s.bannerText}>{demo.state.playing ? t("watching", { current: Math.min(demo.state.revealed + 1, total), total }) : t("watchDone")}</Text>
        </Pressable>
      )}

      {/* In a class the buttons sit above the score, so "Next" never scrolls off a small phone. */}
      {fixed ? (
        <>
          {actions}
          {result}
        </>
      ) : (
        <>
          {result}
          {actions}
        </>
      )}
    </>
  );

  if (wide) {
    return (
      <View style={[s.panelWide, tight && s.panelTight]}>
        {tight ? <View>{canvas}</View> : canvas}
        <View style={s.side}>
          {header}
          {!(tight && grade) && steps}
          {controls}
        </View>
      </View>
    );
  }
  return (
    <View
      style={s.panel}
      onLayout={
        fixed
          ? (event) => {
              // Everything in the panel but the canvas: what the canvas has to leave room for.
              const measured = Math.round(event.nativeEvent.layout.height - canvasSize);
              setChrome((previous) => (Math.abs(previous - measured) > 2 ? measured : previous));
            }
          : undefined
      }
    >
      {header}
      {steps}
      {canvas}
      {controls}
    </View>
  );
}

// Nothing to trace. One array for all, so the canvas is not handed a new one on every draw.
const NO_GUIDE: ReferenceStroke[] = [];

function StepTab({ s, label, selected, onPress, testID }: { s: Styles; label: string; selected: boolean; onPress: () => void; testID: string }) {
  return (
    <Pressable
      // Pressing the step they are on must not wipe what they have written.
      onPress={() => !selected && onPress()}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      testID={testID}
      style={({ pressed }) => [s.step, selected && s.stepOn, pressed && !selected && s.pressed]}
    >
      <Text style={[s.stepText, selected && s.stepTextOn]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

function ResultCard({ grade, own, t, s, tokens, tight }: { grade: WritingGrade; own: boolean; t: WritingT; s: Styles; tokens: Tokens; onRetry: () => void; tight: boolean }) {
  const lines = describeProblems(grade, own, t);
  const tone = grade.overall >= 90 ? tokens.color.correct : grade.overall >= PASS_SCORE ? "#8A5A00" : tokens.color.wrong;
  return (
    <View style={[s.result, tight && s.resultTight]} accessibilityLiveRegion="polite">
      <View style={s.scoreRow}>
        <Text style={[s.score, tight && s.scoreTight, { color: tone }]}>{grade.overall}</Text>
        <Text style={s.muted}>/ 100</Text>
      </View>
      <Text style={s.headline}>{headline(grade.overall, t)}</Text>
      {lines.length ? lines.map((line) => <Text key={line} style={s.hint}>{line}</Text>) : <Text style={s.hint}>{t("ledePerfect")}</Text>}
    </View>
  );
}

function headline(score: number, t: WritingT): string {
  if (score >= 90) return t("headlinePerfect");
  if (score >= PASS_SCORE) return t("headlineGreat");
  if (score >= 45) return t("headlineAlmost");
  return t("headlineRetry");
}

// At most two complaints: a learner facing six learns nothing.
function describeProblems(grade: WritingGrade, own: boolean, t: WritingT): string[] {
  const lines: string[] = [];
  const seen = new Set<StrokeProblem>();
  for (const problem of grade.problems) {
    if (seen.has(problem) || lines.length >= 2) continue;
    seen.add(problem);
    switch (problem) {
      case "missing":
        lines.push(t("problemMissing", { count: grade.missingStrokes }));
        break;
      case "extra":
        lines.push(t("problemExtra", { count: grade.extraStrokes }));
        break;
      case "reversed":
        lines.push(t("problemReversed"));
        break;
      case "out_of_order":
        lines.push(t("problemOrder"));
        break;
      case "shape":
        lines.push(t(own ? "problemShapeOwn" : "problemShape"));
        break;
      case "too_small":
        lines.push(t("problemSmall"));
        break;
      case "start_position":
        lines.push(t("problemStart"));
        break;
      case "end_position":
        lines.push(t("problemEnd"));
        break;
      case "weak_stroke":
        lines.push(t("problemWeakStroke"));
        break;
      default:
        break;
    }
  }
  return lines;
}

function Btn({ s, label, onPress, disabled, quiet, flex, testID }: { s: Styles; label: string; onPress: () => void; disabled?: boolean; quiet?: boolean; flex?: boolean; testID?: string }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      testID={testID}
      style={({ pressed }) => [s.btn, quiet && s.btnQuiet, flex && s.flex, disabled && s.disabled, pressed && s.pressed]}
    >
      <Text style={[s.btnText, quiet && s.btnQuietText]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

type Styles = ReturnType<typeof makeStyles>;

// Sized from the theme tokens, so the elderly look gets 64pt targets and big type for free.
function makeStyles(tokens: Tokens) {
  const { color, font, space, radius, minTouch } = tokens;
  const big = font.body >= 22;
  return StyleSheet.create({
    panel: { alignSelf: "stretch", backgroundColor: color.surface, borderRadius: radius.lg, padding: space.md, gap: space.sm + 4, alignItems: "stretch" },
    title: { fontSize: font.title, fontWeight: "900", color: color.ink },
    body: { fontSize: font.body, color: color.ink },
    muted: { fontSize: big ? font.body - 4 : 14, color: color.muted, textAlign: "center" },
    warn: { fontSize: font.body, color: color.wrong },
    label: { fontSize: big ? font.body - 4 : 13, fontWeight: "700", letterSpacing: 0.6, color: color.muted, marginTop: space.xs },
    grid: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
    tile: { minHeight: minTouch, minWidth: big ? 96 : 84, paddingVertical: space.sm, paddingHorizontal: space.md, borderRadius: radius.md, backgroundColor: color.page, borderWidth: 2, borderColor: color.line, alignItems: "center", justifyContent: "center" },
    tileWord: { fontSize: big ? 36 : 26, fontWeight: "900", color: color.primary },
    tileMeaning: { fontSize: 12, color: color.muted },
    input: { minHeight: minTouch, borderRadius: radius.md, borderWidth: 2, borderColor: color.line, paddingHorizontal: space.md, fontSize: big ? 32 : 22, color: color.ink, backgroundColor: "#FFFFFF" },
    panelWide: { alignSelf: "stretch", backgroundColor: color.surface, borderRadius: radius.lg, padding: space.md, gap: space.md, flexDirection: "row", alignItems: "center" },
    panelTight: { padding: space.sm },
    resultTight: { padding: space.sm, gap: 2 },
    scoreTight: { fontSize: big ? 40 : 34 },
    side: { flex: 1, minWidth: 200, gap: space.sm, alignItems: "stretch" },
    canvasBox: { alignSelf: "stretch", alignItems: "center" },
    headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    headerInline: { flexDirection: "row", alignItems: "baseline", justifyContent: "center", gap: space.md },
    characterSmall: { fontSize: big ? 44 : 36 },
    backHit: { width: minTouch, height: minTouch, alignItems: "center", justifyContent: "center" },
    backArrow: { fontSize: 40, lineHeight: 44, color: color.ink },
    character: { fontSize: big ? 64 : 44, fontWeight: "900", color: color.primary },
    status: { fontSize: font.body, fontWeight: "700", color: color.muted, textAlign: "center" },
    statusCharacter: { fontSize: big ? 34 : 28, lineHeight: big ? 38 : 32, fontWeight: "900", color: color.primary },
    banner: { minHeight: minTouch, borderRadius: radius.md, backgroundColor: color.page, paddingVertical: space.sm, paddingHorizontal: space.md, alignItems: "center", justifyContent: "center" },
    bannerText: { fontSize: font.body, fontWeight: "700", color: color.primary, textAlign: "center" },
    result: { backgroundColor: color.page, borderRadius: radius.md, padding: space.md, gap: space.xs + 2, alignItems: "center" },
    scoreRow: { flexDirection: "row", alignItems: "baseline", gap: space.xs },
    score: { fontSize: big ? 56 : 44, fontWeight: "900" },
    headline: { fontSize: font.body + 2, fontWeight: "800", color: color.ink, textAlign: "center" },
    hint: { fontSize: font.body - 1, color: color.muted, textAlign: "center" },
    row: { flexDirection: "row", gap: space.sm },
    flex: { flex: 1 },
    step: { flex: 1, minHeight: minTouch, borderRadius: radius.md, borderWidth: 2, borderColor: color.line, backgroundColor: color.surface, paddingHorizontal: space.sm, paddingVertical: space.xs, alignItems: "center", justifyContent: "center" },
    stepOn: { backgroundColor: color.primary, borderColor: color.primary },
    stepText: { fontSize: font.body, fontWeight: "800", color: color.ink, textAlign: "center" },
    stepTextOn: { color: color.onPrimary },
    btn: { minHeight: minTouch, borderRadius: 999, backgroundColor: color.primary, paddingHorizontal: space.md, paddingVertical: space.sm, alignItems: "center", justifyContent: "center" },
    btnQuiet: { backgroundColor: color.surface, borderWidth: 2, borderColor: color.primary },
    btnText: { fontSize: font.body, fontWeight: "800", color: color.onPrimary, textAlign: "center" },
    btnQuietText: { color: color.primary },
    disabled: { opacity: 0.45 },
    pressed: { opacity: 0.85 },
  });
}
