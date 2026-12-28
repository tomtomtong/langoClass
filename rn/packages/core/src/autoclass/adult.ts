// The lessons for adult learners (Lango IELTS, Life & Work): the big screen shows them in navy, cream and teal,
// all in English, with the grown-up cast (public/autoclass-ielts.css is the same look on the web page).
const ADULT_LESSONS = ["ielts-adults-01"];

export function isAdultLesson(lessonId?: string | null): boolean {
  return ADULT_LESSONS.includes(String(lessonId || ""));
}

// A person as drawn in one of the cast's strips: six square poses side by side.
export type CastName = "tommy" | "jessica" | "dan" | "ryan" | "chris";
export type CastLook = "suit" | "smart-casual";
export const CAST_POSES = { wave: 0, present: 1, think: 2, tablet: 3, point: 4, thumbsUp: 5 } as const;
export type CastPose = keyof typeof CAST_POSES;
export type CastShot = { who: CastName; look: CastLook; pose: CastPose; name: string };

export function castArt(who: CastName, look: CastLook): string {
  return `/assets/autoclass/story-poses/workplace/${look}/${who}.webp`;
}

// Where a strip sits behind a square window `size` wide, so that only this pose shows. `zoom` is how close the
// shot is: 1 shows the whole figure, 2 the head to the waist.
export function castCrop(pose: CastPose, size: number, zoom = 1): { left: number; top: number; width: number; height: number } {
  return { left: -((CAST_POSES[pose] + 0.5) * zoom - 0.5) * size, top: 0, width: 6 * zoom * size, height: zoom * size };
}

// What Tommy does with his hands while he says a sentence: the sentence decides, and where it does not he goes through
// a few gestures (`n` counts his sentences), so that he never stands still.
const TALKING: CastPose[] = ["present", "point", "present", "tablet"];
export function coachPose(sentence: string, n: number): CastPose {
  const said = sentence.trim();
  if (/^(welcome|hello|good morning)\b/i.test(said)) return "wave";
  if (/\b(well done|good work|exactly|that works|thank you|thanks)\b/i.test(said)) return "thumbsUp";
  if (said.endsWith("?")) return "think";
  if (/\b(step|look|first|second|third|here)\b/i.test(said)) return "point";
  return TALKING[Math.max(0, n) % TALKING.length]!;
}

// Who is heard when in a listening clip, in seconds: the speaker gestures and the other one listens.
type ClipTurn = { from: number; who: CastName; pose: CastPose };
const CLIP_TURNS: Record<string, ClipTurn[]> = {
  "ielts-01-interview.mp3": [
    { from: 0, who: "jessica", pose: "present" },
    { from: 4.4, who: "dan", pose: "present" },
    { from: 8.3, who: "jessica", pose: "present" },
    { from: 12.8, who: "dan", pose: "present" },
    { from: 16, who: "dan", pose: "point" },
    { from: 19.5, who: "dan", pose: "thumbsUp" },
  ],
  "ielts-01-handover.mp3": [
    { from: 0, who: "ryan", pose: "present" },
    { from: 5.7, who: "chris", pose: "tablet" },
    { from: 9.5, who: "chris", pose: "present" },
    { from: 14, who: "ryan", pose: "thumbsUp" },
    { from: 16.5, who: "ryan", pose: "present" },
  ],
};
export function clipTurn(src: string, seconds: number): ClipTurn | null {
  const turns = CLIP_TURNS[src.split("/").pop() || ""] || [];
  return turns.filter((turn) => turn.from <= seconds).pop() || null;
}

// The two people heard in a listening clip.
const DAN_AND_JESSICA: CastShot[] = [
  { who: "jessica", look: "suit", pose: "tablet", name: "Jessica" },
  { who: "dan", look: "smart-casual", pose: "present", name: "Dan" },
];
const CLIP_CAST: Record<string, CastShot[]> = {
  "ielts-01-interview.mp3": DAN_AND_JESSICA,
  "ielts-01-handover.mp3": [
    { who: "ryan", look: "suit", pose: "tablet", name: "Ryan" },
    { who: "chris", look: "smart-casual", pose: "present", name: "Chris" },
  ],
};
export function clipCast(lessonId: string, src: string): CastShot[] {
  return isAdultLesson(lessonId) ? CLIP_CAST[src.split("/").pop() || ""] || [] : [];
}

// The questions Jessica asks as the examiner, in her own recordings. A question changed since is Tommy's again.
const INTERVIEW: Record<string, string> = {
  "What do you usually do before you start work or study?": "/assets/autoclass/ielts-01/question.mp3",
  "When do you find it easiest to concentrate?": "/assets/autoclass/ielts-01/transfer.mp3",
};
export function interviewAudio(lessonId: string, question: string): string {
  return isAdultLesson(lessonId) ? INTERVIEW[question] || "" : "";
}
