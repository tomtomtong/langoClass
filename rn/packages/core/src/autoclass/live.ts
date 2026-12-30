// A lesson played straight from its script (GET /api/autoclass/lessons/<id>/live), the way
// public/autoclass-live.js plays it on the web page: no video. The script becomes a lesson with
// cues, as a rendered one has, plus a timeline of beats (what the stage shows, what Tommy says) that
// a "virtual video" walks through. The timeline has the same shape as a video's: each scene takes
// SCENE units of time; a question pauses at its cue's `at`, plays on from `resumeAt` into the reveal
// and holds at `result.at` for the results page; a poll's teaching scenes sit between its `at` and
// `resumeAt`. So the host's question, poll, results and tutor code runs unchanged: "say it with me"
// (speak) and spelling races (spell) pause at their cue like a question, fun facts (fact) just play.
import type { Cue, Lesson } from "./lesson.ts";
import type { Line } from "./analysis.ts";
import { sceneMood } from "./look.ts";
import { clipCast, interviewAudio, type CastShot } from "./adult.ts";
import { LECTURE_QA_ANSWERS, lectureScenes } from "./lecture.ts";
import { soloScenes } from "./solo.ts";

export const SCENE = 100;
// Lessons whose drawn teaching cards and quiz pictures fill the screen (BIG_ART_LESSONS in public/autoclass-live.js).
// Their pictures carry the character being taught, and Tommy is only a voice on them.
export const bigArt = (lessonId: string) => /^hanzi-p1-/.test(lessonId);
const LETTERS = ["A", "B", "C", "D"];

// A line's recording: one `url`, or `parts` for a line in several voices (<zh>…</zh>), said in turn.
export type LiveVoice = { key?: string; url?: string; cached?: boolean; parts?: { key?: string; url: string; cached?: boolean }[] };
// A line Tommy says in chunks (the server cuts it after each sentence, question and option), each
// chunk's recording under `voices`, with the pause in ms after it. A line not in `chunks` is one chunk.
// In a scene of several characters each chunk is one turn: `speaker`, and the text starts with "[speaker] ".
export type LiveChunk = { text: string; pause: number; speaker?: string };
export type LivePayload = { id: string; script: any; voices?: Record<string, LiveVoice>; chunks?: Record<string, LiveChunk[]>; tommyVideo?: string | null };

export type LiveStep = { chip: string; tone: string; name: string; emoji: string; think: string; def: string; quote: string; shown: number };
// "Say it with me" under a teaching pair: `lead` then the word in bold (or the chant alone).
export type LiveSayWith = { lead: string; word: string; end: string };
// A song or sound quiz: "wait" while Tommy says his `intro`, "playing" while the class listens, then "done" (the
// question shows). `cast` are the people talking, in a lesson that draws them; otherwise a record plays.
export type LiveClipView = { src: string; step: "wait" | "playing" | "done"; hint: string; cast: CastShot[] };
export type LiveView =
  | { kind: "intro"; eyebrow: string; title: string[]; hl: number; sub: string; tiles: string[] }
  | { kind: "teach"; tag: string; title: string[]; hl: number; dots: number; active: number; pair: { media: string; scene?: string; big: string; home: string; sentence: string } | null; sayWith?: LiveSayWith; big?: boolean }
  | { kind: "build"; title: string[]; hl: number; steps: LiveStep[]; now: number; sayWith?: LiveSayWith }
  | { kind: "speak"; tag: string; emoji: string; scene?: string; image?: string; words: string[]; hint: string; answering: boolean; lit: boolean; done: string }
  | { kind: "spell"; tag: string; hint: string; words: { emoji: string; word: string }[]; answering: boolean; revealed: boolean }
  | { kind: "appliance"; tag: string; hint: string; figure: string; inside: boolean; title: string; query?: string; tourFocus?: string[]; answering: boolean; revealed: boolean }
  | {
      kind: "fact";
      badge: string;
      media: string;
      // a hand-drawn animated scene (public/autoclass-scene-frame.html), drawn in place of `media`
      scene?: string;
      hook: string;
      bubble: string;
      why: { tag: string; text: string };
      doIt: { tag: string; text: string } | null;
      card: { tag: string; text: string };
      kids: boolean;
      // a story page: the drawn scene is clear from the start, with the words on a strip below. `badge` is then "Story"
      // and `bubble` is empty when the characters talk, as their own words are shown
      story: boolean;
      // 0 the question, 1 the answer, 2 why, 3 try it, 4 the card
      step: number;
    }
  | { kind: "quiz"; tag: string; q: string; media: string; scene?: string; options: { letter: string; text: string }[]; correct: number; revealed: boolean; line: string; clip?: LiveClipView; big?: boolean }
  | { kind: "ask"; badge: string; emoji: string; scene?: string; q: string; interviewer?: boolean }
  // The little street (public/autoclass-city.js): `step` 0 the whole street with a pin, 1 the camera dives onto
  // `spot`, 2 it has landed (the name of the place shows).
  | { kind: "city"; spot: string; title: string; step: number }
  // Q&A time: a bare screen, so nothing competes with the ask button on the phones, with the time left in the middle
  // (`seconds` until the questions open, `last` once the time is up; no clock when `closed`).
  | { kind: "qa"; tag: string; hint: string; seconds: number; last: string; closed: boolean }
  | { kind: "explain"; eyebrow: string; option: string; media: string; scene?: string; lines: string[]; shown: number }
  | { kind: "outro"; badge: string; rows: { media: string; word: string; rest: string; scene?: string }[]; bye: string }
  // The matching lesson in the Lango app: a QR code here, a button on the phones.
  | { kind: "practice"; tag: string; title: string; note: string; steps: string[]; url: string };

// One beat of the timeline, at time `t`. `view` changes the stage (null hides it), `say` is one of
// Tommy's lines, `marks` change the stage while he says it (at a share of the line). `stop` holds
// the time at `t` until the host moves it (a cue, the end of a poll's teaching scene); `wait` pauses
// a moment; `sfx` plays a sound; `end` is the end of the lesson.
export type LiveCue = "enter" | "reveal" | "done";
export type LiveBeat = {
  t: number;
  view?: LiveView | null;
  say?: string;
  greetings?: string[];
  marks?: { at: number; view: LiveView }[];
  stop?: boolean;
  wait?: number;
  // The quiet after `say`, in ms, in place of the player's usual gap between lines.
  gap?: number;
  // A piece of a sound file the class listens to, `from` for `seconds`, fading in and out over `fade` seconds.
  clip?: { src: string; from: number; seconds: number; fade: number };
  // The part of `say` that has a recording of its own (another person's voice), in place of Tommy's.
  recorded?: { text: string; url: string };
  sfx?: string;
  // A moment the lesson may give its own sound for (`script.audio.sfx`); `sfx` is what plays when it gives none.
  cue?: LiveCue;
  // A line that may tell the class to answer on the phones: a lecture and a solo player leave those sentences out.
  prompt?: boolean;
  // At the start of a scene: its music (`scene.bgm`; "" is the usual track) and how Tommy shows ("" is the corner bust).
  bgm?: string;
  tommy?: string;
  end?: boolean;
  // Make the poll's results-page lines ready (cue.poll.tieAudio, explain[i].winAudio) before it opens.
  readyPoll?: Cue;
};

// `pace` stretches every pause (the player's gaps between lines and the pauses inside a line too).
// `scenes`: how many the lesson has between its opening and its ending.
export type LiveLesson = { lesson: Lesson & { liveMode: true }; beats: LiveBeat[]; lines: string[]; pace: number; scenes: number };

// A lesson's `pace`: 1 by default, more for a slower class (1.3 gives every pause 30% more time).
export function lessonPace(script: any): number {
  const p = Number(script?.pace);
  return Number.isFinite(p) && p > 0 ? Math.min(2, Math.max(0.6, p)) : 1;
}

// Which scene time `t` is in, counted from 1; 0 in the opening and the ending.
export function sceneAt(t: number, scenes: number): number {
  const n = Math.floor(t / SCENE);
  return n >= 1 && n <= scenes ? n : 0;
}

// The lesson's sound files in the order the class hears them, each with the scene it is for (0 is the opening, the
// one after the last scene the ending): `text` is a line or one chunk of it, `src` a clip or a recording of its own.
// `greeting` is the one of the three that is said. What only a results page may use (a whole line that is said in
// chunks, the lines on how the class did) is not in it.
export type LiveSound = { scene: number; text?: string; src?: string };
export function soundOrder(live: Pick<LiveLesson, "beats">, chunks: Record<string, LiveChunk[]> = {}, greeting = ""): LiveSound[] {
  const out: LiveSound[] = [];
  const seen = new Set<string>();
  const add = (scene: number, sound: { text?: string; src?: string }) => {
    const id = sound.text ?? sound.src ?? "";
    if (!id || seen.has(id)) return;
    seen.add(id);
    out.push({ scene, ...sound });
  };
  for (const beat of live.beats) {
    const scene = Math.floor(beat.t / SCENE);
    const line = (beat.greetings && greeting) || beat.say;
    if (line) {
      for (const chunk of chunks[line] || [{ text: line }]) {
        const text = chunk.text.trim();
        if (beat.recorded?.text === text) add(scene, { src: beat.recorded.url });
        else add(scene, { text });
      }
    }
    if (beat.clip) add(scene, { src: beat.clip.src });
    // A poll's pages play each of its lines in one go.
    const poll = beat.readyPoll?.poll as any;
    if (poll) {
      for (const src of [poll.askAudio, poll.doneAudio]) if (src) add(scene, { src });
      for (const text of [poll.tieLine, ...(poll.explain || []).map((part: any) => part.winLine)]) if (text) add(scene, { text: String(text).trim() });
    }
  }
  return out;
}

// How long the practice page stays after Tommy has finished talking.
export const PRACTICE_HOLD_MS = 15000;

// How fast Tommy may talk, as the teacher picks it; anything else is his own speed.
export const SPEECH_RATES = [0.8, 1, 1.2];
export function speechRateOf(value: unknown): number {
  return SPEECH_RATES.includes(Number(value)) ? Number(value) : 1;
}

// A chunk of a line as a subtitle: no speaker key, voice tags or pause marks. In a question still open, words in
// another voice that the question does not show are what the class has to listen for ("no reading, only your
// ears"), so they are kept back.
export const HEARD_ONLY = "🎧";
export function captionText(chunk: Pick<LiveChunk, "text" | "speaker">, view: LiveView | null = null): string {
  let text = String(chunk.text || "");
  const key = chunk.speaker ? `[${chunk.speaker}] ` : "";
  if (key && text.startsWith(key)) text = text.slice(key.length);
  if (view?.kind === "quiz" && !view.revealed) {
    const bare = (s: string) => plain(s).replace(/[\p{P}\p{S}\s]+/gu, "").toLowerCase();
    const shown = bare([view.q, ...view.options.map((o) => o.text)].join(" "));
    text = text.replace(/<(zh|yue|en)>(.*?)<\/\1>/gsu, (all, _tag, said) => (shown.includes(bare(said)) ? all : HEARD_ONLY));
  }
  // "……" after a full stop is only a held breath.
  return plain(text).replace(/([。！？.!?])…+/gu, "$1").replace(/\s+/g, " ").trim();
}

// How long the class gets to say a phrase back after Tommy, in ms: older learners need time to
// hear it, find the words and say them, so a longer phrase gets longer (each Chinese character, or
// each word in English, adds a little).
export function sayBackMs(text: unknown): number {
  const said = plain(text).replace(/[\p{P}\p{S}\s]+/gu, " ");
  const cjk = (said.match(/[\u3400-\u9fff\u3040-\u30ff]/g) || []).length;
  const latin = (said.replace(/[\u3400-\u9fff\u3040-\u30ff]/g, " ").match(/[\p{L}\p{N}]+/gu) || []).length;
  return Math.min(8000, 2500 + cjk * 400 + latin * 700);
}

const untag = (text: unknown) => String(text ?? "").replace(/<\/?(zh|yue|en)>|⏸/g, "");
const plain = (text: unknown) => untag(text).replace(/\*\*/g, "");
const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : v == null || v === "" ? [] : [String(v)]);

// Where in a line a phrase starts, as 0..1, a bit early so the slide lands as Tommy says it.
function shareOf(line: string, phrase: unknown, fallback: number): number {
  const at = phrase ? String(line).indexOf(String(phrase)) : -1;
  if (at < 0) return fallback;
  return Math.max(0, at / Math.max(1, String(line).length) - 0.03);
}

// The words the stage writes itself, in the lesson's language (as video-container/autoclass/lesson.mjs).
const LABELS = {
  en: { practiceTag: "Practise in the Lango app", qaLast: "Time's up! We'll finish the last questions", sayWith: ["Say it with me: ", "!"], speakTag: "Your turn to speak", speakHint: "🎤 Say it on your phone", wellDone: "Well done!", takeawayTag: "Key takeaway", quizTag: "Quick quiz", listenHint: "🎧 Listen closely", warmTag: "Warm-up", shareTag: "Share your idea", openTag: "Open question", doneBadge: "Lesson complete", pickedTag: "You picked", youPickedTag: "You picked", aloudHint: "🗣️ Say it out loud!", tapHint: "👆 Tap the letters", lookTag: "Let's look at", togetherHint: "🗣️ Everyone, say it together!", spellTag: "Spelling race!", spellHint: "📱 Spell on your phone", machineTag: "Do it with me!", machineHint: "📱 Do the steps on your phone", writeTag: "Write it with me!", writeHint: "📱 Trace it on your phone", padHint: "✍️ Write it here", factTag: (n: number) => `Fun fact #${n}`, whyTag: "Why?", doTag: "Try it!", cardTag: "Trivia card", storyTag: "Story", storyCardTag: "Story card", qaTag: "Q&A time", qaHint: "✋ Got a question? Tap “Ask Tommy” on your phone" },
  yue: { practiceTag: "用 Lango App 練習", qaLast: "夠鐘喇！答完最後嘅問題就收工", sayWith: ["跟我講：", "！"], speakTag: "到你講", speakHint: "🎤 用手機講出嚟", wellDone: "做得好！", takeawayTag: "重點", quizTag: "小測驗", listenHint: "🎧 專心聽下", warmTag: "熱身", shareTag: "講下你嘅諗法", openTag: "開放題", doneBadge: "今堂完成", pickedTag: "大家揀咗", youPickedTag: "你揀咗", aloudHint: "🗣️ 大聲講出嚟！", tapHint: "👆 撳字母砌個字", lookTag: "一齊睇下", togetherHint: "🗣️ 全場一齊講！", spellTag: "串字比賽！", spellHint: "📱 用手機串字", machineTag: "跟住做！", machineHint: "📱 用手機一步步做", writeTag: "跟住寫！", writeHint: "📱 用手機描字", padHint: "✍️ 喺度寫", factTag: (n: number) => `冷知識 #${n}`, whyTag: "點解？", doTag: "做做睇", cardTag: "冷知識卡", storyTag: "故事", storyCardTag: "故事卡", qaTag: "問答時間", qaHint: "✋ 有問題？用手機㩒「問 Tommy」" },
  ja: { practiceTag: "Lango アプリで練習", qaLast: "時間です！最後の質問に答えておわりにします", sayWith: ["いっしょに言おう：", "！"], speakTag: "言ってみよう", speakHint: "🎤 スマホで言ってみよう", wellDone: "よくできました！", takeawayTag: "ポイント", quizTag: "クイズ", listenHint: "🎧 よく聞いてね", warmTag: "ウォーミングアップ", shareTag: "あなたの考え", openTag: "自由に答えよう", doneBadge: "レッスン完了", pickedTag: "みんなが選んだのは", youPickedTag: "あなたが選んだのは", aloudHint: "🗣️ 声に出して言ってみよう！", tapHint: "👆 文字をタップしてね", lookTag: "いっしょに見よう", togetherHint: "🗣️ みんなでいっしょに言おう！", spellTag: "スペル競争！", spellHint: "📱 スマホでつづろう", machineTag: "いっしょにやろう！", machineHint: "📱 スマホで一つずつ", writeTag: "いっしょに書こう！", writeHint: "📱 スマホでなぞろう", padHint: "✍️ ここに書こう", factTag: (n: number) => `豆知識 #${n}`, whyTag: "どうして？", doTag: "やってみよう", cardTag: "豆知識カード", storyTag: "おはなし", storyCardTag: "おはなしカード", qaTag: "質問タイム", qaHint: "✋ 質問は？スマホの ✋ ボタンをタップしてね" },
  zh: { practiceTag: "用 Lango App 练习", qaLast: "时间到！答完最后的问题就结束", sayWith: ["跟我说：", "！"], speakTag: "轮到你说", speakHint: "🎤 用手机说出来", wellDone: "说得好！", takeawayTag: "重点", quizTag: "小测验", listenHint: "🎧 请仔细听", warmTag: "热身", shareTag: "说说你的想法", openTag: "开放题", doneBadge: "本课完成", pickedTag: "大家选了", youPickedTag: "你选了", aloudHint: "🗣️ 大声说出来！", tapHint: "👆 点字母拼单词", lookTag: "一起看看", togetherHint: "🗣️ 全场一起说！", spellTag: "拼字比赛！", spellHint: "📱 用手机拼字", machineTag: "跟着做！", machineHint: "📱 用手机一步步做", writeTag: "跟着写！", writeHint: "📱 用手机描字", padHint: "✍️ 在这里写", factTag: (n: number) => `冷知识 #${n}`, whyTag: "为什么？", doTag: "试一试", cardTag: "冷知识卡", storyTag: "故事", storyCardTag: "故事卡", qaTag: "问答时间", qaHint: "✋ 有问题？用手机点「问 Tommy」" },
};
// What stands in for a hand-drawn scene until its page has loaded (and on a screen that cannot show the page).
const SCENE_EMOJI: Record<string, string> = { "elephant-jump": "🐘", "octopus-hearts": "🐙", "seahorse-dad": "🐠", "home-nest": "🪺", "home-hive": "🐝", "home-river": "🐟", "home-burrow": "🐇", "home-cave": "🐻", "home-pond": "🐸", "xmas-sleigh": "🛷", "xmas-rudolph-cold": "🤧", "xmas-snowman-melt": "⛄", "sci-otter-hands": "🦦", "sci-banana-berry": "🍌", "sci-lightning-hot": "⚡", "sci-venus-day": "🪐", "sci-morning-tall": "📏", "kt-heart-pump": "❤️", "kt-bones-join": "🦴", "kt-sound-vacuum": "🔇", "kt-lightning-heat": "⚡", "money-piggy": "🐷", "money-report-b": "📝", "money-shop-window": "🛍️", "scam-dan-call": "📞", "scam-voice-clone": "🎙️", "scam-call-back": "☎️", "scam-tommy-video": "🎬", "scam-deepfake-clues": "🔍", "scam-real-tommy": "🧙", "scam-cheap-ticket": "✈️", "scam-fake-url": "🌐", "scam-official-app": "📱", "scam-game-rank": "🎮", "scam-ai-master": "🤖", "scam-team-help": "🤝", "scam-principal-call": "💻", "scam-kids-rescue": "🦸", "scam-stop-check-ask": "✋", "hz-jessica-card": "💌", "hz-stroke-order": "✍️", "hz-ryan-race": "🏃", "hz-xiu-tree": "🌳", "hz-ming-sun-moon": "🌞", "hz-jia-home": "🏠", "hz-card-done": "🎉", "hz-t-heng-shu": "➕", "hz-t-pie-na": "🧍", "hz-t-top-down": "⬇️", "hz-t-left-right": "➡️", "hz-t-middle": "🔹", "hz-t-close": "🔲", "hz-t-ming": "☀️", "hz-t-xiu": "🌳", "hz-t-kan": "👁️", "hz-t-jia": "🏠", "hz-t-zi": "👶", "hz-t-xue": "🤲", "hz-e-peng": "🐚", "hz-e-you": "🤝", "hz-e-wo": "🙋", "hz-e-xin": "❤️", "hz-a-hello": "👋", "hz-a-name": "🖋️", "hz-q-heng": "❓", "hz-q-pie": "❓", "hz-q-close": "❓", "hz-q-xiu": "🔍", "hz-q-jia": "❓", "hz-q-hao": "❓", "gita-race-news": "🤖", "gita-bridge": "🌉", "gita-gate": "🔑", "gita-verse-light": "📜", "gita-effort": "💪", "gita-lamp": "🪔", "p1-welcome": "🏫", "p1-dan-shapes": "🙆", "p1-ren-slim": "🧍", "p1-wei-zhu": "🏠", "p1-board-done": "🎉", "p1-s-ren": "🧍", "p1-s-da": "🙆", "p1-s-tian": "☁️", "p1-s-tai": "🔴", "p1-j-ni": "👉", "p1-j-ta": "👦", "p1-j-men": "👨‍👩‍👧", "p1-j-ge": "🍎", "p1-j-wei": "🪑", "p1-j-zhu": "🏠", "p1-w-daren": "🧙", "p1-w-tiantian": "📅", "p1-w-taitai": "👩", "p1-w-nimen": "🧑‍🤝‍🧑", "p1-w-tamen": "👬", "p1-w-geren": "🔦", "p1-w-zuowei": "💺", "p1-w-juzhu": "🏡", "p1-q-da": "❓", "p1-q-men": "❓", "p1-q-zhu": "❓", "p1-q-tai": "❓", "p1-q-ta": "❓", "p1-a-hello": "👋", "p1-a-say": "💬" };

// `lecture`: the same lesson for a hall where nobody answers on a phone (lecture.ts). `solo`: for one player who
// answers on this screen (solo.ts).
export function liveLesson(payload: LivePayload, { lecture = false, solo = false }: { lecture?: boolean; solo?: boolean } = {}): LiveLesson {
  const script = lecture ? { ...payload.script, scenes: lectureScenes(payload.script?.scenes) } : solo ? { ...payload.script, scenes: soloScenes(payload.script?.scenes) } : payload.script || {};
  const bigPictures = bigArt(String(script.id || payload.id || ""));
  const voices = payload.voices || {};
  const voiceUrl = (text: unknown) => {
    const v = text ? voices[String(text).trim()] : null;
    return v?.url || v?.parts?.[0]?.url || null;
  };
  const voiceLang = String(script.voice?.language || "");
  const L = /^(yue|zh-hk)/i.test(voiceLang) ? LABELS.yue : /^(zh|cmn)/i.test(voiceLang) ? LABELS.zh : /^ja/i.test(voiceLang) ? LABELS.ja : LABELS.en;
  const sayWithOf = (pair: any): LiveSayWith | undefined =>
    pair.chant ? { lead: untag(pair.chant), word: "", end: "" } : pair.repeat ? { lead: L.sayWith[0], word: String(pair.home || ""), end: /[.?!…。？！]$/.test(String(pair.home || "").trim()) ? "" : L.sayWith[1] } : undefined;
  // Tommy's lines for a results page, each with its recordings; one with none is left out.
  const resultLines = (texts: unknown[]): Line[] =>
    texts
      .map((text) => {
        const v = voices[String(text ?? "").trim()];
        return { text: untag(text), urls: (v?.parts ? v.parts.map((p) => p.url) : [v?.url]).filter((u): u is string => !!u) };
      })
      .filter((line) => line.urls.length > 0);
  const bank = (b: Record<string, unknown> = {}): Record<string, Line[]> => {
    const out: Record<string, Line[]> = {};
    for (const [key, texts] of Object.entries(b)) {
      if (!Array.isArray(texts)) continue;
      out[key] = resultLines(texts);
    }
    return out;
  };

  const cues: Cue[] = [];
  const beats: LiveBeat[] = [];
  const lines: string[] = [];
  const say = (t: number, text: unknown, extra: Partial<LiveBeat> = {}) => {
    const clean = String(text ?? "").trim();
    if (!clean) return;
    lines.push(clean);
    beats.push({ t, say: clean, ...extra });
  };
  // The quiet after a teaching point (`pace.point`, seconds): it takes the place of the player's gap after the line
  // and the hold before the next card (as public/autoclass-live.js).
  const point = Math.round(Number(script.pace?.point) * 1000) || 0;
  const gap = point ? { gap: point } : {};
  const pointHold = (t: number) => {
    if (!point) beats.push({ t, wait: 1200 }); // a quiet moment before the next card
  };
  const words = (title: unknown) => (Array.isArray(title) ? title.map(String) : [String(title ?? "")]);

  // The music of the opening and the ending.
  const bookend = sceneMood(script.audio, null);

  // ---- Intro (scene 0) ----
  const intro = script.intro || {};
  beats.push({
    t: 1,
    view: { kind: "intro", eyebrow: String(script.eyebrow || ""), title: Array.isArray(intro.title) ? intro.title.map(String) : [String(script.title || "")], hl: Number(intro.hl) || 0, sub: String(intro.sub || ""), tiles: list(intro.emojis).slice(0, 4) },
    sfx: "/assets/soundeffect/Start.mp3",
    bgm: bookend,
  });
  const greetings = list(intro.greetings);
  if (greetings.length === 3) {
    lines.push(...greetings);
    beats.push({ t: 1.5, say: greetings[0], greetings });
  }
  list(intro.say).forEach((line, i) => say(2 + i, line, { prompt: true }));

  let q = 0;
  let asks = 0;
  let polls = 0;
  let speaks = 0;
  let spells = 0;
  let machines = 0;
  let facts = 0;
  (script.scenes || []).forEach((scene: any, index: number) => {
    const base = (index + 1) * SCENE;
    // Every scene says its music and Tommy's shot, or it would keep those of the scene before (a silent one, say).
    const bgm = sceneMood(script.audio, scene);
    beats.push({ t: base, bgm, tommy: bigPictures && scene.kind === "quiz" && scene.scene && !scene.clip?.src ? "off" : String(scene.tommy || ""), cue: "enter" });
    if (scene.kind === "teach" && scene.layout === "build") {
      const title = words(scene.title);
      const hl = Number(scene.hl) || 0;
      const tones = ["pink", "purple", "teal", "gold"];
      const pairs: any[] = scene.pairs || [];
      const steps: LiveStep[] = pairs.map((p, i) => ({
        chip: String(p.chip || p.big || (p.emoji && !/^(\/|https?:)/.test(p.emoji) ? p.emoji : i + 1)),
        tone: String(p.tone || tones[i % tones.length]),
        name: String(p.home || ""),
        emoji: p.emoji && !/^(\/|https?:)/.test(p.emoji) ? String(p.emoji) : "",
        think: plain(p.think),
        def: plain(p.def || p.sentence),
        quote: plain(p.quote),
        shown: 0, // 0 hidden, 1 the name, 2 the definition, 3 the quote
      }));
      const view = (now: number, shown: number[]): LiveView => ({ kind: "build", title, hl, now, steps: steps.map((s, i) => ({ ...s, shown: shown[i] || 0 })) });
      const shown = steps.map(() => 0);
      beats.push({ t: base + 1, view: view(-1, shown) });
      say(base + 2, scene.say);
      pairs.forEach((pair, i) => {
        const t = base + 10 + i * 10;
        shown[i] = 1;
        const line = String(pair.say || "");
        const marks = [{ at: shareOf(line, pair.defCue, pair.think ? 0.4 : 0.1), view: view(i, shown.map((v, k) => (k === i ? 2 : v))) }];
        if (pair.quote) marks.push({ at: shareOf(line, pair.quoteCue, 0.55), view: view(i, shown.map((v, k) => (k === i ? 3 : v))) });
        beats.push({ t, view: view(i, [...shown]), sfx: "/assets/soundeffect/Page_nextbutton.mp3" });
        say(t + 1, line, { marks, ...gap });
        shown[i] = pair.quote ? 3 : 2;
        const sayWith = sayWithOf(pair);
        if (sayWith) {
          beats.push({ t: t + 3, view: { ...view(i, [...shown]), sayWith } as LiveView });
          say(t + 4, pair.chant || pair.repeat, gap);
          beats.push({ t: t + 5, view: view(i, [...shown]), wait: sayBackMs(pair.chant || pair.home || pair.repeat) }); // time for the class to say it back
        }
        pointHold(t + 6);
      });
      beats.push({ t: base + 90, view: view(-1, shown), wait: 1600 });
    } else if (scene.kind === "teach") {
      const title = words(scene.title);
      const hl = Number(scene.hl) || 0;
      const pairs: any[] = scene.pairs || [];
      const card = (i: number): LiveView => {
        const p = pairs[i];
        return { kind: "teach", tag: L.takeawayTag, title, hl, dots: pairs.length, active: i, pair: p ? { media: String(p.image || p.emoji || "💡"), ...(p.stage?.scene ? { scene: String(p.stage.scene) } : {}), big: String(p.big || ""), home: String(p.home || ""), sentence: plain(p.sentence) } : null, ...(bigPictures && p?.stage?.scene ? { big: true } : {}) };
      };
      beats.push({ t: base + 1, view: card(0) });
      say(base + 2, scene.say);
      pairs.forEach((pair, i) => {
        const t = base + 10 + i * 10;
        beats.push({ t, view: card(i), sfx: "/assets/soundeffect/Page_nextbutton.mp3" });
        say(t + 1, pair.say, gap);
        const sayWith = sayWithOf(pair);
        if (sayWith) {
          beats.push({ t: t + 3, view: { ...card(i), sayWith } as LiveView });
          say(t + 4, pair.chant || pair.repeat, gap);
          beats.push({ t: t + 5, view: card(i), wait: sayBackMs(pair.chant || pair.home || pair.repeat) }); // time for the class to say it back
        }
        pointHold(t + 6);
      });
    } else if (scene.kind === "quiz") {
      q += 1;
      const options = (scene.options || []).map((text: string, i: number) => ({ letter: LETTERS[i] || String(i + 1), text: String(text) }));
      // A song or sound quiz: the class listens first. Tommy's intro, the clip plays, then the question.
      const clip = scene.clip?.src ? { src: String(scene.clip.src), from: Number(scene.clip.from) || 0, seconds: Number(scene.clip.seconds) || 15 } : null;
      const cast = clip ? clipCast(String(script.id || payload.id || ""), clip.src) : [];
      const quiz = (revealed: boolean, step: LiveClipView["step"] = "done"): LiveView => ({ kind: "quiz", tag: L.quizTag, q: String(scene.q || ""), media: String(scene.image || scene.emoji || ""), ...(scene.scene ? { scene: String(scene.scene) } : {}), ...(bigPictures && scene.scene && !clip ? { big: true } : {}), options, correct: Number(scene.correct), revealed, line: revealed ? String(scene.line || "") : "", ...(clip ? { clip: { step, src: clip.src, hint: L.listenHint, cast } } : {}) });
      const wrong: Record<string, Line[]> = {};
      for (const [option, texts] of Object.entries(scene.wrongLines || {})) {
        const i = (scene.options || []).indexOf(option);
        if (i >= 0 && Array.isArray(texts)) wrong[String(i)] = resultLines(texts);
      }
      cues.push({
        at: base + 50,
        resumeAt: base + 50,
        // In a lecture the phones never see it, and there are no results to show.
        ...(lecture ? {} : { previewAt: clip ? base + 8 : base + 1, result: { at: base + 90, key: `q${q}`, wrong } }),
        exercise: {
          id: `autoclass-${script.id}-q${q}`,
          type: "mcquiz",
          title: `${script.title} · Q${q}`,
          items: [{ title: scene.q, timeLimit: scene.timeLimit || 25, ...(scene.image ? { image: scene.image } : {}), options: (scene.options || []).map((text: string, i: number) => (i === Number(scene.correct) ? { text, isCorrect: true } : { text })) }],
        } as any,
      });
      if (clip) {
        beats.push({ t: base + 2, view: quiz(false, "wait"), sfx: "/assets/soundeffect/Page_nextbutton.mp3" });
        say(base + 3, scene.intro);
        // No music under it, and people talking start at full voice (a song fades in).
        beats.push({ t: base + 4, view: quiz(false, "playing"), bgm: "silent", clip: { ...clip, fade: cast.length ? 0 : 0.4 } });
        beats.push({ t: base + 5, view: quiz(false, "wait"), bgm, wait: 500 });
      }
      const shown = clip ? base + 9 : base + 2;
      beats.push({ t: shown, view: quiz(false), ...(clip ? {} : { sfx: "/assets/soundeffect/Page_nextbutton.mp3" }) });
      say(shown + 1, scene.ask, { prompt: true });
      beats.push({ t: base + 50, stop: true });
      beats.push({ t: base + 51, view: quiz(true), sfx: "/assets/soundeffect/correct.mp3" });
      say(base + 52, scene.reveal, solo ? { prompt: true } : {});
      beats.push({ t: base + 90, wait: 1500 }); // a breath before the next scene
    } else if (scene.kind === "ask") {
      asks += 1;
      const id = `ask${asks}`;
      const warm = Boolean(scene.warmup);
      const recording = interviewAudio(String(script.id || payload.id || ""), String(scene.q || ""));
      cues.push({
        at: base + 50,
        resumeAt: base + 50,
        ask: { question: scene.q, answer: scene.answer || "", seconds: scene.seconds || 20, ...(warm ? { warmup: true, tag: L.warmTag } : {}), ...(scene.open && !warm ? { open: true, tag: L.shareTag } : {}) },
        result: { at: base + 90, key: id, wrong: {} },
        exercise: {
          id: `autoclass-${script.id}-${id}`,
          type: "openanswer",
          autoclass: true,
          title: `${script.title} · ${scene.q}`,
          items: [{ topic: scene.q, correctAnswer: scene.answer || "", sttLanguage: script.tutor?.sttLanguage || "en", timeLimit: scene.seconds || 20 }],
        } as any,
      });
      beats.push({ t: base + 1, view: { kind: "ask", ...(recording ? { interviewer: true } : {}), badge: recording ? "Jessica · Speaking Part 1" : warm ? L.warmTag : scene.open ? L.shareTag : L.openTag, emoji: String(scene.emoji || ""), ...(scene.scene ? { scene: String(scene.scene) } : {}), q: String(scene.q || "") }, sfx: "/assets/soundeffect/Page_nextbutton.mp3" });
      say(base + 2, scene.ask, { prompt: true, ...(recording ? { recorded: { text: String(scene.q), url: recording } } : {}) });
      beats.push({ t: base + 50, stop: true });
      say(base + 51, scene.reveal, solo ? { prompt: true } : {});
      beats.push({ t: base + 90, wait: 1500 }); // a breath before the next scene
    } else if (scene.kind === "speak") {
      speaks += 1;
      const id = `say${speaks}`;
      cues.push({
        at: base + 50,
        resumeAt: base + 50,
        speak: { sentence: scene.sentence, seconds: scene.seconds || 15 },
        result: { at: base + 90, key: id, wrong: {} },
        exercise: {
          id: `autoclass-${script.id}-${id}`,
          type: "openanswer",
          practice: true,
          title: `${script.title} · Say it with me`,
          items: [{ topic: scene.sentence, correctAnswer: scene.sentence, sttLanguage: scene.language || "en", timeLimit: scene.seconds || 15 }],
        } as any,
      });
      const view = (answering: boolean, lit: boolean, done: boolean): LiveView => ({
        kind: "speak",
        tag: L.speakTag,
        emoji: String(scene.emoji || "🎤"),
        ...(scene.scene ? { scene: scene.scene, image: scene.image } : {}),
        words: untag(scene.sentence).split(" "),
        hint: lecture ? L.togetherHint : solo ? L.aloudHint : L.speakHint,
        answering,
        lit,
        done: done ? L.wellDone : "",
      });
      beats.push({ t: base + 1, view: view(false, false, false), sfx: "/assets/soundeffect/Page_nextbutton.mp3" });
      say(base + 2, scene.ask, { prompt: true });
      beats.push({ t: base + 49, view: view(true, false, false) });
      beats.push({ t: base + 50, stop: true });
      beats.push({ t: base + 51, view: view(false, false, false) });
      say(base + 52, scene.again, { marks: [{ at: 0.3, view: view(false, true, false) }, { at: 0.8, view: view(false, true, true) }] });
      beats.push({ t: base + 90, wait: 1500 }); // a breath before the next scene
    } else if (scene.kind === "spell") {
      spells += 1;
      const id = `spell${spells}`;
      const words = (scene.words || []).map((w: any) => ({ emoji: String(w.emoji || ""), word: String(w.word || "") }));
      cues.push({
        at: base + 50,
        resumeAt: base + 50,
        spell: { id: `autoclass-${script.id}-${id}`, seconds: scene.seconds || 60, words: (scene.words || []).map(({ word, emoji, hint }: any) => ({ word, emoji, hint })) },
        result: { at: base + 90, key: id, wrong: {} },
        exercise: { id: `autoclass-${script.id}-${id}`, type: "spellrace", title: `${script.title} · Spelling race` } as any,
      });
      const view = (answering: boolean, revealed: boolean): LiveView => ({ kind: "spell", tag: L.spellTag, hint: solo ? L.tapHint : L.spellHint, words, answering, revealed });
      beats.push({ t: base + 1, view: view(false, false) });
      say(base + 2, scene.ask, solo ? { prompt: true } : {});
      beats.push({ t: base + 49, view: view(true, false) });
      beats.push({ t: base + 50, stop: true });
      beats.push({ t: base + 51, view: view(false, true), sfx: "/assets/soundeffect/correct.mp3" });
      say(base + 52, scene.reveal);
      beats.push({ t: base + 60, wait: 1200 });
      beats.push({ t: base + 90, wait: 1500 }); // a breath before the next scene
    } else if (scene.kind === "appliance" || scene.kind === "write") {
      // A stroke-order writing scene runs as an appliance one (worker/room-appliance.js): each
      // character is a step, finished when a student has traced it (@lango/writing).
      const writing = scene.kind === "write";
      const figure = writing ? "write" : String(scene.figure);
      const steps = writing ? [...String(scene.characters)].map((text, n) => ({ id: `c${n + 1}`, text })) : (scene.steps || []).map(({ id, text }: any) => ({ id, text }));
      machines += 1;
      cues.push({
        at: base + 50,
        resumeAt: base + 50,
        appliance: {
          id: `autoclass-${script.id}-machine${machines}`,
          figure,
          title: scene.title,
          seconds: scene.seconds || 120,
          steps,
        },
      });
      const view = (answering: boolean, revealed: boolean): Extract<LiveView, { kind: "appliance" }> => ({
        kind: "appliance",
        tag: writing ? L.writeTag : L.machineTag,
        hint: !writing ? L.machineHint : solo ? L.padHint : L.writeHint,
        figure,
        inside: scene.inside === true,
        title: String(scene.title || ""),
        ...(writing ? { query: `chars=${encodeURIComponent(String(scene.characters))}` } : {}),
        answering,
        revealed,
      });
      beats.push({ t: base + 1, view: view(false, false) });
      say(base + 2, scene.ask, solo ? { prompt: true } : {});
      (scene.tour || []).forEach((line: unknown, n: number) => {
        const tourFocus = scene.tourFocus?.[n];
        if (tourFocus) beats.push({ t: base + 3 + n, view: { ...view(false, false), tourFocus } });
        say(base + 3 + n, line);
      });
      beats.push({ t: base + 49, view: view(true, false) });
      beats.push({ t: base + 50, stop: true });
      beats.push({ t: base + 51, view: view(false, true), sfx: "/assets/soundeffect/correct.mp3" });
      say(base + 52, scene.reveal);
      beats.push({ t: base + 60, wait: 1200 });
      beats.push({ t: base + 90, wait: 1500 }); // a breath before the next scene
    } else if (scene.kind === "qa") {
      // Tommy opens it, then the host holds the class at the stop while questions are taken and answered
      // (useAutoclass runQa); the closing line plays once it lets go.
      cues.push({ at: base + 50, resumeAt: base + 50, qa: { seconds: scene.seconds || 90 } });
      const view = (closed: boolean): LiveView => ({ kind: "qa", tag: String(scene.title || L.qaTag), hint: L.qaHint, seconds: scene.seconds || 90, last: L.qaLast, closed });
      beats.push({ t: base + 1, view: view(false), sfx: "/assets/soundeffect/Page_nextbutton.mp3" });
      say(base + 2, scene.say);
      beats.push({ t: base + 49, wait: 600 });
      beats.push({ t: base + 50, stop: true });
      beats.push({ t: base + 51, view: view(true) });
      say(base + 52, scene.close);
      beats.push({ t: base + 90, wait: 1500 }); // a breath before the next scene
    } else if (scene.kind === "city") {
      const view = (step: number): LiveView => ({ kind: "city", spot: String(scene.spot || ""), title: words(scene.title).join(""), step });
      beats.push({ t: base + 1, view: view(0), wait: 900, sfx: "/assets/soundeffect/Page_nextbutton.mp3" }); // the street, a moment to take it in
      // The dive starts while Tommy is still talking (about half way through the line), as on the web page.
      say(base + 2, scene.say, { marks: [{ at: 0.55, view: view(1) }] });
      beats.push({ t: base + 3, view: view(1), wait: 1200 }); // the rest of the dive
      beats.push({ t: base + 4, view: view(2), sfx: "/assets/soundeffect/user_correct_answer.mp3" });
      say(base + 5, scene.arrive);
      beats.push({ t: base + 6, wait: 1000 });
    } else if (scene.kind === "fact") {
      const story = scene.story === true;
      if (!story) facts += 1;
      const art = scene.art || {};
      const view = (step: number): LiveView => ({
        kind: "fact",
        badge: story ? L.storyTag : L.factTag(facts),
        media: String(art.image || SCENE_EMOJI[art.scene] || "🔍"),
        ...(!art.image && art.scene ? { scene: String(art.scene) } : {}),
        hook: String(scene.hook || ""),
        bubble: story && scene.dialogue?.length ? "" : String(scene.bubble || ""),
        why: { tag: L.whyTag, text: String(scene.why || "") },
        doIt: scene.doIt ? { tag: L.doTag, text: String(scene.doIt) } : null,
        card: { tag: story ? L.storyCardTag : L.cardTag, text: String(scene.card || "") },
        kids: scene.detectives !== false,
        story,
        step,
      });
      beats.push({ t: base + 1, view: view(0), sfx: "/assets/soundeffect/Page_nextbutton.mp3" });
      say(base + 2, scene.hookSay);
      beats.push({ t: base + 3, wait: 1700 }); // a beat for the class to guess
      // the right-answer sound is for a trivia answer; a story just goes on
      beats.push({ t: base + 4, view: view(1), ...(story ? {} : { sfx: "/assets/soundeffect/user_correct_answer.mp3" }) });
      say(base + 5, scene.say);
      beats.push({ t: base + 6, view: view(2) });
      say(base + 7, scene.whySay);
      if (scene.doSay) {
        beats.push({ t: base + 8, view: view(3) });
        say(base + 9, scene.doSay);
        beats.push({ t: base + 10, wait: 1800 }); // time to do it
      }
      beats.push({ t: base + 11, wait: 1000 });
      beats.push({ t: base + 12, view: view(4), wait: 2600, sfx: "/assets/soundeffect/login_success.mp3" });
    } else if (scene.kind === "poll") {
      polls += 1;
      const explain: any[] = Array.isArray(scene.explain) ? scene.explain : [];
      const parts = explain.map((_, i) => ({ at: base + 20 + i * 15, end: base + 34 + i * 15 }));
      const cue: Cue = {
        at: base + 10,
        resumeAt: explain.length ? base + 95 : base + 10,
        poll: {
          id: `poll-${polls}`,
          question: scene.q,
          options: scene.options || [],
          seconds: scene.seconds || 20,
          askLine: String(scene.ask || ""),
          askAudio: voiceUrl(scene.ask),
          doneAudio: voiceUrl(scene.thanks),
          ...(explain.length
            ? {
                tieText: untag(scene.tie),
                tieLine: scene.tie,
                explain: explain.map((item, i) => ({ ...parts[i], winText: untag(item.win), winLine: item.win })),
              }
            : {}),
        },
      };
      cues.push(cue);
      lines.push(...[scene.ask, scene.thanks, scene.tie, ...explain.map((e) => e.win)].filter(Boolean).map(String));
      beats.push({ t: base + 1, view: null, readyPoll: cue });
      beats.push({ t: base + 10, stop: true });
      explain.forEach((item, i) => {
        const { at, end } = parts[i];
        const sayLines: string[] = list(item.say);
        const view = (shown: number): LiveView => ({ kind: "explain", eyebrow: lecture ? L.lookTag : solo ? L.youPickedTag : L.pickedTag, option: String(scene.options[i] || ""), media: String(item.image || item.emoji || "💡"), ...(item.scene ? { scene: String(item.scene) } : {}), lines: sayLines.map(untag), shown });
        beats.push({ t: at + 1, view: view(0) });
        sayLines.forEach((line, k) => {
          beats.push({ t: at + 2 + k * 2, view: view(k + 1) });
          say(at + 3 + k * 2, line);
        });
        beats.push({ t: end - 1, wait: 600 });
        beats.push({ t: end, stop: true });
      });
    }
  });

  // ---- Outro ----
  const end = ((script.scenes || []).length + 1) * SCENE;
  const outro = script.outro || {};
  beats.push({
    t: end + 1,
    view: {
      kind: "outro",
      badge: String(outro.badge || L.doneBadge),
      rows: (outro.rows || []).map((r: any[]) => ({ media: String((r[4] && !String(r[4]).startsWith("scene:") ? r[4] : r[0]) || "✨"), word: String(r[1] || ""), rest: [r[2], r[3]].filter(Boolean).join(" "), ...(String(r[4] || "").startsWith("scene:") ? { scene: `icon-${String(r[4]).slice(6)}` } : {}) })),
      bye: plain(outro.bye || ""),
    },
    sfx: "/assets/soundeffect/applause-mid.mp3",
    bgm: bookend,
  });
  say(end + 2, outro.say, { prompt: true });
  const practice = script.practice;
  if (practice?.url) {
    beats.push({ t: end + 10, wait: 1000 });
    beats.push({ t: end + 11, view: { kind: "practice", tag: L.practiceTag, title: String(practice.title || ""), note: String(practice.note || ""), steps: list(practice.steps), url: String(practice.url) } });
    say(end + 12, practice.say, { prompt: true });
    // Time to get a phone out and scan.
    beats.push({ t: end + 80, wait: PRACTICE_HOLD_MS });
  }
  beats.push({ t: end + 90, wait: 1000 });
  beats.push({ t: end + 99, view: null, end: true });

  // The shared sounds stand in for the lesson's own: the opening, a reveal and the ending.
  for (const beat of beats) {
    if (!beat.sfx) continue;
    if (/Start\.mp3$/.test(beat.sfx)) beat.cue = "enter";
    else if (/correct\.mp3$/.test(beat.sfx)) beat.cue = "reveal";
    else if (/applause-mid\.mp3$/.test(beat.sfx)) beat.cue = "done";
  }

  // A slower lesson (`pace` over 1) holds every quiet moment longer.
  const pace = lessonPace(script);
  if (pace !== 1) for (const beat of beats) if (beat.wait) beat.wait = Math.round(beat.wait * pace);

  // Asking Tommy needs a phone or a microphone.
  const tutor = script.tutor && !solo
    ? {
        ...script.tutor,
        tommyVideo: payload.tommyVideo || null,
        leadIns: list(script.tutor.leadIns).map(voiceUrl).filter(Boolean),
        leadOuts: list(script.tutor.leadOuts).map(voiceUrl).filter(Boolean),
        qa: (script.scenes || []).some((scene: any) => scene.kind === "qa"),
        ...(lecture ? { qaMaxAnswers: LECTURE_QA_ANSWERS } : {}),
      }
    : undefined;
  return {
    lesson: {
      title: String(script.title || ""),
      lessonId: String(script.id || payload.id || ""),
      theme: script.theme || "",
      visualStyle: script.visualStyle || "",
      ...(practice?.url ? { practice: { url: String(practice.url), title: String(practice.title || ""), note: String(practice.note || "") } } : {}),
      video: "",
      duration: end + SCENE,
      cues,
      analysis: bank(script.analysis),
      speakAnalysis: bank(script.speakAnalysis),
      tutor,
      liveMode: true,
    },
    beats: beats.sort((a, b) => a.t - b.t),
    lines: [...new Set(lines)],
    pace,
    scenes: (script.scenes || []).length,
  };
}
