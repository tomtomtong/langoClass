import assert from "node:assert/strict";
import test from "node:test";
import { createHostApi, isFamilyPath } from "../src/host/api.ts";
import { createI18n } from "../src/i18n/index.ts";
import en from "../src/i18n/messages/en.ts";
import family from "../src/i18n/messages/family.ts";
import familyPhone from "../src/i18n/messages/family-phone.ts";
import elderly from "../src/i18n/messages/hk-elderly.ts";
import ja from "../src/i18n/messages/ja.ts";
import yue from "../src/i18n/messages/yue.ts";
import { initialPlayerState, playerReducer } from "../src/room/playerState.ts";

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
    const data = url.endsWith("public-lessons") ? { lessons: [{ id: "a", title: "A", language: "ja-JP", phones: "ja", solo: true, scenes: 3, cover: null, emoji: "🎄" }] } : { roomId: "123456", hostKey: "key" };
    return new Response(JSON.stringify(data));
  }) as unknown as typeof fetch;
  const api = createHostApi({ origin: "https://x", auth: () => null, fetcher });
  const [lesson] = await api.publicLessons();
  assert.deepEqual([lesson!.lessonId, lesson!.phones, lesson!.solo, lesson!.sceneCount], ["a", "ja", true, 3]);
  assert.deepEqual(await api.openPublicRoom("a", true), { roomId: "123456", hostKey: "key" });
  assert.deepEqual(calls.at(-1)!.body, { lessonId: "a", solo: true });
  await api.finishPublicRoom("123456", "key");
  assert.deepEqual([calls.at(-1)!.method, calls.at(-1)!.body], ["PUT", { roomId: "123456", hostKey: "key" }]);
  await api.closePublicRoom("123456", "key");
  assert.deepEqual(calls.at(-1), { url: "https://x/api/autoclass/public-room", method: "DELETE", body: { roomId: "123456", hostKey: "key" }, auth: undefined });
});

test("phones in a room with no teacher never speak of one, in every language and look such a room has", () => {
  // Said before a phone is in a room, or in the buzz-in game, which these lessons do not have.
  const elsewhere = /^(buzzin\.|class\.|preview\.|status\.|join\.(classHint|noClassOpen|nameMissingAsk)$)/;
  const messages: Record<string, Record<string, string>> = { en, yue, ja };
  for (const locale of ["en", "yue", "ja"]) {
    const words = createI18n({ locale, messages, overlays: [elderly[locale], familyPhone[locale]] });
    for (const key of Object.keys(en).filter((key) => /^(join|openAnswer|tutor|poll|spell|quiz)\./.test(key) && !elsewhere.test(key))) {
      assert.doesNotMatch(words.t(key), /老師|先生|teacher/i, `${locale} ${key}`);
    }
    assert.deepEqual(Object.keys(familyPhone[locale]!).sort(), Object.keys(familyPhone.yue!).sort(), locale);
    for (const key of Object.keys(familyPhone[locale]!)) assert.ok(key in en, key);
  }
});

test("the room tells a phone that it has no teacher, and the phone still knows once it is over", () => {
  let state = playerReducer(initialPlayerState(), { type: "joined", ack: { ok: true, roomId: "123456", userId: "a", displayName: "Mia", sessionStatus: "waiting", family: true } });
  assert.equal(state.look.family, true);
  state = playerReducer(state, { type: "event", event: "session_ended", data: {} });
  assert.deepEqual([state.screen.name, state.look.family], ["ended", true]);
  const taught = playerReducer(initialPlayerState(), { type: "joined", ack: { ok: true, roomId: "123456", userId: "a", displayName: "Mia", sessionStatus: "waiting" } });
  assert.equal(taught.look.family, false);
});
