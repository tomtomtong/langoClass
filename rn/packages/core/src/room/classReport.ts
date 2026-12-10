// What a student's own phone keeps through a class for "my report" (the PDF on the class-ended
// screen). Nothing is stored on the server for it: the phone notes each quiz question's answer and
// each "say it with me" verdict as they arrive, and the room sends one "class_report" frame just
// before the class ends with how the pronunciation went across the class (worker/room-report.js).
import type { AnswerHistoryEntry, AnswerReview, QuestionPayload } from "./types.ts";

export type SayVerdict = "great" | "almost" | "tried";

export type ReportQuiz = {
  key: string;
  text: string;
  options: string[];
  correctIndex: number | null;
  answerIndex: number | null;
  correct: boolean;
};

// The dimensions Suntone marks (worker/ai.js), each 0 to 100, in the order the report shows them.
export const DIMENSION_KEYS = ["pronunciation", "fluency", "integrity", "rhythm", "tone"] as const;
export type DimensionKey = (typeof DIMENSION_KEYS)[number];
export type ReportDimensions = Partial<Record<DimensionKey, number>>;
// One go's dimensions and the few weakest words to practise again.
export type ReportDetail = ReportDimensions & { weak?: string[] };

// score: 0 to 100 from the room, or null when the marking did not come back.
export type ReportSay = { key: string; sentence: string; verdict: SayVerdict; score: number | null; detail: ReportDetail | null };

function dimensionsOf(value: any): ReportDimensions {
  const out: ReportDimensions = {};
  for (const key of DIMENSION_KEYS) {
    const n = Number(value?.[key]);
    if (value?.[key] != null && Number.isFinite(n)) out[key] = Math.max(0, Math.min(100, Math.round(n)));
  }
  return out;
}

export function sayDetail(value: unknown): ReportDetail | null {
  const out: ReportDetail = dimensionsOf(value);
  const weak = Array.isArray((value as any)?.weak) ? (value as any).weak.map((w: unknown) => String(w).slice(0, 40)).filter(Boolean).slice(0, 3) : [];
  if (weak.length) out.weak = weak;
  return Object.keys(out).length ? out : null;
}

export function sayScore(value: unknown): number | null {
  const n = Number(value);
  return value == null || !Number.isFinite(n) ? null : Math.max(0, Math.min(100, Math.round(n)));
}

// The room's own summary of the student's pronunciation: the level, the average score (progress, 0 to 100)
// and goes; beatPercent comes only when it is good news (worker/room-report.js).
export type ReportPronunciation = {
  goes: number;
  level: SayVerdict;
  progress: number;
  // The average on each dimension Suntone returned.
  dimensions?: ReportDimensions;
  beatPercent?: number;
};

export type ClassReportData = {
  quiz: ReportQuiz[];
  say: ReportSay[];
  pronunciation: ReportPronunciation | null;
};

export const EMPTY_REPORT: ClassReportData = { quiz: [], say: [], pronunciation: null };

// The same key again replaces the earlier entry (a reconnect brings the same result twice).
export function upsert<T extends { key: string }>(list: T[], entry: T): T[] {
  const at = list.findIndex((item) => item.key === entry.key);
  if (at < 0) return [...list, entry];
  const next = list.slice();
  next[at] = entry;
  return next;
}

export function quizEntry(
  epoch: number,
  question: Pick<QuestionPayload, "questionIndex" | "text" | "options"> | null,
  correctIndex: number | null,
  mine: { correct: boolean; answerIndex: number | null }
): ReportQuiz | null {
  if (!question || !String(question.text || "").trim()) return null;
  return {
    key: `${epoch}:${question.questionIndex}`,
    text: String(question.text),
    options: Array.isArray(question.options) ? question.options.map(String) : [],
    correctIndex: Number.isInteger(correctIndex) ? correctIndex : null,
    answerIndex: mine.answerIndex ?? null,
    correct: !!mine.correct,
  };
}

// A fast quiz shows nothing between questions; the whole review arrives at the end.
export function quizEntriesFromFast(epoch: number, review: AnswerReview[], history: AnswerHistoryEntry[][], playerId: string): ReportQuiz[] {
  const out: ReportQuiz[] = [];
  review.forEach((question, index) => {
    const mine = (history[index] || []).find((entry) => entry?.playerId === playerId);
    const entry = quizEntry(epoch, question, question.correctIndex, { correct: !!mine?.correct, answerIndex: mine?.answerIndex ?? null });
    if (entry) out.push(entry);
  });
  return out;
}

export function sayVerdict(value: unknown): SayVerdict | null {
  return value === "great" || value === "almost" || value === "tried" ? value : null;
}

export function pronunciationFrom(data: any): ReportPronunciation | null {
  const p = data?.pronunciation;
  const level = sayVerdict(p?.level);
  const goes = Number(p?.goes);
  if (!level || !Number.isFinite(goes) || goes <= 0) return null;
  const progress = Math.max(0, Math.min(100, Number(p?.progress) || 0));
  const beat = Number(p?.beatPercent);
  const dimensions = dimensionsOf(p?.dimensions);
  return { goes, level, progress, ...(Object.keys(dimensions).length ? { dimensions } : {}), ...(Number.isFinite(beat) && beat >= 50 ? { beatPercent: Math.min(100, Math.round(beat)) } : {}) };
}

export function hasReport(data: ClassReportData): boolean {
  return data.quiz.length > 0 || data.say.length > 0 || !!data.pronunciation;
}

export function quizTally(data: ClassReportData): { right: number; total: number } {
  return { right: data.quiz.filter((q) => q.correct).length, total: data.quiz.length };
}
