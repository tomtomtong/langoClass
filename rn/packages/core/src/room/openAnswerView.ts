// What a student's phone shows in an "Everyone answers" round (spoken
// answers, worker/room-open-answer.js). Follows join-open-answer.js.

export type OpenAnswerMine = {
  text?: string;
  points?: number;
  analysisStatus?: "pending" | "done" | "error";
  answerVerdict?: "correct" | "partial" | "incorrect" | null;
  analysis?: string | null;
  spokenFeedback?: string | null;
  practiceVerdict?: "great" | "almost" | "tried" | null;
  // The pronunciation score (0 to 100) of a practice go, for the student's own report only.
  practiceScore?: number | null;
  // Suntone's dimension scores and the weakest words of that go, for the same report.
  practiceDetail?: Record<string, unknown> | null;
  warmup?: boolean;
};

export type OpenAnswerPayload = {
  roundId?: string | number;
  phase?: "ready" | "answering" | "closed" | "done";
  topic?: string;
  image?: string;
  questionIndex?: number;
  totalQuestions?: number;
  endsAt?: number;
  serverNow?: number;
  submittedCount?: number;
  totalStudents?: number;
  mine?: OpenAnswerMine | null;
  active?: boolean;
  // A role-play turn: the one student who answers (the rest listen). Null or missing: everyone answers.
  target?: { playerId: string; displayName: string } | null;
};

// Whose turn it is on this phone: everyone's, mine, or another student's (this phone only listens).
export function openAnswerTurn(state: OpenAnswerPayload | null, myId: string | null | undefined): "all" | "mine" | "other" {
  const target = state?.target;
  if (!target) return "all";
  return String(target.playerId) === String(myId ?? "") ? "mine" : "other";
}

export type ScoreRow = { metric: string; key: string; score: number | null; note: string };

const SCORE_KEYS: Record<string, string> = {
  correctness: "openAnswer.scoreCorrectness",
  completeness: "openAnswer.scoreCompleteness",
  fluency: "openAnswer.scoreFluency",
};

// The marking model sends lines like "✅ Correctness (70): Mostly right".
export function parseOpenAnswerScores(analysis: unknown): ScoreRow[] {
  const rows: ScoreRow[] = [];
  for (const line of String(analysis || "").split("\n")) {
    const match = line.match(/([A-Za-z]+)\s*[(（]\s*(\d{1,3})\s*[)）]\s*[:：]\s*(.*)$/);
    const metric = match?.[1].toLowerCase() || "";
    if (!match || !SCORE_KEYS[metric]) continue;
    const note = match[3].trim();
    // "Fluency (0): Not assessed" means no score, not a score of zero.
    const unscored = Number(match[2]) === 0 && /not assessed|未能評估|未能评估/i.test(note);
    rows.push({ metric, key: SCORE_KEYS[metric], score: unscored ? null : Math.min(100, Number(match[2])), note });
  }
  return rows;
}

export type OpenAnswerResult = {
  tone: "correct" | "partial" | "none" | "pending" | "error";
  verdictKey: string;
  noteKey?: string;
  points: number;
  said: string;
  feedback: string;
  scores: ScoreRow[];
  analysis: string;
};

export function openAnswerResult(mine: OpenAnswerMine): OpenAnswerResult {
  const blank = { points: 0, said: "", feedback: "", scores: [], analysis: "" };
  // A warm-up has no marks at all: just a thank you.
  if (mine.warmup) return { ...blank, tone: "correct", verdictKey: "openAnswer.warmupThanks", noteKey: "openAnswer.warmupNote" };
  // "Say it with me": only a kind word, never a score or what was heard.
  if (mine.practiceVerdict) {
    const key = ["great", "almost", "tried"].includes(mine.practiceVerdict) ? mine.practiceVerdict : "tried";
    const cap = key[0].toUpperCase() + key.slice(1);
    const tone = key === "great" ? "correct" : key === "almost" ? "partial" : "none";
    return { ...blank, tone, verdictKey: `openAnswer.practice${cap}`, noteKey: `openAnswer.practice${cap}Note` };
  }
  const done = mine.analysisStatus !== "pending";
  if (!done) return { ...blank, said: mine.text || "", tone: "pending", verdictKey: "openAnswer.checking" };
  if (mine.analysisStatus === "error") return { ...blank, said: mine.text || "", tone: "error", verdictKey: "openAnswer.checkFailed" };
  const verdictKey =
    ({ correct: "openAnswer.verdictCorrect", partial: "openAnswer.verdictPartial", incorrect: "openAnswer.verdictIncorrect" } as Record<string, string>)[mine.answerVerdict || ""] ||
    "openAnswer.submitted";
  const scores = mine.analysisStatus === "done" ? parseOpenAnswerScores(mine.analysis) : [];
  return {
    tone: mine.answerVerdict === "correct" ? "correct" : mine.answerVerdict === "partial" ? "partial" : "none",
    verdictKey,
    points: mine.points || 0,
    said: mine.text || "",
    feedback: mine.spokenFeedback || "",
    scores,
    analysis: mine.analysisStatus === "done" && !scores.length ? String(mine.analysis || "") : "",
  };
}

// The status line under the question.
export function openAnswerStatusKey(
  state: OpenAnswerPayload | null,
  mine: OpenAnswerMine | null,
  myId?: string | null
): { key: string; vars?: Record<string, number | string> } {
  const phase = state?.phase || "ready";
  const turn = openAnswerTurn(state, myId);
  if (turn === "other") return { key: "openAnswer.listenTo", vars: { name: state?.target?.displayName || "" } };
  if (mine) {
    if (phase === "answering" && state?.totalStudents) {
      return { key: "openAnswer.waitingOthers", vars: { n: state.submittedCount || 0, total: state.totalStudents } };
    }
    return { key: phase === "done" ? "openAnswer.waitNext" : "openAnswer.submitted" };
  }
  if (phase === "ready") return { key: turn === "mine" ? "openAnswer.yourTurnReady" : "openAnswer.waitTeacher" };
  if (phase === "answering") return { key: turn === "mine" ? "openAnswer.yourTurnNow" : "openAnswer.answerNow" };
  return { key: "openAnswer.noAnswer" };
}
