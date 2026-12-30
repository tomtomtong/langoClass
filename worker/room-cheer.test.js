// Uncle Tommy thanking the students who got it right, by name (room-cheer.js).
import assert from "node:assert/strict";
import test from "node:test";
import { CHEER_COUNT, cheerLine, requestCheer, applyCheerJob, MAX_CHEER_NAMES } from "./room-cheer.js";

const host = { role: "host", socketId: "host-1", caps: { speech: true } };
const state = () => ({ session: { variant: "" } });

test("the line names everyone, in the lesson's language", () => {
  assert.equal(cheerLine(["Ada"], "yue"), "Ada，做得好呀，好叻！");
  assert.equal(cheerLine(["Ada", "Bo", "Cy"], "yue"), "多謝 Ada、Bo 同 Cy，做得好好！");
  assert.equal(cheerLine(["Ada", "Bo", "Cy"], "zh"), "谢谢 Ada、Bo 和 Cy，做得真好！");
  assert.equal(cheerLine(["Ada", "Bo"], "ja"), "Adaさん、Boさん、よくできました！");
  assert.equal(cheerLine(["Ada", "Bo"], "en"), "Well done, Ada and Bo!");
  assert.equal(cheerLine(["$&"], "en"), "Well done, $&!");
});

test("every language has its own wordings, each with the names in it", () => {
  for (const language of ["yue", "zh", "ja", "en"]) {
    for (const names of [["Ada"], ["Ada", "Bo"]]) {
      const lines = Array.from({ length: CHEER_COUNT }, (_, i) => cheerLine(names, language, i));
      assert.equal(new Set(lines).size, CHEER_COUNT, language);
      for (const line of lines) names.forEach((name) => assert.ok(line.includes(name), line));
    }
  }
});

test("a class hears every wording before one comes back, and never the same one twice running", () => {
  const room = state();
  const said = Array.from({ length: CHEER_COUNT * 6 }, () => requestCheer(room, { names: ["Ada"], lesson: { language: "yue" } }, host).jobs[0].say);
  for (let i = 0; i < said.length; i += CHEER_COUNT) assert.equal(new Set(said.slice(i, i + CHEER_COUNT)).size, CHEER_COUNT);
  said.forEach((line, i) => i && assert.notEqual(line, said[i - 1]));
});

test("the host gets a voiced line back for at most three names", () => {
  const sent = requestCheer(state(), { names: ["A", "B", "C", "D"], lesson: { language: "yue" } }, host);
  assert.equal(sent.ack.pending, true);
  assert.equal(sent.jobs[0].kind, "result-cheer");
  assert.equal(sent.jobs[0].names.length, MAX_CHEER_NAMES);
  const done = applyCheerJob(state(), sent.jobs[0], {});
  assert.equal(done.broadcasts[0].hostOnly, true);
  assert.equal(done.broadcasts[0].data.audioContent, null);
});

test("no names, no voice or a non-host asks for nothing", () => {
  assert.equal(requestCheer(state(), { names: [] }, host).ack.pending, false);
  assert.equal(requestCheer(state(), { names: ["A"] }, { ...host, caps: {} }).ack.pending, false);
  assert.equal(requestCheer(state(), { names: ["A"] }, { role: "session_player", playerId: "x" }).ack.ok, false);
});
