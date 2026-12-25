// Score batches a room queues for D1. Points follow server.js: quiz points as
// earned, 200 for a video, 300 for a buzz-in answer. The Durable Object
// writes queued batches and removes them once D1 has them.
import { studentKeys } from "./classes.js";

const VIDEO_POINTS = 200;
const BUZZIN_POINTS = 300;
// Everyone Answers marks every student, so points follow the verdict.
const OPEN_ANSWER_POINTS = { correct: 300, partial: 150 };

export function exerciseKind(exercise) {
  const type = String(exercise?.type || "").toLowerCase().replace(/[_\s-]/g, "");
  if (type === "mcquiz" || type === "fastmcquiz") return "quiz";
  if (type === "video") return "video";
  if (type === "buzzin") return "buzzin";
  if (type === "openanswer") return "openanswer";
  if (type === "spellrace") return "spellrace";
  return "";
}

// Quiz points earned so far. A game is queued once, so a natural finish
// followed by end_room_exercise saves it a single time.
export function queueQuizScores(state, now) {
  const game = state?.game;
  if (!game || game.scoresQueued) return false;
  game.scoresQueued = true;
  const scores = (game.players || [])
    .filter((player) => !game.isRoomGame || player.participated)
    .map((player) => ({
      studentUserId: player.id,
      displayName: displayNameOf(state, player.id, player.name),
      score: player.score,
      result: { correct: player.correctAnswers || 0 },
    }));
  const exercise = game.exercise || state.session.exercise;
  const rewardType = game.fastMode ? "fastmcquiz" : "mcquiz";
  return queue(state, batchOf(state, exercise, game.courseId, scores, "mcquiz", rewardType), now);
}

export function queueVideoScores(state, exercise, now) {
  if (exerciseKind(exercise) !== "video") return false;
  const scores = (state.session.participants || []).map((participant) => ({
    studentUserId: participant.userId,
    displayName: participant.displayName || "Student",
    score: VIDEO_POINTS,
    result: { finished: true },
  }));
  return queue(state, batchOf(state, exercise, state.session.courseId, scores, "video", "video"), now);
}

// Everyone in the room, 300 for each student who buzzed in or was drawn.
function buzzScoresOf(state) {
  const awarded = new Map(state.session.buzzinAwardedPlayers || []);
  const winner = state.buzz?.buzzes?.[0];
  if (winner) awarded.set(winner.playerId, winner.displayName || "Student");
  const scores = (state.session.participants || []).map((participant) => ({
    studentUserId: participant.userId,
    displayName: participant.displayName || "Student",
    score: awarded.has(participant.userId) ? BUZZIN_POINTS : 0,
    result: { won: awarded.has(participant.userId) },
  }));
  for (const [playerId, displayName] of awarded) {
    if (!scores.some((entry) => entry.studentUserId === playerId)) {
      scores.push({ studentUserId: playerId, displayName: displayName || "Student", score: BUZZIN_POINTS, result: { won: true } });
    }
  }
  return scores;
}

// This exercise's points for the wrap-up screen, as server.js
// getBuzzinExerciseLeaderboard. Read it before queueBuzzScores clears them.
export function buzzLeaderboard(state, exercise) {
  if (exerciseKind(exercise) !== "buzzin") return null;
  return boardOf(buzzScoresOf(state));
}

function boardOf(scores) {
  return scores
    .map((entry) => ({ id: entry.studentUserId, name: entry.displayName, score: entry.score }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

export function queueBuzzScores(state, exercise, now) {
  if (exerciseKind(exercise) !== "buzzin") return false;
  const scores = buzzScoresOf(state);
  state.session.buzzinExerciseId = null;
  state.session.buzzinAwardedPlayers = [];
  return queue(state, batchOf(state, exercise, state.session.courseId, scores, "buzzin", "buzzin"), now);
}

export function openAnswerPoints(verdict) {
  if (verdict === "correct") return OPEN_ANSWER_POINTS.correct;
  if (verdict === "partial") return OPEN_ANSWER_POINTS.partial;
  return 0;
}

// Points add up per student across the exercise's questions.
export function awardOpenAnswer(state, playerId, displayName, points) {
  if (!state.session.openAnswerPoints || typeof state.session.openAnswerPoints !== "object") {
    state.session.openAnswerPoints = {};
  }
  const entry = state.session.openAnswerPoints[playerId] || { name: displayName || "Student", points: 0 };
  entry.points += points;
  // Counted for the wallet reward (worker/reward-grants.js): a partly right answer earns half.
  if (points === OPEN_ANSWER_POINTS.correct) entry.correct = (entry.correct || 0) + 1;
  else if (points === OPEN_ANSWER_POINTS.partial) entry.partial = (entry.partial || 0) + 1;
  if (displayName) entry.name = displayName;
  state.session.openAnswerPoints[playerId] = entry;
}

// Everyone in the room, with the points their answers earned.
function openScoresOf(state) {
  const earned = state.session.openAnswerPoints || {};
  const scores = (state.session.participants || []).map((participant) => ({
    studentUserId: participant.userId,
    displayName: participant.displayName || "Student",
    score: earned[participant.userId]?.points || 0,
    result: openResultOf(earned[participant.userId]),
  }));
  for (const [playerId, entry] of Object.entries(earned)) {
    if (!scores.some((item) => item.studentUserId === playerId)) {
      scores.push({ studentUserId: playerId, displayName: entry.name || "Student", score: entry.points, result: openResultOf(entry) });
    }
  }
  return scores;
}

// This exercise's points for the wrap-up screen; none for practice, which saves nothing. Read it
// before queueOpenAnswerScores clears them.
export function openAnswerLeaderboard(state, exercise) {
  if (exerciseKind(exercise) !== "openanswer" || isPractice(state, exercise)) return null;
  return boardOf(openScoresOf(state));
}

export function queueOpenAnswerScores(state, exercise, now) {
  if (exerciseKind(exercise) !== "openanswer") return false;
  // Practice (autoclass "say it with me") and autoclass questions save nothing, not even zeros.
  if (isPractice(state, exercise)) {
    state.session.openAnswerExerciseId = null;
    state.session.openAnswerPoints = {};
    return false;
  }
  const scores = openScoresOf(state);
  state.session.openAnswerExerciseId = null;
  state.session.openAnswerPoints = {};
  return queue(state, batchOf(state, exercise, state.session.courseId, scores, "openanswer", "openanswer"), now);
}

function openResultOf(entry) {
  return { correct: entry?.correct || 0, partial: entry?.partial || 0 };
}

// Practice and autoclass questions (the autoclass page's open questions) save no scores.
function isPractice(state, exercise) {
  const current = state.session.exercise;
  const unscored = (e) => e?.practice === true || e?.autoclass === true;
  return unscored(exercise) || (unscored(current) && sameId(current.id, exercise?.id));
}

// Points already earned when a room stops without end_room_exercise: the next
// exercise starts, the host does not come back, or the session ends. Videos
// are left out, as on Node, because nobody confirmed the video finished.
export function queueOpenScores(state, now) {
  if (!state?.session) return false;
  const quiz = queueQuizScores(state, now);
  const exercise = state.session.exercise;
  const buzz = state.session.buzzinExerciseId != null && sameId(state.session.buzzinExerciseId, exercise?.id)
    ? queueBuzzScores(state, exercise, now)
    : false;
  const open = state.session.openAnswerExerciseId != null && sameId(state.session.openAnswerExerciseId, exercise?.id)
    ? queueOpenAnswerScores(state, exercise, now)
    : false;
  const spell = queueSpellScores(state, now);
  return quiz || buzz || open || spell;
}

// A spelling race's points (worker/room-spell.js), once per race: everyone in the room, with the
// points each right word earned. Practice and autoclass-only races save nothing.
export function queueSpellScores(state, now) {
  const race = state?.session?.spell;
  if (!race || race.scoresQueued) return false;
  race.scoresQueued = true;
  const current = state.session.exercise;
  const exercise = current && sameId(current.id, race.exerciseId)
    ? current
    : { id: race.exerciseId, type: "spellrace", title: race.title };
  if (exercise.practice === true) return false;
  const scores = (state.session.participants || []).map((participant) => ({
    studentUserId: participant.userId,
    displayName: participant.displayName || "Student",
    score: race.players[participant.userId]?.points || 0,
    result: { correct: race.players[participant.userId]?.solved?.length || 0 },
  }));
  for (const [playerId, entry] of Object.entries(race.players)) {
    if (!scores.some((item) => item.studentUserId === playerId)) {
      scores.push({ studentUserId: playerId, displayName: entry.name || "Student", score: entry.points, result: { correct: entry.solved?.length || 0 } });
    }
  }
  return queue(state, batchOf(state, exercise, state.session.courseId, scores, "spellrace", "spellrace"), now);
}

export function awardBuzz(state, playerId, displayName) {
  const awarded = (state.session.buzzinAwardedPlayers || []).filter(([id]) => id !== playerId);
  awarded.push([playerId, displayName || "Student"]);
  state.session.buzzinAwardedPlayers = awarded;
}

function batchOf(state, exercise, courseId, scores, fallbackType, rewardType) {
  const session = state.session;
  if (session.teacherId == null || session.teacherId === "" || session.classId == null || !exercise?.id) return null;
  return {
    teacherId: session.teacherId,
    classId: session.classId,
    courseId: courseId ?? session.courseId ?? null,
    exerciseId: exercise.id,
    exerciseTitle: exercise.title || exercise.subTitle || "",
    exerciseType: exercise.type || fallbackType,
    roomId: session.roomId,
    // For the wallet reward (worker/reward-grants.js): the rate group's exercise type, and the
    // wallet id (the CMS user id) of each scored student on the class list the host brought in.
    rewardType,
    // Room ids are claimed again once a room closes, so the reward key also names this session.
    rewardRoomId: `${session.roomId}-${Number(session.createdAt || 0).toString(36)}`,
    rewardIds: walletIdsOf(session.studentList, scores),
    scores,
  };
}

// A phone joins with the id it was given: the Lango 3.0 app sends the school student code
// (student_id) before the CMS user id, a lookup link the user id, so a student is found on the class
// list by any of their keys (as room-index.js finds their room). The wallet takes the CMS user id,
// which is the class list's `id`. { [the id the phone joined with]: CMS user id }
function walletIdsOf(studentList, scores) {
  const byKey = new Map();
  for (const student of studentList || []) {
    if (student?.id == null) continue;
    for (const key of studentKeys(student)) if (!byKey.has(key)) byKey.set(key, String(student.id));
  }
  const ids = {};
  for (const entry of scores) {
    const joined = String(entry.studentUserId ?? "");
    const wallet = byKey.get(joined.trim().toLowerCase());
    if (joined && wallet) ids[joined] = wallet;
  }
  return ids;
}

// A new round of play: the host picks or starts an exercise, starts a quiz game or a spelling race.
// A batch queued in a later round of the same exercise is a new run of it, and a run is rewarded
// again (design decision 4); a second batch in the same round (an exercise ended twice) is not.
export function startRewardRound(state) {
  if (!state?.session) return;
  state.rewardRound = (state.rewardRound || 0) + 1;
}

function runOf(state, exerciseId) {
  if (!state.rewardRuns || typeof state.rewardRuns !== "object") state.rewardRuns = {};
  const round = state.rewardRound || 0;
  const key = String(exerciseId);
  const last = state.rewardRuns[key];
  if (last && last.round === round) return last.run;
  const run = (last?.run || 0) + 1;
  state.rewardRuns[key] = { round, run };
  return run;
}

function queue(state, batch, now) {
  if (!batch || !batch.scores.length) return false;
  // A no-login room (public-autoclass-room.js) has no teacher or class to save scores to.
  if (state.publicRoom) return false;
  batch.run = runOf(state, batch.exerciseId);
  if (!Array.isArray(state.pendingScores)) state.pendingScores = [];
  state.pendingScores.push({ id: `${batch.exerciseId}:${batch.exerciseType}:${now}:${state.pendingScores.length}`, ...batch });
  return true;
}

function displayNameOf(state, playerId, fallback) {
  const participant = (state.session.participants || []).find((item) => item.userId === playerId);
  const student = (state.session.studentList || []).find((item) => String(item.id) === String(playerId));
  return participant?.displayName || fallback || student?.fullName || "Student";
}

function sameId(left, right) {
  return String(left) === String(right);
}
