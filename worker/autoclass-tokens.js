// Autoclass tokens (docs/autoclass-cms-design.md, "Token 制度"): what a teacher may spend on
// renders. Tables in migrations/0005_autoclass_tokens.sql.
//
// - An admin sets each teacher's monthly allowance, or leaves it on the default (the
//   autoclass-token-settings document, 0 until an admin sets it).
// - On the first use in a new month (Hong Kong time) the allowance is filled back up to that
//   number; what was left last month is not added on top.
// - Extra tokens an admin grants are kept apart and do not expire. Spending takes the allowance
//   first, then the extra.
// - A render is charged when it starts and refunded if it fails.
// - One token is about US$0.01 of cost (docs/autoclass-cost.md).
import { readDoc, writeDoc } from "./d1-store.js";
import { VOICE_CACHE_PREFIX } from "./autoclass-lessons.js";
import { spokenLines } from "../lib/autoclass-script.mjs";
import { MANDARIN_VOICE, isMandarin, voiceKey } from "../video-container/voice.mjs";
import { hasVoiceTags, splitVoiceSegments } from "../video-container/autoclass/voice-segments.mjs";

const SETTINGS_DOC = "autoclass-token-settings";
export const MAX_TOKENS = 1_000_000;

// What a render costs. The container is about US$0.1–0.15 a render; Cantonese is voiced by
// ElevenLabs at about US$0.2 per 1,000 characters, the other languages by Inworld at about US$0.01.
// Lines already in the voice cache cost nothing.
export const TOKEN_PRICES = { render: 15, cantoneseCharsPerToken: 50, otherCharsPerToken: 1000 };

// What the AI lesson writer charges per call (worker/autoclass-ai.js): the outline, the intro and
// outro, and each scene. A ten-scene lesson is about 12 tokens, near the design's 10.
export const AI_PRICES = { outline: 2, shell: 1, scene: 1, revise: 1, picture: 5 };

const HK_OFFSET_MS = 8 * 3600 * 1000;

// "2026-12": the month a refill belongs to, in Hong Kong time.
export function hkMonth(now = new Date()) {
  return new Date(now.getTime() + HK_OFFSET_MS).toISOString().slice(0, 7);
}

// "2027-01-01": the day the next refill happens.
export function nextRefillDate(now = new Date()) {
  const [year, month] = hkMonth(now).split("-").map(Number);
  return month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, "0")}-01`;
}

export async function tokenSettings(env) {
  const saved = await readDoc(env, SETTINGS_DOC, {});
  return { defaultMonthly: tokenCount(saved?.defaultMonthly) ?? 0 };
}

export async function saveTokenSettings(env, input) {
  const defaultMonthly = tokenCount(input?.defaultMonthly);
  if (defaultMonthly == null) return { error: "The default allowance is a whole number from 0." };
  await writeDoc(env, SETTINGS_DOC, { defaultMonthly });
  return { settings: { defaultMonthly } };
}

function tokenCount(value) {
  const n = Number(value);
  return value !== null && value !== "" && Number.isInteger(n) && n >= 0 && n <= MAX_TOKENS ? n : null;
}

const id = (teacherId) => String(teacherId);
const nowIso = () => new Date().toISOString();

function readRow(env, teacherId) {
  return env.DB.prepare("SELECT * FROM token_accounts WHERE teacher_id = ?").bind(id(teacherId)).first();
}

function accountView(row, defaultMonthly, now = new Date()) {
  const monthly = row?.monthly ?? null;
  const effectiveMonthly = monthly ?? defaultMonthly;
  // A month not yet refilled shows what the refill will give.
  const fresh = !row || row.refilled_month !== hkMonth(now);
  const allowanceLeft = fresh ? effectiveMonthly : Number(row.allowance_left);
  const extra = Number(row?.extra || 0);
  return {
    teacherId: row ? row.teacher_id : null,
    monthly,
    effectiveMonthly,
    allowanceLeft,
    extra,
    balance: allowanceLeft + extra,
    nextRefill: nextRefillDate(now),
    updatedAt: row?.updated_at || null,
  };
}

async function addLedger(env, teacherId, { kind, amount, balance, note = "", ref = null, byAdmin = null }) {
  const result = await env.DB.prepare(
    "INSERT OR IGNORE INTO token_ledger (id, teacher_id, at, kind, amount, balance, note, ref, by_admin) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
  )
    .bind(crypto.randomUUID(), id(teacherId), nowIso(), kind, amount, balance, String(note).slice(0, 200), ref, byAdmin == null ? null : String(byAdmin))
    .run();
  return Number(result?.meta?.changes || 0) > 0;
}

// The teacher's account, opened or refilled for this month first.
export async function tokenAccount(env, teacherId, now = new Date()) {
  const { defaultMonthly } = await tokenSettings(env);
  const month = hkMonth(now);
  let row = await readRow(env, teacherId);
  if (!row) {
    const opened = await env.DB.prepare(
      "INSERT OR IGNORE INTO token_accounts (teacher_id, monthly, allowance_left, extra, refilled_month, updated_at) VALUES (?, NULL, ?, 0, ?, ?)"
    )
      .bind(id(teacherId), defaultMonthly, month, nowIso())
      .run();
    if (Number(opened?.meta?.changes || 0) > 0 && defaultMonthly > 0) {
      await addLedger(env, teacherId, { kind: "refill", amount: defaultMonthly, balance: defaultMonthly, note: `Monthly allowance for ${month}`, ref: `refill:${month}` });
    }
    row = await readRow(env, teacherId);
  } else if (row.refilled_month !== month) {
    const target = row.monthly ?? defaultMonthly;
    // Only one request does the refill, however many arrive together.
    const done = await env.DB.prepare(
      "UPDATE token_accounts SET allowance_left = ?, refilled_month = ?, updated_at = ? WHERE teacher_id = ? AND refilled_month = ?"
    )
      .bind(target, month, nowIso(), id(teacherId), row.refilled_month)
      .run();
    if (Number(done?.meta?.changes || 0) > 0 && target !== Number(row.allowance_left)) {
      await addLedger(env, teacherId, {
        kind: "refill",
        amount: target - Number(row.allowance_left),
        balance: target + Number(row.extra),
        note: `Monthly allowance for ${month}`,
        ref: `refill:${month}`,
      });
    }
    row = await readRow(env, teacherId);
  }
  return accountView(row, defaultMonthly, now);
}

// Takes `amount` tokens (allowance first, then extra) → { ok, account }; ok is false and nothing is
// taken when the balance is too low.
export async function spendTokens(env, teacherId, amount, { kind = "render", ref = null, note = "" } = {}) {
  const before = await tokenAccount(env, teacherId);
  if (!(amount > 0)) return { ok: true, account: before };
  const row = await env.DB.prepare(
    `UPDATE token_accounts
        SET allowance_left = MAX(allowance_left - ?1, 0),
            extra = extra - MAX(?1 - allowance_left, 0),
            updated_at = ?2
      WHERE teacher_id = ?3 AND allowance_left + extra >= ?1
      RETURNING allowance_left, extra`
  )
    .bind(amount, nowIso(), id(teacherId))
    .first();
  if (!row) return { ok: false, account: before };
  await addLedger(env, teacherId, { kind, amount: -amount, balance: Number(row.allowance_left) + Number(row.extra), note, ref });
  return { ok: true, account: await tokenAccount(env, teacherId) };
}

// Gives back what a render job was charged, once. Tokens charged this month go back to the
// allowance; older ones become extra, so a refund never disappears in a refill.
export async function refundRender(env, jobId, note = "Render failed") {
  const charge = await env.DB.prepare("SELECT * FROM token_ledger WHERE kind = 'render' AND ref = ? LIMIT 1").bind(String(jobId)).first();
  if (!charge || Number(charge.amount) >= 0) return false;
  const amount = -Number(charge.amount);
  const teacherId = charge.teacher_id;
  await tokenAccount(env, teacherId);
  // The ledger row first: its unique (teacher, kind, ref) makes a second refund a no-op.
  const claimed = await addLedger(env, teacherId, { kind: "refund", amount, balance: 0, note, ref: String(jobId) });
  if (!claimed) return false;
  const column = hkMonth(new Date(charge.at)) === hkMonth() ? "allowance_left" : "extra";
  const row = await env.DB.prepare(`UPDATE token_accounts SET ${column} = ${column} + ?, updated_at = ? WHERE teacher_id = ? RETURNING allowance_left, extra`)
    .bind(amount, nowIso(), teacherId)
    .first();
  await env.DB.prepare("UPDATE token_ledger SET balance = ? WHERE teacher_id = ? AND kind = 'refund' AND ref = ?")
    .bind(Number(row?.allowance_left || 0) + Number(row?.extra || 0), teacherId, String(jobId))
    .run();
  return true;
}

// An admin sets a teacher's monthly allowance (null = the default). This month's allowance moves
// by the difference straight away, so raising it lets the teacher render today.
export async function setMonthlyAllowance(env, teacherId, monthlyInput, adminId) {
  const monthly = monthlyInput === null ? null : tokenCount(monthlyInput);
  if (monthlyInput !== null && monthly == null) return { error: "The monthly allowance is a whole number from 0, or empty for the default." };
  const before = await tokenAccount(env, teacherId);
  const { defaultMonthly } = await tokenSettings(env);
  const next = monthly ?? defaultMonthly;
  const row = await env.DB.prepare(
    "UPDATE token_accounts SET monthly = ?, allowance_left = MAX(allowance_left + ?, 0), updated_at = ? WHERE teacher_id = ? RETURNING allowance_left, extra"
  )
    .bind(monthly, next - before.effectiveMonthly, nowIso(), id(teacherId))
    .first();
  const change = Number(row.allowance_left) - before.allowanceLeft;
  if (next !== before.effectiveMonthly) {
    await addLedger(env, teacherId, {
      kind: "allowance",
      amount: change,
      balance: Number(row.allowance_left) + Number(row.extra),
      note: `Monthly allowance ${before.effectiveMonthly} → ${next}${monthly == null ? " (default)" : ""}`,
      byAdmin: adminId,
    });
  }
  return { account: await tokenAccount(env, teacherId) };
}

// An admin gives (or, with a negative amount, takes back) extra tokens, with a reason.
export async function grantTokens(env, teacherId, amountInput, reasonInput, adminId) {
  const amount = Number(amountInput);
  const reason = String(reasonInput || "").trim();
  if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > MAX_TOKENS) return { error: "Give a whole number of tokens (negative to take some back)." };
  if (!reason) return { error: "Write a reason; the teacher sees it in their history." };
  await tokenAccount(env, teacherId);
  const before = await readRow(env, teacherId);
  const row = await env.DB.prepare("UPDATE token_accounts SET extra = MAX(extra + ?, 0), updated_at = ? WHERE teacher_id = ? RETURNING allowance_left, extra")
    .bind(amount, nowIso(), id(teacherId))
    .first();
  await addLedger(env, teacherId, {
    kind: "grant",
    amount: Number(row.extra) - Number(before.extra),
    balance: Number(row.allowance_left) + Number(row.extra),
    note: reason,
    byAdmin: adminId,
  });
  return { account: await tokenAccount(env, teacherId) };
}

export async function tokenLedger(env, teacherId, limit = 50) {
  const rows = await env.DB.prepare("SELECT at, kind, amount, balance, note, ref FROM token_ledger WHERE teacher_id = ? ORDER BY at DESC, rowid DESC LIMIT ?")
    .bind(id(teacherId), Math.max(1, Math.min(200, Number(limit) || 50)))
    .all();
  return (rows.results || []).map((row) => ({ ...row, amount: Number(row.amount), balance: Number(row.balance) }));
}

// Every account an admin has to look after, as it stands this month.
export async function listTokenAccounts(env) {
  const { defaultMonthly } = await tokenSettings(env);
  const rows = await env.DB.prepare("SELECT * FROM token_accounts ORDER BY updated_at DESC").all();
  return (rows.results || []).map((row) => accountView(row, defaultMonthly));
}

// What rendering `script` would cost now: the render itself plus every line piece not yet in the
// voice cache, voiced as the renderer would (video-container/autoclass/job.mjs makeVoice).
export async function estimateRender(env, script) {
  const language = script?.voice?.language || "en-US";
  const rate = script?.voice?.speakingRate || 1;
  const pieces = new Map();
  for (const line of spokenLines(script)) {
    const parts = hasVoiceTags(line) ? splitVoiceSegments(line, language) : [{ language, text: line }];
    for (const part of parts) pieces.set(`${part.language}\n${part.text}`, part);
  }
  const list = [...pieces.values()];
  let cachedLines = 0;
  let cantoneseChars = 0;
  let otherChars = 0;
  for (let i = 0; i < list.length; i += 50) {
    await Promise.all(
      list.slice(i, i + 50).map(async (part) => {
        const hit = env.UPLOADS ? await env.UPLOADS.head(`${VOICE_CACHE_PREFIX}/${voiceKey(part.text, part.language, rate, isMandarin(part.language) ? MANDARIN_VOICE : undefined)}.mp3`) : null;
        const chars = [...part.text].length;
        if (hit) cachedLines += 1;
        else if (part.language === "yue-HK" || isMandarin(part.language)) cantoneseChars += chars;
        else otherChars += chars;
      })
    );
  }
  const voiceTokens = Math.ceil(cantoneseChars / TOKEN_PRICES.cantoneseCharsPerToken) + Math.ceil(otherChars / TOKEN_PRICES.otherCharsPerToken);
  return {
    tokens: TOKEN_PRICES.render + voiceTokens,
    renderTokens: TOKEN_PRICES.render,
    voiceTokens,
    lines: list.length,
    cachedLines,
    newCantoneseChars: cantoneseChars,
    newOtherChars: otherChars,
  };
}
