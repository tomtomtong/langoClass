// The autoclass lesson script: everything Uncle Tommy says and shows in one self-running lesson
// (docs/autoclass-step2-plan.md). The Worker checks a script with validateLessonScript before it is
// saved, and the render container (video-container/autoclass/lesson.mjs) only ever gets the
// normalised copy this returns, with every default filled in.
//
// A spoken line may mark words in another Chinese voice: "大家跟我讀：<zh>你好</zh>！" is read in
// the lesson's voice, with 你好 in the Mandarin voice, each piece voiced on its own (Cantonese and
// Mandarin are both Chinese characters, so one TTS call cannot be told which is which).
//
// Scene kinds:
//   teach  a title and up to four pairs (emoji → word), each said, then "say it with me" (optional).
//          A pair with an `image` (a picture in MEDIA_FOLDER, drawn for the lesson) is a fact card: the
//          picture pops in beside a big word or number (`big`, optional: a plain number counts up), its
//          `home` as the name, the `sentence`, and a short `chant` (spoken by Tommy and shown; the class
//          says it back) in place of "say it with me"
//   speak  say it with me: every phone records one sentence, marked on pronunciation (Suntone,
//          worker/room-open-answer.js; encouragement only, no points); `language` (default "en")
//          is the language the sentence is in, e.g. "ja". `turns` (1 to 4) make it a role-play of several
//          rounds: each turn has the NPC's `cue` (and `cueAudio`; optional, the previous reply serves as the prompt), the `sentence` to say, and the NPC's
//          `reply` (and `replyAudio`), and one student is picked by lot for each turn (only their phone
//          records, the rest listen; nobody has a second turn before everyone has had one). A turn with `ai: true` (and `npc` on the scene: who the
//          character is) is free-flow: the student says anything, the room has a model write the character's answer and
//          voices it in the scene's `voice` (the character's ElevenLabs voice, the same one as the recorded cue;
//          worker/room-roleplay.js). With no `voice`, Tommy reads it. The turn's `reply` is what plays if that fails. A turn's
//          optional `pick` is Tommy's line before the draw and `again` his line after the turn
//   ask    an open question: every phone answers out loud at once, the model marks each answer
//          against `answer` (correct, partly, not yet); no points. `open: true` is a sharing question with no
//          right answer (a memory, an opinion): nobody is marked, Tommy reads a few answers by name.
//          `warmup: true` makes it a quick
//          ice-breaker: no answer card, no marks on the results page, Tommy just reads out a few
//          of the class's answers by name (`answer` may be left out)
//   fact   a trivia story, one surprising fact told in five beats: a `hook` question (Tommy asks, the
//          picture is veiled by a big "?" while the class guesses), the reveal (the animated `art`,
//          a hand-drawn `scene` or a picture, comes alive with a speech `bubble`), the `why` in one
//          plain sentence, a `doIt` action for the class to do, and a collectible `card` stamped at the
//          end. Nothing is asked on the phones. `detectives: false` leaves out the two child detectives.
//          With `dialogue` ([{ speaker, text }], a speaker from the lesson's `cast`) characters talk at the reveal in
//          place of Tommy. A drawn scene with dialogue, or with `story: true`, is a story page: the picture is
//          clear from the start (no "?", no trivia number) and the words are on a strip below it
//   quiz   a multiple-choice question; becomes a normal mcquiz exercise, so it scores as one.
//          Optional `image` (shown beside the options, and on the phones), `clip` (a piece of a
//          sound file, e.g. a song, played first: Tommy says `intro`, the clip plays, then the
//          question and options come on and he asks) and `revealVideo` (a piece of a video
//          played after Tommy gives the answer, e.g. the ad itself): all files in MEDIA_FOLDER
//   poll   a just-for-fun vote; the page draws the vote and its results between two scenes. With
//          `explain` (one per option) the video carries a short teaching scene for every option
//          and the page plays the one the class picked (both on a tie)
//   spell  a spelling race: every phone gets the words as scrambled letter tiles and spells as
//          many as it can in `seconds`; each right word scores (worker/room-spell.js)
//   appliance  a play-along machine (APPLIANCE_FIGURES): a Colorfigures figure (public/figures) the big
//          screen shows while every phone runs its own copy and presses the steps in order (load,
//          soap, close door...). Tommy asks, the class works through `steps`, Tommy reveals.
//          Nobody is marked wrong: each phone counts as finished or still going (worker/room-appliance.js).
//          `inside: true` shows the big screen's machine see-through with its parts labelled, and `tour` (1 to 8
//          lines) is Tommy walking through those parts right after `ask`, before the class starts
//   write  a stroke-order writing scene (rn/packages/writing): the big screen shows each of `characters` (1 to 4
//          Chinese characters) being written stroke by stroke, and every phone opens a writing pad: the student
//          traces the character over a guide (跟住寫), then writes it on an empty square (自己寫); each is checked
//          on the phone, offline, and the character counts once the second one is. Nobody is marked
//          wrong and nothing is scored: the room counts how many characters each student has finished
//          (it runs as an appliance scene whose figure is `write`; worker/room-appliance.js). `title` names it,
//          Tommy says `ask` first and `reveal` after
//   city   a scene-setting interlude: the little city (public/autoclass-city.js, CITY_SPOTS) shows first,
//          Tommy says `say` while a pin marks the `spot`, then the camera zooms in on it and he says
//          `arrive` (optional). Nothing is asked and nothing is marked. `title` names the spot's part
//          of the lesson, e.g. ["第二组：", "茶餐厅点餐"]
import {
  DEFAULT_ANALYSIS,
  DEFAULT_SPEAK_ANALYSIS,
  DEFAULT_TUTOR_LEAD_INS,
  DEFAULT_TUTOR_LEAD_OUTS,
} from "./autoclass-defaults.mjs";
import { practiceLink, signUpLink } from "./signup-link.mjs";
import { WRITABLE_CHARACTERS } from "./hanzi-writable.mjs";
import { hasVoiceTags, pauseChunks, stripVoiceTags, untaggedText, voiceTagProblem } from "../video-container/autoclass/voice-segments.mjs";

// The most Tommy says without a stop (lessonWarnings): Chinese or Japanese characters, or letters.
const BREATH_CJK = 40;
const BREATH_LATIN = 160;

export const SCRIPT_VERSION = 1;
// What a warm-up or sharing question is marked against when the script gives no `answer`: any go counts.
const NO_ANSWER = "Any answer is fine: whatever the student says counts.";
export const SCENE_KINDS = ["teach", "speak", "ask", "quiz", "poll", "spell", "fact", "appliance", "write", "city", "qa"];
export const BGM_MOODS = ["warm", "playful", "energy", "boss", "stand"];
// A scene's `bgm` may also be "silent", or the name of a track the lesson brings in `audio.bgm`.
export const BGM_SILENT = "silent";
const BGM_TRACK_NAME = /^[a-z0-9][a-z0-9-]{0,29}$/;
const MAX_BGM_TRACKS = 6;
const MAX_AUDIO_CREDITS = 20;
// The few moments a lesson can give its own sound: a new activity opens, a clue or answer is revealed,
// the class finishes something. The player decides where each one plays.
export const SFX_CUES = ["enter", "reveal", "done"];
// How Tommy is shown in a scene: full length, the corner bust, a larger bust beside the content, or not at all.
export const TOMMY_SHOTS = ["full", "bust", "side", "off"];
// The places a `city` scene can zoom in on (kept in step with SPOTS in public/autoclass-city.js).
export const CITY_SPOTS = ["cha-chaan-teng", "minibus", "wet-market", "tenement"];
// The figures an `appliance` scene can use, and the steps each can be asked to do (in its real order).
// Every step id is a button of the figure page itself; `program` is the choice of wash program.
export const APPLIANCE_FIGURES = {
  washer: { file: "/figures/washer.html", steps: ["load", "soap", "close", "program", "start", "unload"] },
  // 日常機械研究所 (autoclass-video/machine-lab/figures/*.src.html, built into public/figures)
  claw: { file: "/figures/claw.html", steps: ["coin", "move", "drop", "prize"], tourParts: ["前後馬達", "左右馬達", "捲線器", "爪電磁線圈", "收錢器", "獎品感應器"] },
  vending: { file: "/figures/vending.html", steps: ["coin", "pick", "take", "change"], tourParts: ["收錢器", "螺旋架", "馬達", "出貨感應器", "壓縮機"] },
  fridge: { file: "/figures/fridge.html", steps: ["open", "load", "close", "cool"], tourParts: ["壓縮機", "冷凝器（散熱）", "毛細管", "蒸發器（冰格）"] },
  microwave: { file: "/figures/microwave.html", steps: ["open", "load", "close", "time", "start", "take"], tourParts: ["磁控管", "變壓器", "散熱風扇", "門鎖開關"] },
};
const MIN_APPLIANCE_SECONDS = 60;
// A write scene: 1 to 4 Chinese characters, and at least this long for each one for 60-80 year olds.
export const WRITE_CHARACTER = /^[\u3400-\u4dbf\u4e00-\u9fff]$/;
const MAX_WRITE_CHARACTERS = 4;
const MIN_WRITE_SECONDS_PER_CHARACTER = 45;
export const ANALYSIS_BANKS = [
  "leadIn",
  "allRight",
  "mostRight",
  "mixed",
  "mostWrong",
  "noneRight",
  "noAnswers",
  "singleRight",
  "singleWrong",
  "someSilent",
];
export const LESSON_ID = /^[a-z0-9][a-z0-9-]{0,59}$/;
// Every distinct spoken line is one TTS call in the render; this keeps one save from ordering
// thousands of them. The animal-homes lesson has about 110.
export const MAX_SPOKEN_LINES = 250;
const MAX_SCENES = 25;
const MAX_LINE = 600;
// A spelling race word: plain letters, so the phone can lay it out as tiles.
const MIN_SPELL_LETTERS = 2;
const MAX_SPELL_LETTERS = 10;
const MAX_SPELL_WORDS = 12;
// Pictures and sound clips a quiz uses live in one shared R2 folder (worker/autoclass-api.js PUT
// /api/autoclass/media/:name). Lesson ids cannot start with "_", so it never meets a lesson folder.
export const MEDIA_FOLDER = "/uploads/autoclass/_media";
export const MEDIA_NAME = /^[a-z0-9][a-z0-9_-]{0,59}\.(?:jpg|jpeg|png|webp|mp3|m4a|mp4)$/;
const IMAGE_NAME = /\.(?:jpg|jpeg|png|webp)$/;
const SOUND_NAME = /\.(?:mp3|m4a)$/;
const VIDEO_NAME = /\.mp4$/;
const MAX_CLIP_SECONDS = 30;
const MAX_REVEAL_VIDEO_SECONDS = 60;
const SPELL_WORD = new RegExp(`^[a-zA-Z]{${MIN_SPELL_LETTERS},${MAX_SPELL_LETTERS}}$`);

export function isLessonId(value) {
  return typeof value === "string" && LESSON_ID.test(value);
}

// → { ok, errors: [{ path, message }], script } (script is null unless ok).
export function validateLessonScript(input) {
  const errors = [];
  const fail = (path, message) => {
    errors.push({ path, message });
    return undefined;
  };
  const v = checkers(fail);

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, errors: [{ path: "", message: "The script must be a JSON object." }], script: null };
  }
  const version = input.version ?? SCRIPT_VERSION;
  if (version !== SCRIPT_VERSION) fail("version", `Only version ${SCRIPT_VERSION} is supported.`);

  const id = isLessonId(input.id) ? input.id : fail("id", "Use 1–60 lowercase letters, digits or dashes, starting with a letter or digit.");
  const title = v.text("title", input.title, 120);
  const script = {
    version: SCRIPT_VERSION,
    id,
    title,
    ...themeOf(input.theme, fail),
    ...visualStyleOf(input.visualStyle, fail),
    ...presenterOf(input.presenter, fail),
    ...audioOf(input.audio, v, fail),
    ...signUpOf(input.signUpUrl, fail),
    ...coverOf(input.cover, fail),
    eyebrow: input.eyebrow == null ? `Lango English · ${title || ""}`.trim() : v.text("eyebrow", input.eyebrow, 120),
    voice: voiceOf(input.voice, v, fail),
    intro: introOf(input.intro, v, fail),
    scenes: [],
    outro: outroOf(input.outro, v, fail),
    ...practiceOf(input.practice, v, fail),
  };

  if (!Array.isArray(input.scenes) || !input.scenes.length) fail("scenes", "Add at least one scene.");
  // A Q&A scene only waits for questions: it does not count against the length of the lesson.
  else if (input.scenes.filter((scene) => scene?.kind !== "qa").length > MAX_SCENES) fail("scenes", `At most ${MAX_SCENES} scenes (Q&A scenes do not count).`);
  else script.scenes = input.scenes.map((scene, i) => sceneOf(scene, `scenes[${i}]`, v, fail));
  if (script.scenes.length && script.scenes.every((scene) => scene?.kind === "poll")) {
    fail("scenes", "A lesson needs at least one scene that is not a poll.");
  }
  // A poll's results-page lines left out get the default ones, written in so the render, the live
  // player and the voice check all have the same words.
  const said = pollLines(script.voice?.language);
  for (const scene of script.scenes) {
    if (scene?.kind !== "poll" || !scene.explain) continue;
    scene.tie ??= said.tie;
    scene.explain.forEach((item, i) => (item.win ??= said.win(scene.options[i])));
  }

  // Who talks in the stories, each with their own voice. A character the lesson does not list but we already have a
  // voice for (KNOWN_CAST) is written in, so the players and the voice maker only ever look here.
  const cast = castOf(input.cast, script.voice, v, fail);
  const known = KNOWN_CAST[script.voice.language] || {};
  const dialogueLines = new Set();
  script.scenes.forEach((scene, i) => {
    if (!scene?.dialogue) return;
    if (dialogueLines.has(scene.say)) fail(`scenes[${i}].say`, "A dialogue needs its own narration line.");
    dialogueLines.add(scene.say);
    scene.dialogue.forEach((turn, j) => {
      if (cast.some((c) => c.name === turn.speaker)) return;
      if (Object.hasOwn(known, turn.speaker)) cast.push({ name: turn.speaker, ...known[turn.speaker] });
      else fail(`scenes[${i}].dialogue[${j}].speaker`, "Unknown character: add them to `cast` with a voice.");
    });
  });
  if (cast.length) script.cast = cast;

  // A scene may name only a track the lesson brought in `audio.bgm`.
  const tracks = script.audio?.bgm || {};
  script.scenes.forEach((scene, i) => {
    const name = scene?.bgm;
    if (name && !BGM_MOODS.includes(name) && name !== BGM_SILENT && !tracks[name]) {
      fail(`scenes[${i}].bgm`, `A mood (${BGM_MOODS.join(", ")}), "${BGM_SILENT}", or a track listed in audio.bgm.`);
    }
  });

  // `pace` is either one number that stretches every pause of the live player, or an object of quiet holds in seconds.
  if (input.pace !== null && typeof input.pace === "object") {
    const holds = paceHoldsOf(input.pace, fail);
    if (holds && Object.keys(holds).length) script.pace = holds;
  } else Object.assign(script, paceMultiplierOf(input.pace, fail));

  script.analysis = banksOf(input.analysis, "analysis", DEFAULT_ANALYSIS, v, fail);
  script.speakAnalysis = banksOf(input.speakAnalysis, "speakAnalysis", DEFAULT_SPEAK_ANALYSIS, v, fail);
  script.tutor = tutorOf(input.tutor, script, v, fail);

  if (!errors.length) {
    const lines = spokenLines(script).length;
    if (lines > MAX_SPOKEN_LINES) fail("", `Tommy has ${lines} different lines; keep it to ${MAX_SPOKEN_LINES}.`);
  }
  return errors.length ? { ok: false, errors, script: null } : { ok: true, errors: [], script };
}

// The look of the students' join page while the lesson runs: "elderly" for older learners (big
// type and buttons), "mist" for the default look on a light-blue background. Left out for the
// default look. The teacher can override it on the autoclass setup page.
const THEMES = ["elderly", "mist"];
// Quiet holds for a live class, in seconds. Left out, the player keeps its short beats.
// echo: after "say it with me", the class says the line back.
// teach: the finished teaching card stays up.
// city: the place stays up once the camera has landed.
// between: accepted, but scene changes crossfade instead of holding.
// guess: a fun-fact question stays veiled so the class can guess.
// point: the quiet after a teaching point, before the next one (both players; the usual is 2.2 s in all).
const PACE_KEYS = ["echo", "teach", "city", "between", "guess", "point"];
function paceHoldsOf(pace, fail) {
  if (pace == null) return undefined;
  if (typeof pace !== "object" || Array.isArray(pace)) {
    fail("pace", "An object of pause lengths in seconds, or leave it out.");
    return undefined;
  }
  const out = {};
  for (const key of PACE_KEYS) {
    if (pace[key] == null || pace[key] === "") continue;
    const n = Number(pace[key]);
    if (!Number.isFinite(n) || n < 0.4 || n > 8) {
      fail(`pace.${key}`, "A pause from 0.4 to 8 seconds.");
      continue;
    }
    out[key] = Math.round(n * 10) / 10;
  }
  return out;
}

// An optional sign-up link for guests after the class (lib/signup-link.mjs).
function signUpOf(value, fail) {
  if (value == null || value === "") return {};
  const url = signUpLink(value);
  if (url) return { signUpUrl: url };
  fail("signUpUrl", "An https link on lango.ai, such as https://newcms.lango.ai/join/...");
  return {};
}

// A lesson's own sound, kept in the shared R2 media folder like quiz clips (upload with PUT
// /api/autoclass/media/:name, so a new course needs no deploy):
//   bgm:    { "<track>": { src, trim } }   looping tracks a scene's `bgm` can name (trim 0.2 to 1, default 0.85)
//   sfx:    { enter | reveal | done: { src, volume } }   short cues (volume 0.1 to 1, default 0.7)
//   credit: [{ file, source, creator, license, downloaded }]   where each third-party file came from
function audioOf(input, v, fail) {
  if (input == null) return {};
  const audio = v.object("audio", input);
  if (!audio) return {};
  const out = {};
  const level = (path, value, fallback, min) => {
    if (value == null) return fallback;
    if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > 1) return fail(path, `A level from ${min} to 1.`);
    return Math.round(value * 100) / 100;
  };
  if (audio.bgm != null) {
    const map = v.object("audio.bgm", audio.bgm);
    const names = map ? Object.keys(map) : [];
    if (names.length > MAX_BGM_TRACKS) fail("audio.bgm", `At most ${MAX_BGM_TRACKS} tracks.`);
    out.bgm = {};
    for (const name of names) {
      const path = `audio.bgm.${name}`;
      if (!BGM_TRACK_NAME.test(name) || BGM_MOODS.includes(name) || name === BGM_SILENT) {
        fail(path, `A new name of lowercase letters, digits and dashes (not ${[...BGM_MOODS, BGM_SILENT].join(", ")}).`);
        continue;
      }
      const track = v.object(path, map[name]);
      if (!track) continue;
      out.bgm[name] = { src: mediaUrl(`${path}.src`, track.src, SOUND_NAME, "a sound file (.mp3, .m4a)", fail), trim: level(`${path}.trim`, track.trim, 0.85, 0.2) };
    }
  }
  if (audio.sfx != null) {
    const map = v.object("audio.sfx", audio.sfx);
    out.sfx = {};
    for (const name of map ? Object.keys(map) : []) {
      const path = `audio.sfx.${name}`;
      if (!SFX_CUES.includes(name)) {
        fail(path, `One of: ${SFX_CUES.join(", ")}.`);
        continue;
      }
      const cue = v.object(path, map[name]);
      if (!cue) continue;
      out.sfx[name] = { src: mediaUrl(`${path}.src`, cue.src, SOUND_NAME, "a sound file (.mp3, .m4a)", fail), volume: level(`${path}.volume`, cue.volume, 0.7, 0.1) };
    }
  }
  if (audio.credit != null) {
    out.credit = v.list("audio.credit", audio.credit, {
      min: 0,
      max: MAX_AUDIO_CREDITS,
      item: (path, entry) => {
        const c = v.object(path, entry);
        if (!c) return null;
        return {
          file: v.text(`${path}.file`, c.file, 80),
          source: v.text(`${path}.source`, c.source, 300),
          creator: v.text(`${path}.creator`, c.creator, 120, { optional: true }),
          license: v.text(`${path}.license`, c.license, 200),
          downloaded: v.text(`${path}.downloaded`, c.downloaded, 20, { optional: true }),
        };
      },
    });
  }
  return Object.keys(out).length ? { audio: out } : {};
}

function themeOf(theme, fail) {
  if (theme == null || theme === "") return {};
  return THEMES.includes(theme) ? { theme } : (fail("theme", `One of: ${THEMES.join(", ")}.`), {});
}

// The host appearance is optional and independent of the phone look. The same ids are in
// public/autoclass-visual-styles.js (the players and the studio); worker/autoclass-visual-styles.test.js compares them.
export const VISUAL_STYLES = ["paper-collage", "poster-vector", "chalkboard", "storybook-watercolor", "retro-pixel", "editorial-news", "christmas", "colorfigures"];
function visualStyleOf(visualStyle, fail) {
  if (visualStyle == null || visualStyle === "") return {};
  if (VISUAL_STYLES.includes(visualStyle)) return { visualStyle };
  return fail("visualStyle", `One of: ${VISUAL_STYLES.join(", ")}.`), {};
}

// The poster on the course list: a 16:9 picture with the lesson's hook lettered on it.
function coverOf(cover, fail) {
  if (cover == null || cover === "") return {};
  const url = mediaUrl("cover", cover, IMAGE_NAME, "a picture (.jpg, .png, .webp)", fail);
  return url ? { cover: url } : {};
}

function presenterOf(presenter, fail) {
  if (presenter == null || presenter === "") return {};
  if (presenter === "vivana") return { presenter };
  return fail("presenter", "One of: vivana."), {};
}

// How slowly the live player takes the lesson: every pause (between lines, inside a line, while the
// class says a phrase back, between scenes) is stretched by `pace`, 0.6 to 2. Left out for 1.
function paceMultiplierOf(pace, fail) {
  if (pace == null || pace === "" || pace === 1) return {};
  const n = Number(pace);
  return Number.isFinite(n) && n >= 0.6 && n <= 2 ? { pace: n } : (fail("pace", "A number from 0.6 to 2 (1 is the usual pace)."), {});
}

// Soft checks against docs/autoclass-lesson-rules.md: a script that breaks one is still saved and
// rendered, but the save answers with these warnings so the author sees them. Takes the normalised
// script (validateLessonScript(...).script) and returns a list of short sentences.
// What Tommy says on a poll's results page when the script does not say.
function pollLines(language) {
  const yue = /^(yue|zh-hk)/i.test(String(language || ""));
  const name = (option) => String(option).replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").trim() || option;
  return yue
    ? { win: (option) => `最多人揀「${name(option)}」！我哋就講下佢。`, tie: "打和喎！咁兩樣都講埋佢。" }
    : { win: (option) => `Most of you picked ${name(option)}! Let's talk about it.`, tie: "It's a tie! So we'll do both." };
}

// A drawn scene a teaching card or a poll's explanation names (the same ones a story card can).
function drawnSceneName(path, name, fail) {
  if (!STAGE_SCENES.includes(name)) fail(path, `One of: ${STAGE_SCENES.join(", ")}.`);
  return String(name);
}

// A poll's teaching scenes: one per option, made ahead, so whatever the class votes for Tommy has a
// real little lesson on it (docs/autoclass-lesson-rules.md, "Polls"). `explain[i]` goes with
// `options[i]`: `say` is 1 to 3 lines, `emoji`, `image` or a drawn `scene` the picture, `win` the line on the results
// page when that option comes top. `tie` is said when two or more come top (both scenes play).
function pollExplain(scene, options, at, fail, v) {
  const p = at("explain");
  if (!Array.isArray(scene.explain) || scene.explain.length !== options.length) {
    fail(p, "Give one entry per option, in the same order as `options`.");
    return {};
  }
  const explain = scene.explain.map((item, i) => {
    const q = `${p}[${i}]`;
    if (!item || typeof item !== "object") {
      fail(q, "Must be an object with `say`.");
      return { say: [] };
    }
    return {
      say: v.list(`${q}.say`, item.say, { min: 1, max: 3, item: v.line }),
      ...(item.emoji != null ? { emoji: v.text(`${q}.emoji`, item.emoji, 8) } : {}),
      ...(item.scene ? { scene: drawnSceneName(`${q}.scene`, item.scene, fail) } : {}),
      ...(item.image != null ? { image: mediaUrl(`${q}.image`, item.image, IMAGE_NAME, "a picture (.jpg, .png, .webp)", fail) } : {}),
      ...(item.win != null ? { win: v.line(`${q}.win`, item.win) } : {}),
    };
  });
  return { explain, ...(scene.tie != null ? { tie: v.line(at("tie"), scene.tie) } : {}) };
}

export function lessonWarnings(script, { recent = [] } = {}) {
  const warnings = [];
  const scenes = Array.isArray(script?.scenes) ? script.scenes : [];
  const elderly = script?.theme === "elderly";
  const first = scenes.find((scene) => scene?.kind !== "poll");
  if (first && !(first.kind === "ask" && first.warmup)) {
    warnings.push("Start with a warm-up question (an `ask` scene with `warmup: true`): everyone says good morning and their name.");
  }
  if (script?.tutor?.enabled === false && scenes.some((scene) => scene?.kind === "qa")) {
    warnings.push("A `qa` scene needs `tutor.enabled` on: with it off the phones never show the ask button, so Q&A time would be silent.");
  }
  scenes.forEach((scene, i) => {
    if (scene?.kind === "poll" && !Array.isArray(scene.explain)) {
      warnings.push(`scenes[${i}]: a poll needs an \`explain\` scene for every option, so Tommy teaches the one the class picks.`);
    }
    if (scene?.kind === "poll" && Array.isArray(scene.explain)) {
      scene.explain.forEach((item, j) => {
        const long = (item?.say || []).find((line) => untaggedText(line).length > 160);
        if (long) warnings.push(`scenes[${i}].explain[${j}]: keep each line short (160 characters at most); split it.`);
      });
    }
    if (scene?.kind === "quiz" && scene.clip && !scene.intro) {
      warnings.push(`scenes[${i}]: a song or sound quiz needs an \`intro\`: Tommy says it, the clip plays, and only then the question.`);
    }
    if (scene?.kind === "ask" && !scene.warmup && !scene.open && /任何|any (answer|one)|whatever/i.test(String(scene.answer || ""))) {
      warnings.push(`scenes[${i}]: a question with no right answer should be a sharing question (\`open: true\`), so nobody is marked.`);
    }
    // Mandarin words in a Cantonese voice: read as Cantonese unless marked <zh>.
    const speakZh = scene?.kind === "speak" && /^zh\b/i.test(String(scene.language || ""));
    if (speakZh) {
      for (const key of ["ask", "again"]) {
        if (scene.sentence && untaggedText(scene[key]).includes(scene.sentence)) {
          warnings.push(`scenes[${i}].${key}: the Mandarin sentence must be inside <zh>…</zh>, or the Cantonese voice reads it in Cantonese.`);
        }
      }
    }
    if (scene?.kind === "teach" && /^yue/i.test(script?.voice?.language || "") && teachesMandarin(scenes, script)) {
      scene.pairs?.forEach((pair, j) => {
        if (pair?.repeat && pair.home && /[\u3400-\u9fff]/.test(pair.home) && untaggedText(pair.repeat).includes(pair.home)) {
          warnings.push(`scenes[${i}].pairs[${j}].repeat: "${pair.home}" must be inside <zh>…</zh> (or <yue>…</yue> if it is Cantonese), or the voice may read it in the wrong language.`);
        }
      });
    }
    if (scene?.kind === "appliance" && Number(scene.seconds) < MIN_APPLIANCE_SECONDS) {
      warnings.push(`scenes[${i}]: a play-along machine gives 60-80 year olds at least ${MIN_APPLIANCE_SECONDS} seconds to press the steps.`);
    }
    if (scene?.kind === "write" && Number(scene.seconds) < (Array.isArray(scene.characters) ? scene.characters.length : [...String(scene.characters || "")].length) * MIN_WRITE_SECONDS_PER_CHARACTER) {
      warnings.push(`scenes[${i}]: a writing scene gives 60-80 year olds at least ${MIN_WRITE_SECONDS_PER_CHARACTER} seconds for each character.`);
    }
    if (elderly && scene?.kind === "ask" && !scene.warmup && Number(scene.seconds) < 20) {
      warnings.push(`scenes[${i}]: an open question gives 60-80 year olds at least 20 seconds.`);
    }
  });
  // One breath: the players stop after each sentence, question and option (pauseChunks), but a long
  // sentence with no stop in it still runs together, like a lecture, not a teacher.
  for (const line of spokenLines(script)) {
    for (const chunk of pauseChunks(line)) {
      const said = stripVoiceTags(chunk.text);
      const limit = /[㐀-鿿぀-ヿ]/.test(said) ? BREATH_CJK : BREATH_LATIN;
      if ([...said].length <= limit) continue;
      warnings.push(`"${[...said].slice(0, 20).join("")}…" is said in one breath (${[...said].length} characters, ${limit} at most): end the sentence sooner (。！？) or put ⏸ where Tommy should stop.`);
    }
  }
  if (elderly && JSON.stringify(script).includes("小朋友")) {
    warnings.push("Elderly lessons never call the class children (小朋友): speak to them as grown-ups.");
  }
  warnings.push(...themedAudioWarnings(script, scenes, recent));
  return warnings;
}

// The course's own sound and Tommy shots (docs/autoclass-lesson-rules.md "Generation rules for a course"). Only a lesson
// that has `audio` or sets a `bgm` or `tommy` is checked, so a lesson made before them draws nothing.
const MAX_SAME_SHOT_IN_A_ROW = 3;
const MIN_SCENES_FOR_MUSIC_VARIETY = 4;
function themedAudioWarnings(script, scenes, recent) {
  const out = [];
  const audio = script?.audio;
  const themed = Boolean(audio) || scenes.some((scene) => scene?.bgm || scene?.tommy);
  if (!themed) return out;
  const own = [...Object.entries(audio?.bgm || {}).map(([name, t]) => [`audio.bgm.${name}`, t?.src]), ...Object.entries(audio?.sfx || {}).map(([name, c]) => [`audio.sfx.${name}`, c?.src])];
  const credited = new Set((audio?.credit || []).map((c) => c?.file));
  for (const [where, src] of own) {
    const file = String(src || "").split("/").pop();
    if (file && !credited.has(file)) {
      out.push(`${where}: add an \`audio.credit\` entry for ${file} (source page, creator, license, download date; for a Lango recording or an earshot effect, say so), so we know the licence covers the live lesson.`);
    }
  }
  // The same shot for too many scenes in a row: Tommy looks like a fixture, not a teacher. A scene with no `tommy` is the corner bust.
  const shown = scenes.filter((scene) => scene?.kind !== "qa");
  let run = 0;
  let last = "";
  shown.forEach((scene, i) => {
    const shot = scene?.tommy || "bust";
    run = shot === last ? run + 1 : 1;
    last = shot;
    // Off the screen he is no fixture: a story or a run of cards may go on without him.
    if (shot !== "off" && run === MAX_SAME_SHOT_IN_A_ROW + 1) out.push(`scenes: Tommy is shown "${shot}" for more than ${MAX_SAME_SHOT_IN_A_ROW} scenes in a row (from scene ${i - MAX_SAME_SHOT_IN_A_ROW + 1}): change the shot at a scene boundary (full body, bust, side or off).`);
  });
  // One piece of music from the first scene to the last: a motif is meant to change with the activity.
  if (Object.keys(audio?.bgm || {}).length && shown.length >= MIN_SCENES_FOR_MUSIC_VARIETY && new Set(shown.map((scene) => scene?.bgm || "")).size === 1) {
    out.push("audio.bgm: every scene plays the same music. Keep the course motif but vary it with the activity (a softer arrangement for teaching, a livelier one for practice, silence for listening).");
  }
  // The same tracks and cues as a recent lesson: a swap of the title is not a new course.
  const signature = audioSignature(script);
  if (signature) {
    const same = recent.find((other) => other && other.id !== script.id && audioSignature(other) === signature);
    if (same) out.push(`audio: the same music files and cues as "${same.id}". Give this course its own (rules: a course sounds like its topic).`);
  }
  return out;
}

// The sound files a lesson brings, as one comparable string ("" when it brings none).
function audioSignature(script) {
  const audio = script?.audio;
  if (!audio) return "";
  const files = [...Object.values(audio.bgm || {}), ...Object.values(audio.sfx || {})].map((x) => x?.src).filter(Boolean);
  return [...new Set(files)].sort().join("|");
}

// A Cantonese-voiced lesson that teaches Mandarin: it has a Mandarin "say it with me" scene or marks words <zh>.
function teachesMandarin(scenes, script) {
  return scenes.some((scene) => scene?.kind === "speak" && /^zh\b/i.test(String(scene.language || ""))) || JSON.stringify(script).includes("<zh>");
}

// Every distinct line Tommy speaks in a (normalised) script, in the order they appear.
export function spokenLines(script) {
  const out = [];
  const add = (text) => {
    if (typeof text === "string" && text.trim()) out.push(text);
  };
  script.intro?.greetings?.forEach(add);
  script.intro?.say?.forEach(add);
  for (const scene of script.scenes || []) {
    if (scene.kind === "teach") {
      add(scene.say);
      scene.pairs.forEach((pair) => [pair.say, pair.repeat, pair.chant].forEach(add));
    } else if (scene.kind === "fact") {
      [scene.hookSay, scene.say, scene.whySay, scene.doSay].forEach(add);
    } else if (scene.kind === "speak") {
      [scene.ask, scene.again].forEach(add);
      // A turn's NPC lines with no recording of their own are read in Tommy's voice, unless the scene
      // names the character's voice: those lines are spoken live, as that character.
      (scene.turns || []).forEach((turn) => {
        [turn.pick, turn.again].forEach(add);
        if (scene.voice) return;
        [turn.hold, turn.cueAudio ? "" : turn.cue, turn.replyAudio ? "" : turn.reply].forEach(add);
      });
    } else if (scene.kind === "ask") {
      [scene.ask, scene.reveal].forEach(add);
    } else if (scene.kind === "quiz") {
      [scene.intro, scene.ask, scene.reveal].forEach(add);
      Object.values(scene.wrongLines || {}).flat().forEach(add);
    } else if (scene.kind === "poll") {
      [scene.ask, scene.thanks, scene.tie].forEach(add);
      (scene.explain || []).forEach((item) => [...item.say, item.win].forEach(add));
    } else if (scene.kind === "city") {
      [scene.say, scene.arrive].forEach(add);
    } else if (scene.kind === "qa") {
      [scene.say, scene.close].forEach(add);
    } else if (scene.kind === "spell" || scene.kind === "appliance" || scene.kind === "write") {
      [scene.ask, scene.reveal].forEach(add);
      if (scene.kind === "appliance") {
        (scene.steps || []).forEach((step) => add(step.say));
        (scene.tour || []).forEach(add);
      }
    }
  }
  add(script.outro?.say);
  add(script.practice?.say);
  for (const banks of [script.analysis, script.speakAnalysis]) Object.values(banks || {}).flat().forEach(add);
  [...(script.tutor?.leadIns || []), ...(script.tutor?.leadOuts || [])].forEach(add);
  return [...new Set(out)];
}

// The outline the raise-a-hand tutor gets when a script gives none: the lesson's own sentences.
export function defaultOutline(script) {
  return [
    `A lesson called "${script.title}".`,
    ...script.scenes.filter((s) => s.kind === "teach").flatMap((s) => s.pairs.map((p) => p.sentence)),
    ...script.scenes.filter((s) => s.kind === "fact").map((s) => `${s.hook} ${s.why}`),
    ...script.scenes.filter((s) => s.kind === "quiz").map((s) => `Quiz: ${s.q} Answer: ${s.options[s.correct]}.`),
    ...script.scenes.filter((s) => s.kind === "ask").map((s) => `Question: ${s.q} Answer: ${s.answer}`),
    ...script.scenes.filter((s) => s.kind === "appliance").map((s) => `Play along: ${s.title}. Steps: ${s.steps.map((x) => x?.text).join(", ")}.`),
    ...script.scenes.filter((s) => s.kind === "write").map((s) => `Writing practice: ${s.title}. Characters: ${s.characters}.`),
    ...script.scenes.filter((s) => s.kind === "spell").map((s) => `Spelling race: ${s.words.map((w) => w?.word).join(", ")}.`),
  ].join(" ");
}

function checkers(fail) {
  const text = (path, value, max, { optional = false } = {}) => {
    if (value == null || value === "") {
      if (optional) return "";
      return fail(path, "Required.");
    }
    if (typeof value !== "string") return fail(path, "Must be text.");
    const trimmed = value.trim();
    if (!trimmed) return optional ? "" : fail(path, "Required.");
    if (trimmed.length > max) return fail(path, `At most ${max} characters.`);
    return trimmed;
  };
  // A spoken line. <zh>…</zh> and <yue>…</yue> mark words the renderer voices on their own in that
  // language (video-container/autoclass/voice-segments.mjs), so the tags must be well formed.
  const line = (path, value, opts) => {
    const spoken = text(path, value, MAX_LINE, opts);
    const problem = spoken && hasVoiceTags(spoken) ? voiceTagProblem(spoken) : "";
    return problem ? fail(path, problem) : spoken;
  };
  const list = (path, value, { min, max, item }) => {
    if (!Array.isArray(value)) return fail(path, "Must be a list.") || [];
    if (value.length < min) return fail(path, `Needs at least ${min}.`) || [];
    if (value.length > max) return fail(path, `At most ${max}.`) || [];
    return value.map((entry, i) => item(`${path}[${i}]`, entry));
  };
  const int = (path, value, { min, max, fallback }) => {
    if (value == null) return fallback;
    if (!Number.isInteger(value) || value < min || value > max) return fail(path, `A whole number from ${min} to ${max}.`);
    return value;
  };
  const object = (path, value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return fail(path, "Required.") || null;
    return value;
  };
  return { text, line, list, int, object };
}

// An ElevenLabs voice id. The live role-play reply is read in this voice, matching the recorded cue.
function voiceIdOf(where, value, fail) {
  const id = typeof value === "string" ? value.trim() : "";
  if (/^[A-Za-z0-9]{20,30}$/.test(id)) return id;
  fail(where, "An ElevenLabs voice id: 20 to 30 letters and digits.");
  return "";
}

function voiceOf(input, v, fail) {
  const voice = { language: "en-US", speakingRate: 1 };
  if (input == null) return voice;
  if (typeof input !== "object") return fail("voice", "Must be an object.") || voice;
  if (input.language != null) {
    if (typeof input.language === "string" && /^[a-z]{2,3}-[A-Z]{2}$/.test(input.language)) voice.language = input.language;
    else fail("voice.language", 'A language tag such as "en-US" or "yue-HK".');
  }
  if (input.speakingRate != null) {
    const rate = input.speakingRate;
    if (typeof rate === "number" && rate >= 0.7 && rate <= 1.5) voice.speakingRate = rate;
    else fail("voice.speakingRate", "A number from 0.7 to 1.5.");
  }
  if (input.inworldVoiceId != null && input.inworldVoiceId !== "") {
    const id = typeof input.inworldVoiceId === "string" ? input.inworldVoiceId.trim() : "";
    if (/^[A-Za-z0-9_-]{1,128}$/.test(id)) voice.inworldVoiceId = id;
    else fail("voice.inworldVoiceId", "Use an Inworld voice ID with letters, digits, dashes or underscores.");
  }
  if (voice.inworldVoiceId && input.reasoningContext != null) {
    voice.reasoningContext = v.text("voice.reasoningContext", input.reasoningContext, 600, { optional: true });
  }
  return voice;
}

// Characters with a voice of their own already, by lesson language: a lesson may name them without a `cast` entry.
const KNOWN_CAST = {
  "yue-HK": {
    Dan: { voice: "ShgCeIIeYNU2iTalVg6S" },
    Ryan: { voice: "f2yUVfK5jdm78zlpcZ8C" },
    Jessica: { voice: "JTQTOphOVJOlKHkZadOH" },
    Chris: { voice: "oLPK5w3uE6D7LozxYWCE" },
  },
  "en-US": {
    Ari: {
      voice: "default-zylgts2tamenvybeti3z0w__aryan",
      reasoningContext: "Ari is a young inventor talking to his friend. Let his excitement, doubts, and growing confidence follow the line. Speak clearly in natural English. Keep the exact words.",
    },
    Ira: {
      voice: "default-zylgts2tamenvybeti3z0w__myra",
      reasoningContext: "Ira is a curious, encouraging friend. Express surprise and delight naturally, speaking clear English to Ari. Keep the exact words.",
    },
  },
};
const MAX_CAST = 8;
const ELEVENLABS_VOICE = /^[A-Za-z0-9]{20,30}$/;

// `cast`: the characters of the lesson's stories, [{ name, voice, reasoningContext }]. Cantonese is read by ElevenLabs
// and every other language by Inworld (worker/ai.js speakAsTommy), so the voice must be one of that provider's: with
// the wrong kind the line would be read in Tommy's voice, or not at all.
function castOf(input, voice, v, fail) {
  if (input == null) return [];
  const cantonese = voice.language === "yue-HK";
  const known = KNOWN_CAST[voice.language] || {};
  const seen = new Set();
  return v.list("cast", input, {
    min: 0,
    max: MAX_CAST,
    item: (p, entry) => {
      if (!v.object(p, entry)) return null;
      const name = v.text(`${p}.name`, entry.name, 20);
      if (!name) return null;
      if (/[<>[\]⏸]/.test(name)) fail(`${p}.name`, "A plain name, with no brackets.");
      // the pictures find a character by the name in small letters
      if (seen.has(name.toLowerCase())) fail(`${p}.name`, "Each character once.");
      seen.add(name.toLowerCase());
      if (entry.voice == null || entry.voice === "") {
        if (Object.hasOwn(known, name)) return { name, ...known[name] };
        return fail(`${p}.voice`, "Give this character a voice.") || null;
      }
      const id = typeof entry.voice === "string" ? entry.voice.trim() : "";
      if (cantonese && !ELEVENLABS_VOICE.test(id)) fail(`${p}.voice`, "A Cantonese character needs an ElevenLabs voice id: 20 to 30 letters and digits.");
      if (!cantonese && (ELEVENLABS_VOICE.test(id) || !/^[A-Za-z0-9_-]{1,128}$/.test(id))) fail(`${p}.voice`, "Outside Cantonese a character needs an Inworld voice id.");
      const reasoningContext = entry.reasoningContext == null ? "" : v.text(`${p}.reasoningContext`, entry.reasoningContext, 600, { optional: true });
      return { name, voice: id, ...(reasoningContext ? { reasoningContext } : {}) };
    },
  }).filter(Boolean);
}

function introOf(input, v, fail) {
  const intro = v.object("intro", input);
  if (!intro) return null;
  const title = v.list("intro.title", intro.title, { min: 1, max: 5, item: (p, s) => v.text(p, s, 40) });
  return {
    title,
    hl: v.int("intro.hl", intro.hl, { min: -1, max: Math.max(0, title.length - 1), fallback: -1 }),
    sub: v.text("intro.sub", intro.sub, 200, { optional: true }),
    // An emoji, a picture in MEDIA_FOLDER, or "scene:<icon>", a small moving icon (as an outro row's fifth part).
    emojis: intro.emojis == null ? [] : v.list("intro.emojis", intro.emojis, { min: 0, max: 8, item: (p, s) => (typeof s === "string" && s.startsWith(`${MEDIA_FOLDER}/`) ? mediaUrl(p, s, IMAGE_NAME, "a picture (.jpg, .png, .webp)", fail)
      : typeof s === "string" && s.startsWith("scene:") ? (ICONS.includes(s.slice(6)) ? s : fail(p, `scene:<one of ${ICONS.join(", ")}>.`)) : v.text(p, s, 16)) }),
    ...(intro.greetings == null ? {} : {
      greetings: v.list("intro.greetings", intro.greetings, { min: 3, max: 3, item: v.line }),
    }),
    say: v.list("intro.say", intro.say, { min: 1, max: 4, item: v.line }),
  };
}

function words(path, value, v) {
  return v.list(path, value, { min: 1, max: 12, item: (p, s) => v.text(p, s, 30) });
}

const BUILD_TONES = ["pink", "purple", "teal", "gold"];

function sceneOf(input, path, v, fail) {
  const scene = v.object(path, input);
  if (!scene) return null;
  if (!SCENE_KINDS.includes(scene.kind)) return fail(`${path}.kind`, `One of: ${SCENE_KINDS.join(", ")}.`) || null;
  const at = (key) => `${path}.${key}`;
  let bgm;
  if (scene.bgm != null && scene.bgm !== "") {
    // A track the lesson brings itself is checked against `audio.bgm` once every scene is read.
    if (typeof scene.bgm === "string" && (BGM_MOODS.includes(scene.bgm) || scene.bgm === BGM_SILENT || BGM_TRACK_NAME.test(scene.bgm))) bgm = scene.bgm;
    else fail(at("bgm"), `A mood (${BGM_MOODS.join(", ")}), "${BGM_SILENT}", or a track listed in audio.bgm.`);
  }
  let tommy;
  if (scene.tommy != null && scene.tommy !== "") {
    if (TOMMY_SHOTS.includes(scene.tommy)) tommy = scene.tommy;
    else fail(at("tommy"), `One of: ${TOMMY_SHOTS.join(", ")}.`);
  }
  const built = buildScene(scene, path, at, v, fail);
  return built && (bgm || tommy) ? { ...built, ...(bgm ? { bgm } : {}), ...(tommy ? { tommy } : {}) } : built;
}

function buildScene(scene, path, at, v, fail) {

  if (scene.kind === "teach") {
    const title = words(at("title"), scene.title, v);
    return {
      kind: "teach",
      title,
      hl: v.int(at("hl"), scene.hl, { min: -1, max: Math.max(0, title.length - 1), fallback: -1 }),
      say: v.line(at("say"), scene.say),
      // "build": the live player keeps the title and stacks the steps up as Tommy reaches them.
      ...(scene.layout === "build" ? { layout: "build" } : {}),
      pairs: v.list(at("pairs"), scene.pairs, {
        min: 1,
        max: 4,
        item: (p, pair) => {
          if (!v.object(p, pair)) return null;
          return {
            emoji: v.text(`${p}.emoji`, pair.emoji, 16),
            home: v.text(`${p}.home`, pair.home, 30),
            sentence: v.text(`${p}.sentence`, pair.sentence, 120),
            say: v.line(`${p}.say`, pair.say),
            // Optional: "say it with me" for a language lesson; leave it out to only explain.
            repeat: v.line(`${p}.repeat`, pair.repeat, { optional: true }),
            // Optional fact card: a picture, a big word or number beside it, and a short chant to remember it by.
            ...(pair.image != null ? { image: mediaUrl(`${p}.image`, pair.image, IMAGE_NAME, "a picture (.jpg, .png, .webp)", fail) } : {}),
            ...(pair.big != null && pair.big !== "" ? { big: v.text(`${p}.big`, pair.big, 12) } : {}),
            ...(pair.chant != null && pair.chant !== "" ? { chant: v.line(`${p}.chant`, pair.chant) } : {}),
            // Optional, for the live player's "build" layout (docs/autoclass-lesson-rules.md): a coloured chip, a one-line
            // definition and a quoted example that appear while Tommy says them. `defCue` / `quoteCue` are phrases from
            // `say`; the part shows when Tommy gets to that phrase (default: near the start / about half way).
            ...(pair.chip != null && pair.chip !== "" ? { chip: v.text(`${p}.chip`, pair.chip, 5) } : {}),
            ...(pair.tone != null && pair.tone !== "" ? { tone: BUILD_TONES.includes(pair.tone) ? pair.tone : (fail(`${p}.tone`, `One of: ${BUILD_TONES.join(", ")}.`), undefined) } : {}),
            ...(pair.def != null && pair.def !== "" ? { def: v.text(`${p}.def`, pair.def, 140) } : {}),
            ...(pair.quote != null && pair.quote !== "" ? { quote: v.text(`${p}.quote`, pair.quote, 220) } : {}),
            // Optional "think first" question shown where the definition will appear; the definition replaces it at `defCue`.
            ...(pair.think != null && pair.think !== "" ? { think: v.text(`${p}.think`, pair.think, 100) } : {}),
            ...(pair.defCue != null && pair.defCue !== "" ? { defCue: v.text(`${p}.defCue`, pair.defCue, 80) } : {}),
            ...(pair.quoteCue != null && pair.quoteCue !== "" ? { quoteCue: v.text(`${p}.quoteCue`, pair.quoteCue, 80) } : {}),
            // Optional: a little stage instead of the one picture, with a background and cut-out actors that move.
            ...(pair.stage != null ? { stage: stageOf(`${p}.stage`, pair.stage, v, fail) } : {}),
          };
        },
      }),
    };
  }

  if (scene.kind === "speak") {
    const aiFlag = (where, value, turn, p) => {
      if (typeof value !== "boolean") fail(where, "true or false.");
      if (!value) return {};
      if (!scene.npc) fail(at("npc"), "A free-flow turn (ai: true) needs `npc`: who the character is, in a sentence.");
      if (!turn?.reply) fail(`${p}.reply`, "A free-flow turn (ai: true) needs a `reply`: what the character says if the live answer fails.");
      return { ai: true };
    };
    const voice = scene.turns != null && scene.voice != null && scene.voice !== "" ? voiceIdOf(at("voice"), scene.voice, fail) : "";
    const drawing = scene.scene ?? "";
    if (drawing && !STAGE_SCENES.includes(drawing)) fail(at("scene"), "Choose a supported drawn scene.");
    if (drawing && scene.turns != null) fail(at("scene"), "A drawn scene is for a single read-along, without role-play turns.");
    return {
      kind: "speak",
      ...(drawing ? { scene: drawing } : {}),
      emoji: v.text(at("emoji"), scene.emoji, 16, { optional: true }),
      ...(scene.image != null ? { image: mediaUrl(at("image"), scene.image, IMAGE_NAME, "a picture (.jpg, .png, .webp)", fail) } : {}),
      ...(scene.role != null && scene.role !== "" ? { role: v.text(at("role"), scene.role, 40) } : {}),
      ...(scene.cue != null && scene.cue !== "" ? { cue: v.text(at("cue"), scene.cue, 80) } : {}),
      ...(scene.cueAudio != null ? { cueAudio: mediaUrl(at("cueAudio"), scene.cueAudio, SOUND_NAME, "a sound file (.mp3, .m4a)", fail) } : {}),
      ...(scene.reply != null && scene.reply !== "" ? { reply: v.text(at("reply"), scene.reply, 80) } : {}),
      ...(scene.replyAudio != null ? { replyAudio: mediaUrl(at("replyAudio"), scene.replyAudio, SOUND_NAME, "a sound file (.mp3, .m4a)", fail) } : {}),
      sentence: v.text(at("sentence"), scene.sentence, 160),
      ask: v.line(at("ask"), scene.ask),
      again: v.line(at("again"), scene.again),
      seconds: v.int(at("seconds"), scene.seconds, { min: 5, max: 60, fallback: 15 }),
      ...(scene.turns != null
        ? {
            turns: v.list(at("turns"), scene.turns, {
              min: 1,
              max: 4,
              item: (p, turn) => ({
                // Optional: a turn that follows another carries on from the NPC's last reply (still on screen), so it needs no opening line of its own.
                ...(turn?.cue != null && turn.cue !== "" ? { cue: v.text(`${p}.cue`, turn.cue, 80) } : {}),
                ...(turn?.cueAudio != null ? { cueAudio: mediaUrl(`${p}.cueAudio`, turn.cueAudio, SOUND_NAME, "a sound file (.mp3, .m4a)", fail) } : {}),
                sentence: v.text(`${p}.sentence`, turn?.sentence, 160),
                ...(turn?.reply != null && turn.reply !== "" ? { reply: v.text(`${p}.reply`, turn.reply, 80) } : {}),
                ...(turn?.replyAudio != null ? { replyAudio: mediaUrl(`${p}.replyAudio`, turn.replyAudio, SOUND_NAME, "a sound file (.mp3, .m4a)", fail) } : {}),
                // Tommy before the draw ("let's pick someone!"); the name itself is only shown, a line must be in the lesson to be voiced.
                ...(turn?.pick != null && turn.pick !== "" ? { pick: v.line(`${p}.pick`, turn.pick) } : {}),
                ...(turn?.again != null && turn.again !== "" ? { again: v.line(`${p}.again`, turn.again) } : {}),
                // Free-flow: what the character says while the live reply is being made ("hmm, let me see…"), so the wait is not silent.
                ...(turn?.hold != null && turn.hold !== "" ? { hold: v.line(`${p}.hold`, turn.hold) } : {}),
                // Free-flow: the student says whatever they like and the character (scene.npc) answers on the spot,
                // in a voice made then. The turn's `reply` is what the character says if that fails or is too slow.
                ...(turn?.ai != null ? aiFlag(`${p}.ai`, turn.ai, turn, p) : {}),
              }),
            }),
            // Who the character is, for the turns with `ai: true`.
            ...(scene.npc != null && scene.npc !== "" ? { npc: v.text(at("npc"), scene.npc, 300) } : {}),
            // The character's ElevenLabs voice. Live replies and lines with no recording are read in it,
            // so the voice stays the one the class heard on the recorded cue.
            ...(voice ? { voice } : {}),
          }
        : {}),
      // The language the sentence is in (default English): "ja" for a Japanese sentence.
      ...(scene.language != null ? { language: languageOf(at("language"), scene.language, fail) } : {}),
    };
  }

  if (scene.kind === "fact") {
    const art = v.object(at("art"), scene.art);
    const sceneName = art?.scene ?? "";
    if (art && sceneName && !STAGE_SCENES.includes(sceneName)) fail(at("art.scene"), `One of: ${STAGE_SCENES.join(", ")}.`);
    if (art && !sceneName && art.image == null) fail(at("art"), "Give a hand-drawn `scene`, or an `image` in the media folder.");
    const doIt = scene.doIt == null || scene.doIt === "" ? "" : v.text(at("doIt"), scene.doIt, 90);
    const doSay = scene.doSay == null || scene.doSay === "" ? "" : v.line(at("doSay"), scene.doSay);
    // A story page, not a trivia question: the characters talk, or the scene says so.
    if (scene.story != null && typeof scene.story !== "boolean") fail(at("story"), "true or false.");
    const drawn = Boolean(sceneName) && art?.image == null;
    const talk = scene.dialogue != null;
    if (scene.story === true && !drawn) fail(at("story"), "A story page needs a hand-drawn `art.scene`.");
    if (talk && (!drawn || scene.story === false)) fail(at("dialogue"), "Characters talk on a story page: give a hand-drawn `art.scene` and leave `story` out.");
    const story = scene.story === true || talk;
    if (Boolean(doIt) !== Boolean(doSay)) fail(at("doIt"), "`doIt` and `doSay` go together: the action on screen and what Tommy says.");
    return {
      kind: "fact",
      ...(story ? { story: true } : {}),
      hook: v.text(at("hook"), scene.hook, 80),
      hookSay: v.line(at("hookSay"), scene.hookSay),
      art: art
        ? { ...(sceneName ? { scene: sceneName } : {}), ...(art.image != null ? { image: mediaUrl(at("art.image"), art.image, IMAGE_NAME, "a picture (.jpg, .png, .webp)", fail) } : {}) }
        : null,
      bubble: v.text(at("bubble"), scene.bubble, 40),
      ...(scene.dialogue == null ? {} : {
        dialogue: v.list(at("dialogue"), scene.dialogue, {
          min: 1, max: 6,
          item: (p, turn) => {
            const speaker = v.text(p + ".speaker", turn?.speaker, 20);
            const text = v.text(p + ".text", turn?.text, 180);
            if (text && /[<>⏸]/.test(text)) fail(p + ".text", "Use plain text for a character turn.");
            return { speaker, text };
          },
        }),
      }),
      say: v.line(at("say"), scene.say),
      why: v.text(at("why"), scene.why, 100),
      whySay: v.line(at("whySay"), scene.whySay),
      ...(doIt ? { doIt, doSay } : {}),
      card: v.text(at("card"), scene.card, 30),
      ...(scene.detectives === false ? { detectives: false } : {}),
    };
  }

  if (scene.kind === "ask") {
    if (scene.warmup != null && typeof scene.warmup !== "boolean") fail(at("warmup"), "true or false.");
    if (scene.open != null && typeof scene.open !== "boolean") fail(at("open"), "true or false.");
    const warmup = scene.warmup === true;
    // A sharing question has no right answer (a memory, an opinion): nobody is marked or scored.
    const open = scene.open === true && !warmup;
    const unmarked = warmup || open;
    return {
      kind: "ask",
      emoji: v.text(at("emoji"), scene.emoji, 16, { optional: true }),
      // Optional: a drawn scene over the question, in place of the emoji.
      ...(scene.scene ? { scene: drawnSceneName(at("scene"), scene.scene, fail) } : {}),
      q: v.text(at("q"), scene.q, 160),
      // What a good answer says: the model marks each answer against it, and the screen shows it
      // after the class has answered. It is never sent to the phones.
      answer: unmarked && scene.answer == null ? NO_ANSWER : v.text(at("answer"), scene.answer, 300),
      ask: v.line(at("ask"), scene.ask),
      reveal: v.line(at("reveal"), scene.reveal),
      // The room keeps an open question open for at least 10 seconds (worker/room-open-answer.js).
      seconds: v.int(at("seconds"), scene.seconds, { min: 10, max: 120, fallback: warmup ? 15 : 30 }),
      ...(warmup ? { warmup: true } : {}),
      ...(open ? { open: true } : {}),
    };
  }

  if (scene.kind === "spell") {
    const list = v.list(at("words"), scene.words, {
      min: 3,
      max: MAX_SPELL_WORDS,
      item: (p, entry) => {
        if (!v.object(p, entry)) return null;
        const word = v.text(`${p}.word`, entry.word, MAX_SPELL_LETTERS);
        if (word && !SPELL_WORD.test(word)) fail(`${p}.word`, `Letters a–z only, ${MIN_SPELL_LETTERS} to ${MAX_SPELL_LETTERS} of them.`);
        return {
          emoji: v.text(`${p}.emoji`, entry.emoji, 16),
          word: word ? word.toLowerCase() : word,
          hint: v.text(`${p}.hint`, entry.hint, 60, { optional: true }),
        };
      },
    });
    const seen = list.filter(Boolean).map((w) => w.word).filter(Boolean);
    if (new Set(seen).size !== seen.length) fail(at("words"), "Words must all differ.");
    return {
      kind: "spell",
      ask: v.line(at("ask"), scene.ask),
      reveal: v.line(at("reveal"), scene.reveal),
      seconds: v.int(at("seconds"), scene.seconds, { min: 20, max: 120, fallback: 60 }),
      words: list,
    };
  }

  // Q&A time: the only stretch where phones show the "ask Tommy" hand (see tutorOf). Tommy opens it, answers
  // the questions as they come in, and closes it once `seconds` have gone and the last answer has played.
  if (scene.kind === "qa") {
    return {
      kind: "qa",
      say: v.line(at("say"), scene.say),
      ...(scene.title != null && scene.title !== "" ? { title: v.text(at("title"), scene.title, 40) } : {}),
      ...(scene.close != null && scene.close !== "" ? { close: v.line(at("close"), scene.close) } : {}),
      seconds: v.int(at("seconds"), scene.seconds, { min: 30, max: 300, fallback: 90 }),
    };
  }

  if (scene.kind === "city") {
    if (!CITY_SPOTS.includes(scene.spot)) fail(at("spot"), `One of: ${CITY_SPOTS.join(", ")}.`);
    return {
      kind: "city",
      spot: scene.spot,
      title: words(at("title"), scene.title, v),
      say: v.line(at("say"), scene.say),
      ...(scene.arrive != null && scene.arrive !== "" ? { arrive: v.line(at("arrive"), scene.arrive) } : {}),
    };
  }

  if (scene.kind === "write") {
    const chars = typeof scene.characters === "string" ? [...scene.characters.trim()] : Array.isArray(scene.characters) ? scene.characters : [];
    if (!chars.length || chars.length > MAX_WRITE_CHARACTERS || !chars.every((c) => typeof c === "string" && WRITE_CHARACTER.test(c))) {
      fail(at("characters"), `1 to ${MAX_WRITE_CHARACTERS} Chinese characters, for example "明休".`);
    } else {
      // A character with no stroke data cannot be traced: the phone would say so mid-class.
      const missing = [...new Set(chars.filter((c) => !WRITABLE_CHARACTERS.includes(c)))];
      if (missing.length) fail(at("characters"), `No stroke data for ${missing.join("")}. Writable characters: ${WRITABLE_CHARACTERS}`);
    }
    return {
      kind: "write",
      title: v.text(at("title"), scene.title, 60),
      characters: chars.join(""),
      ask: v.line(at("ask"), scene.ask),
      reveal: v.line(at("reveal"), scene.reveal),
      seconds: v.int(at("seconds"), scene.seconds, { min: 30, max: 600, fallback: Math.max(60, chars.length * 60) }),
    };
  }

  if (scene.kind === "appliance") {
    const figure = APPLIANCE_FIGURES[scene.figure];
    if (!figure) fail(at("figure"), `One of: ${Object.keys(APPLIANCE_FIGURES).join(", ")}.`);
    const steps = v.list(at("steps"), scene.steps, {
      min: 2,
      max: 6,
      item: (p, entry) => {
        if (!v.object(p, entry)) return null;
        if (figure && !figure.steps.includes(entry.id)) fail(`${p}.id`, `One of: ${figure.steps.join(", ")}.`);
        return { id: entry.id, text: v.text(`${p}.text`, entry.text, 30), say: v.line(`${p}.say`, entry.say, { optional: true }) };
      },
    });
    const ids = steps.filter(Boolean).map((x) => x.id);
    if (new Set(ids).size !== ids.length) fail(at("steps"), "Steps must all differ.");
    if (figure) {
      const order = ids.map((id) => figure.steps.indexOf(id));
      if (order.some((n, i) => i && n < order[i - 1])) fail(at("steps"), `Steps must follow the machine's order: ${figure.steps.join(", ")}.`);
    }
    const tour = scene.tour == null ? undefined : v.list(at("tour"), scene.tour, { min: 1, max: 8, item: v.line });
    const tourFocus = scene.tourFocus == null ? undefined : v.list(at("tourFocus"), scene.tourFocus, {
      min: 1,
      max: 8,
      item: (p, parts) => v.list(p, parts, {
        min: 1,
        max: 2,
        item: (key, part) => figure?.tourParts?.includes(part) ? part : fail(key, "Choose a label shown in this cutaway."),
      }),
    });
    if (tourFocus && (scene.inside !== true || tour?.length !== tourFocus.length)) {
      fail(at("tourFocus"), "Use one cutaway shot per tour line.");
    }
    return {
      kind: "appliance",
      figure: scene.figure,
      title: v.text(at("title"), scene.title, 60),
      ask: v.line(at("ask"), scene.ask),
      reveal: v.line(at("reveal"), scene.reveal),
      seconds: v.int(at("seconds"), scene.seconds, { min: 20, max: 300, fallback: 120 }),
      steps,
      ...(scene.inside === true ? { inside: true } : {}),
      ...(tour ? { tour } : {}),
      ...(tourFocus ? { tourFocus } : {}),
    };
  }

  const options = v.list(at("options"), scene.options, { min: 2, max: 4, item: (p, s) => v.text(p, s, 40) });
  if (options.every(Boolean) && new Set(options).size !== options.length) fail(at("options"), "Options must all differ.");

  if (scene.kind === "poll") {
    return {
      kind: "poll",
      q: v.text(at("q"), scene.q, 160),
      options,
      ask: v.line(at("ask"), scene.ask),
      thanks: v.line(at("thanks"), scene.thanks, { optional: true }),
      seconds: v.int(at("seconds"), scene.seconds, { min: 5, max: 120, fallback: 20 }),
      ...(scene.explain != null ? pollExplain(scene, options, at, fail, v) : {}),
    };
  }

  const correct = v.int(at("correct"), scene.correct ?? -1, { min: 0, max: Math.max(0, options.length - 1) });
  const wrongLines = {};
  if (scene.wrongLines != null) {
    if (typeof scene.wrongLines !== "object" || Array.isArray(scene.wrongLines)) {
      fail(at("wrongLines"), "Must be an object keyed by a wrong option.");
    } else {
      for (const [option, lines] of Object.entries(scene.wrongLines)) {
        const index = options.indexOf(option);
        if (index < 0 || index === correct) {
          fail(`${at("wrongLines")}.${option}`, "Not one of this question's wrong options.");
          continue;
        }
        wrongLines[option] = v.list(`${at("wrongLines")}.${option}`, lines, { min: 1, max: 6, item: v.line });
      }
    }
  }
  return {
    kind: "quiz",
    q: v.text(at("q"), scene.q, 160),
    options,
    correct,
    line: v.text(at("line"), scene.line, 160),
    ask: v.line(at("ask"), scene.ask),
    ...(scene.intro != null ? { intro: v.line(at("intro"), scene.intro) } : {}),
    reveal: v.line(at("reveal"), scene.reveal),
    timeLimit: v.int(at("timeLimit"), scene.timeLimit, { min: 5, max: 120, fallback: 20 }),
    wrongLines,
    ...(scene.image != null ? { image: mediaUrl(at("image"), scene.image, IMAGE_NAME, "a picture (.jpg, .png, .webp)", fail) } : {}),
    // Optional: a drawn scene as the question's picture (it must not show the answer).
    ...(scene.scene ? { scene: drawnSceneName(at("scene"), scene.scene, fail) } : {}),
    ...(scene.clip != null ? { clip: clipOf(at("clip"), scene.clip, v, fail) } : {}),
    ...(scene.revealVideo != null ? { revealVideo: clipOf(at("revealVideo"), scene.revealVideo, v, fail, VIDEO) } : {}),
  };
}

// A stage on a fact card: an optional background picture and up to six actors (cut-out pictures) placed by
// the middle of their feet (x, y, in pixels of the 1100 x 520 stage) and width, each with a motion that plays
// as Tommy speaks. The motions are finite: the render is seeked, so nothing may loop for ever.
export const STAGE_W = 1100;
export const STAGE_H = 520;
// The xmas-* scenes (public/autoclass-scenes/christmas.js) are for the live player only: there is no rendered-video copy.
export const XMAS_STAGE_SCENES = [
  "xmas-sleigh", "xmas-rudolph-cold", "xmas-snowman-melt",
  "xmas-bag-hat", "xmas-bag-scarf", "xmas-bag-boots", "xmas-bag-mittens", "xmas-bag-bells",
  "xmas-deer-jump", "xmas-deer-fly", "xmas-deer-tiptoe", "xmas-deer-freeze", "xmas-deer-stomp",
  "xmas-snow-eyes", "xmas-snow-nose", "xmas-snow-arms", "xmas-snow-buttons",
];
// The sci-* scenes (public/autoclass-scenes/science.js) are for the live player only as well.
export const SCI_STAGE_SCENES = ["sci-otter-hands", "sci-banana-berry", "sci-lightning-hot", "sci-venus-day", "sci-morning-tall"];
export const KIDS_TRIVIA_STAGE_SCENES = ["kt-heart-pump", "kt-bones-join", "kt-sound-vacuum", "kt-lightning-heat"];
// The money-* scenes (public/autoclass-scenes/money.js) of the pocket-money lesson, live player only as well.
export const MONEY_STAGE_SCENES = [
  "money-piggy", "money-report-b", "money-shop-window",
  "money-income", "money-3s", "money-bank", "money-ethics", "money-survey", "money-bars", "money-need", "money-want",
];
// The ml-* scenes (public/autoclass-scenes/machines.js) of 日常機械研究所, live player only as well.
export const MACHINE_STAGE_SCENES = [
  "ml-claw-slip", "ml-claw-rails", "ml-claw-winch", "ml-claw-coil",
  "ml-vend-one", "ml-vend-coin", "ml-vend-coil", "ml-vend-sensor",
  "ml-fridge-warm", "ml-fridge-comp", "ml-fridge-cond", "ml-fridge-evap",
  "ml-micro-spots", "ml-micro-mag", "ml-micro-water", "ml-micro-turn",
];
// The machine lessons as animated stories (public/autoclass-scenes/lab-1.js to lab-4.js and wash.js): the pages with the cast. The teaching
// cards of 日常機械研究所 stay the ml-* ones above.
export const LAB_STAGE_SCENES = [
  ...[1, 2, 3, 4].flatMap((n) => ["hello", "s1", "s2", "s3", "s4", "q1", "q2", ...(n === 4 ? ["q3"] : []), "p1", "p2", "p3", "open"].map((name) => `lab${n}-${name}`)),
  ...["hello", "past", "s1", "s2", "s3", "q1", "q2", "q3", "home", ...Array.from({ length: 20 }, (_, i) => `t${i + 1}`)].map((name) => `wash-${name}`),
  ...["hello", "s1", "s2", "s3", "q1"].map((name) => `drum-${name}`),
];
// The four Christmas lessons as an animated story (public/autoclass-scenes/xmas-story.js). The drawings hold no words; the four story pages and
// the three quizzes are made once for each lesson: Cantonese, English, Cantonese teaching Japanese (yj), Japanese teaching English (je).
export const XM_STAGE_SCENES = [
  "hello", ...["s1", "s2", "s3", "s4", "q1", "q2", "q3"].flatMap((k) => ["yue", "en", "yj", "je"].map((lang) => `${k}-${lang}`)), ...Array.from({ length: 14 }, (_, i) => `c${i + 1}`), "v1", "v2", "v3", "open",
].map((name) => `xm-${name}`);
// 廣東話學日文 lessons 2, 4 and 5 as animated stories (public/autoclass-scenes/jp-2.js, jp-4.js, jp-5.js): per lesson the warm-up, four story
// pages, eight word cards, two speaking pages, four quizzes, the four poll answers and the last question.
export const JP_STAGE_SCENES = [2, 4, 5].flatMap((n) => [
  "hello", ...["s1", "s2", "s3", "s4"], ...Array.from({ length: 8 }, (_, i) => `c${i + 1}`), "v1", "v2", ...["q1", "q2", "q3", "q4"], ...["p1", "p2", "p3", "p4"], "open",
].map((name) => `jp${n}-${name}`));
// The five science lessons as animated stories (public/autoclass-scenes/sci-1.js to sci-5.js): per lesson the warm-up, four story pages and
// three quizzes drawn once per language, the teaching cards, the four poll answers and the last question.
const SCI_STORY_CARDS = [5, 4, 5, 4, 4]; // teaching cards per lesson
export const SCI_STORY_STAGE_SCENES = SCI_STORY_CARDS.flatMap((cards, i) => [
  ...["hello", "open", ...[1, 2, 3, 4].flatMap((k) => [`s${k}-ja`, `s${k}-en`, `p${k}`]), ...[1, 2, 3].flatMap((k) => [`q${k}-ja`, `q${k}-en`, `q${k}-je`]), ...Array.from({ length: cards }, (_, k) => `t${k + 1}`)].map((name) => `sci${i + 1}-${name}`),
]);
// The scam-* scenes (public/autoclass-scenes/ai-scam.js) of the AI scam storytelling course, live player only as well.
export const AI_SCAM_STAGE_SCENES = [
  "scam-dan-call", "scam-voice-clone", "scam-call-back", "scam-tommy-video", "scam-deepfake-clues", "scam-real-tommy", "scam-cheap-ticket", "scam-fake-url", "scam-official-app", "scam-game-rank", "scam-ai-master", "scam-team-help", "scam-principal-call", "scam-kids-rescue", "scam-stop-check-ask",
  // lesson 1 as an animated story (ai-scam-1.js)
  "scam1-hello", "scam1-call", "scam1-p-card", "scam1-p-call", "scam1-p-ask", "scam1-bobo", "scam1-t-rush", "scam1-t-money", "scam1-t-secret", "scam1-try", "scam1-q-rec", "scam1-back", "scam1-s-stop", "scam1-s-check", "scam1-s-ask", "scam1-q-do", "scam1-end", "scam1-a-code",
  // lesson 2 (ai-scam-2.js)
  "scam2-hello", "scam2-video", "scam2-p-login", "scam2-p-ask", "scam2-p-look", "scam2-clues", "scam2-t-mouth", "scam2-t-eye", "scam2-t-hand", "scam2-t-edge", "scam2-try", "scam2-q-flaw", "scam2-real", "scam2-s-stop", "scam2-s-check", "scam2-s-ask", "scam2-q-do", "scam2-end", "scam2-a-flaws",
  // lesson 3 (ai-scam-3.js)
  "scam3-hello", "scam3-ad", "scam3-p-pay", "scam3-p-adult", "scam3-p-app", "scam3-url", "scam3-t-cheap", "scam3-t-count", "scam3-t-url", "scam3-try", "scam3-q-sign", "scam3-app", "scam3-s-stop", "scam3-s-check", "scam3-s-ask", "scam3-q-do", "scam3-end", "scam3-a-cheap",
  // lesson 4 (ai-scam-4.js)
  "scam4-hello", "scam4-rank", "scam4-p-pay", "scam4-p-block", "scam4-p-friend", "scam4-more", "scam4-t-sure", "scam4-t-first", "scam4-t-key", "scam4-try", "scam4-q-code", "scam4-team", "scam4-s-stop", "scam4-s-check", "scam4-s-ask", "scam4-q-ten", "scam4-end", "scam4-a-key",
  // lesson 5 (ai-scam-5.js)
  "scam5-hello", "scam5-call", "scam5-p-stop", "scam5-p-office", "scam5-p-hand", "scam5-rescue", "scam5-t-rush", "scam5-t-money", "scam5-t-lucky", "scam5-t-secret", "scam5-try", "scam5-q-call", "scam5-real", "scam5-s-stop", "scam5-s-check", "scam5-s-ask", "scam5-q-gran", "scam5-end", "scam5-a-teach",
];
// The hz-* scenes (public/autoclass-scenes/hanzi-story.js) of the Chinese-writing storytelling lesson, live player only as well.
export const HANZI_STORY_STAGE_SCENES = ["hz-jessica-card", "hz-stroke-order", "hz-ryan-race", "hz-xiu-tree", "hz-ming-sun-moon", "hz-jia-home", "hz-card-done",
  "hz-t-heng-shu", "hz-t-pie-na", "hz-t-top-down", "hz-t-left-right", "hz-t-middle", "hz-t-close", "hz-t-ming", "hz-t-xiu", "hz-t-kan", "hz-t-jia", "hz-t-zi", "hz-t-xue",
  "hz-e-peng", "hz-e-you", "hz-e-wo", "hz-e-xin", "hz-a-hello", "hz-a-name",
  "hz-q-heng", "hz-q-pie", "hz-q-close", "hz-q-xiu", "hz-q-jia", "hz-q-hao"];
// The gita-* scenes (public/autoclass-scenes/gita-story.js) of Little Gita, Episode 1, live player only as well.
export const GITA_STORY_STAGE_SCENES = ["gita-race-news", "gita-bridge", "gita-gate", "gita-verse-light", "gita-effort", "gita-lamp"];
// The p1-* scenes (public/autoclass-scenes/hanzi-p1.js) of the primary Chinese character course, live player only as well.
export const HANZI_P1_STAGE_SCENES = ["p1-welcome", "p1-dan-shapes", "p1-ren-slim", "p1-wei-zhu", "p1-board-done", "p1-s-ren", "p1-s-da", "p1-s-tian", "p1-s-tai", "p1-j-ni", "p1-j-ta", "p1-j-men", "p1-j-ge", "p1-j-wei", "p1-j-zhu", "p1-w-daren", "p1-w-tiantian", "p1-w-taitai", "p1-w-nimen", "p1-w-tamen", "p1-w-geren", "p1-w-zuowei", "p1-w-juzhu", "p1-q-da", "p1-q-men", "p1-q-zhu", "p1-q-tai", "p1-q-ta", "p1-a-hello", "p1-a-say",
  // lesson 2 (hanzi-p1-2.js) and lesson 3 (hanzi-p1-3.js)
  "p1-2-machine", "p1-2-morning", "p1-2-spring", "p1-2-tonight", "p1-2-home", "p1-2-s-ri", "p1-2-s-yue", "p1-2-s-zao", "p1-2-s-nian", "p1-2-s-jin", "p1-2-j-ming", "p1-2-j-shi", "p1-2-j-wan", "p1-2-j-xing", "p1-2-j-chun", "p1-2-w-mingtian", "p1-2-w-zaoshang", "p1-2-w-wanshang", "p1-2-w-shijian", "p1-2-w-xingxing", "p1-2-w-chuntian", "p1-2-w-jintian", "p1-2-w-jinnian", "p1-2-q-wan", "p1-2-q-ming", "p1-2-q-xing", "p1-2-a-hello", "p1-2-a-say",
  "p1-3-hill", "p1-3-run", "p1-3-river", "p1-3-beach", "p1-3-waves", "p1-3-s-shui", "p1-3-s-yu", "p1-3-s-liu", "p1-3-j-bing", "p1-3-j-zhi", "p1-3-j-han", "p1-3-j-he", "p1-3-j-hai", "p1-3-j-yang", "p1-3-j-lang", "p1-3-w-heliu", "p1-3-w-liushui", "p1-3-w-haiyang", "p1-3-w-hailang", "p1-3-w-yushui", "p1-3-w-guozhi", "p1-3-w-hanshui", "p1-3-w-bingshui", "p1-3-q-han", "p1-3-q-hai", "p1-3-q-yu", "p1-3-a-hello", "p1-3-a-say",
  // lesson 4 (hanzi-p1-4.js)
  "p1-4-map", "p1-4-fork", "p1-4-meadow", "p1-4-school", "p1-4-grow", "p1-4-s-mu", "p1-4-s-guo", "p1-4-j-lin", "p1-4-j-shu", "p1-4-j-cun", "p1-4-j-zhi", "p1-4-j-xiao", "p1-4-j-hua", "p1-4-j-cao", "p1-4-j-ye", "p1-4-w-shulin", "p1-4-w-shuzhi", "p1-4-w-shuye", "p1-4-w-huacao", "p1-4-w-guoshu", "p1-4-w-caodi", "p1-4-w-cunzi", "p1-4-w-xuexiao", "p1-4-q-zhi", "p1-4-q-hua", "p1-4-q-ye", "p1-4-a-hello", "p1-4-a-say",
  // lesson 5 (hanzi-p1-5.js)
  "p1-5-stage", "p1-5-call", "p1-5-snack", "p1-5-boxes", "p1-5-back", "p1-5-encore", "p1-5-s-kou", "p1-5-s-shou", "p1-5-j-wen", "p1-5-j-jiao", "p1-5-j-chang", "p1-5-j-chi", "p1-5-j-he", "p1-5-j-da", "p1-5-j-pai", "p1-5-j-zhao", "p1-5-w-menkou", "p1-5-w-changge", "p1-5-w-heshui", "p1-5-w-chifan", "p1-5-w-dakai", "p1-5-w-zhaodao", "p1-5-w-dajiao", "p1-5-w-paishou", "p1-5-q-he", "p1-5-q-da", "p1-5-q-pai", "p1-5-a-hello", "p1-5-a-say"];
// The run-* scenes (public/autoclass-scenes/run-trivia-1.js to run-trivia-5.js) of the running trivia course, live player only as well.
export const RUN_TRIVIA_STAGE_SCENES = ["run-hello", "run-photo", "run-guess", "run-slowmo", "run-try", "run-step", "run-push", "run-air", "run-frames", "run-poster",
  // lesson 2 (run-trivia-2.js)
  "run2-hello", "run2-wobble", "run2-guess", "run2-test", "run2-try", "run2-legs", "run2-arms", "run2-straight", "run2-pick", "run2-parade",
  // lesson 3 (run-trivia-3.js)
  "run3-hello", "run3-false", "run3-guess", "run3-timeline", "run3-try", "run3-far", "run3-late", "run3-same", "run3-lanes", "run3-final",
  // lesson 4 (run-trivia-4.js)
  "run4-hello", "run4-off", "run4-guess", "run4-years", "run4-try", "run4-hot", "run4-sweaty", "run4-pony", "run4-drops", "run4-together",
  // lesson 5 (run-trivia-5.js)
  "run5-hello", "run5-reel", "run5-guess", "run5-route", "run5-try", "run5-start", "run5-finish", "run5-measure", "run5-places", "run5-last"];
// The wp-* scenes (public/autoclass-scenes/workplace-story.js) of the lessons for adult learners, live player only as well.
export const WORKPLACE_STAGE_SCENES = ["wp-short-answer", "wp-build-answer", "wp-change-of-plan"];
export const STAGE_SCENES = ["elephant-jump", "octopus-hearts", "seahorse-dad", "butterfly-flutter", "home-nest", "home-hive", "home-river", "home-burrow", "home-cave", "home-pond", ...XMAS_STAGE_SCENES, ...SCI_STAGE_SCENES, ...SCI_STORY_STAGE_SCENES, ...LAB_STAGE_SCENES, ...JP_STAGE_SCENES, ...XM_STAGE_SCENES, ...KIDS_TRIVIA_STAGE_SCENES, ...MONEY_STAGE_SCENES, ...MACHINE_STAGE_SCENES, ...AI_SCAM_STAGE_SCENES, ...HANZI_STORY_STAGE_SCENES, ...GITA_STORY_STAGE_SCENES, ...HANZI_P1_STAGE_SCENES, ...RUN_TRIVIA_STAGE_SCENES, ...WORKPLACE_STAGE_SCENES];
// The animals of the home-* scenes, which the closing rows can show as small drawn icons (`scene:nest`, ...).
const HOME_ICONS = ["nest", "hive", "river", "burrow", "cave", "pond"];
// The small moving icons of 「Jessica 學寫字」 (public/autoclass-scenes/hanzi-story.js), for its opening tiles and closing rows.
export const HANZI_ICONS = ["hz-card", "hz-write", "hz-xiu", "hz-ming", "hz-close", "hz-jia"];
// The same for the primary Chinese character course (public/autoclass-scenes/hanzi-p1.js).
export const HANZI_P1_ICONS = ["p1-ren", "p1-tian", "p1-ta", "p1-wei", "p1-ri", "p1-ming", "p1-shi", "p1-jin", "p1-shui", "p1-he", "p1-hai", "p1-yu", "p1-mu", "p1-lin", "p1-cun", "p1-hua", "p1-kou", "p1-shou", "p1-chang", "p1-pai"];
// The same for the running trivia course (public/autoclass-scenes/run-trivia-1.js to run-trivia-5.js).
export const RUN_TRIVIA_ICONS = ["run-walk", "run-fly", "run-bounce", "run-slow", "run2-swing", "run2-up", "run2-twist", "run2-pine", "run3-line", "run3-ear", "run3-speaker", "run3-robot", "run4-horse", "run4-medal", "run4-sweat", "run4-water", "run5-film", "run5-castle", "run5-ruler", "run5-cup"];
// The same for the AI scam course (public/autoclass-scenes/ai-scam-1.js to ai-scam-5.js).
export const AI_SCAM_ICONS = ["scam1-ring", "scam1-bobo", "scam1-hand", "scam1-lock", "scam2-film", "scam2-six", "scam2-loupe", "scam2-pocket", "scam3-plane", "scam3-count", "scam3-fox", "scam3-app", "scam4-cat", "scam4-robot", "scam4-key", "scam4-team", "scam5-call", "scam5-phone", "scam5-steps", "scam5-medal"];
// The same for the science lessons (public/autoclass-scenes/sci-1.js to sci-5.js).
export const SCI_STORY_ICONS = ["sci1-otter", "sci1-hands", "sci1-rock", "sci1-kelp", "sci2-banana", "sci2-strawberry", "sci2-tomato", "sci2-plant", "sci3-bolt", "sci3-boom", "sci3-count", "sci3-house", "sci3-sun", "sci4-venus", "sci4-west", "sci4-hot", "sci4-twin", "sci4-day", "sci5-ruler", "sci5-disc", "sci5-astro", "sci5-bone", "sci5-moon"];
// The same for the machine lessons (public/autoclass-scenes/lab-1.js to lab-4.js and wash.js).
export const LAB_ICONS = ["lab1-claw", "lab1-token", "lab1-coil", "lab1-parrot", "lab1-box", "lab1-winch", "lab2-can", "lab2-coin", "lab2-spring", "lab2-beam", "lab2-ryan", "lab3-fridge", "lab3-heart", "lab3-truck", "lab3-thermo", "lab3-soup", "lab4-rice", "lab4-wave", "lab4-drop", "lab4-disc", "lab4-ding", "wash-river", "wash-old", "wash-drum", "wash-button", "drum-shirt", "drum-motor", "drum-belt", "drum-tub"];
// The same for 廣東話學日文 (public/autoclass-scenes/jp-2.js, jp-4.js, jp-5.js).
export const JP_ICONS = ["jp2-one", "jp2-two", "jp2-three", "jp2-ten", "jp2-yen", "jp4-sushi", "jp4-ramen", "jp4-tea", "jp4-rice", "jp5-station", "jp5-train", "jp5-plane", "jp5-hotel", "jp5-compass"];
// The same for the Christmas lessons (public/autoclass-scenes/xmas-story.js).
export const XM_ICONS = ["xm-bag", "xm-deer", "xm-snow", "xm-bells", "xm-hat", "xm-mittens", "xm-dog"];
const ICONS = [...HOME_ICONS, ...XM_ICONS, ...JP_ICONS, ...LAB_ICONS, ...SCI_STORY_ICONS, ...AI_SCAM_ICONS, ...HANZI_ICONS, ...HANZI_P1_ICONS, ...RUN_TRIVIA_ICONS];
export const ACTOR_MOTIONS = ["none", "bob", "sway", "cheer", "hop", "stomp"];
const PICTURE_NAME = /\.(?:jpg|jpeg|png|webp)$/;
function stageOf(path, input, v, fail) {
  const stage = v.object(path, input);
  if (!stage) return null;
  // `scene` names a hand-drawn animated scene built into the renderer; otherwise the stage is made of `actors`.
  const scene = stage.scene ?? "";
  if (scene && !STAGE_SCENES.includes(scene)) fail(`${path}.scene`, `One of: ${STAGE_SCENES.join(", ")}.`);
  const out = {
    ...(scene ? { scene } : {}),
    actors: scene && stage.actors == null ? [] : v.list(`${path}.actors`, stage.actors, {
      min: scene ? 0 : 1,
      max: 6,
      item: (p, actor) => {
        if (!v.object(p, actor)) return null;
        const num = (key, min, max, fallback) => {
          const value = actor[key] ?? fallback;
          return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max ? value : fail(`${p}.${key}`, `A number from ${min} to ${max}.`);
        };
        const motion = actor.motion ?? "none";
        if (!ACTOR_MOTIONS.includes(motion)) fail(`${p}.motion`, `One of: ${ACTOR_MOTIONS.join(", ")}.`);
        return {
          image: mediaUrl(`${p}.image`, actor.image, PICTURE_NAME, "a picture (.jpg, .png, .webp)", fail),
          x: num("x", -200, STAGE_W + 200),
          y: num("y", 0, STAGE_H + 200),
          w: num("w", 40, STAGE_W),
          motion,
          // Seconds after the card comes in that the motion starts (default: as the big word lands).
          ...(actor.at != null ? { at: num("at", 0, 30) } : {}),
          ...(actor.flip === true ? { flip: true } : {}),
        };
      },
    }),
  };
  if (stage.background != null && stage.background !== "") out.background = mediaUrl(`${path}.background`, stage.background, PICTURE_NAME, "a picture (.jpg, .png, .webp)", fail);
  return out;
}

// A short language code ("en", "ja", "zh"); the pronunciation marking covers the ones in worker/ai.js.
function languageOf(path, value, fail) {
  if (typeof value === "string" && /^[a-z]{2,3}$/.test(value)) return value;
  return fail(path, 'A language code such as "en", "ja" or "zh".');
}

// "/uploads/autoclass/_media/<name>" of the right kind, or a failure.
function mediaUrl(path, value, kind, label, fail) {
  const name = typeof value === "string" && value.startsWith(`${MEDIA_FOLDER}/`) ? value.slice(MEDIA_FOLDER.length + 1) : "";
  if (!MEDIA_NAME.test(name) || !kind.test(name)) return fail(path, `${MEDIA_FOLDER}/<name>, ${label}.`);
  return value;
}

const SOUND = { kind: SOUND_NAME, label: "a sound file (.mp3, .m4a)", max: MAX_CLIP_SECONDS };
const VIDEO = { kind: VIDEO_NAME, label: "a video (.mp4)", max: MAX_REVEAL_VIDEO_SECONDS };

// A piece of a sound or video file: { src, from (seconds into the file), seconds (how long it plays) }.
function clipOf(path, input, v, fail, type = SOUND) {
  const clip = v.object(path, input);
  if (!clip) return null;
  const from = clip.from ?? 0;
  if (typeof from !== "number" || !Number.isFinite(from) || from < 0 || from > 3600) fail(`${path}.from`, "Seconds into the file, from 0 to 3600.");
  const seconds = clip.seconds ?? 15;
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 2 || seconds > type.max) {
    fail(`${path}.seconds`, `How long it plays: 2 to ${type.max} seconds.`);
  }
  return {
    src: mediaUrl(`${path}.src`, clip.src, type.kind, type.label, fail),
    from,
    seconds,
  };
}

function outroOf(input, v, fail) {
  const outro = v.object("outro", input);
  if (!outro) return null;
  return {
    // Each row is [emoji, word, link, highlighted word], e.g. ["🐦", "bird", "lives in a", "nest"],
    // with an optional fifth part: a picture in MEDIA_FOLDER shown in place of the emoji.
    rows: v.list("outro.rows", outro.rows, {
      min: 1,
      max: 6,
      item: (p, row) => {
        if (!Array.isArray(row) || (row.length !== 4 && row.length !== 5)) {
          return fail(p, "Four parts: emoji, word, link, highlighted word (and a picture, if you like).") || null;
        }
        const parts = [v.text(`${p}[0]`, row[0], 16), v.text(`${p}[1]`, row[1], 30), v.text(`${p}[2]`, row[2], 30, { optional: true }), v.text(`${p}[3]`, row[3], 30)];
        if (row.length === 5 && row[4] != null && row[4] !== "") {
          if (/^scene:/.test(String(row[4]))) {
            const kind = String(row[4]).slice(6);
            parts.push(ICONS.includes(kind) ? row[4] : fail(`${p}[4]`, `scene:<one of ${ICONS.join(", ")}>.`));
          } else parts.push(mediaUrl(`${p}[4]`, row[4], IMAGE_NAME, "a picture (.jpg, .png, .webp) or scene:<animal>", fail));
        }
        return parts;
      },
    }),
    say: v.line("outro.say", outro.say),
    bye: v.text("outro.bye", outro.bye, 80),
    // Optional sticker stamped on the closing screen, e.g. "冷知識卡 第 1 張".
    ...(outro.badge != null && outro.badge !== "" ? { badge: v.text("outro.badge", outro.badge, 30) } : {}),
  };
}

// The last page, after the recap: the matching lesson in the Lango app, as a QR code on the big screen and a button on
// the phones. { url, title, say, note?, steps? }: `title` is the lesson's name in the app, `note` one short line under
// it, `steps` up to three short things to do there. Left out, the class ends on the recap as before.
function practiceOf(input, v, fail) {
  if (input == null) return {};
  const practice = v.object("practice", input);
  if (!practice) return {};
  const url = practiceLink(practice.url);
  if (!url) fail("practice.url", "An https link to the practice on lango.ai (or the open IELTS demo).");
  return {
    practice: {
      url,
      title: v.text("practice.title", practice.title, 60),
      ...(practice.note ? { note: v.text("practice.note", practice.note, 80) } : {}),
      ...(practice.steps == null ? {} : { steps: v.list("practice.steps", practice.steps, { min: 1, max: 3, item: (p, step) => v.text(p, step, 48) }) }),
      say: v.line("practice.say", practice.say),
    },
  };
}

function banksOf(input, path, defaults, v, fail) {
  const banks = structuredClone(defaults);
  if (input == null) return banks;
  if (typeof input !== "object" || Array.isArray(input)) return fail(path, "Must be an object of banks.") || banks;
  for (const [name, lines] of Object.entries(input)) {
    if (!ANALYSIS_BANKS.includes(name)) {
      fail(`${path}.${name}`, `Unknown bank. Use: ${ANALYSIS_BANKS.join(", ")}.`);
      continue;
    }
    banks[name] = v.list(`${path}.${name}`, lines, { min: 1, max: 8, item: v.line });
  }
  return banks;
}

function tutorOf(input, script, v, fail) {
  const tutor = input ?? {};
  if (typeof tutor !== "object" || Array.isArray(tutor)) return fail("tutor", "Must be an object.") || null;
  const lang = (key, fallback) => {
    if (tutor[key] == null) return fallback;
    if (typeof tutor[key] === "string" && /^[a-z]{2,3}$/.test(tutor[key])) return tutor[key];
    return fail(`tutor.${key}`, 'A language code such as "en", "yue" or "zh".');
  };
  const out = {
    enabled: tutor.enabled !== false,
    maxAnswers: v.int("tutor.maxAnswers", tutor.maxAnswers, { min: 0, max: 10, fallback: 3 }),
    // Several places running this lesson live at once (worker/group.js): how many answers the whole
    // group may start in a minute (its cost), and how many other places' answers one place watches.
    groupRate: v.int("tutor.groupRate", tutor.groupRate, { min: 1, max: 60, fallback: 10 }),
    watchMax: v.int("tutor.watchMax", tutor.watchMax, { min: 0, max: 10, fallback: 3 }),
    language: lang("language", "en"),
    sttLanguage: lang("sttLanguage", "en"),
    outline: v.text("tutor.outline", tutor.outline, 4000, { optional: true }),
    // Who the class is, for the raise-a-hand answers, e.g. "older adults in Hong Kong learning to
    // use AI". Empty: young children (worker/room-tutor.js tutorPrompt).
    audience: v.text("tutor.audience", tutor.audience, 200, { optional: true }),
    leadIns: tutor.leadIns == null ? [...DEFAULT_TUTOR_LEAD_INS] : v.list("tutor.leadIns", tutor.leadIns, { min: 1, max: 6, item: v.line }),
    leadOuts: tutor.leadOuts == null ? [...DEFAULT_TUTOR_LEAD_OUTS] : v.list("tutor.leadOuts", tutor.leadOuts, { min: 1, max: 6, item: v.line }),
  };
  if (!out.outline && script.title && script.scenes.every(Boolean)) out.outline = defaultOutline(script);
  return out;
}
