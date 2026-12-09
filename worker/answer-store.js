// What students said to an autoclass open question, kept in D1 (migrations/0008_autoclass_answers.sql)
// so a teacher can read it after class. A room queues one record per answer (room-answers.js) and its
// Durable Object saves them here; INSERT OR IGNORE makes a retried save harmless.
const TEXT_MAX = 600;

export async function saveAnswers(db, records, savedAt = new Date().toISOString()) {
  const rows = (Array.isArray(records) ? records : []).filter((item) => item?.key && item.teacherId != null && item.teacherId !== "");
  if (!rows.length) return { saved: 0 };
  const insert = db.prepare(
    "INSERT OR IGNORE INTO autoclass_answers (answer_key, teacher_id, class_id, room_id, exercise_id, lesson_title, question, student_id, display_name, body, answered_at, saved_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );
  const results = await db.batch(
    rows.map((item) =>
      insert.bind(
        String(item.key),
        String(item.teacherId),
        item.classId == null ? null : String(item.classId),
        String(item.roomId || ""),
        String(item.exerciseId || ""),
        String(item.lessonTitle || "").slice(0, 160),
        String(item.question || "").slice(0, 300),
        String(item.studentId || ""),
        String(item.displayName || "").slice(0, 80),
        String(item.text || "").slice(0, TEXT_MAX),
        Number(item.at) || 0,
        savedAt
      )
    )
  );
  return { saved: results.reduce((sum, result) => sum + (Number(result?.meta?.changes) || 0), 0) };
}

// A teacher's answers, newest first, optionally for one question (exerciseId) of one lesson.
export async function readAnswers(db, teacherId, { exerciseId = "", limit = 500 } = {}) {
  const max = Math.min(2000, Math.max(1, Number(limit) || 500));
  let rows;
  try {
    const stmt = exerciseId
      ? db.prepare("SELECT * FROM autoclass_answers WHERE teacher_id = ? AND exercise_id = ? ORDER BY answered_at DESC LIMIT ?").bind(String(teacherId), String(exerciseId), max)
      : db.prepare("SELECT * FROM autoclass_answers WHERE teacher_id = ? ORDER BY answered_at DESC LIMIT ?").bind(String(teacherId), max);
    ({ results: rows } = await stmt.all());
  } catch (error) {
    if (/no such table/i.test(error instanceof Error ? error.message : String(error))) return [];
    throw error;
  }
  return (rows || []).map((row) => ({
    id: row.answer_key,
    roomId: row.room_id,
    exerciseId: row.exercise_id,
    lessonTitle: row.lesson_title,
    question: row.question,
    studentId: row.student_id,
    name: row.display_name,
    text: row.body,
    at: row.answered_at,
  }));
}
