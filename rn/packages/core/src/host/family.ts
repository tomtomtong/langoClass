// The family host's rules (rn/apps/host/app/play): which lessons can be played now, how far the family got in each,
// and which one the home page puts first. The server has the last word when a lesson starts (worker/family-shelf.js).
import type { CourseSummary } from "./api.ts";

// How far a family got in a lesson. scene: the scene of its script they are on, counted from 0; -1 when there is
// nothing to go on with (it was played to the end).
export type FamilyPlace = { lessonId: string; scene: number; stars: number; finished: boolean; at: number };
// owned: the lessons it bought or was given. plusUntil: Lango Plus (ms, 0 without). coins: null when not known. store:
// the parent app's address for buying a lesson for this family (storeLink). privacy: its privacy policy.
export type FamilyAccount = { signedIn: boolean; canSignIn: boolean; name: string; progress: FamilyPlace[]; owned: string[]; plusUntil: number; coins: number | null; store: string; privacy: string };
export const NO_ACCOUNT: FamilyAccount = { signedIn: false, canSignIn: false, name: "", progress: [], owned: [], plusUntil: 0, coins: null, store: "", privacy: "" };

// yes: it starts now. signIn: it is free now, for a family that signs in. buy: with Lango Plus or coins, in the parent
// app. soon: a free time is coming. shut: none of these.
export type LessonGate = "yes" | "signIn" | "buy" | "soon" | "shut";
type Who = Pick<FamilyAccount, "signedIn" | "canSignIn" | "owned" | "plusUntil">;
export function lessonGate(course: CourseSummary, account: Who, now: number): LessonGate {
  if (course.open !== false || ownsLesson(course, account)) return "yes";
  if (isFreeNow(course, now)) return account.signedIn ? "yes" : account.canSignIn ? "signIn" : "shut";
  if (plusCovers(course, account, now)) return "yes";
  if ((course.tier === "standard" || !!course.coins) && (account.signedIn || account.canSignIn)) return "buy";
  return course.freeFrom && course.freeFrom > now ? "soon" : "shut";
}

export const ownsLesson = (course: CourseSummary, account: Who) => !!course.lessonId && account.owned.includes(course.lessonId);
export const plusCovers = (course: CourseSummary, account: Who, now: number) => course.tier === "standard" && account.plusUntil > now;

// The parent app, opened on this lesson. `back`: on this same device, so it offers the way back here.
export function storeLink(account: Pick<FamilyAccount, "store">, lessonId: string, lang: string, back = false): string {
  return `${account.store}&lesson=${encodeURIComponent(lessonId)}&lang=${lang}${back ? "&back=1" : ""}`;
}

export function isFreeNow(course: CourseSummary, now: number): boolean {
  return course.open === false && !!course.freeFrom && !!course.freeUntil && course.freeFrom <= now && now < course.freeUntil;
}

// When the list has to be read again: the next moment a free time starts or ends.
export function nextChange(lessons: CourseSummary[], now: number): number | null {
  const times = lessons.flatMap((item) => [item.freeFrom, item.freeUntil]).filter((at): at is number => !!at && at > now);
  return times.length ? Math.min(...times) : null;
}

// How long a free time still runs, in its biggest whole unit.
export function timeLeft(ms: number): { unit: "days" | "hours" | "minutes"; n: number } {
  const minutes = Math.max(1, Math.ceil(ms / 60000));
  if (minutes >= 48 * 60) return { unit: "days", n: Math.floor(minutes / (24 * 60)) };
  if (minutes >= 60) return { unit: "hours", n: Math.floor(minutes / 60) };
  return { unit: "minutes", n: minutes };
}

export function placeOf(progress: FamilyPlace[], lessonId?: string): FamilyPlace | null {
  return (lessonId && progress.find((item) => item.lessonId === lessonId)) || null;
}

// The scene to go on from, or 0 when the lesson starts at its beginning.
export function resumeScene(course: CourseSummary, progress: FamilyPlace[]): number {
  const scene = placeOf(progress, course.lessonId)?.scene ?? -1;
  return scene > 0 && scene < (course.sceneCount || 0) ? scene : 0;
}

// The place after a scene came on, or after the lesson was played to its end: like the server keeps it.
export function movedPlace(old: FamilyPlace | null, lessonId: string, step: { scene: number } | { stars: number }, at: number): FamilyPlace {
  const done = "stars" in step;
  return { lessonId, scene: done ? -1 : step.scene, stars: Math.max(old?.stars || 0, done ? step.stars : 0), finished: done || !!old?.finished, at };
}

// What Home offers first: a lesson left halfway, then one that is free now and not played yet, then `pick`.
export function firstLesson(lessons: CourseSummary[], account: FamilyAccount, now: number, pick: (playable: CourseSummary[]) => CourseSummary | null): { course: CourseSummary | null; why: "resume" | "free" | "pick" } {
  const playable = lessons.filter((item) => lessonGate(item, account, now) === "yes");
  const halfway = playable.filter((item) => resumeScene(item, account.progress)).sort((a, b) => placeOf(account.progress, b.lessonId)!.at - placeOf(account.progress, a.lessonId)!.at)[0];
  if (halfway) return { course: halfway, why: "resume" };
  const free = freeLesson(lessons, account, now);
  if (free) return { course: free, why: "free" };
  // Nothing to play yet: one the family can get.
  return { course: pick(playable.length ? playable : lessons.filter((item) => lessonGate(item, account, now) === "buy")), why: "pick" };
}

// One that is free now and this family has not finished; the one that ends first.
export function freeLesson(lessons: CourseSummary[], account: FamilyAccount, now: number): CourseSummary | null {
  const free = lessons.filter((item) => isFreeNow(item, now) && ["yes", "signIn"].includes(lessonGate(item, account, now)) && !placeOf(account.progress, item.lessonId)?.finished);
  return free.sort((a, b) => a.freeUntil! - b.freeUntil!)[0] || null;
}
