// The course list by theme, for the host's rows (rn/apps/host/src/stage/CourseRows.tsx). Neither a
// course nor a lesson has a theme of its own: ours are set by hand (knownCourses.ts), any other is read
// from the name and the lesson's id.
import type { CourseSummary } from "./api.ts";
import { knownCourse } from "./knownCourses.ts";

export type CourseTheme = "ai" | "school" | "japanese" | "science" | "chinese" | "skills" | "hongkong" | "festive" | "more";
// How a row's cards look: "wide" a picture with the name under it, "small" the same but smaller,
// "feature" big cards with the words inside, "tall" standing cards, numbered for a series.
export type RowLook = "wide" | "small" | "feature" | "tall";
// A row of the Courses tab: a theme, or one of the fixed ones around them.
export type LibraryRow = { key: "recent" | CourseTheme | "mine" | "all"; look: RowLook; courses: CourseSummary[] };
export type ThemeRow = { theme: CourseTheme; look: RowLook; courses: CourseSummary[] };

// The first that fits wins, so the narrow ones come first ("廣東話學日文" is Japanese, not Chinese).
const RULES: [CourseTheme, RegExp][] = [
  ["festive", /christmas|聖誕|圣诞|クリスマス/i],
  ["ai", /(^|[^A-Za-z])AI([^A-Za-z]|$)|deepfake|scam|人工智能/],
  ["school", /^P\.?[1-6]\b|^[1-6][A-F]\b|\bprimary [1-6]\b/i],
  ["skills", /ielts|workplace|unsdg|interview|debate|money|理財|理财|零用錢|消費/i],
  // By the lesson's series, not "japanese" alone: some science lessons are only taught in Japanese.
  ["japanese", /japanese-\d|日文|日語|日语/i],
  ["science", /trivia|science|冷知識|科學|科学|machine|機械|洗衣機|aviation|animal|nature/i],
  ["hongkong", /hk-|hong ?kong|香港|cha-chaan|茶餐廳|茶餐厅/i],
  ["chinese", /hanzi|寫字|写字|字詞|mandarin|cantonese|普通話|普通话|廣東話|广东话/i],
];
// The order of the rows down the page.
const ORDER: CourseTheme[] = ["ai", "japanese", "science", "school", "skills", "chinese", "hongkong", "festive", "more"];

export function courseTheme(course: CourseSummary): CourseTheme {
  const known = knownCourse(course);
  if (known) return known.theme;
  const text = `${course.name} ${course.lessonId || ""}`.trim();
  return RULES.find(([, words]) => words.test(text))?.[0] || "more";
}

const DIGITS = "一二三四五六七八九十";
// Which lesson of its series a course is, by its name: "（三）", "第 3 課", "Science 3: …".
export function episodeOf(name: string): number | null {
  const found = /[（(]\s*(\d{1,2}|[一二三四五六七八九十])\s*[)）]/.exec(name) || /第\s*(\d{1,2}|[一二三四五六七八九十])\s*[課课]/.exec(name) || /[A-Za-z] (\d{1,2})[:：]/.exec(name);
  if (!found) return null;
  const at = DIGITS.indexOf(found[1]!);
  return at >= 0 ? at + 1 : Number(found[1]);
}

// A series: most of the row has a number and no number comes twice. In order, the rest after.
function inSeries(courses: CourseSummary[]): CourseSummary[] | null {
  const numbered = courses.filter((course) => episodeOf(course.name) != null);
  const numbers = new Set(numbered.map((course) => episodeOf(course.name)));
  if (numbered.length < 2 || numbered.length * 2 < courses.length || numbers.size < numbered.length) return null;
  return [...numbered.sort((a, b) => episodeOf(a.name)! - episodeOf(b.name)!), ...courses.filter((course) => episodeOf(course.name) == null)];
}

// Every course once, in a row with its theme. A theme with one course goes to "more". A series
// stands up, unless the row above does; the others take turns, so rows next to each other look
// different. `above`: the look of the row right above these.
export function themeRows(courses: CourseSummary[], above: RowLook | "" = ""): ThemeRow[] {
  const byTheme = new Map<CourseTheme, CourseSummary[]>();
  for (const course of courses) {
    const theme = courseTheme(course);
    byTheme.set(theme, [...(byTheme.get(theme) || []), course]);
  }
  const lone = new Set([...byTheme].filter(([theme, list]) => theme !== "more" && list.length < 2).map(([theme]) => theme));
  const more = courses.filter((course) => {
    const theme = courseTheme(course);
    return theme === "more" || lone.has(theme);
  });
  let last = above;
  const next = (look: RowLook): RowLook => (last = look);
  return ORDER.flatMap((theme): ThemeRow[] => {
    const list = theme === "more" ? more : lone.has(theme) ? [] : byTheme.get(theme) || [];
    if (!list.length) return [];
    const series = inSeries(list);
    if (series && last !== "tall") return [{ theme, look: next("tall"), courses: series }];
    // Big cards are for pictures: those with one come first, and a row with too few stays wide or small.
    const inOrder = series || list;
    const pictured = inOrder.filter((course) => course.banner);
    const big = last !== "feature" && pictured.length >= 2;
    return [{ theme, look: next(big ? "feature" : last === "wide" ? "small" : "wide"), courses: big ? [...pictured, ...inOrder.filter((course) => !course.banner)] : inOrder }];
  });
}

// The whole Courses tab: what was used lately, each theme, the teacher's own, then everything. No
// row looks like the one above it. When all the courses are the teacher's own, "mine" would only
// repeat "all", so it is left out.
export function libraryRows(courses: CourseSummary[], recent: CourseSummary[]): LibraryRow[] {
  const rows: LibraryRow[] = recent.length ? [{ key: "recent", look: "wide", courses: recent }] : [];
  const above = () => rows[rows.length - 1]?.look ?? "";
  rows.push(...themeRows(courses, above()).map(({ theme, look, courses: list }) => ({ key: theme, look, courses: list })));
  const mine = courses.filter((course) => !course.lessonId || course.mine);
  if (mine.length && mine.length < courses.length) rows.push({ key: "mine", look: above() === "wide" ? "small" : "wide", courses: mine });
  if (courses.length) rows.push({ key: "all", look: above() === "small" ? "wide" : "small", courses });
  return rows;
}
