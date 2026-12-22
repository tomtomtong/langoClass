// Several places playing one lesson in step (docs/autoclass-lesson-rules.md "Several places at once"):
// the rules, as plain functions over one group's `sync` data. GroupDurableObject (worker/group.js) keeps
// the data and tells every place about each change; the page's side is public/autoclass-sync.js.
//
// A lesson is a row of steps: 0 is the intro, then one per scene, then the ending. A place that has
// finished a step reports itself ready for the next one, and the next one is let go for everybody at one
// moment (`goAt`) once all of them are ready. A place that takes too long is left behind, and comes back
// in at the next step. Scenes differ in length from class to class (answers, questions for Tommy), so
// this is what keeps the places together.
//
//   { run, status: "lobby" | "running", leader, step, steps, goAt, paused, firstAt,
//     rooms: { [roomId]: { ready, behind, offlineSince } } }

export const START_LEAD_MS = 4000; // "3, 2, 1" before the intro
export const STEP_LEAD_MS = 1200; // long enough for the news to reach every place first
export const START_WAIT_MS = 20 * 1000; // a place still loading holds the start at most this long
export const STEP_WAIT_MS = 90 * 1000; // a slower class holds the others at most this long
export const LATE_MS = 5000; // a place this late may still start the step; later than that it skips it
export const LEADER_GONE_MS = 15 * 1000; // a refresh keeps the lead; a longer absence passes it on
const STEPS_MAX = 500;

export function joinSync(group, roomId, now) {
  const sync = (group.sync ||= {
    run: now, // later classes have a higher one, even after the group was cleared
    status: "lobby",
    leader: roomId,
    step: -1,
    steps: 0,
    goAt: 0,
    paused: false,
    firstAt: 0,
    rooms: {},
  });
  // Coming in when the class is running, it is not waited for until it says it is ready.
  sync.rooms[roomId] ||= { ready: -1, behind: sync.status === "running", offlineSince: 0 };
  return sync;
}

// A place has left, or has finished the lesson. The last one out clears the way for the next class.
export function leaveSync(group, roomId, now) {
  const sync = group.sync;
  if (!sync?.rooms[roomId]) return;
  delete sync.rooms[roomId];
  if (!Object.keys(sync.rooms).length) {
    delete group.sync;
    return;
  }
  tickSync(group, now);
}

export function offlineSync(group, roomId, now) {
  const room = group.sync?.rooms[roomId];
  if (!room) return;
  room.offlineSince ||= now;
  tickSync(group, now);
}

// Any word from a place shows it is there.
export function seenSync(group, roomId, now) {
  const room = group.sync?.rooms[roomId];
  if (!room) return false;
  room.offlineSince = 0;
  tickSync(group, now);
  return true;
}

export function startSync(group, roomId, steps, now) {
  const sync = group.sync;
  if (sync.leader !== roomId) return { ok: false, error: "Another place starts the class." };
  if (sync.status === "running") return { ok: true };
  sync.status = "running";
  sync.steps = Math.max(1, Math.min(STEPS_MAX, Math.floor(Number(steps)) || 1));
  sync.firstAt = now;
  tickSync(group, now);
  return { ok: true };
}

export function pauseSync(group, roomId, paused, now) {
  const sync = group.sync;
  if (sync.leader !== roomId) return { ok: false, error: "Another place runs the class." };
  if (sync.status !== "running") return { ok: true };
  sync.paused = Boolean(paused);
  if (!sync.paused && sync.firstAt) sync.firstAt = now; // the pause does not count as waiting
  tickSync(group, now);
  return { ok: true };
}

// A place is ready for `step`. `target` is the step it should play next: the same one, or a later one if
// the others have gone on without it.
export function readySync(group, roomId, step, now) {
  const sync = group.sync;
  const room = sync.rooms[roomId];
  let target = Math.max(0, Math.floor(Number(step)) || 0);
  if (sync.status === "running" && target <= sync.step) {
    const last = sync.step >= sync.steps - 1;
    const inTime = target === sync.step && now <= sync.goAt + LATE_MS;
    if (!inTime) target = last ? sync.step : sync.step + 1;
  }
  room.ready = target;
  room.behind = false;
  if (sync.status === "running" && target > sync.step) sync.firstAt ||= now;
  tickSync(group, now);
  return { ok: true, target };
}

// Passes the lead on if its place has gone, and lets the next step go when it is time.
export function tickSync(group, now) {
  const sync = group.sync;
  if (!sync) return;
  const leader = sync.rooms[sync.leader];
  if (!leader || (leader.offlineSince && now - leader.offlineSince >= LEADER_GONE_MS)) {
    const next = Object.keys(sync.rooms).find((id) => !sync.rooms[id].offlineSince);
    if (next) sync.leader = next;
    else if (!leader) sync.leader = Object.keys(sync.rooms)[0];
  }
  if (sync.status !== "running" || sync.paused || sync.step >= sync.steps - 1) return;
  const next = sync.step + 1;
  const active = Object.values(sync.rooms).filter((room) => !room.offlineSince && !room.behind);
  const waiting = active.filter((room) => room.ready >= next);
  if (!waiting.length) return;
  if (waiting.length < active.length) {
    if (now - sync.firstAt < (next === 0 ? START_WAIT_MS : STEP_WAIT_MS)) return;
    for (const room of active) if (room.ready < next) room.behind = true;
  }
  sync.step = next;
  sync.goAt = now + (next === 0 ? START_LEAD_MS : STEP_LEAD_MS);
  sync.firstAt = 0;
}

// What every place is told.
export function syncView(group) {
  const sync = group.sync;
  if (!sync) return null;
  const active = Object.values(sync.rooms).filter((room) => !room.offlineSince && !room.behind);
  return {
    run: sync.run,
    status: sync.status,
    leader: sync.leader,
    step: sync.step,
    goAt: sync.goAt,
    paused: sync.paused,
    rooms: Object.keys(sync.rooms).length,
    active: active.length,
    ready: active.filter((room) => room.ready > sync.step).length,
  };
}
