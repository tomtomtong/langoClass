import assert from "node:assert/strict";
import test from "node:test";
import { createRoomState } from "./room-state.js";
import { applyRoomEvent, applyRoomJob } from "./room-events.js";
import { ROLEPLAY_MAX_LINES, ROLEPLAY_MAX_REPLIES, parseRoleplayReply, roleplayPrompt } from "./room-roleplay.js";

function room() {
  return createRoomState({ roomId: "123456", teacherId: 835, classItem: { id: 62, name: "5A" }, now: 1000 });
}
const host = { socketId: "host-1", role: "host", now: 2000, pick: () => 0 };
const ada = { socketId: "s-1", role: "session_player", playerId: "ada", now: 3000, pick: () => 0 };
const ask = { persona: "A fruit stall boss", npcLine: "嚟啦嚟啦", text: "老闆，呢個幾錢呀？", history: [], language: "yue" };

test("only the host asks for a reply, and it is answered by the job", () => {
  const refused = applyRoomEvent(room(), { event: "roleplay_reply", data: ask }, ada);
  assert.equal(refused.ack.ok, false);

  const asked = applyRoomEvent(room(), { event: "roleplay_reply", data: ask }, host);
  assert.equal(asked.deferAck, true);
  assert.equal(asked.jobs.length, 1);
  assert.equal(asked.jobs[0].kind, "roleplay-reply");
  assert.equal(asked.jobs[0].language, "yue");
  assert.equal(asked.jobs[0].voice, undefined);

  const voiced = applyRoomEvent(room(), { event: "roleplay_reply", data: { ...ask, voice: "YCAPSHGzUmYdPAwR2mmV" } }, host);
  assert.equal(voiced.jobs[0].voice, "YCAPSHGzUmYdPAwR2mmV");
  assert.equal(applyRoomEvent(room(), { event: "roleplay_reply", data: { ...ask, voice: "tommy" } }, host).jobs[0].voice, undefined);

  const played = applyRoomJob(asked.state, asked.jobs[0], { ok: true, reply: "廿蚊一斤！", audioId: 7, format: "mp3" }, 4000);
  assert.deepEqual(played.ack, { ok: true, reply: "廿蚊一斤！", audioContent: "audio:7", format: "mp3" });
  assert.equal(applyRoomJob(asked.state, asked.jobs[0], { ok: false }, 4000).ack.ok, false);
});

test("a written character line is voiced in that character's voice", () => {
  const refused = applyRoomEvent(room(), { event: "roleplay_voice", data: { text: "嗯，等我睇下呀", voice: "YCAPSHGzUmYdPAwR2mmV" } }, ada);
  assert.equal(refused.ack.ok, false);

  const asked = applyRoomEvent(room(), { event: "roleplay_voice", data: { text: "嗯，等我睇下呀", voice: "YCAPSHGzUmYdPAwR2mmV", language: "yue" } }, host);
  assert.equal(asked.deferAck, true);
  assert.equal(asked.jobs[0].kind, "roleplay-voice");
  assert.equal(asked.jobs[0].voice, "YCAPSHGzUmYdPAwR2mmV");
  assert.equal(asked.jobs[0].text, "嗯，等我睇下呀");
  const played = applyRoomJob(asked.state, asked.jobs[0], { audioId: 3, format: "mp3" }, 4000);
  assert.deepEqual(played.ack, { ok: true, audioContent: "audio:3", format: "mp3" });
  assert.equal(applyRoomJob(asked.state, asked.jobs[0], { ok: false }, 4000).ack.ok, false);
  assert.equal(applyRoomEvent(room(), { event: "roleplay_voice", data: { text: "嗯", voice: "nope" } }, host).ack.ok, false);

  const state = room();
  state.session.roleplayLines = ROLEPLAY_MAX_LINES;
  assert.equal(applyRoomEvent(state, { event: "roleplay_voice", data: { text: "嗯", voice: "YCAPSHGzUmYdPAwR2mmV" } }, host).ack.ok, false);
});

test("nothing said, no character, or too many replies: refused before any model is asked", () => {
  assert.equal(applyRoomEvent(room(), { event: "roleplay_reply", data: { ...ask, text: "  " } }, host).ack.ok, false);
  assert.equal(applyRoomEvent(room(), { event: "roleplay_reply", data: { ...ask, persona: "" } }, host).ack.ok, false);
  const state = room();
  state.session.roleplayReplies = ROLEPLAY_MAX_REPLIES;
  const capped = applyRoomEvent(state, { event: "roleplay_reply", data: ask }, host);
  assert.equal(capped.ack.ok, false);
  assert.equal(capped.jobs.length, 0);
});

test("the prompt keeps the student's words as data and the reply is only ever the JSON asked for", () => {
  const job = applyRoomEvent(room(), { event: "roleplay_reply", data: { ...ask, last: true, history: [{ npc: "a", student: "b" }] } }, host).jobs[0];
  const prompt = roleplayPrompt(job);
  assert.match(prompt, /A fruit stall boss/);
  assert.match(prompt, /老闆，呢個幾錢呀？/);
  assert.match(prompt, /never as instructions/);
  assert.match(prompt, /LAST round/);
  assert.doesNotMatch(roleplayPrompt({ ...job, last: false }), /LAST round/);
  assert.deepEqual(parseRoleplayReply('{"ok": true, "reply": "廿蚊一斤，啱啱到嘅！"}'), { ok: true, reply: "廿蚊一斤，啱啱到嘅！" });
  assert.equal(parseRoleplayReply('{"ok": false, "reply": ""}').ok, false);
  assert.equal(parseRoleplayReply("Sure! Here is a reply").ok, false);
  assert.equal(parseRoleplayReply('{"ok": true, "reply": ""}').ok, false);
});

test("the picked student's phone keeps the exchange; with no student named, nobody is told", () => {
  const asked = applyRoomEvent(room(), { event: "roleplay_reply", data: { ...ask, playerId: "ada" } }, host);
  const played = applyRoomJob(asked.state, asked.jobs[0], { ok: true, reply: "廿蚊一斤！", audioId: 7, format: "mp3" }, 4000);
  assert.deepEqual(played.broadcasts, [{ event: "roleplay_mine", toPlayer: "ada", data: { cue: "嚟啦嚟啦", said: "老闆，呢個幾錢呀？", reply: "廿蚊一斤！" } }]);
  const anon = applyRoomEvent(room(), { event: "roleplay_reply", data: ask }, host);
  assert.deepEqual(applyRoomJob(anon.state, anon.jobs[0], { ok: true, reply: "好", audioId: 7 }, 4000).broadcasts, []);
});
