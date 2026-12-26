// The CMS class progress page and the host's Progress tab must show the same numbers: the sums in
// public/class-progress.js are run against the host's own on the same class.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as host from "../rn/packages/core/src/host/progress.ts";
import { studentName } from "../rn/packages/core/src/host/lobby.ts";

const window = {};
new Function("window", readFileSync(new URL("../public/class-progress.js", import.meta.url), "utf8"))(window);
const cms = window.LangoClassProgress;

const roster = [
  { id: 1, fullName: "5C Student 01" },
  { id: 2, fullName: " Amy Lee " },
  { id: 3, fullName: "陳大文" },
  { id: 4, firstName: "Ben" },
  { fullName: "Ben" },
  {},
];
// A made-up term: ids that match, names that match, guests, a lost room and odd values.
const raw = [];
for (let lesson = 0; lesson < 12; lesson += 1) {
  for (let person = 0; person < 9; person += 1) {
    if ((lesson * 7 + person * 5) % 4 === 0) continue;
    for (let exercise = 0; exercise < 1 + (lesson % 3); exercise += 1) {
      raw.push({
        roomId: lesson === 5 ? "" : `R${lesson}`,
        studentUserId: person < 3 ? person + 1 : `web_${lesson}_${person}`,
        displayName: ["5C Student 01", "Amy", "陳大文", "amy lee", "BEN ", "機靈老虎54", "", "Cat", "Student"][person],
        score: person === 7 ? "oops" : person === 6 ? -20 : (lesson * 131 + person * 57 + exercise * 33) % 900,
        courseId: lesson % 4 === 0 ? null : String(700 + (lesson % 3)),
        exerciseTitle: `Quiz ${exercise}`,
        savedAt: `2026-1${lesson % 3}-${String(10 + lesson).padStart(2, "0")}T0${person}:0${exercise}:00Z`,
      });
    }
  }
}
raw.push({}, { roomId: "R1", studentUserId: 0, score: 5 });
const rawCourses = [
  { courseId: "4", name: "Food", percent: 140.4, status: "odd", totalExercises: "20", completedCount: 3 },
  { courseId: 5, name: "Map", percent: 33.5, status: "in_progress", totalExercises: 12, completedCount: 4, banner: "/x.png", lastSectionTitle: "Two", updatedAt: "2026-12-01" },
  { courseId: 6, name: "Song", percent: 100, status: "completed", totalExercises: 7, completedCount: 7, banner: 3 },
  {},
];

test("the CMS and the host work out the same courses, lessons, attendance and chart", () => {
  const courses = rawCourses.map(host.presentCourseProgress);
  assert.deepEqual(rawCourses.map(cms.presentCourseProgress), courses);
  assert.deepEqual(cms.overallProgress(courses), host.overallProgress(courses));
  assert.deepEqual(cms.overallProgress([]), host.overallProgress([]));

  const scores = raw.map(host.presentScoreRecord);
  assert.deepEqual(raw.map(cms.presentScoreRecord), scores);
  const lessons = host.lessonsFrom(scores);
  assert.equal(lessons.length, 11);
  assert.deepEqual(cms.lessonsFrom(scores), lessons);
  for (const lesson of [...lessons, undefined]) assert.deepEqual(cms.absentFrom(roster, lesson, scores), host.absentFrom(roster, lesson, scores));

  for (const best of [[], [7], [10], [64], [98], [101], [430], [999, 3]]) assert.equal(cms.scoreCeiling(best), host.scoreCeiling(best));
  for (const name of ["5A Student 07", "陳大文", "李明", "Amy Lee Wong", "amy", ""]) assert.equal(cms.studentInitials(name), host.studentInitials(name));
  assert.deepEqual(roster.map(cms.studentName), roster.map(studentName));
});

test("the students marked as missing the last lesson are the host's ones to follow up", () => {
  const scores = raw.map(host.presentScoreRecord);
  const { students } = cms.studentRecords(roster, scores);
  assert.deepEqual(
    students.filter((row) => row.missed > 0).map((row) => row.name),
    host.missedLastLesson(roster, host.lessonsFrom(scores), scores)
  );
});

const score = (roomId, studentUserId, displayName, value, day, exerciseTitle = "Quiz") =>
  cms.presentScoreRecord({ roomId, studentUserId, displayName, score: value, exerciseTitle, savedAt: `2026-12-${day}T10:00:00Z` });

test("guests are kept apart, one line for each name, and no points are lost", () => {
  const list = [{ id: 1, fullName: "Amy" }, { id: 2, fullName: "Ben" }];
  const scores = [
    score("A", "1", "Amy", 80, "01"),
    score("A", "web_1", "陳大文", 50, "01"),
    score("B", "web_2", "陳大文", 70, "08"),
    score("B", "web_3", " ben ", 60, "08"),
    score("B", "web_4", "Tiger", 200, "08"),
  ];
  const { students, guests } = cms.studentRecords(list, scores);
  assert.deepEqual(students.map((row) => [row.name, row.total, row.exercises, row.missed, row.came]), [
    ["Amy", 80, 1, 1, [false, true]],
    ["Ben", 60, 1, 0, [true, false]],
  ]);
  assert.deepEqual(guests.map((row) => [row.name, row.total, row.rooms.size]), [["Tiger", 200, 1], ["陳大文", 120, 2]]);
  // No class list: whoever played is shown as a student, and nobody is marked as missing.
  const open = cms.studentRecords([], scores);
  assert.equal(open.students.length, 4);
  assert.equal(open.guests.length, 0);
  assert.ok(open.students.every((row) => !cms.needsFollowUp(row)));
});

test("a student needs following up after two missed lessons in a row, or with half the class's average", () => {
  const list = ["Amy", "Ben", "Cat", "Dan", "Eve"].map((fullName, index) => ({ id: index + 1, fullName }));
  const scores = [];
  ["01", "08", "15"].forEach((day, lesson) => {
    scores.push(score(`R${lesson}`, "1", "Amy", 100, day), score(`R${lesson}`, "2", "Ben", 20, day));
    if (lesson < 2) scores.push(score(`R${lesson}`, "3", "Cat", 100, day));
    if (lesson < 1) scores.push(score(`R${lesson}`, "4", "Dan", 10, day));
  });
  const { students } = cms.studentRecords(list, scores);
  assert.deepEqual(students.map((row) => [row.name, row.missed, row.low, cms.needsFollowUp(row)]), [
    ["Amy", 0, false, false],
    ["Ben", 0, true, true],
    ["Cat", 1, false, false],
    ["Dan", 2, false, true],
    ["Eve", 3, false, true],
  ]);
  // Before the first lesson nobody is behind.
  assert.ok(cms.studentRecords(list, []).students.every((row) => row.missed === 0 && !cms.needsFollowUp(row)));
});

test("the hardest exercise of a course has the lowest average, and needs another one to compare with", () => {
  const of = (courseId, title, value) => cms.presentScoreRecord({ roomId: "A", studentUserId: "1", courseId, exerciseTitle: title, score: value });
  const scores = [of(7, "Quiz", 90), of(7, "Quiz", 10), of(7, "Match", 40), of(7, "Match", 45), of(8, "Song", 0)];
  assert.equal(cms.hardestExercise(scores, 7), "Match");
  assert.equal(cms.hardestExercise(scores, 8), "");
  assert.equal(cms.hardestExercise([], 7), "");
});

test("a class's last lesson on Home leaves out courses it has not started, which come back dated now", () => {
  const source = readFileSync(new URL("../public/cms-ui-bridge.js", import.meta.url), "utf8");
  const start = source.indexOf("  function summarizeClass(rows)");
  const summarize = new Function(`${source.slice(start, source.indexOf("\n  }\n", start) + 5)}; return summarizeClass;`)();
  const taught = { started: true, status: "in_progress", percent: 40, updatedAt: "2026-12-10T02:00:00.000Z" };
  const untouched = { started: false, status: "not_started", percent: 0, updatedAt: new Date().toISOString() };
  assert.equal(summarize([taught, untouched]).lastHostAt, taught.updatedAt);
  assert.equal(summarize([untouched]).lastHostAt, null);
});
