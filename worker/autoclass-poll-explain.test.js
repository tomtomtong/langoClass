// A poll's teaching scenes (docs/autoclass-lesson-rules.md, "Polls"): one per option, made ahead.
// The script checks them and fills in the results-page lines, the render puts one scene per option
// after the poll's pause, and the poll's cue says where each one is so the page plays only the pick.
import assert from "node:assert/strict";
import test from "node:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { lessonWarnings, spokenLines, validateLessonScript } from "../lib/autoclass-script.mjs";
import { buildLesson } from "../video-container/autoclass/lesson.mjs";

const animalHomes = JSON.parse(readFileSync(new URL("./fixtures/animal-homes.json", import.meta.url), "utf8"));

const withExplain = (explain) => {
  const input = structuredClone(animalHomes);
  const poll = input.scenes.find((s) => s.kind === "poll");
  poll.explain = explain ?? poll.options.map((o, i) => ({ say: [`All about the ${o}.`, "One more line."], emoji: "🌳", ...(i === 1 ? { win: "Bees win!" } : {}) }));
  return input;
};

test("a poll's explain needs one entry per option, 1 to 3 lines each", () => {
  assert.deepEqual(validateLessonScript(withExplain([{ say: ["Only one."] }])).errors.map((e) => e.path), ["scenes[3].explain"]);
  const tooMany = withExplain();
  tooMany.scenes[3].explain[0].say = ["a", "b", "c", "d"];
  assert.ok(validateLessonScript(tooMany).errors.some((e) => e.path === "scenes[3].explain[0].say"));
});

test("the results-page lines left out are written in, without the option's emoji, and are voiced", () => {
  const { errors, script } = validateLessonScript(withExplain());
  assert.deepEqual(errors, []);
  const poll = script.scenes[3];
  assert.equal(poll.tie, "It's a tie! So we'll do both.");
  assert.equal(poll.explain[0].win, "Most of you picked bird! Let's talk about it.");
  assert.equal(poll.explain[1].win, "Bees win!");
  const lines = spokenLines(script);
  for (const line of [poll.tie, poll.explain[0].win, "All about the 🐟 fish."]) assert.ok(lines.includes(line), line);
});

test("a poll with no explain is warned about, one with it is not", () => {
  const warn = (input) => lessonWarnings(input).filter((w) => w.includes("explain"));
  assert.equal(warn(structuredClone(animalHomes)).length, 1);
  assert.deepEqual(warn(withExplain()), []);
});

test("each option's scene follows the poll's pause, and the cue jumps past them all", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "autoclass-pollexplain-"));
  try {
    mkdirSync(path.join(dir, "assets", "voice"), { recursive: true });
    const { script } = validateLessonScript(withExplain());
    let n = 0;
    const voice = async () => {
      const name = `assets/voice/v${n++}.mp3`;
      writeFileSync(path.join(dir, name), "mp3");
      return { file: name, seconds: 2 };
    };
    const built = await buildLesson(dir, script, { voice, mediaUrl: "/m" });
    const cue = built.cues.cues.find((c) => c.poll);
    const scenes = built.scenes.filter((s) => s.id.startsWith("poll1-explain"));
    assert.equal(scenes.length, 3);
    assert.equal(cue.at, scenes[0].start, "the first scene starts where the vote pauses");
    assert.equal(cue.resumeAt, scenes[2].start + scenes[2].duration, "the lesson goes on after the last one");
    assert.deepEqual(cue.poll.explain.map((e) => [e.at, e.end]), scenes.map((s) => [s.start, s.start + s.duration]));
    assert.equal(cue.poll.explain[1].winText, "Bees win!");
    assert.equal(cue.poll.explain[0].winAudio, "/m/poll1-win1.mp3");
    assert.equal(cue.poll.tieAudio, "/m/poll1-tie.mp3");
    const html = readFileSync(path.join(dir, "compositions", "poll1-explain2.html"), "utf8");
    assert.match(html, /class="word hl">🐝 bee</);
    assert.match(html, /class="explain-line">All about the 🐝 bee\.</);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
