// Splits one spoken line into pieces that each get their own voice.
//
// Cantonese and Mandarin are both written in Chinese characters, so a TTS model cannot tell from
// the text which one a phrase should be read in: given "第一句，你好，普通話講…" the Cantonese
// voice reads 你好 as nei5 hou2. A lesson that teaches Mandarin in Cantonese marks the Mandarin
// words in the line, and the renderer voices each piece on its own and joins them:
//
//   大家跟我讀：<zh>你好</zh>！       → "大家跟我讀：" (lesson voice) + "你好！" (Mandarin voice)
//
// Tags: <zh>…</zh> Mandarin, <yue>…</yue> Cantonese, <en>…</en> English (an English word in a Japanese-voiced
// lesson that teaches English). Text outside a tag uses the lesson's voice.
// A tag never nests and never spans lines. Lines without tags are one piece, unchanged.
//
// The Worker (lib/autoclass-script.mjs) imports this to check scripts and the render container
// (job.mjs) to voice them, so it must stay free of imports.

export const VOICE_TAGS = { zh: "zh-CN", yue: "yue-HK", en: "en-US" };

const TAG = /(<\/?(?:zh|yue|en)>)/;
const LETTER = /[\p{L}\p{N}]/u;
// Pauses and closing marks that belong to the piece before them, not to a new voice.
const LEADING_BREAK = /^[\s，。、！？；：,.!?;:）」』】》]+/u;

export function hasVoiceTags(text) {
  return TAG.test(String(text ?? ""));
}

// "" when the tags are well formed, else a short reason.
export function voiceTagProblem(text) {
  let open = null;
  let inside = "";
  for (const token of String(text ?? "").split(TAG)) {
    const tag = /^<(\/?)(zh|yue|en)>$/.exec(token);
    if (!tag) {
      if (open) inside += token;
      continue;
    }
    const [, closing, name] = tag;
    if (!closing) {
      if (open) return `<${name}> inside <${open}>: tags cannot nest.`;
      open = name;
      inside = "";
    } else {
      if (open !== name) return `</${name}> with no <${name}> before it.`;
      if (!LETTER.test(inside)) return `<${name}></${name}> has no words in it.`;
      open = null;
    }
  }
  return open ? `<${open}> is never closed.` : "";
}

// The line without its tags (and pause marks, ⏸), as it would be read or shown.
export function stripVoiceTags(text) {
  return stripPauseMarks(String(text ?? "").split(TAG).filter((token) => !/^<\/?(?:zh|yue|en)>$/.test(token)).join(""));
}

// The untagged text of a line (what the lesson voice reads), with tagged phrases left out.
export function untaggedText(text) {
  return String(text ?? "").replace(/<(zh|yue|en)>[\s\S]*?<\/\1>/g, " ");
}

// → [{ language, text }]: the line cut at its tags, `baseLanguage` for text outside them.
// Adjacent pieces in one voice are joined; a piece with no words (only "！" or a quote mark) goes
// to its neighbour so the voice is never asked to read bare punctuation; the pause or closing mark
// that opens a piece goes back to the piece before it.
export function splitVoiceSegments(text, baseLanguage) {
  const raw = [];
  let language = baseLanguage;
  for (const token of String(text ?? "").split(TAG)) {
    const tag = /^<(\/?)(zh|yue|en)>$/.exec(token);
    if (tag) language = tag[1] ? baseLanguage : VOICE_TAGS[tag[2]];
    else if (token) raw.push({ language, text: token });
  }

  const pieces = [];
  let carry = "";
  for (const piece of raw) {
    if (!LETTER.test(piece.text)) {
      if (pieces.length) pieces[pieces.length - 1].text += piece.text;
      else carry += piece.text;
      continue;
    }
    pieces.push({ language: piece.language, text: carry + piece.text });
    carry = "";
  }
  if (carry && !pieces.length) return [];

  for (let i = 1; i < pieces.length; i++) {
    const lead = LEADING_BREAK.exec(pieces[i].text)?.[0];
    if (!lead) continue;
    pieces[i - 1].text += lead;
    pieces[i].text = pieces[i].text.slice(lead.length);
  }

  const merged = [];
  for (const piece of pieces) {
    const text = piece.text.trim();
    if (!text) continue;
    const last = merged[merged.length - 1];
    if (last && last.language === piece.language) last.text = `${last.text} ${text}`.trim();
    else merged.push({ language: piece.language, text });
  }
  return merged;
}

// ---- Pauses: a line said the way a teacher says it ----
//
// One recording per line runs three or four sentences together, and a quiz question reads its four
// options in one breath. The live players say a line in chunks instead, one recording each, with a
// pause after each chunk that fits what was just said:
//
//   a full stop or "!"        PAUSE_MS.sentence  a breath
//   a question                PAUSE_MS.question  time to think
//   "……"                      PAUSE_MS.trail     a held moment
//   ⏸ (written in a line)     PAUSE_MS.mark      a pause the writer asked for
//   an option (A, B…)         PAUSE_MS.option    before and after each option
//   "答案係 / The answer is"   PAUSE_MS.answer    a beat of suspense before the answer
//
// The last chunk has no pause (the player's gap between lines follows). A line with nothing to cut
// is one chunk with its own text, so it keeps the recording it had. A cut never falls inside a
// <zh>…</zh> / <yue>…</yue> tag; a chunk with tags is voiced in pieces as any line is.

export const PAUSE_MARK = "⏸";
export const PAUSE_MS = { sentence: 450, question: 1100, trail: 800, mark: 900, option: 700, answer: 900 };

const ENDS = /[。！？!?…]/;
const CLOSERS = /[」』）)"'”’》]/;
const OPTION_START = /^[A-D](?:[，,、.:：)）]|\s)/;
const ANSWER_LEAD = /^((?:正確)?答案(?:就)?係|The (?:right |correct )?answer is)\s*/i;
// After the lead, words that make it a question ("答案係咪…") rather than the answer.
const NOT_AN_ANSWER = /^(?:咪|唔|乜|邊|咩|點|not\b)/i;
// A "." after an option letter or a short title is not the end of a sentence.
const NOT_A_STOP = /(?:^|\s)(?:[A-Za-z]|Mr|Mrs|Ms|Dr|St|vs|etc|e\.g|i\.e)\.$/i;

export function stripPauseMarks(text) {
  return String(text ?? "").split(PAUSE_MARK).join("");
}

// → [{ text, pause }]: the line cut where a teacher would stop, `pause` in ms after each chunk.
export function pauseChunks(text) {
  const src = String(text ?? "").trim();
  if (!src) return [];
  const chunks = [];
  let buf = "";
  let inTag = false;
  const cut = (pause) => {
    const piece = buf.trim();
    buf = "";
    if (LETTER.test(stripVoiceTags(piece))) {
      chunks.push({ text: piece, pause });
    } else if (chunks.length) {
      // bare punctuation, or a pause with nothing before it: it belongs to the chunk before
      const last = chunks[chunks.length - 1];
      if (piece) last.text += piece;
      last.pause = Math.max(last.pause, pause);
    } else buf = piece;
  };
  for (let i = 0; i < src.length; ) {
    const tag = /^<\/?(?:zh|yue|en)>/.exec(src.slice(i));
    if (tag) {
      inTag = tag[0][1] !== "/";
      buf += tag[0];
      i += tag[0].length;
      continue;
    }
    const ch = src[i++];
    if (ch === PAUSE_MARK) {
      if (!inTag) cut(PAUSE_MS.mark);
      continue;
    }
    buf += ch;
    if (inTag) continue;
    const stop = ENDS.test(ch) || (ch === "." && (i >= src.length || /\s/.test(src[i])) && !NOT_A_STOP.test(buf));
    if (!stop) continue;
    while (i < src.length && (ENDS.test(src[i]) || CLOSERS.test(src[i]))) buf += src[i++];
    // A question inside quotes is someone else's, not one put to the class: only a breath after it.
    const end = buf.trimEnd();
    cut(/[？?]$/.test(end) ? PAUSE_MS.question : /…$/.test(end) ? PAUSE_MS.trail : PAUSE_MS.sentence);
  }
  cut(0);
  if (!chunks.length) return [{ text: stripPauseMarks(src).trim(), pause: 0 }];

  const out = [];
  for (const chunk of chunks) {
    const lead = ANSWER_LEAD.exec(chunk.text);
    const rest = lead ? chunk.text.slice(lead[0].length) : "";
    if (lead && LETTER.test(stripVoiceTags(rest)) && !NOT_AN_ANSWER.test(rest)) {
      out.push({ text: `${lead[1]}……`, pause: PAUSE_MS.answer });
      out.push({ text: rest, pause: chunk.pause });
    } else out.push(chunk);
  }
  out.forEach((chunk, i) => {
    if (!OPTION_START.test(stripVoiceTags(chunk.text))) return;
    chunk.pause = Math.max(chunk.pause, PAUSE_MS.option);
    if (i > 0) out[i - 1].pause = Math.max(out[i - 1].pause, PAUSE_MS.option);
  });
  out[out.length - 1].pause = 0;
  // Nothing was cut: the line as it is, so it keeps its recording.
  if (out.length === 1 && !src.includes(PAUSE_MARK)) return [{ text: src, pause: 0 }];
  return out;
}
