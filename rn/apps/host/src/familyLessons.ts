// The lessons a family can play, which of them it may play now, and starting one: its room, then the waiting room. A
// solo player has nobody to wait for, so their lesson opens at once.
import { useCallback, useEffect, useState } from "react";
import { courseKey, isFreeNow, lessonGate, nextChange, ownsLesson, placeOf, plusCovers, resumeScene, timeLeft, type CourseSummary, type LessonGate } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "./HostSession.tsx";
import { loadAccount, useFamilyAccount } from "./familyAccount.ts";
import { nav } from "./stage/Transition.tsx";
import { useKept } from "./tabs/data.ts";
import { dayNumber } from "./today.ts";

const TICK_MS = 15_000;

export function useFamilyLessons() {
  const { api } = useHostSession();
  const kept = useKept<CourseSummary[]>("lessons", () => api.publicLessons());
  const { data, reload } = kept;
  // A free time that starts or ends changes the list at that moment.
  useEffect(() => {
    const at = data && nextChange(data, Date.now());
    if (!at) return;
    const timer = setTimeout(reload, Math.min(at - Date.now() + 700, 2 ** 31 - 1));
    return () => clearTimeout(timer);
  }, [data, reload]);
  return kept;
}

// Today's pick: one with a cover, another each day.
export function todaysLesson(lessons: CourseSummary[] | null): CourseSummary | null {
  const covered = (lessons || []).filter((item) => !!item.banner);
  return covered[dayNumber() % covered.length] || lessons?.[0] || null;
}

// The one after this on the list, round to the first; none when there is no other.
export function nextLesson(lessons: CourseSummary[] | null, now: CourseSummary | null): CourseSummary | null {
  if (!lessons?.length) return null;
  const at = now ? lessons.findIndex((item) => courseKey(item) === courseKey(now)) : -1;
  const next = lessons[(at + 1) % lessons.length]!;
  return now && courseKey(next) === courseKey(now) ? null : next;
}

// Whether this lesson would be played alone: the player's choice, where the lesson can be.
export function usePlaysSolo(course: CourseSummary | null | undefined): boolean {
  return useHostSession().prefs.solo && !!course?.solo;
}

const TAGS: Record<string, string> = { yue: "zh-HK", "zh-TW": "zh-TW", "zh-CN": "zh-CN", en: "en-GB" };

export const dateOf = (at: number, locale: string) => new Date(at).toLocaleDateString(TAGS[locale] || "en-GB", { year: "numeric", month: "short", day: "numeric" });

// What a page says about a lesson: may it start, how far the family got, the free time it is in or waits for, and how
// it is had. `badge` is short, for its cover; `full` says it all.
export type LessonInfo = { gate: LessonGate; free: boolean; badge: string; line: string; full: string; share: number; resume: number; start: string; can: boolean };
export function useLessonInfo() {
  const { t } = useI18n();
  const { prefs } = useHostSession();
  const account = useFamilyAccount();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);
  const info = (course: CourseSummary): LessonInfo => {
    // The clock may have passed a free time's end since the last tick.
    const at = Math.max(now, Date.now());
    const gate = lessonGate(course, account, at);
    const free = isFreeNow(course, at);
    const place = placeOf(account.progress, course.lessonId);
    const resume = resumeScene(course, account.progress);
    const left = free ? timeLeft(course.freeUntil! - at) : null;
    const when = course.freeFrom && course.freeFrom > at ? new Date(course.freeFrom).toLocaleString(TAGS[prefs.locale] || "en-GB", { month: "short", day: "numeric", weekday: "short", hour: "numeric", minute: "2-digit" }) : "";
    const special = course.tier === "special";
    const coins = course.coins ? t("play.coins", { n: course.coins }) : "";
    const price = special ? [t("play.special"), coins].filter(Boolean).join(" · ") : [t("play.plus"), coins].filter(Boolean).join(" / ");
    const had = course.open !== false ? "" : ownsLesson(course, account) ? t("play.owned") : plusCovers(course, account, at) ? t("play.plus") : "";
    const timed = left ? t(`play.free.${left.unit}`, { n: left.n }) : when ? t("play.opensAt", { when }) : "";
    const badge = had || timed || (gate === "buy" ? price : gate === "shut" ? t("play.shut") : "");
    const line = resume ? t("play.partDone", { n: Math.max(1, Math.round((resume / (course.sceneCount || 1)) * 100)) }) : place?.finished ? `✓ ${t("play.played")}${place.stars ? ` ${"★".repeat(place.stars)}` : ""}` : t("library.scenes", { n: course.sceneCount || 0 });
    return {
      gate,
      free,
      badge,
      line,
      full: [badge, gate === "buy" && badge !== price && price, line].filter(Boolean).join(" · "),
      share: resume ? resume / (course.sceneCount || 1) : place?.finished ? 1 : 0,
      resume,
      start: t(gate === "signIn" ? "play.signInFree" : gate === "buy" ? "play.unlock" : gate !== "yes" ? "play.shut" : resume ? "play.goOn" : "play.start"),
      can: gate === "yes" || gate === "signIn" || gate === "buy",
    };
  };
  return { info, account, now };
}

export const signInHref = (course?: CourseSummary | null) => (course?.lessonId ? `/play/sign-in?to=${encodeURIComponent(course.lessonId)}` : "/play/sign-in");

// Where a family gets a lesson it does not have yet (app/play/unlock.tsx).
export const unlockHref = (course: CourseSummary) => `/play/unlock?lesson=${encodeURIComponent(course.lessonId || "")}`;

export function useStartFamily() {
  const { t } = useI18n();
  const { api, openFamily, prefs } = useHostSession();
  const { info, account } = useLessonInfo();
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  // The room takes the lesson, from its beginning or where the family left it. False when it may not start.
  const open = useCallback(
    async (course: CourseSummary, fromStart = false): Promise<boolean> => {
      if (opening) return false;
      setError("");
      if (info(course).gate === "signIn") {
        nav.replace(signInHref(course));
        return false;
      }
      if (info(course).gate === "buy") {
        nav.replace(unlockHref(course));
        return false;
      }
      setOpening(true);
      try {
        await openFamily(course, prefs.solo && !!course.solo, fromStart ? 0 : info(course).resume);
        return true;
      } catch (err: any) {
        if (err?.code === "signIn") {
          await loadAccount(api);
          nav.replace(signInHref(course));
        } else if (err?.code === "buy") {
          await loadAccount(api, true);
          nav.replace(unlockHref(course));
        } else setError(t(err?.code === "limit" ? "play.limit" : err?.code === "shut" ? "play.shutNow" : err?.status === 429 ? "play.busy" : "play.openFailed"));
        return false;
      } finally {
        setOpening(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [opening, openFamily, prefs.solo, t, api, account]
  );
  const start = useCallback(
    async (course: CourseSummary, fromStart = false) => {
      if (await open(course, fromStart)) nav.replace(prefs.solo && !!course.solo ? "/play/lesson" : "/play/waiting");
    },
    [open, prefs.solo]
  );
  return { open, start, opening, error };
}
