// A student's own report at the end of the class (the "my report" PDF on the join page).
//
// The pronunciation score of each "say it with me" go is worked out on the server and, until now,
// dropped after it became a verdict. The room keeps the number (state.session.pron) so that, when the
// class ends, each phone can be told how that student did across the class and how that compares.
//
// The phone never shows a mark while the class runs (practiceVerdict stays a kind word). The report
// the student downloads afterwards does show their scores: each go's own number comes back in their
// answer (mineOf), and this frame carries the average and the level. The comparison is sent only when it is good news (at least half the class is behind the student, and
// there are enough classmates for it to mean something). The server decides this, so a phone cannot
// show more than it was told. Nothing here names another student.
// The pronunciation score (0 to 100) a practice go needs for each verdict (practiceVerdict).
export const PRACTICE_GREAT = 80;
export const PRACTICE_ALMOST = 50;

// A comparison needs this many students with a pronunciation score, the student included.
export const MIN_COMPARE = 4;
const MAX_GOES = 80;

// The dimensions Suntone marks besides the overall score (worker/ai.js evaluatePronunciationDetail).
export const DIMENSIONS = ["pronunciation", "fluency", "integrity", "rhythm", "tone"];
// A word under this score is one to practise again.
export const WEAK_WORD = 60;
const MAX_WEAK = 3;
// A sound or a tone under this score is one to practise again (the weakest few of each go).
export const WEAK_SOUND = 60;

function clamp(value) {
  return Math.max(0, Math.min(100, Math.round(Number(value))));
}

// What one go keeps of Suntone's marking: the dimension scores that came back and the few weakest words.
export function practiceDetail(detail) {
  if (!detail || typeof detail !== "object") return null;
  const out = {};
  for (const key of DIMENSIONS) if (detail[key] != null && Number.isFinite(Number(detail[key]))) out[key] = clamp(detail[key]);
  const weak = (Array.isArray(detail.words) ? detail.words : [])
    .filter((w) => w && typeof w.word === "string" && w.word && Number(w.overall) < WEAK_WORD)
    .sort((a, b) => Number(a.overall) - Number(b.overall))
    .map((w) => w.word.slice(0, 40));
  const unique = [...new Set(weak)].slice(0, MAX_WEAK);
  if (unique.length) out.weak = unique;
  const sounds = weakSounds(detail.words);
  if (sounds.length) out.sounds = sounds;
  return Object.keys(out).length ? out : null;
}

// The few weakest sounds and tones of one go: { word, sound, score }, with tone: true and sound = the
// syllable's romanisation (zoek3) for a tone. Each word and sound once, lowest score first.
function weakSounds(words) {
  const found = [];
  for (const w of Array.isArray(words) ? words : []) {
    const word = typeof w?.word === "string" ? w.word.replace(/[.,!?。，！？、]+$/u, "").slice(0, 40) : "";
    if (!word) continue;
    for (const s of Array.isArray(w.sounds) ? w.sounds : []) {
      const score = Number(s?.score);
      if (typeof s?.sound === "string" && s.sound && Number.isFinite(score) && score < WEAK_SOUND) found.push({ word, sound: s.sound.slice(0, 12), score: clamp(score) });
    }
    const tone = Number(w.tone);
    if (w.tone != null && Number.isFinite(tone) && tone < WEAK_SOUND) found.push({ word, sound: String(w.pinyin || "").slice(0, 12), score: clamp(tone), tone: true });
  }
  const seen = new Set();
  return found
    .sort((a, b) => a.score - b.score)
    .filter((s) => {
      const key = `${s.word}|${s.sound}|${s.tone ? 1 : 0}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, MAX_WEAK);
}

export function recordPronunciation(state, playerId, score, detail) {
  const value = Number(score);
  if (score == null || !playerId || !Number.isFinite(value)) return;
  const kept = state.session.pron && typeof state.session.pron === "object" ? state.session.pron : {};
  state.session.pron = kept;
  const list = Array.isArray(kept[playerId]) ? kept[playerId] : [];
  kept[playerId] = [...list, clamp(value)].slice(-MAX_GOES);
  // The dimensions of each go, for the student's average on each (reportFrames).
  const dims = practiceDetail(detail);
  if (!dims) return;
  const store = state.session.pronDims && typeof state.session.pronDims === "object" ? state.session.pronDims : {};
  state.session.pronDims = store;
  const { weak, sounds, ...numbers } = dims;
  store[playerId] = [...(Array.isArray(store[playerId]) ? store[playerId] : []), numbers].slice(-MAX_GOES);
}

export function pronunciationLevel(average) {
  if (average >= PRACTICE_GREAT) return "great";
  if (average >= PRACTICE_ALMOST) return "almost";
  return "tried";
}

// One "class_report" frame for each student who had a scored go, addressed to that student alone.
export function reportFrames(state) {
  const kept = state?.session?.pron;
  if (!kept || typeof kept !== "object") return [];
  const averages = Object.entries(kept)
    .map(([playerId, list]) => ({ playerId, goes: Array.isArray(list) ? list.length : 0, average: mean(list) }))
    .filter((entry) => entry.goes > 0);
  return averages.map((entry) => {
    const others = averages.filter((other) => other.playerId !== entry.playerId);
    const behind = others.filter((other) => other.average < entry.average).length;
    const share = others.length ? Math.round((behind / others.length) * 100) : 0;
    const compare = averages.length >= MIN_COMPARE && share >= 50;
    const dimensions = averageDimensions(state.session.pronDims?.[entry.playerId]);
    return {
      event: "class_report",
      toPlayer: entry.playerId,
      data: {
        pronunciation: {
          goes: entry.goes,
          level: pronunciationLevel(entry.average),
          progress: Math.round(entry.average),
          ...(Object.keys(dimensions).length ? { dimensions } : {}),
          ...(compare ? { beatPercent: share } : {}),
        },
      },
    };
  });
}

// The student's average on each dimension, over the goes that came back with it.
function averageDimensions(goes) {
  const out = {};
  if (!Array.isArray(goes)) return out;
  for (const key of DIMENSIONS) {
    const values = goes.map((go) => go?.[key]).filter((v) => Number.isFinite(Number(v)));
    if (values.length) out[key] = Math.round(mean(values));
  }
  return out;
}

function mean(list) {
  if (!Array.isArray(list) || !list.length) return 0;
  return list.reduce((sum, value) => sum + (Number(value) || 0), 0) / list.length;
}

// One "class_summary" frame for each student in the class, addressed to that student alone: the lesson's
// name and recap (sent by the host page: room-events.js hostSession), how many students took part and how
// long this student stayed. The phone puts it at the top of the report (useClassReport).
export function summaryFrames(state, now = Date.now()) {
  const session = state?.session;
  const students = Array.isArray(session?.participants) ? session.participants.filter((p) => p?.userId) : [];
  if (!students.length) return [];
  const title = String(session.lessonTitle || "");
  const summary = Array.isArray(session.lessonSummary) ? session.lessonSummary : [];
  return students.map((p) => ({
    event: "class_summary",
    toPlayer: p.userId,
    data: {
      title,
      language: String(session.lessonLanguage || ""),
      summary,
      students: students.length,
      minutes: Number.isFinite(p.joinedAt) ? Math.max(1, Math.round((now - p.joinedAt) / 60000)) : null,
      endedAt: now,
    },
  }));
}
