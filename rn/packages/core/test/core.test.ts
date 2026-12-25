import { test } from "node:test";
import assert from "node:assert/strict";
import { createI18n, formatRoomCode, normalizeLocale, parseJoinLink, pinOf, studentHue, studentJoinUrl, createServerClock, secondsLeft } from "../src/index.ts";
import yue from "../src/i18n/messages/yue.ts";

test("room codes", () => {
  assert.equal(pinOf("123-456"), "123456");
  assert.equal(pinOf("12345"), "");
  assert.equal(formatRoomCode("123456"), "123 456");
});

test("join links round-trip", () => {
  const url = studentJoinUrl("https://class.lango.ai/", { roomId: "123456", name: "陳太" });
  assert.equal(url, "https://class.lango.ai/join.html?name=%E9%99%B3%E5%A4%AA&room=123456");
  assert.deepEqual(parseJoinLink(url), { roomId: "123456", studentId: "", name: "陳太" });
});

test("a join link carries the class language for the form before the room is joined", () => {
  const url = studentJoinUrl("https://class.lango.ai", { roomId: "123456", lang: "yue" });
  assert.equal(url, "https://class.lango.ai/join.html?room=123456&lang=yue");
  assert.deepEqual(parseJoinLink(url), { roomId: "123456", studentId: "", name: "" });
});

test("a join link says when the class is in elderly mode, and nothing otherwise", () => {
  const link = (theme: string) => studentJoinUrl("https://class.lango.ai", { roomId: "123456", lang: "yue", theme });
  assert.equal(link("elderly"), "https://class.lango.ai/join.html?room=123456&lang=yue&theme=elderly");
  assert.equal(link(""), "https://class.lango.ai/join.html?room=123456&lang=yue");
  assert.equal(link("mist"), link(""));
});

test("a student keeps one badge colour, taken from the name", () => {
  assert.equal(studentHue("陳大文"), studentHue("陳大文"));
  assert.notEqual(studentHue("陳大文"), studentHue("Student 02"));
  assert.ok(studentHue("陳大文") >= 0 && studentHue("陳大文") < 360);
});

test("join links made for the old join page still work", () => {
  const link = "https://class.lango.ai/join.html?roomId=12%2034%2056&token=s-9&nickname=Mary";
  assert.deepEqual(parseJoinLink(link), { roomId: "123456", studentId: "s-9", name: "Mary" });
  assert.deepEqual(parseJoinLink("/join.html?pin=654321&userId=u1&displayName=Ann"), { roomId: "654321", studentId: "u1", name: "Ann" });
});

test("server clock converts deadlines", () => {
  let now = 1000;
  const clock = createServerClock(() => now);
  clock.note(6000);
  assert.equal(clock.deadline(16000), 11000);
  assert.equal(clock.deadline(0, 5), 6000);
  now = 2500;
  assert.equal(secondsLeft(11000, now), 9);
});

test("i18n falls back to English and fills vars", () => {
  assert.equal(normalizeLocale("zh-HK"), "yue");
  assert.equal(normalizeLocale("pt-BR"), "pt");
  const i18n = createI18n({ locale: "yue", messages: { yue } });
  assert.equal(i18n.t("settings.title"), yue["settings.title"] ?? "Settings");
  assert.equal(i18n.t("no.such.key"), "no.such.key");
  const vars = createI18n({ locale: "en", overlays: [{ hi: "Hi {name}, {name}" }] });
  assert.equal(vars.t("hi", { name: "Ann" }), "Hi Ann, Ann");
});
