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

// A question the student asked Tommy out loud (as it was heard) and Tommy's answer (worker/room-tutor.js).
export type ReportAsk = { key: string; question: string; answer: string };
// One spelling race: every word, whether this student spelled it, and the points (worker/room-spell.js).
export type ReportSpell = { key: string; words: { word: string; emoji?: string; solved: boolean }[]; points: number };
// A spoken answer to an open question, in the student's own words, with the marking if it came back.
export type ReportOpen = { key: string; question: string; text: string; verdict: "correct" | "partial" | "incorrect" | null; feedback: string };
// The lesson and this student's time in it (worker/room-report.js summaryFrames).
export type ReportClass = {
  title: string;
  summary: { emoji: string; label: string; text: string }[];
  students: number;
  minutes: number | null;
  endedAt: number | null;
};

export type ClassReportData = {
  quiz: ReportQuiz[];
  say: ReportSay[];
  pronunciation: ReportPronunciation | null;
  asks: ReportAsk[];
  spells: ReportSpell[];
  opens: ReportOpen[];
  lesson: ReportClass | null;
};

export const EMPTY_REPORT: ClassReportData = { quiz: [], say: [], pronunciation: null, asks: [], spells: [], opens: [], lesson: null };

const text = (value: unknown, max: number) => String(value ?? "").trim().slice(0, max);

// ask_status "answering" to the asker carries the question and Tommy's answer.
export function askEntry(data: any): ReportAsk | null {
  if (data?.state !== "answering" || data.id == null) return null;
  const question = text(data.question, 300);
  const answer = text(data.answer, 1200);
  return question && answer ? { key: String(data.id), question, answer } : null;
}

// The closing spell_state (every word) with this student's spell_mine (the indexes they spelled).
export function spellEntry(words: unknown, mine: any): ReportSpell | null {
  if (!Array.isArray(words) || !words.length || mine?.id == null) return null;
  const solved = new Set(Array.isArray(mine.solved) ? mine.solved.map(Number) : []);
  return {
    key: String(mine.id),
    words: words.map((w: any, i: number) => ({ word: text(w?.word, 40), ...(w?.emoji ? { emoji: text(w.emoji, 8) } : {}), solved: solved.has(i) })),
    points: Math.max(0, Number(mine.points) || 0),
  };
}

export function openEntry(key: string, question: unknown, mine: any): ReportOpen | null {
  const said = text(mine?.text, 600);
  const asked = text(question, 300);
  if (!said || !asked || mine?.practiceVerdict || mine?.warmup) return null;
  const verdict = mine?.answerVerdict === "correct" || mine?.answerVerdict === "partial" || mine?.answerVerdict === "incorrect" ? mine.answerVerdict : null;
  return { key, question: asked, text: said, verdict, feedback: text(mine?.analysis || mine?.spokenFeedback, 600) };
}

export function lessonFrom(data: any): ReportClass | null {
  if (!data || typeof data !== "object") return null;
  const summary = (Array.isArray(data.summary) ? data.summary : [])
    .slice(0, 8)
    .map((row: any) => ({ emoji: text(row?.emoji, 8), label: text(row?.label, 40), text: text(row?.text, 120) }))
    .filter((row: { label: string; text: string }) => row.label || row.text);
  const minutes = Number(data.minutes);
  const endedAt = Number(data.endedAt);
  return {
    title: text(data.title, 80),
    summary,
    students: Math.max(0, Number(data.students) || 0),
    minutes: data.minutes != null && Number.isFinite(minutes) ? minutes : null,
    endedAt: Number.isFinite(endedAt) && endedAt > 0 ? endedAt : null,
  };
}

// A report saved by an older version lacks the newer lists.
export function reportOf(kept: any): ClassReportData {
  return {
    quiz: Array.isArray(kept?.quiz) ? kept.quiz : [],
    say: Array.isArray(kept?.say) ? kept.say : [],
    pronunciation: kept?.pronunciation || null,
    asks: Array.isArray(kept?.asks) ? kept.asks : [],
    spells: Array.isArray(kept?.spells) ? kept.spells : [],
    opens: Array.isArray(kept?.opens) ? kept.opens : [],
    lesson: kept?.lesson || null,
  };
}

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
  return data.quiz.length > 0 || data.say.length > 0 || !!data.pronunciation || data.asks.length > 0 || data.spells.length > 0 || data.opens.length > 0;
}

export function quizTally(data: ClassReportData): { right: number; total: number } {
  return { right: data.quiz.filter((q) => q.correct).length, total: data.quiz.length };
}
