// Ask (cue.ask, public/autoclass.js runSpeak): an open question in the lesson. Every phone records
// an answer at once, an Everyone Answers round (worker/room-open-answer.js) that the room marks with
// the model and saves no points for (exercise.autoclass). The verdicts (correct, partial, incorrect)
// count as options 0, 1 and 2 of a three-option question, so the results page and Tommy's lines
// work as they do for a quiz.
//   A warm-up (`warmup`) or a sharing question (`open`) has no right answer: nobody is marked,
// names pop up as students speak, and the results page only has Tommy reading a few answers by name.
//   "Say it with me" (cue.speak) is the same round in practice mode: nothing is kept, each phone
// hears "great", "almost" or "tried" at once, and those are the three options.
import type { CmsExercise } from "../host/api.ts";
import type { Cue } from "./lesson.ts";

export type Ask = { question: string; answer?: string; seconds?: number; warmup?: boolean; open?: boolean; tag?: string };
export type Speak = { sentence: string; seconds?: number };
export type AskResponse = { playerId: string; displayName?: string; analysisStatus?: string; answerVerdict?: string; practiceVerdict?: string; practice?: boolean };
export type AskResult = { playerId: string; name: string; answerIndex: number | null; correct: boolean };

export const ASK_VERDICTS = ["correct", "partial", "incorrect"] as const;
export const SPEAK_VERDICTS = ["great", "almost", "tried"] as const;
// Never wait longer than this for the model to mark the answers.
export const ASK_MARK_MAX_MS = 20_000;
// A recording stopped by the clock still has to be sent and read.
export const ASK_LATE_MS = 5000;
// After the last student has had a go.
export const ASK_ALL_IN_MS = 1000;

export function askOf(cue: Cue | null | undefined): Ask | null {
  const ask = cue?.ask as Ask | undefined;
  return ask && typeof ask === "object" ? ask : null;
}

// A warm-up, or a sharing question with no right answer: nobody is marked or scored.
export function unmarked(cue: Cue | null | undefined): boolean {
  const ask = askOf(cue);
  return Boolean(ask?.warmup || ask?.open);
}

export function speakOf(cue: Cue | null | undefined): Speak | null {
  const speak = cue?.speak as Speak | undefined;
  return speak && typeof speak === "object" ? speak : null;
}

export function askSeconds(cue: Cue): number {
  const speak = speakOf(cue);
  return speak ? speak.seconds || 15 : askOf(cue)?.seconds || 30;
}

// What the phones get: an unmarked question tells the room not to mark it.
export function askExercise(cue: Cue): CmsExercise {
  const exercise = cue.exercise as CmsExercise;
  return unmarked(cue) ? ({ ...exercise, warmup: true } as CmsExercise) : exercise;
}

// An openanswer_* frame is about this round: an ask round is not practice, a speak round is.
export function isAskFrame(data: { practice?: boolean } | null | undefined, speak = false): boolean {
  return !!data?.practice === speak;
}

// Every answer is in and marked (practice answers are marked as they arrive).
export function allMarked(responses: AskResponse[], speak = false): boolean {
  return speak || responses.every((r) => r.analysisStatus !== "pending");
}

// Everyone in the class, as a quiz's results are: a student who did not answer is a silent row. An
// answer the model could not mark (in time) still counts as a go ("not yet"), never as right.
export function askResults(
  responses: AskResponse[],
  participants: { userId: string; displayName?: string; name?: string; online?: boolean }[],
  speak = false
): AskResult[] {
  const verdicts: readonly string[] = speak ? SPEAK_VERDICTS : ASK_VERDICTS;
  const byId = new Map(responses.map((r) => [r.playerId, r]));
  const people = participants.filter((p) => p && p.online !== false).map((p) => ({ playerId: p.userId, name: p.displayName || p.name || "" }));
  for (const r of responses) if (!people.some((p) => p.playerId === r.playerId)) people.push({ playerId: r.playerId, name: r.displayName || "" });
  return people.map(({ playerId, name }) => {
    const answer = byId.get(playerId);
    const index = verdicts.indexOf(String((speak ? answer?.practiceVerdict : answer?.answerVerdict) || ""));
    return { playerId, name, answerIndex: index < 0 ? (answer ? 2 : null) : index, correct: index === 0 };
  });
}

// Names to pop up on the big screen, once each, in the order the students spoke.
export function newSpeakers(responses: AskResponse[], seen: Set<string>): string[] {
  const names: string[] = [];
  for (const r of responses) {
    if (!r?.playerId || seen.has(r.playerId)) continue;
    seen.add(r.playerId);
    names.push(r.displayName || "Student");
  }
  return names;
}
