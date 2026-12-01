// Autoclass tokens (worker/autoclass-tokens.js): a monthly allowance an admin sets, extra tokens an
// admin grants, renders charged when they start and refunded when they fail, and a ledger of it all.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { handleStoreApi } from "./d1-api.js";
import { developerToken, memoryD1, memoryR2 } from "./test-env.js";
import { handleAutoclassApi } from "./autoclass-api.js";
import { VOICE_CACHE_PREFIX } from "./autoclass-lessons.js";
import { TOKEN_PRICES, estimateRender, hkMonth, nextRefillDate, saveTokenSettings, spendTokens, tokenAccount } from "./autoclass-tokens.js";
import { spokenLines } from "../lib/autoclass-script.mjs";
import { voiceKey } from "../video-container/voice.mjs";

globalThis.FixedLengthStream ??= class extends TransformStream {
  constructor() {
    super();
  }
};

const script = JSON.parse(readFileSync(new URL("./fixtures/animal-homes.json", import.meta.url), "utf8"));
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url).endsWith("/api/me")) {
    const token = String(init?.headers?.Authorization || "");
    return Response.json({ user: { id: 1, role: token.includes("admin-") ? "admin" : "teacher" } });
  }
  return realFetch(url, init);
};

async function setup() {
  const jobs = new Map();
  const AUTOCLASS_VIDEO = {
    getByName: (name) => ({
      fetch: async (url, init = {}) => {
        if (new URL(url).pathname === "/start") {
          jobs.set(name, { jobId: name, ...JSON.parse(init.body).meta, status: "queued" });
          return Response.json(jobs.get(name), { status: 202 });
        }
        return Response.json(jobs.get(name) || { status: "missing" });
      },
    }),
  };
  const env = { DB: memoryD1(), UPLOADS: memoryR2(), CMS_API_BASE: "https://cms.test", AUTOCLASS_VIDEO, AUTOCLASS: "1" };
  const token = await developerToken(handleStoreApi, env);
  const call = async (path, { method = "GET", json, bearer = token } = {}) => {
    const url = new URL(path, "https://class.lango.ai");
    const headers = new Headers({ authorization: `Bearer ${bearer}` });
    if (json !== undefined) headers.set("content-type", "application/json");
    const res = await handleAutoclassApi(new Request(url, { method, headers, body: json !== undefined ? JSON.stringify(json) : undefined }), env, url);
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  return { env, call, jobs };
}

const ID = "/api/autoclass/lessons/animal-homes";

test("months are Hong Kong months", () => {
  assert.equal(hkMonth(new Date("2026-11-30T16:30:00Z")), "2026-12");
  assert.equal(nextRefillDate(new Date("2026-12-15T00:00:00Z")), "2027-01-01");
  assert.equal(nextRefillDate(new Date("2026-03-15T00:00:00Z")), "2026-04-01");
});

test("the estimate charges only the lines the voice cache does not have", async () => {
  const { env } = await setup();
  const full = await estimateRender(env, script);
  assert.equal(full.cachedLines, 0);
  assert.ok(full.tokens > TOKEN_PRICES.render);
  const language = script.voice?.language || "en-US";
  for (const line of spokenLines(script)) {
    await env.UPLOADS.put(`${VOICE_CACHE_PREFIX}/${voiceKey(line, language, script.voice?.speakingRate || 1)}.mp3`, "mp3");
  }
  const cached = await estimateRender(env, script);
  assert.equal(cached.cachedLines, cached.lines);
  assert.equal(cached.tokens, TOKEN_PRICES.render);
});

test("a render needs tokens; an admin's allowance and grants pay for it", async () => {
  const { env, call } = await setup();
  assert.equal((await call(ID, { method: "PUT", json: script })).status, 201);

  // No allowance yet: the render is refused and nothing starts.
  const refused = await call(`${ID}/render`, { method: "POST" });
  assert.equal(refused.status, 402);
  assert.equal(refused.body.account.balance, 0);

  // The admin grants extra tokens; the teacher sees them and the history.
  const me = (await call("/api/autoclass/tokens/me")).body.account;
  const grant = await call(`/api/autoclass/tokens/${me.teacherId}/grant`, { method: "POST", json: { amount: 500, reason: "First lessons" }, bearer: "admin-1" });
  assert.equal(grant.status, 200, JSON.stringify(grant.body));
  assert.equal(grant.body.account.extra, 500);

  // An agreed price lower than the estimate stops the render.
  assert.equal((await call(`${ID}/render`, { method: "POST", json: { maxTokens: 1 } })).status, 409);

  const estimate = (await call(`${ID}/estimate`)).body.estimate;
  const started = await call(`${ID}/render`, { method: "POST", json: { maxTokens: estimate.tokens } });
  assert.equal(started.status, 202);
  assert.equal(started.body.tokens, estimate.tokens);
  assert.equal(started.body.account.balance, 500 - estimate.tokens);

  const history = (await call("/api/autoclass/tokens/me")).body.ledger;
  assert.deepEqual(history.map((row) => row.kind), ["render", "grant"]);
  assert.equal(history[1].note, "First lessons");
});

test("a failed render is refunded once", async () => {
  const { env, call, jobs } = await setup();
  await saveTokenSettings(env, { defaultMonthly: 300 });
  await call(ID, { method: "PUT", json: script });
  const started = await call(`${ID}/render`, { method: "POST" });
  const { jobId, tokens } = started.body;
  assert.equal(started.body.account.balance, 300 - tokens);

  jobs.get(jobId).status = "failed";
  await call(`/api/autoclass/jobs/${jobId}`);
  await call(`/api/autoclass/jobs/${jobId}`);
  const me = (await call("/api/autoclass/tokens/me")).body;
  assert.equal(me.account.balance, 300);
  assert.equal(me.ledger.filter((row) => row.kind === "refund").length, 1);
});

test("the allowance fills back up each month, not on top; extra tokens stay", async () => {
  const { env } = await setup();
  await saveTokenSettings(env, { defaultMonthly: 100 });
  const opened = await tokenAccount(env, "t1");
  assert.equal(opened.balance, 100);
  await env.DB.prepare("UPDATE token_accounts SET extra = 40 WHERE teacher_id = 't1'").run();
  assert.equal((await spendTokens(env, "t1", 120)).ok, true); // 100 from the allowance, 20 from extra
  let account = await tokenAccount(env, "t1");
  assert.deepEqual([account.allowanceLeft, account.extra], [0, 20]);
  assert.equal((await spendTokens(env, "t1", 21)).ok, false);

  // Next month: the first use refills to 100, once.
  await env.DB.prepare("UPDATE token_accounts SET allowance_left = 7 WHERE teacher_id = 't1'").run();
  const later = new Date("2099-01-15T00:00:00Z");
  account = await tokenAccount(env, "t1", later);
  await tokenAccount(env, "t1", later);
  assert.deepEqual([account.allowanceLeft, account.extra], [100, 20]);
  const refills = await env.DB.prepare("SELECT amount FROM token_ledger WHERE teacher_id = 't1' AND kind = 'refill'").all();
  assert.deepEqual(refills.results.map((row) => row.amount), [100, 93]);
});

test("only an admin manages tokens; a new monthly allowance counts this month", async () => {
  const { call } = await setup();
  assert.equal((await call("/api/autoclass/tokens")).status, 403);
  assert.equal((await call("/api/autoclass/tokens/settings", { method: "PUT", json: { defaultMonthly: 50 } })).status, 403);

  assert.equal((await call("/api/autoclass/tokens/settings", { method: "PUT", json: { defaultMonthly: -1 }, bearer: "admin-1" })).status, 400);
  assert.equal((await call("/api/autoclass/tokens/settings", { method: "PUT", json: { defaultMonthly: 50 }, bearer: "admin-1" })).status, 200);
  const set = await call("/api/autoclass/tokens/t9", { method: "PUT", json: { monthly: 200 }, bearer: "admin-1" });
  assert.equal(set.body.account.allowanceLeft, 200);
  const back = await call("/api/autoclass/tokens/t9", { method: "PUT", json: { monthly: "" }, bearer: "admin-1" });
  assert.deepEqual([back.body.account.monthly, back.body.account.allowanceLeft], [null, 50]);
  assert.equal((await call("/api/autoclass/tokens/t9/grant", { method: "POST", json: { amount: 10 }, bearer: "admin-1" })).status, 400, "a grant needs a reason");

  const list = await call("/api/autoclass/tokens", { bearer: "admin-1" });
  assert.equal(list.body.settings.defaultMonthly, 50);
  assert.ok(list.body.accounts.some((a) => a.teacherId === "t9"));
  const ledger = await call("/api/autoclass/tokens/t9/ledger", { bearer: "admin-1" });
  assert.deepEqual(ledger.body.ledger.map((row) => row.kind), ["allowance", "allowance", "refill"]);
});
