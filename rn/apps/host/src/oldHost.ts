// On the web the React host stands in for the old host page (worker/host-page.js sends /host.html
// here), so it keeps the old page's sign-in and elderly look in the old page's keys, and follows
// the links into the old page (@lango/core host/oldHost.ts). Nothing here runs in the app.
import "./demoRoom.ts";
import { Platform } from "react-native";
import { OLD_PREFS_KEY, OLD_THEME_KEY, hostLinkFrom, oldPrefsWithLogin, searchWithoutHostLink, type ClassItem, type CourseSummary, type HostLink, type Teacher } from "@lango/core";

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
  if (!web) return { classId: null, courseId: null, elderly: null };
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
  if (!link.classId) return null;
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

// Whether the address carried ?class=, so the app opens on the classes tab to pick it.
export function hasLinkClass(): boolean {
  return !!link.classId;
}
