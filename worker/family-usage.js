// How much playing at home is used: one family_plays row for each lesson started. It feeds the daily limits, the
// admin page's report and nothing else; it holds no names, answers or recordings.
//
//   GET  /api/family-shelf/report?days=30          admin  starts, finishes, families and AI use
//   POST /api/family-shelf/families/:id/forget     admin  deletes what this site keeps about a family
import { sha256 } from "./family-link.js";
import { removeRoom } from "./room-index.js";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const PUBLIC_ROOM_OWNER = "public";
export const FAMILY_ROOM_OWNER = "family";
// A room at home refuses events after this long (a big screen left open over night).
export const PUBLIC_ROOM_LIFETIME_MS = 3 * HOUR;

export const LIMITS = {
  // Lessons one signed-in family may start in a day.
  familyPlaysPerDay: 30,
  // Lessons started without a sign-in: from one address, and across the site.
  visitorPlaysPerHour: 20,
  openPlaysPerHour: 300,
  // What the AI does for one lesson, and for one family (or one address) in a day. A full room of 40 phones stays under it.
  lesson: { recordings: 400, replies: 500 },
  day: { recordings: 800, replies: 1000 },
  // Recordings of everybody who is not signed in, in a day: a stop for the bill, far over normal use.
  openRecordingsPerDay: 20000,
};

// How long things are kept.
export const VISITOR_KEPT_MS = 2 * DAY;
export const PLAYS_KEPT_MS = 400 * DAY;

const reply = (body, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
const hkDay = (ms) => new Date(ms + 8 * HOUR).toISOString().slice(0, 10);

// The same address gives the same hash for one day only, and the secret keeps it from being worked back.
export async function visitorOf(request, env, now) {
  const address = request.headers.get("cf-connecting-ip") || "";
  return address ? (await sha256(`${hkDay(now)}:${address}:${env.FAMILY_LINK_SECRET || ""}`)).slice(0, 24) : "";
}

async function limited(env, kind, now) {
  await env.DB.prepare("INSERT INTO family_limit_hits (day, kind, n) VALUES (?, ?, 1) ON CONFLICT (day, kind) DO UPDATE SET n = n + 1").bind(hkDay(now), kind).run();
  return kind;
}

const count = async (env, sql, ...args) => Number((await env.DB.prepare(sql).bind(...args).first())?.n) || 0;

// Writes down a lesson that starts: { playId }, or { refused: "limit" | "busy" }.
export async function startPlay(env, { lessonId, family, visitor, way, solo }, now) {
  const since = now - DAY;
  if (family) {
    const today = await count(env, "SELECT COUNT(*) AS n FROM family_plays WHERE family_id = ? AND started_at > ?", family.familyId, since);
    if (today >= LIMITS.familyPlaysPerDay) return { refused: "limit", kind: await limited(env, "family_plays", now) };
  } else {
    const hour = now - HOUR;
    if (visitor && (await count(env, "SELECT COUNT(*) AS n FROM family_plays WHERE visitor = ? AND started_at > ?", visitor, hour)) >= LIMITS.visitorPlaysPerHour) {
      return { refused: "busy", kind: await limited(env, "visitor_plays", now) };
    }
    if ((await count(env, "SELECT COUNT(*) AS n FROM family_plays WHERE signed_in = 0 AND started_at > ?", hour)) >= LIMITS.openPlaysPerHour) {
      return { refused: "busy", kind: await limited(env, "open_plays", now) };
    }
    if ((await count(env, "SELECT SUM(recordings) AS n FROM family_plays WHERE signed_in = 0 AND started_at > ?", since)) >= LIMITS.openRecordingsPerDay) {
      return { refused: "busy", kind: await limited(env, "open_recordings", now) };
    }
  }
  const row = await env.DB.prepare("INSERT INTO family_plays (family_id, lesson_id, started_at, way, signed_in, visitor, solo) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id")
    .bind(family?.familyId || "", lessonId, now, way, family ? 1 : 0, family ? "" : visitor, solo ? 1 : 0)
    .first();
  return { playId: row.id };
}

export async function dropPlay(env, playId) {
  await env.DB.prepare("DELETE FROM family_plays WHERE id = ?").bind(playId).run();
}

// The room says how many played, and when the lesson came to its end.
export async function endPlay(env, playId, { players = 0, finished = false } = {}, now = Date.now()) {
  if (!playId || !env.DB) return;
  await env.DB.prepare("UPDATE family_plays SET players = MAX(players, ?), finished_at = COALESCE(finished_at, ?) WHERE id = ?")
    .bind(Number(players) || 0, finished ? now : null, playId)
    .run();
}

// Before the AI listens (kind "recordings") or answers ("replies"): whether this lesson, and this family today, has
// some left. Counted when it does. A database that does not answer never stops a lesson.
export async function takeAi(env, playId, kind, now = Date.now()) {
  if (!playId || !env.DB) return true;
  try {
    const play = await env.DB.prepare("SELECT * FROM family_plays WHERE id = ?").bind(playId).first();
    if (!play) return true;
    const [who, column] = play.family_id ? [play.family_id, "family_id"] : [play.visitor, "visitor"];
    const today = who ? await count(env, `SELECT SUM(${kind}) AS n FROM family_plays WHERE ${column} = ? AND started_at > ?`, who, now - DAY) : 0;
    if (play[kind] >= LIMITS.lesson[kind] || today >= LIMITS.day[kind]) {
      await limited(env, `${play[kind] >= LIMITS.lesson[kind] ? "lesson" : "day"}_${kind}`, now);
      return false;
    }
    await env.DB.prepare(`UPDATE family_plays SET ${kind} = ${kind} + 1 WHERE id = ?`).bind(playId).run();
  } catch (error) {
    console.error(JSON.stringify({ message: "family_usage_failed", error: error instanceof Error ? error.message : String(error) }));
  }
  return true;
}

export async function firstSeen(env, familyId, now) {
  await env.DB.prepare("INSERT OR IGNORE INTO family_seen (family_id, first_at) VALUES (?, ?)").bind(familyId, now).run();
}

// Hourly (index.js): rooms at home that nobody closed, with their recordings, and rows past their time.
export async function cleanFamilyData(env, now = Date.now()) {
  const { results } = await env.DB.prepare("SELECT room_id FROM open_rooms WHERE teacher_id IN (?, ?) AND created_at <= ? LIMIT 200")
    .bind(PUBLIC_ROOM_OWNER, FAMILY_ROOM_OWNER, now - PUBLIC_ROOM_LIFETIME_MS)
    .all();
  let rooms = 0;
  for (const { room_id: roomId } of results || []) {
    try {
      await env.ROOM.getByName(roomId).expirePublic();
      await removeRoom(env, roomId);
      rooms += 1;
    } catch (error) {
      console.error(JSON.stringify({ message: "family_room_clean_failed", roomId, error: error instanceof Error ? error.message : String(error) }));
    }
  }
  await env.DB.batch([
    env.DB.prepare("UPDATE family_plays SET visitor = '' WHERE visitor <> '' AND started_at <= ?").bind(now - VISITOR_KEPT_MS),
    env.DB.prepare("DELETE FROM family_plays WHERE started_at <= ?").bind(now - PLAYS_KEPT_MS),
    env.DB.prepare("DELETE FROM family_limit_hits WHERE day < ?").bind(hkDay(now - PLAYS_KEPT_MS)),
    env.DB.prepare("DELETE FROM family_sign_ins WHERE expires_at <= ?").bind(now),
    env.DB.prepare("DELETE FROM family_sessions WHERE expires_at <= ?").bind(now),
  ]);
  return { rooms };
}

// Everything this site keeps about a family goes. What it played and bought stays in the totals, with no family on it.
export async function forgetFamily(env, familyId, admin, now) {
  await env.DB.batch([
    ...["family_sessions", "family_sign_ins", "family_progress", "family_plus", "family_seen"].map((table) => env.DB.prepare(`DELETE FROM ${table} WHERE family_id = ?`).bind(familyId)),
    env.DB.prepare("UPDATE family_plays SET family_id = '' WHERE family_id = ?").bind(familyId),
    env.DB.prepare("UPDATE family_owned SET family_id = '', reason = '', ended_at = COALESCE(ended_at, ?), ended_by = CASE WHEN ended_at IS NULL THEN ? ELSE ended_by END, end_reason = 'Data deleted' WHERE family_id = ?")
      .bind(now, admin.adminId, familyId),
  ]);
  return reply({ ok: true });
}

export async function usageReport(env, url, now) {
  const days = [7, 30, 90].includes(Number(url.searchParams.get("days"))) ? Number(url.searchParams.get("days")) : 30;
  // Whole Hong Kong days, today included.
  const from = Date.parse(`${hkDay(now - (days - 1) * DAY)}T00:00:00+08:00`);
  const all = async (sql, ...args) => (await env.DB.prepare(sql).bind(...args).all()).results || [];
  const sums = "COUNT(*) AS starts, SUM(finished_at IS NOT NULL) AS finished, SUM(recordings) AS recordings, SUM(replies) AS replies";
  // Starts from before finishes were counted would make the rate look worse than it is.
  const since = "FROM family_plays WHERE started_at >= ? AND way <> ''";
  const [[total], ways, lessons, daily, newDaily, [families], bought, [refunds], limits] = await Promise.all([
    all(`SELECT ${sums}, SUM(signed_in) AS signedIn, SUM(solo) AS solo, COUNT(DISTINCT NULLIF(family_id, '')) AS families ${since}`, from),
    all(`SELECT way, COUNT(*) AS starts ${since} GROUP BY way`, from),
    all(`SELECT lesson_id AS lessonId, ${sums} ${since} GROUP BY lesson_id ORDER BY starts DESC`, from),
    all(`SELECT date((started_at + 28800000) / 1000, 'unixepoch') AS day, ${sums} ${since} GROUP BY day`, from),
    all("SELECT date((first_at + 28800000) / 1000, 'unixepoch') AS day, COUNT(*) AS n FROM family_seen WHERE first_at >= ? GROUP BY day", from),
    all(
      "SELECT COUNT(*) AS added, SUM(EXISTS (SELECT 1 FROM family_owned o WHERE o.family_id = s.family_id AND o.source = 'coins')) AS addedBought, SUM(EXISTS (SELECT 1 FROM family_plus p WHERE p.family_id = s.family_id AND p.plus_until > ?)) AS addedPlus FROM family_seen s WHERE first_at >= ?",
      now,
      from
    ),
    all("SELECT lesson_id AS lessonId, COUNT(*) AS n, SUM(coins) AS coins FROM family_owned WHERE source = 'coins' AND created_at >= ? GROUP BY lesson_id", from),
    all("SELECT COUNT(*) AS n, SUM(coins) AS coins FROM family_owned WHERE source = 'coins' AND ended_at >= ? AND end_reason <> 'Data deleted'", from),
    all("SELECT kind, SUM(n) AS n FROM family_limit_hits WHERE day >= ? GROUP BY kind ORDER BY n DESC", hkDay(from)),
  ]);
  const number = (row) => Object.fromEntries(Object.entries(row || {}).map(([key, value]) => [key, value ?? 0]));
  const sold = new Map(bought.map((row) => [row.lessonId, row]));
  const byDay = new Map(daily.map((row) => [row.day, row]));
  const fresh = new Map(newDaily.map((row) => [row.day, row.n]));
  return reply({
    ok: true,
    days,
    total: number(total),
    ways: Object.fromEntries(ways.map((row) => [row.way, row.starts])),
    families: number(families),
    bought: { n: bought.reduce((sum, row) => sum + row.n, 0), coins: bought.reduce((sum, row) => sum + row.coins, 0) },
    refunds: number(refunds),
    limits: Object.fromEntries(limits.map((row) => [row.kind, row.n])),
    lessons: [
      ...lessons.map((row) => ({ ...number(row), bought: sold.get(row.lessonId)?.n || 0 })),
      // Bought, but not played in these days.
      ...bought.filter((row) => !lessons.some((item) => item.lessonId === row.lessonId)).map((row) => ({ lessonId: row.lessonId, starts: 0, finished: 0, recordings: 0, replies: 0, bought: row.n })),
    ],
    daily: Array.from({ length: days }, (_, i) => hkDay(from + i * DAY)).map((day) => ({ day, starts: byDay.get(day)?.starts || 0, finished: byDay.get(day)?.finished || 0, families: fresh.get(day) || 0 })),
  });
}
