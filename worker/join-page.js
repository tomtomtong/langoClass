// The students' join page (docs/react-native-app-web-plan.md, Phase 4). /join.html is the React
// Native web build (rn/apps/join-web, copied to public/join-next/ by `npm run build:web` in rn/);
// the old page (public/join.html + join.js) stays at /legacy/join.html as the fallback.
//
// - JOIN_PAGE=legacy (a Worker var) sends /join.html back to the old page, with no code change.
// - ?legacy=1 opens the old page for one visit.
// - ?preview=… (the CMS's preview links) goes to the preview page, public/preview.html, which shows
//   this page in a made-up class (?demo=…).
// - A deploy without the React build (public/join-next/ is not in git) falls back to the old page
//   rather than a 404.
// wrangler.jsonc sends these paths to the Worker first, or the asset /join.html would win.

const LEGACY_FILE = "/join.html";
const NEXT_FILE = "/join-next/index.html";

export function isJoinPagePath(pathname) {
  return pathname === "/join.html" || pathname === "/legacy/join.html";
}

export function joinPageIsLegacy(env) {
  return /^legacy$/i.test(String(env?.JOIN_PAGE ?? "").trim());
}

export async function serveJoinPage(request, env, url) {
  const method = request.method.toUpperCase();
  if ((method !== "GET" && method !== "HEAD") || !isJoinPagePath(url.pathname) || !env?.ASSETS) return null;
  const legacy =
    url.pathname === "/legacy/join.html" || joinPageIsLegacy(env) || url.searchParams.has("legacy");
  if (!legacy) {
    const next = await asset(env, request, url, NEXT_FILE);
    if (next.ok) return url.searchParams.has("preview") ? previewRedirect(url, "student") : page(next);
  }
  return page(await asset(env, request, url, LEGACY_FILE));
}

// The preview page for one side of the class, keeping what the link asked to see.
export function previewRedirect(url, view) {
  const params = new URLSearchParams({ view });
  for (const key of ["layout", "scene", "look", "size", "lang"]) {
    const value = url.searchParams.get(key);
    if (value) params.set(key, value);
  }
  return new Response(null, { status: 302, headers: { location: `/preview.html?${params}`, "cache-control": "no-cache" } });
}

function asset(env, request, url, file) {
  const target = new URL(url);
  target.pathname = file;
  return env.ASSETS.fetch(new Request(target, { method: request.method, headers: request.headers }));
}

// Both pages are the same URL, so a phone must not keep the other one from its cache.
function page(response) {
  const out = new Response(response.body, response);
  out.headers.set("cache-control", "no-cache");
  return out;
}
