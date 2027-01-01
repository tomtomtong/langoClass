import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { ANALYSIS_BANKS, CITY_SPOTS, MAX_SPOKEN_LINES, isLessonId, lessonWarnings, spokenLines, validateLessonScript } from "../lib/autoclass-script.mjs";

const animalHomes = JSON.parse(readFileSync(new URL("./fixtures/animal-homes.json", import.meta.url), "utf8"));
const copy = () => structuredClone(animalHomes);
const paths = (result) => result.errors.map((e) => e.path);

// The real lesson opens with a warm-up; the tests below use a fixture without it so their scene
// positions stay put.
test("the real animal-homes lesson is valid, opens with a warm-up and follows the rules", () => {
  const real = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/animal-homes.json", import.meta.url), "utf8"));
  const result = validateLessonScript(real);
  assert.deepEqual(result.errors, []);
  assert.equal(result.script.scenes[0].warmup, true);
  assert.deepEqual(lessonWarnings(result.script), []);
});

test("the animal-homes lesson is a valid script", () => {
  const result = validateLessonScript(animalHomes);
  assert.deepEqual(result.errors, []);
  assert.equal(result.ok, true);
  assert.equal(result.script.id, "animal-homes");
  assert.deepEqual(result.script.scenes.map((s) => s.kind), ["teach", "speak", "quiz", "poll", "teach", "quiz", "spell"]);
});

test("finance keeps a compatible phone theme and its quiz timings with a separate host look", () => {
  const input = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/pocket-money-smart-spending.json", import.meta.url), "utf8"));
  const { errors, script } = validateLessonScript(input);
  assert.deepEqual(errors, []);
  assert.equal(script.theme, "mist");
  assert.equal(script.visualStyle, "paper-collage");
  assert.equal(script.scenes.length, 23);
  assert.equal(script.scenes.reduce((seconds, scene) => seconds + (scene.seconds ?? scene.timeLimit ?? 0), 0), 465);
  assert.deepEqual(script.scenes.filter((scene) => scene.kind === "quiz").map(({ bgm, timeLimit }) => [bgm, timeLimit]), [
    ["warm", 20], ["warm", 20], ["warm", 20],
  ]);
  assert.deepEqual(paths(validateLessonScript({ ...input, theme: "paper-collage" })), ["theme"]);
});

test("defaults are filled in: banks, tutor lines, outline, voice, timings", () => {
  const { script } = validateLessonScript(animalHomes);
  assert.deepEqual(Object.keys(script.analysis).sort(), [...ANALYSIS_BANKS].sort());
  assert.deepEqual(Object.keys(script.speakAnalysis).sort(), [...ANALYSIS_BANKS].sort());
  assert.ok(script.tutor.leadIns.length && script.tutor.leadOuts.length);
  assert.match(script.tutor.outline, /A bee lives in a hive\./);
  assert.match(script.tutor.outline, /Quiz: Where does a bee live\? Answer: hive\./);
  assert.deepEqual(script.voice, { language: "en-US", speakingRate: 1 });
  assert.equal(script.tutor.sttLanguage, "yue");
  assert.equal(script.scenes[2].timeLimit, 20);
});

test("pace keeps the pause lengths and rejects one that is not a few seconds", () => {
  const input = copy();
  input.pace = { echo: 3.6, teach: 2.4, city: 2.6, between: 2, guess: 3, point: 0.5 };
  assert.deepEqual(validateLessonScript(input).script.pace, { echo: 3.6, teach: 2.4, city: 2.6, between: 2, guess: 3, point: 0.5 });
  input.pace = { echo: 30 };
  assert.deepEqual(paths(validateLessonScript(input)), ["pace.echo"]);
  delete input.pace;
  assert.equal(validateLessonScript(input).script.pace, undefined);
});

test("a bank given in the script replaces only that bank", () => {
  const input = copy();
  input.analysis = { allRight: ["Yes!"] };
  const { script } = validateLessonScript(input);
  assert.deepEqual(script.analysis.allRight, ["Yes!"]);
  assert.ok(script.analysis.mixed.length > 1);
});

test("unknown banks and bad lines are reported by path", () => {
  const input = copy();
  input.analysis = { allWrong: ["x"], mixed: [] };
  input.speakAnalysis = { leadIn: [42] };
  const result = validateLessonScript(input);
  assert.equal(result.ok, false);
  assert.equal(result.script, null);
  assert.deepEqual(paths(result), ["analysis.allWrong", "analysis.mixed", "speakAnalysis.leadIn[0]"]);
});

test("quiz checks: correct in range, distinct options, wrongLines keyed by a wrong option", () => {
  const input = copy();
  input.scenes[2].correct = 4;
  input.scenes[5].options = ["frog", "frog"];
  input.scenes[5].wrongLines = { rabbit: ["no"], owl: ["no"] };
  const result = validateLessonScript(input);
  assert.deepEqual(paths(result), [
    "scenes[2].correct",
    "scenes[5].options",
    "scenes[5].correct",
    "scenes[5].wrongLines.rabbit",
    "scenes[5].wrongLines.owl",
  ]);
});

test("the right answer cannot have a wrong-answer line", () => {
  const input = copy();
  input.scenes[2].wrongLines = { hive: ["That is right!"] };
  assert.deepEqual(paths(validateLessonScript(input)), ["scenes[2].wrongLines.hive"]);
});

test("required fields, kinds and ids", () => {
  assert.deepEqual(paths(validateLessonScript(null)), [""]);
  const input = copy();
  input.id = "Animal Homes";
  delete input.title;
  input.scenes[0].kind = "lecture";
  delete input.scenes[1].ask;
  input.outro.rows[0] = ["🐦", "bird", "nest"];
  const result = validateLessonScript(input);
  assert.deepEqual(paths(result), ["id", "title", "outro.rows[0]", "scenes[0].kind", "scenes[1].ask"]);
});

test("a lesson needs a scene that is not a poll, and not too many scenes", () => {
  const polls = copy();
  polls.scenes = [polls.scenes[3]];
  assert.deepEqual(paths(validateLessonScript(polls)), ["scenes"]);
  const none = copy();
  none.scenes = [];
  assert.deepEqual(paths(validateLessonScript(none)), ["scenes"]);
  const many = copy();
  many.scenes = Array.from({ length: 26 }, () => many.scenes[0]);
  assert.deepEqual(paths(validateLessonScript(many)), ["scenes"]);
});

test("an ask scene: an open question marked against its answer", () => {
  const input = copy();
  const ask = { kind: "ask", q: "What do you do first?", answer: "Stop and check with a number you know.", ask: "Your turn! What do you do first?", reveal: "Stop, and check first!" };
  input.scenes.push(ask);
  const result = validateLessonScript(input);
  assert.deepEqual(result.errors, []);
  const scene = result.script.scenes.at(-1);
  assert.deepEqual(scene, { ...ask, emoji: "", seconds: 30 });
  assert.ok(spokenLines(result.script).includes(ask.reveal));
  assert.match(result.script.tutor.outline, /Question: What do you do first\? Answer: Stop and check/);

  input.scenes[input.scenes.length - 1] = { kind: "ask", q: "Why?", seconds: 5 };
  const bad = validateLessonScript(input);
  const last = `scenes[${input.scenes.length - 1}]`;
  assert.deepEqual(paths(bad), [`${last}.answer`, `${last}.ask`, `${last}.reveal`, `${last}.seconds`]);
});

test("highlight index and ranges", () => {
  const input = copy();
  input.intro.hl = 3;
  input.scenes[0].hl = 1.5;
  input.scenes[1].seconds = 2;
  input.voice = { language: "english", speakingRate: 3 };
  assert.deepEqual(paths(validateLessonScript(input)), ["voice.language", "voice.speakingRate", "intro.hl", "scenes[0].hl", "scenes[1].seconds"]);
});

test("spoken lines are distinct and capped", () => {
  const { script } = validateLessonScript(animalHomes);
  const lines = spokenLines(script);
  assert.equal(new Set(lines).size, lines.length);
  assert.ok(lines.includes(script.intro.say[0]));
  assert.ok(lines.includes(script.scenes[2].wrongLines.nest[0]));
  assert.ok(lines.includes(script.tutor.leadIns[0]));
  const huge = copy();
  huge.analysis = Object.fromEntries(ANALYSIS_BANKS.map((bank) => [bank, Array.from({ length: 8 }, (_, i) => `${bank} ${i}`)]));
  huge.speakAnalysis = Object.fromEntries(ANALYSIS_BANKS.map((bank) => [bank, Array.from({ length: 8 }, (_, i) => `say ${bank} ${i}`)]));
  huge.scenes = Array.from({ length: 20 }, (_, n) => ({
    ...animalHomes.scenes[0],
    pairs: animalHomes.scenes[0].pairs.map((p, i) => ({ ...p, say: `${p.say} ${n}`, repeat: `${p.repeat} ${n}.${i}` })),
  }));
  const result = validateLessonScript(huge);
  assert.equal(result.ok, false);
  assert.match(result.errors[0].message, new RegExp(String(MAX_SPOKEN_LINES)));
});

test("lesson ids", () => {
  assert.equal(isLessonId("animal-homes"), true);
  assert.equal(isLessonId("a"), true);
  assert.equal(isLessonId("-x"), false);
  assert.equal(isLessonId("../x"), false);
  assert.equal(isLessonId("x".repeat(61)), false);
});

test("a section's autoclass item keeps only its lesson id through the course store", async () => {
  const { createRequire } = await import("node:module");
  const { normalizeExercise } = createRequire(import.meta.url)("../lib/cms-store.js");
  const item = normalizeExercise({ type: "autoclass", title: "Animal Homes", items: [{ lessonId: "animal-homes", extra: 1 }] }, 1);
  assert.equal(item.type, "autoclass");
  assert.deepEqual(item.items, [{ lessonId: "animal-homes" }]);
  assert.deepEqual(normalizeExercise({ type: "autoclass", items: [{ lessonId: "../x" }] }, 1).items, []);
});

test("tutor.audience is optional text", () => {
  assert.equal(validateLessonScript(copy()).script.tutor.audience, "");
  const input = copy();
  input.tutor = { ...(input.tutor || {}), audience: "older adults in Hong Kong" };
  assert.equal(validateLessonScript(input).script.tutor.audience, "older adults in Hong Kong");
  input.tutor.audience = "x".repeat(201);
  assert.deepEqual(paths(validateLessonScript(input)), ["tutor.audience"]);
});

test("tutor.groupRate and tutor.watchMax have defaults and limits", () => {
  const defaults = validateLessonScript(copy()).script.tutor;
  assert.equal(defaults.groupRate, 10);
  assert.equal(defaults.watchMax, 3);
  const input = copy();
  input.tutor = { ...(input.tutor || {}), groupRate: 4, watchMax: 0 };
  const set = validateLessonScript(input).script.tutor;
  assert.equal(set.groupRate, 4);
  assert.equal(set.watchMax, 0);
  input.tutor.groupRate = 0;
  input.tutor.watchMax = 11;
  assert.deepEqual(paths(validateLessonScript(input)).sort(), ["tutor.groupRate", "tutor.watchMax"]);
});

const SPELL = {
  kind: "spell",
  ask: "Let's play a spelling race!",
  reveal: "Great spelling, everyone!",
  words: [
    { emoji: "🐦", word: "Bird", hint: "lives in a nest" },
    { emoji: "🐝", word: "bee" },
    { emoji: "🐟", word: "fish" },
  ],
};

test("a spell scene: words lower-cased, seconds defaulted, lines spoken, words in the outline", () => {
  const input = copy();
  input.scenes.push(structuredClone(SPELL));
  const result = validateLessonScript(input);
  assert.deepEqual(result.errors, []);
  const scene = result.script.scenes.at(-1);
  assert.equal(scene.kind, "spell");
  assert.equal(scene.seconds, 60);
  assert.deepEqual(scene.words.map((w) => w.word), ["bird", "bee", "fish"]);
  assert.equal(scene.words[1].hint, "");
  const lines = spokenLines(result.script);
  assert.ok(lines.includes(SPELL.ask) && lines.includes(SPELL.reveal));
  assert.match(result.script.tutor.outline, /Spelling race: bird, bee, fish\./);
});

test("spell checks: 3 to 12 words, letters only, all different, seconds in range", () => {
  const input = copy();
  input.scenes.push(
    { ...structuredClone(SPELL), words: SPELL.words.slice(0, 2) },
    { ...structuredClone(SPELL), seconds: 5, words: [{ emoji: "🍦", word: "ice cream" }, { emoji: "🐝", word: "bee" }, { emoji: "🐝", word: "Bee" }] },
  );
  const result = validateLessonScript(input);
  assert.deepEqual(paths(result), ["scenes[7].words", "scenes[8].words[0].word", "scenes[8].words", "scenes[8].seconds"]);
});

test("a quiz may have a picture and a sound clip from the shared media folder", () => {
  const input = copy();
  input.scenes[2].image = "/uploads/autoclass/_media/kai-tak.jpg";
  input.scenes[2].clip = { src: "/uploads/autoclass/_media/song_1.mp3", from: 12.5 };
  const result = validateLessonScript(input);
  assert.deepEqual(result.errors, []);
  assert.equal(result.script.scenes[2].image, "/uploads/autoclass/_media/kai-tak.jpg");
  assert.deepEqual(result.script.scenes[2].clip, { src: "/uploads/autoclass/_media/song_1.mp3", from: 12.5, seconds: 15 });
  assert.equal("image" in result.script.scenes[5], false, "no media unless asked for");
});

test("quiz media must be the right kind of file in the media folder, and a short clip", () => {
  const input = copy();
  input.scenes[2].image = "https://example.com/kai-tak.jpg";
  input.scenes[2].clip = { src: "/uploads/autoclass/_media/song.jpg", from: -1, seconds: 90 };
  input.scenes[5].image = "/uploads/autoclass/_media/song.mp3";
  input.scenes[5].clip = { src: "/uploads/autoclass/_media/../x.mp3" };
  assert.deepEqual(paths(validateLessonScript(input)), [
    "scenes[2].image",
    "scenes[2].clip.from",
    "scenes[2].clip.seconds",
    "scenes[2].clip.src",
    "scenes[5].image",
    "scenes[5].clip.src",
  ]);
});

test("a say-it-with-me scene may name the language the sentence is in", () => {
  const input = copy();
  assert.equal("language" in validateLessonScript(input).script.scenes[1], false, "English unless asked");
  input.scenes[1].language = "ja";
  assert.equal(validateLessonScript(input).script.scenes[1].language, "ja");
  input.scenes[1].language = "japanese";
  assert.deepEqual(paths(validateLessonScript(input)), ["scenes[1].language"]);
});

test("a single read-along can keep a registered animation", () => {
  const input = copy();
  input.scenes[1].scene = "seahorse-dad";
  const result = validateLessonScript(input);
  assert.ok(result.ok);
  assert.equal(result.script.scenes[1].scene, "seahorse-dad");
  input.scenes[1].scene = "unknown-drawing";
  assert.deepEqual(paths(validateLessonScript(input)), ["scenes[1].scene"]);
});

test("a quiz may play a video (e.g. the ad) after the answer, up to a minute", () => {
  const input = copy();
  input.scenes[2].revealVideo = { src: "/uploads/autoclass/_media/remy-martin-ad.mp4", from: 2, seconds: 30 };
  const ok = validateLessonScript(input);
  assert.deepEqual(ok.errors, []);
  assert.deepEqual(ok.script.scenes[2].revealVideo, { src: "/uploads/autoclass/_media/remy-martin-ad.mp4", from: 2, seconds: 30 });
  input.scenes[2].revealVideo = { src: "/uploads/autoclass/_media/song.mp3", seconds: 90 };
  input.scenes[5].clip = { src: "/uploads/autoclass/_media/ad.mp4" };
  assert.deepEqual(paths(validateLessonScript(input)), ["scenes[2].revealVideo.seconds", "scenes[2].revealVideo.src", "scenes[5].clip.src"]);
});

test("the hk-nostalgia lesson follows the lesson rules", () => {
  const lesson = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/hk-nostalgia.json", import.meta.url), "utf8"));
  const { script } = validateLessonScript(lesson);
  assert.deepEqual(lessonWarnings(script), []);
});

test("lessonWarnings points at the rules a script breaks without blocking it", () => {
  const lesson = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/hk-nostalgia.json", import.meta.url), "utf8"));
  // No warm-up first, a song quiz with no intro, a short open question and a word for children.
  lesson.scenes = lesson.scenes.filter((scene) => !scene.warmup);
  const song = lesson.scenes.find((scene) => scene.kind === "quiz" && scene.clip);
  delete song.intro;
  lesson.scenes.push({ kind: "ask", emoji: "?", q: "Q?", ask: "小朋友，講下？", answer: "a", reveal: "ok", seconds: 10 });
  const checked = validateLessonScript(lesson);
  assert.equal(checked.ok, true, "still a valid script");
  const warnings = lessonWarnings(checked.script);
  assert.equal(warnings.length, 4);
  assert.match(warnings[0], /warm-up/);
  assert.ok(warnings.some((w) => /intro/.test(w)));
  assert.ok(warnings.some((w) => /20 seconds/.test(w)));
  assert.ok(warnings.some((w) => /小朋友/.test(w)));
});

test("lessonWarnings suggests a sharing question when the answer key says anything goes", () => {
  const lesson = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/hk-nostalgia.json", import.meta.url), "utf8"));
  const scene = lesson.scenes.find((s) => s.kind === "ask" && s.open);
  delete scene.open;
  scene.answer = "講出任何一個香港地方都得。";
  const checked = validateLessonScript(lesson);
  assert.equal(checked.ok, true);
  assert.ok(lessonWarnings(checked.script).some((w) => /open: true/.test(w)));
});

test("a teach scene can use the live player's build layout (chip, definition, example and their cues)", () => {
  const script = copy();
  const teach = script.scenes.find((s) => s.kind === "teach");
  teach.layout = "build";
  Object.assign(teach.pairs[0], { chip: "P", tone: "pink", def: "Your main reason.", quote: "We should ban it.", defCue: "main", quoteCue: "ban", think: "What is a Point?" });
  const kept = validateLessonScript(script);
  assert.deepEqual(kept.errors, []);
  const out = kept.script.scenes.find((s) => s.kind === "teach");
  assert.equal(out.layout, "build");
  assert.deepEqual(
    { chip: out.pairs[0].chip, tone: out.pairs[0].tone, def: out.pairs[0].def, quote: out.pairs[0].quote, defCue: out.pairs[0].defCue, quoteCue: out.pairs[0].quoteCue },
    { chip: "P", tone: "pink", def: "Your main reason.", quote: "We should ban it.", defCue: "main", quoteCue: "ban" }
  );
  assert.equal(out.pairs[0].think, "What is a Point?");
  teach.pairs[0].tone = "neon";
  assert.ok(paths(validateLessonScript(script)).includes("scenes[0].pairs[0].tone") || paths(validateLessonScript(script)).some((p) => p.endsWith(".tone")));
});

test("the real unsdg-workplace-demo lesson is valid, keeps its build steps and has no warnings", () => {
  const real = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/unsdg-workplace-demo.json", import.meta.url), "utf8"));
  const result = validateLessonScript(real);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(lessonWarnings(result.script), []);
  for (const scene of result.script.scenes.filter((s) => s.layout === "build")) {
    for (const pair of scene.pairs) {
      assert.ok(pair.chip && pair.def, `${pair.home} has a chip and a definition`);
      for (const cue of [pair.defCue, pair.quoteCue].filter(Boolean)) assert.ok(pair.say.includes(cue), `${pair.home}: "${cue}" is in what Tommy says`);
    }
  }
});

const washerScene = () => ({
  kind: "appliance",
  figure: "washer",
  title: "Use the washing machine",
  ask: "Let's wash some clothes!",
  reveal: "Lovely and clean!",
  seconds: 90,
  steps: [
    { id: "load", text: "Put clothes in", say: "First, the clothes." },
    { id: "soap", text: "Add soap" },
    { id: "close", text: "Close the door" },
    { id: "start", text: "Start" },
  ],
});

test("an appliance scene: validated, its lines spoken, in the outline", () => {
  const script = copy();
  script.scenes.push(washerScene());
  const result = validateLessonScript(script);
  assert.deepEqual(result.errors, []);
  const scene = result.script.scenes.at(-1);
  assert.equal(scene.kind, "appliance");
  assert.equal(scene.seconds, 90);
  assert.ok(spokenLines(result.script).includes("First, the clothes."));
  assert.ok(spokenLines(result.script).includes("Lovely and clean!"));
  assert.match(result.script.tutor.outline, /Play along: Use the washing machine\./);
});

test("an appliance scene: unknown figure or step, repeated steps and steps out of order are refused", () => {
  const bad = (fn) => { const script = copy(); const scene = washerScene(); fn(scene); script.scenes.push(scene); return paths(validateLessonScript(script)); };
  assert.ok(bad((s) => { s.figure = "toaster"; }).includes("scenes[7].figure"));
  assert.ok(bad((s) => { s.steps[1].id = "wash"; }).some((p) => p.endsWith("steps[1].id")));
  assert.ok(bad((s) => { s.steps[1].id = "load"; }).includes("scenes[7].steps"));
  assert.ok(bad((s) => { s.steps.reverse(); }).includes("scenes[7].steps"));
  assert.ok(bad((s) => { s.steps = [s.steps[0]]; }).some((p) => p.startsWith("scenes[7].steps")));
});

test("an appliance scene shorter than 60 seconds is warned about, not refused", () => {
  const script = copy();
  script.theme = "elderly";
  script.scenes.push({ ...washerScene(), seconds: 30 });
  const result = validateLessonScript(script);
  assert.deepEqual(result.errors, []);
  assert.ok(lessonWarnings(result.script).some((w) => /at least 60 seconds/.test(w)));
});

test("an appliance scene can show the machine see-through and have Tommy tour its parts", () => {
  const script = copy();
  script.scenes.push({ ...washerScene(), inside: true, tour: ["This is the drum.", "This is the motor."] });
  const result = validateLessonScript(script);
  assert.deepEqual(result.errors, []);
  const scene = result.script.scenes.at(-1);
  assert.equal(scene.inside, true);
  assert.deepEqual(scene.tour, ["This is the drum.", "This is the motor."]);
  assert.ok(spokenLines(result.script).includes("This is the motor."));
  const plain = copy();
  plain.scenes.push(washerScene());
  const bare = validateLessonScript(plain).script.scenes.at(-1);
  assert.equal(bare.inside, undefined);
  assert.equal(bare.tour, undefined);
});

test("a city scene: validated, its lines spoken, and an unknown spot or a missing line refused", () => {
  const script = copy();
  script.scenes.splice(1, 0, { kind: "city", spot: "cha-chaan-teng", title: ["第二组：", "茶餐厅点餐"], say: "你看，这里有一家茶餐厅！", arrive: "到了！" });
  const result = validateLessonScript(script);
  assert.deepEqual(result.errors, []);
  const scene = result.script.scenes[1];
  assert.deepEqual(scene, { kind: "city", spot: "cha-chaan-teng", title: ["第二组：", "茶餐厅点餐"], say: "你看，这里有一家茶餐厅！", arrive: "到了！" });
  assert.ok(spokenLines(result.script).includes("你看，这里有一家茶餐厅！"));
  assert.ok(spokenLines(result.script).includes("到了！"));

  const bad = copy();
  bad.scenes.splice(1, 0, { kind: "city", spot: "moon", title: ["x"] });
  assert.deepEqual(paths(validateLessonScript(bad)).sort(), ["scenes[1].say", "scenes[1].spot"]);
});

test("a qa scene: validated with defaults, its lines spoken, and a missing line or a bad time refused", () => {
  const script = copy();
  script.scenes.splice(1, 0, { kind: "qa", say: "有咩想問我？㩒電話嘅手掣！", close: "好，多謝大家！" });
  const result = validateLessonScript(script);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.script.scenes[1], { kind: "qa", say: "有咩想問我？㩒電話嘅手掣！", close: "好，多謝大家！", seconds: 90 });
  assert.ok(spokenLines(result.script).includes("好，多謝大家！"));

  const bad = copy();
  bad.scenes.splice(1, 0, { kind: "qa", seconds: 5 });
  assert.deepEqual(paths(validateLessonScript(bad)).sort(), ["scenes[1].say", "scenes[1].seconds"]);
});

test("a qa scene does not count against the 25-scene limit", () => {
  const script = copy();
  const teach = script.scenes.find((s) => s.kind === "teach");
  script.scenes = Array.from({ length: 25 }, () => structuredClone(teach));
  script.scenes.push({ kind: "qa", say: "有咩想問我？" });
  assert.deepEqual(paths(validateLessonScript(script)).filter((p) => p === "scenes"), []);
  script.scenes.push(structuredClone(teach));
  assert.deepEqual(paths(validateLessonScript(script)).filter((p) => p === "scenes"), ["scenes"]);
});

test("a qa scene with the tutor switched off draws a warning", () => {
  const script = copy();
  script.tutor = { enabled: false };
  script.scenes.splice(1, 0, { kind: "qa", say: "有咩想問我？" });
  const result = validateLessonScript(script);
  assert.deepEqual(result.errors, []);
  assert.ok(lessonWarnings(result.script).some((w) => /qa/.test(w)));
});

test("a city scene's arrive line is optional", () => {
  const script = copy();
  script.scenes.splice(1, 0, { kind: "city", spot: "cha-chaan-teng", title: ["茶餐厅"], say: "到了！" });
  const result = validateLessonScript(script);
  assert.deepEqual(result.errors, []);
  assert.equal("arrive" in result.script.scenes[1], false);
});

test("the cha chaan teng city sample lesson is valid and follows the rules", () => {
  const real = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/cantonese-cha-chaan-teng-city.json", import.meta.url), "utf8"));
  const result = validateLessonScript(real);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(lessonWarnings(result.script), []);
});

test("every city spot the script accepts is one the street can zoom to, and the other way round", () => {
  // public/autoclass-city.js is a browser script: run it with a stub window to read its SPOTS.
  const window = {};
  vm.runInNewContext(readFileSync(new URL("../public/autoclass-city.js", import.meta.url), "utf8"), { window, Math, performance: {}, requestAnimationFrame() {} });
  assert.deepEqual(Object.keys(window.LangoCity.SPOTS).sort(), [...CITY_SPOTS].sort());
  for (const spot of CITY_SPOTS) {
    const script = copy();
    script.scenes.splice(1, 0, { kind: "city", spot, title: ["x"], say: "到了！" });
    assert.deepEqual(validateLessonScript(script).errors, [], spot);
    const [x, y, w, h] = window.LangoCity.viewOf(spot);
    assert.ok(w > 0 && h > 0 && w < window.LangoCity.VB_W, `${spot} zooms in`);
    assert.ok(window.LangoCity.markup({ spot }).includes("city-pin"), `${spot} has a pin`);
  }
});

test("a speak scene accepts optional role-play image, NPC cue/reply text, and MP3 voice clips", () => {
  const script = copy();
  script.scenes.push({
    kind: "speak",
    image: "/uploads/autoclass/_media/ct-roleplay-order.jpg",
    role: "角色扮演 · 茶餐廳阿姐",
    cue: "飲咩呀？快啲講！",
    cueAudio: "/uploads/autoclass/_media/ct-roleplay-order-cue.mp3",
    reply: "好！凍奶茶走冰一杯！",
    replyAudio: "/uploads/autoclass/_media/ct-roleplay-order-reply.mp3",
    sentence: "唔該，一杯凍奶茶走冰。",
    language: "yue",
    ask: "开口点单！",
    again: "再来一遍！",
  });
  const ok = validateLessonScript(script);
  assert.deepEqual(ok.errors, []);
  const saved = ok.script.scenes.at(-1);
  assert.equal(saved.cueAudio, "/uploads/autoclass/_media/ct-roleplay-order-cue.mp3");
  assert.equal(saved.reply, "好！凍奶茶走冰一杯！");
  assert.equal(saved.replyAudio, "/uploads/autoclass/_media/ct-roleplay-order-reply.mp3");

  const bad = copy();
  bad.scenes.push({
    kind: "speak",
    cueAudio: "/uploads/autoclass/_media/not-audio.jpg",
    replyAudio: "https://evil.example/a.mp3",
    sentence: "Hello",
    ask: "Say it",
    again: "Again",
  });
  assert.deepEqual(paths(validateLessonScript(bad)).sort(), [`scenes[${bad.scenes.length - 1}].cueAudio`, `scenes[${bad.scenes.length - 1}].replyAudio`]);
});

test("any scene may set an optional BGM mood and unknown moods are rejected", () => {
  const script = copy();
  script.scenes[0].bgm = "stand";
  const ok = validateLessonScript(script);
  assert.deepEqual(ok.errors, []);
  assert.equal(ok.script.scenes[0].bgm, "stand");

  const bad = copy();
  bad.scenes[0].bgm = "heavy-metal";
  assert.deepEqual(paths(validateLessonScript(bad)), ["scenes[0].bgm"]);
});

test("a lesson can bring its own BGM tracks and cues from the media folder, and scenes name them", () => {
  const input = copy();
  input.audio = {
    bgm: { "tram-main": { src: "/uploads/autoclass/_media/tram-main.mp3", trim: 0.7 }, "tram-soft": { src: "/uploads/autoclass/_media/tram-soft.m4a" } },
    sfx: { enter: { src: "/uploads/autoclass/_media/tram-bell.mp3", volume: 0.5 }, done: { src: "/uploads/autoclass/_media/tram-done.mp3" } },
    credit: [{ file: "tram-main.mp3", source: "https://pixabay.com/music/x", creator: "Someone", license: "Pixabay Content License", downloaded: "2026-12-15" }],
  };
  input.scenes[0].bgm = "tram-main";
  input.scenes[1].bgm = "silent";
  input.scenes[2].bgm = "warm";
  input.scenes[0].tommy = "side";
  const ok = validateLessonScript(input);
  assert.deepEqual(ok.errors, []);
  assert.equal(ok.script.audio.bgm["tram-main"].trim, 0.7);
  assert.equal(ok.script.audio.bgm["tram-soft"].trim, 0.85);
  assert.equal(ok.script.audio.sfx.done.volume, 0.7);
  assert.equal(ok.script.audio.credit[0].creator, "Someone");
  assert.equal(ok.script.scenes[0].bgm, "tram-main");
  assert.equal(ok.script.scenes[1].bgm, "silent");
  assert.equal(ok.script.scenes[0].tommy, "side");
  // A lesson with no audio is unchanged.
  assert.equal(validateLessonScript(copy()).script.audio, undefined);
});

test("lesson audio rejects outside files, odd names, unknown cues and tracks no scene can find", () => {
  const bad = copy();
  bad.audio = {
    bgm: { warm: { src: "/uploads/autoclass/_media/a.mp3" }, "Bad Name": { src: "/uploads/autoclass/_media/b.mp3" }, remote: { src: "https://evil.example/a.mp3" }, pic: { src: "/uploads/autoclass/_media/p.png" } },
    sfx: { boom: { src: "/uploads/autoclass/_media/c.mp3" }, reveal: { src: "/uploads/autoclass/_media/d.mp3", volume: 3 } },
    credit: [{ file: "x.mp3", source: "https://pixabay.com/music/x" }],
  };
  bad.scenes[0].bgm = "missing-track";
  bad.scenes[1].tommy = "giant";
  assert.deepEqual(paths(validateLessonScript(bad)).sort(), [
    "audio.bgm.Bad Name",
    "audio.bgm.pic.src",
    "audio.bgm.remote.src",
    "audio.bgm.warm",
    "audio.credit[0].license",
    "audio.sfx.boom",
    "audio.sfx.reveal.volume",
    "scenes[0].bgm",
    "scenes[1].tommy",
  ]);
});

test("lessonWarnings checks a course's own sound and Tommy shots, and leaves older lessons alone", () => {
  const base = () => {
    const input = copy();
    input.scenes = Array.from({ length: 5 }, (_, i) => ({ ...copy().scenes[0], bgm: i % 2 ? "tram-soft" : "tram-main" }));
    input.audio = {
      bgm: { "tram-main": { src: "/uploads/autoclass/_media/tram-main.mp3" }, "tram-soft": { src: "/uploads/autoclass/_media/tram-soft.mp3" } },
      sfx: { enter: { src: "/uploads/autoclass/_media/tram-bell.mp3" } },
      credit: ["tram-main.mp3", "tram-soft.mp3", "tram-bell.mp3"].map((file) => ({ file, source: "https://pixabay.com/x", license: "Pixabay Content License" })),
    };
    input.scenes[0].tommy = "full";
    input.scenes[1].tommy = "side";
    return input;
  };
  const check = (input, context) => lessonWarnings(validateLessonScript(input).script, context).filter((w) => /audio|Tommy is shown/.test(w));
  assert.deepEqual(check(base()), []);

  // A lesson with no audio, bgm or shots draws none of these.
  assert.deepEqual(check(copy()), []);

  // A file with no credit.
  const noCredit = base();
  noCredit.audio.credit = noCredit.audio.credit.filter((c) => c.file !== "tram-bell.mp3");
  assert.match(check(noCredit)[0], /audio\.sfx\.enter: add an `audio\.credit` entry for tram-bell\.mp3/);

  // The same shot more than three scenes in a row (no `tommy` is the corner bust).
  const samey = base();
  samey.scenes.forEach((scene) => delete scene.tommy);
  samey.scenes[0].tommy = "bust";
  assert.match(check(samey)[0], /Tommy is shown "bust" for more than 3 scenes in a row/);

  // A run without him is fine: a story or a set of cards may be told by his voice alone.
  samey.scenes.forEach((scene) => (scene.tommy = "off"));
  assert.deepEqual(check(samey), []);

  // One piece of music all the way through.
  const flat = base();
  flat.scenes.forEach((scene) => (scene.bgm = "tram-main"));
  assert.match(check(flat)[0], /every scene plays the same music/);

  // The same files as a recent lesson.
  const other = { id: "market", audio: structuredClone(base().audio) };
  assert.match(check(base(), { recent: [other] })[0], /same music files and cues as "market"/);
  assert.deepEqual(check(base(), { recent: [{ id: "x", audio: { bgm: { a: { src: "/uploads/autoclass/_media/other.mp3" } } } }] }), []);
});

test("a role-play turn may have no opening line: the previous reply is its prompt", () => {
  const first = { cue: "飲咩呀？", sentence: "唔該，一杯凍奶茶。", reply: "好！" };
  const second = { sentence: "平啲啦！", reply: "好啦！", cueAudio: undefined };
  const script = copy();
  script.scenes.push({ kind: "speak", sentence: first.sentence, language: "yue", ask: "開口！", again: "好！", turns: [first, second] });
  const ok = validateLessonScript(script);
  assert.deepEqual(ok.errors, []);
  assert.equal("cue" in ok.script.scenes.at(-1).turns[1], false);
  assert.ok(Array.isArray(spokenLines(ok.script)));
});

test("a speak scene may have 1 to 4 role-play turns, each with its own NPC lines", () => {
  const turn = { cue: "飲咩呀？", sentence: "唔該，一杯凍奶茶。", reply: "好！", pick: "我哋抽一位同學！", again: "好叻！" };
  const script = copy();
  script.scenes.push({ kind: "speak", sentence: turn.sentence, language: "yue", ask: "開口！", again: "好！", turns: [turn, { ...turn, cueAudio: "/uploads/autoclass/_media/t2-cue.mp3" }] });
  const ok = validateLessonScript(script);
  assert.deepEqual(ok.errors, []);
  const saved = ok.script.scenes.at(-1);
  assert.equal(saved.turns.length, 2);
  assert.equal(saved.turns[0].pick, "我哋抽一位同學！");
  assert.equal(saved.turns[1].cueAudio, "/uploads/autoclass/_media/t2-cue.mp3");
  // The lines Tommy says for a turn are voiced ahead; an NPC line with a recording is not.
  const lines = spokenLines(ok.script);
  assert.ok(lines.includes("我哋抽一位同學！") && lines.includes("好叻！"));
  assert.ok(lines.includes("飲咩呀？"), "a turn with no recording has Tommy read the NPC line");

  const cast = copy();
  cast.scenes.push({
    kind: "speak",
    sentence: turn.sentence,
    language: "yue",
    ask: "開口！",
    again: "好！",
    npc: "街市水果檔嘅老闆娘。",
    voice: "YCAPSHGzUmYdPAwR2mmV",
    turns: [{ ...turn, hold: "嗯，等我睇下呀。", ai: true }],
  });
  const withVoice = validateLessonScript(cast);
  assert.deepEqual(withVoice.errors, []);
  assert.equal(withVoice.script.scenes.at(-1).voice, "YCAPSHGzUmYdPAwR2mmV");
  const castLines = spokenLines(withVoice.script);
  assert.equal(castLines.includes("飲咩呀？"), false);
  assert.equal(castLines.includes("嗯，等我睇下呀。"), false);
  assert.ok(castLines.includes("開口！"));

  const badVoice = copy();
  badVoice.scenes.push({ ...cast.scenes.at(-1), voice: "tommy" });
  assert.ok(paths(validateLessonScript(badVoice)).includes(`scenes[${badVoice.scenes.length - 1}].voice`));

  const none = copy();
  none.scenes.push({ ...script.scenes.at(-1), turns: [] });
  assert.deepEqual(paths(validateLessonScript(none)), [`scenes[${none.scenes.length - 1}].turns`]);
  const many = copy();
  many.scenes.push({ ...script.scenes.at(-1), turns: Array.from({ length: 5 }, () => turn) });
  assert.deepEqual(paths(validateLessonScript(many)), [`scenes[${many.scenes.length - 1}].turns`]);
  const bad = copy();
  bad.scenes.push({ ...script.scenes.at(-1), turns: [{ cue: "x", sentence: "y", cueAudio: "/uploads/autoclass/_media/not-audio.jpg" }] });
  assert.deepEqual(paths(validateLessonScript(bad)), [`scenes[${bad.scenes.length - 1}].turns[0].cueAudio`]);
});

const writeScene = () => ({
  kind: "write",
  title: "Write 日 and 月",
  characters: "日月",
  ask: "Now you write! Watch me, then trace it.",
  reveal: "Beautiful writing, everyone!",
  seconds: 120,
});

test("a write scene: validated, its lines spoken, in the outline", () => {
  const script = copy();
  script.scenes.push(writeScene());
  const result = validateLessonScript(script);
  assert.deepEqual(result.errors, []);
  const scene = result.script.scenes.at(-1);
  assert.equal(scene.kind, "write");
  assert.equal(scene.characters, "日月");
  assert.equal(scene.seconds, 120);
  assert.ok(spokenLines(result.script).includes("Now you write! Watch me, then trace it."));
  assert.ok(spokenLines(result.script).includes("Beautiful writing, everyone!"));
  assert.match(result.script.tutor.outline, /Writing practice: Write 日 and 月\. Characters: 日月\./);
});

test("a write scene: 1 to 4 Chinese characters only", () => {
  const bad = (characters) => { const script = copy(); script.scenes.push({ ...writeScene(), characters }); return paths(validateLessonScript(script)); };
  assert.ok(bad("").includes("scenes[7].characters"));
  assert.ok(bad("日月家字好").includes("scenes[7].characters"));
  assert.ok(bad("abc").includes("scenes[7].characters"));
  assert.ok(bad("日 月").includes("scenes[7].characters"));
  assert.deepEqual(bad("日"), []);
  assert.deepEqual(bad(["日", "月"]), []);
});

test("a write scene refuses a character that has no stroke data", () => {
  const bad = (characters) => { const script = copy(); script.scenes.push({ ...writeScene(), characters }); return validateLessonScript(script).errors; };
  const errors = bad("家休");
  assert.equal(errors.length, 1);
  assert.equal(errors[0].path, "scenes[7].characters");
  assert.match(errors[0].message, /No stroke data for 休/);
  assert.deepEqual(bad("家"), []);
});

test("the writable-character list is the characters that have stroke data", async () => {
  const strokes = JSON.parse(readFileSync(new URL("../public/figures/hanzi-strokes.json", import.meta.url), "utf8")).characters;
  const { WRITABLE_CHARACTERS } = await import("../lib/hanzi-writable.mjs");
  assert.equal(WRITABLE_CHARACTERS, Object.keys(strokes).join(""));
});

test("a write scene gives at least 45 seconds a character, a warning and not a refusal", () => {
  const script = copy();
  script.scenes.push({ ...writeScene(), seconds: 60 });
  const result = validateLessonScript(script);
  assert.deepEqual(result.errors, []);
  assert.ok(lessonWarnings(result.script).some((w) => /at least 45 seconds for each character/.test(w)));
  const fine = copy();
  fine.scenes.push(writeScene());
  assert.ok(!lessonWarnings(validateLessonScript(fine).script).some((w) => /45 seconds/.test(w)));
});

test("a write scene without seconds gets a minute a character", () => {
  const script = copy();
  const scene = writeScene();
  delete scene.seconds;
  script.scenes.push(scene);
  assert.equal(validateLessonScript(script).script.scenes.at(-1).seconds, 120);
});

test("every character a lesson file asks students to write has stroke data on the big screen and the phone", async () => {
  const { readdirSync } = await import("node:fs");
  const strokes = JSON.parse(readFileSync(new URL("../public/figures/hanzi-strokes.json", import.meta.url), "utf8")).characters;
  const dir = new URL("../autoclass-video/lessons/", import.meta.url);
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".json"))) {
    const script = JSON.parse(readFileSync(new URL(file, dir), "utf8"));
    for (const scene of script.scenes || []) {
      if (scene.kind !== "write") continue;
      for (const character of [...scene.characters]) assert.ok(strokes[character], `${file}: no stroke data for ${character} (rn/packages/writing/build-hanzi-data.mjs)`);
    }
  }
});

test("a poll's teaching card may name a drawn scene, and only one the frame can draw", () => {
  const base = JSON.parse(readFileSync(new URL("../autoclass-video/lessons/kids-trivia-1-animals.json", import.meta.url), "utf8"));
  const ok = validateLessonScript(base, { id: "kids-trivia-1-animals" });
  assert.deepEqual(ok.errors, []);
  const bad = structuredClone(base);
  bad.scenes.find((s) => s.kind === "poll").explain[0].scene = "no-such-scene";
  assert.ok(validateLessonScript(bad, { id: "kids-trivia-1-animals" }).errors.some((e) => /explain\[0\]\.scene/.test(e.path || e.message || JSON.stringify(e))));
});

test("Kids Trivia keeps the matching drawing on all nine English recording turns", () => {
  for (const [lesson, words] of [
    ["1-animals", ["octopus", "seahorse", "elephant"]],
    ["2-body", ["heart", "bone", "spine"]],
    ["3-space-earth", ["Venus", "sound", "lightning"]],
  ]) {
    const raw = readFileSync(new URL("../autoclass-video/lessons/kids-trivia-" + lesson + ".json", import.meta.url), "utf8");
    if (lesson === "1-animals") assert.doesNotMatch(raw, /北極熊|polar.?bear/i);
    const { ok, script, errors } = validateLessonScript(JSON.parse(raw));
    assert.ok(ok, JSON.stringify(errors));
    const turns = script.scenes.filter((s) => s.kind === "speak");
    assert.deepEqual(turns.map((s) => s.sentence), words);
    for (const turn of turns) {
      const fact = script.scenes[script.scenes.indexOf(turn) - 1];
      assert.equal(fact.kind, "fact");
      assert.ok(turn.scene && turn.scene === fact.art.scene, turn.sentence);
      assert.equal(turn.language, "en");
      assert.equal(turn.seconds, 15);
      assert.equal(turn.bgm, "silent");
      assert.ok(turn.image && turn.ask.includes("<en>") && turn.again.includes("<en>"));
    }
  }
});

const readLessonFile = (id) => JSON.parse(readFileSync(new URL(`../autoclass-video/lessons/${id}.json`, import.meta.url)));

test("a story lesson names its own characters and voices", () => {
  const input = readLessonFile("hanzi-p1-01-ren");
  input.id = "a-new-story"; // no lesson id is special
  const card = input.scenes.find((s) => s.dialogue);
  input.cast = [{ name: "小美", voice: "AbCdEfGhIjKlMnOpQrSt" }, { name: "Dan" }];
  card.dialogue = [{ speaker: "小美", text: "你好！" }, { speaker: "Dan", text: "你好！" }];
  const { ok, errors, script } = validateLessonScript(input);
  assert.deepEqual(errors, []);
  assert.ok(ok);
  assert.deepEqual(script.cast.slice(0, 2), [{ name: "小美", voice: "AbCdEfGhIjKlMnOpQrSt" }, { name: "Dan", voice: "ShgCeIIeYNU2iTalVg6S" }]);
  // Ryan and Chris talk later in the lesson: not listed, but known, so they are written in.
  assert.deepEqual(script.cast.slice(2).map((c) => c.name).sort(), ["Chris", "Ryan"]);

  const problems = (change) => {
    const bad = structuredClone(input);
    change(bad);
    return validateLessonScript(bad).errors.map((e) => e.path);
  };
  assert.ok(problems((s) => (s.cast[0].voice = "")).includes("cast[0].voice"), "a new character needs a voice");
  assert.ok(problems((s) => (s.cast[0].voice = "default-abc__girl")).includes("cast[0].voice"), "Cantonese takes an ElevenLabs voice only");
  assert.ok(problems((s) => (s.cast[1].name = "小美")).includes("cast[1].name"), "each name once");
  assert.ok(problems((s) => (s.cast[0].name = "[小美]")).includes("cast[0].name"));
  assert.ok(problems((s) => (s.cast = "Dan")).includes("cast"));
  const at = input.scenes.indexOf(card);
  for (const name of ["Nobody", "constructor"]) {
    assert.ok(problems((s) => (s.scenes[at].dialogue[0].speaker = name)).includes(`scenes[${at}].dialogue[0].speaker`), name);
  }

  const english = readLessonFile("little-gita-1-courage-to-try");
  english.cast[0].voice = "AbCdEfGhIjKlMnOpQrSt";
  assert.deepEqual(validateLessonScript(english).errors.map((e) => e.path), ["cast[0].voice"], "an ElevenLabs voice is for Cantonese only");
});

test("a lesson saved before `cast` keeps the same characters and voices", () => {
  for (const id of ["hanzi-p1-01-ren", "hanzi-p1-02-ri-yue", "hanzi-p1-03-shui", "hanzi-p1-04-mu", "hanzi-p1-05-kou-shou", "hanzi-story-writing", "little-gita-1-courage-to-try"]) {
    const now = validateLessonScript(readLessonFile(id)).script;
    const old = readLessonFile(id);
    delete old.cast;
    const before = validateLessonScript(old).script;
    for (const c of before.cast) assert.deepEqual(now.cast.find((x) => x.name === c.name), c, `${id} ${c.name}`);
  }
  assert.equal(validateLessonScript(copy()).script.cast, undefined, "a lesson with no characters has no cast");
});

test("a drawn scene is a story page when characters talk in it or the scene says so", () => {
  const input = readLessonFile("hanzi-story-writing");
  const facts = (s) => validateLessonScript(s).script.scenes.filter((x) => x.kind === "fact");
  assert.ok(facts(input).every((f) => f.story === true));
  const told = input.scenes.findIndex((s) => s.kind === "fact" && !s.dialogue);
  delete input.scenes[told].story;
  assert.equal(facts(input).filter((f) => !f.story).length, 1, "a drawn fact with no dialogue is still a trivia question");
  const errors = (change) => {
    const bad = structuredClone(input);
    change(bad.scenes);
    return validateLessonScript(bad).errors.map((e) => e.path);
  };
  const talk = input.scenes.findIndex((s) => s.dialogue);
  assert.deepEqual(errors((s) => (s[talk].story = false)), [`scenes[${talk}].dialogue`]);
  assert.deepEqual(errors((s) => (s[talk].art = { image: "/uploads/autoclass/_media/x.jpg" })), [`scenes[${talk}].dialogue`]);
  assert.deepEqual(errors((s) => Object.assign(s[told], { story: true, art: { image: "/uploads/autoclass/_media/x.jpg" } })), [`scenes[${told}].story`]);
  assert.deepEqual(errors((s) => (s[told].story = "yes")), [`scenes[${told}].story`]);
});
