import assert from "node:assert/strict";
import test from "node:test";
import { hostLinkFrom, localeFromOldPrefs, oldPrefsWithLogin, searchWithoutHostLink, teacherFromOldPrefs } from "../src/host/oldHost.ts";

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
  assert.deepEqual(hostLinkFrom("?class=5&course=12"), { classId: "5", courseId: 12, elderly: null });
  assert.deepEqual(hostLinkFrom("?course=3&section=9"), { classId: null, courseId: 3, elderly: null });
  assert.equal(hostLinkFrom("?theme=elderly").elderly, true);
  assert.equal(hostLinkFrom("?variant=hk-elderly").elderly, true);
  assert.equal(hostLinkFrom("?theme=standard").elderly, false);
  assert.deepEqual(hostLinkFrom(""), { classId: null, courseId: null, elderly: null });
  assert.equal(searchWithoutHostLink("?class=5&course=12&section=1&theme=elderly&x=1"), "?x=1");
  assert.equal(searchWithoutHostLink("?class=5"), "");
});
