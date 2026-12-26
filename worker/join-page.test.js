// The students' join page (worker/join-page.js): /join.html is the React build, the old page stays
// at /legacy/join.html, and a missing build or JOIN_PAGE=legacy falls back to the old page.
import assert from "node:assert/strict";
import test from "node:test";
import { serveJoinPage } from "./join-page.js";

const files = (names) => ({
  fetch: async (request) => {
    const { pathname, search } = new URL(request.url);
    return names.includes(pathname) ? new Response(`asset ${pathname}${search}`, { headers: { "cache-control": "max-age=3600" } }) : new Response("missing", { status: 404 });
  },
});
const built = files(["/join.html", "/join-next/index.html"]);
const serve = async (path, env = { ASSETS: built }, method = "GET") => {
  const url = new URL(path, "https://class.lango.ai");
  const res = await serveJoinPage(new Request(url, { method }), env, url);
  return res && { status: res.status, location: res.headers.get("location"), body: method === "HEAD" ? "" : await res.text(), cache: res.headers.get("cache-control") };
};

test("/join.html is the React page and keeps the room link", async () => {
  const res = await serve("/join.html?room=123456&name=Mary");
  assert.equal(res.body, "asset /join-next/index.html?room=123456&name=Mary");
  assert.equal(res.cache, "no-cache");
});

test("the old page stays at /legacy/join.html and behind ?legacy", async () => {
  assert.equal((await serve("/legacy/join.html?room=123456")).body, "asset /join.html?room=123456");
  assert.equal((await serve("/join.html?room=123456&legacy=1")).body, "asset /join.html?room=123456&legacy=1");
});

test("?preview opens the preview page, or the old preview when the React page is not there", async () => {
  const res = await serve("/join.html?preview=1&layout=mc-question&course=5");
  assert.equal(res.status, 302);
  assert.equal(res.location, "/preview.html?view=student&layout=mc-question");
  assert.equal(res.cache, "no-cache");
  assert.equal((await serve("/join.html?preview=1", { ASSETS: built, JOIN_PAGE: "legacy" })).body, "asset /join.html?preview=1");
  assert.equal((await serve("/join.html?preview=1", { ASSETS: files(["/join.html"]) })).body, "asset /join.html?preview=1");
});

test("JOIN_PAGE=legacy switches /join.html back without a code change", async () => {
  assert.equal((await serve("/join.html?room=1", { ASSETS: built, JOIN_PAGE: "legacy" })).body, "asset /join.html?room=1");
});

test("a deploy without the React build falls back to the old page", async () => {
  const res = await serve("/join.html?room=1", { ASSETS: files(["/join.html"]) });
  assert.equal(res.status, 200);
  assert.equal(res.body, "asset /join.html?room=1");
});

test("other paths and methods are left alone", async () => {
  assert.equal(await serve("/host.html"), null);
  assert.equal(await serve("/join-next/"), null);
  assert.equal(await serve("/join.html", { ASSETS: built }, "POST"), null);
  assert.equal((await serve("/join.html", { ASSETS: built }, "HEAD")).status, 200);
});
