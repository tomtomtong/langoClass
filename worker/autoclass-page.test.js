import assert from "node:assert/strict";
import test from "node:test";
import { isAutoclassPath, serveAutoclassPage } from "./autoclass-page.js";
import { memoryD1 } from "./test-env.js";

const assets = { fetch: async (request) => new Response(`asset ${new URL(request.url).pathname}`) };
const get = (path) => new Request(`https://class.lango.ai${path}`);

test("the autoclass page and its files are the autoclass paths", () => {
  for (const path of ["/autoclass.html", "/autoclass.js", "/autoclass.css", "/autoclass-analysis.js", "/autoclass-scenes/index.js", "/autoclass/animal-homes.cues.json"]) {
    assert.equal(isAutoclassPath(path), true, path);
  }
  for (const path of ["/host.html", "/join.html", "/autoclassroom/x", "/uploads/autoclass/a.mp3", "/api/autoclass"]) {
    assert.equal(isAutoclassPath(path), false, path);
  }
});

test("autoclass is a 404 unless AUTOCLASS is on", async () => {
  const off = await serveAutoclassPage(get("/autoclass.html"), { ASSETS: assets }, "/autoclass.html");
  assert.equal(off.status, 404);
  const on = await serveAutoclassPage(get("/autoclass.html"), { ASSETS: assets, AUTOCLASS: "1" }, "/autoclass.html");
  assert.equal(on.status, 200);
  assert.equal(await on.text(), "asset /autoclass.html");
});

test("a lesson's own link opens it in the React host; the old page keeps what only it does", async () => {
  const site = (names) => ({ fetch: async (request) => (names.includes(new URL(request.url).pathname) ? new Response("asset") : new Response("missing", { status: 404 })) });
  const built = { DB: memoryD1(), AUTOCLASS: "1", ASSETS: site(["/autoclass.html", "/host-next/index.html"]) };
  const open = async (path, env = built) => {
    const res = await serveAutoclassPage(get(path), env, new URL(path, "https://x").pathname);
    return res.headers.get("location") || res.status;
  };
  assert.equal(await open("/autoclass.html?lesson=hanzi-p1-01-ren"), "/host-next/?open=hanzi-p1-01-ren");
  assert.equal(await open("/autoclass.html?lesson=hanzi-p1-01-ren&class=62&fbclid=x"), "/host-next/?open=hanzi-p1-01-ren&class=62");
  for (const extra of ["autostart=1&lobby=30", "group=off", "group=1234", "whatsapp=1", "sync=1", "live=0", "legacy=1", "public=1"]) {
    assert.equal(await open(`/autoclass.html?lesson=hanzi-p1-01-ren&${extra}`), 200, extra);
  }
  // A lesson anyone may run opens in the family pages, which ask for no login. The IELTS one is also a teacher's lesson.
  assert.equal(await open("/autoclass.html?lesson=christmas-japanese-english"), "/host-next/play?open=christmas-japanese-english");
  assert.equal(await open("/autoclass.html?lesson=christmas-japanese-english&class=62&theme=elderly"), "/host-next/play?open=christmas-japanese-english&theme=elderly");
  assert.equal(await open("/autoclass.html?lesson=christmas-japanese-english&legacy=1"), 200);
  assert.equal(await open("/autoclass.html?lesson=christmas-japanese-english", { AUTOCLASS: "1", ASSETS: site(["/autoclass.html"]) }), 200);
  assert.equal(await open("/autoclass.html?lesson=ielts-adults-01"), "/host-next/?open=ielts-adults-01");
  assert.equal(await open("/autoclass.html?lesson=ielts-adults-01&public=1"), "/host-next/play?open=ielts-adults-01");
  // Off the shelf, the link is the teachers' again.
  built.DB.raw.exec("UPDATE family_shelf SET shown = 0 WHERE lesson_id = 'ielts-adults-01'");
  assert.equal(await open("/autoclass.html?lesson=ielts-adults-01&public=1"), 200);
  assert.equal(await open("/autoclass.html"), 200);
  assert.equal(await open("/autoclass.html?lesson=x", { ...built, HOST_PAGE: "legacy" }), 200);
  assert.equal(await open("/autoclass.html?lesson=x", { AUTOCLASS: "1", ASSETS: site(["/autoclass.html"]) }), 200);
});

test("other paths are left alone", async () => {
  assert.equal(await serveAutoclassPage(get("/host.html"), { ASSETS: assets, AUTOCLASS: "1" }, "/host.html"), null);
});

test("the autoclass page tells the room its own language, never a fixed English", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../public/autoclass.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /uiLocale:\s*"en"/);
  assert.match(source, /uiLocale:\s*hostUiLocale\(\)/);
  assert.match(source, /lang:\s*hostUiLocale\(\)/);
});
