// Lango 3.0 wallet rewards (XP and corn) for a room exercise, as docs/rewards-integration-design.md
// sets out. Class points (score_records) stay as they are; this works out what each student's
// wallet gets, at the rates the 3.0 results Worker reports (GET /api/platform/rewards/rates), and
// keeps one reward_grants row per room + exercise + run + student (migrations/0007_reward_grants.sql).
//
// Calling the platform API and showing "+N corn" on the phones come later (design §10 steps 3–4).

// Class exercise type -> 3.0 rate group (design §4). Open answer counts as a spoken sentence
// (decision 1); a spelling race as typed words (pending decision 10).
const RATE_GROUPS = {
  mcquiz: "MC",
  fastmcquiz: "LIGHTNING",
  video: "VIDEO",
  buzzin: "SENT",
  openanswer: "SENT",
  spellrace: "TYPED",
};

// The 3.0 rate names for each group (shared/rewardRules.ts REWARD_RATES): SENT is PRON_SENT.
const RATE_NAMES = {
  MC: "MC",
  LIGHTNING: "LIGHTNING",
  VIDEO: "VIDEO",
  SENT: "PRON_SENT",
  TYPED: "TYPED",
};

// Lango 3.0's rules for student ids and idempotency keys (REWARDS_API.md).
const STUDENT_ID = /^\S{1,128}$/;
const KEY = /^[A-Za-z0-9._:-]{1,128}$/;

export function exerciseTypeOf(value) {
  return String(value || "").toLowerCase().replace(/[_\s-]/g, "");
}

export function rateGroupOf(exerciseType) {
  return RATE_GROUPS[exerciseTypeOf(exerciseType)] || null;
}

// How many times the rate applies for one student's result:
//   quiz      { correct }            each question right the first time
//   video     { finished }           1 for watching it to the end
//   buzzin    { won }                1 for the student who buzzed in or was drawn, else 0
//   openanswer { correct, partial }  1 for each right answer, a half for each partly right one
//   spellrace { correct }            each word spelt right
export function unitsOf(exerciseType, result = {}) {
  const count = (value) => (Number.isInteger(value) && value > 0 ? value : 0);
  switch (exerciseTypeOf(exerciseType)) {
    case "mcquiz":
    case "fastmcquiz":
    case "spellrace":
      return count(result.correct);
    case "video":
      return result.finished === true ? 1 : 0;
    case "buzzin":
      return result.won === true ? 1 : 0;
    case "openanswer":
      return count(result.correct) + count(result.partial) / 2;
    default:
      return 0;
  }
}

// The rates endpoint's `rates`, checked: null when a group's numbers are missing, so nothing is
// granted from made-up numbers (design §6).
export function ratesFor(rates, rateGroup) {
  const name = RATE_NAMES[rateGroup];
  if (!name || !rates || typeof rates !== "object") return null;
  const xp = rates[`XP_${name}`];
  const corn = rates[`CORN_${name}`];
  if (!Number.isFinite(xp) || !Number.isFinite(corn) || xp < 0 || corn < 0) return null;
  return { xp, corn };
}

// XP and corn for `units` at a group's rates. A redo earns half the XP, rounded, and no corn,
// as 3.0's own rewardForRun.
export function rewardOf(rate, units, redo = false) {
  const xp = Math.round(rate.xp * units);
  const corn = Math.round(rate.corn * units);
  return redo ? { xp: Math.round(xp / 2), corn: 0 } : { xp, corn };
}

// The platform idempotency key for one run of an exercise in a room. The student is not part of
// it: 3.0 keeps keys per student. Null when the ids would break 3.0's key rules.
export function rewardKey(roomId, exerciseId, run) {
  if (!Number.isInteger(run) || run < 1) return null;
  const key = `room:${roomId}:exercise:${exerciseId}:run:${run}`;
  return KEY.test(key) ? key : null;
}

// Rewards go only to real Lango students (design §5.4). A phone says which userId it is when it
// joins and nothing checks it, so only ids on the class list the host brought in count. Demo and
// dev classes (a class id that is not a number) have no CMS students.
export function skipReasonOf({ classId, studentId, roster }) {
  if (!/^\d+$/.test(String(classId ?? "").trim())) return "demo_class";
  const id = String(studentId ?? "");
  if (!STUDENT_ID.test(id)) return "bad_student_id";
  const onRoster = (Array.isArray(roster) ? roster : []).some((student) => student?.id != null && String(student.id) === id);
  return onRoster ? null : "not_on_roster";
}

// One reward_grants row per student in a finished exercise.
//   exercise  { roomId, exerciseId, run, teacherId, classId, exerciseType }
//   students  [{ studentId, result }]  result as unitsOf takes it
//   roster    the host's class list (state.session.studentList)
//   rates     the rates endpoint's `rates`
//   redo      a Set of student ids already granted this exercise in another room (redoStudents)
// Returns null when the rates for this exercise are not known yet: the caller keeps the batch and
// tries again rather than grant from guessed numbers.
export function planGrants({ exercise, students, roster, rates, redo = new Set(), now = new Date() }) {
  const exerciseType = exerciseTypeOf(exercise.exerciseType);
  const rateGroup = rateGroupOf(exerciseType);
  const rate = rateGroup ? ratesFor(rates, rateGroup) : null;
  if (rateGroup && !rate) return null;
  const key = rewardKey(exercise.roomId, exercise.exerciseId, exercise.run);
  const createdAt = now.toISOString();
  const rows = [];
  const seen = new Set();
  for (const { studentId, result } of students || []) {
    const id = String(studentId ?? "");
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const units = unitsOf(exerciseType, result);
    const isRedo = redo.has(id);
    const reward = rate ? rewardOf(rate, units, isRedo) : { xp: 0, corn: 0 };
    const skipReason = !rateGroup
      ? "no_rate_group"
      : !key
        ? "bad_key"
        : skipReasonOf({ classId: exercise.classId, studentId: id, roster })
          || (reward.xp === 0 && reward.corn === 0 ? "nothing_earned" : null);
    rows.push({
      roomId: String(exercise.roomId),
      exerciseId: String(exercise.exerciseId),
      run: exercise.run,
      studentId: id,
      teacherId: String(exercise.teacherId),
      classId: String(exercise.classId),
      exerciseType,
      rateGroup,
      units,
      xp: skipReason ? 0 : reward.xp,
      corn: skipReason ? 0 : reward.corn,
      isRedo: !skipReason && isRedo,
      status: skipReason ? "skipped" : "pending",
      skipReason,
      createdAt,
    });
  }
  return rows;
}

// The platform API body for a pending grant (design §5.3).
export function adjustmentOf(grant) {
  const units = Number.isInteger(grant.units) ? grant.units : grant.units.toFixed(1);
  return {
    student_id: grant.studentId,
    idempotency_key: rewardKey(grant.roomId, grant.exerciseId, grant.run),
    xp_delta: grant.xp,
    corn_delta: grant.corn,
    note: `class ${grant.exerciseType} x${units}${grant.isRedo ? " redo" : ""}`.slice(0, 200),
  };
}

// Students in `studentIds` already granted this exercise for this teacher and class in another
// room. Only a grant that earned something counts, so losing a buzz-in once does not make a later
// win a redo; a pending grant counts, as it is on its way to the wallet. A rerun in the same room
// is not a redo (decision 4).
export async function redoStudents(db, { teacherId, classId, exerciseId, roomId, studentIds }) {
  const ids = [...new Set((studentIds || []).map(String))];
  const found = new Set();
  for (let start = 0; start < ids.length; start += 50) {
    const chunk = ids.slice(start, start + 50);
    const { results } = await db.prepare(
      `SELECT DISTINCT student_id FROM reward_grants
       WHERE teacher_id = ? AND class_id = ? AND exercise_id = ? AND room_id <> ?
         AND status IN ('pending', 'applied') AND xp > 0
         AND student_id IN (${chunk.map(() => "?").join(", ")})`
    ).bind(String(teacherId), String(classId), String(exerciseId), String(roomId), ...chunk).all();
    for (const row of results || []) found.add(String(row.student_id));
  }
  return found;
}

// Saves planned grants. A row already there (a retried flush) is left as it is.
export async function saveGrants(db, rows) {
  if (!rows?.length) return { saved: 0 };
  const results = await db.batch(rows.map((row) => db.prepare(
    `INSERT OR IGNORE INTO reward_grants
       (room_id, exercise_id, run, student_id, teacher_id, class_id, exercise_type, rate_group,
        units, xp, corn, is_redo, status, skip_reason, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    row.roomId, row.exerciseId, row.run, row.studentId, row.teacherId, row.classId, row.exerciseType,
    row.rateGroup, row.units, row.xp, row.corn, row.isRedo ? 1 : 0, row.status, row.skipReason, row.createdAt,
  )));
  return { saved: results.reduce((sum, result) => sum + (result?.meta?.changes || 0), 0) };
}

// The grants saved for one run of an exercise in a room, as planGrants shapes them. What the phones
// are told comes from here, so a retried flush shows the numbers first saved.
export async function readGrants(db, { roomId, exerciseId, run }) {
  const { results } = await db.prepare(
    `SELECT * FROM reward_grants WHERE room_id = ? AND exercise_id = ? AND run = ? ORDER BY student_id`
  ).bind(String(roomId), String(exerciseId), run).all();
  return (results || []).map((row) => ({
    roomId: row.room_id,
    exerciseId: row.exercise_id,
    run: row.run,
    studentId: row.student_id,
    teacherId: row.teacher_id,
    classId: row.class_id,
    exerciseType: row.exercise_type,
    rateGroup: row.rate_group,
    units: row.units,
    xp: row.xp,
    corn: row.corn,
    isRedo: row.is_redo === 1,
    status: row.status,
    skipReason: row.skip_reason,
    attempts: row.attempts,
    lastError: row.last_error,
    createdAt: row.created_at,
    appliedAt: row.applied_at,
  }));
}
