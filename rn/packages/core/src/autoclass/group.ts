// Several places at once (public/autoclass.js "Group", docs/autoclass-lesson-rules.md): rooms running
// the same lesson live link up by a four-digit group code (worker/group.js) and share Uncle Tommy.
// Each place's own questions are answered in its own room; a place with no answer of its own to play
// pulls one other place's answer now and then and plays it at a quiet moment, so the class feels
// like one. Linking never holds the class up: if the group cannot be reached the place goes on alone.
import type { TutorAnswer } from "./tutor.ts";

export const GROUP_PULL_EVERY_MS = 20_000; // between asks for another place's answer
export const GROUP_CHECK_EVERY_MS = 5000;
export const GROUP_FOREIGN_TTL_MS = 180_000; // an answer from another place waits at most this long
export const GROUP_WATCH_MAX = 3; // other places' answers a class plays, unless the lesson says

const HK_OFFSET_MS = 8 * 60 * 60 * 1000;

// "2026-11-27": the date in Hong Kong, so a class at 9 a.m. there is one day for everyone.
export function hkDate(now = Date.now()): string {
  return new Date(now + HK_OFFSET_MS).toISOString().slice(0, 10);
}

// Four digits from the lesson and the date (FNV-1a, the same as public/autoclass-group-code.js, so
// the web page and the app link up).
export function groupCodeFor(lessonId: string, date: string): string {
  const text = `${lessonId}|${date}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return String(hash % 10000).padStart(4, "0");
}

// The day's code, then the following ones (wrapping round), for when another lesson holds it.
export function groupCandidates(lessonId: string, date: string, count = 5): string[] {
  const first = Number(groupCodeFor(lessonId, date));
  return Array.from({ length: count }, (_, i) => String((first + i) % 10000).padStart(4, "0"));
}

// Which codes to try: four typed digits are used as they are, "off" links to nobody, and nothing
// typed means the places on the same lesson and day link up by themselves.
export function groupPlan(typed: string, lessonId: string, now = Date.now()): { codes: string[]; auto: boolean } {
  const value = String(typed || "").trim().toLowerCase();
  if (value === "off") return { codes: [], auto: false };
  if (/^\d{4}$/.test(value)) return { codes: [value], auto: false };
  return { codes: groupCandidates(lessonId, hkDate(now)), auto: true };
}

// Typed into the code field: nothing, four digits or "off".
export function groupInputOk(typed: string): boolean {
  const value = String(typed || "").trim().toLowerCase();
  return value === "" || value === "off" || /^\d{4}$/.test(value);
}

export type GroupAnswer = {
  askId: string;
  name?: string;
  question?: string;
  answer: string;
  audioUrl?: string;
  questionAudioUrl?: string;
};

// Whether to ask the group for another place's answer now: only with none of our own waiting,
// nothing already picked, room left in the share, and a pause since the last ask.
export function wantPull(o: { linked: boolean; busy: boolean; own: number; picked: boolean; watched: number; watchMax?: number; lastPull: number; now: number }): boolean {
  if (!o.linked || o.busy || o.own > 0 || o.picked) return false;
  if (o.watched >= (o.watchMax ?? GROUP_WATCH_MAX)) return false;
  return o.now - o.lastPull >= GROUP_PULL_EVERY_MS;
}

// Another place's answer as one of ours, played the same way.
export function foreignAnswer(answer: GroupAnswer): TutorAnswer {
  return {
    id: answer.askId,
    name: answer.name || "",
    question: answer.question || "",
    answer: answer.answer,
    audioUrl: answer.audioUrl,
    questionAudioUrl: answer.questionAudioUrl,
    foreign: true,
  };
}

// A picked answer still worth playing: it has not waited too long for a quiet moment.
export function foreignFresh(receivedAt: number, now: number): boolean {
  return now - receivedAt < GROUP_FOREIGN_TTL_MS;
}
