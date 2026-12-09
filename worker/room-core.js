// Small helpers shared by the room event modules (room-events.js and
// room-open-answer.js), kept here so the two never import each other.

// The shape every room event handler returns.
export function done(state, extra = {}) {
  if (extra.timer) state && (state.timer = extra.timer);
  if (extra.clearTimer && state) delete state.timer;
  return {
    state,
    ack: extra.ack,
    broadcasts: extra.broadcasts || [],
    direct: extra.direct || [],
    attachment: extra.attachment || null,
    timer: extra.timer || null,
    clearTimer: !!extra.clearTimer,
    jobs: extra.jobs || [],
    // Things to ask the group this room is linked to (worker/room-group.js); room.js does them.
    groupOps: extra.groupOps || [],
    deferAck: !!extra.deferAck,
    ackSemester: !!extra.ackSemester,
  };
}

export function isHost(ctx) {
  return ctx.role === "host";
}

export function isStudent(ctx) {
  return !!ctx.playerId && (ctx.role === "session_player" || ctx.role === "player");
}

// Audio lives in the room's own table, not in the room state; payloads carry
// a reference that the Durable Object fills in for host sockets.
export function audioRef(id) {
  return `audio:${id}`;
}

// A copy of `data` with every top-level audio reference ("audio:<id>") filled in by `load`: the host
// gets the sound itself (audioContent, questionAudioContent, announcementAudio, ...). Fields named
// one by one were missed once, and the host got the reference as text.
export function resolveAudioRefs(data, load) {
  const next = { ...data };
  for (const [key, value] of Object.entries(next)) {
    if (typeof value === "string" && /^audio:[A-Za-z0-9_-]+$/.test(value)) next[key] = load(value);
  }
  return next;
}

export function languageOf(value) {
  const code = String(value || "").trim().toLowerCase().split(/[-_]/)[0];
  return /^[a-z]{2,3}$/.test(code) ? code : "";
}

export function clip(value, max) {
  return String(value || "").trim().slice(0, max);
}

// A line Tommy says in Chinese is read by a voice that cannot read romanisation (Jyutping such as
// "syun1 coi3 jyu4", or pinyin) or markup tags (<yue>, 《yue》, 【yue】), and the class sees it on
// screen too. The prompts ask for none (NO_ROMANISATION) and dropRomanisation takes out any that slips through.
export const NO_ROMANISATION =
  "Chinese characters only: never add Jyutping, Yale or pinyin (letters with tone numbers like syun1 coi3, or tone marks like nǐ hǎo), and never add language or markup tags (like <yue>, </yue>, <zh>, 《yue》, 【yue】). A voice reads this aloud and cannot read them.";
const TONE_MARK = "āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ";
const SYLLABLE = `(?:[a-z]{1,6}[1-6]|[A-Z][a-z]{1,5}[1-6]|[a-zA-ZüÜ]*[${TONE_MARK}][a-zA-ZüÜ${TONE_MARK}]*)`;
const ROMANISED = new RegExp(`(?<![A-Za-z0-9])${SYLLABLE}(?:[\\s'-]+${SYLLABLE})*(?![A-Za-z0-9])`, "g");
const SPEECH_TAGS = /(?:[<《〈【\[]\s*\/?\s*(?:yue|zh|zh-cn|zh-hk|en|cantonese|mandarin)\s*[>》〉】\]]|<\/?(?:yue|zh|en)\b[^>]*>)/gi;

export function stripSpeechTags(text) {
  return String(text || "")
    .replace(SPEECH_TAGS, "")
    .replace(/《\s*》|【\s*】|<\s*>|\[\s*\]/g, "");
}

export function dropRomanisation(text) {
  const cleaned = stripSpeechTags(text);
  if (!/[㐀-鿿]/.test(cleaned)) return cleaned.replace(/\s{2,}/g, " ").trim(); // English lines keep words, still drop stray voice tags
  return cleaned
    .replace(ROMANISED, "")
    .replace(/[（(]\s*[）)]|「\s*」|“\s*”/g, "")
    .replace(/\s+([，。！？、；：」』）)])/g, "$1")
    .replace(/([「『（(])\s+/g, "$1")
    .replace(/([㐀-鿿])\s+(?=[㐀-鿿])/g, "$1")
    .replace(/([，、])(?=[，。！？、])/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}
