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
