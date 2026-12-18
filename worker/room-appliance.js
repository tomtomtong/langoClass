// A play-along machine (an autoclass `appliance` scene, lib/autoclass-script.mjs): the big screen
// shows a figure (public/figures/<name>.html, e.g. a washing machine) and every phone runs its own
// copy, pressing the steps in the machine's order. Nobody is marked wrong and nothing is scored:
// the room only counts how far each student has got, so the screen can show names and a count.
//
//   start_appliance { id, figure, title, steps: [{ id, text }], seconds }
//                                   host only; 2 to 6 steps. Told to everyone as "appliance_state".
//   send_appliance_step { id, step } student; the step they just did. It counts when it is the next
//                                   one in the order, so a step pressed too early is "not yet", never
//                                   "wrong": the ack says which step is next.
//   end_appliance {}                host only; told to everyone as "appliance_state" { open: false }.
//
// After every counted step the host gets "appliance_progress": each student's steps done, how many
// have finished, and `lead` (the most steps anyone has done), which the big screen's machine follows.
import { clip, done, isHost, isStudent } from "./room-core.js";

const MIN_STEPS = 2;
// A writing scene (figure "write") has one step per character, and a lesson may teach just one.
const MIN_WRITE_STEPS = 1;
const MAX_STEPS = 6;
const MIN_SECONDS = 20;
const MAX_SECONDS = 300;
const DEFAULT_SECONDS = 120;
const STEP_ID = /^[a-z][a-z0-9-]{0,19}$/;

export function startAppliance(state, data, ctx) {
  if (!isHost(ctx)) return done(state, { ack: { ok: false, error: "Only the host can start a play-along." } });
  const steps = (Array.isArray(data.steps) ? data.steps : []).slice(0, MAX_STEPS).map((step) => ({ id: clip(step?.id, 20), text: clip(step?.text, 40) }));
  const ids = steps.map((step) => step.id);
  const figure = clip(data.figure, 30).toLowerCase();
  const minSteps = figure === "write" ? MIN_WRITE_STEPS : MIN_STEPS;
  if (steps.length < minSteps || !ids.every((id) => STEP_ID.test(id)) || new Set(ids).size !== ids.length) {
    return done(state, { ack: { ok: false, error: `A play-along needs ${minSteps} to ${MAX_STEPS} different steps.` } });
  }
  if (!/^[a-z][a-z0-9-]{0,29}$/.test(figure)) return done(state, { ack: { ok: false, error: "Pick a figure." } });
  const asked = Number(data.seconds);
  const seconds = Number.isInteger(asked) ? Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, asked)) : DEFAULT_SECONDS;
  const id = clip(data.id, 64) || `appliance-${ctx.now}`;
  state.session.appliance = {
    id,
    figure,
    title: clip(data.title, 120) || "Play along",
    steps,
    seconds,
    startedAt: ctx.now,
    endsAt: ctx.now + seconds * 1000,
    open: true,
    players: {},
  };
  const run = state.session.appliance;
  return done(state, {
    ack: { ok: true, id, endsAt: run.endsAt, msLeft: seconds * 1000 },
    broadcasts: [stateEvent(run, ctx.now), progressEvent(state, run)],
  });
}

export function sendApplianceStep(state, data, ctx) {
  const run = state.session.appliance;
  if (!run?.open || (data.id && data.id !== run.id) || ctx.now > run.endsAt) {
    return done(null, { ack: { ok: false, error: "The play-along has finished." } });
  }
  if (!isStudent(ctx)) return done(null, { ack: { ok: false, error: "Join the class first." } });
  const player = run.players[ctx.playerId] || { name: nameOf(state, ctx.playerId), done: 0 };
  const next = run.steps[player.done];
  // Already finished, or a step that is not the next one: not an error, just not counted.
  if (!next || data.step !== next.id) {
    return done(null, { ack: { ok: true, counted: false, done: player.done, total: run.steps.length, next: next?.id || null } });
  }
  player.done += 1;
  if (player.done === run.steps.length) player.finishedAt = ctx.now;
  run.players[ctx.playerId] = player;
  return done(state, {
    ack: { ok: true, counted: true, done: player.done, total: run.steps.length, next: run.steps[player.done]?.id || null },
    broadcasts: [progressEvent(state, run)],
  });
}

export function endAppliance(state, data, ctx) {
  if (!isHost(ctx)) return done(state, { ack: { ok: false, error: "Only the host can end a play-along." } });
  const run = state.session.appliance;
  if (!run) return done(null, { ack: { ok: true, players: [] } });
  const results = resultsOf(state, run);
  return done(state, { ack: { ok: true, id: run.id, ...results }, broadcasts: closeAppliance(state) });
}

// Closes the play-along, if there is one, and returns what to tell the room. Starting the next
// exercise calls this too, so a machine never sits on top of the next question.
export function closeAppliance(state) {
  const run = state.session.appliance;
  if (!run) return [];
  delete state.session.appliance;
  // Each student who took part hears how far they got (a machine's steps, or a writing scene's
  // characters), for their own class report (useClassReport).
  const mine = Object.entries(run.players || {}).map(([playerId, player]) => ({
    event: "appliance_mine",
    toPlayer: playerId,
    data: { id: run.id, figure: run.figure, title: run.title, steps: run.steps.map((step) => step.text), done: player.done || 0 },
  }));
  return [{ event: "appliance_state", data: { id: run.id, open: false } }, ...mine];
}

// What a student who joins (or reloads) during a play-along needs to carry on where they were.
export function applianceForStudent(state, playerId, now) {
  const run = state.session.appliance;
  if (!run?.open) return null;
  return { ...stateEvent(run, now).data, done: run.players[playerId]?.done || 0 };
}

// Furthest first, then who got there first, then name.
export function resultsOf(state, run) {
  const total = run.steps.length;
  const players = (state.session.participants || []).map((participant) => ({
    id: participant.userId,
    name: participant.displayName || "Student",
    done: run.players[participant.userId]?.done || 0,
    finishedAt: run.players[participant.userId]?.finishedAt || 0,
  }));
  for (const [id, entry] of Object.entries(run.players)) {
    if (!players.some((item) => item.id === id)) players.push({ id, name: entry.name || "Student", done: entry.done, finishedAt: entry.finishedAt || 0 });
  }
  players.sort((a, b) => b.done - a.done || (a.finishedAt || Infinity) - (b.finishedAt || Infinity) || String(a.name).localeCompare(String(b.name)));
  return { total, players: players.map((player) => ({ ...player, finished: player.done === total })) };
}

// msLeft rather than a clock time: a phone's clock can be well off the room's.
function stateEvent(run, now) {
  return {
    event: "appliance_state",
    data: { id: run.id, open: true, figure: run.figure, title: run.title, steps: run.steps, seconds: run.seconds, startedAt: run.startedAt, msLeft: Math.max(0, run.endsAt - now) },
  };
}

function progressEvent(state, run) {
  const { players, total } = resultsOf(state, run);
  return {
    event: "appliance_progress",
    hostOnly: true,
    data: {
      id: run.id,
      total,
      players,
      lead: players.reduce((most, player) => Math.max(most, player.done), 0),
      finished: players.filter((player) => player.finished).length,
    },
  };
}

function nameOf(state, playerId) {
  const participant = (state.session.participants || []).find((item) => item.userId === playerId);
  return participant?.displayName || "Student";
}
