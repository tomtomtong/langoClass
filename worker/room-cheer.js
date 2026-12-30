// Results cheer: on the results page for a question the students who got it right are on screen, and
// Uncle Tommy thanks a few of them by name. The line is one of a few fixed templates (no model), read in his voice.
//
//   result_cheer { names: [..], lesson: { language } }   host only
//     -> ack { ok, pending } at once; the "result-cheer" job (room.js) reads the line aloud, and the
//        host then gets result_cheer { say, audioContent } (audioContent is null if the voice failed).
//
// Privacy: only names already on the big screen's board, and only to the host.
import { audioRef, clip, done, isHost, languageOf } from "./room-core.js";

export const MAX_CHEER_NAMES = 3;

export function requestCheer(state, data, ctx) {
  if (!isHost(ctx)) return done(state, { ack: { ok: false, error: "Only the host can ask for a cheer." } });
  const names = (Array.isArray(data?.names) ? data.names : [])
    .map((name) => clip(String(name || "").replace(/\s+/g, " ").trim(), 40))
    .filter(Boolean)
    .slice(0, MAX_CHEER_NAMES);
  if (!names.length || !ctx.caps?.speech) return done(state, { ack: { ok: true, pending: false } });
  const language = languageOf(data?.lesson?.language) || "en";
  const lesson = data?.lesson?.id ? { id: clip(data.lesson.id, 60) } : undefined;
  return done(state, {
    ack: { ok: true, pending: true },
    jobs: [{ kind: "result-cheer", language, variant: state.session?.variant || "", names, say: cheerLine(names, language, nextCheer(state, ctx.random || Math.random)), ...(lesson ? { lesson } : {}) }],
  });
}

export function applyCheerJob(state, job, outcome) {
  return done(state, {
    broadcasts: [{
      event: "result_cheer",
      hostOnly: true,
      data: { say: job.say, audioContent: outcome?.audioId ? audioRef(outcome.audioId) : null },
    }],
  });
}

// "Thank you Ada, Bo and Cy: well done!" in the lesson's language. Said after every question, so there
// are several ways to say it (nextCheer goes through them all before one comes back). Each is true for
// a quiz, a speaking turn and a spelling race alike: these students did it right, nothing about speed.
const CHEERS = {
  yue: {
    list: (names) => `${names.slice(0, -1).join("、")} 同 ${names[names.length - 1]}`,
    one: ["{n}，做得好呀，好叻！", "叻呀，{n}！", "{n}，俾個讚你！", "好嘢，{n}！繼續保持呀！", "{n}，你真係有料到！", "嘩，{n}，好犀利呀！", "多謝你呀，{n}，做得好靚！", "{n}，Uncle Tommy 為你拍手！"],
    many: ["多謝 {n}，做得好好！", "叻呀，{n}！", "{n}，俾個讚你哋！", "好嘢，{n}！繼續保持呀！", "{n}，你哋真係有料到！", "嘩，{n}，好犀利呀！", "我要讚下 {n}，做得好靚！", "{n}，Uncle Tommy 為你哋拍手！"],
  },
  zh: {
    list: (names) => `${names.slice(0, -1).join("、")} 和 ${names[names.length - 1]}`,
    one: ["{n}，做得真好，太棒了！", "真厉害，{n}！", "{n}，给你点个赞！", "好样的，{n}！继续保持！", "{n}，你真有一套！", "哇，{n}，太出色了！", "谢谢你，{n}，做得很漂亮！", "{n}，我为你鼓掌！"],
    many: ["谢谢 {n}，做得真好！", "真厉害，{n}！", "{n}，给你们点个赞！", "好样的，{n}！继续保持！", "{n}，你们真有一套！", "哇，{n}，太出色了！", "我要夸夸 {n}，做得很漂亮！", "{n}，我为你们鼓掌！"],
  },
  ja: {
    list: (names) => names.join("さん、"),
    one: ["{n}さん、よくできました！", "すごい、{n}さん！", "{n}さん、いいですね！", "やりましたね、{n}さん！", "{n}さん、さすがです！", "わあ、{n}さん、すばらしい！", "ありがとう、{n}さん！その調子です！", "{n}さんに、拍手！"],
    many: ["{n}さん、よくできました！", "すごい、{n}さん！", "{n}さん、いいですね！", "やりましたね、{n}さん！", "{n}さん、さすがです！", "わあ、{n}さん、すばらしい！", "ありがとう、{n}さん！その調子です！", "{n}さんに、拍手！"],
  },
  en: {
    list: (names) => `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`,
    one: ["Well done, {n}!", "Brilliant, {n}! Keep it up!", "{n}, that was great!", "Nice work, {n}!", "Thumbs up for {n}!", "Wow, {n}, you really know this!", "A big clap for {n}!", "Thank you, {n}! Lovely work!"],
    many: ["Well done, {n}!", "Brilliant, {n}! Keep it up!", "{n}, that was great!", "Nice work, {n}!", "Thumbs up for {n}!", "Wow, {n}, you really know this!", "A big clap for {n}!", "Thank you, {n}! Lovely work!"],
  },
};
export const CHEER_COUNT = 8;

export function cheerLine(names, language, index = 0) {
  const cheers = CHEERS[language] || CHEERS.en;
  const list = names.length === 1 ? names[0] : cheers.list(names);
  const lines = names.length === 1 ? cheers.one : cheers.many;
  // A function, so a "$" in a name is said as it is.
  return lines[index % lines.length].replace("{n}", () => list);
}

// Which wording comes next in this room: a shuffled round of all of them, and a new round never starts
// with the one just said. Kept in the room's state, so it holds over a sleep and the next lesson.
function nextCheer(state, random) {
  let left = Array.isArray(state.cheersLeft) ? state.cheersLeft : [];
  if (!left.length) {
    left = Array.from({ length: CHEER_COUNT }, (_, i) => i);
    for (let i = left.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [left[i], left[j]] = [left[j], left[i]];
    }
    if (left[0] === state.cheerLast) left.push(left.shift());
  }
  const [index, ...rest] = left;
  state.cheersLeft = rest;
  state.cheerLast = index;
  return index;
}
