// The lessons a family can play with no login, and starting one: its room, then the waiting room.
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

export function useStartFamily() {
  const { t } = useI18n();
  const { openFamily } = useHostSession();
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  const start = useCallback(
    async (course: CourseSummary) => {
      if (opening) return;
      setError("");
      setOpening(true);
      try {
        await openFamily(course);
        nav.replace("/play/waiting");
      } catch (err: any) {
        setError(t(err?.status === 429 ? "play.busy" : "play.openFailed"));
      } finally {
        setOpening(false);
      }
    },
    [opening, openFamily, t]
  );
  return { start, opening, error };
}
