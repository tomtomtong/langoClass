import { test } from "node:test";
import assert from "node:assert/strict";
import { absentFrom, lessonsFrom, missedLastLesson, overallProgress, presentCourseProgress, presentScoreRecord, scoreCeiling, studentInitials } from "../src/host/progress.ts";

const score = (roomId: string, studentUserId: string, displayName: string, value: number, savedAt: string, exerciseTitle = "Quiz") =>
  presentScoreRecord({ roomId, studentUserId, displayName, score: value, savedAt, exerciseTitle, courseId: 7 });

test("a lesson is one room, newest first, with who scored and the average", () => {
  const lessons = lessonsFrom([
    score("A", "1", "Amy", 80, "2026-12-01T10:05:00Z"),
    score("A", "2", "Ben", 60, "2026-12-01T10:00:00Z"),
    score("A", "1", "Amy", 100, "2026-12-01T10:10:00Z", "Match"),
    score("B", "1", "Amy", 50, "2026-12-08T10:00:00Z"),
    score("", "3", "Cat", 90, "2026-12-09T10:00:00Z"),
  ]);
  assert.deepEqual(
    lessons.map((lesson) => [lesson.roomId, lesson.at, lesson.students, lesson.exercises, lesson.average]),
    [
      ["B", "2026-12-08T10:00:00Z", ["1"], 1, 50],
      ["A", "2026-12-01T10:00:00Z", ["1", "2"], 2, 80],
    ]
  );
});

test("the students to follow up are the ones on the list with no score in the last lesson", () => {
  const scores = [score("A", "1", "Amy", 80, "2026-12-01T10:00:00Z"), score("B", "1", "Amy", 50, "2026-12-08T10:00:00Z"), score("B", "x9", "Ben Lee", 70, "2026-12-08T10:01:00Z")];
  const roster = [{ id: 1, fullName: "Amy" }, { id: 2, fullName: "Ben Lee" }, { id: 3, fullName: "Cat" }];
  // Ben's score has another id, but his name matches the list.
  assert.deepEqual(missedLastLesson(roster, lessonsFrom(scores), scores), ["Cat"]);
  assert.deepEqual(missedLastLesson(roster, [], []), []);
});

test("course progress keeps the percent in 0..100 and an unknown status as not started", () => {
  const course = presentCourseProgress({ courseId: "4", name: "Food", percent: 140, status: "odd" });
  assert.equal(course.courseId, 4);
  assert.equal(course.percent, 100);
  assert.equal(course.status, "not_started");
});

test("the overall progress counts only the courses a class has started", () => {
  const course = (status: string, completedCount: number, totalExercises: number) => presentCourseProgress({ status, completedCount, totalExercises });
  assert.deepEqual(overallProgress([course("in_progress", 5, 20), course("completed", 10, 10), course("not_started", 0, 70)]), { done: 15, total: 30, percent: 50, started: 2, completed: 1 });
  assert.equal(overallProgress([]).percent, 0);
});

test("the score chart ends on a round number above the best lesson", () => {
  assert.deepEqual([[], [7], [64], [98], [101], [430]].map(scoreCeiling), [10, 10, 80, 100, 200, 500]);
});

test("two students with the same name are both marked, by their place on the list", () => {
  const scores = [score("A", "1", "Amy", 80, "2026-12-01T10:00:00Z")];
  const roster = [{ id: 1, fullName: "Amy" }, { id: 2, fullName: "Ben" }, { id: 3, fullName: "Ben" }];
  assert.deepEqual([...absentFrom(roster, lessonsFrom(scores)[0], scores)], [1, 2]);
  assert.equal(absentFrom(roster, undefined, []).size, 0);
});

test("a student's badge", () => {
  assert.deepEqual(["5A Student 07", "陳大文", "李明", "Amy Lee Wong", "amy", ""].map(studentInitials), ["07", "大文", "李明", "AW", "A", "?"]);
});
