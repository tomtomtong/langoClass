import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { SCENE_KINDS } from "../lib/autoclass-script.mjs";

const { render, renderFrame } = createRequire(import.meta.url)("../public/autoclass-studio-preview.js");
const t = (key) => key;

test("a quiz is drawn with its right option marked, and its words can be edited in place", () => {
  const { card, says } = render({ kind: "quiz", q: "Which one?", options: ["a", "b"], correct: 1, ask: "Tommy asks", reveal: "Yes!", tommy: "side", bgm: "playful" }, { t });
  assert.match(card, /data-edit="q"[^>]*>Which one\?</);
  assert.match(card, /pv-option right"><i>B<\/i><span[^>]*data-edit="options\.1"/);
  assert.match(card, /pv-tommy-side/);
  assert.match(card, /studio\.shot\.side/);
  assert.match(card, /studio\.mood\.playful/);
  assert.match(says, /data-edit="ask"[^>]*>Tommy asks</);
  assert.doesNotMatch(says, /data-edit="intro"/, "a line that is not there is not offered");
});

test("Tommy is left out of the picture when he is off screen, and words are escaped", () => {
  const { card } = render({ kind: "speak", sentence: "<img src=x onerror=alert(1)>", emoji: "🗣️", tommy: "off", ask: "a", again: "b" }, { t });
  assert.doesNotMatch(card, /pv-tommy/);
  assert.doesNotMatch(card, /<img src=x/);
  assert.match(card, /&lt;img src=x/);
});

test("teaching cards show a picture or an emoji for each pair", () => {
  const { card, says } = render({ kind: "teach", title: ["a", "b"], hl: 1, say: "s", pairs: [{ emoji: "🍎", home: "apple", sentence: "An apple.", say: "p", image: "/uploads/autoclass/_media/apple.png" }, { emoji: "🍌", home: "banana", sentence: "A banana.", say: "q" }] }, { t });
  assert.match(card, /<img class="pv-pic " src="\/uploads\/autoclass\/_media\/apple\.png"/);
  assert.match(card, /pv-emoji[^>]*>🍌/);
  assert.match(card, /data-edit="pairs\.1\.home"/);
  assert.match(says, /data-edit="pairs\.1\.say"/);
});

test("every kind of part can be drawn, even ones with no special picture", () => {
  for (const kind of SCENE_KINDS) {
    const out = render({ kind }, { t });
    assert.match(out.card, /class="pv"/, kind);
  }
});

test("the opening and the closing are drawn with Tommy in full", () => {
  const intro = renderFrame("intro", { intro: { title: ["Hi", "there"], hl: 0, sub: "sub", emojis: ["🐝"], say: ["one", "two"] } }, { t });
  assert.match(intro.card, /pv-tommy-full/);
  assert.match(intro.says, /data-edit="say\.1"[^>]*>two</);
  const outro = renderFrame("outro", { outro: { rows: [["🐝", "bee", "lives in a", "hive"]], say: "bye now", bye: "See you" } }, { t });
  assert.match(outro.card, /data-edit="bye"/);
  assert.match(outro.says, /data-edit="say"/);
});

test("a lesson's own animation plays in the preview: on a story card, on a teaching pair, never on a plain scene", () => {
  const fact = render({ kind: "fact", hook: "Pocket money?", bubble: "Income!", card: "Income", art: { scene: "money-piggy" } }, { t });
  assert.match(fact.card, /<iframe class="pv-scene-frame pv-scene-full" src="\/autoclass-scene-frame\.html\?scene=money-piggy&hold=1"/);
  assert.match(fact.card, /pv-stage pv-stage-full/);
  assert.match(fact.card, /data-edit="hook"/, "the words stay editable over the picture");
  assert.match(fact.card, /data-pv-play/);

  const teach = render({ kind: "teach", title: ["a"], hl: 0, say: "s", pairs: [{ emoji: "🍚", home: "need", sentence: "x", say: "y", stage: { scene: "money-need" } }, { emoji: "🍌", home: "want", sentence: "x", say: "y" }] }, { t });
  assert.match(teach.card, /pv-card-art"><iframe[^>]*scene=money-need&hold=1/);
  assert.match(teach.card, /pv-emoji[^>]*>🍌/, "a pair without a scene keeps its emoji");
  assert.equal((teach.card.match(/<iframe/g) || []).length, 1);

  const plain = render({ kind: "fact", hook: "h", art: { image: "/uploads/x.png", scene: "money-piggy" } }, { t });
  assert.doesNotMatch(plain.card, /pv-stage-full/, "a photo wins over a drawn scene, as in the live player");
  assert.doesNotMatch(render({ kind: "quiz", q: "q", options: ["a", "b"], correct: 0 }, { t }).card, /iframe|data-pv-play/);

  const odd = render({ kind: "fact", hook: "h", art: { scene: 'x"><script>' } }, { t });
  assert.doesNotMatch(odd.card, /<script>/);
});

test("the screen style is carried to the preview", () => {
  assert.match(render({ kind: "qa", title: "q" }, { t, style: "paper-collage" }).card, /data-style="paper-collage"/);
  assert.match(render({ kind: "qa", title: "q" }, { t }).card, /data-style=""/);
});

test("each screen style the lesson can pick has a look in the preview", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../public/autoclass-studio.css", import.meta.url), "utf8");
  const studio = await readFile(new URL("../public/autoclass-studio.js", import.meta.url), "utf8");
  for (const style of ["paper-collage", "poster-vector"]) {
    assert.match(css, new RegExp(`\\.pv\\[data-style="${style}"\\]`), `${style} is styled`);
    assert.ok(studio.includes(`["${style}", "studio.theme.`), `${style} can be chosen in the settings`);
  }
});

test("music the lesson brought itself shows its name in the preview, not a missing translation", () => {
  const own = render({ kind: "qa", title: "q", bgm: "reflection" }, { t }).card;
  assert.match(own, /🎵 reflection</);
  assert.doesNotMatch(own, /studio\.mood\.reflection/);
  assert.match(render({ kind: "qa", title: "q", bgm: "silent" }, { t }).card, /studio\.mood\.silent/);
  assert.match(render({ kind: "qa", title: "q" }, { t }).card, /studio\.mood\.default/);
});

test("every label the studio page marks for translation has its words, and the AI words are applied to the page once added", async () => {
  const { readFile } = await import("node:fs/promises");
  const read = (f) => readFile(new URL(`../public/${f}`, import.meta.url), "utf8");
  const [html, studio, ai] = await Promise.all([read("autoclass-studio.html"), read("autoclass-studio.js"), read("autoclass-studio-ai.js")]);
  const words = studio + ai;
  const keys = [...html.matchAll(/data-i18n="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(keys.length > 10);
  for (const key of keys) assert.ok(words.includes(`"${key}":`), `${key} has words`);
  const add = studio.slice(studio.indexOf("addMessages(en, yue, zhTw)"));
  assert.ok(add.slice(0, add.indexOf("},\n")).includes("applyDom"), "addMessages draws the page labels again");
});

test("where characters talk, their lines are shown to edit, not the bubble and telling that never play", () => {
  const scene = { kind: "fact", hook: "h", hookSay: "hs", bubble: "BUBBLE", say: "TELLING", whySay: "ws", art: { scene: "p1-ren-slim" } };
  const talk = render({ ...scene, dialogue: [{ speaker: "Dan", text: "one" }, { speaker: "Ryan", text: "two" }] }, { t });
  assert.doesNotMatch(talk.card + talk.says, /BUBBLE|TELLING/);
  assert.match(talk.says, /<small>Ryan<\/small><div[^>]*data-edit="dialogue\.1\.text"[^>]*>two</);
  const alone = render(scene, { t });
  assert.match(alone.card, /BUBBLE/);
  assert.match(alone.says, /data-edit="say"[^>]*>TELLING</);
});

test("a writing part shows its characters, and all its words can be edited", async () => {
  const { card, says } = render({ kind: "write", title: "寫「人」「大」", characters: "人大", ask: "輪到你寫喇！", reveal: "好嘢！" }, { t });
  assert.match(card, /data-edit="title"[^>]*>寫「人」「大」</);
  assert.match(card, /data-edit="characters"[^>]*>人大</);
  assert.match(says, /data-edit="ask"[^>]*>輪到你寫喇！</);
  assert.match(says, /data-edit="reveal"/);
  // The form has a box for every field the server checks, with its limits (lib/autoclass-script.mjs).
  const { readFile } = await import("node:fs/promises");
  const read = (f) => readFile(new URL(f, import.meta.url), "utf8");
  const [studio, lib] = await Promise.all([read("../public/autoclass-studio.js"), read("../lib/autoclass-script.mjs")]);
  const at = studio.indexOf("    write: [\n");
  const fields = studio.slice(at, studio.indexOf("\n    ],", at));
  for (const path of ["title", "characters", "ask", "reveal", "seconds"]) assert.ok(fields.includes(`path: "${path}"`), path);
  const max = lib.match(/MAX_WRITE_CHARACTERS = (\d+)/)[1];
  assert.ok(studio.includes(`(up to ${max}, nothing between them)`) && studio.includes(`（最多 ${max} 個，中間唔使分隔）`), "the label says how many characters fit");
});
