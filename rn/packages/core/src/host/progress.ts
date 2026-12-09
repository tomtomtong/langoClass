// The Progress tab (docs/host-tabs-plan.md, Phase 3): how far a class got in each course, its
// recent lessons from the saved scores, and the students to follow up.
import type { ClassStudent } from "./api.ts";
import { studentName } from "./lobby.ts";

// One course's progress for a class (worker/d1-api.js courseProgress).
export type CourseProgress = {
  courseId: number;
  name: string;
  banner: string | null;
  totalExercises: number;
  completedCount: number;
  percent: number;
  lastSectionTitle: string | null;
  updatedAt: string | null;
  status: "completed" | "in_progress" | "not_started";
};

// One saved score: a student's result on one exercise in one room (worker/score-store.js).
export type ScoreRecord = {
  roomId: string;
  studentUserId: string;
  displayName: string;
  score: number;
  courseId: number | null;
  exerciseTitle: string;
  savedAt: string;
};

// A lesson is one room: when it ran, who scored in it, and their average score per exercise.
export type LessonRecord = {
  roomId: string;
  at: string;
  courseId: number | null;
  students: string[];
  exercises: number;
  average: number;
};

export function presentCourseProgress(raw: any): CourseProgress {
  const status = raw?.status === "completed" || raw?.status === "in_progress" ? raw.status : "not_started";
  return {
    courseId: Number(raw?.courseId) || 0,
    name: String(raw?.name || ""),
    banner: typeof raw?.banner === "string" && raw.banner ? raw.banner : null,
    totalExercises: Number(raw?.totalExercises) || 0,
    completedCount: Number(raw?.completedCount) || 0,
    percent: Math.max(0, Math.min(100, Math.round(Number(raw?.percent) || 0))),
    lastSectionTitle: raw?.lastSectionTitle ? String(raw.lastSectionTitle) : null,
    updatedAt: raw?.updatedAt ? String(raw.updatedAt) : null,
    status,
  };
}

export function presentScoreRecord(raw: any): ScoreRecord {
  const courseId = Number(raw?.courseId);
  return {
    roomId: String(raw?.roomId || ""),
    studentUserId: String(raw?.studentUserId ?? ""),
    displayName: String(raw?.displayName || ""),
    score: Math.max(0, Number(raw?.score) || 0),
    courseId: Number.isFinite(courseId) && raw?.courseId != null ? courseId : null,
    exerciseTitle: String(raw?.exerciseTitle || ""),
    savedAt: String(raw?.savedAt || ""),
  };
}

// The class's lessons, newest first. Scores with no room can't be told apart, so they are left out.
export function lessonsFrom(scores: ScoreRecord[]): LessonRecord[] {
  const rooms = new Map<string, ScoreRecord[]>();
  for (const record of scores) {
    if (!record.roomId) continue;
    const list = rooms.get(record.roomId) || [];
    list.push(record);
    rooms.set(record.roomId, list);
  }
  return [...rooms.entries()]
    .map(([roomId, records]) => {
      const at = records.reduce((first, record) => (record.savedAt && (!first || record.savedAt < first) ? record.savedAt : first), "");
      const students = [...new Set(records.map((record) => record.studentUserId))];
      const exercises = new Set(records.map((record) => record.exerciseTitle)).size;
      const total = records.reduce((sum, record) => sum + record.score, 0);
      const courseId = records.find((record) => record.courseId != null)?.courseId ?? null;
      return { roomId, at, courseId, students, exercises, average: Math.round(total / records.length) };
    })
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
}

// The students on the class list who have no score in the last lesson: the ones to follow up.
// A student is matched by id, else by name (older scores have no id that matches the list).
export function missedLastLesson(roster: ClassStudent[], lessons: LessonRecord[], scores: ScoreRecord[]): string[] {
  const last = lessons[0];
  if (!last) return [];
  const here = new Set(last.students);
  const namesHere = new Set(scores.filter((record) => record.roomId === last.roomId).map((record) => record.displayName.trim().toLowerCase()));
  return roster
    .filter((student) => {
      const id = student.id != null ? String(student.id) : "";
      if (id && here.has(id)) return false;
      return !namesHere.has(studentName(student).trim().toLowerCase());
    })
    .map(studentName);
}
