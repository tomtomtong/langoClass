import assert from "node:assert/strict";
import test from "node:test";
import {
  adjustmentOf,
  planGrants,
  rateGroupOf,
  readGrants,
  recordBatchRewards,
  redoStudents,
  resetRewardRatesCache,
  rewardRates,
  sendGrant,
  sendPendingGrants,
  sweepPendingGrants,
  rewardKey,
  rewardOf,
  saveGrants,
  skipReasonOf,
  unitsOf,
} from "./reward-grants.js";
import { memoryD1 } from "./test-env.js";

// Lango 3.0's REWARD_RATES (shared/rewardRules.ts), as GET /api/platform/rewards/rates returns them.
const RATES = {
  XP_MC: 20, CORN_MC: 3,
  XP_TYPED: 24, CORN_TYPED: 3,
  XP_LIGHTNING: 20, CORN_LIGHTNING: 3,
  XP_PRON_SENT: 32, CORN_PRON_SENT: 4,
  XP_VIDEO: 40, CORN_VIDEO: 6,
};
const ROSTER = [{ id: "1001", name: "Ada" }, { id: "1002", name: "Bo" }, { id: 1003, name: "Cy" }];

function exercise(overrides = {}) {
  return { roomId: "ABC123", exerciseId: "55", run: 1, teacherId: "835", classId: "62", exerciseType: "mcquiz", ...overrides };
}

function plan(overrides = {}, students = [{ studentId: "1001", result: { correct: 5 } }], redo) {
  return planGrants({ exercise: exercise(overrides), students, roster: ROSTER, rates: RATES, redo, now: new Date("2026-12-07T03:00:00Z") });
}

test("each class exercise type maps to a 3.0 rate group", () => {
  assert.equal(rateGroupOf("mcquiz"), "MC");
  assert.equal(rateGroupOf("fast_mc_quiz"), "LIGHTNING");
  assert.equal(rateGroupOf("video"), "VIDEO");
  assert.equal(rateGroupOf("buzzin"), "SENT");
  assert.equal(rateGroupOf("open-answer"), "SENT");
  assert.equal(rateGroupOf("spellrace"), "TYPED");
  assert.equal(rateGroupOf("poll"), null);
});

test("units count right answers, a finished video, a buzz-in win, and half for a partly right answer", () => {
  assert.equal(unitsOf("mcquiz", { correct: 4 }), 4);
  assert.equal(unitsOf("mcquiz", { correct: -1 }), 0);
  assert.equal(unitsOf("video", { finished: true }), 1);
  assert.equal(unitsOf("video", {}), 0);
  assert.equal(unitsOf("buzzin", { won: true }), 1);
  assert.equal(unitsOf("buzzin", { won: false }), 0);
  assert.equal(unitsOf("openanswer", { correct: 2, partial: 1 }), 2.5);
  assert.equal(unitsOf("spellrace", { correct: 3 }), 3);
});

test("the payout sheet's examples: 5 MC right is 100 XP and 15 corn, 8 Fast right is 160 and 24", () => {
  assert.deepEqual(rewardOf({ xp: 20, corn: 3 }, 5), { xp: 100, corn: 15 });
  assert.deepEqual(rewardOf({ xp: 20, corn: 3 }, 8), { xp: 160, corn: 24 });
  const [fast] = plan({ exerciseType: "fastmcquiz" }, [{ studentId: "1001", result: { correct: 7 } }]);
  assert.equal(fast.xp, 140);
  assert.equal(fast.corn, 21);
});

test("a partly right open answer earns 16 XP and 2 corn", () => {
  const [row] = plan({ exerciseType: "openanswer" }, [{ studentId: "1001", result: { partial: 1 } }]);
  assert.equal(row.xp, 16);
  assert.equal(row.corn, 2);
});

test("a redo earns half the XP, rounded, and no corn", () => {
  assert.deepEqual(rewardOf({ xp: 20, corn: 3 }, 5, true), { xp: 50, corn: 0 });
  assert.deepEqual(rewardOf({ xp: 32, corn: 4 }, 0.5, true), { xp: 8, corn: 0 });
  assert.deepEqual(rewardOf({ xp: 24, corn: 3 }, 1.5, true), { xp: 18, corn: 0 });
  const [row] = plan({}, [{ studentId: "1001", result: { correct: 3 } }], new Set(["1001"]));
  assert.equal(row.xp, 30);
  assert.equal(row.corn, 0);
  assert.equal(row.isRedo, true);
  assert.equal(row.status, "pending");
});

test("only students on the class list get a reward; demo classes get none", () => {
  assert.equal(skipReasonOf({ classId: "62", studentId: "1001", roster: ROSTER }), null);
  assert.equal(skipReasonOf({ classId: 62, studentId: "1003", roster: ROSTER }), null, "a number id on the list matches");
  assert.equal(skipReasonOf({ classId: "62", studentId: "web_1733_abcd", roster: ROSTER }), "not_on_roster");
  assert.equal(skipReasonOf({ classId: "62", studentId: "1001", roster: undefined }), "not_on_roster");
  assert.equal(skipReasonOf({ classId: "Demo", studentId: "1001", roster: ROSTER }), "demo_class");
  assert.equal(skipReasonOf({ classId: null, studentId: "1001", roster: ROSTER }), "demo_class");
  assert.equal(skipReasonOf({ classId: "62", studentId: "a b", roster: [{ id: "a b" }] }), "bad_student_id");
});

test("a grant that earns nothing, or goes to someone off the list, is skipped with no XP or corn", () => {
  const rows = plan({}, [
    { studentId: "1001", result: { correct: 2 } },
    { studentId: "1002", result: { correct: 0 } },
    { studentId: "web_99", result: { correct: 5 } },
    { studentId: "1001", result: { correct: 9 } },
  ]);
  assert.equal(rows.length, 3, "a student listed twice gets one row");
  assert.deepEqual(rows.map((row) => [row.studentId, row.status, row.skipReason, row.xp, row.corn]), [
    ["1001", "pending", null, 40, 6],
    ["1002", "skipped", "nothing_earned", 0, 0],
    ["web_99", "skipped", "not_on_roster", 0, 0],
  ]);
  assert.equal(rows[2].isRedo, false);
});

test("an autoclass exercise with a text id is granted like any other", () => {
  const [row] = plan({ exerciseId: "autoclass-animal-homes-q1", exerciseType: "mcquiz" }, [{ studentId: "1002", result: { correct: 1 } }]);
  assert.equal(row.status, "pending");
  assert.equal(row.exerciseId, "autoclass-animal-homes-q1");
  assert.equal(row.corn, 3);
});

test("an exercise type with no rate group is skipped; missing rates mean try again later", () => {
  const [poll] = plan({ exerciseType: "poll" }, [{ studentId: "1001", result: {} }]);
  assert.equal(poll.status, "skipped");
  assert.equal(poll.skipReason, "no_rate_group");
  assert.equal(planGrants({ exercise: exercise(), students: [], roster: ROSTER, rates: null }), null);
  assert.equal(planGrants({ exercise: exercise({ exerciseType: "spellrace" }), students: [], roster: ROSTER, rates: { XP_MC: 20, CORN_MC: 3 } }), null);
});

test("the idempotency key follows 3.0's rules", () => {
  assert.equal(rewardKey("ABC123", "55", 2), "room:ABC123:exercise:55:run:2");
  assert.equal(rewardKey("ABC123", "55", 0), null);
  assert.equal(rewardKey("AB C", "55", 1), null);
  assert.equal(rewardKey("A".repeat(120), "55", 1), null, "longer than 128");
  const [row] = plan({ roomId: "bad room" });
  assert.equal(row.skipReason, "bad_key");
});

test("the adjustment body carries the key, the deltas and a short note", () => {
  const [row] = plan({}, [{ studentId: "1001", result: { correct: 5 } }]);
  assert.deepEqual(adjustmentOf(row), {
    student_id: "1001",
    idempotency_key: "room:ABC123:exercise:55:run:1",
    xp_delta: 100,
    corn_delta: 15,
    note: "class mcquiz x5",
  });
  const [half] = plan({ exerciseType: "openanswer" }, [{ studentId: "1001", result: { correct: 1, partial: 1 } }], new Set(["1001"]));
  assert.equal(adjustmentOf(half).note, "class openanswer x1.5 redo");
});

test("grants save once, read back as planned, and a retried save changes nothing", async () => {
  const db = memoryD1();
  const rows = plan({}, [{ studentId: "1001", result: { correct: 5 } }, { studentId: "1002", result: { correct: 0 } }]);
  assert.deepEqual(await saveGrants(db, rows), { saved: 2 });
  const retried = plan({}, [{ studentId: "1001", result: { correct: 1 } }]);
  assert.deepEqual(await saveGrants(db, retried), { saved: 0 });
  const saved = await readGrants(db, { roomId: "ABC123", exerciseId: "55", run: 1 });
  assert.deepEqual(saved.map((row) => [row.studentId, row.xp, row.corn, row.status, row.attempts]), [
    ["1001", 100, 15, "pending", 0],
    ["1002", 0, 0, "skipped", 0],
  ]);
  assert.deepEqual(await saveGrants(db, []), { saved: 0 });
});

test("a redo is the same exercise granted in another room; a rerun in the same room and a lost buzz-in are not", async () => {
  const db = memoryD1();
  await saveGrants(db, [
    ...plan({ roomId: "ROOM1" }, [{ studentId: "1001", result: { correct: 2 } }]),
    ...plan({ roomId: "ROOM1", exerciseId: "77", exerciseType: "buzzin" }, [{ studentId: "1002", result: { won: false } }]),
    ...plan({ roomId: "ROOM1", classId: "63" }, [{ studentId: "1002", result: { correct: 2 } }]),
  ]);
  const ask = (overrides) => redoStudents(db, { teacherId: "835", classId: "62", exerciseId: "55", roomId: "ROOM2", studentIds: ["1001", "1002"], ...overrides });
  assert.deepEqual([...await ask({})], ["1001"], "1002 did exercise 55 in another class");
  assert.deepEqual([...await ask({ roomId: "ROOM1" })], [], "the same room is a rerun");
  assert.deepEqual([...await ask({ exerciseId: "77" })], [], "a buzz-in lost earns nothing, so a later win is no redo");
  assert.deepEqual([...await ask({ teacherId: "999" })], []);
  assert.deepEqual([...await ask({ studentIds: [] })], []);
});

test("redo lookups split a big class into chunks", async () => {
  const db = memoryD1();
  const students = Array.from({ length: 120 }, (_, index) => ({ studentId: String(2000 + index), result: { correct: 1 } }));
  const roster = students.map((student) => ({ id: student.studentId }));
  await saveGrants(db, planGrants({ exercise: exercise({ roomId: "ROOM1" }), students, roster, rates: RATES }));
  const found = await redoStudents(db, { teacherId: "835", classId: "62", exerciseId: "55", roomId: "ROOM2", studentIds: students.map((s) => s.studentId) });
  assert.equal(found.size, 120);
});

// A score batch as worker/room-scores.js queues it.
function scoreBatch(overrides = {}) {
  return {
    id: "55:mcquiz:1:0",
    teacherId: 835,
    classId: 62,
    exerciseId: 55,
    exerciseType: "mcquiz",
    roomId: "123456",
    rewardType: "mcquiz",
    rewardRoomId: "123456-abc",
    run: 1,
    rewardIds: { "1001": "1001", "1002": "1002" },
    scores: [
      { studentUserId: "1001", displayName: "Ada", score: 600, result: { correct: 2 } },
      { studentUserId: "1002", displayName: "Bo", score: 0, result: { correct: 0 } },
      { studentUserId: "web_1", displayName: "Guest", score: 900, result: { correct: 3 } },
    ],
    ...overrides,
  };
}

const ratesResponse = (rates = RATES) => async () => new Response(JSON.stringify({ ok: true, rates, rules_active: true }));

test("with rewards off, grants are worked out and saved as dry runs, even with no platform key", async () => {
  resetRewardRatesCache();
  const env = { DB: memoryD1(), REWARDS_ENABLED: "false" };
  const outcome = await recordBatchRewards(env, scoreBatch());
  assert.deepEqual(outcome, { done: true, live: false, saved: 3, earned: [{ studentId: "1001", walletId: "1001", corn: 6, xp: 40 }], granted: 1, skipped: 2, xp: 40, corn: 6 });
  assert.deepEqual((await recordBatchRewards(env, scoreBatch())).earned, [], "a retried flush tells nobody again");
  const rows = await readGrants(env.DB, { roomId: "123456-abc", exerciseId: "55", run: 1 });
  assert.deepEqual(rows.map((row) => [row.studentId, row.status, row.skipReason]), [
    ["1001", "dry_run", null],
    ["1002", "skipped", "nothing_earned"],
    ["web_1", "skipped", "not_on_roster"],
  ]);
  // A dry run in another room makes the next one a redo, so the numbers checked are the real ones.
  const again = await recordBatchRewards(env, scoreBatch({ rewardRoomId: "654321-def" }));
  assert.equal(again.xp, 20);
  assert.equal(again.corn, 0);
});

test("with rewards on, grants wait for 3.0's rates and are saved as pending", async () => {
  resetRewardRatesCache();
  const env = { DB: memoryD1(), REWARDS_ENABLED: "true", REWARDS_API_URL: "https://results.example/", REWARDS_PLATFORM_KEY: "k" };
  assert.deepEqual(await recordBatchRewards({ ...env, REWARDS_PLATFORM_KEY: "" }, scoreBatch()), { done: false, reason: "no_rates" });
  let asked;
  const fetchImpl = async (url, init) => {
    asked = [url, init.headers.authorization];
    return ratesResponse({ ...RATES, XP_MC: 10, CORN_MC: 2 })();
  };
  const outcome = await recordBatchRewards(env, scoreBatch(), { fetchImpl });
  assert.deepEqual(asked, ["https://results.example/api/platform/rewards/rates", "Bearer k"]);
  assert.equal(outcome.live, true);
  assert.equal(outcome.xp, 20, "3.0's numbers, not the built-in ones");
  assert.equal(outcome.corn, 4);
  const [row] = await readGrants(env.DB, { roomId: "123456-abc", exerciseId: "55", run: 1 });
  assert.equal(row.status, "pending");
  // A retried flush saves nothing new.
  assert.equal((await recordBatchRewards(env, scoreBatch(), { fetchImpl })).saved, 0);
});

test("rates are kept ten minutes; after a failed read the last ones are used and 3.0 is left alone a minute", async () => {
  resetRewardRatesCache();
  const env = { REWARDS_API_URL: "https://results.example", REWARDS_PLATFORM_KEY: "k" };
  let calls = 0;
  const ok = async () => { calls += 1; return ratesResponse()(); };
  const down = async () => { calls += 1; return new Response("nope", { status: 503 }); };
  assert.equal((await rewardRates(env, { fetchImpl: ok, now: 0 })).XP_MC, 20);
  await rewardRates(env, { fetchImpl: ok, now: 60_000 });
  assert.equal(calls, 1);
  assert.equal((await rewardRates(env, { fetchImpl: down, now: 700_000 })).XP_MC, 20, "the last numbers read");
  await rewardRates(env, { fetchImpl: down, now: 730_000 });
  assert.equal(calls, 2, "no second try within a minute");
  resetRewardRatesCache();
  assert.equal(await rewardRates(env, { fetchImpl: down, now: 0 }), null);
});

test("a batch from before rewards, or with nothing to reward, is done at once", async () => {
  const env = { DB: memoryD1() };
  assert.deepEqual(await recordBatchRewards(env, scoreBatch({ rewardType: undefined })), { done: true, reason: "not_rewarded" });
  assert.deepEqual(await recordBatchRewards(env, scoreBatch({ run: undefined })), { done: true, reason: "not_rewarded" });
});

// ---- sending to the 3.0 wallet ----

const LIVE = { REWARDS_ENABLED: "true", REWARDS_API_URL: "https://results.example", REWARDS_PLATFORM_KEY: "k" };
const reply = (status, body) => async () => new Response(JSON.stringify(body), { status });

async function liveRun(db) {
  resetRewardRatesCache();
  const env = { ...LIVE, DB: db };
  await recordBatchRewards(env, scoreBatch(), { fetchImpl: ratesResponse() });
  return env;
}

test("a grant is posted with the key, the deltas and the platform key", async () => {
  let sent;
  const fetchImpl = async (url, init) => {
    sent = { url, auth: init.headers.authorization, method: init.method, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ ok: true, applied: true }));
  };
  const [grant] = plan({}, [{ studentId: "1001", result: { correct: 5 } }]);
  assert.deepEqual(await sendGrant(LIVE, grant, { fetchImpl }), { result: "applied", applied: true });
  assert.equal(sent.url, "https://results.example/api/platform/rewards/adjustments");
  assert.equal(sent.auth, "Bearer k");
  assert.equal(sent.method, "POST");
  assert.deepEqual(sent.body, adjustmentOf(grant));
});

test("3.0's answers: a resend is applied, a conflict or bad request fails for good, the rest are retried", async () => {
  const [grant] = plan();
  const send = (fetchImpl, env = LIVE) => sendGrant(env, grant, { fetchImpl });
  assert.deepEqual(await send(reply(200, { ok: true, applied: false })), { result: "applied", applied: false });
  assert.equal((await send(reply(409, { error: "idempotency_key_conflict" }))).result, "failed");
  assert.equal((await send(reply(409, { error: "idempotency_key_conflict" }))).error, "409 idempotency_key_conflict");
  assert.equal((await send(reply(400, { error: "invalid_adjustment" }))).result, "failed");
  assert.equal((await send(reply(401, { error: "platform_authentication_required" }))).result, "retry");
  assert.equal((await send(reply(503, {}))).result, "retry");
  assert.equal((await send(async () => { throw new Error("network down"); })).error, "network down");
  assert.equal((await send(reply(200, {}), { ...LIVE, REWARDS_PLATFORM_KEY: "" })).result, "retry");
});

test("a room sends its run's pending grants and marks them; a retry sends only what is left", async () => {
  const env = await liveRun(memoryD1());
  const where = { roomId: "123456-abc", exerciseId: "55", run: 1 };
  let calls = 0;
  const down = async () => { calls += 1; return new Response("{}", { status: 503 }); };
  assert.deepEqual(await sendPendingGrants(env, where, { fetchImpl: down }), { done: false, applied: 0, failed: 0, pending: 1 });
  let [row] = await readGrants(env.DB, where);
  assert.deepEqual([row.status, row.attempts, row.lastError], ["pending", 1, "503"]);
  const up = async () => { calls += 1; return new Response(JSON.stringify({ ok: true, applied: true })); };
  assert.deepEqual(await sendPendingGrants(env, where, { fetchImpl: up, now: new Date("2026-12-07T05:00:00Z") }), { done: true, applied: 1, failed: 0, pending: 0 });
  [row] = await readGrants(env.DB, where);
  assert.deepEqual([row.status, row.attempts, row.lastError, row.appliedAt], ["applied", 2, null, "2026-12-07T05:00:00.000Z"]);
  assert.equal((await sendPendingGrants(env, where, { fetchImpl: up })).applied, 0, "nothing left to send");
  assert.equal(calls, 2, "skipped students are never sent");
});

test("nothing is sent while rewards are off", async () => {
  const env = { DB: memoryD1(), REWARDS_ENABLED: "false" };
  await recordBatchRewards(env, scoreBatch());
  const fetchImpl = async () => assert.fail("no call");
  assert.deepEqual(await sendPendingGrants(env, { roomId: "123456-abc", exerciseId: "55", run: 1 }, { fetchImpl }), { done: true, applied: 0, failed: 0, pending: 0 });
  assert.deepEqual(await sweepPendingGrants(env, { fetchImpl }), { skipped: true });
});

test("the hourly sweep sends grants left pending, and gives up on ones a day old", async () => {
  const db = memoryD1();
  const env = await liveRun(db);
  // A second, older run that has been pending for two days.
  resetRewardRatesCache();
  await recordBatchRewards(env, scoreBatch({ run: 2 }), { fetchImpl: ratesResponse(), now: new Date("2026-12-01T00:00:00Z") });
  const now = new Date(Date.now() + 60 * 60 * 1000);
  const bodies = [];
  const fetchImpl = async (url, init) => { bodies.push(JSON.parse(init.body)); return new Response(JSON.stringify({ ok: true, applied: true })); };
  assert.deepEqual(await sweepPendingGrants(env, { fetchImpl, now }), { gaveUp: 1, tried: 1, applied: 1, failed: 0, pending: 0 });
  assert.deepEqual(bodies.map((body) => body.idempotency_key), ["room:123456-abc:exercise:55:run:1"]);
  const [old] = await readGrants(db, { roomId: "123456-abc", exerciseId: "55", run: 2 });
  assert.equal(old.status, "failed");
  assert.match(old.lastError, /gave up after a day/);
  assert.deepEqual(await sweepPendingGrants(env, { fetchImpl, now }), { gaveUp: 0, tried: 0, applied: 0, failed: 0, pending: 0 });
});

test("the sweep leaves grants a room made a moment ago to the room", async () => {
  const env = await liveRun(memoryD1());
  const fetchImpl = async () => assert.fail("too new to sweep");
  assert.equal((await sweepPendingGrants(env, { fetchImpl })).tried, 0);
});

test("the wallet gets the CMS user id; the phone is told under the id it joined with", async () => {
  resetRewardRatesCache();
  const env = { DB: memoryD1(), REWARDS_ENABLED: "false" };
  const outcome = await recordBatchRewards(env, scoreBatch({
    rewardIds: { "S2024-07": "1001" },
    scores: [{ studentUserId: "S2024-07", displayName: "Ada", score: 300, result: { correct: 1 } }],
  }));
  assert.deepEqual(outcome.earned, [{ studentId: "S2024-07", walletId: "1001", corn: 3, xp: 20 }]);
  const [row] = await readGrants(env.DB, { roomId: "123456-abc", exerciseId: "55", run: 1 });
  assert.equal(row.studentId, "1001");
});
