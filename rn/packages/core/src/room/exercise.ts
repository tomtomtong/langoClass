// Exercise types as public/exercise-utils.js reads them.

export type Exercise = {
  id?: string | number;
  type?: string;
  title?: string;
  subTitle?: string;
  items: any[];
  sectionTransition?: { id?: string; kind?: string; title?: string };
};

export function normalizeExerciseType(type: unknown): string {
  return String(type || "").toLowerCase().replace(/[_\s-]/g, "");
}

// A CMS exercise or an older session record.
export function exerciseFromSessionRecord(record: any): Exercise | null {
  if (!record) return null;
  if (record.type && (record.items || record.title)) {
    return { id: record.id, type: record.type, title: record.title, subTitle: record.subTitle, items: record.items || [] };
  }
  return { id: record.exercise_id, type: record.type, title: record.title, subTitle: record.subTitle, items: record.data?.items || [] };
}

export type ExerciseKind = "mc" | "fastMc" | "watch" | "buzzin" | "openAnswer" | "other";

export function exerciseKind(exercise: Exercise | null | undefined): ExerciseKind {
  switch (normalizeExerciseType(exercise?.type)) {
    case "mcquiz":
      return "mc";
    case "fastmcquiz":
      return "fastMc";
    case "video":
    case "slides":
      return "watch";
    case "buzzin":
      return "buzzin";
    case "openanswer":
      return "openAnswer";
    default:
      return "other";
  }
}
