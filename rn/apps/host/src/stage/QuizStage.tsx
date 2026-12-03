// An MC / Fast MC exercise in the old host's look (public/host.html #screen-host-quiz-question and
// #screen-host-quiz-results): "Question 1" over a purple glass card, the four coloured answer
// pills, the gold countdown ring; then the right answer and how the class answered.
import type { ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle } from "react-native-svg";
import type { HostQuestion } from "@lango/core";
import { useI18n } from "@lango/ui";
import { C, Dock, DrainRing, GameButton, RoomBar, Stage, T, TommySprite } from "./kit.tsx";
import { web } from "./css.ts";
import { Enter, EnterFill } from "./Impact.tsx";

// .option colours, A to D (style.css #app.lango-host .host-options .option).
export const OPTION_COLORS = [
  { bg: "#E838A8", fg: "#FFFFFF", letter: "#C02888" },
  { bg: "#FFE566", fg: "#4B2E83", letter: "#C9A800" },
  { bg: "#5C3A9E", fg: "#FFFFFF", letter: "#5C3A9E" },
  { bg: "#45E0E8", fg: "#1A3D42", letter: "#1A9BA1" },
];
const LETTERS = "ABCDEFGH";

export type SpreadRow = { index: number; text: string; count: number; share: number; correct: boolean };

// The frame round every quiz screen: the blurred classroom, the room bar, the footer.
export function QuizFrame({ progress, children, footer, onBack, dock = true }: { progress?: number; children: ReactNode; footer?: ReactNode; onBack?: (() => void) | null; dock?: boolean }) {
  return (
    <Stage background="classroomBlur" onBack={onBack}>
      {progress != null && (
        <View style={s.progressTrack}>
          <View style={[s.progressFill, { width: `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%` }]} />
        </View>
      )}
      {children}
      <RoomBar />
      {dock ? <Dock left={36}>{footer}</Dock> : footer}
    </Stage>
  );
}

// "Question 1" (.host-mcq-title) and "Results" (.host-mcq-result-title): white with a pink stroke.
export function QuizTitle({ children, results }: { children: string; results?: boolean }) {
  return (
    <Enter style={s.titleRow} pointerEvents="none" from={{ y: -12 }} duration={500} ease="expo">
      <T size={results ? 83 : 60} color="#FFFFFF" style={results ? s.resultsTitle : s.questionTitle} accessibilityRole="header">
        {children}
      </T>
    </Enter>
  );
}

// The purple glass card with the points and the question (.host-mcq-question-box); while Uncle
// Tommy reads it, the bigger reading card with its progress bar (.host-mcq-preview-question-box).
// fast: Fast MC, where the card sits in the middle of the screen (style.css .fast-mode .host-mcq-main).
export function QuestionCard({ q, image, points, reading, readShare, fast }: { q: HostQuestion; image: string; points: number; reading?: boolean; readShare?: number; fast?: boolean }) {
  const { t } = useI18n();
  return (
    <>
      <EnterFill from={{ y: 18, scale: 0.97 }} delay={60} duration={520} ease="expo">
        <LinearGradient
          colors={["rgba(177,25,128,0.8)", "rgba(116,60,155,0.8)"]}
          locations={[0.11, 0.97]}
          start={{ x: 0, y: 0.48 }}
          end={{ x: 1, y: 0.52 }}
          style={[s.questionBox, reading ? s.readingBox : fast ? s.fastBox : null, web({ boxShadow: "0 0 37.5px rgba(255,105,180,0.5), inset 0 0 15px rgba(255,255,255,0.5)", backdropFilter: "blur(9px)" })]}
        >
          <T size={38} color={reading ? "transparent" : C.yellow} style={[s.points, reading ? web({ backgroundImage: "linear-gradient(180deg, #feca57 0%, #ff9f43 100%)", WebkitBackgroundClip: "text", backgroundClip: "text" }) : null, web({ textShadow: "2.5px 2.5px 5px rgba(0,0,0,0.3), 0 3px 0 rgba(255,255,255,0.85)" })]}>
            {t("mcq.pts", { n: points })}
          </T>
          {!reading && <View style={[s.sparkle, web({ filter: "blur(3px)" })]} />}
          {!!image && <Image source={{ uri: image }} style={s.image} resizeMode="contain" accessibilityIgnoresInvertColors />}
          <T w={800} size={image ? 64 : 96} color="#FFFFFF" style={[s.questionText, { lineHeight: image ? 77 : 115 }]} testID="question-text">
            {q.text}
          </T>
        </LinearGradient>
      </EnterFill>
      {reading && (
        <View style={[s.readTrack, web({ boxShadow: "inset 0 3px 9px rgba(116,60,155,0.18), 0 6px 21px rgba(177,25,128,0.15)" })]}>
          <View style={[s.readFill, { width: `${Math.round(Math.min(1, Math.max(0, readShare || 0)) * 100)}%` }, web({ backgroundImage: "linear-gradient(90deg, #feca57 0%, #ff9f43 55%, #f97316 100%)", boxShadow: "0 0 18px rgba(255,159,67,0.45)" })]} />
        </View>
      )}
    </>
  );
}

// The four raised answer pills (.host-options .option).
export function AnswerPills({ options, dim }: { options: string[]; dim?: boolean }) {
  return (
    <View style={s.options}>
      {options.map((text, index) => {
        const look = OPTION_COLORS[index % OPTION_COLORS.length];
        const dark = look.fg === "#FFFFFF";
        return (
          <Enter key={index} from={{ y: 24, scale: 0.9 }} delay={200 + index * 70} duration={480} ease="back">
            <View
              style={[
                s.option,
                { backgroundColor: look.bg },
                dim && { opacity: 0.55 },
                web({ boxShadow: "inset 0 -3px 3px rgba(0,0,0,0.1), inset 0 0 0 4.5px rgba(255,255,255,0.5), 0 15px 0 rgba(0,0,0,0.2), 0 6px 1.5px rgba(0,0,0,0.25)" }),
              ]}
            >
              <T size={36} color={look.fg} lines={2} style={[s.optionText, web({ textShadow: dark ? "0 3px 0 rgba(0,0,0,0.15)" : "0 1.5px 0 rgba(255,255,255,0.5)" })]}>
                {LETTERS[index]}. {text}
              </T>
            </View>
          </Enter>
        );
      })}
    </View>
  );
}

// The gold ring with the seconds left (.host-mcq-countdown).
// fast: Fast MC's smaller ring under the card (style.css .fast-mode .host-mcq-countdown).
export function Countdown({ seconds, fast }: { seconds: number; fast?: boolean }) {
  return (
    <Enter style={[s.countdown, fast && s.fastCountdown, web({ boxShadow: "0 0 15.6px rgba(255,105,180,0.5), inset 0 0 15px rgba(255,255,255,0.5)" })]} from={{ scale: 0.3 }} delay={250} duration={480} ease="spring" testID="countdown">
      <DrainRing seconds={seconds} band={22.5} />
      <T size={fast ? 72 : 96} color={seconds <= 3 ? "#EA580C" : C.orange} style={[{ lineHeight: fast ? 74 : 96, letterSpacing: fast ? 1.1 : 0 }, web({ textShadow: "2.5px 2.5px 5px rgba(0,0,0,0.3), 0 3px 0 rgba(255,255,255,0.9)" })]}>
        {seconds}
      </T>
    </Enter>
  );
}

// The 3D purple Dashboard and orange Next on the results (.host-mcq-result-footer).
export function ResultsFooter({ onHome, onNext, nextLabel, homeTestID }: { onHome: () => void; onNext: () => void; nextLabel: string; homeTestID?: string }) {
  const { t } = useI18n();
  return (
    <View style={s.resultsFooter}>
      <GameButton tone="purple" label={t("common.dashboard")} onPress={onHome} back testID={homeTestID} />
      <GameButton tone="orange" label={nextLabel} onPress={onNext} next preferred testID="next" />
    </View>
  );
}

// Results, first step: the question with the right answer, and the ring of how the class answered
// (.host-mcq-result-question-box, .host-mcq-distribution).
export function ResultsCards({ q, points, correctIndex, spread }: { q: HostQuestion; points: number; correctIndex: number; spread: SpreadRow[] }) {
  const { t } = useI18n();
  const total = spread.reduce((sum, row) => sum + row.count, 0);
  const cardShadow = web({ boxShadow: "0 0 35px rgba(255,105,180,0.5), inset 0 0 14px rgba(255,255,255,0.5)", backdropFilter: "blur(28px)" });
  const soft = web({ textShadow: "0 1.4px 0 rgba(255,255,255,0.75)" });
  return (
    <>
      <EnterFill from={{ y: 18, scale: 0.96 }} duration={480} ease="expo">
        <LinearGradient colors={["#FFFDF6", "#FFF1D6", "#FFE3EF"]} locations={[0, 0.55, 1]} start={{ x: 0, y: 0.2 }} end={{ x: 1, y: 0.8 }} style={[s.resultBox, cardShadow]}>
          <T size={44.5} color="#F59E0B" style={[s.resultPoints, web({ textShadow: "1.4px 2.8px 0 #d97706, 0 1.4px 0 rgba(255,255,255,0.85)", WebkitTextStroke: "1.1px #fff", letterSpacing: 1.34 })]}>
            {t("mcq.pts", { n: points })}
          </T>
          <View style={[s.resultSparkle, web({ filter: "blur(2.8px)" })]} />
          <View style={s.resultQuestionArea}>
            <T size={43} color="#A82472" lines={4} style={[{ lineHeight: 52 }, web({ textShadow: "1.4px 2.8px 0 rgba(255,220,240,0.95)", WebkitTextStroke: "0.87px #fff" })]}>
              {q.text}
            </T>
          </View>
          <View style={s.correctRow}>
            <View style={[s.check, web({ boxShadow: "1.4px 2.8px 0 #15803d" })]}>
              <T size={33.5} color="#FFFFFF">
                ✓
              </T>
            </View>
            <T size={39} color="#5B2A6E" style={soft} testID="correct-answer">
              {t("mcq.correctAnswer")}{" "}
              <T size={38.4} color="#15803D" style={soft}>
                {LETTERS[correctIndex]}.
              </T>{" "}
              <T size={39.2} color="#16A34A" style={web({ textShadow: "1.4px 1.4px 0 rgba(220,252,231,0.9)", WebkitTextStroke: "0.78px #fff" })}>
                {q.options[correctIndex] || ""}
              </T>
            </T>
          </View>
        </LinearGradient>
      </EnterFill>
      <Enter style={[s.spreadBox, cardShadow]} from={{ x: 48, scale: 0.94 }} delay={250} duration={520} ease="back">
        <T size={30.7} color={C.magenta} style={[s.spreadTitle, web({ textShadow: "0 1.4px 0 rgba(255,255,255,0.8)" })]}>
          {t("mcq.answerDistribution")}
        </T>
        <View style={s.donutAt}>
          <Donut spread={spread} total={total} />
        </View>
        <View style={s.legend}>
          {spread.map((row) => {
            const look = OPTION_COLORS[row.index % OPTION_COLORS.length];
            return (
              <View key={row.index} style={s.legendRow}>
                <View style={[s.legendDot, { backgroundColor: look.bg }, web({ boxShadow: "0 1.4px 2.8px rgba(0,0,0,0.05)" })]} />
                <T size={31} color={look.letter} style={{ width: 49 }}>
                  {LETTERS[row.index]}.
                </T>
                <T w={800} size={30.8} color={row.correct ? "#15803D" : "#4A2B5C"} lines={1} style={[{ flex: 1 }, row.correct ? web({ textShadow: "1.4px 1.4px 0 rgba(220,252,231,0.9)", WebkitTextStroke: "0.62px #fff" }) : null]}>
                  {row.text}
                </T>
                <T w={800} size={27.8} color="#E8890C" style={web({ textShadow: "0 1.4px 0 rgba(255,255,255,0.7)" })}>
                  {t(row.count === 1 ? "mcq.responseCountOne" : "mcq.responseCount", { n: row.count })}
                </T>
              </View>
            );
          })}
        </View>
      </Enter>
    </>
  );
}

// The ring of answers (.host-mcq-donut): grey when nobody answered, a white middle with the total.
function Donut({ spread, total }: { spread: SpreadRow[]; total: number }) {
  const { t } = useI18n();
  const size = 279;
  const inner = 68;
  const stroke = size / 2 - inner;
  const r = inner + stroke / 2;
  const round = 2 * Math.PI * r;
  let start = 0;
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center" }, web({ boxShadow: "0 0 28px rgba(255,105,180,0.5), inset 0 0 11px rgba(255,255,255,0.5)" })]}>
      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={size / 2} cy={size / 2} r={inner + 1} fill="rgba(255,255,255,0.92)" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="#D1D5DB" strokeWidth={stroke} fill="none" />
        {total > 0 &&
          spread.map((row) => {
            const length = round * (row.count / total);
            const arc = (
              <Circle
                key={row.index}
                cx={size / 2}
                cy={size / 2}
                r={r}
                stroke={OPTION_COLORS[row.index % OPTION_COLORS.length].bg}
                strokeWidth={stroke}
                fill="none"
                strokeDasharray={`${length} ${round}`}
                strokeDashoffset={-start}
              />
            );
            start += length;
            return arc;
          })}
      </Svg>
      <T w={800} size={18} color="#9D174D" style={{ textAlign: "center", maxWidth: 110 }}>
        {t("mcq.totalResponses")}
      </T>
      <T size={38.3} color="#EA580C" style={web({ textShadow: "1.4px 2.8px 0 rgba(255,255,255,0.75)", letterSpacing: 1.17 })}>
        {total}
      </T>
    </View>
  );
}

// Results, second step: who got it right (.host-mcq-correct-board), fastest first.
export function CorrectBoard({ answer, letter, names, empty }: { answer: string; letter: string; names: string[]; empty: string }) {
  const { t } = useI18n();
  const shown = names.slice(0, 24);
  const avatar = shown.length > 12 ? 96 : 128;
  return (
    <Enter style={[s.correctBoard, web({ boxShadow: "2.8px 5.6px 42px rgb(255,177,237)", backdropFilter: "blur(28px)" })]} from={{ y: 24, scale: 0.96 }} duration={520} ease="back">
      <T size={67} color="#C9469A" style={[s.center, { lineHeight: 70 }, web({ textShadow: "1.4px 2.8px 0 #743c9b", WebkitTextStroke: "2px #fff", letterSpacing: 1.34 })]} accessibilityRole="header">
        {t("mcq.correctResponses")}
      </T>
      {!!answer && (
        <View style={[s.answerPill, web({ boxShadow: "inset 0 0 0 2.8px rgba(39,178,107,0.35)" })]}>
          <T size={30.7} color="#15803D">
            {t("mcq.correctAnswer")} {letter} {answer}
          </T>
        </View>
      )}
      {shown.length ? (
        <View style={s.correctGrid}>
          {shown.map((name, index) => (
            <Enter key={`${name}${index}`} style={[s.correctStudent, { width: avatar + 60 }]} from={{ y: 20, scale: 0.6 }} delay={120 + index * 60} duration={460} ease="back">
              <LinearGradient colors={["#FFE08A", "#F59E0B"]} style={[{ width: avatar, height: avatar, borderRadius: avatar / 2, alignItems: "center", justifyContent: "center", borderWidth: 5, borderColor: "#FFFFFF" }, web({ boxShadow: "0 8px 0 rgba(177,25,128,0.25)" })]}>
                <T size={avatar * 0.36} color="#FFFFFF" style={web({ textShadow: "0 3px 0 rgba(180,83,9,0.45)" })}>
                  {initials(name)}
                </T>
              </LinearGradient>
              <T w={900} size={26} color="#5B1848" lines={1} style={s.center}>
                {name}
              </T>
            </Enter>
          ))}
        </View>
      ) : (
        <T w={700} size={22.3} color="#5B1848" style={[s.center, { marginTop: 57 }]}>
          {empty}
        </T>
      )}
    </Enter>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (/[㐀-鿿]/.test(parts[0])) return parts[0].slice(-2);
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2)).toUpperCase();
}

// A cream card in the results' style, for who got it right and the boards.
export function CreamCard({ title, children, style }: { title: string; children: ReactNode; style?: object }) {
  return (
    <Enter style={[s.cream, style]} from={{ x: 48, scale: 0.94 }} delay={250} duration={520} ease="back">
      <T size={30} color={C.magenta}>
        {title}
      </T>
      {children}
    </Enter>
  );
}

export function BoardRows({ rows, empty }: { rows: { id: string; name: string; value: string }[]; empty: string }) {
  if (!rows.length) {
    return (
      <T w={800} size={24} color={C.ink}>
        {empty}
      </T>
    );
  }
  return (
    <View style={{ gap: 10 }}>
      {rows.slice(0, 8).map((row, index) => (
        <View key={row.id || index} style={s.boardRow}>
          <LinearGradient colors={index === 0 ? ["#FFE08A", "#F59E0B"] : ["#F0A3D0", "#B11980"]} style={s.rank}>
            <T size={22} color="#FFFFFF">
              {index + 1}
            </T>
          </LinearGradient>
          <T w={800} size={26} color="#4A2B5C" lines={1} style={{ flex: 1 }}>
            {row.name}
          </T>
          <T size={24} color="#E8890C">
            {row.value}
          </T>
        </View>
      ))}
    </View>
  );
}

// Uncle Tommy cheering beside the boards (host-leaderboard__tommy).
export function CheeringTommy() {
  const { t } = useI18n();
  return (
    <Enter style={s.cheer} pointerEvents="none" from={{ y: 28, scale: 0.92 }} duration={620} ease="back">
      <View style={s.bubble}>
        <T w={800} size={22} color="#4A2B5C">
          {t("leaderboard.tommyCheer")}
        </T>
      </View>
      <TommySprite width={230} />
    </Enter>
  );
}

export const quizStyles = StyleSheet.create({
  boards: { position: "absolute", left: 360, right: 120, top: 180, bottom: 140, flexDirection: "row", alignItems: "flex-start", gap: 32 },
  big: { position: "absolute", left: 0, right: 0, top: 440, alignItems: "center" },
});

const s = StyleSheet.create({
  progressTrack: { position: "absolute", top: 0, left: 0, right: 0, height: 9, backgroundColor: "rgba(255,255,255,0.22)" },
  progressFill: { height: 9, backgroundColor: "#E94560" },
  titleRow: { position: "absolute", top: 30, left: 0, right: 0, alignItems: "center" },
  questionTitle: { lineHeight: 66, letterSpacing: 1.08, ...web({ WebkitTextStroke: "4.5px rgba(177,25,128,0.88)", paintOrder: "stroke fill", textShadow: "0 6px 0 rgba(116,60,155,0.4), 0 15px 33px rgba(15,23,42,0.28)" }) },
  resultsTitle: { lineHeight: 87, letterSpacing: 3.7, ...web({ WebkitTextStroke: "6.2px #ff6ec7", paintOrder: "stroke fill", textShadow: "0 6px 0 #743c9b, 0 10.5px 0 rgba(177,25,128,0.55), 0 0 33px rgba(255,190,235,0.65), 0 0 15px rgba(254,202,87,0.4)" }) },
  questionBox: { position: "absolute", left: 360, top: 114, width: 1200, height: 480, borderRadius: 60, borderWidth: 6, borderColor: "#FC7DBA", paddingTop: 46, paddingHorizontal: 69, alignItems: "center", justifyContent: "center", gap: 12 },
  // The old MC box is a 1280 x 720 layout scaled 1.5 times (style.css .host-mcq-container), so its
  // CSS sizes are 1.5 times bigger here.
  fastBox: { top: 341 },
  fastCountdown: { left: 889, top: 843, width: 142, height: 142, borderRadius: 71 },
  readingBox: { left: 359, top: 132, width: 1201, height: 599, paddingTop: 24 },
  points: { position: "absolute", left: 63, top: 24, letterSpacing: 0.9 },
  sparkle: { position: "absolute", left: 1140, top: -24, width: 72, height: 72, borderRadius: 36, backgroundColor: "#FDE047", opacity: 0.7 },
  image: { width: "100%", height: 220, borderRadius: 30 },
  questionText: { textAlign: "center" },
  readTrack: { position: "absolute", left: 359, top: 758, width: 1201, height: 42, borderRadius: 999, padding: 7.5, backgroundColor: "rgba(255,255,255,0.35)", overflow: "hidden" },
  readFill: { height: 27, borderRadius: 999, backgroundColor: "#FF9F43" },
  options: { position: "absolute", left: 360, top: 606, width: 1200, flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 24 },
  option: { width: 588, height: 90, borderRadius: 150, alignItems: "center", justifyContent: "center", paddingHorizontal: 30 },
  optionText: { textAlign: "center", letterSpacing: 0.58 },
  countdown: { position: "absolute", left: 1625, top: 117, width: 152, height: 152, borderRadius: 76, backgroundColor: "#FFFFFF", borderWidth: 22.5, borderColor: C.yellow, alignItems: "center", justifyContent: "center" },
  resultsFooter: { position: "absolute", left: 36, top: 982, flexDirection: "row", alignItems: "flex-start", gap: 20 },
  resultBox: { position: "absolute", left: 402, top: 135, width: 1116, height: 416, borderRadius: 56, borderWidth: 5.6, borderColor: "#FC7DBA" },
  resultPoints: { position: "absolute", right: 34, top: 17 },
  resultSparkle: { position: "absolute", left: 1060, top: -22, width: 67, height: 67, borderRadius: 34, backgroundColor: "#FDE047", opacity: 0.7 },
  resultQuestionArea: { position: "absolute", left: 33, top: 84, width: 1038, height: 226 },
  correctRow: { position: "absolute", left: 33, top: 332, flexDirection: "row", alignItems: "center", gap: 23 },
  check: { width: 50, height: 50, borderRadius: 25, backgroundColor: "#22C55E", borderWidth: 4.2, borderColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  spreadBox: { position: "absolute", left: 416, top: 568, width: 1088, height: 363, borderRadius: 56, borderWidth: 5.6, borderColor: "#FC7DBA", backgroundColor: "rgba(255,253,248,0.94)" },
  spreadTitle: { position: "absolute", left: 27, top: 13, letterSpacing: 1.07 },
  donutAt: { position: "absolute", left: 71, top: 58 },
  legend: { position: "absolute", left: 378, right: 71, top: 58, height: 279, justifyContent: "center", gap: 20 },
  legendRow: { flexDirection: "row", alignItems: "center", height: 35 },
  legendDot: { width: 35, height: 35, borderRadius: 18, borderWidth: 1.4, borderColor: "#FFFFFF", marginRight: 19 },
  correctBoard: { position: "absolute", left: 95, top: 147, width: 1730, height: 784, borderRadius: 111, borderWidth: 11, borderColor: "rgba(162,89,255,0.6)", backgroundColor: "rgba(255,255,255,0.9)", paddingTop: 39, paddingHorizontal: 62, alignItems: "center" },
  answerPill: { marginTop: 17, borderRadius: 999, backgroundColor: "rgba(220,252,231,0.9)", paddingHorizontal: 42, paddingVertical: 4 },
  correctGrid: { marginTop: 36, flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 24, maxWidth: 1560 },
  correctStudent: { alignItems: "center", gap: 10 },
  center: { textAlign: "center" },
  cream: { flex: 1, borderRadius: 40, borderWidth: 4, borderColor: "#FC7DBA", backgroundColor: "rgba(255,253,248,0.94)", padding: 28, gap: 18 },
  boardRow: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "rgba(255,245,252,0.94)", borderRadius: 999, paddingVertical: 6, paddingLeft: 6, paddingRight: 22 },
  rank: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  cheer: { position: "absolute", left: 40, bottom: 120, alignItems: "center", gap: 6 },
  bubble: { backgroundColor: "#FFF8EE", borderRadius: 18, paddingHorizontal: 18, paddingVertical: 10, borderWidth: 2, borderColor: "#FCD9B6" },
});
