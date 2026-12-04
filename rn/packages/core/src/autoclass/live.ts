// A lesson played straight from its script (GET /api/autoclass/lessons/<id>/live), the way
// public/autoclass-live.js plays it on the web page: no video. The script becomes a lesson with
// cues, as a rendered one has, plus a timeline of beats (what the stage shows, what Tommy says) that
// a "virtual video" walks through. The timeline has the same shape as a video's: each scene takes
// SCENE units of time; a question pauses at its cue's `at`, plays on from `resumeAt` into the reveal
// and holds at `result.at` for the results page; a poll's teaching scenes sit between its `at` and
// `resumeAt`. So the host's question, poll, results and tutor code runs unchanged.
// Scenes the web player leaves out (speak, spell, fact) are left out here too.
import type { Cue, Lesson } from "./lesson.ts";
import type { Line } from "./analysis.ts";

export const SCENE = 100;
const LETTERS = ["A", "B", "C", "D"];

export type LiveVoice = { key?: string; url: string; cached?: boolean };
export type LivePayload = { id: string; script: any; voices?: Record<string, LiveVoice>; tommyVideo?: string | null };

export type LiveStep = { chip: string; tone: string; name: string; emoji: string; think: string; def: string; quote: string; shown: number };
export type LiveView =
  | { kind: "intro"; eyebrow: string; title: string[]; hl: number; sub: string; tiles: string[] }
  | { kind: "teach"; title: string[]; hl: number; dots: number; active: number; pair: { media: string; big: string; home: string; sentence: string } | null }
  | { kind: "build"; title: string[]; hl: number; steps: LiveStep[]; now: number }
  | { kind: "quiz"; q: string; media: string; options: { letter: string; text: string }[]; correct: number; revealed: boolean; line: string }
  | { kind: "ask"; badge: string; emoji: string; q: string }
  | { kind: "explain"; eyebrow: string; option: string; media: string; lines: string[]; shown: number }
  | { kind: "outro"; badge: string; rows: { media: string; word: string; rest: string }[]; bye: string };

// One beat of the timeline, at time `t`. `view` changes the stage (null hides it), `say` is one of
// Tommy's lines, `marks` change the stage while he says it (at a share of the line). `stop` holds
// the time at `t` until the host moves it (a cue, the end of a poll's teaching scene); `wait` pauses
// a moment; `sfx` plays a sound; `end` is the end of the lesson.
export type LiveBeat = {
  t: number;
  view?: LiveView | null;
  say?: string;
  marks?: { at: number; view: LiveView }[];
  stop?: boolean;
  wait?: number;
  sfx?: string;
  end?: boolean;
  // Make the poll's results-page lines ready (cue.poll.tieAudio, explain[i].winAudio) before it opens.
  readyPoll?: Cue;
};

export type LiveLesson = { lesson: Lesson & { liveMode: true }; beats: LiveBeat[]; lines: string[] };

const untag = (text: unknown) => String(text ?? "").replace(/<\/?(zh|yue)>/g, "");
const plain = (text: unknown) => untag(text).replace(/\*\*/g, "");
const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : v == null || v === "" ? [] : [String(v)]);

// Where in a line a phrase starts, as 0..1, a bit early so the slide lands as Tommy says it.
function shareOf(line: string, phrase: unknown, fallback: number): number {
  const at = phrase ? String(line).indexOf(String(phrase)) : -1;
  if (at < 0) return fallback;
  return Math.max(0, at / Math.max(1, String(line).length) - 0.03);
}

export function liveLesson(payload: LivePayload): LiveLesson {
  const script = payload.script || {};
  const voices = payload.voices || {};
  const voiceUrl = (text: unknown) => (text ? voices[String(text).trim()]?.url || null : null);
  const bank = (b: Record<string, unknown> = {}): Record<string, Line[]> => {
    const out: Record<string, Line[]> = {};
    for (const [key, texts] of Object.entries(b)) {
      if (!Array.isArray(texts)) continue;
      out[key] = texts.map((text) => ({ text, audio: voiceUrl(text) }) as any).filter((l: any) => l.audio);
    }
    return out;
  };

  const cues: Cue[] = [];
  const beats: LiveBeat[] = [];
  const lines: string[] = [];
  const breaks: number[] = [];
  const say = (t: number, text: unknown, extra: Partial<LiveBeat> = {}) => {
    const clean = String(text ?? "").trim();
    if (!clean) return;
    lines.push(clean);
    beats.push({ t, say: clean, ...extra });
  };
  const words = (title: unknown) => (Array.isArray(title) ? title.map(String) : [String(title ?? "")]);

  // ---- Intro (scene 0) ----
  const intro = script.intro || {};
  beats.push({
    t: 1,
    view: { kind: "intro", eyebrow: String(script.eyebrow || ""), title: Array.isArray(intro.title) ? intro.title.map(String) : [String(script.title || "")], hl: Number(intro.hl) || 0, sub: String(intro.sub || ""), tiles: list(intro.emojis).slice(0, 4) },
  });
  list(intro.say).forEach((line, i) => say(2 + i, line));

  let q = 0;
  let asks = 0;
  let polls = 0;
  (script.scenes || []).forEach((scene: any, index: number) => {
    const base = (index + 1) * SCENE;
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
        say(t + 1, line, { marks });
        shown[i] = pair.quote ? 3 : 2;
        breaks.push(t + 2);
        beats.push({ t: t + 2, wait: 350 }); // a quiet moment: a student's question can be answered here
      });
      beats.push({ t: base + 90, view: view(-1, shown), wait: 900 });
    } else if (scene.kind === "teach") {
      const title = words(scene.title);
      const hl = Number(scene.hl) || 0;
      const pairs: any[] = scene.pairs || [];
      const card = (i: number): LiveView => {
        const p = pairs[i];
        return { kind: "teach", title, hl, dots: pairs.length, active: i, pair: p ? { media: String(p.image || p.emoji || "💡"), big: String(p.big || ""), home: String(p.home || ""), sentence: plain(p.sentence) } : null };
      };
      beats.push({ t: base + 1, view: card(0) });
      say(base + 2, scene.say);
      pairs.forEach((pair, i) => {
        const t = base + 10 + i * 10;
        beats.push({ t, view: card(i) });
        say(t + 1, pair.say);
        breaks.push(t + 2);
        beats.push({ t: t + 2, wait: 350 }); // a quiet moment: a student's question can be answered here
      });
    } else if (scene.kind === "quiz") {
      q += 1;
      const options = (scene.options || []).map((text: string, i: number) => ({ letter: LETTERS[i] || String(i + 1), text: String(text) }));
      const quiz = (revealed: boolean): LiveView => ({ kind: "quiz", q: String(scene.q || ""), media: String(scene.image || scene.emoji || ""), options, correct: Number(scene.correct), revealed, line: revealed ? String(scene.line || "") : "" });
      const wrong: Record<string, Line[]> = {};
      for (const [option, texts] of Object.entries(scene.wrongLines || {})) {
        const i = (scene.options || []).indexOf(option);
        if (i >= 0 && Array.isArray(texts)) wrong[String(i)] = texts.map((text) => ({ text, audio: voiceUrl(text) }) as any).filter((l: any) => l.audio);
      }
      cues.push({
        at: base + 50,
        resumeAt: base + 50,
        previewAt: base + 1,
        result: { at: base + 90, key: `q${q}`, wrong },
        exercise: {
          id: `autoclass-${script.id}-q${q}`,
          type: "mcquiz",
          title: `${script.title} · Q${q}`,
          items: [{ title: scene.q, timeLimit: scene.timeLimit || 25, ...(scene.image ? { image: scene.image } : {}), options: (scene.options || []).map((text: string, i: number) => (i === Number(scene.correct) ? { text, isCorrect: true } : { text })) }],
        } as any,
      });
      beats.push({ t: base + 2, view: quiz(false) });
      say(base + 3, scene.ask);
      beats.push({ t: base + 50, stop: true });
      beats.push({ t: base + 51, view: quiz(true), sfx: "/assets/soundeffect/correct.mp3" });
      say(base + 52, scene.reveal);
      beats.push({ t: base + 90, wait: 400 });
    } else if (scene.kind === "ask") {
      asks += 1;
      const id = `ask${asks}`;
      const warm = Boolean(scene.warmup);
      cues.push({
        at: base + 50,
        resumeAt: base + 50,
        ask: { question: scene.q, answer: scene.answer || "", seconds: scene.seconds || 20, ...(warm ? { warmup: true, tag: "Warm-up" } : {}), ...(scene.open && !warm ? { open: true, tag: "Share your idea" } : {}) },
        result: { at: base + 90, key: id, wrong: {} },
        exercise: {
          id: `autoclass-${script.id}-${id}`,
          type: "openanswer",
          autoclass: true,
          title: `${script.title} · ${scene.q}`,
          items: [{ topic: scene.q, correctAnswer: scene.answer || "", sttLanguage: script.tutor?.sttLanguage || "en", timeLimit: scene.seconds || 20 }],
        } as any,
      });
      beats.push({ t: base + 1, view: { kind: "ask", badge: warm ? "Warm-up" : scene.open ? "Share your idea" : "Open question", emoji: String(scene.emoji || ""), q: String(scene.q || "") } });
      say(base + 2, scene.ask);
      beats.push({ t: base + 50, stop: true });
      say(base + 51, scene.reveal);
      beats.push({ t: base + 90, wait: 400 });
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
        const view = (shown: number): LiveView => ({ kind: "explain", eyebrow: /^(yue|zh-hk)/i.test(String(script.voice?.language || "")) ? "大家揀咗" : "You picked", option: String(scene.options[i] || ""), media: String(item.image || item.emoji || "💡"), lines: sayLines.map(untag), shown });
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
      badge: String(outro.badge || "Lesson complete"),
      rows: (outro.rows || []).map((r: any[]) => ({ media: String((r[4] && !String(r[4]).startsWith("scene:") ? r[4] : r[0]) || "✨"), word: String(r[1] || ""), rest: [r[2], r[3]].filter(Boolean).join(" ") })),
      bye: String(outro.bye || ""),
    },
  });
  say(end + 2, outro.say);
  beats.push({ t: end + 90, wait: 1000 });
  beats.push({ t: end + 99, view: null, end: true });

  const tutor = script.tutor
    ? {
        ...script.tutor,
        tommyVideo: payload.tommyVideo || null,
        leadIns: list(script.tutor.leadIns).map(voiceUrl).filter(Boolean),
        leadOuts: list(script.tutor.leadOuts).map(voiceUrl).filter(Boolean),
        breaks,
      }
    : undefined;
  return {
    lesson: {
      title: String(script.title || ""),
      lessonId: String(script.id || payload.id || ""),
      theme: script.theme || "",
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
  };
}
