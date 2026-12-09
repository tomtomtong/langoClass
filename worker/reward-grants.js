// Lango 3.0 wallet rewards (XP and corn) for a room exercise, as docs/rewards-integration-design.md
// sets out. Class points (score_records) stay as they are; this works out what each student's
// wallet gets, at the rates the 3.0 results Worker reports (GET /api/platform/rewards/rates), and
// keeps one reward_grants row per room + exercise + run + student (migrations/0007_reward_grants.sql).
//
// A room records grants when it saves a score batch (recordBatchRewards, called from Room
// #flushScores). Until REWARDS_ENABLED is "true" they are saved as "dry_run": worked out and kept for
// checking, never sent. Calling the platform API and showing "+N corn" on the phones come later
// (design §10 steps 4–5).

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
export async function redoStudents(db, { teacherId, classId, exerciseId, roomId, studentIds, statuses = ["pending", "applied"] }) {
  const ids = [...new Set((studentIds || []).map(String))];
  const found = new Set();
  for (let start = 0; start < ids.length; start += 50) {
    const chunk = ids.slice(start, start + 50);
    const { results } = await db.prepare(
      `SELECT DISTINCT student_id FROM reward_grants
       WHERE teacher_id = ? AND class_id = ? AND exercise_id = ? AND room_id <> ?
         AND status IN (${statuses.map(() => "?").join(", ")}) AND xp > 0
         AND student_id IN (${chunk.map(() => "?").join(", ")})`
    ).bind(String(teacherId), String(classId), String(exerciseId), String(roomId), ...statuses, ...chunk).all();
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

// 3.0's numbers, for dry runs only: with no platform key the rates endpoint cannot be read, and a
// dry run is never sent. Live grants always use the endpoint's numbers.
const DRY_RUN_RATES = {
  XP_MC: 20, CORN_MC: 3,
  XP_TYPED: 24, CORN_TYPED: 3,
  XP_LIGHTNING: 20, CORN_LIGHTNING: 3,
  XP_PRON_SENT: 32, CORN_PRON_SENT: 4,
  XP_VIDEO: 40, CORN_VIDEO: 6,
};
const RATES_TTL_MS = 10 * 60 * 1000;
const RATES_TIMEOUT_MS = 5000;
// After a failed read, rooms do not ask again for a minute: a class must not wait on 3.0.
const RATES_FAILED_WAIT_MS = 60 * 1000;
let ratesCache = null;
let ratesFailedAt = -Infinity;

export function rewardsLive(env) {
  return env?.REWARDS_ENABLED === "true";
}

// Phones are told about live grants. REWARDS_PREVIEW "true" also shows dry runs, for testing the
// phones before rewards are switched on (never in production).
export function rewardsShown(env) {
  return rewardsLive(env) || env?.REWARDS_PREVIEW === "true";
}

// GET /api/platform/rewards/rates, kept for ten minutes. When it cannot be read, the last numbers
// read are used; null when there are none.
export async function rewardRates(env, { fetchImpl = fetch, now = Date.now() } = {}) {
  if (ratesCache && now - ratesCache.at < RATES_TTL_MS) return ratesCache.rates;
  const key = env?.REWARDS_PLATFORM_KEY;
  const base = String(env?.REWARDS_API_URL || "").replace(/\/$/, "");
  if (!key || !base) return ratesCache?.rates || null;
  if (now - ratesFailedAt < RATES_FAILED_WAIT_MS) return ratesCache?.rates || null;
  try {
    const response = await fetchImpl(`${base}/api/platform/rewards/rates`, {
      headers: { authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(RATES_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`rates HTTP ${response.status}`);
    const body = await response.json();
    if (!body?.rates || typeof body.rates !== "object") throw new Error("rates missing");
    ratesCache = { at: now, rates: body.rates };
    return body.rates;
  } catch (error) {
    ratesFailedAt = now;
    console.error(JSON.stringify({ message: "reward_rates_failed", error: error instanceof Error ? error.message : String(error) }));
    return ratesCache?.rates || null;
  }
}

export function resetRewardRatesCache() {
  ratesCache = null;
  ratesFailedAt = -Infinity;
}

// Works out and saves the grants for one saved score batch (worker/room-scores.js batches carry
// rewardType, rewardRoomId, run, rewardIds and each student's result).
// { done: true } once the grants are saved, or when the batch has nothing to reward;
// { done: false } when it should be tried again (the rates are not known yet).
export async function recordBatchRewards(env, batch, { fetchImpl, now = new Date() } = {}) {
  if (!batch?.rewardType || !batch.rewardRoomId || !Number.isInteger(batch.run)) return { done: true, reason: "not_rewarded" };
  const live = rewardsLive(env);
  const rates = (await rewardRates(env, { fetchImpl, now: now.getTime() })) || (live ? null : DRY_RUN_RATES);
  if (!rates) return { done: false, reason: "no_rates" };
  const exercise = {
    roomId: batch.rewardRoomId,
    exerciseId: String(batch.exerciseId),
    run: batch.run,
    teacherId: String(batch.teacherId),
    classId: String(batch.classId),
    exerciseType: batch.rewardType,
  };
  // Grants go to each student's wallet id (their CMS user id); the phone is told under the id it joined with.
  const walletIds = batch.rewardIds && typeof batch.rewardIds === "object" ? batch.rewardIds : {};
  const playerOf = new Map();
  const students = (batch.scores || []).map((entry) => {
    const studentId = walletIds[entry.studentUserId] ?? entry.studentUserId;
    if (!playerOf.has(String(studentId))) playerOf.set(String(studentId), String(entry.studentUserId));
    return { studentId, result: entry.result };
  });
  const redo = await redoStudents(env.DB, {
    ...exercise,
    studentIds: students.map((student) => student.studentId),
    statuses: live ? ["pending", "applied"] : ["dry_run", "pending", "applied"],
  });
  const rows = planGrants({ exercise, students, roster: Object.values(walletIds).map((id) => ({ id })), rates, redo, now });
  if (!rows) return { done: false, reason: "no_rates" };
  if (!live) for (const row of rows) if (row.status === "pending") row.status = "dry_run";
  const { saved } = await saveGrants(env.DB, rows);
  const granted = rows.filter((row) => row.status !== "skipped");
  return {
    done: true,
    live,
    saved,
    // Who to tell on their phone: only the first time the grants are saved, so a retried flush
    // does not say it twice.
    earned: saved
      ? granted.filter((row) => row.corn > 0).map((row) => ({ studentId: playerOf.get(row.studentId) ?? row.studentId, walletId: row.studentId, corn: row.corn, xp: row.xp }))
      : [],
    granted: granted.length,
    skipped: rows.length - granted.length,
    xp: granted.reduce((sum, row) => sum + row.xp, 0),
    corn: granted.reduce((sum, row) => sum + row.corn, 0),
  };
}

// ---- Sending grants to the 3.0 wallet (design §5.3) ----------------------------------------------

const SEND_TIMEOUT_MS = 8000;
// A grant still pending this long after it was made is given up on and marked failed for a person to
// look at (design pending decision 9).
const GIVE_UP_MS = 24 * 60 * 60 * 1000;

// POSTs one pending grant. "applied" when 3.0 saved it (or already had it: applied false is a
// safe retry); "failed" when it never can be (409 conflict, 400), so it is not tried again;
// "retry" for a network error, 401, 429 or 5xx, to be sent again with the same key.
export async function sendGrant(env, grant, { fetchImpl = fetch } = {}) {
  const key = env?.REWARDS_PLATFORM_KEY;
  const base = String(env?.REWARDS_API_URL || "").replace(/\/$/, "");
  if (!key || !base) return { result: "retry", error: "no platform key" };
  let response;
  try {
    response = await fetchImpl(`${base}/api/platform/rewards/adjustments`, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify(adjustmentOf(grant)),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
  } catch (error) {
    return { result: "retry", error: error instanceof Error ? error.message : String(error) };
  }
  const body = await response.json().catch(() => ({}));
  const code = String(body?.error || body?.code || "");
  if (response.ok) return { result: "applied", applied: body?.applied !== false };
  if (response.status === 400 || response.status === 409) return { result: "failed", error: `${response.status} ${code}`.trim() };
  return { result: "retry", error: `${response.status} ${code}`.trim() };
}

// Records what a send did. A grant leaves "pending" only here, and only once (the WHERE keeps an
// applied grant from going back).
export async function markGrant(db, grant, outcome, now = new Date()) {
  const status = outcome.result === "applied" ? "applied" : outcome.result === "failed" ? "failed" : "pending";
  await db.prepare(
    `UPDATE reward_grants
       SET status = ?, attempts = attempts + 1, last_error = ?, applied_at = ?
     WHERE room_id = ? AND exercise_id = ? AND run = ? AND student_id = ? AND status = 'pending'`
  ).bind(
    status,
    outcome.error ? String(outcome.error).slice(0, 300) : null,
    status === "applied" ? now.toISOString() : null,
    grant.roomId, grant.exerciseId, grant.run, grant.studentId,
  ).run();
  return status;
}

async function sendAll(env, grants, { fetchImpl, now }) {
  const counts = { applied: 0, failed: 0, pending: 0 };
  for (const grant of grants) {
    const outcome = await sendGrant(env, grant, { fetchImpl });
    const status = await markGrant(env.DB, grant, outcome, now);
    counts[status] += 1;
    if (status === "failed") {
      console.error(JSON.stringify({ message: "reward_grant_failed", roomId: grant.roomId, exerciseId: grant.exerciseId, run: grant.run, studentId: grant.studentId, error: outcome.error }));
    }
  }
  return counts;
}

// Sends one exercise run's pending grants. done once none is left pending. Only when rewards are live.
export async function sendPendingGrants(env, { roomId, exerciseId, run }, { fetchImpl, now = new Date() } = {}) {
  if (!rewardsLive(env)) return { done: true, applied: 0, failed: 0, pending: 0 };
  const pending = (await readGrants(env.DB, { roomId, exerciseId, run })).filter((grant) => grant.status === "pending");
  const counts = await sendAll(env, pending, { fetchImpl, now });
  return { done: counts.pending === 0, ...counts };
}

// The hourly cron: grants a room could not send (3.0 was down, the room closed and gave up) are sent
// again, oldest first. A grant made more than a day ago that is still pending is marked failed.
export async function sweepPendingGrants(env, { fetchImpl, now = new Date(), limit = 100, minAgeMs = 10 * 60 * 1000 } = {}) {
  if (!rewardsLive(env) || !env?.DB) return { skipped: true };
  const gaveUpBefore = new Date(now.getTime() - GIVE_UP_MS).toISOString();
  const expired = await env.DB.prepare(
    `UPDATE reward_grants SET status = 'failed', last_error = COALESCE(last_error, '') || ' (gave up after a day)'
     WHERE status = 'pending' AND created_at < ?`
  ).bind(gaveUpBefore).run();
  const readyBefore = new Date(now.getTime() - minAgeMs).toISOString();
  const { results } = await env.DB.prepare(
    `SELECT room_id, exercise_id, run, student_id, exercise_type, units, xp, corn, is_redo
       FROM reward_grants WHERE status = 'pending' AND created_at < ? ORDER BY created_at LIMIT ?`
  ).bind(readyBefore, limit).all();
  const grants = (results || []).map((row) => ({
    roomId: row.room_id,
    exerciseId: row.exercise_id,
    run: row.run,
    studentId: row.student_id,
    exerciseType: row.exercise_type,
    units: row.units,
    xp: row.xp,
    corn: row.corn,
    isRedo: row.is_redo === 1,
  }));
  const counts = await sendAll(env, grants, { fetchImpl, now });
  return { gaveUp: Number(expired?.meta?.changes) || 0, tried: grants.length, ...counts };
}
