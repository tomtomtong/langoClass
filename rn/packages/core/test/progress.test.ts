import { test } from "node:test";
import assert from "node:assert/strict";
import { lessonsFrom, missedLastLesson, presentCourseProgress, presentScoreRecord } from "../src/host/progress.ts";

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
