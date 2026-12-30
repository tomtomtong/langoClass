// A no-login class room for the autoclass lessons listed below: anyone who opens
// such a lesson's page on a big screen gets a waiting room with a QR code, people scan in with their phones, and
// the big screen starts the class. There is no teacher or class, so nothing is saved (scores, answers,
// practice) and the room is never linked to other places.
//
// POST   /api/autoclass/public-room            → 201 { roomId, hostKey }
// DELETE /api/autoclass/public-room { roomId, hostKey }  → ends the room
//
// The host key is a secret only the big screen that opened the room has: the room takes `host_session`
// only with it (room.js), so nobody who knows the 6-digit code can take the big screen over.
import { readLesson } from "./autoclass-lessons.js";
import { claimRoomId, removeRoom } from "./room-index.js";

export const PUBLIC_AUTOCLASS_LESSONS = new Set(["christmas-japanese-english", "little-gita-1-courage-to-try", "ielts-adults-01"]);
// Of these, the ones teachers also run with their own classes: only the link with `&public=1` needs no login.
export const PUBLIC_BY_LINK = new Set(["ielts-adults-01"]);
// The ones tried from start to end by one player on one screen (rn/packages/core/src/autoclass/solo.ts).
export const SOLO_AUTOCLASS_LESSONS = new Set(["christmas-japanese-english", "little-gita-1-courage-to-try", "ielts-adults-01"]);
export const PUBLIC_ROOM_PATH = "/api/autoclass/public-room";
// Marks the room in the open_rooms index (no teacher owns it).
export const PUBLIC_ROOM_OWNER = "public";
// How many public rooms may be opened across the site in an hour, so a script cannot open rooms forever.
export const PUBLIC_ROOMS_PER_HOUR = 30;
// A public room refuses events after this long (a big screen left open over night).
export const PUBLIC_ROOM_LIFETIME_MS = 3 * 60 * 60 * 1000;
// Phones that may join one public room.
export const PUBLIC_ROOM_MAX_PLAYERS = 40;
// Linking rooms into a group shares questions and costs across places: not for rooms without a teacher.
const BLOCKED_EVENTS = new Set(["join_group", "leave_group", "group_pull"]);

export function isPublicLesson(id) {
  return PUBLIC_AUTOCLASS_LESSONS.has(String(id || ""));
}

export async function handlePublicRoom(request, env, url) {
  if (url.pathname.replace(/\/+$/, "") !== PUBLIC_ROOM_PATH) return null;
  const reply = (body, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
  if (!env.ROOM || !env.DB) return reply({ message: "Room service unavailable." }, 503);
  // Only the site's own page opens these rooms.
  const origin = request.headers.get("origin");
  if (origin && origin !== url.origin) return reply({ message: "Invalid origin." }, 403);
  const body = await request.json().catch(() => ({})) || {};

  if (request.method === "DELETE") {
    const roomId = String(body.roomId || "");
    if (!/^\d{6}$/.test(roomId) || typeof body.hostKey !== "string") {
      return reply({ message: "Room code and host key required." }, 400);
    }
    const ended = await env.ROOM.getByName(roomId).closePublic(body.hostKey);
    if (!ended?.ok) return reply({ message: "Room unavailable." }, 404);
    await removeRoom(env, roomId).catch(() => {});
    return reply({ ok: true });
  }
  if (request.method !== "POST") return reply({ message: "Method not allowed." }, 405);

  const lessonId = String(body.lessonId || "");
  if (!isPublicLesson(lessonId)) return reply({ message: "This lesson needs a teacher login." }, 403);
  const lesson = await readLesson(env, lessonId);
  if (!lesson?.script || lesson.takenDown) return reply({ message: "Lesson unavailable." }, 404);

  const now = Date.now();
  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM open_rooms WHERE teacher_id = ? AND created_at > ?")
    .bind(PUBLIC_ROOM_OWNER, now - 60 * 60 * 1000)
    .first();
  if (Number(recent?.n) >= PUBLIC_ROOMS_PER_HOUR) {
    return reply({ message: "Lots of classes are open just now. Please try again in a few minutes." }, 429);
  }

  const title = String(lesson.script.title || lesson.title || "");
  const roomId = await claimRoomId(env, { teacherId: PUBLIC_ROOM_OWNER, classId: null, className: title, now });
  const hostKey = crypto.randomUUID();
  try {
    await env.ROOM.getByName(roomId).openPublic({ roomId, hostKey, lessonId, title, uiLocale: publicRoomLocale(lesson.script) });
  } catch (error) {
    await removeRoom(env, roomId).catch(() => {});
    throw error;
  }
  console.log(JSON.stringify({ message: "public_room_opened", roomId, lessonId }));
  return reply({ roomId, hostKey }, 201);
}

// The phones' language: the lesson's own teaching language (Japanese for a lesson voiced in Japanese).
export function publicRoomLocale(script) {
  const lang = String(script?.voice?.language || "").toLowerCase();
  if (lang.startsWith("ja")) return "ja";
  if (lang.startsWith("yue")) return "yue";
  if (lang.startsWith("en")) return "en";
  return "en";
}

// Whether a public room takes this event from this socket. Returns null when it does, else the ack to send.
export function publicRoomRefusal(state, incoming, now = Date.now()) {
  const pub = state?.publicRoom;
  if (!pub) return null;
  if (now - Number(state.session?.createdAt || 0) > PUBLIC_ROOM_LIFETIME_MS) {
    return { ok: false, errorCode: "session_ended", error: "This class session has ended." };
  }
  const { event, data = {} } = incoming;
  if (BLOCKED_EVENTS.has(event)) return { ok: false, error: "Not available in this class." };
  if (event === "host_session" && data.hostKey !== pub.hostKey) {
    return { ok: false, error: "Only the screen that opened this class can run it." };
  }
  if (event === "join_session") {
    const players = state.session?.participants || [];
    const id = String(data.userId || "");
    if (players.length >= PUBLIC_ROOM_MAX_PLAYERS && !players.some((item) => item.userId === id)) {
      return { ok: false, error: "This class is full." };
    }
  }
  return null;
}
