import assert from "node:assert/strict";
import test from "node:test";
import { createHostApi, isFamilyPath } from "../src/host/api.ts";
import { createI18n } from "../src/i18n/index.ts";
import family from "../src/i18n/messages/family.ts";
import yue from "../src/i18n/messages/yue.ts";

test("only the family pages' own address opens the family host", () => {
  for (const path of ["/host-next/play", "/host-next/play/", "/host-next/play/courses", "/play"]) assert.equal(isFamilyPath(path), true, path);
  for (const path of ["/host-next/", "/host-next/home", "/host-next/playground", "/host-next/autoclass", "/play-next"]) assert.equal(isFamilyPath(path), false, path);
});

test("the family words are in every host language and name no teacher, student or class", () => {
  const keys = Object.keys(family.yue!).sort();
  for (const locale of ["yue", "zh-TW", "zh-CN", "en"]) {
    assert.deepEqual(Object.keys(family[locale]!).sort(), keys, locale);
    assert.doesNotMatch(JSON.stringify(Object.values(family[locale]!)), /老師|老师|學生|学生|同學|同学|全班|班別|teacher|student|\bclass\b/i, locale);
  }
  const i18n = createI18n({ locale: "yue", messages: { yue }, overlays: [undefined, family.yue] });
  assert.equal(i18n.t("waiting.studentsTitle"), "玩家");
  assert.equal(i18n.t("common.back"), yue["common.back"]);
});

test("a family lesson is a course with its phones' language, and its room needs only its own key", async () => {
  const calls: { url: string; method: string; body: any; auth: unknown }[] = [];
  const fetcher = (async (url: string, init: any) => {
    calls.push({ url, method: init.method, body: init.body && JSON.parse(init.body), auth: init.headers.Authorization });
    const data = url.endsWith("public-lessons") ? { lessons: [{ id: "a", title: "A", language: "ja-JP", phones: "ja", scenes: 3, cover: null, emoji: "🎄" }] } : { roomId: "123456", hostKey: "key" };
    return new Response(JSON.stringify(data));
  }) as unknown as typeof fetch;
  const api = createHostApi({ origin: "https://x", auth: () => null, fetcher });
  const [lesson] = await api.publicLessons();
  assert.deepEqual([lesson!.lessonId, lesson!.phones, lesson!.sceneCount], ["a", "ja", 3]);
  assert.deepEqual(await api.openPublicRoom("a"), { roomId: "123456", hostKey: "key" });
  await api.closePublicRoom("123456", "key");
  assert.deepEqual(calls.at(-1), { url: "https://x/api/autoclass/public-room", method: "DELETE", body: { roomId: "123456", hostKey: "key" }, auth: undefined });
});
