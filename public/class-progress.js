// How a class is doing, worked out from its courses, class list and saved scores, for the CMS class
// progress page (cms-class-progress.js). The CMS is plain script, so the host's own sums
// (rn/packages/core/src/host/progress.ts) are repeated here; worker/class-progress.test.js runs
// both on the same data, so the two pages cannot show different numbers.
(function (root) {
  const nameKey = (name) => String(name || "").trim().toLowerCase();

  function studentName(student) {
    return String(student?.fullName || student?.firstName || "Student").trim() || "Student";
  }

  function presentCourseProgress(raw) {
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

  function presentScoreRecord(raw) {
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

  // A lesson is one room, newest first. Scores with no room can't be told apart: left out.
  function lessonsFrom(scores) {
    const rooms = new Map();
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
  function overallProgress(courses) {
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
  function scoreCeiling(values) {
    const best = Math.max(0, ...values);
    if (best <= 10) return 10;
    const unit = 10 ** Math.floor(Math.log10(best));
    return [1, 2, 4, 5, 8, 10].map((step) => step * unit).find((top) => top >= best) || best;
  }

  // The students on the class list with no score in a lesson, as their places on the list.
  // A student is matched by id, else by name (older scores have no id that matches the list).
  function absentFrom(roster, lesson, scores) {
    const absent = new Set();
    if (!lesson) return absent;
    const here = new Set(lesson.students);
    const namesHere = new Set(scores.filter((record) => record.roomId === lesson.roomId).map((record) => nameKey(record.displayName)));
    roster.forEach((student, index) => {
      const id = student.id != null ? String(student.id) : "";
      if ((id && here.has(id)) || namesHere.has(nameKey(studentName(student)))) return;
      absent.add(index);
    });
    return absent;
  }

  // What a student's round badge says: the number of "5A Student 07", the last two letters of a
  // Chinese name, or the initials of any other.
  function studentInitials(name) {
    const text = name.trim();
    const number = text.match(/(\d{1,2})$/);
    if (number) return number[1];
    if (/^[\u3400-\u9fff]+$/.test(text)) return text.slice(-2);
    const words = text.split(/\s+/).filter(Boolean);
    const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
    return letters.map((word) => [...word][0].toUpperCase()).join("") || "?";
  }

  // ---- Only on the CMS page: one line per student, and the guests apart ----

  // The exercise of a course with the lowest average, once there are two to compare.
  function hardestExercise(scores, courseId) {
    const byTitle = new Map();
    for (const record of scores) {
      if (record.courseId !== courseId || !record.exerciseTitle) continue;
      const entry = byTitle.get(record.exerciseTitle) || { title: record.exerciseTitle, total: 0, count: 0 };
      entry.total += record.score;
      entry.count += 1;
      byTitle.set(record.exerciseTitle, entry);
    }
    if (byTitle.size < 2) return "";
    return [...byTitle.values()].reduce((low, entry) => (entry.total / entry.count < low.total / low.count ? entry : low)).title;
  }

  // To follow up: missed this many lessons in a row, or an average under this share of the class's.
  const MISSED_IN_A_ROW = 2;
  const LOW_SHARE = 0.5;
  // Fewer exercises than this say too little about a student's scores.
  const LOW_MIN_EXERCISES = 3;

  // Every student on the class list with their points and lessons, and the people who joined under a
  // name that is not on it. A list that did not load is empty: then everyone who played is a student.
  function studentRecords(roster, scores, lessons = lessonsFrom(scores)) {
    const byId = new Map();
    const byName = new Map();
    roster.forEach((student, index) => {
      if (student.id != null) byId.set(String(student.id), index);
      const key = nameKey(studentName(student));
      byName.set(key, [...(byName.get(key) || []), index]);
    });
    const blank = (name) => ({ name, total: 0, exercises: 0, last: "", rooms: new Set() });
    const add = (row, record) => {
      row.total += record.score;
      row.exercises += 1;
      if (record.savedAt > row.last) row.last = record.savedAt;
      if (record.roomId) row.rooms.add(record.roomId);
    };
    const students = roster.map((student) => blank(studentName(student)));
    const others = new Map();
    for (const record of scores) {
      const key = nameKey(record.displayName);
      // Two students with one name: the points can't be told apart, so they go to the first.
      const index = byId.get(record.studentUserId) ?? byName.get(key)?.[0];
      if (index != null) {
        add(students[index], record);
        continue;
      }
      // A guest has a new id every time, so the name is what stays.
      const other = others.get(key || record.studentUserId) || blank(record.displayName.trim() || `#${record.studentUserId}`);
      add(other, record);
      others.set(key || record.studentUserId, other);
    }
    const guests = [...others.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
    if (!roster.length) return { students: guests.map((row) => ({ ...row, missed: 0, average: averageOf(row), low: false })), guests: [] };

    const absences = lessons.map((lesson) => absentFrom(roster, lesson, scores));
    const played = students.filter((row) => row.exercises > 0);
    const total = played.reduce((sum, row) => sum + row.total, 0);
    const classAverage = total / Math.max(1, played.reduce((sum, row) => sum + row.exercises, 0));
    return {
      guests,
      students: students.map((row, index) => {
        const came = absences.findIndex((absent) => !absent.has(index));
        const average = averageOf(row);
        return {
          ...row,
          // Lessons missed in a row, counting back from the last one.
          missed: came < 0 ? absences.length : came,
          // Whether the student came, lesson by lesson, newest first.
          came: absences.map((absent) => !absent.has(index)),
          average,
          low: row.exercises >= LOW_MIN_EXERCISES && average < classAverage * LOW_SHARE,
        };
      }),
    };
  }

  function averageOf(row) {
    return row.exercises ? Math.round(row.total / row.exercises) : 0;
  }

  function needsFollowUp(row) {
    return row.missed >= MISSED_IN_A_ROW || row.low;
  }

  root.LangoClassProgress = {
    studentName,
    presentCourseProgress,
    presentScoreRecord,
    lessonsFrom,
    overallProgress,
    scoreCeiling,
    absentFrom,
    studentInitials,
    hardestExercise,
    studentRecords,
    needsFollowUp,
  };
})(typeof window === "undefined" ? globalThis : window);
