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

// How far a class got over the courses it has started; a course nobody opened yet is not behind.
export type OverallProgress = { done: number; total: number; percent: number; started: number; completed: number };
export function overallProgress(courses: CourseProgress[]): OverallProgress {
  const started = courses.filter((course) => course.status !== "not_started");
  const done = started.reduce((sum, course) => sum + course.completedCount, 0);
  const total = started.reduce((sum, course) => sum + course.totalExercises, 0);
  return {
    done,
    total,
    percent: total ? Math.min(100, Math.round((done / total) * 100)) : 0,
    started: started.length,
    completed: started.filter((course) => course.status === "completed").length,
  };
}

// The top of the score chart: a round number just above the best lesson, never under 10.
export function scoreCeiling(values: number[]): number {
  const best = Math.max(0, ...values);
  if (best <= 10) return 10;
  const unit = 10 ** Math.floor(Math.log10(best));
  return [1, 2, 4, 5, 8, 10].map((step) => step * unit).find((top) => top >= best) || best;
}

// The students on the class list who have no score in a lesson, as their places on the list.
// A student is matched by id, else by name (older scores have no id that matches the list).
export function absentFrom(roster: ClassStudent[], lesson: LessonRecord | undefined, scores: ScoreRecord[]): Set<number> {
  const absent = new Set<number>();
  if (!lesson) return absent;
  const here = new Set(lesson.students);
  const namesHere = new Set(scores.filter((record) => record.roomId === lesson.roomId).map((record) => record.displayName.trim().toLowerCase()));
  roster.forEach((student, index) => {
    const id = student.id != null ? String(student.id) : "";
    if ((id && here.has(id)) || namesHere.has(studentName(student).trim().toLowerCase())) return;
    absent.add(index);
  });
  return absent;
}

// The students to follow up: the ones who missed the last lesson.
export function missedLastLesson(roster: ClassStudent[], lessons: LessonRecord[], scores: ScoreRecord[]): string[] {
  const absent = absentFrom(roster, lessons[0], scores);
  return roster.filter((_, index) => absent.has(index)).map(studentName);
}

// What a student's round badge says: the number of "5A Student 07", the last two letters of a
// Chinese name, or the initials of any other.
export function studentInitials(name: string): string {
  const text = name.trim();
  const number = text.match(/(\d{1,2})$/);
  if (number) return number[1]!;
  if (/^[\u3400-\u9fff]+$/.test(text)) return text.slice(-2);
  const words = text.split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0]!, words[words.length - 1]!] : words;
  return letters.map((word) => [...word][0]!.toUpperCase()).join("") || "?";
}

// Each student's badge colour comes from their name (the old page's public/host.js waitingAvatarHue),
// so the round face in the waiting room and the one on the student's own phone are the same colour.
export function studentHue(name: string): number {
  let hash = 0;
  for (const character of name) hash = (hash * 31 + (character.codePointAt(0) || 0)) % 360;
  return hash;
}
