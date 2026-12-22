import assert from "node:assert/strict";
import { test } from "node:test";
import "../public/autoclass-sync.js";
import {
  LATE_MS, LEADER_GONE_MS, START_LEAD_MS, START_WAIT_MS, STEP_LEAD_MS, STEP_WAIT_MS,
  joinSync, leaveSync, offlineSync, pauseSync, readySync, seenSync, startSync, syncView,
} from "./group-sync.js";

const { createSync } = globalThis.LangoAutoclassSync;
const T = 1_000_000;

function running(ids = ["a", "b", "c"], steps = 5) {
  const group = {};
  for (const id of ids) joinSync(group, id, T);
  for (const id of ids) readySync(group, id, 0, T);
  startSync(group, ids[0], steps, T);
  return group;
}

test("the first place in starts the class, for all at one moment", () => {
  const group = {};
  for (const id of ["a", "b"]) { joinSync(group, id, T); readySync(group, id, 0, T); }
  assert.equal(syncView(group).ready, 2);
  assert.equal(startSync(group, "b", 5, T).ok, false);
  assert.equal(group.sync.status, "lobby");
  startSync(group, "a", 5, T);
  assert.deepEqual([group.sync.step, group.sync.goAt], [0, T + START_LEAD_MS]);
});

test("a place still loading holds the start only so long", () => {
  const group = {};
  for (const id of ["a", "b"]) joinSync(group, id, T);
  readySync(group, "a", 0, T);
  startSync(group, "a", 5, T);
  seenSync(group, "a", T + START_WAIT_MS - 1);
  assert.equal(group.sync.step, -1);
  seenSync(group, "a", T + START_WAIT_MS);
  assert.equal(group.sync.step, 0);
  assert.equal(group.sync.rooms.b.behind, true);
});

test("each step waits for every place", () => {
  const group = running();
  readySync(group, "a", 1, T + 10000);
  readySync(group, "b", 1, T + 11000);
  assert.equal(group.sync.step, 0);
  assert.equal(readySync(group, "c", 1, T + 20000).target, 1);
  assert.deepEqual([group.sync.step, group.sync.goAt], [1, T + 20000 + STEP_LEAD_MS]);
});

test("a slow place is left behind, is not waited for again, and comes back in at the next step", () => {
  const group = running();
  readySync(group, "a", 1, T + 10000);
  readySync(group, "b", 1, T + 10000);
  const late = T + 10000 + STEP_WAIT_MS;
  seenSync(group, "a", late);
  assert.equal(group.sync.step, 1);
  readySync(group, "a", 2, late + 10000);
  readySync(group, "b", 2, late + 10000);
  assert.equal(group.sync.step, 2, "c's heartbeats alone do not make the others wait");
  assert.equal(readySync(group, "c", 1, late + 30000).target, 3);
  readySync(group, "a", 3, late + 40000);
  assert.equal(group.sync.step, 2);
  readySync(group, "b", 3, late + 41000);
  assert.equal(group.sync.step, 3);
});

test("a place only just late still plays the step; at the ending it always does", () => {
  const group = running(["a", "b"], 2);
  assert.equal(readySync(group, "b", 0, T + START_LEAD_MS + LATE_MS).target, 0);
  readySync(group, "a", 1, T + 60000);
  readySync(group, "b", 1, T + 60000);
  joinSync(group, "z", T + 90000);
  assert.equal(readySync(group, "z", 0, T + 90000).target, 1);
});

test("a place that drops off is not waited for, and a long absence passes the lead on", () => {
  const group = running();
  readySync(group, "b", 1, T + 10000);
  readySync(group, "c", 1, T + 10000);
  offlineSync(group, "a", T + 11000);
  assert.equal(group.sync.step, 1);
  assert.equal(group.sync.leader, "a");
  seenSync(group, "b", T + 11000 + LEADER_GONE_MS);
  assert.equal(group.sync.leader, "b");
});

test("a pause holds everyone, and does not count as being slow", () => {
  const group = running(["a", "b"]);
  assert.equal(pauseSync(group, "b", true, T).ok, false);
  readySync(group, "a", 1, T + 10000);
  pauseSync(group, "a", true, T + 11000);
  seenSync(group, "a", T + 11000 + STEP_WAIT_MS * 2);
  assert.equal(group.sync.step, 0);
  const back = T + 12000 + STEP_WAIT_MS * 2;
  pauseSync(group, "a", false, back);
  assert.equal(group.sync.rooms.b.behind, false);
  readySync(group, "b", 1, back + 1000);
  assert.equal(group.sync.step, 1);
});

test("someone joining a running class holds nobody up; the last to leave clears the way", () => {
  const group = running(["a", "b"]);
  joinSync(group, "z", T);
  readySync(group, "a", 1, T + 10000);
  readySync(group, "b", 1, T + 10000);
  assert.equal(group.sync.step, 1);
  for (const id of ["a", "b", "z"]) leaveSync(group, id, T + 20000);
  assert.equal(group.sync, undefined);
});

test("pages with wrong clocks start each step together", async () => {
  const group = {};
  const pages = [];
  const starts = {};
  const places = [["a", 0, 5], ["b", 90000, 40], ["c", -45000, 15]]; // id, clock error, one-way delay
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const tell = () => pages.forEach((p) => setTimeout(() => p.page.take({ sync: syncView(group) }), p.lag));
  for (const [id, skew, lag] of places) {
    const page = createSync({
      roomId: id,
      now: () => Date.now() + skew,
      call: async ({ op, step, steps }) => {
        await sleep(lag);
        const now = Date.now();
        if (op === "join") joinSync(group, id, now);
        if (op === "leave") leaveSync(group, id, now);
        const res = op === "ready" ? readySync(group, id, step, now) : op === "start" ? startSync(group, id, steps, now) : { ok: true };
        tell();
        const answer = { ...res, sync: syncView(group), serverNow: now };
        await sleep(lag);
        return answer;
      },
    });
    pages.push({ id, page, lag });
    await page.join();
    await page.ready();
  }
  assert.equal(pages[0].page.leads, true);
  await pages[0].page.start(3);
  await Promise.all(pages.map(async ({ id, page }, i) => {
    for (let step = 0; step < 3; step += 1) {
      assert.equal(await page.gate(step), step);
      (starts[step] ||= []).push(Date.now());
      await sleep(50 + i * 120);
    }
    page.done();
  }));
  for (const list of Object.values(starts)) assert.ok(Math.max(...list) - Math.min(...list) < 100, JSON.stringify(starts));
});

test("a page that cannot reach the group carries on by itself", async () => {
  let clock = 0;
  const page = createSync({
    roomId: "a",
    now: () => clock,
    wait: async (ms) => { clock += ms; await new Promise((r) => setImmediate(r)); },
    call: async () => { throw new Error("offline"); },
  });
  assert.equal(await page.gate(4), 4);
  page.stop();
});
