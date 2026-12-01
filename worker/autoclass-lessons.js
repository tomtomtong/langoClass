// Autoclass lesson scripts in D1 (docs/autoclass-step2-plan.md): one `documents` row per lesson,
// apart from the course document, which links to it with a section item
// { type: "autoclass", items: [{ lessonId }] }.
//
//   { id, teacherId, script, createdAt, updatedAt,
//     render:    { jobId, scriptHash, startedAt }        the latest render job
//     published: { renderId, scriptHash, mediaUrl, at }  the render the autoclass page plays
//     retired:   [{ renderId, at }]                     renders it replaced, until autoclass-cleanup.js removes them
//     approval:  { status, scriptHash, by, at }          an admin's OK for exactly this script (see approvalStatus) }
import { readDoc, writeDoc } from "./d1-store.js";

export const MEDIA_PREFIX = "uploads/autoclass";
// Every line Tommy has said for any lesson, by voiceKey (video-container/voice.mjs). Lesson ids
// cannot start with "_", so this never meets a lesson folder.
export const VOICE_CACHE_PREFIX = `${MEDIA_PREFIX}/_voice`;

export function lessonDocName(lessonId) {
  return `autoclass-lesson:${lessonId}`;
}

export function readLesson(env, lessonId) {
  return readDoc(env, lessonDocName(lessonId), null);
}

// Every lesson, newest first: for the admin's approval list.
export async function listLessons(env) {
  const rows = await env.DB.prepare("SELECT body FROM documents WHERE name LIKE ? ORDER BY updated_at DESC").bind("autoclass-lesson:%").all();
  const out = [];
  for (const row of rows.results || []) {
    try {
      const lesson = JSON.parse(row.body);
      if (lesson?.id) out.push(lesson);
    } catch {
      /* a damaged row is skipped */
    }
  }
  return out;
}

// "approved" or "pending", for the script the lesson holds now. A lesson saved before approvals existed
// has no record and stays approved until its script changes; a new or changed script is pending until
// an admin approves exactly that script.
export function approvalStatus(lesson, hash) {
  if (!lesson?.approval) return "approved";
  return lesson.approval.status === "approved" && lesson.approval.scriptHash === hash ? "approved" : "pending";
}

export function writeLesson(env, lesson) {
  return writeDoc(env, lessonDocName(lesson.id), lesson);
}

// Where one render's files live: R2 key prefix and the URL the page loads them from.
export function renderFolder(lessonId, renderId) {
  const key = `${MEDIA_PREFIX}/${lessonId}/${renderId}`;
  return { key, url: `/${key}` };
}

// Points the lesson at a finished render. Re-reads the row so a script saved during the render is
// kept; an older render finishing late never replaces a newer published one.
export async function publishRender(env, lessonId, published) {
  const lesson = await readLesson(env, lessonId);
  if (!lesson) return null;
  if (approvalStatus(lesson, await scriptHash(lesson.script)) !== "approved") return lesson; // waiting for an admin
  const current = lesson.published;
  if (current?.startedAt && published.startedAt && current.startedAt > published.startedAt) return lesson;
  if (current?.renderId && current.renderId !== published.renderId) {
    lesson.retired = [...(lesson.retired || []).filter((r) => r.renderId !== current.renderId), { renderId: current.renderId, at: new Date().toISOString() }];
  }
  lesson.published = published;
  await writeLesson(env, lesson);
  return lesson;
}

export async function scriptHash(script) {
  const bytes = new TextEncoder().encode(JSON.stringify(script));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
}
