// An autoclass lesson (public/autoclass.js): one lesson video plus its cues, from
// GET /api/autoclass/lessons/<id>/cues. The video shows each question itself and pauses on it at
// `at`; the big screen sends that question to the phones, waits for the answers, plays on into the
// reveal, then pauses once more at `result.at` for the results page.
import type { CmsExercise } from "../host/api.ts";
import { isAdultLesson } from "./adult.ts";
import type { Line } from "./analysis.ts";

export type CueResult = { at: number; key?: string; wrong?: Record<string, Line[]> };
export type Cue = {
  at: number;
  resumeAt?: number;
  // Phones get a multiple-choice question, view only, from here while Tommy reads it.
  previewAt?: number | null;
  result?: CueResult | false;
  exercise?: CmsExercise;
  poll?: unknown;
  spell?: unknown;
  appliance?: unknown;
  speak?: unknown;
  ask?: unknown;
  // Q&A time (a `qa` scene): { seconds }. The phones show the ask-Tommy hand only while it runs.
  qa?: unknown;
};
export type Lesson = {
  title: string;
  lessonId: string;
  theme?: string;
  visualStyle?: string;
  // The matching lesson in the Lango app, for the phones (live.ts practice page).
  practice?: { url: string; title: string; note: string };
  video: string;
  // The same video with a see-through background (WebM), when the lesson was rendered with one.
  videoAlpha?: string;
  duration?: number;
  cues: Cue[];
  analysis?: Record<string, Line[]>;
  speakAnalysis?: Record<string, Line[]>;
  tutor?: { language?: string; [key: string]: unknown };
};

export type CueKind = "mc" | "poll" | "spell" | "appliance" | "speak" | "ask" | "qa" | "other";

export function cueKind(cue: Cue): CueKind {
  if (cue.poll) return "poll";
  if (cue.spell) return "spell";
  if (cue.appliance) return "appliance";
  if (cue.speak) return "speak";
  if (cue.ask) return "ask";
  if (cue.qa) return "qa";
  return String(cue.exercise?.type || "").toLowerCase().replace(/[_\s-]/g, "") === "mcquiz" ? "mc" : "other";
}

export function lessonCounts(lesson: Lesson): { questions: number; other: number } {
  const questions = lesson.cues.filter((cue) => cueKind(cue) === "mc").length;
  return { questions, other: lesson.cues.length - questions };
}

// The watch screen the phones show between questions.
export function watchExercise(lesson: Lesson | null): CmsExercise {
  return { id: `autoclass-watch-${lesson?.lessonId || "lesson"}` as unknown as number, type: "video", title: lesson?.title || "Watch the big screen", items: [] };
}

// What the big screen does at this point of the video (public/autoclass.js watchForCue).
export type ClassStep =
  | { kind: "none" }
  | { kind: "preview"; cue: Cue }
  | { kind: "result" }
  | { kind: "dropResult" }
  | { kind: "pause"; cue: Cue };

export function classStep({
  time,
  playing,
  cue,
  busy,
  previewing,
  resultAt,
}: {
  time: number;
  playing: boolean;
  cue: Cue | undefined;
  // A question or a results page is holding the class.
  busy: boolean;
  previewing: boolean;
  // When the results of the question just answered are due (cue.result.at), or null.
  resultAt: number | null;
}): ClassStep {
  if (!playing || busy) return { kind: "none" };
  if (resultAt != null) {
    // Long past (the class was moved on): dropped rather than shown late.
    if (time > resultAt + 2) return { kind: "dropResult" };
    if (time >= resultAt) return { kind: "result" };
  }
  if (!cue) return { kind: "none" };
  if (time >= cue.at) return { kind: "pause", cue };
  if (!previewing && cueKind(cue) === "mc" && cue.previewAt != null && time >= cue.previewAt) return { kind: "preview", cue };
  return { kind: "none" };
}

// Lesson media (the video, Tommy's lines) are paths on the server that rendered the lesson.
export function lessonMediaUrl(origin: string, path: string | null | undefined): string {
  const u = String(path || "").trim();
  if (!u) return "";
  return /^(https?:|data:|blob:)/i.test(u) ? u : `${origin.replace(/\/$/, "")}/${u.replace(/^\//, "")}`;
}

// How the students' phones look during the lesson (public/autoclass.js chosenTheme): the teacher's
// choice, else the lesson's own (for example big type for older learners). "standard" is no theme.
export const PHONE_LOOKS = ["", "standard", "mist", "elderly"] as const;
export type PhoneLook = (typeof PHONE_LOOKS)[number];

// A lesson for adult learners has its own look, "workplace", unless the teacher picks another.
export function phonesTheme(choice: string, lessonTheme?: string, lessonId?: string): "" | "mist" | "elderly" | "workplace" {
  if (!choice && isAdultLesson(lessonId)) return "workplace";
  const pick = choice === "standard" ? "" : choice || lessonTheme || "";
  if (pick === "paper-collage") return "mist";
  return pick === "mist" || pick === "elderly" ? pick : "";
}
