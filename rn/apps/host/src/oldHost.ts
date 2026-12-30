// On the web the React host stands in for the old host page (worker/host-page.js sends /host.html
// here), so it keeps the old page's sign-in and elderly look in the old page's keys, and follows
// the links into the old page (@lango/core host/oldHost.ts). Nothing here runs in the app.
import "./demoRoom.ts";
import { Platform } from "react-native";
import { OLD_PREFS_KEY, OLD_THEME_KEY, autoclassCourseOf, hostLinkFrom, oldPrefsWithLogin, searchWithoutHostLink, type ClassItem, type CourseSummary, type HostLink, type Teacher } from "@lango/core";
import { fetchLessonScript } from "./lessonScript.ts";

const web = Platform.OS === "web" && typeof window !== "undefined";

export function readOld(key: string): string | null {
  if (!web) return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeOld(key: string, value: string) {
  if (!web) return;
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode */
  }
}

// The old page, the CMS and the autoclass page see this sign-in (or that the teacher signed out).
export function shareLogin(teacher: Teacher | null) {
  if (!web) return;
  const raw = readOld(OLD_PREFS_KEY);
  if (!teacher && !raw) return;
  writeOld(OLD_PREFS_KEY, oldPrefsWithLogin(raw, teacher));
}

export function shareElderly(elderly: boolean) {
  writeOld(OLD_THEME_KEY, elderly ? "elderly" : "standard");
}

// Read once when the page loads and taken off the address bar, so a reload or Back starts fresh
// (like public/host.js hostDeepLink).
const link: HostLink = (() => {
  if (!web) return { classId: null, courseId: null, lessonId: null, elderly: null };
  const found = hostLinkFrom(window.location.search);
  const rest = searchWithoutHostLink(window.location.search);
  if (rest !== window.location.search) {
    try {
      window.history.replaceState(window.history.state, "", window.location.pathname + rest + window.location.hash);
    } catch {
      /* leave the address as it is */
    }
  }
  return found;
})();

export const linkElderly = link.elderly;

// The class the link opens, once: picked as soon as the class list is in.
export function takeLinkClass(classes: ClassItem[]): ClassItem | null {
  if (!link.classId || link.lessonId) return null; // with a lesson it is only the class to choose
  const found = classes.find((item) => String(item.id) === link.classId) || null;
  link.classId = null;
  return found;
}

// The course the link picks, once: when the teacher starts the class.
export function takeLinkCourse(courses: CourseSummary[]): CourseSummary | null {
  if (!link.courseId) return null;
  const found = courses.find((item) => Number(item.id) === link.courseId) || null;
  link.courseId = null;
  return found;
}

// The autoclass lesson the link opens, as soon as the course list is in. It stays the link's until
// the teacher leaves or starts it (doneLinkLesson), because signing in can mount the courses screen
// twice, and the one that goes away must not use the link up.
// The list has published lessons only, but a link plays any lesson that is not taken down, so one that
// is not on it is read from its script. One that cannot be played goes to the old lesson page, which
// says what is wrong.
export async function linkLesson(courses: CourseSummary[], teacher: Teacher | null): Promise<CourseSummary | null> {
  const id = link.lessonId;
  if (!id) return null;
  const listed = courses.find((item) => item.lessonId === id);
  if (listed) return listed;
  try {
    const res = await fetchLessonScript("", id, teacher);
    const data = res.ok ? await res.json() : null;
    if (data?.script) return autoclassCourseOf(id, data);
  } catch {
    /* offline: the old page has its own way to try again */
  }
  if (web) window.location.replace(`/autoclass.html?${new URLSearchParams({ lesson: id, legacy: "1" })}`);
  return null;
}

// The class a lesson's link names (/autoclass.html?lesson=…&class=5), to choose for it.
export function linkLessonClass(classes: ClassItem[]): ClassItem | null {
  return (link.lessonId && classes.find((item) => String(item.id) === link.classId)) || null;
}

// The teacher left the link's lesson or started it: coming back to the courses does not open it again.
export function doneLinkLesson() {
  if (link.lessonId) link.classId = null;
  link.lessonId = null;
}

// The lesson the address carried, for the family host: only one on its own list opens there.
export function linkLessonId(): string {
  return link.lessonId || "";
}

// Back from signing in (app/play/sign-in.tsx): the courses tab opens with the lesson it was for.
export function setLinkLesson(id: string) {
  link.lessonId = id || null;
}

// Whether the address carried a lesson, so the app opens on the courses tab with it picked.
export function hasLinkLesson(): boolean {
  return !!link.lessonId;
}

// Whether the address carried ?class=, so the app opens on the classes tab to pick it.
export function hasLinkClass(): boolean {
  return !!link.classId;
}
