// The lessons anyone can play with no login, for the family host's home and courses
// (rn/apps/host/app/play).
//
// GET /api/autoclass/public-lessons → { lessons: [{ id, title, language, phones, solo, scenes, cover, emoji }] }
//
// `phones` is the language of the phones in that lesson's room; `solo`: one player can play it on one screen. A lesson that is missing or taken down is left out.
import { lessonCover, lessonEmoji } from "./autoclass-api.js";
import { readLesson } from "./autoclass-lessons.js";
import { PUBLIC_AUTOCLASS_LESSONS, SOLO_AUTOCLASS_LESSONS, publicRoomLocale } from "./public-autoclass-room.js";

export const PUBLIC_LESSONS_PATH = "/api/autoclass/public-lessons";

export async function handlePublicLessons(request, env, url) {
  if (url.pathname.replace(/\/+$/, "") !== PUBLIC_LESSONS_PATH) return null;
  if (request.method !== "GET" && request.method !== "HEAD") return Response.json({ message: "Method not allowed." }, { status: 405 });
  if (!env.DB) return Response.json({ message: "Lessons unavailable." }, { status: 503 });
  const found = await Promise.all([...PUBLIC_AUTOCLASS_LESSONS].map((id) => readLesson(env, id)));
  const lessons = found
    .filter((lesson) => lesson?.script && !lesson.takenDown)
    .map(({ id, script }) => ({
      id,
      title: script.title || "",
      language: script.voice?.language || "en-US",
      phones: publicRoomLocale(script),
      solo: SOLO_AUTOCLASS_LESSONS.has(id),
      scenes: (script.scenes || []).length,
      cover: lessonCover(script),
      emoji: lessonEmoji(script),
    }));
  return Response.json({ ok: true, lessons }, { headers: { "cache-control": "public, max-age=60" } });
}
