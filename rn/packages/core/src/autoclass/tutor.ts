// Ask Tommy (public/autoclass.js "Tutor"): a student raises a hand on the phone and asks Uncle
// Tommy a question out loud. The room makes the answer (worker/room-tutor.js); the big screen only
// decides WHEN to play it. It never cuts in: it waits until the scene on screen, with its results page,
// is over (or plays at once in Q&A time). Then Tommy says a short lead-in, reads the question out, plays the answer while its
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

export const TUTOR_MAX_MS = 75_000; // an answer never holds the class longer than this
export const QA_GRACE_MS = 45_000; // once its time is up, Q&A time waits this long for a question that nothing more is heard of
// Q&A time answers everyone who asks while its clock runs, up to what the room takes (worker/room-tutor.js TUTOR_MAX_ASKS).
export const QA_MAX_ANSWERS = 12;
export const FINISH_WAIT_MS = 45_000; // the end of the lesson waits this long at most for an answer still being made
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

// The tutor with the allowance that holds now: Q&A time takes more (a lesson that allows none still takes none).
export function tutorNow(tutor: Tutor | null, qaOpen: boolean): Tutor | null {
  return tutor && qaOpen && tutor.maxAnswers !== 0 ? { ...tutor, maxAnswers: QA_MAX_ANSWERS } : tutor;
}

// Whether Q&A time is over: its clock has run out (or the class has asked all it may) and every question has had
// its answer. A question lost on the way cannot hold the class: QA_GRACE_MS after the last news of any, it ends.
export function qaDone(o: { now: number; endsAt: number; newsAt: number; waiting: number; full: boolean }): boolean {
  if (!o.waiting) return o.full || o.now >= o.endsAt;
  return o.now >= Math.max(o.endsAt, o.newsAt) + QA_GRACE_MS;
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
