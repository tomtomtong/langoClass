// A course's tags, for its card and for the filter on the Courses tab: what it is about, who it is
// for and how it is taught. Our own courses have them set by hand (knownCourses.ts). Any other is read
// from its words: the theme as in courseThemes.ts, the audience and whether it teaches English from the
// name, the lesson's id and the description. A course that does not say who it is for gets no audience tag, rather than a wrong one.
import type { CourseSummary } from "./api.ts";
import { courseTheme, type CourseTheme } from "./courseThemes.ts";
import { knownCourse } from "./knownCourses.ts";

export type Audience = "primary" | "secondary" | "adults" | "seniors" | "everyone";
export type CourseTag = `audience.${Audience}` | `theme.${Exclude<CourseTheme, "school" | "more">}` | "theme.english" | "form.auto" | "form.exercises";

// The first that fits wins. The name comes first in the text, so ^ is the start of the name.
const AUDIENCES: [Audience, RegExp][] = [
  ["seniors", /老友記|老友记|長者|长者|elderly|nostalgia|\bseniors?\b/i],
  ["primary", /^P\.?[1-6]\b|^[1-6][A-F]\b|\bprimary [1-6]\b|小[一二三四五六]|小學|小学|\bkids\b|little-gita/i],
  ["secondary", /中學|中学|\bsecondary\b|\bDSE\b|學生版|学生版/i],
  ["adults", /ielts|workplace|\bat work\b|aviation|interview|職場|职场/i],
  ["everyone", /大眾|大众|全家|family|japanese-\d|學日文|christmas|聖誕|呃到你|呃人|ai-scam|fooled-by-ai/i],
];

const words = (course: CourseSummary) => `${course.name} ${course.lessonId || ""} ${course.description}`.trim();

export function courseAudience(course: CourseSummary): Audience | null {
  const known = knownCourse(course);
  if (known) return known.audience;
  const text = words(course);
  return AUDIENCES.find(([, sign]) => sign.test(text))?.[0] ?? null;
}

function teachesEnglish(course: CourseSummary): boolean {
  const known = knownCourse(course);
  return known ? !!known.english : /\benglish\b|ielts|英文|英語|英语/i.test(words(course));
}

// The tags in the order a card shows them. "Primary school" as a theme says the same as the audience.
export function courseTags(course: CourseSummary): CourseTag[] {
  const theme = courseTheme(course);
  const audience = courseAudience(course);
  return [...(theme === "school" || theme === "more" ? [] : [`theme.${theme}` as const]), ...(teachesEnglish(course) ? ["theme.english" as const] : []), ...(audience ? [`audience.${audience}` as const] : []), course.lessonId ? "form.auto" : "form.exercises"];
}

// The buttons over the list, in this order.
const FILTERS: CourseTag[] = [
  "audience.primary", "audience.secondary", "audience.adults", "audience.seniors", "audience.everyone",
  "theme.english", "theme.ai", "theme.japanese", "theme.science", "theme.skills", "theme.chinese", "theme.hongkong", "theme.festive",
  "form.auto", "form.exercises",
];

// The tags worth a button: on two courses or more, and not on all of them.
export function tagFilters(courses: CourseSummary[]): CourseTag[] {
  const count = new Map<CourseTag, number>();
  for (const course of courses) for (const tag of courseTags(course)) count.set(tag, (count.get(tag) || 0) + 1);
  return FILTERS.filter((tag) => (count.get(tag) || 0) >= 2 && count.get(tag)! < courses.length);
}
