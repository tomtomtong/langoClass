// A class room with no teacher, for the lessons of playing at home (family-shelf.js): anyone who opens an open
// one, or a signed-in family (family.js) that may play it, gets a waiting room with a QR code, people
// scan in with their phones, and the big screen starts the class. There is no teacher or class, so nothing is
// saved (scores, answers, practice) and the room is never linked to other places.
//
// POST   /api/autoclass/public-room { lessonId }  → 201 { roomId, hostKey }
//        { lessonId, roomId, hostKey }: the room that is open plays this one next → 200. A lesson that may not
//        start now is refused: 401 { code: "signIn" }, 402 { code: "buy" } or 403 { code: "shut" }; one over the
//        limits (family-usage.js) 429 { code: "limit" } for a family, 429 for everybody else. A room that is gone: 404
//        { code: "gone" }. solo: true for one player on the big screen itself.
// PUT    /api/autoclass/public-room { roomId, hostKey }  → the lesson was played to its end (counted, nothing else)
// DELETE /api/autoclass/public-room { roomId, hostKey }  → ends the room
//
// The host key is a secret only the big screen that opened the room has: the room takes `host_session`
// only with it (room.js), so nobody who knows the 6-digit code can take the big screen over.
import { readLesson } from "./autoclass-lessons.js";
import { familyOf } from "./family.js";
import { startWay } from "./family-shelf.js";
import { FAMILY_ROOM_OWNER, PUBLIC_ROOM_LIFETIME_MS, PUBLIC_ROOM_OWNER, dropPlay, endPlay, startPlay, visitorOf } from "./family-usage.js";
import { claimRoomId, removeRoom } from "./room-index.js";

export const PUBLIC_ROOM_PATH = "/api/autoclass/public-room";
// Phones that may join one public room.
export const PUBLIC_ROOM_MAX_PLAYERS = 40;
// Linking rooms into a group shares questions and costs across places: not for rooms without a teacher.
const BLOCKED_EVENTS = new Set(["join_group", "leave_group", "group_pull"]);

export async function handlePublicRoom(request, env, url) {
  if (url.pathname.replace(/\/+$/, "") !== PUBLIC_ROOM_PATH) return null;
  const reply = (body, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
  if (!env.ROOM || !env.DB) return reply({ message: "Room service unavailable." }, 503);
  // Only the site's own page opens these rooms.
  const origin = request.headers.get("origin");
  if (origin && origin !== url.origin) return reply({ message: "Invalid origin." }, 403);
  const body = await request.json().catch(() => ({})) || {};

  if (request.method === "DELETE" || request.method === "PUT") {
    const roomId = String(body.roomId || "");
    if (!/^\d{6}$/.test(roomId) || typeof body.hostKey !== "string") {
      return reply({ message: "Room code and host key required." }, 400);
    }
    const room = env.ROOM.getByName(roomId);
    const finished = request.method === "PUT";
    const play = finished ? await room.publicPlay(body.hostKey) : await room.closePublic(body.hostKey);
    if (!play?.ok) return reply({ message: "Room unavailable." }, 404);
    if (finished) await endPlay(env, play.playId, { players: play.players, finished });
    else await removeRoom(env, roomId).catch(() => {});
    return reply({ ok: true });
  }
  if (request.method !== "POST") return reply({ message: "Method not allowed." }, 405);

  const now = Date.now();
  const lessonId = String(body.lessonId || "");
  const family = await familyOf(request, env, now);
  const { allowed, way } = await startWay(env, lessonId, family, now);
  if (allowed === "signIn") return reply({ code: "signIn", message: "Sign in to play this lesson." }, 401);
  if (allowed === "buy") return reply({ code: "buy", message: "This lesson needs Lango Plus or Lango Coin." }, 402);
  if (allowed !== "yes") return reply({ code: "shut", message: "This lesson is not open now." }, 403);
  const lesson = await readLesson(env, lessonId);
  if (!lesson?.script || lesson.takenDown) return reply({ message: "Lesson unavailable." }, 404);

  const play = await startPlay(env, { lessonId, family, visitor: family ? "" : await visitorOf(request, env, now), way, solo: body.solo === true }, now);
  if (play.refused === "limit") return reply({ code: "limit", message: "That is all for today." }, 429);
  if (play.refused) return reply({ message: "Lots of classes are open just now. Please try again in a few minutes." }, 429);
  const { playId } = play;

  // The open room plays this one next.
  if (/^\d{6}$/.test(String(body.roomId || "")) && typeof body.hostKey === "string") {
    const next = await env.ROOM.getByName(String(body.roomId)).nextPublic({ hostKey: body.hostKey, lessonId, playId });
    if (next?.ok) return reply({ roomId: String(body.roomId), hostKey: body.hostKey });
    await dropPlay(env, playId);
    return reply({ code: "gone", message: "That room has ended." }, 404);
  }

  const title = String(lesson.script.title || lesson.title || "");
  const roomId = await claimRoomId(env, { teacherId: family ? FAMILY_ROOM_OWNER : PUBLIC_ROOM_OWNER, classId: null, className: title, now });
  const hostKey = crypto.randomUUID();
  try {
    await env.ROOM.getByName(roomId).openPublic({ roomId, hostKey, lessonId, playId, title, uiLocale: publicRoomLocale(lesson.script) });
  } catch (error) {
    await removeRoom(env, roomId).catch(() => {});
    await dropPlay(env, playId).catch(() => {});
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
