// The autoclass page (public/autoclass*.{html,js,css}) and its API (autoclass-api.js) are an
// internal test. wrangler.jsonc sends those paths here first, and they are served only while
// the Worker has AUTOCLASS=1; without it they are a plain 404 and nothing else changes.
// Turn it on with `wrangler dev --var AUTOCLASS:1`, or add "AUTOCLASS": "1" to the vars.

import { hostPageIsLegacy } from "./host-page.js";
import { PUBLIC_BY_LINK, isPublicLesson } from "./public-autoclass-room.js";

export function isAutoclassPath(pathname) {
  return /^\/autoclass(?:[.-].*|\/.*)$/.test(String(pathname || ""));
}

export function autoclassEnabled(env) {
  return /^(1|true|yes|on)$/i.test(String(env?.AUTOCLASS ?? "").trim());
}

// A lesson's own link opens the lesson in the React host (rn/apps/host), so a class started from it has
// the same buttons and settings as one started there. What only this page does stays on it: the demo
// page and booths (autostart, lobby, whatsapp), the studio's and admin's trial play (group), linked
// places (sync), a rendered video (live) and ?legacy=1. So does a site whose host page is the old one.
// A lesson anyone can run with no login (public-autoclass-room.js) opens in the same app's family pages (/host-next/play).
const OLD_PAGE_ONLY = ["autostart", "lobby", "whatsapp", "group", "sync", "live", "legacy"];

async function hostLink(request, env) {
  const url = new URL(request.url);
  const lesson = url.searchParams.get("lesson");
  if (url.pathname !== "/autoclass.html" || !lesson || !/^(GET|HEAD)$/i.test(request.method)) return null;
  if (hostPageIsLegacy(env) || OLD_PAGE_ONLY.some((key) => url.searchParams.has(key))) return null;
  const noLogin = isPublicLesson(lesson) && (!PUBLIC_BY_LINK.has(lesson) || url.searchParams.get("public") === "1");
  if (!noLogin && url.searchParams.has("public")) return null;
  const app = await env.ASSETS.fetch(new Request(new URL("/host-next/index.html", url), { method: "HEAD" }));
  if (!app.ok) return null; // a deploy without the React build
  const link = new URLSearchParams({ open: lesson });
  for (const key of noLogin ? ["theme"] : ["class", "theme"]) if (url.searchParams.get(key)) link.set(key, url.searchParams.get(key));
  return new Response(null, { status: 302, headers: { location: `/host-next/${noLogin ? "play" : ""}?${link}`, "cache-control": "no-cache" } });
}

export async function serveAutoclassPage(request, env, pathname) {
  if (!isAutoclassPath(pathname)) return null;
  if (!autoclassEnabled(env) || !env.ASSETS) {
    return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
  }
  return (await hostLink(request, env)) || env.ASSETS.fetch(request);
}
