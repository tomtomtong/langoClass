import assert from "node:assert/strict";
import test from "node:test";
import { createRoomState } from "./room-state.js";
import { applyRoomEvent } from "./room-events.js";
import { pauseChunks } from "../video-container/autoclass/voice-segments.mjs";
import {
  handleReportWhatsApp,
  makeReportTicket,
  readReportTicket,
  reportCallLine,
  reportMessage,
  reportTicketFrames,
  REPORT_CALL_LINES,
  whatsAppNumber,
  REPORT_KEEP_DAYS,
} from "./report-whatsapp.js";

const ENV_KEY = "vk_test_key";
const DAY = 24 * 60 * 60 * 1000;
const PDF = new Uint8Array([...new TextEncoder().encode("%PDF-1.4\n"), 1, 2, 3]);

function bucket() {
  const files = new Map();
  return {
    files,
    async head(key) {
      return files.has(key) ? { customMetadata: files.get(key).customMetadata || {} } : null;
    },
    async get(key) {
      const f = files.get(key);
      return f ? { body: f.body, customMetadata: f.customMetadata || {} } : null;
    },
    async put(key, body, opts = {}) {
      files.set(key, { body, customMetadata: opts.customMetadata });
    },
  };
}

function sender(status = 200) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    return new Response(JSON.stringify(status === 200 ? { sent: true } : { detail: "no" }), { status });
  };
  return { calls, fetchImpl };
}

function post(env, fields, opts = {}) {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v !== undefined) form.append(k, v);
  const url = new URL("https://class.lango.ai/api/autoclass/report/whatsapp");
  const request = new Request(url, { method: "POST", body: form, headers: { origin: opts.origin || url.origin } });
  return handleReportWhatsApp(request, env, url, opts);
}

const pdfFile = (bytes = PDF) => new File([bytes], "report.pdf", { type: "application/pdf" });

test("phone numbers: 8 digits is a Hong Kong mobile, else a full number", () => {
  assert.equal(whatsAppNumber("9123 4567"), "85291234567");
  assert.equal(whatsAppNumber("+852 6315-6350"), "85263156350");
  assert.equal(whatsAppNumber("(852) 5123 4567"), "85251234567");
  assert.equal(whatsAppNumber("+44 7700 900123"), "447700900123");
  for (const bad of ["", "1234567", "2123 4567", "85221234567", "8529123456", "abc", "9123 456x", "1".repeat(16)]) assert.equal(whatsAppNumber(bad), "", bad);
});

test("a ticket is signed, for one room and student, and runs out after a week", async () => {
  const env = { WHATSAPP_VERIFY_API_KEY: ENV_KEY };
  const now = Date.now();
  const ticket = await makeReportTicket(env, { roomId: "123456", playerId: "p1", title: "日文（三）", now });
  const read = await readReportTicket(env, ticket, now);
  assert.equal(read.r, "123456");
  assert.equal(read.p, "p1");
  assert.equal(read.t, "日文（三）");
  assert.match(read.id, /^[a-f0-9]{32}$/);
  assert.equal(await readReportTicket(env, ticket, now + 8 * DAY), null);
  assert.equal(await readReportTicket({ WHATSAPP_VERIFY_API_KEY: "other" }, ticket, now), null, "another key");
  const [payload, sig] = ticket.split(".");
  const forged = Buffer.from(JSON.stringify({ ...read, t: "Click http://evil.example" })).toString("base64url");
  assert.equal(await readReportTicket(env, `${forged}.${sig}`, now), null, "a changed ticket");
  assert.equal(await readReportTicket(env, payload, now), null);
  assert.equal(await readReportTicket(env, "", now), null);
});

test("only a class that offers WhatsApp reports gives its students tickets", async () => {
  const ctx = { socketId: "host-1", role: "host", now: 2000, pick: () => 0 };
  let state = createRoomState({ roomId: "123456", teacherId: 835, classItem: { id: 62, name: "x" }, now: 1000 });
  state = applyRoomEvent(state, { event: "host_session", data: { roomId: "123456" } }, ctx).state;
  for (const [i, name] of ["陳伯", "李太"].entries()) {
    state = applyRoomEvent(state, { event: "join_session", data: { roomId: "123456", displayName: name } }, { socketId: `s-${i}`, now: 3000 + i, pick: () => 0 }).state;
  }
  assert.deepEqual(await reportTicketFrames({}, state), []);
  state = applyRoomEvent(state, { event: "host_session", data: { roomId: "123456", whatsAppReport: true, lessonTitle: "日文（三）：動物同顏色" } }, ctx).state;
  const frames = await reportTicketFrames({}, state);
  assert.equal(frames.length, 2);
  const ids = state.session.participants.map((p) => p.userId);
  assert.deepEqual(frames.map((f) => f.toPlayer), ids);
  assert.ok(frames.every((f) => f.event === "report_ticket"));
  const read = await readReportTicket({}, frames[0].data.ticket);
  assert.equal(read.t, "日文（三）：動物同顏色");
  assert.equal(read.p, ids[0]);
  // A reconnect that says nothing keeps it on.
  state = applyRoomEvent(state, { event: "host_session", data: { roomId: "123456" } }, ctx).state;
  assert.equal(state.session.whatsAppReport, true);
});

test("a class whose phones are in English gets its message in English", async () => {
  const session = { roomId: "123456", whatsAppReport: true, lessonTitle: "Before the First Call", participants: [{ userId: "p1" }] };
  const env = { UPLOADS: bucket(), WHATSAPP_VERIFY_API_KEY: ENV_KEY };
  const sent = async (uiLocale) => {
    const [frame] = await reportTicketFrames(env, { session: { ...session, uiLocale } });
    const { calls, fetchImpl } = sender(200);
    await post(env, { ticket: frame.data.ticket, phone: "9123 4567", consent: "1", pdf: pdfFile() }, { fetchImpl });
    return calls[0].body.message;
  };
  const english = await sent("en");
  assert.match(english, /^Thank you for joining “Before the First Call” with Lango!/);
  assert.match(english, /reply with any letter first/);
  assert.doesNotMatch(english, /[\u4e00-\u9fff]/);
  assert.match(await sent("yue"), /^多謝你今日嚟 Lango 上「Before the First Call」/);
});

test("a good ticket sends the fixed message once, with a link to the stored PDF", async () => {
  const UPLOADS = bucket();
  const env = { UPLOADS, WHATSAPP_VERIFY_API_KEY: ENV_KEY };
  const ticket = await makeReportTicket(env, { roomId: "123456", playerId: "p1", title: "日文（三）" });
  const { calls, fetchImpl } = sender(200);
  const res = await post(env, { ticket, phone: "9123 4567", consent: "1", pdf: pdfFile() }, { fetchImpl });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { sent: true });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://verify.lango.ai/api/send");
  assert.equal(calls[0].init.headers["x-api-key"], ENV_KEY);
  assert.equal(calls[0].body.phone, "85291234567");
  const id = (await readReportTicket(env, ticket)).id;
  const link = `https://class.lango.ai/api/autoclass/report/${id}.pdf`;
  assert.equal(calls[0].body.message, reportMessage("日文（三）", link));
  assert.ok(calls[0].body.message.includes(link));
  assert.ok(UPLOADS.files.has(`class-reports/${id}.pdf`));

  const again = await post(env, { ticket, phone: "9123 4567", consent: "1", pdf: pdfFile() }, { fetchImpl });
  assert.equal(again.status, 409);
  assert.equal(calls.length, 1, "sent once only");

  const file = await handleReportWhatsApp(new Request(link), env, new URL(link));
  assert.equal(file.status, 200);
  assert.equal(file.headers.get("content-type"), "application/pdf");
  const late = await handleReportWhatsApp(new Request(link), env, new URL(link), { now: Date.now() + (REPORT_KEEP_DAYS + 1) * DAY });
  assert.equal(late.status, 404, "gone after the keep days");
});

test("nothing is sent without consent, a good number, a real PDF or a good ticket", async () => {
  const env = { UPLOADS: bucket(), WHATSAPP_VERIFY_API_KEY: ENV_KEY };
  const ticket = await makeReportTicket(env, { roomId: "1", playerId: "p" });
  const { calls, fetchImpl } = sender(200);
  const cases = [
    [{ ticket, phone: "91234567", pdf: pdfFile() }, 400, "consent"],
    [{ ticket, phone: "21234567", consent: "1", pdf: pdfFile() }, 400, "phone"],
    [{ ticket, phone: "91234567", consent: "1", pdf: pdfFile(new TextEncoder().encode("<html>")) }, 400, "pdf"],
    [{ ticket, phone: "91234567", consent: "1" }, 400, "pdf"],
    [{ ticket: "nope.nope", phone: "91234567", consent: "1", pdf: pdfFile() }, 403, "ticket"],
  ];
  for (const [fields, status, code] of cases) {
    const res = await post(env, fields, { fetchImpl });
    assert.equal(res.status, status, code);
    assert.equal((await res.json()).code, code);
  }
  const other = await post(env, { ticket, phone: "91234567", consent: "1", pdf: pdfFile() }, { fetchImpl, origin: "https://evil.example" });
  assert.equal(other.status, 403);
  assert.equal(calls.length, 0);
});

test("a busy or offline line asks the phone to try again; the same ticket then sends", async () => {
  const env = { UPLOADS: bucket(), WHATSAPP_VERIFY_API_KEY: ENV_KEY };
  const ticket = await makeReportTicket(env, { roomId: "1", playerId: "p" });
  for (const status of [429, 503]) {
    const res = await post(env, { ticket, phone: "91234567", consent: "1", pdf: pdfFile() }, { fetchImpl: sender(status).fetchImpl });
    assert.equal(res.status, status);
    assert.equal((await res.json()).retry, true);
  }
  const refused = await post(env, { ticket, phone: "91234567", consent: "1", pdf: pdfFile() }, { fetchImpl: sender(403).fetchImpl });
  assert.equal((await refused.json()).code, "refused");
  const ok = await post(env, { ticket, phone: "91234567", consent: "1", pdf: pdfFile() }, { fetchImpl: sender(200).fetchImpl });
  assert.deepEqual(await ok.json(), { sent: true });
});

test("without the key nothing is sent (a dry run)", async () => {
  const env = { UPLOADS: bucket() };
  const ticket = await makeReportTicket(env, { roomId: "1", playerId: "p" });
  const { calls, fetchImpl } = sender(200);
  const res = await post(env, { ticket, phone: "91234567", consent: "1", pdf: pdfFile() }, { fetchImpl });
  assert.deepEqual(await res.json(), { dryRun: true });
  assert.equal(calls.length, 0);
});

test("other paths are left to the rest of the worker", async () => {
  const url = new URL("https://class.lango.ai/api/autoclass/lessons/x");
  assert.equal(await handleReportWhatsApp(new Request(url), {}, url), null);
});

test("Tommy's report line follows the lesson's language and keeps its sentences short", () => {
  assert.equal(reportCallLine("yue-HK"), REPORT_CALL_LINES.yue);
  assert.equal(reportCallLine("en-US"), REPORT_CALL_LINES.en);
  assert.equal(reportCallLine(undefined), REPORT_CALL_LINES.en);
  assert.equal(reportCallLine("ja-JP"), "");
  assert.match(REPORT_CALL_LINES.yue, /回覆一個字/);
  for (const chunk of pauseChunks(REPORT_CALL_LINES.yue)) assert.ok([...chunk.text].length <= 40, chunk.text);
  for (const chunk of pauseChunks(REPORT_CALL_LINES.en)) assert.ok(chunk.text.length <= 160, chunk.text);
});
