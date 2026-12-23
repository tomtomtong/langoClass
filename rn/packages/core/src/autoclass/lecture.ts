// Lecture mode: an autoclass lesson for a hall, where nobody answers on a phone. Tommy teaches as usual; at a
// question the class thinks or puts hands up, then he goes on. A phone is only for asking him questions. The
// lesson is the interactive one: what cannot be done without phones is left out here, and so are the sentences
// that tell the class to use them.
import { sayBackMs } from "./live.ts";

// Races and play-along machines happen on the phones only.
const PHONE_SCENES = ["spell", "write", "appliance"];
export function lectureScenes(scenes: any[] | undefined): any[] {
  return (scenes || []).filter((scene) => !PHONE_SCENES.includes(scene?.kind));
}

// A hall has more people than a class, so Q&A time takes more questions than the usual three.
export const LECTURE_QA_ANSWERS = 6;
// Time to think before the answer shows.
export const LECTURE_THINK_MS = 8000;

// How long everyone gets to say a sentence together.
export function togetherMs(sentence: unknown): number {
  return sayBackMs(sentence) + 1500;
}

// "Pick on your phone!", "Tap the microphone and say…", in the languages lessons are taught in, and a promise of
// a game a lecture does not play.
const PHONE_TASKS = [
  /用手[機机].{0,6}(揀|拣|選|选|撳|答|講|讲|说|投)/u,
  /[撳點点].{0,8}(咪高峰|麦克风)/u,
  /手[機机][會会]亮|撳答案|撳下投票|撳一個|先拿手机/u,
  /(?<!when you join )\bon your phone\b|\bkeep your phone\b/iu,
  /\btap (the microphone|on your phone|your (pick|choice|answer))\b/iu,
  /スマホで.{0,4}(答|選|言)|マイクを押して/u,
  /串字比賽|spelling race/iu,
];

// One sentence of a line (LiveChunk.text). A question, or an option ("A，…"), is what the lesson asks about, even
// if a phone is in it.
export function isPhoneTask(sentence: string): boolean {
  const text = String(sentence || "").replace(/<\/?(zh|yue|en)>|⏸/g, "").trim();
  if (/^(tap the microphone|撳個?咪高峰|マイクを押して)/iu.test(text)) return true; // "Tap the microphone and say: How much is this?"
  if (/[?？]$/u.test(text) || /^[A-DＡ-Ｄ]\s*[,，、.．:：]/u.test(text)) return false;
  return PHONE_TASKS.some((task) => task.test(text));
}
