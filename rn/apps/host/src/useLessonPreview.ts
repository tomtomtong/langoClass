// The clips the waiting room plays (@lango/core host/preview.ts): of the course chosen for this room,
// or, with none chosen yet, of the one this class would go on with. It never keeps the room waiting:
// what cannot be loaded leaves a title card.
import { useEffect, useState } from "react";
import { autoclassCourse, autoclassPreview, courseKey, coursePreview, courseToContinue, type CourseSummary, type PreviewClip } from "@lango/core";
import { useHostSession } from "./HostSession.tsx";
import { FAMILY } from "./family.ts";

const PATIENCE_MS = 6000;

// from: the course chosen for this room, the one the class did last, or none (the class's own name).
export type LessonPreview = { clips: PreviewClip[]; from: "chosen" | "last" | "none" };

export function previewLabel({ from }: LessonPreview, t: (key: string) => string): string {
  return from === "none" ? "" : t(from === "last" ? "home.continue" : "waiting.preview");
}

export function useLessonPreview(): LessonPreview | null {
  const { api, classItem, course, last } = useHostSession();
  const [preview, setPreview] = useState<LessonPreview | null>(null);
  const classId = classItem?.id;
  const chosen = course ? courseKey(course) : "";
  useEffect(() => {
    if (classId == null && !FAMILY) return;
    let gone = false;
    let lead = course;
    const card = (): PreviewClip[] =>
      lead
        ? [{ kind: "still", url: lead.banner || "", title: lead.name, emojis: lead.emoji ? [lead.emoji] : [] }]
        : [{ kind: "still", url: "", title: classItem?.name || "", emojis: ["👋"] }];
    const show = (clips: PreviewClip[]) => !gone && setPreview({ clips: clips.length ? clips : card(), from: course ? "chosen" : lead ? "last" : "none" });
    // Whatever is slow: the title card is up by then, and the clips take over when they come.
    const timer = setTimeout(() => show(card()), PATIENCE_MS);
    void (async () => {
      if (FAMILY) return lead?.lessonId ? autoclassPreview(lead, await api.publicScript(lead.lessonId)) : card();
      lead ||= await nextCourse();
      if (!lead) return card();
      if (lead.lessonId) return autoclassPreview(lead, await api.autoclassScript(lead.lessonId));
      const [{ sections }, progress] = await Promise.all([api.course(lead.id), api.hostProgress(classId!, lead.id)]);
      return coursePreview(lead, sections, progress);
    })()
      .catch(card)
      .then((clips) => {
        clearTimeout(timer);
        show(clips);
      });
    async function nextCourse(): Promise<CourseSummary | null> {
      const [list, lessons, progress] = await Promise.all([api.courses(classId!), api.autoclassLibrary().catch(() => []), api.classProgress(classId!).catch(() => [])]);
      return courseToContinue([...list, ...lessons.map((lesson) => autoclassCourse(lesson))], progress, last.recent || []);
    }
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [api, classId, chosen]);
  return preview;
}
