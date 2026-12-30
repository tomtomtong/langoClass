// The lessons for playing at home, for the family host's home and courses (rn/apps/host/app/play).
//
// GET /api/autoclass/public-lessons → { now, lessons: [{ id, title, language, phones, solo, scenes, cover, emoji, open, tier, coins, freeFrom, freeUntil }] }
//
// `phones` is the language of the phones in that lesson's room; `solo`: one player can play it on one screen; `open`: it
// needs no sign-in, and `tier` and `coins` say how the others are had (family-store.js). freeFrom and freeUntil are the free time it is in or the next one (ms, null for none), and `now`
// this server's clock, for a screen whose own is wrong. A lesson that is missing or taken down is left out.
import { lessonCover, lessonEmoji } from "./autoclass-api.js";
import { readLesson } from "./autoclass-lessons.js";
import { familyOf } from "./family.js";
import { shelfLessons } from "./family-shelf.js";
import { publicRoomLocale } from "./public-autoclass-room.js";

export const PUBLIC_LESSONS_PATH = "/api/autoclass/public-lessons";

export async function handlePublicLessons(request, env, url) {
  if (url.pathname.replace(/\/+$/, "") !== PUBLIC_LESSONS_PATH) return null;
  if (request.method !== "GET" && request.method !== "HEAD") return Response.json({ message: "Method not allowed." }, { status: 405 });
  if (!env.DB) return Response.json({ message: "Lessons unavailable." }, { status: 503 });
  const now = Date.now();
  const shelf = await shelfLessons(env, now, await familyOf(request, env, now));
  const found = await Promise.all(shelf.map(async (item) => ({ ...item, lesson: await readLesson(env, item.lessonId) })));
  const lessons = found
    .filter(({ lesson }) => lesson?.script && !lesson.takenDown)
    .map(({ lesson: { id, script }, open, tier, coins, solo, free }) => ({
      id,
      title: script.title || "",
      language: script.voice?.language || "en-US",
      phones: publicRoomLocale(script),
      solo,
      scenes: (script.scenes || []).length,
      cover: lessonCover(script),
      emoji: lessonEmoji(script),
      open,
      tier,
      coins,
      freeFrom: open ? null : (free?.startsAt ?? null),
      freeUntil: open ? null : (free?.endsAt ?? null),
    }));
  return Response.json({ ok: true, now, lessons }, { headers: { "cache-control": "no-store" } });
}
