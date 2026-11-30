// Everything the host screens share: the signed-in teacher, the API, the
// class and room that are open, the language and the elderly look.
// The room socket lives here so it survives moving between screens.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Platform } from "react-native";
import { createHostApi, createI18n, normalizeLocale, type ClassItem, type CourseSummary, type HostApi, type Teacher } from "@lango/core";
import en from "@lango/core/i18n/en";
import yue from "@lango/core/i18n/yue";
import zhTW from "@lango/core/i18n/zh-TW";
import zhCN from "@lango/core/i18n/zh-CN";
import elderlyMessages from "@lango/core/i18n/hk-elderly";
import { I18nProvider, ThemeProvider, defaultOrigin } from "@lango/ui";
import { loadJson, removeKey, saveJson } from "./storage.ts";
import { useHostRoom, type HostRoom } from "./useHostRoom.ts";
import { useHostQuiz, type HostQuiz } from "./useHostQuiz.ts";

export const HOST_LOCALES = [
  { code: "yue", label: "廣東話" },
  { code: "zh-TW", label: "繁體中文" },
  { code: "zh-CN", label: "简体中文" },
  { code: "en", label: "English" },
];
const MESSAGES = { en, yue, "zh-TW": zhTW, "zh-CN": zhCN };
const PREFS_KEY = "lango_host_next_prefs";
const AUTH_KEY = "lango_host_next_auth";
// The open room, so a reload (or the app coming back) returns to it.
const ROOM_KEY = "lango_host_next_room";
type OpenRoom = { roomId: string; classItem: ClassItem | null; course: CourseSummary | null };

type Prefs = { locale: string; elderly: boolean; username: string; schoolCode: string };

function deviceLocale(): string {
  try {
    return normalizeLocale(Intl.DateTimeFormat().resolvedOptions().locale);
  } catch {
    return "en";
  }
}

// ?variant=hk-elderly on the web host, like the old host page.
function elderlyFromLink(): boolean {
  if (Platform.OS !== "web" || typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("variant") === "hk-elderly";
}

type HostSessionValue = {
  origin: string;
  api: HostApi;
  user: Teacher | null;
  prefs: Prefs;
  setPrefs(patch: Partial<Prefs>): void;
  signIn(user: Teacher): void;
  signOut(): Promise<void>;
  classItem: ClassItem | null;
  course: CourseSummary | null;
  setCourse(course: CourseSummary | null): void;
  // Opens a room for the class; the room socket connects on its own.
  openRoom(classItem: ClassItem): Promise<void>;
  endRoom(): Promise<void>;
  room: HostRoom;
  quiz: HostQuiz;
  // Bumped when the host's progress changed (an exercise finished), so the sections reload it.
  progressVersion: number;
};

const HostSessionContext = createContext<HostSessionValue | null>(null);

export function HostSessionProvider({ children }: { children: ReactNode }) {
  const origin = defaultOrigin();
  const [user, setUser] = useState<Teacher | null>(() => loadJson<Teacher | null>(AUTH_KEY, null));
  const [prefs, setPrefsState] = useState<Prefs>(() => {
    const saved = loadJson<Partial<Prefs>>(PREFS_KEY, {});
    return {
      locale: saved.locale || deviceLocale(),
      elderly: elderlyFromLink() || !!saved.elderly,
      username: saved.username || "",
      schoolCode: saved.schoolCode || "",
    };
  });
  const [saved] = useState(() => loadJson<OpenRoom | null>(ROOM_KEY, null));
  const [classItem, setClassItem] = useState<ClassItem | null>(saved?.classItem || null);
  const [course, setCourse] = useState<CourseSummary | null>(saved?.course || null);
  const [roomId, setRoomId] = useState(user && saved?.roomId ? saved.roomId : "");
  useEffect(() => {
    if (roomId) saveJson(ROOM_KEY, { roomId, classItem, course });
    else removeKey(ROOM_KEY);
  }, [roomId, classItem, course]);

  const userRef = useMemo(() => ({ current: user }), []);
  userRef.current = user;
  const api = useMemo(() => createHostApi({ origin, auth: () => userRef.current }), [origin, userRef]);

  const setPrefs = useCallback((patch: Partial<Prefs>) => {
    setPrefsState((prev) => {
      const next = { ...prev, ...patch };
      saveJson(PREFS_KEY, next);
      return next;
    });
  }, []);

  const signIn = useCallback((next: Teacher) => {
    saveJson(AUTH_KEY, next);
    setUser(next);
  }, []);

  const room = useHostRoom({ origin, roomId, uiLocale: prefs.locale, theme: prefs.elderly ? "elderly" : "" });

  const [progressVersion, setProgressVersion] = useState(0);
  const bumpProgress = useCallback(() => setProgressVersion((n) => n + 1), []);
  const quiz = useHostQuiz({ socket: room.socket, roomId, api, classItem, course, onProgress: bumpProgress });

  // The room ended without us (the server closed it): back to picking a class.
  useEffect(() => {
    if (roomId && /ended|not found/i.test(room.error)) setRoomId("");
  }, [room.error, roomId]);

  const endRoom = useCallback(async () => {
    if (!roomId) return;
    await quiz.close().catch(() => {});
    const closing = roomId;
    setRoomId("");
    try {
      await api.endSession(closing, classItem);
    } catch {
      /* the room may already be gone */
    }
  }, [api, roomId, classItem, quiz]);

  const openRoom = useCallback(
    async (next: ClassItem) => {
      if (roomId) await endRoom();
      const opened = await api.startSession(next, prefs.locale);
      if (String(classItem?.id) !== String(next.id)) setCourse(null);
      setClassItem(next);
      setRoomId(opened);
    },
    [api, roomId, endRoom, prefs.locale, classItem]
  );

  const signOut = useCallback(async () => {
    await endRoom();
    removeKey(AUTH_KEY);
    setUser(null);
    setClassItem(null);
    setCourse(null);
  }, [endRoom]);

  // A token the server no longer takes sends the teacher back to sign in.
  useEffect(() => {
    if (!user) return;
    api.classes().catch((err) => {
      if (err?.status === 401 || err?.status === 403) {
        removeKey(AUTH_KEY);
        setUser(null);
      }
    });
  }, []);

  const i18n = useMemo(() => {
    const locale = normalizeLocale(prefs.locale);
    return createI18n({ locale, messages: MESSAGES, overlays: prefs.elderly ? [elderlyMessages[locale]] : [] });
  }, [prefs.locale, prefs.elderly]);

  const value: HostSessionValue = { origin, api, user, prefs, setPrefs, signIn, signOut, classItem, course, setCourse, openRoom, endRoom, room, quiz, progressVersion };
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
