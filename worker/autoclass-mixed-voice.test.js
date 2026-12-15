// Cantonese and Mandarin in one line: the renderer must voice each in its own voice, never one TTS
// call for both (video-container/autoclass/voice-segments.mjs).
import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { hasVoiceTags, splitVoiceSegments, stripVoiceTags, voiceTagProblem } from "../video-container/autoclass/voice-segments.mjs";
import { joinAudio, makeVoice } from "../video-container/autoclass/job.mjs";
import { lessonWarnings, spokenLines, validateLessonScript } from "../lib/autoclass-script.mjs";
import { MANDARIN_VOICE, voiceKey } from "../video-container/voice.mjs";

const YUE = "yue-HK";

test("a line with no tags is one piece in the lesson voice", () => {
  assert.equal(hasVoiceTags("大家好"), false);
  assert.deepEqual(splitVoiceSegments("大家好！", YUE), [{ language: YUE, text: "大家好！" }]);
});

test("a tagged phrase is cut out and read in its own language", () => {
  assert.deepEqual(splitVoiceSegments("第一句，<zh>你好</zh>，即係你好。", YUE), [
    { language: YUE, text: "第一句，" },
    { language: "zh-CN", text: "你好，" },
    { language: YUE, text: "即係你好。" },
  ]);
});

test("bare punctuation is never sent to a voice on its own", () => {
  assert.deepEqual(splitVoiceSegments("大家跟我讀：<zh>你好</zh>！", YUE), [
    { language: YUE, text: "大家跟我讀：" },
    { language: "zh-CN", text: "你好！" },
  ]);
  assert.deepEqual(splitVoiceSegments("「<zh>謝謝</zh>」", YUE), [{ language: "zh-CN", text: "「謝謝」" }]);
  assert.deepEqual(splitVoiceSegments("<zh>你好</zh>，<zh>再見</zh>", YUE), [{ language: "zh-CN", text: "你好， 再見" }]);
});

test("no Cantonese ever lands in a Mandarin piece or the other way round", () => {
  const parts = splitVoiceSegments("呢句係<zh>我想喝水</zh>，廣東話就係「我想飲水」，再講一次<zh>我想喝水</zh>。", YUE);
  assert.deepEqual(parts.map((p) => p.language), [YUE, "zh-CN", YUE, "zh-CN"]);
  for (const part of parts) {
    if (part.language === "zh-CN") assert.match(part.text, /^我想喝水[，。]?$/);
    else assert.doesNotMatch(part.text, /我想喝水$/);
  }
});

test("a <yue> phrase in a Mandarin lesson is cut the same way", () => {
  assert.deepEqual(splitVoiceSegments("你好，<yue>早晨</yue>。", "zh-CN"), [
    { language: "zh-CN", text: "你好，" },
    { language: YUE, text: "早晨。" },
  ]);
});

test("tag problems are named", () => {
  assert.equal(voiceTagProblem("a <zh>你好</zh> b"), "");
  assert.match(voiceTagProblem("a <zh>你好 b"), /never closed/);
  assert.match(voiceTagProblem("a 你好</zh> b"), /no <zh> before/);
  assert.match(voiceTagProblem("a <zh>b <yue>c</yue></zh>"), /cannot nest/);
  assert.match(voiceTagProblem("a <zh>！</zh>"), /no words/);
  assert.equal(stripVoiceTags("跟我讀：<zh>你好</zh>！"), "跟我讀：你好！");
});

// A Cantonese-voiced Mandarin lesson, as small as a script can be.
function lesson(over = {}) {
  return {
    id: "mandarin-test",
    title: "廣東話學普通話",
    voice: { language: YUE },
    intro: { title: ["普通話"], say: ["歡迎！"] },
    scenes: [
      { kind: "ask", warmup: true, q: "早晨", ask: "同我講聲早晨！", reveal: "好嘢！" },
      {
        kind: "teach",
        title: ["打招呼"],
        say: "學一句普通話。",
        pairs: [{ emoji: "👋", home: "你好", sentence: "nǐ hǎo", say: "你好，普通話講<zh>你好</zh>。", repeat: "大家跟我讀：<zh>你好</zh>！" }],
      },
      { kind: "speak", sentence: "你好", language: "zh", ask: "講：<zh>你好</zh>！", again: "再講：<zh>你好</zh>！" },
    ],
    outro: { rows: [["👋", "你好", "", "nǐ hǎo"]], say: "再見！", bye: "再見" },
    tutor: { language: "yue", sttLanguage: "yue" },
    ...over,
  };
}

test("a script may mark Mandarin words, and a broken tag is rejected with its path", () => {
  const ok = validateLessonScript(lesson());
  assert.deepEqual(ok.errors, []);
  assert.ok(spokenLines(ok.script).includes("大家跟我讀：<zh>你好</zh>！"));

  const broken = lesson();
  broken.scenes[1].pairs[0].repeat = "大家跟我讀：<zh>你好！";
  const result = validateLessonScript(broken);
  assert.equal(result.ok, false);
  assert.equal(result.errors[0].path, "scenes[1].pairs[0].repeat");
  assert.match(result.errors[0].message, /never closed/);
});

test("a Mandarin word left outside <zh> is warned about", () => {
  assert.deepEqual(lessonWarnings(validateLessonScript(lesson()).script), []);

  const bare = lesson();
  bare.scenes[1].pairs[0].repeat = "大家跟我讀：你好！";
  bare.scenes[2].ask = "講：你好！";
  const warnings = lessonWarnings(validateLessonScript(bare).script);
  assert.equal(warnings.length, 2);
  assert.match(warnings[0], /scenes\[1\]\.pairs\[0\]\.repeat/);
  assert.match(warnings[1], /scenes\[2\]\.ask: the Mandarin sentence must be inside <zh>/);
});

function voiceHarness(language = YUE) {
  const dir = mkdtempSync(path.join(tmpdir(), "mixed-voice-"));
  mkdirSync(path.join(dir, "assets", "voice"), { recursive: true });
  const spoken = [];
  const voices = [];
  const joined = [];
  const voice = makeVoice({
    dir,
    language,
    rate: 1,
    cacheUrl: "",
    speakLine: async (text, lang, _rate, voiceId) => (spoken.push([lang, text]), voices.push([lang, voiceId]), Buffer.from(`${lang}:${text}`)),
    seconds: () => 2,
    join: (inputs, output) => {
      joined.push(inputs.map((f) => readFileSync(f, "utf8")));
      writeFileSync(output, "joined");
    },
  });
  return { dir, voice, spoken, joined, voices };
}

test("each piece of a mixed line is voiced by its own call, in its own language", async () => {
  const { dir, voice, spoken, joined } = voiceHarness();
  try {
    const line = await voice("大家跟我讀：<zh>你好</zh>！");
    assert.deepEqual(spoken, [[YUE, "大家跟我讀："], ["zh-CN", "你好！"]]);
    assert.deepEqual(joined, [[`${YUE}:大家跟我讀：`, "zh-CN:你好！"]]);
    assert.equal(line.seconds, 2);
    assert.match(line.file, /^assets[\\/]voice[\\/][a-f0-9]{24}\.mp3$/);
    // Every call carried one language only: no call mixes Cantonese words with a <zh> phrase.
    for (const [, text] of spoken) assert.doesNotMatch(text, /<|>/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("Mandarin pieces use the ElevenLabs Mandarin voice; Cantonese and English cache keys are untouched", async () => {
  const { dir, voice, voices } = voiceHarness();
  try {
    await voice("大家跟我讀：<zh>你好</zh>！");
    assert.deepEqual(voices, [[YUE, undefined], ["zh-CN", MANDARIN_VOICE]]);
    assert.equal(MANDARIN_VOICE, "3Fu2ba1p3GBAcN99nHTj");
    // Same text in Cantonese vs Mandarin never shares a cache key.
    assert.notEqual(voiceKey("你好！", "zh-CN", 1, MANDARIN_VOICE), voiceKey("你好！", YUE, 1));
    // Without a voice the key is the one every other render has always used.
    assert.equal(voiceKey("Hello!", "en-US", 1), voiceKey("Hello!", "en-US", 1, undefined));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a Mandarin word is voiced once however many lines use it, and plain lines are unchanged", async () => {
  const { dir, voice, spoken } = voiceHarness();
  try {
    await voice("第一句：<zh>你好</zh>");
    await voice("<zh>你好</zh>");
    await voice("早晨！");
    assert.deepEqual(spoken.map(([lang]) => lang), [YUE, "zh-CN", YUE]);
    assert.equal(spoken.filter(([, text]) => text === "你好").length, 1);
    // A line with no tags keeps the cache key it always had.
    assert.equal(voiceKey("早晨！", YUE, 1), voiceKey("早晨！", YUE, 1));
    const names = readFileSync(path.join(dir, "assets", "voice", `${voiceKey("早晨！", YUE, 1)}.mp3`), "utf8");
    assert.equal(names, `${YUE}:早晨！`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("joinAudio makes one mp3 out of voices with different sample rates and loudness", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "join-audio-"));
  try {
    const tone = (name, hz, rate, volume) => {
      const file = path.join(dir, name);
      execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", `sine=frequency=${hz}:duration=1:sample_rate=${rate}`, "-af", `volume=${volume}`, "-ac", name.startsWith("a") ? "1" : "2", "-c:a", "libmp3lame", file]);
      return file;
    };
    const loud = tone("a.mp3", 440, 44100, 1);
    const quiet = tone("b.mp3", 660, 24000, 0.1);
    const out = path.join(dir, "out.mp3");
    joinAudio([loud, quiet], out);
    const seconds = parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out]).toString());
    assert.ok(seconds > 2.0 && seconds < 2.6, `two 1 s pieces and a short gap, got ${seconds}`);
    // Both halves come out at about the same loudness (the quiet piece was 20 dB down).
    const meanVolume = (from, length) => {
      const run = spawnSync("ffmpeg", ["-v", "info", "-ss", String(from), "-t", String(length), "-i", out, "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" });
      return parseFloat(/mean_volume: (-?[\d.]+) dB/.exec(run.stderr)[1]);
    };
    const first = meanVolume(0.1, 0.8);
    const second = meanVolume(1.3, 0.8);
    assert.ok(Math.abs(first - second) < 4, `loudness differs: ${first} dB vs ${second} dB`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("an English phrase in a Japanese-voiced lesson is cut out with <en> and read by the English voice", () => {
  assert.deepEqual(splitVoiceSegments("言ってみよう：<en>Bananas are berries.</en>", "ja-JP"), [
    { language: "ja-JP", text: "言ってみよう：" },
    { language: "en-US", text: "Bananas are berries." },
  ]);
  assert.equal(stripVoiceTags("<en>Hello</en>、こんにちは"), "Hello、こんにちは");
  assert.equal(voiceTagProblem("<en>Hello"), voiceTagProblem("<zh>你好")?.replaceAll("zh", "en"));
});
