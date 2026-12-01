// The students' join page (docs/react-native-app-web-plan.md, Phase 4). /join.html is the React
// Native web build (rn/apps/join-web, copied to public/join-next/ by `npm run build:web` in rn/);
// the old page (public/join.html + join.js) stays at /legacy/join.html as the fallback.
//
// - JOIN_PAGE=legacy (a Worker var) sends /join.html back to the old page, with no code change.
// - ?legacy=1 opens the old page for one visit; ?preview=… (the old page's layout preview) too.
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
    url.pathname === "/legacy/join.html" || joinPageIsLegacy(env) || url.searchParams.has("legacy") || url.searchParams.has("preview");
  if (!legacy) {
    const next = await asset(env, request, url, NEXT_FILE);
    if (next.ok) return page(next);
  }
  return page(await asset(env, request, url, LEGACY_FILE));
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
