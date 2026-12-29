// Writing an autoclass lesson with a model (docs/autoclass-ai-studio-plan.md, step 1). Pure code: the
// prompts, the parsing and the check-and-retry loop. The Worker (worker/autoclass-ai.js) hands it the
// model call, so the tests can use a fake one.
//
// A lesson is written in three kinds of call, like Gamma: an OUTLINE (one line per scene, which the
// teacher edits), a FRAME (the title, intro and outro, the lesson's shell), then each SCENE on its own
// from its outline line. Every scene is checked with validateLessonScript and lessonWarnings, and the
// model is shown what is wrong and asked again, up to MAX_TRIES times.
import { BGM_MOODS, BGM_SILENT, VISUAL_STYLES, lessonWarnings, validateLessonScript } from "./autoclass-script.mjs";

export const MAX_TRIES = 3;
export const OUTLINE_KINDS = ["warmup", "teach", "speak", "quiz", "ask", "poll", "qa"];
export const MIN_LENGTH = 4;
export const MAX_LENGTH = 16;
export const DEFAULT_LENGTH = 8;
export const MAX_TOPIC = 500;
export const MAX_INSTRUCTION = 400;

// The scene plan the course rules ask for (docs/autoclass-lesson-rules.md): Tommy's shot and the
// music for each scene. The shots are scene.tommy, the music scene.bgm (a shared mood or silence).
export const SHOTS = ["full", "bust", "side", "off"];
export const MOODS = [...BGM_MOODS, BGM_SILENT];
const DEFAULT_SHOT = { warmup: "side", teach: "bust", speak: "off", quiz: "side", ask: "side", poll: "side", qa: "bust" };
const DEFAULT_MOOD = { warmup: "warm", teach: "warm", speak: BGM_SILENT, quiz: "playful", ask: "warm", poll: "playful", qa: "warm" };
const MAX_SAME_SHOT = 3;
export const MAX_MATERIAL = 12000;

// code: voice.language; tutor: the tutor and speech-recognition language of the lesson.
export const AI_LANGUAGES = {
  "yue-HK": { tutor: "yue", name: "Cantonese", writing: "Write spoken Hong Kong Cantonese in traditional characters (嘅 咗 係 唔 啲 喺 嚟 咁 㗎 啦), the way people talk, never Mandarin or formal written Chinese." },
  "en-US": { tutor: "en", name: "English", writing: "Write plain, warm, short English." },
  "zh-CN": { tutor: "zh", name: "Mandarin", writing: "Write simplified Chinese (Mandarin), plain and spoken." },
  "ja-JP": { tutor: "ja", name: "Japanese", writing: "Write polite, plain Japanese (です・ます)." },
};

export function languageOf(code) {
  return AI_LANGUAGES[code] ? code : "en-US";
}

const RULES = `You write one lesson for "Uncle Tommy", a friendly teacher who teaches a live class of older learners (60 to 80 years old, Hong Kong). The class watches a big screen and answers on their phones.
House rules, always:
- Tommy speaks short, plain sentences with a playful, witty, slightly cheeky charm, never stiff or like a lecture.
- Speak to the class as grown-ups, with respect. Never call them children (小朋友). Never blame, mock or single anyone out for a mistake or for being silent.
- Every spoken line is a few short sentences. End each sentence with 。！？ or . ! ? Keep one sentence under 40 Chinese characters or 160 letters. Put ⏸ where Tommy should stop mid-sentence.
- Teach one small idea at a time. Use emoji as pictures. Facts must be true.
- Questions that have a right answer are quizzes. A question with no right answer (a memory, an opinion) is a sharing question.`;

// The shape of each scene, as the model needs to write it.
const SCENE_SHAPES = {
  warmup: `{"kind":"ask","warmup":true,"emoji":"👋","q":"What is your name?","ask":"Tommy asks everyone to say good morning and their name, out loud.","reveal":"Tommy thanks them warmly and says he heard some lovely voices.","seconds":20}`,
  teach: `{"kind":"teach","title":["short","words","of the card title"],"hl":1,"say":"Tommy introduces the card.","pairs":[{"emoji":"🍎","home":"a word or short phrase (30 characters at most)","sentence":"one example sentence (120 at most)","say":"What Tommy says about this one, 1 to 3 short sentences.","repeat":"optional: 'Say it with me: …' for a language lesson; leave this out for a plain explanation"}]}
  title: 1 to 8 short words, shown big (each at most 30 characters). hl: the index of the word to highlight, or -1. pairs: 1 to 4.`,
  speak: `{"kind":"speak","emoji":"🗣️","sentence":"the one sentence every student says out loud (160 characters at most)","ask":"Tommy asks them to tap the microphone and say it.","again":"Tommy's line after: say it together once more, and well done.","seconds":15}`,
  quiz: `{"kind":"quiz","q":"the question (160 characters at most)","options":["2 to 4 short options, each at most 40 characters"],"correct":0,"line":"the answer in one sentence (160 at most)","ask":"Tommy reads the question, then EACH option as its own sentence: 'A，… B，… C，…' (with a full stop after each), then asks them to answer on their phones.","reveal":"Tommy gives the answer and cheers the class.","timeLimit":20}
  correct is the index in options of the right one: vary it from quiz to quiz. A wrong option must be plausible but clearly wrong.`,
  ask: `{"kind":"ask","open":true,"emoji":"💭","q":"a sharing question with no right answer","ask":"Tommy asks it and invites everyone to answer out loud.","reveal":"Tommy thanks them and says he heard some lovely answers.","seconds":30}
  seconds is at least 20: older learners need time.`,
  poll: `{"kind":"poll","q":"a just-for-fun vote (160 at most)","options":["2 to 4 short options, each at most 40 characters, an emoji first"],"ask":"Tommy asks the class to vote on their phones; there is no wrong answer.","thanks":"Tommy thanks everyone.","seconds":20,"explain":[{"say":["1 to 3 short lines that teach something about THIS option, like a teaching card, not a comment on the vote"],"emoji":"🍜","win":"one short line for when this option gets the most votes"}]}
  explain has exactly one entry per option, in the same order.`,
  qa: `{"kind":"qa","title":"Q&A","say":"Tommy opens question time: anyone may tap the Ask Tommy button on their phone.","close":"Tommy thanks them and carries on.","seconds":60}`,
};

const FRAME_SHAPE = `{"title":"the lesson's title (120 characters at most)","intro":{"title":["1 to 5 short words"],"hl":1,"sub":"one short line","emojis":["up to 6 emoji"],"say":["1 to 4 lines: Tommy greets the class and says what today is about"]},"outro":{"rows":[["emoji","a word","a link word, or empty","the highlighted word"]],"say":"Tommy sums up and thanks the class.","bye":"a short goodbye"}}
  outro.rows: 1 to 6 rows, each exactly four strings, a recap of what was learned (each part at most 30 characters).`;

function languageBlock(code) {
  const lang = AI_LANGUAGES[languageOf(code)];
  const mandarin = languageOf(code) === "yue-HK" ? `\n- Any Mandarin word Tommy says inside this Cantonese lesson must be wrapped in <zh>…</zh>, for example 大家跟我講：<zh>你好</zh>！` : "";
  return `The lesson is in ${lang.name}. ${lang.writing} Everything Tommy says and everything shown is in ${lang.name}, except words the lesson teaches in another language.${mandarin}`;
}

function trim(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

// ── Prompts ───────────────────────────────────────────────────────────────────────────────────
export function outlineMessages({ topic, material, language, length = DEFAULT_LENGTH }) {
  const n = clampLength(length);
  const system = `${RULES}

${languageBlock(language)}

Plan the lesson as an outline: ${n} scenes in order. Each scene has a "kind" and a one-line plan.
Kinds: warmup (the opening hello: everyone says good morning and their name), teach (a teaching card with 1 to 4 examples), speak (everyone says one sentence out loud), quiz (a question with a right answer), ask (a sharing question, no right answer), poll (a just-for-fun vote), qa (question time).
Rules for the outline: the first scene is a warmup; the last is a qa; the rest mix teach with a quiz or a speak after each teaching card or two, and at most one poll and one ask. Do not repeat the same plan twice.
Also plan, like a camera crew and a sound designer, for every scene:
- "tommy": how Tommy is shown. full = full body (the warm-up, a big celebration, or acting something out); bust = a small bust in the corner (while a picture teaches); side = a larger bust beside the content (a short story, a tip or a question to the class); off = off screen (a recording turn, or when the whole frame is needed). Match the moment, and never the same shot for more than three scenes in a row.
- "bgm": the music mood for the scene, one of warm, playful, energy, boss, stand, silent. Teaching is calm (warm), a quiz or poll livelier (playful), and a recording turn is silent (a very soft bed, never no music).
Also pick "visualStyle", the look of the big screen, to suit the topic and the audience: chalkboard (reading, writing, words, school-like), storybook-watercolor (stories, children, gentle culture), retro-pixel (games, quizzes, tech for fun), editorial-news (news, work, current affairs, money), christmas (Christmas, winter holidays, festive lessons), paper-collage (crafts, daily life, food, finance), poster-vector (bold, simple, poster-like), or "" for the standard look when nothing fits clearly. Add "styleWhy": a few words saying why.
Also write "plan": two or three plain sentences for the teacher, covering the audience, the learning goal, the music direction and the look of the lesson.
Answer with JSON only: {"title":"the lesson title","plan":"…","visualStyle":"chalkboard","styleWhy":"…","items":[{"kind":"warmup","title":"short scene title","brief":"one sentence: what happens and what is taught","tommy":"side","bgm":"warm"}]}`;
  const user = [`Topic: ${trim(topic, MAX_TOPIC) || "(none given: choose something useful for older learners)"}`];
  const text = String(material || "").trim().slice(0, MAX_MATERIAL);
  if (text) user.push(`Teaching material to build the lesson from (use its facts, do not invent others):\n${text}`);
  return [
    { role: "system", content: system },
    { role: "user", content: user.join("\n\n") },
  ];
}

export function frameMessages({ title, outline, language, plan }) {
  const system = `${RULES}

${languageBlock(language)}

Write the opening and the closing of the lesson, and its title, as JSON only, in this shape:
${FRAME_SHAPE}`;
  return [
    { role: "system", content: system },
    { role: "user", content: `Lesson: ${trim(title, 120)}${planText(plan)}\nScenes in order:\n${outlineText(outline)}` },
  ];
}

export function sceneMessages({ title, outline, index, language, theme, plan, pictures }) {
  const item = outline[index];
  const shape = SCENE_SHAPES[item.kind];
  const system = `${RULES}

${languageBlock(language)}${theme === "elderly" ? "\nThe class is slower: give every open question at least 20 seconds." : ""}

Write ONE scene of the lesson, as one JSON object only (no list, no code fence), in this shape:
${shape}
Every spoken line (say, ask, reveal, again, close, thanks, line, repeat, intro) is what Tommy says out loud. Fill in every field with real content: never leave the descriptions in the shape.${pictures ? PICTURE_HINT : ""}`;
  const user = `Lesson: ${trim(title, 120)}${planText(plan)}\nAll the scenes, in order:\n${outlineText(outline, index)}\n\nWrite scene ${index + 1} now: ${item.kind}, "${item.title}": ${item.brief}`;
  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

function planText(plan) {
  const text = trim(plan, 600);
  return text ? `\nThe plan for this lesson: ${text}` : "";
}

// Asked for only when the library may be searched for pictures (worker/autoclass-ai.js).
const PICTURE_HINT = `
If a real picture would help the class see the idea (an object, an animal, a place), add "imageQuery": one to three plain English words to search a picture library for, such as "milk tea" or "tram". Put it on the quiz or the speak scene itself, or on the teach pair it belongs to. Leave it out when the emoji is enough.`;

function outlineText(outline, mark = -1) {
  return outline.map((item, i) => `${i + 1}. [${item.kind}] ${item.title}: ${item.brief}${i === mark ? "   <- write this one" : ""}`).join("\n");
}

// ── Reading what the model wrote ───────────────────────────────────────────────────────────────
// The first JSON object in a reply, even if it has a fence or a sentence around it.
export function parseJson(text) {
  const source = String(text || "");
  const start = source.indexOf("{");
  const end = source.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const value = JSON.parse(source.slice(start, end + 1));
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

export function clampLength(value) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(MAX_LENGTH, Math.max(MIN_LENGTH, n)) : DEFAULT_LENGTH;
}

// The outline, whether the model wrote it or the teacher edited it: known kinds only, a warm-up
// first and question time last, and no more than the longest lesson.
export function normalizeOutline(input, { language } = {}) {
  const yue = languageOf(language) === "yue-HK";
  const raw = Array.isArray(input) ? input : [];
  const items = raw
    .filter((item) => item && OUTLINE_KINDS.includes(item.kind))
    .map((item) => ({
      kind: item.kind,
      title: trim(item.title, 60) || item.kind,
      brief: trim(item.brief, 240) || trim(item.title, 60) || item.kind,
      tommy: SHOTS.includes(item.tommy) ? item.tommy : "",
      bgm: MOODS.includes(item.bgm) ? item.bgm : "",
    }));
  const warmup = items.findIndex((item) => item.kind === "warmup");
  if (warmup > 0) items.unshift(...items.splice(warmup, 1));
  if (warmup < 0) items.unshift({ kind: "warmup", title: yue ? "打個招呼" : "Say hello", brief: yue ? "大家講聲早晨，講個名。" : "Everyone says good morning and their name.", tommy: "", bgm: "" });
  const qa = items.findIndex((item) => item.kind === "qa");
  if (qa >= 0 && qa !== items.length - 1) items.push(...items.splice(qa, 1));
  if (qa < 0) items.push({ kind: "qa", title: yue ? "問答時間" : "Question time", brief: yue ? "學員可以問 Tommy 問題。" : "Anyone may ask Tommy a question.", tommy: "", bgm: "" });
  return planShots(items.slice(0, MAX_LENGTH + 2));
}

// Fills in a shot and a mood for every scene that has none, and never lets one shot run for more than
// three scenes: the fourth changes (the rule is checked again by lessonWarnings).
export function planShots(items) {
  let run = 0;
  let last = "";
  return items.map((item) => {
    let tommy = item.tommy || DEFAULT_SHOT[item.kind] || "bust";
    if (tommy === last && run >= MAX_SAME_SHOT) tommy = tommy === "bust" ? "side" : "bust";
    run = tommy === last ? run + 1 : 1;
    last = tommy;
    return { ...item, tommy, bgm: item.bgm || DEFAULT_MOOD[item.kind] || "warm" };
  });
}

// ── Checking one scene ───────────────────────────────────────────────────────────────────────
const PLACEHOLDER_TEACH = { kind: "teach", title: ["x"], say: "x", pairs: [{ emoji: "⭐", home: "x", sentence: "x", say: "x" }] };

// A scene alone cannot be validated (a lesson has an intro, an outro and not only polls), so it goes
// into a stand-in lesson, and only what is said about the scene itself comes back.
export function checkScene(scene, { language, theme } = {}) {
  const code = languageOf(language);
  const standIn = {
    version: 1,
    id: "scene-check",
    title: "x",
    ...(theme ? { theme } : {}),
    voice: { language: code },
    tutor: { language: AI_LANGUAGES[code].tutor, sttLanguage: AI_LANGUAGES[code].tutor },
    intro: { title: ["x"], say: ["x"] },
    scenes: [scene, PLACEHOLDER_TEACH],
    outro: { rows: [["⭐", "x", "", "x"]], say: "x", bye: "x" },
  };
  const checked = validateLessonScript(standIn);
  const errors = checked.errors.filter((e) => e.path.startsWith("scenes[0]")).map((e) => `${e.path.replace("scenes[0]", "scene").replace(/^scene\./, "")}: ${e.message}`);
  if (errors.length || !checked.ok) {
    return { ok: false, errors: errors.length ? errors : checked.errors.map((e) => `${e.path || "lesson"}: ${e.message}`), warnings: [], scene: null };
  }
  const warnings = lessonWarnings(checked.script).filter((w) => !w.startsWith("Start with a warm-up") && !w.includes("scenes[1]"));
  return { ok: true, errors: [], warnings, scene: checked.script.scenes[0] };
}

// What the scene must be for its outline line: the kind, and the flags that make it a warm-up or a
// sharing question.
function matchesKind(scene, kind) {
  if (kind === "warmup") return scene.kind === "ask" && scene.warmup === true;
  if (kind === "ask") return scene.kind === "ask" && scene.open === true;
  return scene.kind === kind;
}

// What a scene is, in the outline's words: a warm-up and a sharing question are both `ask` scenes.
function kindOf(scene) {
  if (scene.kind === "ask") return scene.warmup === true ? "warmup" : scene.open === true ? "ask" : "ask-marked";
  return scene.kind;
}

// Asks the model until `parsed` passes the lesson check, up to MAX_TRIES times, showing it what was
// wrong each time. `prepare(parsed)` may change the object before it is checked; `accepts(scene)` says whether it
// is the scene that was asked for, and `kind` names it for the model. → { ok, scene, warnings, tries, parsed } or { ok: false, errors, tries }.
async function askForScene(complete, messages, { language, theme, kind, accepts, prepare }) {
  let last = { errors: ["The model wrote nothing usable."], warnings: [] };
  for (let tries = 1; tries <= MAX_TRIES; tries++) {
    const text = await complete(messages, 3000);
    const parsed = parseJson(text);
    let problems;
    if (!parsed) problems = ["That was not one JSON object. Answer with the JSON object only."];
    else {
      const asked = structuredClone(parsed);
      prepare?.(parsed);
      const checked = checkScene(parsed, { language, theme });
      if (checked.ok && !accepts(checked.scene)) {
        problems = [`The scene must be a ${kind === "warmup" ? "warm-up (kind ask, warmup true)" : kind === "ask" ? "sharing question (kind ask, open true)" : kind}.`];
      } else if (checked.ok) {
        last = { ...checked, parsed: asked };
        if (!checked.warnings.length || tries === MAX_TRIES) return { ...last, tries };
        problems = checked.warnings;
      } else {
        last = checked;
        problems = checked.errors;
      }
    }
    messages.push({ role: "assistant", content: String(text || "") }, { role: "user", content: `Fix these and answer with the whole corrected JSON object only:\n- ${problems.join("\n- ")}` });
  }
  return last.scene ? { ...last, tries: MAX_TRIES } : { ok: false, errors: last.errors, tries: MAX_TRIES };
}

// The picture searches the model asked for: [{ path, query }], where path is the scene field the picture goes into.
export function pictureWants(parsed) {
  const want = (path, query) => {
    const text = trim(query, 60);
    return text ? [{ path, query: text }] : [];
  };
  if (parsed.kind === "teach" && Array.isArray(parsed.pairs)) return parsed.pairs.flatMap((pair, i) => want(`pairs.${i}.image`, pair?.imageQuery));
  if (parsed.kind === "quiz" || parsed.kind === "speak") return want("image", parsed.imageQuery);
  return [];
}

// One scene from its outline line → { ok, scene, warnings, tries, wants } (wants: see pictureWants).
// The outline's shot and music go on the scene as they were planned.
export async function generateScene(complete, args) {
  const { outline, index, language, theme } = args;
  const item = outline[index];
  if (!item) return { ok: false, errors: ["No such scene in the outline."], tries: 0 };
  const made = await askForScene(complete, sceneMessages(args), {
    language,
    theme,
    kind: item.kind,
    accepts: (scene) => matchesKind(scene, item.kind),
    prepare(parsed) {
      if (item.tommy) parsed.tommy = item.tommy;
      if (item.bgm) parsed.bgm = item.bgm;
    },
  });
  if (!made.ok) return made;
  return { ok: true, scene: made.scene, warnings: made.warnings, tries: made.tries, wants: args.pictures ? pictureWants(made.parsed) : [] };
}

// A scene the teacher asked to change ("shorter", "make the quiz easier", "add a fourth option").
// The scene keeps its kind, its shot, its music and its pictures unless the instruction says otherwise.
export function reviseMessages({ title, scene, instruction, language, theme }) {
  const kind = kindOf(scene) === "ask-marked" ? "ask" : kindOf(scene);
  const shape = SCENE_SHAPES[kind] || "";
  const system = `${RULES}

${languageBlock(language)}${theme === "elderly" ? "\nThe class is slower: give every open question at least 20 seconds." : ""}

You change ONE scene of a lesson as the teacher asks. Keep everything the teacher did not mention, including fields not shown in the shape below (image, tommy, bgm). Answer with the whole changed scene as one JSON object only (no list, no code fence). The scene's shape:
${shape}`;
  const user = `Lesson: ${trim(title, 120)}\nThe scene now:\n${JSON.stringify(scene)}\n\nThe teacher asks: ${trim(instruction, MAX_INSTRUCTION)}`;
  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

export async function reviseScene(complete, args) {
  const kind = kindOf(args.scene) === "ask-marked" ? "ask" : kindOf(args.scene);
  if (!SCENE_SHAPES[kind]) return { ok: false, errors: ["This kind of scene cannot be changed with AI yet."], tries: 0 };
  if (!trim(args.instruction, MAX_INSTRUCTION)) return { ok: false, errors: ["Say what to change."], tries: 0 };
  // A marked question the teacher turns into a sharing question (or back) is still an ask.
  const made = await askForScene(complete, reviseMessages(args), { language: args.language, theme: args.theme, kind, accepts: (scene) => scene.kind === args.scene.kind });
  return made.ok ? { ok: true, scene: made.scene, warnings: made.warnings, tries: made.tries } : made;
}

// ── The lesson's shell ───────────────────────────────────────────────────────────────────────
// Title, intro and outro from the model, around no scenes yet: { ok, shell } where shell is a script
// with scenes: [] for the studio to fill in. The intro and outro are checked inside a stand-in lesson.
export function visualStyleOf(value) {
  const id = String(value || "").trim();
  return VISUAL_STYLES.includes(id) ? id : "";
}

export async function generateShell(complete, { id, title, outline, language, theme, plan, visualStyle }) {
  const code = languageOf(language);
  const tutor = AI_LANGUAGES[code].tutor;
  const messages = frameMessages({ title, outline, language: code, plan });
  let errors = ["The model wrote nothing usable."];
  for (let tries = 1; tries <= MAX_TRIES; tries++) {
    const text = await complete(messages, 1800);
    const parsed = parseJson(text);
    let problems;
    if (!parsed) problems = ["That was not one JSON object. Answer with the JSON object only."];
    else {
      const lessonTitle = trim(parsed.title, 120) || trim(title, 120);
      const shell = {
        version: 1,
        id,
        title: lessonTitle,
        ...(theme ? { theme } : {}),
        ...(visualStyleOf(visualStyle) ? { visualStyle: visualStyleOf(visualStyle) } : {}),
        eyebrow: `Lango · ${lessonTitle}`.slice(0, 120),
        voice: { language: code },
        tutor: { language: tutor, sttLanguage: tutor },
        intro: parsed.intro,
        scenes: [],
        outro: parsed.outro,
      };
      const checked = validateLessonScript({ ...shell, scenes: [PLACEHOLDER_TEACH] });
      const own = checked.errors.filter((e) => e.path === "title" || e.path.startsWith("intro") || e.path.startsWith("outro"));
      if (!own.length) {
        const kept = checked.script;
        return { ok: true, shell: { ...shell, intro: kept.intro, outro: kept.outro } };
      }
      problems = own.map((e) => `${e.path}: ${e.message}`);
      errors = problems;
    }
    messages.push({ role: "assistant", content: String(text || "") }, { role: "user", content: `Fix these and answer with the whole corrected JSON object only:\n- ${problems.join("\n- ")}` });
  }
  return { ok: false, errors };
}

// The outline from the model: { ok, title, items }.
export async function generateOutline(complete, { topic, material, language, length }) {
  const messages = outlineMessages({ topic, material, language, length });
  for (let tries = 1; tries <= MAX_TRIES; tries++) {
    const parsed = parseJson(await complete(messages, 2200));
    const items = normalizeOutline(parsed?.items, { language });
    if (parsed && items.length >= 3) return { ok: true, title: trim(parsed.title, 120) || trim(topic, 120) || "New lesson", plan: trim(parsed.plan, 600), visualStyle: visualStyleOf(parsed.visualStyle), styleWhy: trim(parsed.styleWhy, 120), items };
    messages.push(
      { role: "assistant", content: JSON.stringify(parsed || {}) },
      { role: "user", content: 'Answer with JSON only: {"title":"…","items":[{"kind":"…","title":"…","brief":"…"}]} with at least 4 items.' }
    );
  }
  return { ok: false };
}
