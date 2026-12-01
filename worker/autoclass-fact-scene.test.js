// The story ("fact") scene: a hook question, the animated reveal with a speech bubble, the why, a do-it
// action and a collectible card. The script checks its parts, the render fetches its pictures and builds
// the five beats in order, each voiced.
import assert from "node:assert/strict";
import test from "node:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { lessonWarnings, spokenLines, validateLessonScript } from "../lib/autoclass-script.mjs";
import { buildLesson } from "../video-container/autoclass/lesson.mjs";
import { mediaFiles } from "../video-container/autoclass/job.mjs";

const animalHomes = JSON.parse(readFileSync(new URL("./fixtures/animal-homes.json", import.meta.url), "utf8"));
const MEDIA = "/uploads/autoclass/_media";

const fact = (over = {}) => ({
  kind: "fact",
  hook: "How many hearts has an octopus?",
  hookSay: "Secret one! How many hearts does an octopus have?",
  art: { scene: "octopus-hearts" },
  bubble: "I have three hearts!",
  say: "Wow! Three hearts!",
  why: "Two push blood to the gills, one to the body.",
  whySay: "Two hearts push blood to the gills and one pushes it round the body.",
  doIt: "Hand on your heart",
  doSay: "Put your hand on your heart. You only have one!",
  card: "Octopus: 3 hearts",
  ...over,
});

const withFacts = () => {
  const input = structuredClone(animalHomes);
  input.scenes.splice(1, 0, fact(), fact({ art: { image: `${MEDIA}/kt-bee.jpg` }, detectives: false, doIt: undefined, doSay: undefined }));
  return input;
};

test("a fact scene keeps its beats, and its lines are voiced", () => {
  const { ok, errors, script } = validateLessonScript(withFacts());
  assert.deepEqual(errors, []);
  assert.equal(ok, true);
  const [first, second] = script.scenes.filter((s) => s.kind === "fact");
  assert.equal(first.art.scene, "octopus-hearts");
  assert.equal(first.doIt, "Hand on your heart");
  assert.equal(first.card, "Octopus: 3 hearts");
  assert.equal("doIt" in second, false, "the do-it beat is optional");
  assert.equal(second.detectives, false);
  const lines = spokenLines(script);
  for (const say of [first.hookSay, first.say, first.whySay, first.doSay]) assert.ok(lines.includes(say));
  assert.deepEqual(lessonWarnings(script).filter((w) => /fact/.test(w)), []);
});

test("a fact needs its parts: art, a known scene, and doIt with doSay", () => {
  const input = withFacts();
  input.scenes[1] = fact({ art: { scene: "dragon" } });
  input.scenes[2] = fact({ art: {} });
  input.scenes[3] = fact({ doSay: undefined });
  const result = validateLessonScript(input);
  assert.equal(result.ok, false);
  assert.deepEqual(result.errors.map((e) => e.path).sort(), ["scenes[1].art.scene", "scenes[2].art", "scenes[3].doIt"]);
  const missing = structuredClone(animalHomes);
  missing.scenes.unshift({ kind: "fact", hook: "x" });
  assert.equal(validateLessonScript(missing).ok, false);
});

test("the render fetches a fact's picture and the two detectives, unless they are left out", () => {
  const { script } = validateLessonScript(withFacts());
  assert.deepEqual(mediaFiles(script), ["kp-kid1.png", "kp-kid2.png", "kt-bee.jpg"]);
  const bare = withFacts();
  bare.scenes[1].detectives = false;
  assert.deepEqual(mediaFiles(validateLessonScript(bare).script), ["kt-bee.jpg"]);
});

test("a fact scene is built in five beats, the veil lifts at the reveal, and a quiet moment is kept for a question", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "autoclass-factscene-"));
  try {
    mkdirSync(path.join(dir, "assets", "voice"), { recursive: true });
    const { script } = validateLessonScript(withFacts());
    const said = [];
    let n = 0;
    const voice = async (text) => {
      said.push(text);
      const name = `assets/voice/v${n++}.mp3`;
      writeFileSync(path.join(dir, name), "mp3");
      return { file: name, seconds: 3 };
    };
    const media = (url) => `assets/media/${url.split("/").pop()}`;
    const built = await buildLesson(dir, script, { voice, mediaUrl: "/uploads/autoclass/animal-homes/r1", media });
    const html = readFileSync(path.join(dir, "compositions", "fact1.html"), "utf8");
    assert.match(html, /class="fs-hook">How many hearts has an octopus\?</);
    assert.match(html, /class="fs-bubble">I have three hearts!</);
    assert.match(html, /fs-why"><span class="fs-label">Why\?<\/span>/);
    assert.match(html, /fs-do"><span class="fs-label">Try it!<\/span>Hand on your heart/);
    assert.match(html, /class="fs-card"><span class="fs-card-top">Trivia card<\/span>Octopus: 3 hearts/);
    assert.match(html, /preserveAspectRatio="xMidYMid slice"/, "the hand-drawn scene fills the frame");
    assert.match(html, /id="fact1-kid1"/);
    assert.doesNotMatch(html, /repeat: -1/, "nothing loops for ever: the timeline is seeked");
    const second = readFileSync(path.join(dir, "compositions", "fact2.html"), "utf8");
    assert.match(second, /class="fs-pic" src="assets\/media\/kt-bee\.jpg"/);
    assert.doesNotMatch(second, /fs-kid|fs-do"/);
    // The beats come in order: hook, reveal, why, do, card.
    const at = (re) => Number(html.match(re)[1]);
    const veil = at(/tl\.to\(\["#fact1-veil", "#fact1-q", "#fact1-hook"\], \{[^}]*\}, ([0-9.]+)\)/);
    const why = at(/tl\.fromTo\("#fact1-why", \{[^}]*\}, \{[^}]*\}, ([0-9.]+)\)/);
    const doIt = at(/tl\.fromTo\("#fact1-do", \{[^}]*\}, \{[^}]*\}, ([0-9.]+)\)/);
    const card = at(/tl\.fromTo\("#fact1-card", \{[^}]*\}, \{[^}]*\}, ([0-9.]+)\)/);
    assert.ok(veil < why && why < doIt && doIt < card, `${veil} < ${why} < ${doIt} < ${card}`);
    assert.ok(said.indexOf("Secret one! How many hearts does an octopus have?") < said.indexOf("Wow! Three hearts!"));
    assert.equal(built.cues.tutor.breaks.length >= 2, true, "each fact keeps a quiet moment for a student's question");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
