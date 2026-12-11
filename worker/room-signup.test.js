import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createRoomState } from "./room-state.js";
import { applyRoomEvent } from "./room-events.js";
import { validateLessonScript } from "../lib/autoclass-script.mjs";
import { signUpLink } from "../lib/signup-link.mjs";

const LINK = "https://newcms.lango.ai/join/P1x2NI5qDq9ot9JkBUGgRNwI";
const hostCtx = { socketId: "host-1", role: "host", now: 2000, pick: () => 0 };
const fresh = () => createRoomState({ roomId: "123456", teacherId: 835, classItem: { id: 62, name: "x" }, now: 1000 });
const hostWith = (state, data) => applyRoomEvent(state, { event: "host_session", data: { roomId: "123456", ...data } }, hostCtx).state;
const join = (state) => applyRoomEvent(state, { event: "join_session", data: { roomId: "123456", displayName: "陳伯" } }, { socketId: "s-1", now: 3000, pick: () => 0 });

test("only an https link on lango.ai is a sign-up link", () => {
  assert.equal(signUpLink(LINK), LINK);
  assert.equal(signUpLink("  https://lango.ai/join/x  "), "https://lango.ai/join/x");
  for (const bad of ["", null, "http://newcms.lango.ai/join/x", "https://evil.example/join/x", "https://lango.ai.evil.example/x", "https://notlango.ai/x", "javascript:alert(1)", "https://u:p@newcms.lango.ai/x", "not a url", `https://newcms.lango.ai/${"a".repeat(400)}`]) {
    assert.equal(signUpLink(bad), "", String(bad));
  }
});

test("the room passes the lesson's sign-up link to phones, and keeps it when a reconnect says nothing", () => {
  assert.equal(join(hostWith(fresh(), { uiLocale: "yue" })).ack.signUp, "");
  const withLink = join(hostWith(fresh(), { signUp: LINK }));
  assert.equal(withLink.ack.signUp, LINK);
  assert.equal(withLink.broadcasts.find((b) => b.event === "session_lobby_update").data.signUp, LINK);
  assert.equal(join(hostWith(hostWith(fresh(), { signUp: LINK }), {})).ack.signUp, LINK);
  // A host cannot send students anywhere else.
  assert.equal(join(hostWith(fresh(), { signUp: "https://evil.example/x" })).ack.signUp, "");
  // A lesson without one clears it.
  assert.equal(join(hostWith(hostWith(fresh(), { signUp: LINK }), { signUp: "" })).ack.signUp, "");
});

test("a lesson script may carry a sign-up link", () => {
  const lesson = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/cantonese-trial-daily-life.json", import.meta.url), "utf8"));
  assert.equal(validateLessonScript(lesson).script.signUpUrl, LINK);
  const { signUpUrl, ...plain } = lesson;
  assert.equal("signUpUrl" in validateLessonScript(plain).script, false);
  const bad = validateLessonScript({ ...lesson, signUpUrl: "https://evil.example/x" });
  assert.equal(bad.ok, false);
  assert.deepEqual(bad.errors.map((e) => e.path), ["signUpUrl"]);
});
