// What Uncle Tommy says about a question's results (public/autoclass-analysis.js). Nothing is made
// up in class: the lesson render records many short lines per situation (the banks in cues.json);
// this only reads the numbers and picks which lines to play. A line never counts or names anyone.
//
// Situations: noAnswers, singleRight, singleWrong, allRight, noneRight,
// mostRight (>= 70% right), mixed (40% up to 70%), mostWrong (some right, under 40%).

// `urls`: the recordings of the line in order, several when it is said in more than one voice.
export type Line = { text: string; urls?: string[] };
export type PlannedLine = Line & { kind: string };
export type Situation = "noAnswers" | "singleRight" | "singleWrong" | "allRight" | "noneRight" | "mostRight" | "mixed" | "mostWrong";
export type Summary = {
  total: number;
  answered: number;
  right: number;
  silent: number;
  counts: number[];
  wrongTop: number;
  wrongTopCount: number;
  situation: Situation;
};
export type Picker = { next<T>(key: string, list: T[] | null | undefined): T | null };

const MOST_RIGHT = 0.7;
const MIXED = 0.4;
const SILENT_MIN = 2;
const SILENT_SHARE = 0.25;
const MOSTLY_SILENT = 0.5;
const WRONG_MIN = 2;
const SMALL_CLASS = 3;

// results: question_results.results; answerIndex is null for a student who did not answer.
export function summarize(results: { answerIndex?: number | null }[] | null | undefined, optionCount: number, correctIndex: number): Summary {
  const list = Array.isArray(results) ? results.filter(Boolean) : [];
  const counts = Array.from({ length: Math.max(0, optionCount | 0) }, () => 0);
  let answered = 0;
  for (const item of list) {
    const index = item.answerIndex;
    if (Number.isInteger(index) && (index as number) >= 0 && (index as number) < counts.length) {
      counts[index as number] += 1;
      answered += 1;
    }
  }
  const right = counts[correctIndex] || 0;
  const total = Math.max(list.length, answered);
  let wrongTop = -1;
  counts.forEach((count, index) => {
    if (index !== correctIndex && count > 0 && (wrongTop < 0 || count > counts[wrongTop])) wrongTop = index;
  });
  return { total, answered, right, silent: total - answered, counts, wrongTop, wrongTopCount: wrongTop < 0 ? 0 : counts[wrongTop], situation: situationOf(answered, right) };
}

export function situationOf(answered: number, right: number): Situation {
  if (answered === 0) return "noAnswers";
  if (answered === 1) return right ? "singleRight" : "singleWrong";
  if (right === answered) return "allRight";
  if (right === 0) return "noneRight";
  const rate = right / answered;
  if (rate >= MOST_RIGHT) return "mostRight";
  if (rate >= MIXED) return "mixed";
  return "mostWrong";
}

// Each bank plays through in a shuffled order before a line comes round again, and a new round
// never starts with the line just played.
export function makePicker(random: () => number = Math.random): Picker {
  const queues = new Map<string, unknown[]>();
  const last = new Map<string, unknown>();
  return {
    next<T>(key: string, list: T[] | null | undefined): T | null {
      if (!Array.isArray(list) || !list.length) return null;
      if (list.length === 1) return list[0];
      let queue = queues.get(key) as T[] | undefined;
      if (!queue || !queue.length) {
        queue = shuffled(list, random);
        if (queue[0] === last.get(key)) queue.push(queue.shift() as T);
        queues.set(key, queue);
      }
      const item = queue.shift() as T;
      last.set(key, item);
      return item;
    },
  };
}

function shuffled<T>(list: T[], random: () => number): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// banks: { leadIn, <situation>..., someSilent }; wrongLines: { [optionIndex]: Line[] } for this question.
// A missing bank is skipped, so a half-built lesson never breaks the class.
export function plan(
  summary: Summary,
  banks: Record<string, Line[] | undefined> = {},
  wrongLines: Record<string, Line[] | undefined> = {},
  picker: Picker = makePicker(),
  { questionKey = "" }: { questionKey?: string } = {}
): { situation: Situation; lines: PlannedLine[] } {
  const lines: PlannedLine[] = [];
  const add = (key: string, list: Line[] | undefined) => {
    const line = picker.next(key, list);
    if (line) lines.push({ ...line, kind: key.split(":")[0] });
  };
  if (summary.situation !== "noAnswers") add("leadIn", banks.leadIn);
  add(summary.situation, banks[summary.situation]);
  const worthAWord = summary.wrongTopCount >= WRONG_MIN || (summary.total <= SMALL_CLASS && summary.wrongTopCount >= 1);
  if (summary.wrongTop >= 0 && worthAWord) add(`wrong:${questionKey}:${summary.wrongTop}`, wrongLines[summary.wrongTop]);
  const silentCounts = summary.silent >= SILENT_MIN || (summary.total > 0 && summary.silent / summary.total >= SILENT_SHARE);
  const mostlySilent = summary.total > 0 && summary.silent / summary.total >= MOSTLY_SILENT;
  const saidWrong = lines.some((line) => line.kind === "wrong");
  if (summary.answered > 0 && summary.silent > 0 && silentCounts && (!saidWrong || mostlySilent)) {
    if (saidWrong) lines.pop();
    add("someSilent", banks.someSilent);
  }
  return { situation: summary.situation, lines };
}

// Sound files for how the class did (public/autoclass.js RESULT_SOUNDS, without the Web Audio
// chimes): never a buzzer, so a wrong answer never feels like a telling-off.
export const RESULT_SOUND_FILES: Record<string, { src: string; volume: number }> = {
  fanfare: { src: "/assets/soundeffect/login_success.mp3", volume: 0.4 },
  ding: { src: "/assets/soundeffect/user_correct_answer.mp3", volume: 0.55 },
  applauseBig: { src: "/assets/soundeffect/applause-big.mp3", volume: 0.7 },
  applauseMid: { src: "/assets/soundeffect/applause-mid.mp3", volume: 0.55 },
  applauseSoft: { src: "/assets/soundeffect/applause-soft.mp3", volume: 0.4 },
};
const RESULT_SOUNDS: Record<string, string[]> = {
  allRight: ["fanfare", "applauseBig"],
  singleRight: ["fanfare", "applauseBig"],
  mostRight: ["ding", "applauseMid"],
  mixed: ["applauseSoft"],
  mostWrong: ["applauseSoft"],
  noneRight: [],
  singleWrong: [],
  warmup: ["applauseMid"],
  everyoneIn: ["fanfare", "ding", "applauseSoft"],
  // The last page: the winner lands on the podium, or Tommy's thank-you to a class with no points.
  podium: ["fanfare", "applauseBig"],
  thanks: ["applauseMid"],
};
export function resultSounds(situation: string): { src: string; volume: number }[] {
  return (RESULT_SOUNDS[situation] || []).map((name) => RESULT_SOUND_FILES[name]).filter(Boolean);
}
