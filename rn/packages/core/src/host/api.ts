// The teacher's API calls, as public/host.js makes them: sign in, classes,
// open and close a room, courses and the host's progress through a course.
// Every call carries the token and the teacher id, like host.js api().
import { presentCourseProgress, presentScoreRecord, type CourseProgress, type ScoreRecord } from "./progress.ts";
import type { FamilyAccount } from "./family.ts";

export type Teacher = {
  id: number | string;
  username?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  school_id?: string | number | null;
  schoolId?: string | number | null;
  token: string;
};

export type ClassStudent = {
  id?: number | string;
  studentCode?: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  [key: string]: unknown;
};

export type ClassItem = {
  id: number | string;
  name: string;
  studentCount?: number | null;
  level?: string | null;
  studentList?: ClassStudent[];
  [key: string]: unknown;
};

export type CourseSummary = {
  id: number;
  name: string;
  description: string;
  banner: string | null;
  langCode: string;
  exerciseCount: number;
  sectionCount: number;
  classIds: (number | string)[];
  // An autoclass lesson picked as the class's course (autoclassCourse): it has no units, and Start
  // in the waiting room plays it. groupCode links rooms ("" = today's rooms on the same lesson).
  lessonId?: string;
  sceneCount?: number;
  groupCode?: string;
  // The poster's emoji when there is no banner (an autoclass lesson with no picture).
  emoji?: string;
  // An autoclass lesson the teacher made (the Courses tab's "My courses" row).
  mine?: boolean;
  // The phones' language, for a lesson anyone can play with no login (publicLessons).
  phones?: string;
  // One player can play it on one screen, with no phone (publicLessons).
  solo?: boolean;
  // Playing at home: false when it plays only in its free times, for a family that is signed in. The free time it is
  // in or the next one, by this device's clock.
  open?: boolean;
  freeFrom?: number | null;
  freeUntil?: number | null;
  // One that is not open to all: a standard lesson comes with Lango Plus, a special one is only bought. `coins`: its
  // price in Lango Coin, 0 when it is not sold for coins.
  tier?: "standard" | "special";
  coins?: number;
};

export type AutoclassSummary = {
  id: string;
  title: string;
  language: string;
  scenes: number;
  mine: boolean;
  // The first picture in the lesson (a site path), and an emoji about its topic (worker lessonCover).
  cover: string | null;
  emoji: string;
};

// An autoclass lesson as a course: the host lists, picks and starts it like any course.
export function autoclassCourse(lesson: AutoclassSummary, groupCode = ""): CourseSummary {
  return {
    id: 0,
    name: lesson.title || lesson.id,
    description: "",
    banner: lesson.cover,
    langCode: lesson.language,
    exerciseCount: 0,
    sectionCount: 0,
    classIds: [],
    lessonId: lesson.id,
    sceneCount: lesson.scenes,
    groupCode,
    emoji: lesson.emoji,
    mine: lesson.mine,
  };
}

// The same from the lesson itself (GET /api/autoclass/lessons/<id>/live), for one that is not on the list.
export function autoclassCourseOf(id: string, live: { script?: any; cover?: unknown }): CourseSummary {
  return autoclassCourse({
    id,
    title: String(live.script?.title || ""),
    language: String(live.script?.voice?.language || ""),
    scenes: Array.isArray(live.script?.scenes) ? live.script.scenes.length : 0,
    mine: false,
    cover: typeof live.cover === "string" && live.cover ? live.cover : null,
    emoji: "",
  });
}

// The family host (rn/apps/host/app/play): the same app with no teacher, class or progress. The page it
// was opened on says so.
export function isFamilyPath(pathname: string): boolean {
  return /^(\/host-next)?\/play(\/|$)/.test(pathname);
}

// Tells courses apart, autoclass lessons included (they all have id 0).
export function courseKey(course: CourseSummary): string {
  return course.lessonId ? `autoclass:${course.lessonId}` : String(course.id);
}

// The screen an autoclass course plays on, straight into the lesson.
export function autoclassHref(course: CourseSummary): string {
  const group = course.groupCode ? `&group=${encodeURIComponent(course.groupCode)}` : "";
  return `/autoclass?lesson=${encodeURIComponent(course.lessonId || "")}${group}&go=1`;
}

export type CmsExercise = {
  id: number;
  type: string;
  title?: string;
  subTitle?: string;
  order?: number;
  items?: any[];
  [key: string]: unknown;
};

export type CmsSection = {
  id: number;
  title?: string;
  order?: number;
  banner?: string;
  introVideoUrl?: string;
  exercises?: CmsExercise[];
  [key: string]: unknown;
};

export type HostProgress = {
  completedExerciseIds: number[];
  visitedSectionIds: number[];
  lastSectionId: number | null;
  lastExerciseId: number | null;
};

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(message: string, status: number, code = "") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

type Fetch = typeof fetch;

export function emptyHostProgress(): HostProgress {
  return { completedExerciseIds: [], visitedSectionIds: [], lastSectionId: null, lastExerciseId: null };
}

// public/common.js extractClassList: the class list comes back in a few shapes.
export function extractClassList(data: any): ClassItem[] {
  if (!data) return [];
  if (Array.isArray(data.classList)) return data.classList;
  if (Array.isArray(data.classes)) return data.classes;
  if (Array.isArray(data.data?.classList)) return data.data.classList;
  if (Array.isArray(data.data?.classes)) return data.data.classes;
  if (Array.isArray(data)) return data;
  return [];
}

export function teacherDisplayName(user: Partial<Teacher> | null | undefined): string {
  if (!user) return "";
  if (user.firstName || user.lastName) return [user.firstName, user.lastName].filter(Boolean).join(" ");
  return String(user.username || user.email || (user.id != null ? `User #${user.id}` : ""));
}

export function createHostApi({ origin, auth, fetcher = fetch }: { origin: string; auth: () => Teacher | null; fetcher?: Fetch }) {
  const base = origin.replace(/\/+$/, "");

  async function call<T = any>(path: string, { method = "GET", body, headers }: { method?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<T> {
    const user = auth();
    const all: Record<string, string> = { Accept: "application/json", ...(headers || {}) };
    if (user?.token) all.Authorization = `Bearer ${user.token}`;
    if (user?.id != null) all["X-Teacher-Id"] = String(user.id);
    if (body !== undefined) all["Content-Type"] = "application/json";
    let res: Response;
    try {
      res = await fetcher(`${base}${path}`, { method, headers: all, body: body !== undefined ? JSON.stringify(body) : undefined });
    } catch {
      throw new ApiError("Could not reach the server. Check the internet connection.", 0, "network");
    }
    const text = await res.text();
    let data: any = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { message: text || res.statusText };
    }
    if (!res.ok) {
      const message = data?.message || data?.error || (typeof data === "string" ? data : "") || `Request failed (${res.status})`;
      throw new ApiError(String(message), res.status, String(data?.code || ""));
    }
    return data as T;
  }

  return {
    async login({ username, password, schoolCode = "" }: { username: string; password: string; schoolCode?: string }): Promise<Teacher> {
      const login = username.trim().toLowerCase();
      const data = await call("/api/lango/login", {
        method: "POST",
        body: { login, username: login, password, ...(schoolCode.trim() ? { school_id: schoolCode.trim() } : {}) },
      });
      const user = data?.user;
      const token = data?.token || user?.token;
      if (!token || user?.id == null) throw new ApiError("Login succeeded but no token in response.", 200);
      return { ...user, token };
    },
    async classes(): Promise<ClassItem[]> {
      return extractClassList(await call("/api/lango/classList"));
    },
    async startSession(classItem: ClassItem, uiLocale: string): Promise<string> {
      const data = await call("/api/session/start", { method: "POST", body: { class: classItem, user: auth(), uiLocale } });
      const roomId = String(data?.roomId || data?.sessionId || "");
      if (!roomId) throw new ApiError("The server did not open a room.", 200);
      return roomId;
    },
    async endSession(roomId: string, classItem: ClassItem | null): Promise<void> {
      await call("/api/session/end", { method: "POST", body: { roomId, class: classItem, user: auth() } });
    },
    // The class's courses, or every course of the teacher's when no class is given.
    async courses(classId?: number | string): Promise<CourseSummary[]> {
      const data = await call(classId == null ? "/api/cms/courses" : `/api/cms/courses?classId=${encodeURIComponent(String(classId))}`);
      return (data?.courses || []).map((course: any) => ({
        id: course.id,
        name: course.name || "",
        description: course.description || "",
        banner: course.banner || null,
        langCode: course.langCode || "en",
        exerciseCount: course.exerciseCount || 0,
        sectionCount: course.sectionCount || 0,
        classIds: course.classIds || [],
      }));
    },
    async course(courseId: number): Promise<{ course: Record<string, unknown>; sections: CmsSection[] }> {
      const data = await call(`/api/cms/courses/${courseId}`);
      return { course: data?.course || {}, sections: data?.sections || [] };
    },
    // Published autoclass lessons a class can play, the teacher's own first (worker/autoclass-api.js).
    async autoclassLibrary(): Promise<AutoclassSummary[]> {
      const data = await call("/api/autoclass/library");
      return (data?.lessons || []).map((lesson: any) => ({
        id: String(lesson.id || ""),
        title: lesson.title || "",
        language: lesson.language || "en-US",
        scenes: Number(lesson.scenes) || 0,
        mine: !!lesson.mine,
        cover: typeof lesson.cover === "string" && lesson.cover ? lesson.cover : null,
        emoji: typeof lesson.emoji === "string" ? lesson.emoji : "",
      }));
    },
    // The lessons anyone can play with no login, and a room for one of them (worker/public-autoclass-room.js).
    // Only the screen with the room's host key can run it or end it.
    async publicLessons(): Promise<CourseSummary[]> {
      const data = await call("/api/autoclass/public-lessons");
      // The server's clock may not be this device's.
      const ahead = data?.now ? Date.now() - Number(data.now) : 0;
      const here = (at: unknown) => (at ? Number(at) + ahead : null);
      return (data?.lessons || []).map((lesson: any) => ({
        ...autoclassCourse({
          id: String(lesson.id || ""),
          title: lesson.title || "",
          language: lesson.language || "en-US",
          scenes: Number(lesson.scenes) || 0,
          mine: false,
          cover: typeof lesson.cover === "string" && lesson.cover ? lesson.cover : null,
          emoji: typeof lesson.emoji === "string" ? lesson.emoji : "",
        }),
        phones: lesson.phones || "en",
        solo: lesson.solo === true,
        open: lesson.open !== false,
        freeFrom: here(lesson.freeFrom),
        freeUntil: here(lesson.freeUntil),
        tier: lesson.tier === "special" ? "special" : "standard",
        coins: Number(lesson.coins) || 0,
      }));
    },
    // `room`: the open one, which plays this lesson next. Either way the server says whether the lesson may start now.
    async openPublicRoom(lessonId: string, solo: boolean, room?: { roomId: string; hostKey: string }): Promise<{ roomId: string; hostKey: string }> {
      const data = await call("/api/autoclass/public-room", { method: "POST", body: { lessonId, solo, ...room } });
      if (!data?.roomId || !data?.hostKey) throw new ApiError("The server did not open a room.", 200);
      return { roomId: String(data.roomId), hostKey: String(data.hostKey) };
    },
    // The lesson it plays came to its end.
    async finishPublicRoom(roomId: string, hostKey: string): Promise<void> {
      await call("/api/autoclass/public-room", { method: "PUT", body: { roomId, hostKey } });
    },
    async closePublicRoom(roomId: string, hostKey: string): Promise<void> {
      await call("/api/autoclass/public-room", { method: "DELETE", body: { roomId, hostKey } });
    },
    // A family's sign-in with the parent app, and how far they got (worker/family.js). The sign-in is a cookie this
    // page cannot read.
    // `fresh`: ask the parent app again, for something just bought there.
    async family(fresh = false): Promise<FamilyAccount> {
      const data = await call(`/api/family/me${fresh ? "?fresh=1" : ""}`);
      return {
        signedIn: data?.signedIn === true,
        canSignIn: data?.canSignIn === true,
        name: String(data?.name || ""),
        progress: (data?.progress || []).map((item: any) => ({ lessonId: String(item.lessonId), scene: Number(item.scene), stars: Number(item.stars) || 0, finished: item.finished === true, at: Number(item.at) || 0 })),
        owned: (data?.owned || []).map(String),
        plusUntil: Number(data?.plusUntil) || 0,
        coins: Number.isInteger(data?.coins) ? data.coins : null,
        store: String(data?.store || ""),
        privacy: String(data?.privacy || ""),
      };
    },
    async familySignInStart(): Promise<{ code: string; claimId: string; url: string; expiresIn: number }> {
      const data = await call("/api/family/sign-in/start", { method: "POST", body: {} });
      return { code: String(data?.code || ""), claimId: String(data?.claimId || ""), url: String(data?.url || ""), expiresIn: Number(data?.expiresIn) || 600 };
    },
    async familySignInClaim(claimId: string): Promise<"waiting" | "done" | "expired"> {
      const status = (await call("/api/family/sign-in/claim", { method: "POST", body: { claimId } }))?.status;
      return status === "done" || status === "expired" ? status : "waiting";
    },
    async familySignOut(): Promise<void> {
      await call("/api/family/sign-out", { method: "POST", body: {} });
    },
    async saveFamilyPlace(lessonId: string, step: { scene: number } | { stars: number }): Promise<void> {
      await call("/api/family/progress", { method: "PUT", body: { lessonId, ...("stars" in step ? { done: true, stars: step.stars } : step) } });
    },
    // A lesson's script as the big screen plays it: no login.
    async publicScript(lessonId: string): Promise<any> {
      return (await call(`/api/autoclass/lessons/${encodeURIComponent(lessonId)}/live`))?.script || null;
    },
    // The script of a lesson this teacher can play, for the waiting room's preview (preview.ts).
    async autoclassScript(lessonId: string): Promise<any> {
      return (await call(`/api/autoclass/lessons/${encodeURIComponent(lessonId)}/template`))?.script || null;
    },
    // Signing a TV in with a phone (worker/pairing.js): the TV asks for a code and waits; a phone
    // that is signed in confirms it, and the TV collects the sign-in.
    async pairStart(): Promise<{ code: string; pairId: string; expiresIn: number }> {
      const data = await call("/api/pair/start", { method: "POST", body: {} });
      return { code: String(data?.code || ""), pairId: String(data?.pairId || ""), expiresIn: Number(data?.expiresIn) || 600 };
    },
    async pairClaim(pairId: string): Promise<{ status: "waiting" | "done" | "expired"; user?: Teacher }> {
      try {
        const data = await call("/api/pair/claim", { method: "POST", body: { pairId } });
        if (data?.status === "done" && data.user?.token) return { status: "done", user: data.user as Teacher };
        return { status: "waiting" };
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return { status: "expired" };
        throw err;
      }
    },
    async pairCheck(code: string): Promise<"waiting" | "done" | "expired"> {
      try {
        const data = await call(`/api/pair/${encodeURIComponent(code)}`);
        return data?.status === "done" ? "done" : "waiting";
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return "expired";
        throw err;
      }
    },
    async pairConfirm(code: string): Promise<void> {
      await call(`/api/pair/${encodeURIComponent(code)}/confirm`, { method: "POST", body: { user: auth() } });
    },
    // The Progress tab: how far the class got in each of its courses (worker/d1-api.js dashboardProgress).
    async classProgress(classId: number | string): Promise<CourseProgress[]> {
      const data = await call(`/api/cms/dashboard/progress?classId=${encodeURIComponent(String(classId))}`);
      return (data?.courses || []).map(presentCourseProgress);
    },
    // The same for several classes in one request: class id -> its courses.
    async classesProgress(classIds: (number | string)[]): Promise<Record<string, CourseProgress[]>> {
      if (!classIds.length) return {};
      const data = await call(`/api/cms/dashboard/progress?classIds=${encodeURIComponent(classIds.join(","))}`);
      return Object.fromEntries((data?.classes || []).map((item: any) => [String(item?.classId), (item?.courses || []).map(presentCourseProgress)]));
    },
    // Every score the class has saved, newest first (worker/d1-api.js listScores).
    async classScores(classId: number | string): Promise<ScoreRecord[]> {
      const data = await call(`/api/scores?classId=${encodeURIComponent(String(classId))}`);
      return (data?.scores || []).map(presentScoreRecord);
    },
    async hostProgress(classId: number | string, courseId: number): Promise<HostProgress> {
      try {
        const data = await call(`/api/host/progress?classId=${encodeURIComponent(String(classId))}&courseId=${courseId}`);
        return { ...emptyHostProgress(), ...(data?.progress || {}) };
      } catch {
        return emptyHostProgress();
      }
    },
    // host.js persistHostProgress: the server merges the lists (completed
    // exercises, visited sections) and returns the whole progress.
    async saveProgress(
      classId: number | string,
      courseId: number,
      patch: Partial<HostProgress>
    ): Promise<HostProgress> {
      const data = await call("/api/host/progress", { method: "PUT", body: { classId, courseId, ...patch } });
      return { ...emptyHostProgress(), ...(data?.progress || {}) };
    },
    // The address students join at on a local Worker: phones on the same wifi
    // need the computer's LAN address, not localhost (host.js resolveBestStudentJoinUrl).
    async networkUrls(): Promise<{ port?: number; addresses?: string[]; publicBaseUrl?: string }> {
      try {
        return await call("/api/network-urls");
      } catch {
        return {};
      }
    },
  };
}

export type HostApi = ReturnType<typeof createHostApi>;

// The page a phone opens from the TV's QR code: the host web app's pairing page on the same site.
export function pairPageUrl(origin: string, code: string): string {
  return `${origin.replace(/\/+$/, "")}/host-next/pair?code=${encodeURIComponent(code)}`;
}

// "ABCD EFGH": easier to read off a TV across the room.
export function formatPairCode(code: string): string {
  const c = String(code || "").toUpperCase();
  return c.length === 8 ? `${c.slice(0, 4)} ${c.slice(4)}` : c;
}
