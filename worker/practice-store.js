// What students said in autoclass "say it with me" goes, with Suntone's score, kept in D1
// (migrations/0009_autoclass_practice.sql). A room queues one record per go (room-practice.js) and its
// Durable Object saves them here; INSERT OR IGNORE makes a retried save harmless.
export async function savePractice(db, records, savedAt = new Date().toISOString()) {
  const rows = (Array.isArray(records) ? records : []).filter((item) => item?.key && item.teacherId != null && item.teacherId !== "");
  if (!rows.length) return { saved: 0 };
  const insert = db.prepare(
    "INSERT OR IGNORE INTO autoclass_practice (practice_key, teacher_id, class_id, room_id, exercise_id, lesson_title, sentence, student_id, display_name, heard, score, detail, practiced_at, saved_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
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
        String(item.sentence || "").slice(0, 300),
        String(item.studentId || ""),
        String(item.displayName || "").slice(0, 80),
        String(item.heard || "").slice(0, 500),
        item.score == null ? null : Math.round(Number(item.score)),
        item.detail ? JSON.stringify(item.detail).slice(0, 600) : null,
        Number(item.at) || 0,
        savedAt
      )
    )
  );
  return { saved: results.reduce((sum, result) => sum + (Number(result?.meta?.changes) || 0), 0) };
}
