// The live player's copy of the hand-drawn scenes (public/autoclass-scenes) must match the ones the rendered
// video uses (video-container/autoclass/scenes), and every scene a lesson can name must be drawable.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { scenePictures } from "./autoclass-scene-pictures.js";
import { SCENES } from "../public/autoclass-scenes/index.js";
import { STAGE_SCENES, XMAS_STAGE_SCENES, SCI_STAGE_SCENES, SCI_STORY_STAGE_SCENES, SCI_STORY_ICONS, LAB_STAGE_SCENES, LAB_ICONS, JP_STAGE_SCENES, JP_ICONS, XM_STAGE_SCENES, XM_ICONS, KIDS_TRIVIA_STAGE_SCENES, MONEY_STAGE_SCENES, MACHINE_STAGE_SCENES, AI_SCAM_STAGE_SCENES, HANZI_STORY_STAGE_SCENES, GITA_STORY_STAGE_SCENES, HANZI_P1_STAGE_SCENES, WORKPLACE_STAGE_SCENES, HANZI_ICONS, HANZI_P1_ICONS, RUN_TRIVIA_STAGE_SCENES, RUN_TRIVIA_ICONS, AI_SCAM_ICONS } from "../lib/autoclass-script.mjs";

const files = ["elephant-jump", "octopus-hearts", "seahorse-dad", "animal-homes"];

test("the live copies of the scenes match the video's", () => {
  for (const f of files) {
    const live = readFileSync(new URL(`../public/autoclass-scenes/${f}.js`, import.meta.url), "utf8");
    const video = readFileSync(new URL(`../video-container/autoclass/scenes/${f}.mjs`, import.meta.url), "utf8");
    assert.equal(live, video, `${f}: public/autoclass-scenes/${f}.js differs from video-container/autoclass/scenes/${f}.mjs`);
  }
});

test("every scene draws an svg and a timeline script that runs on a gsap-like timeline", () => {
  const names = ["elephant-jump", "octopus-hearts", "seahorse-dad", "butterfly-flutter", "home-nest", "home-hive", "home-river", "home-burrow", "home-cave", "home-pond", ...XMAS_STAGE_SCENES, ...SCI_STAGE_SCENES, ...SCI_STORY_STAGE_SCENES, ...LAB_STAGE_SCENES, ...JP_STAGE_SCENES, ...XM_STAGE_SCENES, ...KIDS_TRIVIA_STAGE_SCENES, ...MONEY_STAGE_SCENES, ...MACHINE_STAGE_SCENES, ...AI_SCAM_STAGE_SCENES, ...HANZI_STORY_STAGE_SCENES, ...GITA_STORY_STAGE_SCENES, ...HANZI_P1_STAGE_SCENES, ...RUN_TRIVIA_STAGE_SCENES, ...WORKPLACE_STAGE_SCENES];
  assert.deepEqual([...STAGE_SCENES].sort(), [...names].sort(), "a lesson may name exactly the scenes the frame can draw");
  // the closing recap's little moving animals are drawn by the frame too, but a lesson cannot name them as a scene
  const icons = [...["nest", "hive", "river", "burrow", "cave", "pond", ...HANZI_ICONS, ...HANZI_P1_ICONS, ...RUN_TRIVIA_ICONS, ...AI_SCAM_ICONS, ...SCI_STORY_ICONS, ...LAB_ICONS, ...JP_ICONS, ...XM_ICONS].map((h) => `icon-${h}`), "fx-confetti"];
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
  for (const name of [...XMAS_STAGE_SCENES, ...SCI_STAGE_SCENES, ...SCI_STORY_STAGE_SCENES, ...LAB_STAGE_SCENES, ...JP_STAGE_SCENES, ...XM_STAGE_SCENES, ...KIDS_TRIVIA_STAGE_SCENES, ...MONEY_STAGE_SCENES, ...MACHINE_STAGE_SCENES, ...AI_SCAM_STAGE_SCENES, ...HANZI_STORY_STAGE_SCENES, ...GITA_STORY_STAGE_SCENES, ...HANZI_P1_STAGE_SCENES, ...RUN_TRIVIA_STAGE_SCENES, ...WORKPLACE_STAGE_SCENES]) {
    const art = SCENES[name]("sc", { at: 0, go: 1, leave: 90 });
    const ids = [...art.svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${name}: duplicate ids`);
    for (const m of art.lines.matchAll(/#(sc-[\w-]+)/g)) assert.ok(ids.includes(m[1]), `${name}: #${m[1]} is moved but not drawn`);
    assert.doesNotMatch(art.svg, /stroke="[^"]*"[^>]*\sstroke="/, `${name}: an element has two strokes`);
  }
});

test("every Jessica and Gita card changes a real character pose within its sprite strip", () => {
  const cast = new Set();
  for (const scene of [...HANZI_STORY_STAGE_SCENES, ...GITA_STORY_STAGE_SCENES, ...HANZI_P1_STAGE_SCENES, ...RUN_TRIVIA_STAGE_SCENES.filter((name) => /id="sc-pose-/.test(SCENES[name]("sc", { at: 0, go: 1, leave: 90 }).svg))]) {
    const { svg, lines } = SCENES[scene]("sc", { at: 0, go: 1, leave: 90 });
    const actors = new Map();
    for (const match of svg.matchAll(/id="sc-pose-([a-z]+)"[^>]*viewBox="(\d+) 0 1 1"><image href="([^"]+)" width="(\d+)"/g)) {
      const [, name, initial, url, count] = match;
      assert.ok(Number(initial) < Number(count));
      assert.ok(readFileSync(new URL("../public" + url, import.meta.url)).length > 0);
      cast.add(name);
      actors.set(name, { initial, count: Number(count) });
    }
    let changed = false;
    for (const match of lines.matchAll(/tl\.set\("#sc-pose-([a-z]+)", \{ attr: \{ viewBox: "(\d+) 0 1 1" \} \}, ([\d.]+)\)/g)) {
      const [, name, index, time] = match;
      const actor = actors.get(name);
      assert.ok(actor && Number(index) < actor.count, scene + " " + name);
      assert.ok(Number(time) >= 1 && Number(time) < 90);
      if (index !== actor.initial) changed = true;
    }
    assert.ok(changed, scene);
  }
  assert.deepEqual([...cast].sort(), ["ari", "chris", "dan", "ira", "jessica", "ryan", "tommy", "vivana"]);
});

test("the adult story pages have an act for every turn of their dialogue, and draw all of it", () => {
  const script = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/ielts-adults-01.json", import.meta.url)));
  const pages = script.scenes.filter((s) => s.dialogue);
  assert.deepEqual(pages.map((s) => s.art.scene).sort(), [...WORKPLACE_STAGE_SCENES].sort());
  for (const page of pages) {
    const { svg, acts } = SCENES[page.art.scene]("sc", { at: 0, go: 1, leave: 90 });
    const speakers = page.dialogue.map((turn) => turn.speaker);
    // A turn is counted when the speaker changes, so nobody speaks twice in a row.
    speakers.slice(1).forEach((name, i) => assert.notEqual(name, speakers[i], page.art.scene));
    assert.equal(acts.length, speakers.length, page.art.scene);
    for (const name of speakers) assert.ok(svg.includes(`id="sc-pose-${name.toLowerCase()}"`), name);
    for (const act of acts) for (const id of [...act.show, ...act.hide]) assert.ok(svg.includes(`id="${id}"`), id);
    for (const [, url] of svg.matchAll(/<image href="([^"]+)"/g)) assert.ok(readFileSync(new URL("../public" + url, import.meta.url)).length > 0);
  }
});

test("every character speaking on a story card has a sprite to highlight", () => {
  for (const id of ["hanzi-story-writing", "hanzi-p1-01-ren", "hanzi-p1-02-ri-yue", "hanzi-p1-03-shui", "hanzi-p1-04-mu", "hanzi-p1-05-kou-shou", "run-trivia-1-flying", "run-trivia-2-arms", "run-trivia-3-start", "run-trivia-4-horse", "run-trivia-5-marathon", "little-gita-1-courage-to-try", "ai-scam-story-1-voice", "ai-scam-story-2-deepfake", "ai-scam-story-3-fake-site", "ai-scam-story-4-ai-bot", "ai-scam-story-5-video-call"]) {
    const script = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/" + id + ".json", import.meta.url)));
    for (const card of script.scenes.filter((s) => s.dialogue)) {
      const { svg } = SCENES[card.art.scene]("sc", { at: 0, go: 1, leave: 90 });
      for (const { speaker } of card.dialogue) {
        assert.ok(svg.includes('id="sc-pose-' + speaker.toLowerCase() + '"'), card.art.scene + " " + speaker);
      }
    }
  }
});

test("a fill-in question's picture can settle on the right choice", () => {
  for (const id of ["hanzi-p1-01-ren", "hanzi-p1-02-ri-yue", "hanzi-p1-03-shui", "hanzi-p1-04-mu", "hanzi-p1-05-kou-shou"]) {
    const script = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/" + id + ".json", import.meta.url)));
    let asked = 0;
    for (const quiz of script.scenes.filter((s) => s.kind === "quiz" && s.scene)) {
      const { svg, choices } = SCENES[quiz.scene]("sc", { at: 0, go: 1, leave: 90 });
      if (!choices) continue;
      asked++;
      // the player sends the option's text, so each option needs its element in the picture
      for (const option of quiz.options) assert.ok(svg.includes(`id="${choices[option]}"`), `${quiz.scene} ${option}`);
    }
    assert.ok(asked > 0, id);
  }
});

test("a runner has both feet up for part of every step, a walker never has", async () => {
  const { jointsAt } = await import("../public/autoclass-scenes/runner.js");
  const up = (gait) => Array.from({ length: 200 }, (_, i) => jointsAt(gait, i / 200).air > 1).filter(Boolean).length / 200;
  assert.ok(up("run") > 0.52 && up("run") < 0.6, String(up("run")));
  assert.equal(up("walk"), 0);
  // the pictures the lesson rests on: Ryan's photo, and the middle frame of the last question
  assert.ok(jointsAt("run", 0.34).air > 15);
  assert.ok(jointsAt("run", 0.06).air < 1);
});

test("the running lessons name only scenes and icons that are drawn, and their questions' pictures settle on a choice", () => {
  const settles = [];
  for (const id of ["run-trivia-1-flying", "run-trivia-2-arms", "run-trivia-3-start", "run-trivia-4-horse", "run-trivia-5-marathon"]) {
    const script = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/" + id + ".json", import.meta.url)));
    const names = [...JSON.stringify(script).matchAll(/"scene":\s*"([^"]+)"/g)].map((m) => m[1]);
    const icons = [...JSON.stringify(script).matchAll(/"scene:([^"]+)"/g)].map((m) => `icon-${m[1]}`);
    assert.ok(names.length >= 10 && icons.length === 8, id);
    for (const name of [...names, ...icons]) assert.equal(typeof SCENES[name], "function", name);
    for (const quiz of script.scenes.filter((s) => s.kind === "quiz")) {
      const { choices } = SCENES[quiz.scene]("sc", { at: 0, go: 1, leave: 90 });
      if (!choices) continue;
      settles.push(quiz.scene);
      assert.deepEqual(Object.keys(choices), quiz.options, quiz.scene);
    }
  }
  assert.ok(settles.length >= 6, settles.join());
});

test("a running scene's acts start when its turns do", () => {
  for (const [id, n] of [["run-trivia-1-flying", 1], ["run-trivia-2-arms", 2], ["run-trivia-3-start", 3], ["run-trivia-4-horse", 4], ["run-trivia-5-marathon", 5]]) {
    const script = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/" + id + ".json", import.meta.url)));
    const code = readFileSync(new URL(`../public/autoclass-scenes/run-trivia-${n}.js`, import.meta.url), "utf8");
    for (const { art: { scene }, dialogue } of script.scenes.filter((s) => s.dialogue)) {
      const { turnTimes, svg } = SCENES[scene]("sc", { at: 0, go: 1, leave: 90 });
      assert.equal(turnTimes.length, dialogue.length, scene);
      assert.ok(turnTimes.every((at, i) => at > (turnTimes[i - 1] ?? 0)), scene);
      for (const [, url] of svg.matchAll(/<image href="([^"]+)"/g)) {
        assert.doesNotMatch(url, /story-poses\/(dan|jessica|chris|ryan)\.webp$/, scene);
        assert.ok(readFileSync(new URL("../public" + url, import.meta.url)).length > 0, url);
      }
    }
    const lens = [...code.matchAll(/beats\(\[([\d, ]+)\]\)/g)].map((m) => m[1].split(", ").map(Number));
    assert.deepEqual(lens, script.scenes.filter((s) => s.dialogue).map((s) => s.dialogue.map((turn) => turn.text.length)), id);
  }
});

test("the AI scam stories draw every scene and icon they name, their acts start with their turns, and their questions settle on an answer", () => {
  const voices = [];
  for (const [n, file] of ["ai-scam-story-1-voice", "ai-scam-story-2-deepfake", "ai-scam-story-3-fake-site", "ai-scam-story-4-ai-bot", "ai-scam-story-5-video-call"].entries()) {
    const script = JSON.parse(readFileSync(new URL(`../autoclass-video/lessons/${file}.json`, import.meta.url)));
    const names = [...JSON.stringify(script).matchAll(/"scene":\s*"([^"]+)"/g)].map((m) => m[1]);
    const icons = [...JSON.stringify(script).matchAll(/"scene:([^"]+)"/g)].map((m) => `icon-${m[1]}`);
    assert.ok(names.length >= 18 && icons.length === 8, file);
    for (const name of [...names, ...icons]) { assert.equal(typeof SCENES[name], "function", name); assert.ok(name.includes(`scam${n + 1}-`), name); }
    const code = readFileSync(new URL(`../public/autoclass-scenes/ai-scam-${n + 1}.js`, import.meta.url), "utf8");
    const lens = [...code.matchAll(/beats\(\[([\d, ]+)\]\)/g)].map((m) => m[1].split(", ").map(Number));
    assert.deepEqual(lens, script.scenes.filter((s) => s.dialogue).map((s) => s.dialogue.map((turn) => turn.text.length)), file);
    for (const quiz of script.scenes.filter((s) => s.kind === "quiz")) assert.deepEqual(Object.keys(SCENES[quiz.scene]("sc", { at: 0, go: 1, leave: 90 }).choices), quiz.options, quiz.scene);
    voices.push(Object.fromEntries(script.cast.map((c) => [c.name, c.voice])));
  }
  // the point of the stories: the false caller sounds like the real person, and the parrot repeats its owner of the day
  const [one, two, three, , five] = voices;
  assert.equal(one["電話把聲"], one.Jessica);
  assert.equal(one["波波"], one.Dan);
  assert.equal(two["片中人"], two["Uncle Tommy"]);
  assert.equal(three["波波"], three.Chris);
  assert.equal(five["畫面校長"], five["真校長"]);
  assert.equal(five["波波"], five["Uncle Tommy"]);
});

test("nothing in an AI scam scene is timed before the scene starts", () => {
  for (const [name, make] of Object.entries(SCENES).filter(([k]) => /^(icon-)?scam[1-5]-/.test(k))) {
    const { lines } = make("sc", { at: 0, go: 1, leave: 90 });
    assert.ok(!/\}, -[\d.]+\);/.test(lines), name);
    assert.ok(!/NaN|undefined/.test(lines), name);
  }
});

test("the science stories draw what they name, time their lines as the lesson has them, and show a drawing for every quiz answer", async () => {
  const { TURNS, CHOICES } = await import("../public/autoclass-scenes/sci-data.js");
  const files = readdirSync(new URL("../autoclass-video/lessons/", import.meta.url)).filter((f) => f.startsWith("science-trivia-"));
  for (const file of files) {
    const body = readFileSync(new URL(`../autoclass-video/lessons/${file}`, import.meta.url), "utf8"), lesson = JSON.parse(body), n = file[15];
    if (!lesson.cast) continue; // not yet a story
    const names = [...body.matchAll(/"scene": "([^"]+)"/g)].map((m) => m[1]), icons = [...body.matchAll(/"scene:([^"]+)"/g)].map((m) => `icon-${m[1]}`);
    for (const name of [...names, ...icons]) { assert.equal(typeof SCENES[name], "function", name); assert.ok(name.replace("icon-", "").startsWith(`sci${n}-`), name); }
    for (const s of lesson.scenes) {
      if (s.dialogue) {
        const per = s.art.scene.endsWith("-ja") ? 0.17 : 0.068;
        assert.deepEqual(TURNS[s.art.scene], s.dialogue.map((t) => +(t.text.length * per + 0.55).toFixed(2)), s.art.scene);
        const { svg } = SCENES[s.art.scene]("sc", { at: 0, go: 1, leave: 90 });
        for (const t of s.dialogue) assert.ok(svg.includes(`id="sc-pose-${t.speaker.toLowerCase()}"`) || svg.includes(`-says-${t.speaker.toLowerCase()}`), `${s.art.scene}: ${t.speaker} lights up`);
      }
      if (s.kind === "quiz") {
        const { svg, choices } = SCENES[s.scene]("sc", { at: 0, go: 1, leave: 90 });
        assert.deepEqual(Object.keys(choices).sort(), [...s.options].sort(), s.scene); assert.deepEqual(Object.keys(CHOICES[s.scene]).sort(), [...s.options].sort());
        assert.equal(new Set(Object.values(choices)).size, s.options.length);
        for (const id of Object.values(choices)) assert.ok(svg.includes(`id="${id}"`), id);
      }
    }
  }
});

test("nothing in a science story scene is timed before the scene starts", () => {
  for (const name of [...SCI_STORY_STAGE_SCENES, ...SCI_STORY_ICONS.map((k) => `icon-${k}`)]) {
    const { svg, lines } = SCENES[name]("sc", { at: 0, go: 1, leave: 90 });
    assert.doesNotMatch(lines, /\}, -[\d.]+\)/, name); assert.doesNotMatch(svg + lines, /NaN|undefined/, name);
  }
});

test("running lesson preload covers the pictures embedded in its scene SVGs", async () => {
  const window = {};
  const fetched = new Set();
  const fetch = async (url) => {
    fetched.add(url);
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(0) };
  };
  runInNewContext(readFileSync(new URL("../public/autoclass-live.js", import.meta.url), "utf8"), { window, fetch });
  for (const lessonId of ["run-trivia-1-flying", "run-trivia-2-arms", "run-trivia-3-start", "run-trivia-4-horse", "run-trivia-5-marathon"]) {
    fetched.clear();
    const script = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/" + lessonId + ".json", import.meta.url)));
    const result = await window.LangoAutoclassLive.preloadLesson({ lessonId, payload: { script } });
    const lead = new Set(fetched);
    const finished = await result.finished;
    assert.equal(finished.done, finished.total);
    for (const [, name] of JSON.stringify(script).matchAll(/"scene":"([^"]+)"/g)) {
      const { svg } = SCENES[name]("sc", { at: 0, go: 1, leave: 90 });
      for (const [, url] of svg.matchAll(/<image href="([^"]+)"/g)) assert.ok(lead.has(url), lessonId + " " + url);
    }
  }
});

test("science and detective scenes have one cue per spoken turn and preload exactly their own art", () => {
  const dir = new URL("../autoclass-video/lessons/", import.meta.url);
  const files = readdirSync(dir).filter((f) => /^(ai-scam-story|science-trivia)-[1-5]-.*\.json$/.test(f));
  assert.equal(files.length, 20);
  assert.equal(scenePictures({ scenes: [{ kind: "ask" }] }), undefined);
  for (const file of files) {
    const script = JSON.parse(readFileSync(new URL(file, dir)));
    const seen = new Set();
    for (const [, key, icon] of JSON.stringify(script).matchAll(/"scene":"([^"]+)"|"scene:([^"]+)"/g)) {
      const name = key || "icon-" + icon;
      const { svg, turnTimes } = SCENES[name]("sc", { at: 0, go: 1, leave: 90 });
      for (const [, url] of svg.matchAll(/<image [^>]*href="([^"]+)"/g)) seen.add(url);
      const dialogue = script.scenes.find((scene) => scene.art?.scene === name)?.dialogue;
      if (!dialogue) continue;
      assert.equal(turnTimes?.length, dialogue.length, name);
      assert.ok(turnTimes.every((at, i) => at > (turnTimes[i - 1] ?? 0)), name);
    }
    assert.deepEqual(new Set(scenePictures(script)), seen, file);
    for (const src of seen) assert.ok(readFileSync(new URL("../public" + src, import.meta.url)).length > 0, src);
  }
});

test("the machine stories draw what they name, start each act with its line, light up who speaks, and show a drawing for every quiz answer", async () => {
  const { TURNS, CHOICES } = await import("../public/autoclass-scenes/machine-story-data.js");
  const named = new Set(), pictures = (svg) => [...svg.matchAll(/<image [^>]*href="([^"]+)"/g)].map((m) => m[1]);
  for (const file of ["machine-lab-1-claw", "machine-lab-2-vending", "machine-lab-3-fridge", "machine-lab-4-microwave", "washing-machine-demo", "lmxpu3wqbn00"]) {
    const body = readFileSync(new URL(`../autoclass-video/lessons/${file}.json`, import.meta.url), "utf8"), lesson = JSON.parse(body);
    for (const [, name] of body.matchAll(/"scene": "([^"]+)"/g)) { assert.equal(typeof SCENES[name], "function", name); named.add(name); }
    for (const [, name] of body.matchAll(/"scene:([^"]+)"/g)) { assert.equal(typeof SCENES[`icon-${name}`], "function", name); assert.ok(LAB_ICONS.includes(name), name); }
    const drawn = [...body.matchAll(/"scene": "([^"]+)"/g)].map((m) => m[1]).concat([...body.matchAll(/"scene:([^"]+)"/g)].map((m) => `icon-${m[1]}`));
    assert.deepEqual(new Set(scenePictures(lesson)), new Set(drawn.flatMap((name) => pictures(SCENES[name]("sc", { at: 0, go: 1, leave: 90 }).svg))), `${file} loads its own pictures first`);
    for (const s of lesson.scenes) {
      if (s.dialogue) {
        assert.deepEqual(TURNS[s.art.scene], s.dialogue.map((t) => t.text.length), s.art.scene);
        const { svg, turnTimes } = SCENES[s.art.scene]("sc", { at: 0, go: 1, leave: 90 });
        assert.equal(turnTimes.length, s.dialogue.length); assert.ok(turnTimes.every((t, i) => t > (turnTimes[i - 1] ?? 0)), s.art.scene);
        for (const t of s.dialogue) assert.ok(svg.includes(`id="sc-pose-${t.speaker.toLowerCase()}"`), `${s.art.scene}: ${t.speaker} lights up`);
      }
      if (s.kind === "quiz") {
        const { svg, choices } = SCENES[s.scene]("sc", { at: 0, go: 1, leave: 90 });
        assert.deepEqual(Object.keys(choices), s.options, s.scene); assert.deepEqual(CHOICES[s.scene], s.options);
        for (const id of Object.values(choices)) assert.ok(svg.includes(`id="${id}"`), id);
      }
    }
  }
  assert.deepEqual(LAB_STAGE_SCENES.filter((name) => !named.has(name)), [], "every new scene has its page");
  assert.ok(MACHINE_STAGE_SCENES.every((name) => named.has(name) || /^ml-(claw-slip|vend-one|fridge-warm|micro-spots)$/.test(name)), "the teaching cards are still in use");
});

test("nothing in a machine story scene is timed before the scene starts, and every part it moves is there once", () => {
  for (const name of [...LAB_STAGE_SCENES, ...LAB_ICONS.map((k) => `icon-${k}`)]) {
    const { svg, lines } = SCENES[name]("sc", { at: 0, go: 1, leave: 90 });
    assert.doesNotMatch(lines, /\}, -[\d.]+\)/, name); assert.doesNotMatch(svg + lines, /NaN|undefined/, name);
    const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], name);
    for (const [, id] of lines.matchAll(/#(sc[\w-]+)/g)) assert.ok(ids.includes(id), `${name}: #${id}`);
  }
});

test("machine, Japanese and Christmas dialogue reactions stay within the loaded sprite strip", () => {
  for (const name of [...LAB_STAGE_SCENES, ...JP_STAGE_SCENES, ...XM_STAGE_SCENES]) {
    const { svg, lines } = SCENES[name]("sc", { at: 0, go: 1, leave: 90 });
    for (const [, id, first, width] of svg.matchAll(/<pattern id="(sc-pose-[a-z]+)" [^>]*viewBox="(\d+) 0 1 1"><image [^>]*width="(\d+)"/g)) {
      assert.ok(Number(first) < Number(width), id);
      for (const line of lines.split("\n").filter((line) => line.includes(`"#${id}"`))) {
        const frame = line.match(/viewBox: "(\d+) 0 1 1"/);
        if (frame) assert.ok(Number(frame[1]) < Number(width), `${name} ${line}`);
      }
    }
  }
});

test("the Japanese-in-Cantonese stories draw what they name, start each act with its line, light up who speaks, and show a drawing for every quiz answer", async () => {
  const { TURNS, CHOICES } = await import("../public/autoclass-scenes/japan-data.js");
  const named = new Set(), pictures = (svg) => [...svg.matchAll(/<image [^>]*href="([^"]+)"/g)].map((m) => m[1]);
  for (const file of ["japanese-2-numbers", "japanese-4-food", "japanese-5-travel"]) {
    const body = readFileSync(new URL(`../autoclass-video/lessons/${file}.json`, import.meta.url), "utf8"), lesson = JSON.parse(body);
    for (const [, name] of body.matchAll(/"scene": "([^"]+)"/g)) { assert.equal(typeof SCENES[name], "function", name); named.add(name); }
    for (const [, name] of body.matchAll(/"scene:([^"]+)"/g)) { assert.equal(typeof SCENES[`icon-${name}`], "function", name); assert.ok(JP_ICONS.includes(name), name); }
    const drawn = [...body.matchAll(/"scene": "([^"]+)"/g)].map((m) => m[1]).concat([...body.matchAll(/"scene:([^"]+)"/g)].map((m) => `icon-${m[1]}`));
    assert.deepEqual(new Set(scenePictures(lesson)), new Set(drawn.flatMap((name) => pictures(SCENES[name]("sc", { at: 0, go: 1, leave: 90 }).svg))), `${file} loads its own pictures first`);
    for (const s of lesson.scenes) {
      if (s.dialogue) {
        assert.deepEqual(TURNS[s.art.scene], s.dialogue.map((t) => t.text.length), s.art.scene);
        const { svg, turnTimes } = SCENES[s.art.scene]("sc", { at: 0, go: 1, leave: 90 });
        assert.equal(turnTimes.length, s.dialogue.length); assert.ok(turnTimes.every((t, i) => t > (turnTimes[i - 1] ?? 0)), s.art.scene);
        for (const t of s.dialogue) assert.ok(svg.includes(`id="sc-pose-${t.speaker.toLowerCase()}"`), `${s.art.scene}: ${t.speaker} lights up`);
      }
      if (s.kind === "quiz") {
        const { svg, choices } = SCENES[s.scene]("sc", { at: 0, go: 1, leave: 90 });
        assert.deepEqual(Object.keys(choices), s.options, s.scene); assert.deepEqual(CHOICES[s.scene], s.options);
        for (const id of Object.values(choices)) assert.ok(svg.includes(`id="${id}"`), id);
      }
    }
  }
  assert.deepEqual(JP_STAGE_SCENES.filter((name) => !named.has(name)), [], "every new scene has its page");
});

test("nothing in a Japanese-in-Cantonese story scene is timed before the scene starts, and every part it moves is there once", () => {
  for (const name of [...JP_STAGE_SCENES, ...JP_ICONS.map((k) => `icon-${k}`)]) {
    const { svg, lines } = SCENES[name]("sc", { at: 0, go: 1, leave: 90 });
    assert.doesNotMatch(lines, /\}, -[\d.]+\)/, name); assert.doesNotMatch(svg + lines, /NaN|undefined/, name);
    const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], name);
    for (const [, id] of lines.matchAll(/#(sc[\w-]+)/g)) assert.ok(ids.includes(id), `${name}: #${id}`);
  }
});

test("the Christmas stories draw what they name, start each act with its line, light up who speaks, and show a drawing for every quiz answer", async () => {
  const { TURNS, CHOICES } = await import("../public/autoclass-scenes/xmas-data.js");
  const named = new Set(), pictures = (svg) => [...svg.matchAll(/<image [^>]*href="([^"]+)"/g)].map((m) => m[1]);
  for (const [file, pace] of [["christmas-cantonese", 0.22], ["christmas-english", 0.068], ["christmas-japanese", 0.22], ["christmas-japanese-english", 0.17]]) {
    const body = readFileSync(new URL(`../autoclass-video/lessons/${file}.json`, import.meta.url), "utf8"), lesson = JSON.parse(body);
    for (const [, name] of body.matchAll(/"scene": "([^"]+)"/g)) { assert.equal(typeof SCENES[name], "function", name); named.add(name); }
    for (const [, name] of body.matchAll(/"scene:([^"]+)"/g)) { assert.equal(typeof SCENES[`icon-${name}`], "function", name); assert.ok(XM_ICONS.includes(name), name); }
    const drawn = [...body.matchAll(/"scene": "([^"]+)"/g)].map((m) => m[1]).concat([...body.matchAll(/"scene:([^"]+)"/g)].map((m) => `icon-${m[1]}`));
    assert.deepEqual(new Set(scenePictures(lesson)), new Set(drawn.flatMap((name) => pictures(SCENES[name]("sc", { at: 0, go: 1, leave: 90 }).svg))), `${file} loads its own pictures first`);
    for (const s of lesson.scenes) {
      if (s.dialogue) {
        assert.deepEqual(TURNS[s.art.scene], s.dialogue.map((t) => Number((t.text.replace(/<\/?en>/g, "").length * pace + 0.55).toFixed(2))), s.art.scene);
        const { svg, turnTimes } = SCENES[s.art.scene]("sc", { at: 0, go: 1, leave: 90 });
        assert.equal(turnTimes.length, s.dialogue.length); assert.ok(turnTimes.every((t, i) => t > (turnTimes[i - 1] ?? 0)), s.art.scene);
        for (const t of s.dialogue) assert.ok(svg.includes(`id="sc-pose-${t.speaker.toLowerCase()}"`), `${s.art.scene}: ${t.speaker} lights up`);
      }
      if (s.kind === "quiz") {
        const { svg, choices } = SCENES[s.scene]("sc", { at: 0, go: 1, leave: 90 });
        assert.deepEqual(Object.keys(choices), s.options, s.scene); assert.deepEqual(CHOICES[s.scene], s.options);
        for (const id of Object.values(choices)) assert.ok(svg.includes(`id="${id}"`), id);
      }
    }
  }
  assert.deepEqual(XM_STAGE_SCENES.filter((name) => !named.has(name)), [], "every new scene has its page");
});

test("nothing in a Christmas story scene is timed before the scene starts, and every part it moves is there once", () => {
  for (const name of [...XM_STAGE_SCENES, ...XM_ICONS.map((k) => `icon-${k}`)]) {
    const { svg, lines } = SCENES[name]("sc", { at: 0, go: 1, leave: 90 });
    assert.doesNotMatch(lines, /\}, -[\d.]+\)/, name); assert.doesNotMatch(svg + lines, /NaN|undefined/, name);
    const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], name);
    for (const [, id] of lines.matchAll(/#(sc[\w-]+)/g)) assert.ok(ids.includes(id), `${name}: #${id}`);
  }
});
