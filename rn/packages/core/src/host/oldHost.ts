// What the web host shares with the old host page (public/host.js, host-theme.js), now that
// /host.html sends teachers here (worker/host-page.js):
// - the sign-in: the old page, the CMS and the autoclass page read { token, user } from
//   localStorage "lango_host_prefs", so the React host keeps it there too;
// - the elderly look the old page saved in "lango_host_theme";
// - the links into the host: ?class=5&course=12 from the CMS home page, ?course=…&section=… from
//   the session page, ?theme=elderly|standard from the old /hk links, and ?open=<lesson> from an
//   autoclass lesson's own link (/autoclass.html?lesson=…, worker/autoclass-page.js). It is not called
//   `lesson` because the app's own /autoclass?lesson=… address must survive a reload.
import type { Teacher } from "./api.ts";

export const OLD_PREFS_KEY = "lango_host_prefs";
export const OLD_THEME_KEY = "lango_host_theme";

function parse(raw: string | null | undefined): Record<string, any> | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    return data && typeof data === "object" && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

// The teacher the old page has signed in; null when it holds no sign-in (signed out there).
export function teacherFromOldPrefs(raw: string | null | undefined): Teacher | null {
  const data = parse(raw);
  if (!data?.token || data.user?.id == null) return null;
  return { ...data.user, token: String(data.token) };
}

// The old page's prefs with this sign-in (or none), keeping its other settings.
export function oldPrefsWithLogin(raw: string | null | undefined, teacher: Teacher | null): string {
  const data = parse(raw) || {};
  if (teacher) {
    const { token, ...user } = teacher;
    data.token = token;
    data.user = user;
    if (!data.loginUsername && user.username) data.loginUsername = String(user.username).toLowerCase();
  } else {
    delete data.token;
    delete data.user;
  }
  return JSON.stringify(data);
}

// The old page's language, for a first visit to the React host.
export function localeFromOldPrefs(raw: string | null | undefined): string {
  const locale = parse(raw)?.uiLocale;
  return typeof locale === "string" ? locale : "";
}

export type HostLink = { classId: string | null; courseId: number | null; lessonId: string | null; elderly: boolean | null };

export function hostLinkFrom(search: string): HostLink {
  const params = new URLSearchParams(search);
  const theme = params.get("theme");
  return {
    classId: params.get("class") || null,
    courseId: Number(params.get("course")) || null,
    lessonId: params.get("open") || null,
    elderly: theme === "elderly" || params.get("variant") === "hk-elderly" ? true : theme === "standard" ? false : null,
  };
}

// The address without the link's one-time parts, so a reload or Back starts fresh.
export function searchWithoutHostLink(search: string): string {
  const params = new URLSearchParams(search);
  ["class", "course", "section", "theme", "variant", "open"].forEach((key) => params.delete(key));
  const rest = params.toString();
  return rest ? `?${rest}` : "";
}
