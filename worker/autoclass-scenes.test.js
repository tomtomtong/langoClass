// The live player's copy of the hand-drawn scenes (public/autoclass-scenes) must match the ones the rendered
// video uses (video-container/autoclass/scenes), and every scene a lesson can name must be drawable.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { SCENES } from "../public/autoclass-scenes/index.js";

const files = ["elephant-jump", "octopus-hearts", "seahorse-dad", "animal-homes"];

test("the live copies of the scenes match the video's", () => {
  for (const f of files) {
    const live = readFileSync(new URL(`../public/autoclass-scenes/${f}.js`, import.meta.url), "utf8");
    const video = readFileSync(new URL(`../video-container/autoclass/scenes/${f}.mjs`, import.meta.url), "utf8");
    assert.equal(live, video, `${f}: public/autoclass-scenes/${f}.js differs from video-container/autoclass/scenes/${f}.mjs`);
  }
});

test("every scene draws an svg and a timeline script that runs on a gsap-like timeline", () => {
  const names = ["elephant-jump", "octopus-hearts", "seahorse-dad", "home-nest", "home-hive", "home-river", "home-burrow", "home-cave", "home-pond"];
  assert.deepEqual(Object.keys(SCENES).sort(), [...names].sort());
  for (const name of names) {
    const art = SCENES[name]("sc", { at: 0, go: 1, leave: 90 });
    assert.match(art.svg, /^<svg[^>]*class="scene-svg"/, name);
    const calls = [];
    const tl = new Proxy({}, { get: (_, method) => (...args) => calls.push([method, ...args]) });
    new Function("tl", art.lines)(tl);
    assert.ok(calls.length > 5, `${name} moves`);
  }
});
