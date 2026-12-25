// An MC / Fast MC exercise on the big screen. The question is on the cream board and the answers are
// four tiles under it, each with the letter and colour it has on the students' phones. When time is up
// nothing changes place: each tile fills by its share of the class, the students who picked it sit
// down in it, then the right one is marked, and the clock gives its place to how much of the class got
// it right. Next shows who they are.
import { useEffect, useState, type ReactNode } from "react";
import { Animated, StyleSheet, View } from "react-native";
import type { HostQuestion, QuestionResult } from "@lango/core";
import { useI18n } from "@lango/ui";
import { C, T, TommySprite } from "./kit.tsx";
import { Enter, prefersReducedMotion } from "./Impact.tsx";
import { Ring } from "./charts.tsx";
import { Board, Clock, CountUp, CREAM, Face, QuestionBoard, SHOW, TommySays, VerdictMark, VERDICTS, fitText, useGlide } from "./show.tsx";
import { web } from "./css.ts";

// The answer colours of the phones, A to D (style.css .option), and each one's tint on a tile.
const OPTIONS = [
  { bg: "#E838A8", fg: "#FFFFFF", tint: "#F9C4E4" },
  { bg: "#FFE566", fg: "#4B2E83", tint: "#FFF0A3" },
  { bg: "#5C3A9E", fg: "#FFFFFF", tint: "#D3C4EE" },
  { bg: "#45E0E8", fg: "#1A3D42", tint: "#B9F0F3" },
];
export const LETTERS = "ABCDEFGH";

export type SpreadRow = { index: number; text: string; count: number; share: number; correct: boolean };
export type QuizReveal = { spread: SpreadRow[]; results: QuestionResult[] };

const BOARD_H = 376;
const FAST_H = 470;
const TILES_TOP = SHOW.top + BOARD_H + 28;
const TILES_H = SHOW.bottom - TILES_TOP;
const GAP = 24;

export function QuizQuestion({ q, image, phase, left, read, fast, reveal, seats }: { q: HostQuestion; image: string; phase: "speaking" | "preview" | "question" | "between" | "results"; left: number | null; read: number; fast: boolean; reveal: QuizReveal | null; seats?: ReactNode }) {
  const { t } = useI18n();
  const reading = phase === "speaking" || phase === "preview";
  const told = useTold(!!reveal);
  const height = fast ? FAST_H : BOARD_H;
  let side = null;
  if (reveal) {
    const right = reveal.spread.reduce((sum, row) => sum + (row.correct ? row.count : 0), 0);
    const all = reveal.spread.reduce((sum, row) => sum + row.count, 0);
    side = (
      <Enter from={{ scale: 0.7 }} duration={420} ease="back" style={{ alignItems: "center", gap: 6 }}>
        <Ring percent={all ? Math.round((right / all) * 100) : 0} size={196} band={22} number={56} color={C.teal} track="#D3EFEB" label={t("mcq.classCorrect")} />
        <T w={800} size={28} color={C.inkStrong} lines={1}>
          {t("mcq.classCorrect")}
        </T>
      </Enter>
    );
  } else if (phase === "question" && left != null) side = <Clock seconds={left} size={fast ? 212 : 204} />;

  return (
    <>
      <QuestionBoard text={q.text} image={image} height={height} max={fast ? 104 : 92} side={side} read={phase === "preview" ? read : undefined} testID="question-text" />
      {reading && <TommySays text={t(phase === "speaking" ? "mcq.uncleReading" : "mcq.readQuestion")} talking={phase === "speaking"} width={fast ? 180 : 226} top={SHOW.top + height + 34} live />}
      {/* Fast MC keeps the answers on the phones only. */}
      {!reading && !fast && <Tiles options={q.options} reveal={reveal} told={told} />}
      {!reading && fast && <View style={s.fastSeats}>{seats}</View>}
    </>
  );
}

// The right answer is marked once the tiles have filled.
function useTold(revealed: boolean): boolean {
  const [told, setTold] = useState(false);
  useEffect(() => {
    setTold(false);
    if (!revealed) return;
    const timer = setTimeout(() => setTold(true), prefersReducedMotion() ? 0 : 1050);
    return () => clearTimeout(timer);
  }, [revealed]);
  return told;
}

function Tiles({ options, reveal, told }: { options: string[]; reveal: QuizReveal | null; told: boolean }) {
  const n = options.length;
  const columns = n === 3 ? 3 : 2;
  const rows = Math.ceil(n / columns);
  const width = (SHOW.width - GAP * (columns - 1)) / columns;
  const height = rows === 1 ? 320 : (TILES_H - GAP * (rows - 1)) / rows;
  return (
    <>
      {options.map((text, index) => (
        <Tile
          key={index}
          index={index}
          text={text}
          row={reveal?.spread[index] || null}
          names={reveal ? reveal.results.filter((r) => r.answerIndex === index).map((r) => r.name) : []}
          told={told}
          box={{ left: SHOW.left + (index % columns) * (width + GAP), top: TILES_TOP + Math.floor(index / columns) * (height + GAP), width, height }}
        />
      ))}
    </>
  );
}

function Tile({ index, text, row, names, told, box }: { index: number; text: string; row: SpreadRow | null; names: string[]; told: boolean; box: { left: number; top: number; width: number; height: number } }) {
  const look = OPTIONS[index % OPTIONS.length];
  const letterW = Math.min(128, box.height);
  const countW = 104;
  const seat = Math.min(44, Math.round(box.height * 0.27));
  // A low tile (five answers or more) keeps its room for the words.
  const seated = box.height >= 140;
  const seatsH = seated ? seat + 14 : 0;
  const textW = box.width - letterW - 32 - countW;
  // Sized once for the room beside the count and above the seats, so the words only move up.
  const size = fitText(text, textW, box.height - seatsH - 22, 60);
  const open = useGlide(row ? 1 : 0, 520);
  const fill = useGlide(row ? row.share : 0, 900);
  const right = !!row?.correct && told;
  const wrong = !!row && !row.correct && told;
  const seatsShown = Math.max(1, Math.floor((box.width - letterW - 32 - countW) / (seat + 8)));
  const shown = names.length > seatsShown ? names.slice(0, seatsShown - 1) : names;
  return (
    <Enter style={{ position: "absolute", ...box }} from={{ y: 90, scale: 0.92 }} delay={index * 80} duration={520} ease="back" testID={`answer-${index}`}>
      <View style={[s.tile, wrong && { backgroundColor: "#D9CCE6" }, web({ transition: "background-color 320ms", boxShadow: "0 10px 26px rgba(20,10,50,0.3)" })]}>
        <View style={[s.letter, { width: letterW, backgroundColor: look.bg, opacity: wrong ? 0.6 : 1 }]}>
          <T size={Math.min(76, box.height * 0.5)} color={look.fg}>
            {LETTERS[index]}
          </T>
        </View>
        <View style={{ flex: 1 }}>
          <Animated.View style={{ position: "absolute", left: 0, top: 0, bottom: 0, backgroundColor: look.tint, opacity: wrong ? 0.55 : 1, width: fill.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }} />
          <Animated.View style={[s.words, { width: textW, transform: [{ translateY: open.interpolate({ inputRange: [0, 1], outputRange: [0, -seatsH / 2] }) }] }]}>
            <T size={size} color={C.title} style={{ lineHeight: Math.round(size * 1.24) }}>
              {text}
            </T>
          </Animated.View>
          {!!row && (
            <>
              {seated && <View style={[s.names, { gap: 8 }]}>
                {shown.map((name, i) => (
                  <Enter key={`${name}${i}`} from={{ y: 26, scale: 0.4 }} delay={260 + i * 60} duration={420} ease="back">
                    <Face name={name} size={seat} />
                  </Enter>
                ))}
                {names.length > shown.length && (
                  <T size={seat * 0.6} color={C.title} style={{ lineHeight: seat }}>
                    +{names.length - shown.length}
                  </T>
                )}
              </View>}
              <View style={[s.count, { width: countW }]}>
                <CountUp value={row.count} size={Math.min(64, box.height * 0.46)} color={C.title} />
              </View>
            </>
          )}
        </View>
      </View>
      {right && (
        <>
          <View style={s.outline} pointerEvents="none" />
          <Enter style={s.tick} from={{ scale: 0.2 }} duration={460} ease="spring" pointerEvents="none">
            <VerdictMark verdict="correct" size={76} />
          </Enter>
        </>
      )}
    </Enter>
  );
}

// Who got it right, fastest first: faster right answers earn more points.
export function WhoWasRight({ answer, results, empty }: { answer: string; results: QuestionResult[]; empty: string }) {
  const { t } = useI18n();
  const right = results.filter((row) => row.correct).sort((a, b) => (b.points || 0) - (a.points || 0));
  const shown = right.slice(0, 24);
  const face = shown.length > 15 ? 64 : shown.length > 8 ? 92 : shown.length > 4 ? 136 : 180;
  const cell = shown.length > 15 ? 176 : shown.length > 8 ? 220 : 278;
  return (
    <Board height={SHOW.bottom - SHOW.top}>
      <View style={{ flex: 1, flexDirection: "row" }}>
        <View style={s.rightSide}>
          <Ring percent={results.length ? Math.round((right.length / results.length) * 100) : 0} size={300} band={34} number={84} color={C.teal} track="#FFFFFF" label={t("mcq.classCorrect")} />
          <T size={34} color={C.title}>
            {t("mcq.classCorrect")}
          </T>
          <View style={s.rightAnswer}>
            <VerdictMark verdict="correct" size={48} />
            <T size={fitText(answer, 320, 150, 44)} color={VERDICTS.correct.ink} lines={4} style={{ flexShrink: 1 }}>
              {answer}
            </T>
          </View>
        </View>
        {shown.length ? (
          <View style={{ flex: 1, paddingHorizontal: 52, paddingVertical: 40, gap: 20 }}>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 18 }}>
              <T size={50} color={C.title} accessibilityRole="header">
                {t("mcq.gotItRight")}
              </T>
              <T size={50} color={C.teal}>
                {right.length}
              </T>
            </View>
            <View style={s.people}>
              {shown.map((row, i) => (
                <Enter key={row.playerId} style={{ width: cell, alignItems: "center" }} from={{ y: 50, scale: 0.5 }} delay={260 + i * Math.min(90, 900 / shown.length)} duration={480} ease="back">
                  <Face name={row.name} size={face} />
                  <T w={800} size={shown.length > 15 ? 23 : 28} color={C.title} lines={1} style={{ marginTop: 8, maxWidth: cell - 12 }}>
                    {row.name}
                  </T>
                  {row.points > 0 && (
                    <T size={shown.length > 15 ? 22 : 26} color="#9A4B00" lines={1}>
                      {t("openAnswer.points", { n: row.points })}
                    </T>
                  )}
                </Enter>
              ))}
            </View>
          </View>
        ) : (
          <View style={s.nobody}>
            <TommySprite width={250} />
            <T size={46} color={C.title} style={{ textAlign: "center" }}>
              {empty}
            </T>
          </View>
        )}
      </View>
    </Board>
  );
}

const s = StyleSheet.create({
  fastSeats: { position: "absolute", left: SHOW.left, width: SHOW.width, top: SHOW.top + FAST_H, bottom: 1080 - SHOW.bottom, alignItems: "center", justifyContent: "center" },
  tile: { flex: 1, flexDirection: "row", borderRadius: 32, backgroundColor: CREAM, overflow: "hidden" },
  letter: { alignItems: "center", justifyContent: "center" },
  words: { position: "absolute", left: 32, top: 0, bottom: 0, justifyContent: "center" },
  names: { position: "absolute", left: 32, bottom: 14, flexDirection: "row", alignItems: "center" },
  count: { position: "absolute", right: 8, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  outline: { position: "absolute", left: -10, top: -10, right: -10, bottom: -10, borderRadius: 42, borderWidth: 8, borderColor: "#5BE3C0" },
  tick: { position: "absolute", left: -30, top: -32, borderRadius: 40, backgroundColor: "#FFFFFF" },
  rightSide: { width: 500, backgroundColor: "#EFE1F5", alignItems: "center", justifyContent: "center", gap: 20, padding: 32 },
  rightAnswer: { marginTop: 22, flexDirection: "row", alignItems: "center", gap: 16, borderRadius: 28, backgroundColor: VERDICTS.correct.soft, paddingHorizontal: 24, paddingVertical: 18, maxWidth: 440 },
  people: { flex: 1, flexDirection: "row", flexWrap: "wrap", alignContent: "center", rowGap: 16 },
  nobody: { flex: 1, alignItems: "center", justifyContent: "center", gap: 24, padding: 40 },
});
