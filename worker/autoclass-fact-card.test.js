// Fact cards (a teach pair with an `image`, a big word or number and a chant) and the closing
// screen's pictures and sticker: the script accepts them, the render fetches their pictures, and the
// scene has the right pieces and timing.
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

function withFacts() {
  const input = structuredClone(animalHomes);
  const pairs = input.scenes[0].pairs;
  pairs[0] = { ...pairs[0], repeat: "", image: `${MEDIA}/kt-nest.jpg`, big: "3", chant: "Nest, nest, best!" };
  pairs[1] = { ...pairs[1], repeat: "", image: `${MEDIA}/kt-hive.jpg`, big: "Buzz", chant: "Hive, hive, alive!" };
  input.outro.rows[0] = [...input.outro.rows[0], `${MEDIA}/kt-nest.jpg`];
  input.outro.badge = "Card 1";
  return input;
}

const lessonDir = () => {
  const dir = mkdtempSync(path.join(tmpdir(), "autoclass-fact-"));
  mkdirSync(path.join(dir, "assets", "voice"), { recursive: true });
  return dir;
};

test("a fact pair keeps its picture, big word and chant; the closing row keeps its picture and the sticker", () => {
  const { ok, errors, script } = validateLessonScript(withFacts());
  assert.deepEqual(errors, []);
  assert.equal(ok, true);
  const [first, second, third] = script.scenes[0].pairs;
  assert.deepEqual([first.image, first.big, first.chant], [`${MEDIA}/kt-nest.jpg`, "3", "Nest, nest, best!"]);
  assert.equal(second.big, "Buzz");
  assert.equal("image" in third, false, "a pair without a picture stays as it was");
  assert.equal(script.outro.rows[0][4], `${MEDIA}/kt-nest.jpg`);
  assert.equal(script.outro.badge, "Card 1");
  assert.equal("badge" in validateLessonScript(animalHomes).script.outro, false);
  assert.ok(spokenLines(script).includes("Nest, nest, best!"), "Tommy says the chant, so it is voiced");
  assert.deepEqual(lessonWarnings(script).filter((w) => /picture|chant/i.test(w)), []);
});

test("a picture must be one in the media folder; a closing row has four or five parts", () => {
  const input = withFacts();
  input.scenes[0].pairs[0].image = "/uploads/elsewhere/nest.jpg";
  input.scenes[0].pairs[1].image = `${MEDIA}/song.mp3`;
  input.outro.rows[1] = [...input.outro.rows[1], `${MEDIA}/kt-hive.jpg`, "extra"];
  const result = validateLessonScript(input);
  assert.equal(result.ok, false);
  assert.deepEqual(result.errors.map((e) => e.path).sort(), ["outro.rows[1]", "scenes[0].pairs[0].image", "scenes[0].pairs[1].image"]);
});

test("the render fetches every fact picture and closing picture once, with the quiz ones", () => {
  const input = withFacts();
  input.scenes[2].image = `${MEDIA}/kt-quiz.jpg`;
  const { script } = validateLessonScript(input);
  assert.deepEqual(mediaFiles(script), ["kt-quiz.jpg", "kt-nest.jpg", "kt-hive.jpg"]);
});

test("a fact card is built: picture, counting number, name, sentence and a chant that Tommy voices", async () => {
  const dir = lessonDir();
  try {
    const { script } = validateLessonScript(withFacts());
    const said = [];
    let n = 0;
    const voice = async (text) => {
      said.push(text);
      const name = `assets/voice/v${n++}.mp3`;
      writeFileSync(path.join(dir, name), "mp3");
      return { file: name, seconds: 3 };
    };
    const asked = [];
    const media = (url) => (asked.push(url), `assets/media/${url.split("/").pop()}`);
    await buildLesson(dir, script, { voice, mediaUrl: "/uploads/autoclass/animal-homes/r1", media });
    const html = readFileSync(path.join(dir, "compositions", "teach1.html"), "utf8");

    assert.match(html, /class="fact-pic"><img src="assets\/media\/kt-nest\.jpg"/);
    assert.match(html, /fact-big fact-big-xl">3</, "a short number is set big");
    assert.match(html, /fact-big fact-big-lg">Buzz</, "a longer word is set smaller");
    assert.match(html, /c1_0 = \{ v: 0 \}/, "a plain number counts up to its value");
    assert.doesNotMatch(html, /c1_1/, "a word does not count");
    assert.match(html, /class="say fact-say">Nest, nest, best!</, "the chant is shown as it is, without a 'say it with me' lead");
    assert.match(html, /class="spark sp1"/);
    assert.equal(html.match(/repeat: -1/g), null, "nothing loops for ever: the timeline is seeked");
    assert.ok(said.includes("Nest, nest, best!") && said.includes("Hive, hive, alive!"));
    assert.ok(asked.includes(`${MEDIA}/kt-nest.jpg`) && asked.includes(`${MEDIA}/kt-hive.jpg`));

    // A pair without a picture keeps the old layout.
    assert.match(html, /id="teach1-pair2" class="pair"/);

    const outro = readFileSync(path.join(dir, "compositions", "outro.html"), "utf8");
    assert.match(outro, /class="em em-img"><img src="assets\/media\/kt-nest\.jpg"/);
    assert.match(outro, /id="outro-badge">Card 1</);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the Animal Homes scenes (stage.scene home-*) are accepted, need no picture file and build finite motion", async () => {
  const input = structuredClone(animalHomes);
  const kinds = ["nest", "hive", "river"];
  input.scenes[0].pairs.forEach((pair, i) => Object.assign(pair, { repeat: "", big: kinds[i], chant: `Say it: ${kinds[i]}!`, stage: { scene: `home-${kinds[i]}` } }));
  input.outro.rows[0] = [...input.outro.rows[0], "scene:nest"];

  const bad = structuredClone(input);
  bad.scenes[0].pairs[0].stage.scene = "home-castle";
  bad.outro.rows[0][4] = "scene:castle";
  assert.deepEqual(validateLessonScript(bad).errors.map((e) => e.path).sort(), ["outro.rows[0][4]", "scenes[0].pairs[0].stage.scene"]);

  const { script, errors } = validateLessonScript(input);
  assert.deepEqual(errors, []);
  assert.deepEqual(mediaFiles(script), [], "a drawn scene and a drawn icon need no uploaded picture");

  const dir = lessonDir();
  try {
    let n = 0;
    const voice = async () => {
      const name = `assets/voice/v${n++}.mp3`;
      writeFileSync(path.join(dir, name), "mp3");
      return { file: name, seconds: 3 };
    };
    const media = () => assert.fail("a drawn scene fetches no picture");
    await buildLesson(dir, script, { voice, mediaUrl: "/uploads/autoclass/animal-homes/r1", media });
    const html = readFileSync(path.join(dir, "compositions", "teach1.html"), "utf8");
    for (const [i, kind] of kinds.entries()) {
      assert.match(html, new RegExp(`id="teach1-s${i}-ani"`), `${kind}: the animal is drawn`);
      assert.match(html, new RegExp(`tl\\.set\\("#teach1-s${i}-ani"`), `${kind}: the animal moves`);
    }
    assert.equal(html.match(/repeat: -1/g), null, "nothing loops for ever: the timeline is seeked");
    assert.doesNotMatch(html, /Infinity|NaN|undefined/);
    const outro = readFileSync(path.join(dir, "compositions", "outro.html"), "utf8");
    assert.match(outro, /class="em em-img"><svg viewBox="0 0 200 200"/, "the closing row shows the drawn animal");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
