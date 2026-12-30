// The lessons a family can play with no login, and starting one: its room, then the waiting room. A solo player has
// nobody to wait for, so their lesson opens at once.
import { useCallback, useState } from "react";
import { courseKey, type CourseSummary } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "./HostSession.tsx";
import { nav } from "./stage/Transition.tsx";
import { useKept } from "./tabs/data.ts";
import { dayNumber } from "./today.ts";

export function useFamilyLessons() {
  const { api } = useHostSession();
  return useKept<CourseSummary[]>("lessons", () => api.publicLessons());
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

export function useStartFamily() {
  const { t } = useI18n();
  const { openFamily, prefs } = useHostSession();
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  const start = useCallback(
    async (course: CourseSummary) => {
      if (opening) return;
      setError("");
      setOpening(true);
      try {
        const solo = prefs.solo && !!course.solo;
        await openFamily(course, solo);
        nav.replace(solo ? "/play/lesson" : "/play/waiting");
      } catch (err: any) {
        setError(t(err?.status === 429 ? "play.busy" : "play.openFailed"));
      } finally {
        setOpening(false);
      }
    },
    [opening, openFamily, prefs.solo, t]
  );
  return { start, opening, error };
}
