// The lessons for playing at home, and who may start one now: a lesson is open (no sign-in), free for families that
// signed in during its free times, there for families with Lango Plus or that bought it (family-store.js), or shut.
// The admin page's "Play at home" sets it all.
//
//   GET    /api/family-shelf                     admin  { lessons, freeTimes, now }
//   PUT    /api/family-shelf/lessons/:id         admin  { open, tier, coins, solo, shown, sort }  adds it or changes it
//   DELETE /api/family-shelf/lessons/:id         admin  off the shelf, with its coming free times
//   POST   /api/family-shelf/free-times          admin  { lessonId, startsAt, endsAt } (ms) → { freeTime, overlaps }
//   DELETE /api/family-shelf/free-times/:id      admin  a coming one is removed, a running one ends now
//   GET    /api/family-shelf/report              admin  how it is used (family-usage.js)
import { isLessonId } from "../lib/autoclass-script.mjs";
import { readLesson } from "./autoclass-lessons.js";
import { readJson, requireAdmin, requireTeacher } from "./d1-store.js";
import { familyOf } from "./family.js";
import { usageReport } from "./family-usage.js";
import { MAX_COINS, TIERS, forSale, handleStoreAdmin, ownedLessons, owns, plusOf } from "./family-store.js";

const DAY = 24 * 60 * 60 * 1000;
export const MAX_FREE_MS = 60 * DAY;

const reply = (body, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

const shelfRow = (row) => ({ lessonId: row.lesson_id, open: !!row.open, tier: row.tier, coins: Number(row.coins) || 0, solo: !!row.solo, shown: !!row.shown, sort: Number(row.sort) || 0 });
const timeRow = (row) => ({ id: row.id, lessonId: row.lesson_id, startsAt: row.starts_at, endsAt: row.ends_at });

// The lessons a family sees, in order, each with the free time it is in or the next one to come. One taken off the
// shelf stays for the families that have it.
export async function shelfLessons(env, now = Date.now(), family = null) {
  const [shelf, times, owned] = await Promise.all([
    env.DB.prepare("SELECT * FROM family_shelf ORDER BY sort, lesson_id").all(),
    env.DB.prepare("SELECT * FROM family_free_times WHERE ends_at > ? ORDER BY starts_at").bind(now).all(),
    family ? ownedLessons(env, family.familyId) : [],
  ]);
  return (shelf.results || [])
    .map(shelfRow)
    .filter((item) => item.shown || owned.includes(item.lessonId))
    .map((item) => ({ ...item, free: (times.results || []).map(timeRow).find((time) => time.lessonId === item.lessonId) || null }));
}

// Whether this lesson may start now: "yes", "signIn" (it is free now, for a family that signs in), "buy" (with Lango
// Plus or coins) or "no". way: what a "yes" is from, 'open', 'owned', 'free' or 'plus'.
export async function startWay(env, lessonId, family, now = Date.now()) {
  const yes = (way) => ({ allowed: "yes", way });
  const row = await env.DB.prepare("SELECT * FROM family_shelf WHERE lesson_id = ?").bind(String(lessonId || "")).first();
  if (!row) return { allowed: "no" };
  if (row.shown && row.open) return yes("open");
  if (family && (await owns(env, family.familyId, row.lesson_id))) return yes("owned");
  if (!row.shown) return { allowed: "no" };
  const free = await env.DB.prepare("SELECT 1 AS ok FROM family_free_times WHERE lesson_id = ? AND starts_at <= ? AND ends_at > ?").bind(row.lesson_id, now, now).first();
  if (free) return family ? yes("free") : { allowed: "signIn" };
  if (family && row.tier === "standard" && (await plusOf(env, family.familyId, { now })).plusUntil > now) return yes("plus");
  return { allowed: forSale(row) ? "buy" : "no" };
}

// A lesson that is not open to everyone is not handed to everyone either. Its script is for a family that may start
// it or did so lately (its free time may be over by now), and for a teacher, whose classes play the same lessons.
const PLAYING_MS = 3 * 60 * 60 * 1000;
export async function mayReadLesson(request, env, lessonId, now = Date.now()) {
  if (!env.DB) return true;
  const row = await env.DB.prepare("SELECT open FROM family_shelf WHERE lesson_id = ?").bind(String(lessonId || "")).first();
  if (!row || row.open) return true;
  const family = await familyOf(request, env, now);
  if (family) {
    const lately = await env.DB.prepare("SELECT 1 AS ok FROM family_plays WHERE family_id = ? AND lesson_id = ? AND started_at > ?").bind(family.familyId, lessonId, now - PLAYING_MS).first();
    if (lately || (await startWay(env, lessonId, family, now)).allowed === "yes") return true;
  }
  return !!request.headers.get("authorization") && !((await requireTeacher(request, env)) instanceof Response);
}

export async function onShelf(env, lessonId) {
  return !!(await env.DB.prepare("SELECT 1 AS ok FROM family_shelf WHERE lesson_id = ? AND shown = 1").bind(String(lessonId || "")).first());
}

export async function handleFamilyShelf(request, env, url, now = Date.now()) {
  const match = url.pathname.replace(/\/+$/, "").match(/^\/api\/family-shelf(?:\/(lessons|free-times|families|gifts|owned|report)(?:\/([^/]+)(?:\/(end|forget))?)?)?$/);
  if (!match) return null;
  if (!env.DB) return reply({ message: "Not available." }, 503);
  const admin = await requireAdmin(request, env);
  if (admin instanceof Response) return admin;
  const [, kind, id, act] = match;
  if (kind === "report" && !id && request.method.toUpperCase() === "GET") return usageReport(env, url, now);
  if (["families", "gifts", "owned"].includes(kind)) return handleStoreAdmin(request, env, { kind, id, act }, admin, now);
  if (act) return reply({ message: "Not found." }, 404);
  const method = request.method.toUpperCase();
  if (method === "GET" && !kind) return overview(env, now);
  if (method === "PUT" && kind === "lessons" && id) return saveLesson(request, env, id, now);
  if (method === "DELETE" && kind === "lessons" && id) return removeLesson(env, id, now);
  if (method === "POST" && kind === "free-times" && !id) return addFreeTime(request, env, now);
  if (method === "DELETE" && kind === "free-times" && id) return endFreeTime(env, id, now);
  return reply({ message: "Not found." }, 404);
}

async function overview(env, now) {
  const [shelf, times] = await Promise.all([
    env.DB.prepare("SELECT * FROM family_shelf ORDER BY sort, lesson_id").all(),
    env.DB.prepare("SELECT * FROM family_free_times WHERE ends_at > ? ORDER BY starts_at").bind(now - 60 * DAY).all(),
  ]);
  return reply({ ok: true, now, lessons: (shelf.results || []).map(shelfRow), freeTimes: (times.results || []).map(timeRow) });
}

async function saveLesson(request, env, id, now) {
  if (!isLessonId(id)) return reply({ message: "Unknown lesson." }, 400);
  const lesson = await readLesson(env, id);
  if (!lesson?.script) return reply({ message: "There is no such lesson." }, 404);
  const old = await env.DB.prepare("SELECT * FROM family_shelf WHERE lesson_id = ?").bind(id).first();
  const last = old ? null : await env.DB.prepare("SELECT MAX(sort) AS n FROM family_shelf").first();
  const now_ = old ? shelfRow(old) : { open: false, tier: "standard", coins: 0, solo: false, shown: true, sort: (Number(last?.n) || 0) + 1 };
  const body = (await readJson(request)) || {};
  const flag = (key) => (typeof body[key] === "boolean" ? body[key] : now_[key]);
  const coins = body.coins === undefined ? now_.coins : Number(body.coins);
  if (!Number.isInteger(coins) || coins < 0 || coins > MAX_COINS) return reply({ message: `The price is a whole number of Lango Coin, from 0 to ${MAX_COINS}.` }, 400);
  const tier = TIERS.includes(body.tier) ? body.tier : now_.tier;
  const next = { open: flag("open"), tier, coins, solo: flag("solo"), shown: flag("shown"), sort: Number.isInteger(body.sort) ? body.sort : now_.sort };
  await env.DB.prepare("INSERT OR REPLACE INTO family_shelf (lesson_id, open, tier, coins, solo, shown, sort, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(id, Number(next.open), next.tier, next.coins, Number(next.solo), Number(next.shown), next.sort, now)
    .run();
  return reply({ ok: true, lesson: { lessonId: id, ...next } });
}

async function removeLesson(env, id, now) {
  const has = await env.DB.prepare("SELECT COUNT(*) AS n FROM family_owned WHERE lesson_id = ? AND ended_at IS NULL").bind(id).first();
  if (Number(has?.n)) return reply({ message: `${has.n === 1 ? "A family has" : `${has.n} families have`} this lesson. Turn off “Shown” instead: it is no longer sold, and they keep it.` }, 409);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM family_shelf WHERE lesson_id = ?").bind(id),
    env.DB.prepare("DELETE FROM family_free_times WHERE lesson_id = ? AND starts_at > ?").bind(id, now),
    env.DB.prepare("UPDATE family_free_times SET ends_at = ? WHERE lesson_id = ? AND ends_at > ?").bind(now, id, now),
  ]);
  return reply({ ok: true });
}

async function addFreeTime(request, env, now) {
  const body = (await readJson(request)) || {};
  const lessonId = String(body.lessonId || "");
  const startsAt = Number(body.startsAt);
  const endsAt = Number(body.endsAt);
  if (!Number.isSafeInteger(startsAt) || !Number.isSafeInteger(endsAt)) return reply({ message: "Give a start and an end." }, 400);
  if (endsAt <= startsAt) return reply({ message: "The end must be after the start." }, 400);
  if (endsAt <= now) return reply({ message: "That time has passed already." }, 400);
  if (endsAt - startsAt > MAX_FREE_MS) return reply({ message: "A free time can be 60 days at most." }, 400);
  const row = await env.DB.prepare("SELECT open FROM family_shelf WHERE lesson_id = ?").bind(lessonId).first();
  if (!row) return reply({ message: "Add the lesson to Play at home first." }, 404);
  if (row.open) return reply({ message: "This lesson needs no sign-in, so it is always free." }, 409);
  // One that is over, or was ended just now, is not in the way.
  const { results } = await env.DB.prepare("SELECT * FROM family_free_times WHERE starts_at < ? AND ends_at > ? ORDER BY starts_at").bind(endsAt, Math.max(startsAt, now)).all();
  const overlaps = (results || []).map(timeRow);
  if (overlaps.some((time) => time.lessonId === lessonId)) return reply({ message: "This lesson already has a free time then." }, 409);
  const made = await env.DB.prepare("INSERT INTO family_free_times (lesson_id, starts_at, ends_at, created_at) VALUES (?, ?, ?, ?) RETURNING *").bind(lessonId, startsAt, endsAt, now).first();
  return reply({ ok: true, freeTime: timeRow(made), overlaps }, 201);
}

async function endFreeTime(env, id, now) {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM family_free_times WHERE id = ? AND starts_at > ?").bind(Number(id), now),
    env.DB.prepare("UPDATE family_free_times SET ends_at = ? WHERE id = ? AND ends_at > ?").bind(now, Number(id), now),
  ]);
  return reply({ ok: true });
}
