// An autoclass open question's answers (a memory, an opinion, feedback on the class) are queued as
// they come in and saved to D1 by the room (answer-store.js), so a teacher can read them after the
// class. A free-flow role-play turn (one picked student answers the character) counts too: the character's
// line is the question. Not warm-ups or "say it with me" practice, and not questions with a right answer
// (those are marked, not shared).
export function queueAnswerRecord(state, round, entry) {
  const session = state?.session;
  const exercise = session?.exercise;
  if (!exercise?.autoclass || round.practice || round.warmup || round.correctAnswer) return false;
  const text = String(entry?.text || "").trim();
  if (!text || session.teacherId == null || session.teacherId === "") return false;
  if (!Array.isArray(state.pendingAnswers)) state.pendingAnswers = [];
  const title = String(exercise.title || "");
  state.pendingAnswers.push({
    key: `${session.roomId}:${round.roundId}:${entry.playerId}`,
    teacherId: session.teacherId,
    classId: session.classId ?? null,
    roomId: session.roomId,
    exerciseId: String(exercise.id || ""),
    lessonTitle: title.includes(" · ") ? title.split(" · ")[0] : title,
    question: (round.target ? "角色扮演 · " : "") + (round.topic || ""),
    studentId: String(entry.playerId),
    displayName: entry.displayName || "Student",
    text,
    at: entry.at,
  });
  return true;
}
