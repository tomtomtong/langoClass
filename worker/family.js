// A family's sign-in for playing at home, and how far it got. Parents have their account in the parent app
// (parent.lango.ai); this site never sees its password, email, phone number or token.
//
//   POST /api/family/sign-in/start    a screen asks for a code: { code, claimId, url, expiresIn }
//   POST /api/family/sign-in/claim    that screen, with its secret claimId, collects the sign-in once (a cookie)
//   POST /api/family/sign-in/look     the parent app's server: is this code still waiting?
//   POST /api/family/sign-in/confirm  the parent app's server: { code, familyId, name } once the parent said yes
//   GET  /api/family/me               { signedIn, name, progress: [{ lessonId, scene, stars, finished, at }], owned: [lessonId],
//                                       plusUntil, coins, store, privacy }; ?fresh=1 while waiting for something bought in the parent app
//   PUT  /api/family/progress         { lessonId, scene } while playing, { lessonId, done: true, stars } at the end
//   POST /api/family/sign-out
//
// `look` and `confirm` are for the parent app's server only (family-link.js), as is /api/family/store (family-store.js).
// The code may be seen by anyone; it reads nothing back on its own.
import { readJson } from "./d1-store.js";
import { FAMILY_ID, fromParentApp, parentApp, sha256, signInReady } from "./family-link.js";
import { handleStoreLink, ownedLessons, plusOf } from "./family-store.js";
import { firstSeen } from "./family-usage.js";
import { normalizeCode, randomCode, randomId } from "./pairing.js";

export const SIGN_IN_TTL_MS = 30 * 60 * 1000; // long enough to make an account and open the emailed link
export const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000;
// Codes that may be waiting across the site, so a script cannot fill the table.
export const MAX_WAITING = 2000;
const COOKIE = "lango_family";
const MAX_SCENES = 500;

const reply = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });

function cookieToken(request) {
  const found = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]{64})(?:;|$)`));
  return found ? found[1] : "";
}

function cookie(url, value, maxAge) {
  return `${COOKIE}=${value}; Path=/api; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${url.protocol === "https:" ? "; Secure" : ""}`;
}

// The family this screen is signed in as, or null.
export async function familyOf(request, env, now = Date.now()) {
  const token = cookieToken(request);
  if (!token || !env.DB) return null;
  const row = await env.DB.prepare("SELECT family_id, name FROM family_sessions WHERE token_hash = ? AND expires_at > ?").bind(await sha256(token), now).first();
  return row ? { familyId: row.family_id, name: row.name || "" } : null;
}

export async function handleFamilyApi(request, env, url, now = Date.now()) {
  const path = url.pathname.replace(/\/+$/, "");
  if (!path.startsWith("/api/family/")) return null;
  if (!env.DB) return reply({ message: "Not available." }, 503);
  const method = request.method.toUpperCase();
  const at = `${method} ${path.slice("/api/family/".length)}`;

  if (at === "POST sign-in/look" || at === "POST sign-in/confirm") {
    if (!(await fromParentApp(request, env))) return reply({ message: "Not allowed." }, 403);
    return at.endsWith("look") ? look(request, env, now) : confirm(request, env, now);
  }

  const store = await handleStoreLink(request, env, at, now);
  if (store) return store;

  // The rest is for this site's own page, which sends the cookie.
  const origin = request.headers.get("origin");
  if (method !== "GET" && origin && origin !== url.origin) return reply({ message: "Invalid origin." }, 403);
  if (at === "POST sign-in/start") return start(env, now);
  if (at === "POST sign-in/claim") return claim(request, env, url, now);
  if (at === "POST sign-out") {
    const token = cookieToken(request);
    if (token) await env.DB.prepare("DELETE FROM family_sessions WHERE token_hash = ?").bind(await sha256(token)).run();
    return reply({ ok: true }, 200, { "set-cookie": cookie(url, "", 0) });
  }
  if (at === "GET me") return me(request, env, url, now);
  if (at === "PUT progress") return saveProgress(request, env, now);
  return reply({ message: "Not found." }, 404);
}

async function start(env, now) {
  if (!signInReady(env)) return reply({ code: "off", message: "Sign-in is not available yet." }, 503);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM family_sign_ins WHERE expires_at <= ?").bind(now),
    env.DB.prepare("DELETE FROM family_sessions WHERE expires_at <= ?").bind(now),
  ]);
  const waiting = await env.DB.prepare("SELECT COUNT(*) AS n FROM family_sign_ins").first();
  if (Number(waiting?.n) >= MAX_WAITING) return reply({ message: "Please try again in a few minutes." }, 429);
  for (let tries = 0; tries < 5; tries += 1) {
    const code = randomCode();
    const claimId = randomId();
    const { meta } = await env.DB.prepare("INSERT OR IGNORE INTO family_sign_ins (code, claim_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
      .bind(code, claimId, now, now + SIGN_IN_TTL_MS)
      .run();
    if (!meta?.changes) continue;
    return reply({ ok: true, code, claimId, url: `${parentApp(env)}/?class=${code}`, expiresIn: SIGN_IN_TTL_MS / 1000 });
  }
  return reply({ message: "Could not make a code. Try again." }, 503);
}

async function look(request, env, now) {
  const code = normalizeCode((await readJson(request))?.code);
  const row = code && (await env.DB.prepare("SELECT expires_at, family_id FROM family_sign_ins WHERE code = ?").bind(code).first());
  if (!row || row.expires_at <= now) return reply({ status: "expired" });
  return reply({ status: row.family_id ? "done" : "waiting" });
}

async function confirm(request, env, now) {
  const body = (await readJson(request)) || {};
  const code = normalizeCode(body.code);
  const familyId = String(body.familyId || "");
  if (!FAMILY_ID.test(familyId)) return reply({ message: "Unknown family." }, 400);
  if (!code) return reply({ status: "expired" });
  const { meta } = await env.DB.prepare("UPDATE family_sign_ins SET family_id = ?, name = ? WHERE code = ? AND family_id IS NULL AND expires_at > ?")
    .bind(familyId, String(body.name || "").trim().slice(0, 40), code, now)
    .run();
  return reply({ status: meta?.changes ? "done" : "expired" });
}

async function claim(request, env, url, now) {
  const claimId = String((await readJson(request))?.claimId || "");
  if (!/^[0-9a-f]{32}$/.test(claimId)) return reply({ status: "expired" });
  const row = await env.DB.prepare("SELECT expires_at, family_id, name FROM family_sign_ins WHERE claim_id = ?").bind(claimId).first();
  if (!row || row.expires_at <= now) return reply({ status: "expired" });
  if (!row.family_id) return reply({ status: "waiting" });
  // Collected once.
  const { meta } = await env.DB.prepare("DELETE FROM family_sign_ins WHERE claim_id = ? AND family_id IS NOT NULL").bind(claimId).run();
  if (!meta?.changes) return reply({ status: "expired" });
  const token = randomId() + randomId();
  await env.DB.prepare("INSERT INTO family_sessions (token_hash, family_id, name, created_at, expires_at) VALUES (?, ?, ?, ?, ?)")
    .bind(await sha256(token), row.family_id, row.name || "", now, now + SESSION_TTL_MS)
    .run();
  await firstSeen(env, row.family_id, now);
  return reply({ status: "done", name: row.name || "" }, 200, { "set-cookie": cookie(url, token, SESSION_TTL_MS / 1000) });
}

async function me(request, env, url, now) {
  const family = await familyOf(request, env, now);
  const privacy = `${parentApp(env)}/privacy`;
  if (!family) return reply({ signedIn: false, canSignIn: signInReady(env), progress: [], privacy });
  const [{ results }, owned, plan, mark] = await Promise.all([
    env.DB.prepare("SELECT lesson_id, scene, stars, finished_at, updated_at FROM family_progress WHERE family_id = ? ORDER BY updated_at DESC LIMIT 200").bind(family.familyId).all(),
    ownedLessons(env, family.familyId),
    plusOf(env, family.familyId, { fresh: url.searchParams.get("fresh") === "1", now }),
    sha256(family.familyId),
  ]);
  const progress = (results || []).map((row) => ({ lessonId: row.lesson_id, scene: row.scene, stars: row.stars, finished: !!row.finished_at, at: row.updated_at }));
  // Where a lesson is bought: the page adds &lesson=<id>. `family` lets the parent app tell that the parent who opened it
  // is signed in as somebody else; it is a hash's first letters, no use for anything else.
  const store = `${parentApp(env)}/?family=${mark.slice(0, 10)}`;
  return reply({ signedIn: true, canSignIn: true, name: family.name, progress, owned, ...plan, store, privacy });
}

async function saveProgress(request, env, now) {
  const family = await familyOf(request, env, now);
  if (!family) return reply({ message: "Not signed in." }, 401);
  const body = (await readJson(request)) || {};
  const lessonId = String(body.lessonId || "");
  const listed = await env.DB.prepare("SELECT 1 AS ok FROM family_shelf WHERE lesson_id = ?").bind(lessonId).first();
  if (!listed) return reply({ message: "Unknown lesson." }, 404);
  const done = body.done === true;
  const scene = done ? -1 : Number(body.scene);
  if (!Number.isInteger(scene) || scene > MAX_SCENES || (!done && scene < 0)) return reply({ message: "Unknown scene." }, 400);
  const stars = done ? Math.min(3, Math.max(0, Math.round(Number(body.stars) || 0))) : 0;
  await env.DB.prepare(
    `INSERT INTO family_progress (family_id, lesson_id, scene, stars, finished_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (family_id, lesson_id) DO UPDATE SET scene = excluded.scene, stars = MAX(stars, excluded.stars),
       finished_at = COALESCE(excluded.finished_at, finished_at), updated_at = excluded.updated_at`
  )
    .bind(family.familyId, lessonId, scene, stars, done ? now : null, now)
    .run();
  return reply({ ok: true });
}
