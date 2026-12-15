// A "say it with me" go in an autoclass lesson (a scripted role-play line, a read-aloud sentence) is
// queued with its pronunciation score as it comes in, and saved to D1 by the room (practice-store.js),
// so the class can be looked at afterwards. Only autoclass rooms with a teacher, as for open answers
// (room-answers.js). The phone never shows the number while the class runs; this is for the teacher.
export function queuePracticeRecord(state, round, entry) {
  const session = state?.session;
  const exercise = session?.exercise;
  if (!exercise?.autoclass || session.teacherId == null || session.teacherId === "") return false;
  if (!Array.isArray(state.pendingPractice)) state.pendingPractice = [];
  const title = String(exercise.title || "");
  state.pendingPractice.push({
    key: `${session.roomId}:${round.roundId}:${entry.playerId}`,
    teacherId: session.teacherId,
    classId: session.classId ?? null,
    roomId: session.roomId,
    exerciseId: String(exercise.id || ""),
    lessonTitle: title.includes(" · ") ? title.split(" · ")[0] : title,
    sentence: round.correctAnswer || round.topic || "",
    studentId: String(entry.playerId),
    displayName: entry.displayName || "Student",
    heard: entry.text || "",
    score: entry.practiceScore ?? null,
    detail: entry.practiceDetail ?? null,
    at: entry.at,
  });
  return true;
}
