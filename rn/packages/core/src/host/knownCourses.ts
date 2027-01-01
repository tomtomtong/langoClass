// The theme and audience of the courses we have, set by hand on 2026-12-30 after going through what
// is in each one. By courseKey(), so a new name changes nothing. A course that is not here is read
// from its words (courseThemes.ts, courseTags.ts), until teachers can set tags in the CMS.
import type { CourseSummary } from "./api.ts";
import type { Audience } from "./courseTags.ts";
import type { CourseTheme } from "./courseThemes.ts";

// english: it teaches English, whatever it is about.
export type KnownCourse = { theme: CourseTheme; audience: Audience; english?: true };

const KNOWN: Record<string, KnownCourse> = {
  // Courses made in the CMS.
  "-30": { theme: "science", audience: "secondary" }, // Aviation Course: how a jet engine works
  "-33": { theme: "skills", audience: "secondary", english: true }, // Debate Basics: Motions and PEEL
  "-77": { theme: "ai", audience: "everyone" }, // AI 智慧生活
  "-80": { theme: "ai", audience: "secondary" }, // AI 智慧生活（學生版）
  "-82": { theme: "school", audience: "primary", english: true }, // 6A: neither ... nor
  "-83": { theme: "school", audience: "primary", english: true }, // P1 My favourite things
  "-84": { theme: "school", audience: "primary", english: true }, // P1 Shapes and numbers
  "-85": { theme: "skills", audience: "adults" }, // Research Interview Skills: university research
  "-86": { theme: "school", audience: "primary", english: true }, // P6 Wonders of nature
  "-87": { theme: "ai", audience: "everyone" }, // Demo：唔好俾 AI 呃到你
  "-88": { theme: "skills", audience: "seniors" }, // 生活電器：用洗衣機, a lesson from the 老友記 series
  // Autoclass lessons.
  "autoclass:animal-homes": { theme: "science", audience: "primary", english: true },
  "autoclass:dont-get-fooled-by-ai": { theme: "ai", audience: "everyone" },
  "autoclass:hanzi-p1-01-ren": { theme: "chinese", audience: "primary" },
  "autoclass:hanzi-story-writing": { theme: "chinese", audience: "primary" },
  "autoclass:hk-nostalgia": { theme: "hongkong", audience: "seniors" },
  "autoclass:ielts-adults-01": { theme: "skills", audience: "adults", english: true },
  "autoclass:japanese-1-hello": { theme: "japanese", audience: "everyone" },
  "autoclass:japanese-3-animals-colors": { theme: "japanese", audience: "everyone" },
  "autoclass:japanese-6-anime-classics": { theme: "japanese", audience: "everyone" },
  "autoclass:kids-trivia-1-animals": { theme: "science", audience: "primary" },
  "autoclass:kids-trivia-2-body": { theme: "science", audience: "primary" },
  "autoclass:kids-trivia-3-space-earth": { theme: "science", audience: "primary" },
  "autoclass:run-trivia-1-flying": { theme: "science", audience: "primary" },
  "autoclass:run-trivia-2-arms": { theme: "science", audience: "primary" },
  "autoclass:run-trivia-3-start": { theme: "science", audience: "primary" },
  "autoclass:run-trivia-4-horse": { theme: "science", audience: "primary" },
  "autoclass:run-trivia-5-marathon": { theme: "science", audience: "primary" },
  "autoclass:little-gita-1-courage-to-try": { theme: "more", audience: "primary", english: true },
  "autoclass:unsdg-workplace-demo": { theme: "skills", audience: "adults" },
};

export function knownCourse(course: CourseSummary): KnownCourse | null {
  const key = course.lessonId ? `autoclass:${course.lessonId}` : String(course.id);
  return Object.hasOwn(KNOWN, key) ? KNOWN[key]! : null;
}
