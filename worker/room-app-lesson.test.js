import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createRoomState } from "./room-state.js";
import { applyRoomEvent } from "./room-events.js";
import { spokenLines, validateLessonScript } from "../lib/autoclass-script.mjs";
import { practiceForRoom, practiceLink, signUpLink } from "../lib/signup-link.mjs";

const URL_ = "https://lango-ielts-demo.langolearningapp.workers.dev/";
const practice = { url: URL_, title: "Lesson 1: Before the First Call", note: "16 short activities.", open: false };
const hostCtx = { socketId: "host-1", role: "host", now: 2000, pick: () => 0 };
const fresh = () => createRoomState({ roomId: "123456", teacherId: 835, classItem: { id: 62, name: "x" }, now: 1000 });
const send = (state, event, data) => applyRoomEvent(state, { event, data: { roomId: "123456", ...data } }, hostCtx).state;
const join = (state) => applyRoomEvent(state, { event: "join_session", data: { roomId: "123456", displayName: "Ann" } }, { socketId: "s-1", now: 3000, pick: () => 0 });

test("a practice link is on lango.ai or the open IELTS demo, and nowhere else", () => {
  assert.equal(practiceLink(URL_), URL_);
  assert.equal(practiceLink("https://app.lango.ai/x"), "https://app.lango.ai/x");
  assert.equal(signUpLink(URL_), "", "the demo is not a sign-up page");
  for (const bad of ["http://lango-ielts-demo.langolearningapp.workers.dev/", "https://other.langolearningapp.workers.dev/", "https://evil.example/", "javascript:alert(1)", ""]) assert.equal(practiceLink(bad), "", bad);
  assert.equal(practiceForRoom({ url: "https://evil.example/", title: "x" }), null);
  assert.equal(practiceForRoom({ url: URL_, title: "" }), null);
});

test("the room gives the phones the practice, open once the big screen shows it", () => {
  assert.equal(join(fresh()).ack.practice, null);
  let state = send(fresh(), "host_session", { practice });
  assert.deepEqual(join(state).ack.practice, practice);
  state = send(state, "host_session", { practice: { ...practice, open: true } });
  assert.equal(join(state).ack.practice.open, true);
  assert.equal(join(state).broadcasts.find((b) => b.event === "session_lobby_update").data.practice.open, true);
  // A reconnect that says nothing keeps it; another exercise puts the button away; a lesson without one clears it.
  assert.equal(join(send(state, "host_session", {})).ack.practice.open, true);
  assert.equal(join(send(state, "start_next_exercise", { exercise: { id: "v", type: "video", title: "x" } })).ack.practice.open, false);
  assert.equal(join(send(state, "host_session", { practice: null })).ack.practice, null);
});

test("a lesson may end on its practice page, whose line is voiced with the rest", () => {
  const lesson = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/ielts-adults-01.json", import.meta.url), "utf8"));
  const { ok, script } = validateLessonScript(lesson);
  assert.equal(ok, true);
  assert.equal(script.practice.url, URL_);
  assert.ok(spokenLines(script).includes(script.practice.say));
  const { practice: _, ...plain } = lesson;
  assert.equal("practice" in validateLessonScript(plain).script, false);
  const bad = validateLessonScript({ ...lesson, practice: { ...lesson.practice, url: "https://evil.example/" } });
  assert.deepEqual(bad.errors.map((e) => e.path), ["practice.url"]);
});
