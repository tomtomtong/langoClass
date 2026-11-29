// Splits one spoken line into pieces that each get their own voice.
//
// Cantonese and Mandarin are both written in Chinese characters, so a TTS model cannot tell from
// the text which one a phrase should be read in: given "第一句，你好，普通話講…" the Cantonese
// voice reads 你好 as nei5 hou2. A lesson that teaches Mandarin in Cantonese marks the Mandarin
// words in the line, and the renderer voices each piece on its own and joins them:
//
//   大家跟我讀：<zh>你好</zh>！       → "大家跟我讀：" (lesson voice) + "你好！" (Mandarin voice)
//
// Tags: <zh>…</zh> Mandarin, <yue>…</yue> Cantonese. Text outside a tag uses the lesson's voice.
// A tag never nests and never spans lines. Lines without tags are one piece, unchanged.
//
// The Worker (lib/autoclass-script.mjs) imports this to check scripts and the render container
// (job.mjs) to voice them, so it must stay free of imports.

export const VOICE_TAGS = { zh: "zh-CN", yue: "yue-HK" };

const TAG = /(<\/?(?:zh|yue)>)/;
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
    const tag = /^<(\/?)(zh|yue)>$/.exec(token);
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

// The line without its tags, as it would be read or shown.
export function stripVoiceTags(text) {
  return String(text ?? "").split(TAG).filter((token) => !/^<\/?(?:zh|yue)>$/.test(token)).join("");
}

// The untagged text of a line (what the lesson voice reads), with tagged phrases left out.
export function untaggedText(text) {
  return String(text ?? "").replace(/<(zh|yue)>[\s\S]*?<\/\1>/g, " ");
}

// → [{ language, text }]: the line cut at its tags, `baseLanguage` for text outside them.
// Adjacent pieces in one voice are joined; a piece with no words (only "！" or a quote mark) goes
// to its neighbour so the voice is never asked to read bare punctuation; the pause or closing mark
// that opens a piece goes back to the piece before it.
export function splitVoiceSegments(text, baseLanguage) {
  const raw = [];
  let language = baseLanguage;
  for (const token of String(text ?? "").split(TAG)) {
    const tag = /^<(\/?)(zh|yue)>$/.exec(token);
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
