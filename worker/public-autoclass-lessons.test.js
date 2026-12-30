import assert from "node:assert/strict";
import test from "node:test";
import { writeLesson } from "./autoclass-lessons.js";
import { handlePublicLessons } from "./public-autoclass-lessons.js";
import { PUBLIC_AUTOCLASS_LESSONS, SOLO_AUTOCLASS_LESSONS } from "./public-autoclass-room.js";
import { memoryD1 } from "./test-env.js";

const get = (env, method = "GET") => {
  const url = new URL("https://class.lango.ai/api/autoclass/public-lessons");
  return handlePublicLessons(new Request(url, { method }), env, url);
};

test("the family host lists only the lessons that need no login, with the phones' language", async () => {
  const env = { DB: memoryD1() };
  await writeLesson(env, { id: "christmas-japanese-english", script: { id: "christmas-japanese-english", title: "クリスマス英語", voice: { language: "ja-JP" }, scenes: [{ kind: "fact", emoji: "🎅" }] } });
  await writeLesson(env, { id: "little-gita-1-courage-to-try", script: { id: "little-gita-1-courage-to-try", title: "Little Gita", voice: { language: "en-US" }, scenes: [{}, {}] } });
  await writeLesson(env, { id: "ielts-adults-01", takenDown: { by: 1 }, script: { id: "ielts-adults-01", title: "IELTS", scenes: [] } });
  await writeLesson(env, { id: "hanzi-p1-01-ren", teacherId: 5, script: { id: "hanzi-p1-01-ren", title: "人", scenes: [] } });
  const res = await get(env);
  assert.equal(res.status, 200);
  const { lessons } = await res.json();
  assert.deepEqual(lessons.map((item) => [item.id, item.phones, item.scenes]), [
    ["christmas-japanese-english", "ja", 1],
    ["little-gita-1-courage-to-try", "en", 2],
  ]);
  assert.deepEqual(lessons.map((item) => item.solo), [true, true]);
  assert.equal(lessons[0].emoji, "🎅");
  assert.equal(lessons[1].cover, "/assets/autoclass/covers/little-gita-1-courage-to-try.webp");
  assert.equal(JSON.stringify(lessons).includes("teacherId"), false);
});

test("the list is read only, and other paths are left alone", async () => {
  assert.equal((await get({ DB: memoryD1() }, "POST")).status, 405);
  const url = new URL("https://class.lango.ai/api/autoclass/library");
  assert.equal(await handlePublicLessons(new Request(url), {}, url), null);
});

test("a lesson for one player is one that needs no login", () => {
  for (const id of SOLO_AUTOCLASS_LESSONS) assert.ok(PUBLIC_AUTOCLASS_LESSONS.has(id), id);
});
