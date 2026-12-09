// A free-flow role-play turn (ai: true): the character answers what the student really said. The script must say
// who the character is and keep a scripted reply for when the live one fails.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { spokenLines, validateLessonScript } from "../lib/autoclass-script.mjs";

const animalHomes = JSON.parse(readFileSync(new URL("./fixtures/animal-homes.json", import.meta.url), "utf8"));

const withRoleplay = (scene = {}, turn = {}) => {
  const input = structuredClone(animalHomes);
  input.scenes.splice(1, 0, {
    kind: "speak",
    sentence: "How much is this?",
    ask: "Talk to the stall boss.",
    again: "Nicely done!",
    npc: "A friendly fruit stall boss.",
    turns: [{ cue: "What would you like?", sentence: "How much is this?", reply: "Twenty dollars!", pick: "Let's pick someone!", ai: true, ...turn }],
    ...scene,
  });
  return validateLessonScript(input);
};

test("a free-flow turn keeps ai and the character", () => {
  const { ok, errors, script } = withRoleplay();
  assert.deepEqual(errors, []);
  assert.equal(ok, true);
  const scene = script.scenes[1];
  assert.equal(scene.npc, "A friendly fruit stall boss.");
  assert.equal(scene.turns[0].ai, true);
  assert.ok(spokenLines(script).includes("Twenty dollars!") || spokenLines(script).some((line) => line.includes("Twenty dollars")), "the fallback reply is voiced");
});

test("a free-flow turn needs a character and a scripted reply", () => {
  assert.equal(withRoleplay({ npc: undefined }).ok, false);
  assert.equal(withRoleplay({}, { reply: undefined }).ok, false);
  assert.equal(withRoleplay({}, { ai: "yes" }).ok, false);
  assert.equal(withRoleplay({}, { ai: false, reply: undefined }).ok, true, "a turn that is not free-flow needs neither");
});
