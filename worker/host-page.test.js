// The host page (worker/host-page.js): /host.html sends the teacher to the React build at
// /host-next/, the old page stays at /legacy/host.html, and a missing build or HOST_PAGE=legacy
// keeps the old page.
import assert from "node:assert/strict";
import test from "node:test";
import { serveHostPage } from "./host-page.js";

const files = (names) => ({
  fetch: async (request) => {
    const { pathname, search } = new URL(request.url);
    return names.includes(pathname) ? new Response(`asset ${pathname}${search}`, { headers: { "cache-control": "max-age=3600" } }) : new Response("missing", { status: 404 });
  },
});
const built = files(["/host.html", "/host-next/index.html"]);
const serve = async (path, env = { ASSETS: built }, method = "GET") => {
  const url = new URL(path, "https://class.lango.ai");
  const res = await serveHostPage(new Request(url, { method }), env, url);
  return res && { status: res.status, location: res.headers.get("location"), body: method === "HEAD" ? "" : await res.text(), cache: res.headers.get("cache-control") };
};

test("/host.html sends the teacher to the React host and keeps the link", async () => {
  const res = await serve("/host.html?class=5&course=12");
  assert.equal(res.status, 302);
  assert.equal(res.location, "/host-next/?class=5&course=12");
  assert.equal(res.cache, "no-cache");
  assert.equal((await serve("/host.html?theme=elderly")).location, "/host-next/?theme=elderly");
});

test("the old page stays at /legacy/host.html and behind ?legacy", async () => {
  assert.equal((await serve("/legacy/host.html?class=5")).body, "asset /host.html?class=5");
  assert.equal((await serve("/host.html?legacy=1")).body, "asset /host.html?legacy=1");
});

test("?preview opens the preview page, or the old preview when the React host is not there", async () => {
  const res = await serve("/host.html?preview=1&scene=quiz");
  assert.equal(res.status, 302);
  assert.equal(res.location, "/preview.html?view=host&scene=quiz");
  assert.equal(res.cache, "no-cache");
  assert.equal((await serve("/host.html?demo=quiz&lang=yue")).location, "/host-next/?demo=quiz&lang=yue");
  assert.equal((await serve("/host.html?preview=1", { ASSETS: built, HOST_PAGE: "legacy" })).body, "asset /host.html?preview=1");
  assert.equal((await serve("/host.html?preview=1", { ASSETS: files(["/host.html"]) })).body, "asset /host.html?preview=1");
});

test("HOST_PAGE=legacy keeps /host.html on the old page without a code change", async () => {
  const res = await serve("/host.html", { ASSETS: built, HOST_PAGE: "legacy" });
  assert.equal(res.status, 200);
  assert.equal(res.body, "asset /host.html");
});

test("a deploy without the React build stays on the old page", async () => {
  const res = await serve("/host.html", { ASSETS: files(["/host.html"]) });
  assert.equal(res.status, 200);
  assert.equal(res.body, "asset /host.html");
});

test("other paths and methods are left alone", async () => {
  assert.equal(await serve("/join.html"), null);
  assert.equal(await serve("/host-next/"), null);
  assert.equal(await serve("/host.html", { ASSETS: built }, "POST"), null);
  assert.equal((await serve("/host.html", { ASSETS: built }, "HEAD")).status, 302);
});
