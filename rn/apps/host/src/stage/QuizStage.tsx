// An MC / Fast MC exercise in the old host's look (public/host.html #screen-host-quiz-question and
// #screen-host-quiz-results): "Question 1" over a purple glass card, the four coloured answer
// pills, the gold countdown ring; then the right answer and how the class answered.
import type { ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle } from "react-native-svg";
import type { HostQuestion } from "@lango/core";
import { useI18n } from "@lango/ui";
import { C, Dock, PillButton, Stage, T, TommySprite } from "./kit.tsx";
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

// The frame round every quiz screen: the classroom, the progress bar, the dock.
export function QuizFrame({ progress, children, footer, onBack }: { progress?: number; children: ReactNode; footer?: ReactNode; onBack?: (() => void) | null }) {
  return (
    <Stage background="classroomBlur" onBack={onBack}>
      {progress != null && (
        <View style={s.progressTrack}>
          <View style={[s.progressFill, { width: `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%` }]} />
        </View>
      )}
      {children}
      <Dock>{footer}</Dock>
    </Stage>
  );
}

// "Question 1", "Results": white on the picture with a purple drop.
export function QuizTitle({ children, size = 46 }: { children: string; size?: number }) {
  return (
    <Enter style={s.titleRow} pointerEvents="none" from={{ y: -12 }} duration={500} ease="expo">
      <T size={size} color="#FFFFFF" style={s.title} accessibilityRole="header">
        {children}
      </T>
    </Enter>
  );
}

export function QuestionCard({ q, image, points }: { q: HostQuestion; image: string; points: number }) {
  const { t } = useI18n();
  return (
    <EnterFill from={{ y: 18, scale: 0.97 }} delay={60} duration={520} ease="expo">
    <LinearGradient colors={["rgba(177,25,128,0.8)", "rgba(116,60,155,0.8)"]} start={{ x: 0, y: 0.45 }} end={{ x: 1, y: 0.55 }} style={s.questionBox}>
      <T size={30} color={C.yellow} style={s.points}>
        {t("mcq.pts", { n: points })}
      </T>
      <View style={s.sparkle} />
      {!!image && <Image source={{ uri: image }} style={s.image} resizeMode="contain" accessibilityIgnoresInvertColors />}
      <T w={800} size={image ? 48 : 64} color="#FFFFFF" style={s.questionText} testID="question-text">
        {q.text}
      </T>
    </LinearGradient>
    </EnterFill>
  );
}

export function AnswerPills({ options, dim }: { options: string[]; dim?: boolean }) {
  return (
    <View style={s.options}>
      {options.map((text, index) => {
        const look = OPTION_COLORS[index % OPTION_COLORS.length];
        return (
          <Enter key={index} from={{ y: 24, scale: 0.9 }} delay={200 + index * 70} duration={480} ease="back">
          <View style={[s.optionEdge, dim && { opacity: 0.55 }]}>
            <View style={[s.option, { backgroundColor: look.bg }]}>
              <T size={26} color={look.fg} lines={2} style={[s.optionText, look.fg === "#FFFFFF" ? s.optionShadowDark : s.optionShadowLight]}>
                {LETTERS[index]}. {text}
              </T>
            </View>
          </View>
          </Enter>
        );
      })}
    </View>
  );
}

export function Countdown({ seconds }: { seconds: number }) {
  return (
    <Enter style={s.countdown} from={{ scale: 0.3 }} delay={250} duration={480} ease="spring" testID="countdown">
      <T size={64} color={seconds <= 3 ? "#EA580C" : C.orange} style={{ textShadowColor: "rgba(0,0,0,0.3)", textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 3 }}>
        {seconds}
      </T>
    </Enter>
  );
}

export function StatusLine({ children }: { children: string }) {
  return (
    <View style={s.statusRow} pointerEvents="none">
      <Enter style={s.status} from={{ y: 14 }} delay={300} duration={420}>
        <T w={800} size={24} color={C.primary} accessibilityLiveRegion="polite">
          {children}
        </T>
      </Enter>
    </View>
  );
}

// Results, first step: the question with the right answer, and a ring of how the class answered.
export function ResultsCards({ q, points, correctIndex, spread }: { q: HostQuestion; points: number; correctIndex: number; spread: SpreadRow[] }) {
  const { t } = useI18n();
  const total = spread.reduce((sum, row) => sum + row.count, 0);
  return (
    <>
      <EnterFill from={{ y: 18, scale: 0.96 }} duration={480} ease="expo">
      <LinearGradient colors={["#FFFDF6", "#FFF1D6", "#FFE3EF"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.resultBox}>
        <T size={32} color="#F59E0B" style={s.resultPoints}>
          {t("mcq.pts", { n: points })}
        </T>
        <T size={40} color="#A82472" lines={3} style={s.resultQuestion}>
          {q.text}
        </T>
        <View style={s.correctRow}>
          <View style={s.check}>
            <T size={24} color="#FFFFFF">
              ✓
            </T>
          </View>
          <T size={30} color="#5B2A6E" testID="correct-answer">
            {t("mcq.correctAnswer")}{" "}
            <T size={30} color="#15803D">
              {LETTERS[correctIndex]}.
            </T>{" "}
            <T size={30} color="#16A34A">
              {q.options[correctIndex] || ""}
            </T>
          </T>
        </View>
      </LinearGradient>
      </EnterFill>
      <Enter style={s.spreadBox} from={{ x: 48, scale: 0.94 }} delay={250} duration={520} ease="back">
        <T size={24} color={C.magenta}>
          {t("mcq.answerDistribution")}
        </T>
        <View style={s.spreadBody}>
          <Donut spread={spread} total={total} />
          <View style={{ flex: 1, gap: 10 }}>
            {spread.map((row) => {
              const look = OPTION_COLORS[row.index % OPTION_COLORS.length];
              return (
                <View key={row.index} style={s.legendRow}>
                  <View style={[s.legendDot, { backgroundColor: look.bg }]} />
                  <T size={24} color={look.letter}>
                    {LETTERS[row.index]}.
                  </T>
                  <T w={800} size={24} color={row.correct ? "#15803D" : "#4A2B5C"} lines={1} style={{ flex: 1 }}>
                    {row.text}
                  </T>
                  <T w={800} size={22} color="#E8890C">
                    {t(row.count === 1 ? "mcq.responseCountOne" : "mcq.responseCount", { n: row.count })}
                  </T>
                </View>
              );
            })}
          </View>
        </View>
      </Enter>
    </>
  );
}

function Donut({ spread, total }: { spread: SpreadRow[]; total: number }) {
  const { t } = useI18n();
  const size = 200;
  const stroke = 44;
  const r = (size - stroke) / 2;
  const round = 2 * Math.PI * r;
  let start = 0;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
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
      <T w={800} size={13} color="#9D174D" style={{ textAlign: "center", maxWidth: 90 }}>
        {t("mcq.totalResponses")}
      </T>
      <T size={28} color="#EA580C">
        {total}
      </T>
    </View>
  );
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
  titleRow: { position: "absolute", top: 66, left: 0, right: 0, alignItems: "center" },
  title: { letterSpacing: 0.8, textShadowColor: "rgba(116,60,155,0.6)", textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 0 },
  questionBox: {
    position: "absolute",
    left: 381,
    top: 156,
    width: 1158,
    height: 463,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: "#FC7DBA",
    paddingTop: 52,
    paddingHorizontal: 36,
    paddingBottom: 20,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    shadowColor: "#FF69B4",
    shadowOpacity: 0.5,
    shadowRadius: 25,
  },
  points: { position: "absolute", left: 64, top: 26, textShadowColor: "rgba(0,0,0,0.3)", textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 3 },
  sparkle: { position: "absolute", right: -20, top: -20, width: 69, height: 69, borderRadius: 35, backgroundColor: "rgba(253,224,71,0.7)" },
  image: { width: "100%", height: 200, borderRadius: 20 },
  questionText: { textAlign: "center", lineHeight: 76 },
  options: { position: "absolute", left: 381, top: 631, width: 1158, flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 23 },
  optionEdge: { width: 567, borderRadius: 100, backgroundColor: "rgba(0,0,0,0.2)", paddingBottom: 10 },
  option: { minHeight: 87, borderRadius: 100, borderWidth: 3, borderColor: "rgba(255,255,255,0.5)", alignItems: "center", justifyContent: "center", paddingHorizontal: 24, paddingVertical: 10 },
  optionText: { textAlign: "center", letterSpacing: 0.45 },
  optionShadowDark: { textShadowColor: "rgba(0,0,0,0.15)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 0 },
  optionShadowLight: { textShadowColor: "rgba(255,255,255,0.5)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 0 },
  countdown: { position: "absolute", left: 1601, top: 150, width: 146, height: 146, borderRadius: 73, backgroundColor: "#FFFFFF", borderWidth: 15, borderColor: C.yellow, alignItems: "center", justifyContent: "center", shadowColor: "#FF69B4", shadowOpacity: 0.5, shadowRadius: 10 },
  statusRow: { position: "absolute", top: 940, left: 0, right: 0, alignItems: "center" },
  status: { backgroundColor: "rgba(255,253,248,0.94)", borderRadius: 999, paddingHorizontal: 26, paddingVertical: 8 },
  resultBox: {
    position: "absolute",
    left: 460,
    top: 165,
    width: 1000,
    minHeight: 300,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: "#FC7DBA",
    paddingTop: 20,
    paddingHorizontal: 34,
    paddingBottom: 24,
    gap: 16,
    justifyContent: "center",
    shadowColor: "#FF69B4",
    shadowOpacity: 0.5,
    shadowRadius: 25,
  },
  resultPoints: { alignSelf: "flex-end", textShadowColor: "#D97706", textShadowOffset: { width: 1, height: 2 }, textShadowRadius: 0 },
  resultQuestion: { textShadowColor: "rgba(255,220,240,0.95)", textShadowOffset: { width: 1, height: 2 }, textShadowRadius: 0 },
  correctRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  check: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#22C55E", borderWidth: 3, borderColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  spreadBox: { position: "absolute", left: 470, top: 500, width: 980, minHeight: 300, borderRadius: 40, borderWidth: 4, borderColor: "#FC7DBA", backgroundColor: "rgba(255,253,248,0.94)", paddingVertical: 14, paddingHorizontal: 26, gap: 10 },
  spreadBody: { flexDirection: "row", alignItems: "center", gap: 30 },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  legendDot: { width: 25, height: 25, borderRadius: 13, borderWidth: 1, borderColor: "#FFFFFF" },
  cream: { flex: 1, borderRadius: 40, borderWidth: 4, borderColor: "#FC7DBA", backgroundColor: "rgba(255,253,248,0.94)", padding: 28, gap: 18 },
  boardRow: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "rgba(255,245,252,0.94)", borderRadius: 999, paddingVertical: 6, paddingLeft: 6, paddingRight: 22 },
  rank: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  cheer: { position: "absolute", left: 40, bottom: 120, alignItems: "center", gap: 6 },
  bubble: { backgroundColor: "#FFF8EE", borderRadius: 18, paddingHorizontal: 18, paddingVertical: 10, borderWidth: 2, borderColor: "#FCD9B6" },
});
