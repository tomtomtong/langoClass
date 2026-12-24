// The studio's save (public/autoclass-studio.js): words typed while a save is on its way are never lost, and what
// comes back never lands in another lesson. The page is a browser script, so its save() is run here on its own.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../public/autoclass-studio.js", import.meta.url), "utf8");
const saveSource = source.slice(source.indexOf("  async function save({ quiet = false } = {}) {"), source.indexOf("  function renderSave(busy)"));

function studio(script, { dirty = false } = {}) {
  const state = { id: script.id, script, dirty, acks: new Set(), saving: false };
  const calls = [];
  const removed = [];
  const nothing = () => {};
  const api = (path, { body }) =>
    new Promise((resolve, reject) => {
      const sent = structuredClone(body);
      calls.push({ path, sent, answer: () => resolve({ lesson: { id: sent.id, script: sent }, warnings: [] }), fail: (err) => reject(err) });
    });
  const names = ["state", "api", "renderSave", "renderForm", "renderCheck", "renderRender", "showFieldErrors", "setError", "localStorage", "DRAFT_KEY", "t", "draftTimer"];
  const save = new Function(...names, `${saveSource}\nreturn save;`)(
    state, api, nothing, nothing, nothing, nothing, nothing, nothing, { removeItem: (key) => removed.push(key) }, (id) => id, (key) => key, null
  );
  return { state, save, calls, removed };
}

for (const quiet of [true, false]) {
  test(`words typed during a ${quiet ? "check on opening" : "save"} are kept and still marked unsaved`, async () => {
    const { state, save, calls, removed } = studio({ id: "a", say: "old" }, { dirty: !quiet });
    const saving = save({ quiet });
    state.script.say = "new words";
    state.dirty = true;
    calls[0].answer();
    await saving;
    assert.equal(state.script.say, "new words");
    assert.equal(state.dirty, true);
    assert.deepEqual(removed, [], "the copy on this computer stays until they are saved");
  });
}

test("a save with nothing typed meanwhile is done", async () => {
  const { state, save, calls, removed } = studio({ id: "a", say: "new" }, { dirty: true });
  const saving = save();
  calls[0].answer();
  await saving;
  assert.equal(state.dirty, false);
  assert.deepEqual(removed, ["a"]);
});

test("pressing save while one is on its way saves the newer words after it", async () => {
  const { state, save, calls } = studio({ id: "a", say: "old" });
  const saving = save({ quiet: true });
  state.script.say = "new words";
  state.dirty = true;
  await save();
  assert.equal(calls.length, 1);
  calls[0].answer();
  await saving;
  assert.equal(calls.length, 2);
  assert.equal(calls[1].sent.say, "new words");
  calls[1].answer();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(state.dirty, false);
});

test("a save that comes back after another lesson was opened leaves that lesson alone, and it gets its own check", async () => {
  const { state, save, calls } = studio({ id: "a", say: "lesson a" }, { dirty: true });
  const saving = save();
  Object.assign(state, { id: "b", script: { id: "b", say: "lesson b" }, dirty: false });
  calls[0].answer();
  await saving;
  assert.equal(state.script.say, "lesson b");
  assert.match(calls[1].path, /lessons\/b$/);
  assert.equal(calls[1].sent.say, "lesson b");
});
