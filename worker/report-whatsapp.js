// A student's class report sent to them by WhatsApp (the demo page's classes, autoclass-demo.js &whatsapp=1).
//
// When such a class ends, the room gives each phone a ticket (room.js close → reportTicketFrames): signed here,
// for that room and that student, good for a week and for one message. After class the phone asks for a
// number and the student's consent, makes its PDF (rn/packages/join/src/report/pdf.ts) and posts it here:
//
// POST /api/autoclass/report/whatsapp   multipart { ticket, phone, consent: "1", pdf }
//   → 200 { sent: true } | { dryRun: true }   409 already sent   400 bad input   403 bad ticket or number refused
//   → 429 / 503 { retry: true }: the WhatsApp line is busy or offline; the phone tries again by itself
// GET  /api/autoclass/report/<id>.pdf   → the PDF, for REPORT_KEEP_DAYS days
//
// The message is sent from Lango's own WhatsApp line by the Lango send API (verify.lango.ai/api/send, key in the
// WHATSAPP_VERIFY_API_KEY secret). Unwanted messages can get that line banned, so: only a real ticket sends, each
// ticket sends once, and the words are fixed here (the lesson title is the only thing from the class, and it
// comes from the signed ticket, which only the big screen's room could make). The number is not kept: it goes
// to the send API and the logs show its last 4 digits only. Without the secret nothing is sent ({ dryRun: true }),
// so the phones can be tried before the key is set.

export const REPORT_WHATSAPP_PATH = "/api/autoclass/report/whatsapp";
const REPORT_FILE = /^\/api\/autoclass\/report\/([a-f0-9]{32})\.pdf$/;
const SEND_URL = "https://verify.lango.ai/api/send";
const TICKET_DAYS = 7;
export const REPORT_KEEP_DAYS = 30;
const MAX_PDF_BYTES = 6 * 1024 * 1024;
const R2_PREFIX = "class-reports";
const DAY_MS = 24 * 60 * 60 * 1000;

const enc = new TextEncoder();
const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (text) => {
  const raw = atob(String(text).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};
const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");

// The tickets are signed with the send API's key, so one secret does both. Without it the class still gets tickets
// (signed with a stand-in), and nothing is ever sent with them.
async function signingKey(env) {
  const secret = String(env?.WHATSAPP_VERIFY_API_KEY || "") || "lango-report-dry-run";
  return crypto.subtle.importKey("raw", enc.encode(`report-ticket|${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function makeReportTicket(env, { roomId, playerId, title = "", locale = "", now = Date.now() }) {
  const id = hex(crypto.getRandomValues(new Uint8Array(16)));
  const payload = b64url(enc.encode(JSON.stringify({ v: 1, id, r: String(roomId), p: String(playerId), t: String(title).slice(0, 80), ...(/^en/i.test(locale) ? { l: "en" } : {}), exp: now + TICKET_DAYS * DAY_MS })));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await signingKey(env), enc.encode(payload)));
  return `${payload}.${b64url(sig)}`;
}

export async function readReportTicket(env, ticket, now = Date.now()) {
  const [payload, sig, extra] = String(ticket || "").split(".");
  if (!payload || !sig || extra !== undefined || payload.length > 2000) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await signingKey(env), fromB64url(sig), enc.encode(payload));
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(fromB64url(payload)));
    if (data?.v !== 1 || !/^[a-f0-9]{32}$/.test(data.id || "") || !(Number(data.exp) > now)) return null;
    return data;
  } catch {
    return null;
  }
}

// One "report_ticket" frame per student, for a class that offers WhatsApp reports (room.js close).
export async function reportTicketFrames(env, state, now = Date.now()) {
  const session = state?.session;
  if (!session?.whatsAppReport) return [];
  const players = (session.participants || []).map((p) => p.userId).filter(Boolean);
  return Promise.all(
    players.map(async (playerId) => ({
      event: "report_ticket",
      toPlayer: playerId,
      data: { ticket: await makeReportTicket(env, { roomId: session.roomId, playerId, title: session.lessonTitle || "", locale: session.uiLocale || "", now }) },
    }))
  );
}

// "+852 9123 4567", "91234567" → "85291234567". An 8-digit number is taken as Hong Kong's.
export function whatsAppNumber(value) {
  const digits = String(value || "").replace(/[\s()+-]/g, "");
  if (!/^\d+$/.test(digits)) return "";
  const full = digits.length === 8 ? `852${digits}` : digits;
  if (full.length < 10 || full.length > 15) return "";
  // Hong Kong mobile numbers start with 4 to 9; a landline cannot get WhatsApp.
  if (full.startsWith("852") && (full.length !== 11 || !/^[4-9]/.test(full.slice(3)))) return "";
  return full;
}

// What Tommy says after the goodbye in a demo-page class (the live player's report scene): look at your
// phone, type your WhatsApp number, and reply once so the link opens. Its 3rd, 4th and 5th sentences are the
// three steps on screen (playReportCall lights each as it starts): keep that order. One line per lesson language; a
// lesson in any other language has none and skips the scene. Every lesson's voice list includes its line
// (autoclass-api.js lessonSpeech), so it is voiced ahead like the rest of the lesson.
export const REPORT_CALL_LINES = {
  yue: "等等，未好走住！仲有份小禮物送畀你。望下你部手機，入你嘅 WhatsApp 號碼。剔咗同意，再㩒掣，我就 send 今日嘅學習報告畀你。收到之後，回覆一個字，條連結就㩒得。返屋企慢慢睇，考下屋企人都得！",
  en: "Wait, don't go yet! I have a little gift for you. Look at your phone and type your WhatsApp number. Tick the box and tap the button, and I'll send you today's report. When it arrives, reply with any letter, and the link will open.",
};

export function reportCallLine(language) {
  const lang = String(language || "en-US");
  if (/^(yue|zh-hk)/i.test(lang)) return REPORT_CALL_LINES.yue;
  if (/^en/i.test(lang)) return REPORT_CALL_LINES.en;
  return "";
}

// WhatsApp keeps links from a number the student has never written to unclickable until they reply, so the
// message asks for a one-character reply first (checked on a phone 2026-12-18). It is in English when the class's
// phones were (the ticket's `l`), as the report is; else in Cantonese.
export function reportMessage(title, link, language = "") {
  if (language === "en") {
    const lesson = title ? `“${title}”` : "today's class";
    return `Thank you for joining ${lesson} with Lango! 🎉\n\n👉 Please reply with any letter first (for example “1”), then the link below will open.\n\nYour class report:\n${link}\n\n(The link works for ${REPORT_KEEP_DAYS} days.)`;
  }
  const what = title ? `「${title}」` : "今日嘅課堂";
  return `多謝你今日嚟 Lango 上${what}！🎉\n\n👉 請先回覆任何一個字（例如「1」），下面條連結先㩒得。\n\n你嘅課堂報告喺度：\n${link}\n\n（連結 ${REPORT_KEEP_DAYS} 日內有效）`;
}

const reply = (body, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

export async function handleReportWhatsApp(request, env, url, { fetchImpl = fetch, now = Date.now() } = {}) {
  const path = url.pathname.replace(/\/+$/, "");
  const file = REPORT_FILE.exec(path);
  if (file && (request.method === "GET" || request.method === "HEAD")) return serveReport(env, file[1], request.method, now);
  if (path !== REPORT_WHATSAPP_PATH) return null;
  if (request.method !== "POST") return reply({ message: "Method not allowed." }, 405);
  if (!env.UPLOADS) return reply({ message: "Storage unavailable." }, 503);
  const origin = request.headers.get("origin");
  if (origin && origin !== url.origin) return reply({ message: "Invalid origin." }, 403);

  const form = await request.formData().catch(() => null);
  if (!form) return reply({ message: "Send a form." }, 400);
  const ticket = await readReportTicket(env, form.get("ticket"), now);
  if (!ticket) return reply({ message: "This report can no longer be sent.", code: "ticket" }, 403);
  if (form.get("consent") !== "1") return reply({ message: "Consent is needed.", code: "consent" }, 400);
  const phone = whatsAppNumber(form.get("phone"));
  if (!phone) return reply({ message: "Check the phone number.", code: "phone" }, 400);
  const pdf = form.get("pdf");
  if (!pdf || typeof pdf.arrayBuffer !== "function" || !pdf.size || pdf.size > MAX_PDF_BYTES) return reply({ message: "The report is missing.", code: "pdf" }, 400);
  const bytes = new Uint8Array(await pdf.arrayBuffer());
  if (String.fromCharCode(...bytes.slice(0, 5)) !== "%PDF-") return reply({ message: "The report is missing.", code: "pdf" }, 400);

  const key = `${R2_PREFIX}/${ticket.id}.pdf`;
  const sentKey = `${R2_PREFIX}/${ticket.id}.sent`;
  if (await env.UPLOADS.head(sentKey)) return reply({ message: "This report has been sent already.", code: "sent" }, 409);
  await env.UPLOADS.put(key, bytes, { httpMetadata: { contentType: "application/pdf" }, customMetadata: { savedAt: String(now) } });

  const link = `${url.origin}/api/autoclass/report/${ticket.id}.pdf`;
  const log = (message, extra = {}) => console.log(JSON.stringify({ message, roomId: ticket.r, phoneEnd: phone.slice(-4), ...extra }));
  const apiKey = String(env.WHATSAPP_VERIFY_API_KEY || "");
  if (!apiKey) {
    log("report_whatsapp_dry_run");
    return reply({ dryRun: true });
  }
  let res;
  try {
    res = await fetchImpl(SEND_URL, {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8", "x-api-key": apiKey },
      body: JSON.stringify({ phone, message: reportMessage(ticket.t, link, ticket.l) }),
    });
  } catch (error) {
    log("report_whatsapp_unreachable", { error: error instanceof Error ? error.message : String(error) });
    return reply({ retry: true, code: "offline" }, 503);
  }
  if (res.ok) {
    await env.UPLOADS.put(sentKey, String(now));
    log("report_whatsapp_sent");
    return reply({ sent: true });
  }
  log("report_whatsapp_refused", { status: res.status });
  if (res.status === 429) return reply({ retry: true, code: "busy" }, 429);
  if (res.status === 503) return reply({ retry: true, code: "offline" }, 503);
  if (res.status === 400) return reply({ message: "Check the phone number.", code: "phone" }, 400);
  if (res.status === 403) return reply({ message: "This number cannot get messages.", code: "refused" }, 403);
  return reply({ retry: true, code: "offline" }, 503);
}

async function serveReport(env, id, method, now) {
  const object = method === "HEAD" ? await env.UPLOADS?.head(`${R2_PREFIX}/${id}.pdf`) : await env.UPLOADS?.get(`${R2_PREFIX}/${id}.pdf`);
  const savedAt = Number(object?.customMetadata?.savedAt || 0);
  if (!object || !savedAt || now - savedAt > REPORT_KEEP_DAYS * DAY_MS) return new Response("This report has expired.", { status: 404, headers: { "cache-control": "no-store" } });
  return new Response(method === "HEAD" ? null : object.body, {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": 'inline; filename="lango-report.pdf"',
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex",
    },
  });
}
