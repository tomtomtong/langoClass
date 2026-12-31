// Everything the host screens share: the signed-in teacher, the API, the
// class and room that are open, the language and the elderly look.
// The room socket lives here so it survives moving between screens.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Autoclass, OLD_PREFS_KEY, OLD_THEME_KEY, autoclassExerciseHref, courseKey, createHostApi, createI18n, hostModeOf, isPhoneOnItsSide, localeFromOldPrefs, teacherFromOldPrefs, type CmsExercise, normalizeLocale, type ClassItem, type CourseSummary, type HostApi, type Teacher } from "@lango/core";
import en from "@lango/core/i18n/en";
import yue from "@lango/core/i18n/yue";
import zhTW from "@lango/core/i18n/zh-TW";
import zhCN from "@lango/core/i18n/zh-CN";
import elderlyMessages from "@lango/core/i18n/hk-elderly";
import familyMessages from "@lango/core/i18n/family";
import { I18nProvider, ThemeProvider, defaultOrigin } from "@lango/ui";
import { FAMILY } from "./family.ts";
import { loadJson, removeKey, saveJson } from "./storage";
import { linkElderly, readOld, shareElderly, shareLogin } from "./oldHost.ts";
import { useHostRoom, type HostRoom } from "./useHostRoom.ts";
import { useHostQuiz, type HostQuiz } from "./useHostQuiz.ts";
import { useHostBuzz, type HostBuzz } from "./useHostBuzz.ts";
import { useHostOpen, type HostOpen } from "./useHostOpen.ts";
import { useExerciseRun, type ExerciseRun } from "./useExerciseRun.ts";

export const HOST_LOCALES = [
  { code: "yue", label: "廣東話" },
  { code: "zh-TW", label: "繁體中文" },
  { code: "zh-CN", label: "简体中文" },
  { code: "en", label: "English" },
];
const MESSAGES = { en, yue, "zh-TW": zhTW, "zh-CN": zhCN };
// For a lesson taught all in English (AdultLesson.tsx), whatever language the teacher's app is in.
export const ENGLISH = createI18n({ locale: "en", messages: MESSAGES, overlays: [FAMILY ? familyMessages.en : undefined] });
// The family host keeps its own, so a teacher's room and settings on the same computer stay as they are.
const KEYS = FAMILY ? "lango_play" : "lango_host_next";
const PREFS_KEY = `${KEYS}_prefs`;
const AUTH_KEY = "lango_host_next_auth";
// The open room, so a reload (or the app coming back) returns to it.
const ROOM_KEY = `${KEYS}_room`;
// hostKey, openedAt, solo, from: a family room's (openFamily).
type OpenRoom = { roomId: string; classItem: ClassItem | null; course: CourseSummary | null; hostKey?: string; openedAt?: number; solo?: boolean; from?: number };
// A room with no login closes by itself after three hours (worker/public-autoclass-room.js); one older than
// this gets a new room for its next lesson, so it does not close in the middle of it.
const FAMILY_ROOM_MAX_MS = 100 * 60 * 1000;
// What the teacher used last, kept after the room ends: the home tab offers it again and the app
// opens on the tab it was left on.
const LAST_KEY = `${KEYS}_last`;
export type HomeTab = "home" | "courses" | "classes" | "progress" | "account";
// recent: the courses chosen lately, newest first, as courseKey()s (the Courses tab's first row).
export type Last = { tab: HomeTab; classItem: ClassItem | null; course: CourseSummary | null; recent?: string[] };
const RECENT_MAX = 12;

// audioIsolation: the music goes quiet under videos and speech; upNextCards: the "Up next" card
// between exercises (the old settings screen's two switches, both on at first). solo: how the family host plays,
// alone on this screen or together with phones.
type Prefs = { locale: string; elderly: boolean; username: string; schoolCode: string; audioIsolation: boolean; upNextCards: boolean; solo: boolean };

function deviceLocale(): string {
  try {
    return normalizeLocale(Intl.DateTimeFormat().resolvedOptions().locale);
  } catch {
    return "en";
  }
}

// On the web the old host page's sign-in is this one (src/oldHost.ts): signed in or out there is
// signed in or out here. The app keeps its own.
function savedTeacher(): Teacher | null {
  if (FAMILY) return null;
  const old = readOld(OLD_PREFS_KEY);
  if (old) return teacherFromOldPrefs(old);
  return loadJson<Teacher | null>(AUTH_KEY, null);
}

type HostSessionValue = {
  origin: string;
  api: HostApi;
  user: Teacher | null;
  prefs: Prefs;
  // The students' phones outside a lesson's own screen: their language and look.
  phoneLook: { uiLocale: string; theme: string };
  setPrefs(patch: Partial<Prefs>): void;
  signIn(user: Teacher): void;
  signOut(): Promise<void>;
  classItem: ClassItem | null;
  course: CourseSummary | null;
  setCourse(course: CourseSummary | null): void;
  last: Last;
  setLastTab(tab: HomeTab): void;
  // Opens a room for the class; the room socket connects on its own.
  openRoom(classItem: ClassItem): Promise<void>;
  // The family host: a room for this lesson, with no login. A room that is already open takes it, so nobody scans again.
  // One for a solo player (nobody scans in) is never shared with phones, nor the other way round.
  // The server says whether the lesson may start now; if not it throws. `from`: the scene to go on from.
  openFamily(course: CourseSummary, solo?: boolean, from?: number): Promise<void>;
  // Where the open family lesson goes on from, kept as it plays, so a reload does too.
  lessonFrom: number;
  setLessonFrom(scene: number): void;
  // The family host counts a lesson that was played to its end.
  finishFamily(): void;
  // The open family room is a solo player's.
  openSolo: boolean;
  endRoom(): Promise<void>;
  room: HostRoom;
  run: ExerciseRun;
  quiz: HostQuiz;
  buzz: HostBuzz;
  open: HostOpen;
  // Starts an exercise; resolves to the screen it runs on, or "" when it could not start.
  startExercise(exercise: CmsExercise, sectionId: number | null): Promise<string>;
  startBusy: boolean;
  startError: string;
  // Bumped when the host's progress changed (an exercise finished), so the sections reload it.
  progressVersion: number;
};

const HostSessionContext = createContext<HostSessionValue | null>(null);

export function HostSessionProvider({ children }: { children: ReactNode }) {
  const origin = defaultOrigin();
  const [user, setUser] = useState<Teacher | null>(savedTeacher);
  const [prefs, setPrefsState] = useState<Prefs>(() => {
    const saved = loadJson<Partial<Prefs>>(PREFS_KEY, {});
    return {
      locale: saved.locale || localeFromOldPrefs(readOld(OLD_PREFS_KEY)) || deviceLocale(),
      // ?theme=elderly|standard (old /hk links), else this page's setting, else the old page's.
      elderly: linkElderly ?? saved.elderly ?? (!FAMILY && readOld(OLD_THEME_KEY) === "elderly"),
      username: saved.username || "",
      schoolCode: saved.schoolCode || "",
      audioIsolation: saved.audioIsolation !== false,
      upNextCards: saved.upNextCards !== false,
      // A phone starts on playing alone: it is too small to be the big screen.
      solo: saved.solo ?? (FAMILY && isPhoneOnItsSide(Math.max(innerWidth, innerHeight), Math.min(innerWidth, innerHeight))),
    };
  });
  const [saved] = useState(() => loadJson<OpenRoom | null>(ROOM_KEY, null));
  const [classItem, setClassItem] = useState<ClassItem | null>(saved?.classItem || null);
  const [course, setCourseState] = useState<CourseSummary | null>(saved?.course || null);
  const [last, setLast] = useState<Last>(() => ({ tab: "home", classItem: null, course: null, ...loadJson<Partial<Last>>(LAST_KEY, {}) }));
  const remember = useCallback((patch: Partial<Last>) => {
    setLast((prev) => {
      const next = { ...prev, ...patch };
      saveJson(LAST_KEY, next);
      return next;
    });
  }, []);
  const setLastTab = useCallback((tab: HomeTab) => remember({ tab }), [remember]);
  const setCourse = useCallback(
    (next: CourseSummary | null) => {
      setCourseState(next);
      if (!next) return;
      setLast((prev) => {
        const key = courseKey(next);
        const saved = { ...prev, course: next, recent: [key, ...(prev.recent || []).filter((item) => item !== key)].slice(0, RECENT_MAX) };
        saveJson(LAST_KEY, saved);
        return saved;
      });
    },
    [remember]
  );
  const [roomId, setRoomId] = useState((user || FAMILY) && saved?.roomId ? saved.roomId : "");
  const [seat, setSeat] = useState({ hostKey: saved?.hostKey || "", openedAt: saved?.openedAt || 0, solo: saved?.solo === true, from: saved?.from || 0 });
  useEffect(() => {
    if (roomId) saveJson(ROOM_KEY, { roomId, classItem, course, ...(FAMILY ? seat : {}) });
    else removeKey(ROOM_KEY);
  }, [roomId, classItem, course, seat]);

  const userRef = useMemo(() => ({ current: user }), []);
  userRef.current = user;
  const api = useMemo(() => createHostApi({ origin, auth: () => userRef.current }), [origin, userRef]);

  const setPrefs = useCallback((patch: Partial<Prefs>) => {
    setPrefsState((prev) => {
      const next = { ...prev, ...patch };
      saveJson(PREFS_KEY, next);
      if (patch.elderly !== undefined && !FAMILY) shareElderly(next.elderly);
      return next;
    });
  }, []);

  // A link's look stays, like on the old page.
  useEffect(() => {
    if (linkElderly !== null) setPrefs({ elderly: linkElderly });
  }, []);

  const signIn = useCallback((next: Teacher) => {
    saveJson(AUTH_KEY, next);
    shareLogin(next);
    setUser(next);
  }, []);

  // An adult lesson has its look and English on the phones from the waiting room to the report at the end.
  const adultCourse = Autoclass.isAdultLesson(course?.lessonId);
  // A family lesson's phones are in the lesson's own language, as its room says.
  const phoneLocale = FAMILY ? course?.phones || "en" : adultCourse ? "en" : prefs.locale;
  const phoneTheme = prefs.elderly ? "elderly" : adultCourse ? "workplace" : "";
  const phoneLook = useMemo(() => ({ uiLocale: phoneLocale, theme: phoneTheme }), [phoneLocale, phoneTheme]);
  const room = useHostRoom({ origin, roomId, hostKey: seat.hostKey, ...phoneLook });

  const [progressVersion, setProgressVersion] = useState(0);
  const bumpProgress = useCallback(() => setProgressVersion((n) => n + 1), []);
  const run = useExerciseRun({ socket: room.socket, roomId, api, classItem, course, onProgress: bumpProgress });
  const quiz = useHostQuiz(run);
  const buzz = useHostBuzz(run);
  const open = useHostOpen(run);
  const [startBusy, setStartBusy] = useState(false);
  const [startError, setStartError] = useState("");

  const startExercise = useCallback(
    async (exercise: CmsExercise, sectionId: number | null) => {
      const mode = hostModeOf(exercise);
      if (!mode) return "";
      // An autoclass lesson plays in this room on its own screen, which owns the run.
      if (mode === "autoclass") return autoclassExerciseHref(exercise, sectionId);
      setStartBusy(true);
      setStartError("");
      try {
        const starter = mode === "quiz" ? quiz.start : mode === "buzzin" ? buzz.start : mode === "openAnswer" ? open.start : null;
        if (starter) {
          const failed = await starter(exercise, sectionId);
          if (failed) throw new Error(failed);
        } else {
          await run.begin(exercise, sectionId);
        }
        return { quiz: "/quiz", buzzin: "/buzz", openAnswer: "/open", video: "/video", slides: "/slides", lecture: "/lecture" }[mode as Exclude<typeof mode, "autoclass">];
      } catch (err: any) {
        setStartError(String(err?.message || err));
        return "";
      } finally {
        setStartBusy(false);
      }
    },
    [quiz.start, buzz.start, open.start, run.begin]
  );

  // The room ended without us (the server closed it): back to picking a class.
  useEffect(() => {
    if (roomId && /ended|not found/i.test(room.error)) setRoomId("");
  }, [room.error, roomId]);

  const endRoom = useCallback(async () => {
    if (!roomId) return;
    await run.end().catch(() => null);
    const closing = roomId;
    setRoomId("");
    try {
      await (FAMILY ? api.closePublicRoom(closing, seat.hostKey) : api.endSession(closing, classItem));
    } catch {
      /* the room may already be gone */
    }
  }, [api, roomId, classItem, seat.hostKey, run.end]);

  const openRoom = useCallback(
    async (next: ClassItem) => {
      if (roomId) await endRoom();
      const opened = await api.startSession(next, prefs.locale);
      // A new room starts with no course, so Start asks for one; "Continue last class" and the
      // Courses tab set theirs right after (src/startClass.ts).
      setCourseState(null);
      setClassItem(next);
      setRoomId(opened);
      remember(String(last.classItem?.id) === String(next.id) ? { classItem: next } : { classItem: next, course: null });
    },
    [api, roomId, endRoom, prefs.locale, last.classItem, remember]
  );

  const openFamily = useCallback(
    async (next: CourseSummary, solo = false, from = 0) => {
      if (!next.lessonId) return;
      const same = !!roomId && seat.solo === solo && Date.now() - seat.openedAt <= FAMILY_ROOM_MAX_MS;
      // The room may have ended on the server while this screen was away: then a new one.
      const kept = same && (await api.openPublicRoom(next.lessonId, solo, { roomId, hostKey: seat.hostKey }).catch((err) => {
        if (err?.code !== "gone") throw err;
        return null;
      }));
      if (kept) setSeat((prev) => ({ ...prev, from }));
      else {
        const opened = await api.openPublicRoom(next.lessonId, solo);
        // One that has gone needs no ending, and the lesson page stays where it is.
        if (roomId && !same) await endRoom();
        setSeat({ hostKey: opened.hostKey, openedAt: Date.now(), solo, from });
        setRoomId(opened.roomId);
      }
      setCourse(next);
    },
    [api, roomId, seat, endRoom, setCourse]
  );

  const setLessonFrom = useCallback((from: number) => setSeat((prev) => ({ ...prev, from })), []);
  const finishFamily = useCallback(() => void (roomId && api.finishPublicRoom(roomId, seat.hostKey).catch(() => {})), [api, roomId, seat.hostKey]);

  const signOut = useCallback(async () => {
    await endRoom();
    removeKey(AUTH_KEY);
    shareLogin(null);
    setUser(null);
    setClassItem(null);
    setCourseState(null);
    removeKey(LAST_KEY);
    setLast({ tab: "home", classItem: null, course: null });
  }, [endRoom]);

  // A token the server no longer takes sends the teacher back to sign in.
  useEffect(() => {
    if (!user) return;
    api.classes().catch((err) => {
      if (err?.status === 401 || err?.status === 403) {
        removeKey(AUTH_KEY);
        shareLogin(null);
        setUser(null);
      }
    });
  }, []);

  const i18n = useMemo(() => {
    const locale = normalizeLocale(prefs.locale);
    return createI18n({ locale, messages: MESSAGES, overlays: [prefs.elderly ? elderlyMessages[locale] : undefined, FAMILY ? familyMessages[locale] : undefined] });
  }, [prefs.locale, prefs.elderly]);

  const value: HostSessionValue = { origin, api, user, prefs, phoneLook, setPrefs, signIn, signOut, classItem, course, setCourse, last, setLastTab, openRoom, openFamily, openSolo: seat.solo, lessonFrom: seat.from, setLessonFrom, finishFamily, endRoom, room, run, quiz, buzz, open, startExercise, startBusy, startError, progressVersion };
  return (
    <HostSessionContext.Provider value={value}>
      <ThemeProvider variant={prefs.elderly ? "hk-elderly" : "default"}>
        <I18nProvider i18n={i18n}>{children}</I18nProvider>
      </ThemeProvider>
    </HostSessionContext.Provider>
  );
}

export function useHostSession(): HostSessionValue {
  const value = useContext(HostSessionContext);
  if (!value) throw new Error("useHostSession needs HostSessionProvider");
  return value;
}
