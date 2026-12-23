// Ask Tommy (public/autoclass.js "Tutor"): a student raises a hand on the phone and asks Uncle
// Tommy a question out loud. The room makes the answer (worker/room-tutor.js); the big screen only
// decides WHEN to play it. It never cuts in: it waits for a quiet moment in the lesson (`breaks`:
// Tommy has just finished a line in a teaching scene), the pause before a question, or the end of a
// results page. Then Tommy says a short lead-in, reads the question out, plays the answer while its
// words light up, says a lead-out, and the lesson plays on.
import type { Lesson } from "./lesson.ts";

export type Tutor = {
  enabled?: boolean;
  // The lesson has a Q&A scene: questions are taken, and answers played, only during one.
  qa?: boolean;
  maxAnswers?: number;
  language?: string;
  sttLanguage?: string;
  outline?: string;
  audience?: string;
  leadIns?: string[];
  leadOuts?: string[];
  breaks?: number[];
  // The allowance during Q&A time, when it is not the usual one (a lecture's).
  qaMaxAnswers?: number;
  // Several places at once: other places' answers this class plays, and the group's answers a minute.
  watchMax?: number;
  groupRate?: number;
};
export type TutorAnswer = {
  id: string;
  name?: string;
  question?: string;
  answer: string;
  audioContent?: string;
  audioUrl?: string;
  questionAudioContent?: string;
  questionAudioUrl?: string;
  // Another place's answer: it does not use up this class's own questions.
  foreign?: boolean;
};

export const TUTOR_WINDOW_S = 0.6; // a break is used if the video is this close after it
export const TUTOR_MAX_MS = 75_000; // an answer never holds the class longer than this
export const QA_GRACE_MS = 45_000; // Q&A time ends this long after its time is up, even with a question still unanswered
const DEFAULT_MAX_ANSWERS = 3;

export function tutorOf(lesson: Lesson | null | undefined): Tutor | null {
  const tutor = lesson?.tutor as Tutor | undefined;
  return tutor?.enabled ? tutor : null;
}

// The phones show the hand button only while Tommy can still take questions: the class gets at
// most `maxAnswers`, counting the ones already waiting.
export function wantAsking(tutor: Tutor | null, answered: number, waiting: number): boolean {
  return !!tutor && answered + waiting < (tutor.maxAnswers ?? DEFAULT_MAX_ANSWERS);
}

// The tutor with the allowance that holds now: Q&A time may have its own.
export function tutorNow(tutor: Tutor | null, qaOpen: boolean): Tutor | null {
  return tutor && qaOpen && tutor.qaMaxAnswers ? { ...tutor, maxAnswers: tutor.qaMaxAnswers } : tutor;
}

// The quiet moment the video has just reached, if any not used yet (its index in `breaks`).
export function takeBreak(breaks: number[] | undefined, used: Set<number>, now: number): number | null {
  const index = (breaks || []).findIndex((at, i) => !used.has(i) && now >= at && now < at + TUTOR_WINDOW_S);
  return index < 0 ? null : index;
}

// The answer in pieces that light up as Tommy says it: words, or for Cantonese (no spaces) short
// runs of characters. Spaces stay as their own pieces and never light up.
export function answerPieces(text: string): string[] {
  const t = String(text || "");
  return /\s/.test(t) ? t.split(/(\s+)/).filter(Boolean) : t.match(/.{1,3}/gu) || [];
}

// How many pieces are lit at this point of the answer (0 to 1).
export function litCount(progress: number, pieces: number): number {
  return Math.min(pieces, Math.ceil(Math.max(0, progress) * pieces * 1.02));
}

// A recorded voice: its address, else the sound itself sent in the message.
export function audioSource(url?: string, base64?: string): string {
  if (url) return url;
  return base64 ? `data:audio/mpeg;base64,${base64}` : "";
}
