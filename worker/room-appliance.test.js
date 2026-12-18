import assert from "node:assert/strict";
import test from "node:test";
import { createRoomState } from "./room-state.js";
import { applyRoomEvent } from "./room-events.js";

const host = { socketId: "host-1", role: "host", now: 10_000, pick: () => 0 };
const ada = { socketId: "s-1", role: "session_player", playerId: "ada", now: 11_000, pick: () => 0 };
const bo = { socketId: "s-2", role: "session_player", playerId: "bo", now: 11_000, pick: () => 0 };
const RUN = {
  id: "w1",
  figure: "washer",
  title: "Use the washing machine",
  seconds: 90,
  steps: [{ id: "load", text: "Put clothes in" }, { id: "soap", text: "Add soap" }, { id: "start", text: "Start" }],
};

function room() {
  const state = createRoomState({ roomId: "123456", teacherId: 835, classItem: { id: 62, name: "5A" }, now: 1000 });
  state.session.participants = [
    { userId: "ada", displayName: "Ada", online: true, joinedAt: 1 },
    { userId: "bo", displayName: "Bo", online: true, joinedAt: 1 },
  ];
  return state;
}
const started = () => applyRoomEvent(room(), { event: "start_appliance", data: RUN }, host).state;
function step(state, ctx, id, extra = {}) {
  const out = applyRoomEvent(state, { event: "send_appliance_step", data: { id: "w1", step: id, ...extra } }, ctx);
  return { ...out, state: out.state || state };
}

test("the host starts a play-along: everyone is told the steps, the host gets progress", () => {
  const out = applyRoomEvent(room(), { event: "start_appliance", data: RUN }, host);
  assert.equal(out.ack.ok, true);
  assert.equal(out.ack.msLeft, 90_000);
  const [stateEvent, progress] = out.broadcasts;
  assert.equal(stateEvent.event, "appliance_state");
  assert.deepEqual(stateEvent.data.steps, RUN.steps);
  assert.equal(typeof stateEvent.data.startedAt, "number"); // tells a new run from an old one with the same id
  assert.equal(stateEvent.data.figure, "washer");
  assert.equal(progress.event, "appliance_progress");
  assert.equal(progress.hostOnly, true);
  assert.equal(progress.data.lead, 0);
});

test("only the host starts one, and it needs 2 to 6 different steps", () => {
  assert.equal(applyRoomEvent(room(), { event: "start_appliance", data: RUN }, ada).ack.ok, false);
  const one = { ...RUN, steps: [RUN.steps[0]] };
  assert.equal(applyRoomEvent(room(), { event: "start_appliance", data: one }, host).ack.ok, false);
  const same = { ...RUN, steps: [RUN.steps[0], RUN.steps[0]] };
  assert.equal(applyRoomEvent(room(), { event: "start_appliance", data: same }, host).ack.ok, false);
  assert.equal(applyRoomEvent(room(), { event: "start_appliance", data: { ...RUN, figure: "" } }, host).ack.ok, false);
});

test("a writing scene with a single character still starts", () => {
  const one = { id: "w2", figure: "write", title: "Write 家", seconds: 90, steps: [{ id: "c1", text: "家" }] };
  assert.equal(applyRoomEvent(room(), { event: "start_appliance", data: one }, host).ack.ok, true);
});

test("steps count in order; a step pressed too early is not counted and says what is next", () => {
  let state = started();
  let out = step(state, ada, "soap");
  assert.equal(out.ack.ok, true);
  assert.equal(out.ack.counted, false);
  assert.equal(out.ack.next, "load");
  out = step(state, ada, "load");
  assert.equal(out.ack.counted, true);
  assert.equal(out.ack.done, 1);
  assert.equal(out.ack.next, "soap");
  assert.equal(out.broadcasts[0].data.lead, 1);
  state = out.state;
  out = step(state, ada, "load");
  assert.equal(out.ack.counted, false);
  assert.equal(out.ack.done, 1);
});

test("a student who does every step has finished; the lead follows the furthest student", () => {
  let state = started();
  state = step(state, ada, "load").state;
  state = step(state, bo, "load").state;
  state = step(state, ada, "soap").state;
  const last = step(state, ada, "start");
  assert.equal(last.ack.done, 3);
  assert.equal(last.ack.next, null);
  const progress = last.broadcasts[0].data;
  assert.equal(progress.lead, 3);
  assert.equal(progress.finished, 1);
  assert.deepEqual(progress.players.map((p) => [p.name, p.done, p.finished]), [["Ada", 3, true], ["Bo", 1, false]]);
});

test("steps after the time is up, from the host or to a finished play-along are refused", () => {
  const state = started();
  assert.equal(step(state, { ...ada, now: 10_000 + 91_000 }, "load").ack.ok, false);
  assert.equal(step(state, host, "load").ack.ok, false);
  const ended = applyRoomEvent(state, { event: "end_appliance", data: {} }, host);
  assert.equal(ended.ack.ok, true);
  assert.deepEqual(ended.broadcasts[0], { event: "appliance_state", data: { id: "w1", open: false } });
  assert.equal(step(ended.state, ada, "load").ack.ok, false);
});

test("a student who reloads during a play-along gets the steps and how far they had got", () => {
  const state = step(started(), ada, "load").state;
  const rejoined = applyRoomEvent(state, { event: "join_session", data: { userId: "ada", displayName: "Ada" } }, { ...ada, socketId: "s-9", now: 50_000 });
  assert.equal(rejoined.ack.ok, true);
  assert.equal(rejoined.ack.appliance.done, 1);
  assert.deepEqual(rejoined.ack.appliance.steps, RUN.steps);
  assert.equal(rejoined.ack.appliance.msLeft, 50_000, "the time left, not a clock time");
});

test("starting the next exercise or ending the exercise closes the play-along", () => {
  const next = applyRoomEvent(started(), { event: "start_next_exercise", data: { exercise: { id: "x", type: "video" } } }, host);
  assert.ok(next.broadcasts.some((b) => b.event === "appliance_state" && b.data.open === false));
  assert.equal(next.state.session.appliance, undefined);
  const ended = applyRoomEvent(started(), { event: "end_room_exercise", data: {} }, host);
  assert.ok(ended.broadcasts.some((b) => b.event === "appliance_state" && b.data.open === false));
  assert.equal(ended.state.session.appliance, undefined);
});

test("ending a play-along tells each student how far they got, for their report", () => {
  let state = started();
  state = step(state, ada, RUN.steps[0].id).state;
  const ended = applyRoomEvent(state, { event: "end_appliance", data: {} }, host);
  const mine = ended.broadcasts.filter((b) => b.event === "appliance_mine");
  assert.deepEqual(mine.map((b) => [b.toPlayer, b.data.done, b.data.steps.length]), [["ada", 1, RUN.steps.length]]);
});
