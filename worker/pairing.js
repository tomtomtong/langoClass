// Signing a TV (or any big screen) in with a phone: the Apple TV and Android TV stores do not let
// an app make people type a password with a remote.
//
//   POST /api/pair/start           the TV asks for a code: { code, pairId, expiresIn }
//   GET  /api/pair/:code           the phone checks the code is real and still waiting
//   POST /api/pair/:code/confirm   a teacher signed in on the phone gives the TV their sign-in
//   POST /api/pair/claim           the TV, with its secret pairId, collects the sign-in once
//
// The code is short, so it can sit in a QR code and be typed; it is never enough on its own to
// read anything back. Only the pairId, which never leaves the TV, collects the sign-in, and a row
// is removed as soon as it is collected or after ten minutes.
import { json, readJson, requireTeacher } from "./d1-store.js";

export const PAIR_TTL_MS = 10 * 60 * 1000;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I
const CODE_LENGTH = 8;

export function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

export function randomId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function normalizeCode(value) {
  const code = String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  return code.length === CODE_LENGTH && [...code].every((c) => CODE_ALPHABET.includes(c)) ? code : "";
}

async function sweep(env, now) {
  await env.DB.prepare("DELETE FROM device_pairings WHERE expires_at <= ?").bind(now).run();
}

export async function handlePairing(request, env, url, now = Date.now()) {
  const pathname = url.pathname.replace(/\/+$/, "");
  if (!pathname.startsWith("/api/pair/")) return null;
  const method = request.method.toUpperCase();
  if (!env.DB) return json({ message: "Pairing is not available." }, 503);

  if (method === "POST" && pathname === "/api/pair/start") {
    await sweep(env, now);
    for (let tries = 0; tries < 5; tries += 1) {
      const code = randomCode();
      const pairId = randomId();
      const { meta } = await env.DB.prepare(
        "INSERT OR IGNORE INTO device_pairings (code, pair_id, created_at, expires_at) VALUES (?, ?, ?, ?)"
      )
        .bind(code, pairId, now, now + PAIR_TTL_MS)
        .run();
      if (meta?.changes) return json({ ok: true, code, pairId, expiresIn: PAIR_TTL_MS / 1000 });
    }
    return json({ message: "Could not make a code. Try again." }, 503);
  }

  if (method === "POST" && pathname === "/api/pair/claim") {
    const { pairId } = await readJson(request);
    if (!/^[0-9a-f]{32}$/.test(String(pairId || ""))) return json({ message: "Unknown pairing." }, 404);
    const row = await env.DB.prepare("SELECT code, expires_at, user_json FROM device_pairings WHERE pair_id = ?").bind(pairId).first();
    if (!row || row.expires_at <= now) return json({ ok: false, status: "expired", message: "This code has expired." }, 404);
    if (!row.user_json) return json({ ok: true, status: "waiting" });
    // Collected once: the sign-in leaves the store as it leaves for the TV.
    const { meta } = await env.DB.prepare("DELETE FROM device_pairings WHERE pair_id = ? AND user_json IS NOT NULL").bind(pairId).run();
    if (!meta?.changes) return json({ ok: false, status: "expired", message: "This code has expired." }, 404);
    return json({ ok: true, status: "done", user: JSON.parse(row.user_json) });
  }

  const match = pathname.match(/^\/api\/pair\/([^/]+)(\/confirm)?$/);
  const code = normalizeCode(match?.[1]);
  if (!match || !code) return json({ message: "That is not a pairing code." }, 404);
  const row = await env.DB.prepare("SELECT expires_at, user_json FROM device_pairings WHERE code = ?").bind(code).first();
  const live = row && row.expires_at > now;

  if (method === "GET" && !match[2]) {
    if (!live) return json({ ok: false, status: "expired", message: "This code has expired. Show a new one on the TV." }, 404);
    return json({ ok: true, status: row.user_json ? "done" : "waiting", expiresIn: Math.ceil((row.expires_at - now) / 1000) });
  }

  if (method === "POST" && match[2]) {
    const teacher = await requireTeacher(request, env);
    if (teacher instanceof Response) return teacher;
    if (!live) return json({ ok: false, status: "expired", message: "This code has expired. Show a new one on the TV." }, 404);
    if (row.user_json) return json({ ok: false, status: "done", message: "This TV is already signed in." }, 409);
    // The phone's own account, with the token the CMS has just accepted, never what the body says.
    const input = await readJson(request);
    const given = input?.user && typeof input.user === "object" ? input.user : {};
    const keep = ["username", "firstName", "lastName", "school_id", "schoolId", "schoolName"];
    const user = { id: teacher.teacherId, token: teacher.token };
    for (const key of keep) if (given[key] != null) user[key] = String(given[key]).slice(0, 120);
    const { meta } = await env.DB.prepare("UPDATE device_pairings SET teacher_id = ?, user_json = ? WHERE code = ? AND user_json IS NULL AND expires_at > ?")
      .bind(String(teacher.teacherId), JSON.stringify(user), code, now)
      .run();
    if (!meta?.changes) return json({ ok: false, status: "done", message: "This TV is already signed in." }, 409);
    return json({ ok: true, status: "done" });
  }

  return json({ message: "Not found." }, 404);
}
