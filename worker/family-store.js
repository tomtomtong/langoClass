// What a family may play besides the free lessons: the ones it has (bought with Lango Coin in the parent app, or a
// gift from an admin) and, with Lango Plus, every standard one. The parent app keeps the coins and the plan; this
// site keeps which family has which lesson.
//
//   POST /api/family/store/lessons  the parent app's server: { familyId } → { lessons }, those it can buy and those it has
//   POST /api/family/store/grant    the parent app's server: { familyId, lessonId, purchaseId, coins, balance }
//        → { status: "granted" } or { status: "refused", reason }. The same purchaseId gets the same answer however
//        often it is sent, and one family gets a lesson once.
//   POST /api/family/store/forget   the parent app's server: { familyId } → { ok: true }, the parent deleted the account
//
//   POST /api/family-shelf/families          admin  { query } an email or a phone number, or { familyId }
//   POST /api/family-shelf/families/:id/forget  admin  deletes what this site keeps about it (family-usage.js)
//   POST /api/family-shelf/gifts             admin  { familyId, lessonId, reason }
//   POST /api/family-shelf/owned/:id/end     admin  { reason } takes a gift back, or refunds a bought one
import { lessonCover, lessonEmoji } from "./autoclass-api.js";
import { readLesson } from "./autoclass-lessons.js";
import { readJson } from "./d1-store.js";
import { FAMILY_ID, askParentApp, fromParentApp } from "./family-link.js";
import { forgetFamily } from "./family-usage.js";

export const TIERS = ["standard", "special"];
export const MAX_COINS = 100000;
// How long the parent app's word on Lango Plus is used before asking again, and how soon a screen that waits for a
// purchase may ask again.
export const PLUS_KEPT_MS = 10 * 60 * 1000;
export const PLUS_AGAIN_MS = 6 * 1000;

const reply = (body, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
const text = (value, max) => String(value || "").trim().slice(0, max);

export const forSale = (row) => row.tier === "standard" || Number(row.coins) > 0;

export async function owns(env, familyId, lessonId) {
  return !!(await env.DB.prepare("SELECT 1 AS ok FROM family_owned WHERE family_id = ? AND lesson_id = ? AND ended_at IS NULL").bind(familyId, lessonId).first());
}

export async function ownedLessons(env, familyId) {
  const { results } = await env.DB.prepare("SELECT lesson_id FROM family_owned WHERE family_id = ? AND ended_at IS NULL").bind(familyId).all();
  return (results || []).map((row) => row.lesson_id);
}

// Until when the family has Lango Plus (0: it has none), and its coins (null: not known). When the parent app does not
// answer, what it said last still counts: a paid plan does not stop because of an outage.
export async function plusOf(env, familyId, { fresh = false, now = Date.now() } = {}) {
  const known = await env.DB.prepare("SELECT * FROM family_plus WHERE family_id = ?").bind(familyId).first();
  const said = { plusUntil: Number(known?.plus_until) || 0, coins: known?.coins ?? null };
  if (known && now - known.checked_at < (fresh ? PLUS_AGAIN_MS : PLUS_KEPT_MS)) return said;
  const { ok, body } = await askParentApp(env, "family", { familyId });
  if (!ok || !body) return said;
  const next = { plusUntil: Math.max(0, Number(body.plusUntil) || 0), coins: Number.isInteger(body.coins) ? body.coins : null };
  await env.DB.prepare(
    "INSERT INTO family_plus (family_id, plus_until, coins, checked_at) VALUES (?, ?, ?, ?) ON CONFLICT (family_id) DO UPDATE SET plus_until = excluded.plus_until, coins = excluded.coins, checked_at = excluded.checked_at"
  )
    .bind(familyId, next.plusUntil, next.coins, now)
    .run();
  return next;
}

// ---- The parent app's server ----

export async function handleStoreLink(request, env, at, now) {
  if (!["POST store/lessons", "POST store/grant", "POST store/forget"].includes(at)) return null;
  if (!(await fromParentApp(request, env))) return reply({ message: "Not allowed." }, 403);
  const body = (await readJson(request)) || {};
  const familyId = String(body.familyId || "");
  if (!FAMILY_ID.test(familyId)) return reply({ message: "Unknown family." }, 400);
  if (at.endsWith("forget")) return forgetFamily(env, familyId, { adminId: "parent-app" }, now);
  return at.endsWith("lessons") ? lessonsForSale(env, familyId, new URL(request.url).origin, now) : grant(env, familyId, body, now);
}

// Every lesson on the shelf that is not open to all, and those the family has. `free`: in a free time now.
async function lessonsForSale(env, familyId, origin, now) {
  const [{ results: rows }, { results: free }, owned] = await Promise.all([
    env.DB.prepare("SELECT * FROM family_shelf ORDER BY sort, lesson_id").all(),
    env.DB.prepare("SELECT lesson_id FROM family_free_times WHERE starts_at <= ? AND ends_at > ?").bind(now, now).all(),
    ownedLessons(env, familyId),
  ]);
  const listed = (rows || []).filter((row) => owned.includes(row.lesson_id) || (row.shown && !row.open && forSale(row)));
  const found = await Promise.all(listed.map(async (row) => ({ row, lesson: await readLesson(env, row.lesson_id) })));
  const lessons = found
    .filter(({ lesson }) => lesson?.script && !lesson.takenDown)
    .map(({ row, lesson: { id, script } }) => {
      const cover = lessonCover(script);
      return {
        id,
        title: script.title || "",
        cover: cover ? new URL(cover, origin).toString() : null,
        emoji: lessonEmoji(script),
        scenes: (script.scenes || []).length,
        tier: row.tier,
        coins: Number(row.coins) || 0,
        owned: owned.includes(id),
        open: !!row.open,
        free: (free || []).some((time) => time.lesson_id === id),
      };
    });
  return reply({ ok: true, lessons });
}

async function grant(env, familyId, body, now) {
  const purchaseId = text(body.purchaseId, 80);
  const lessonId = text(body.lessonId, 80);
  const coins = Number(body.coins);
  if (!purchaseId || !lessonId || !Number.isInteger(coins) || coins <= 0) return reply({ message: "Not a purchase." }, 400);
  const answer = async () => {
    const row = await env.DB.prepare("SELECT family_id, lesson_id, ended_at FROM family_owned WHERE purchase_id = ?").bind(purchaseId).first();
    if (!row) return null;
    if (row.family_id !== familyId || row.lesson_id !== lessonId || row.ended_at) return { status: "refused", reason: "ended" };
    return { status: "granted" };
  };
  const before = await answer();
  if (before) return reply(before);
  const row = await env.DB.prepare("SELECT * FROM family_shelf WHERE lesson_id = ?").bind(lessonId).first();
  const lesson = row && (await readLesson(env, lessonId));
  if (!row || !row.shown || row.open || !(Number(row.coins) > 0) || !lesson?.script || lesson.takenDown) return reply({ status: "refused", reason: "not_listed" });
  if (Number(row.coins) !== coins) return reply({ status: "refused", reason: "price_changed" });
  await env.DB.prepare("INSERT OR IGNORE INTO family_owned (family_id, lesson_id, source, purchase_id, coins, created_at) VALUES (?, ?, 'coins', ?, ?, ?)")
    .bind(familyId, lessonId, purchaseId, coins, now)
    .run();
  const after = await answer();
  if (after && Number.isInteger(body.balance)) await env.DB.prepare("UPDATE family_plus SET coins = ? WHERE family_id = ?").bind(body.balance, familyId).run();
  return reply(after || { status: "refused", reason: "already_owned" });
}

// ---- The admin page ----

export async function handleStoreAdmin(request, env, { kind, id, act }, admin, now) {
  if (request.method.toUpperCase() !== "POST") return reply({ message: "Not found." }, 404);
  const body = (await readJson(request)) || {};
  if (kind === "families" && !id) return findFamily(env, body, now);
  if (kind === "families" && FAMILY_ID.test(id || "") && act === "forget") return forgetFamily(env, id, admin, now);
  if (kind === "gifts" && !id) return give(env, body, admin, now);
  if (kind === "owned" && id && act === "end") return endOwned(env, id, body, admin, now);
  return reply({ message: "Not found." }, 404);
}

// The parent app knows whose email or number it is; nothing of it is kept here.
async function findFamily(env, body, now) {
  const familyId = String(body.familyId || "");
  const query = text(body.query, 200);
  if (!query && !FAMILY_ID.test(familyId)) return reply({ message: "Type an email or a phone number." }, 400);
  const asked = await askParentApp(env, "find", FAMILY_ID.test(familyId) ? { familyId } : { query });
  if (asked.status === 404) return reply({ message: "No parent account has that email or phone number." }, 404);
  if (!asked.ok || !FAMILY_ID.test(String(asked.body?.familyId || ""))) return reply({ message: "The parent app did not answer. Try again." }, 502);
  const found = asked.body;
  const [owned, plays] = await Promise.all([
    env.DB.prepare("SELECT * FROM family_owned WHERE family_id = ? ORDER BY id DESC LIMIT 200").bind(found.familyId).all(),
    env.DB.prepare("SELECT COUNT(*) AS n, MAX(started_at) AS last FROM family_plays WHERE family_id = ?").bind(found.familyId).first(),
  ]);
  return reply({
    ok: true,
    family: { familyId: found.familyId, name: text(found.name, 60), contact: text(found.contact, 80), coins: found.coins ?? null, plusUntil: Number(found.plusUntil) > now ? Number(found.plusUntil) : 0, plays: Number(plays?.n) || 0, lastPlay: plays?.last || null },
    owned: (owned.results || []).map((row) => ({ id: row.id, lessonId: row.lesson_id, source: row.source, coins: row.coins, reason: row.reason, at: row.created_at, endedAt: row.ended_at, endReason: row.end_reason })),
  });
}

async function give(env, body, admin, now) {
  const familyId = String(body.familyId || "");
  const lessonId = text(body.lessonId, 80);
  const reason = text(body.reason, 200);
  if (!FAMILY_ID.test(familyId)) return reply({ message: "Find the family first." }, 400);
  if (!reason) return reply({ message: "Write why you give it." }, 400);
  if (!(await env.DB.prepare("SELECT 1 AS ok FROM family_shelf WHERE lesson_id = ?").bind(lessonId).first())) return reply({ message: "Choose a lesson." }, 404);
  const { meta } = await env.DB.prepare("INSERT OR IGNORE INTO family_owned (family_id, lesson_id, source, reason, given_by, created_at) VALUES (?, ?, 'gift', ?, ?, ?)")
    .bind(familyId, lessonId, reason, admin.adminId, now)
    .run();
  if (!meta?.changes) return reply({ message: "This family has that lesson already." }, 409);
  return reply({ ok: true }, 201);
}

async function endOwned(env, id, body, admin, now) {
  const reason = text(body.reason, 200);
  if (!reason) return reply({ message: "Write why." }, 400);
  const row = await env.DB.prepare("SELECT * FROM family_owned WHERE id = ?").bind(Number(id)).first();
  if (!row) return reply({ message: "Not found." }, 404);
  if (row.ended_at) return reply({ ok: true });
  // The coins go back first: the parent app gives them back once, so doing this again after a failure is safe.
  if (row.source === "coins") {
    const refund = await askParentApp(env, "refund", { purchaseId: row.purchase_id });
    if (!refund.ok) return reply({ message: refund.status === 404 ? "The parent app has no such purchase." : "The parent app did not answer, so nothing was changed. Try again." }, 502);
  }
  await env.DB.batch([
    env.DB.prepare("UPDATE family_owned SET ended_at = ?, ended_by = ?, end_reason = ? WHERE id = ? AND ended_at IS NULL").bind(now, admin.adminId, reason, row.id),
    // The next look asks for the new balance.
    env.DB.prepare("UPDATE family_plus SET checked_at = 0 WHERE family_id = ?").bind(row.family_id),
  ]);
  return reply({ ok: true });
}
