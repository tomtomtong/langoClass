// What the tabs show, kept while the app is open: going back to a tab shows it at once, and the
// server's answer replaces it when it comes. Kept per teacher.
import { useCallback, useEffect, useState } from "react";
import type { ClassItem, CourseProgress, ScoreRecord } from "@lango/core";
import { useHostSession } from "../HostSession.tsx";
import { FAMILY } from "../family.ts";

const kept = new Map<string, unknown>();

export function useKept<V>(name: string, load: () => Promise<V>): { data: V | null; error: string; reload: () => void } {
  const { user } = useHostSession();
  const key = (user || FAMILY) && name ? `${user?.id ?? "family"}:${name}` : "";
  // The key goes with the value, so another class's numbers never show for a moment.
  const [state, setState] = useState<{ key: string; data: V | null; error: string }>({ key: "", data: null, error: "" });
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!key) return;
    let live = true;
    load().then(
      (data) => {
        kept.set(key, data);
        if (live) setState({ key, data, error: "" });
      },
      (err) => live && setState({ key, data: (kept.get(key) as V) ?? null, error: String(err?.message || err) })
    );
    return () => {
      live = false;
    };
  }, [key, turn]);
  const reload = useCallback(() => {
    setState((prev) => ({ ...prev, error: "" }));
    setTurn((n) => n + 1);
  }, []);
  const mine = state.key === key ? state : null;
  return { data: mine?.data ?? (key ? ((kept.get(key) as V) ?? null) : null), error: mine?.error ?? "", reload };
}

export function useClasses() {
  const { api } = useHostSession();
  return useKept<ClassItem[]>("classes", () => api.classes());
}

export type ClassData = { courses: CourseProgress[]; scores: ScoreRecord[] };

// One class's courses and saved scores. Either half can fail alone: the courses still show without
// the scores, and the other way round.
export function useClassData(classId: string) {
  const { api } = useHostSession();
  return useKept<ClassData>(classId && `class:${classId}`, async () => {
    const [courses, scores] = await Promise.all([api.classProgress(classId).catch(() => []), api.classScores(classId).catch(() => [])]);
    return { courses, scores };
  }).data;
}

// How far every class got, in one request: class id -> its courses.
export function useAllProgress(classes: ClassItem[] | null) {
  const { api } = useHostSession();
  const ids = (classes || []).map((item) => String(item.id));
  return useKept<Record<string, CourseProgress[]>>(ids.length ? `progress:${ids.join(",")}` : "", () => api.classesProgress(ids).catch(() => ({}))).data;
}
