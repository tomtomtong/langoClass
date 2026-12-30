// A lesson's script as the big screen plays it (GET /api/autoclass/lessons/<id>/live). It needs no login, except a
// lesson that families pay for: that one answers 401 and is asked for again as the signed-in teacher. `teacher` is only
// passed for the site the teacher signed in to.
import type { Teacher } from "@lango/core";

export async function fetchLessonScript(origin: string, lessonId: string, teacher: Teacher | null): Promise<Response> {
  const url = `${origin.replace(/\/$/, "")}/api/autoclass/lessons/${encodeURIComponent(lessonId)}/live`;
  const res = await fetch(url, { cache: "no-store" } as RequestInit);
  if (res.status !== 401 || !teacher?.token) return res;
  return fetch(url, { cache: "no-store", headers: { Authorization: `Bearer ${teacher.token}`, "X-Teacher-Id": String(teacher.id) } } as RequestInit);
}
