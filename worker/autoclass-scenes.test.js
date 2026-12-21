// The live player's copy of the hand-drawn scenes (public/autoclass-scenes) must match the ones the rendered
// video uses (video-container/autoclass/scenes), and every scene a lesson can name must be drawable.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { SCENES } from "../public/autoclass-scenes/index.js";
import { STAGE_SCENES, XMAS_STAGE_SCENES, SCI_STAGE_SCENES, KIDS_TRIVIA_STAGE_SCENES, MONEY_STAGE_SCENES, MACHINE_STAGE_SCENES, AI_SCAM_STAGE_SCENES, HANZI_STORY_STAGE_SCENES, GITA_STORY_STAGE_SCENES } from "../lib/autoclass-script.mjs";

const files = ["elephant-jump", "octopus-hearts", "seahorse-dad", "animal-homes"];

test("the live copies of the scenes match the video's", () => {
  for (const f of files) {
    const live = readFileSync(new URL(`../public/autoclass-scenes/${f}.js`, import.meta.url), "utf8");
    const video = readFileSync(new URL(`../video-container/autoclass/scenes/${f}.mjs`, import.meta.url), "utf8");
    assert.equal(live, video, `${f}: public/autoclass-scenes/${f}.js differs from video-container/autoclass/scenes/${f}.mjs`);
  }
});

test("every scene draws an svg and a timeline script that runs on a gsap-like timeline", () => {
  const names = ["elephant-jump", "octopus-hearts", "seahorse-dad", "butterfly-flutter", "home-nest", "home-hive", "home-river", "home-burrow", "home-cave", "home-pond", ...XMAS_STAGE_SCENES, ...SCI_STAGE_SCENES, ...KIDS_TRIVIA_STAGE_SCENES, ...MONEY_STAGE_SCENES, ...MACHINE_STAGE_SCENES, ...AI_SCAM_STAGE_SCENES, ...HANZI_STORY_STAGE_SCENES, ...GITA_STORY_STAGE_SCENES];
  assert.deepEqual([...STAGE_SCENES].sort(), [...names].sort(), "a lesson may name exactly the scenes the frame can draw");
  // the closing recap's little moving animals are drawn by the frame too, but a lesson cannot name them as a scene
  const icons = [...["nest", "hive", "river", "burrow", "cave", "pond"].map((h) => `icon-${h}`), "fx-confetti"];
  assert.deepEqual(Object.keys(SCENES).sort(), [...names, ...icons].sort());
  for (const name of [...names, ...icons]) {
    const art = SCENES[name]("sc", { at: 0, go: 1, leave: 90 });
    assert.match(art.svg, /^<svg[^>]*class="scene-svg"/, name);
    const calls = [];
    const tl = new Proxy({}, { get: (_, method) => (...args) => calls.push([method, ...args]) });
    new Function("tl", art.lines)(tl);
    assert.ok(calls.length > (name.startsWith("icon-") ? 2 : 5), `${name} moves`);
  }
});

test("the live lesson scenes give every element they move an id, and ids are unique", () => {
  for (const name of [...XMAS_STAGE_SCENES, ...SCI_STAGE_SCENES, ...KIDS_TRIVIA_STAGE_SCENES, ...MONEY_STAGE_SCENES, ...MACHINE_STAGE_SCENES, ...AI_SCAM_STAGE_SCENES, ...HANZI_STORY_STAGE_SCENES, ...GITA_STORY_STAGE_SCENES]) {
    const art = SCENES[name]("sc", { at: 0, go: 1, leave: 90 });
    const ids = [...art.svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${name}: duplicate ids`);
    for (const m of art.lines.matchAll(/#(sc-[\w-]+)/g)) assert.ok(ids.includes(m[1]), `${name}: #${m[1]} is moved but not drawn`);
    assert.doesNotMatch(art.svg, /stroke="[^"]*"[^>]*\sstroke="/, `${name}: an element has two strokes`);
  }
});
