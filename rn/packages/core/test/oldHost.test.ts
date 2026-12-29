import assert from "node:assert/strict";
import test from "node:test";
import { hostLinkFrom, localeFromOldPrefs, oldPrefsWithLogin, searchWithoutHostLink, teacherFromOldPrefs } from "../src/host/oldHost.ts";
import { autoclassCourseOf } from "../src/host/api.ts";

const oldPrefs = JSON.stringify({ loginUsername: "alex", token: "t1", user: { id: 835, username: "alex", firstName: "Alex" }, bgmMuted: true, uiLocale: "yue" });

test("the old page's sign-in is the React host's", () => {
  assert.deepEqual(teacherFromOldPrefs(oldPrefs), { id: 835, username: "alex", firstName: "Alex", token: "t1" });
  assert.equal(teacherFromOldPrefs(JSON.stringify({ loginUsername: "alex", bgmMuted: true })), null);
  assert.equal(teacherFromOldPrefs("not json"), null);
  assert.equal(teacherFromOldPrefs(null), null);
  assert.equal(localeFromOldPrefs(oldPrefs), "yue");
});

test("signing in or out here keeps the old page's other settings", () => {
  const signedIn = JSON.parse(oldPrefsWithLogin(JSON.stringify({ bgmMuted: true }), { id: 7, username: "Mary", token: "t2" }));
  assert.deepEqual(signedIn, { bgmMuted: true, token: "t2", user: { id: 7, username: "Mary" }, loginUsername: "mary" });
  const signedOut = JSON.parse(oldPrefsWithLogin(oldPrefs, null));
  assert.equal(signedOut.token, undefined);
  assert.equal(signedOut.user, undefined);
  assert.equal(signedOut.bgmMuted, true);
  assert.equal(signedOut.loginUsername, "alex");
});

test("links into the host: class, course, and the elderly look", () => {
  assert.deepEqual(hostLinkFrom("?class=5&course=12"), { classId: "5", courseId: 12, lessonId: null, elderly: null });
  assert.deepEqual(hostLinkFrom("?course=3&section=9"), { classId: null, courseId: 3, lessonId: null, elderly: null });
  assert.equal(hostLinkFrom("?theme=elderly").elderly, true);
  assert.equal(hostLinkFrom("?variant=hk-elderly").elderly, true);
  assert.equal(hostLinkFrom("?theme=standard").elderly, false);
  assert.deepEqual(hostLinkFrom(""), { classId: null, courseId: null, lessonId: null, elderly: null });
  assert.equal(searchWithoutHostLink("?class=5&course=12&section=1&theme=elderly&x=1"), "?x=1");
  assert.equal(searchWithoutHostLink("?class=5"), "");
  assert.deepEqual(hostLinkFrom("?open=hanzi-p1-01-ren&class=5"), { classId: "5", courseId: null, lessonId: "hanzi-p1-01-ren", elderly: null });
  assert.equal(searchWithoutHostLink("?open=hanzi-p1-01-ren&class=5"), "");
  // The app's own lesson address is not a link: a reload keeps it.
  assert.equal(hostLinkFrom("?lesson=hanzi-p1-01-ren&go=1").lessonId, null);
  assert.equal(searchWithoutHostLink("?lesson=hanzi-p1-01-ren&go=1"), "?lesson=hanzi-p1-01-ren&go=1");
});

test("a lesson that is not on the course list is a course too, from its script", () => {
  const course = autoclassCourseOf("hanzi-p1-02-ri-yue", { script: { title: "第 2 課", voice: { language: "yue-HK" }, scenes: [{}, {}] }, cover: "/a.webp" });
  assert.equal(course.lessonId, "hanzi-p1-02-ri-yue");
  assert.deepEqual([course.name, course.banner, course.sceneCount, course.langCode, course.mine], ["第 2 課", "/a.webp", 2, "yue-HK", false]);
  assert.equal(autoclassCourseOf("x", {}).name, "x");
});
