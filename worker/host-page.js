// The teachers' host page (docs/react-native-app-web-plan.md, Phase 4). /host.html sends the teacher
// to the React Native web build at /host-next/ (rn/apps/host, copied by `npm run build:web` in rn/);
// it has its own routes (/host-next/classes, /host-next/waiting, …), so this is a redirect, not the
// same page at the same URL like /join.html. The old page (public/host.html) stays at
// /legacy/host.html.
//
// - HOST_PAGE=legacy (a Worker var) keeps /host.html on the old page, with no code change.
// - ?legacy=1 opens the old page for one visit.
// - ?preview=… (the CMS's preview link) goes to the preview page, public/preview.html, which shows
//   the React host in a made-up class (?demo=…).
// - A deploy without the React build (public/host-next/ is not in git) stays on the old page.
// wrangler.jsonc sends these paths to the Worker first, or the asset /host.html would win.

import { previewRedirect } from "./join-page.js";

const LEGACY_FILE = "/host.html";
const NEXT_FILE = "/host-next/index.html";
const NEXT_PATH = "/host-next/";

export function isHostPagePath(pathname) {
  return pathname === "/host.html" || pathname === "/legacy/host.html";
}

export function hostPageIsLegacy(env) {
  return /^legacy$/i.test(String(env?.HOST_PAGE ?? "").trim());
}

export async function serveHostPage(request, env, url) {
  const method = request.method.toUpperCase();
  if ((method !== "GET" && method !== "HEAD") || !isHostPagePath(url.pathname) || !env?.ASSETS) return null;
  const legacy =
    url.pathname === "/legacy/host.html" || hostPageIsLegacy(env) || url.searchParams.has("legacy");
  if (!legacy) {
    const next = await asset(env, request, url, NEXT_FILE);
    if (next.ok && url.searchParams.has("preview")) return previewRedirect(url, "host");
    if (next.ok) {
      const target = new URL(url);
      target.pathname = NEXT_PATH;
      return new Response(null, { status: 302, headers: { location: target.pathname + target.search, "cache-control": "no-cache" } });
    }
  }
  return page(await asset(env, request, url, LEGACY_FILE));
}

function asset(env, request, url, file) {
  const target = new URL(url);
  target.pathname = file;
  return env.ASSETS.fetch(new Request(target, { method: request.method, headers: request.headers }));
}

// /host.html is either page depending on HOST_PAGE, so a browser must not keep one from its cache.
function page(response) {
  const out = new Response(response.body, response);
  out.headers.set("cache-control", "no-cache");
  return out;
}
