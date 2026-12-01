import assert from "node:assert/strict";
import test from "node:test";
import { developerLogin } from "./dev-account.js";
import { PAIR_TTL_MS, handlePairing, normalizeCode } from "./pairing.js";
import { memoryD1 } from "./test-env.js";

const T0 = 1_800_000_000_000;

function setup() {
  const env = { DEV_LOGIN: "1", DB: memoryD1() };
  const call = async (method, path, { body, token, now = T0 } = {}) => {
    const headers = { "content-type": "application/json" };
    if (token) Object.assign(headers, { authorization: `Bearer ${token}`, "x-teacher-id": "835" });
    const request = new Request(`https://class.lango.ai${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const res = await handlePairing(request, env, new URL(request.url), now);
    return { status: res.status, body: await res.json() };
  };
  return { env, call };
}

async function devToken() {
  const res = await developerLogin(
    new Request("https://class.lango.ai/api/lango/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ login: "lango-developer-alex", password: "lango123" }) }),
    { DEV_LOGIN: "1" }
  );
  return (await res.json()).token;
}

test("a TV gets a code, a signed-in phone confirms it, and the TV collects the sign-in once", async () => {
  const { call } = setup();
  const start = await call("POST", "/api/pair/start");
  assert.equal(start.status, 200);
  assert.match(start.body.code, /^[A-HJ-NP-Z2-9]{8}$/);
  assert.match(start.body.pairId, /^[0-9a-f]{32}$/);
  const { code, pairId } = start.body;

  assert.equal((await call("GET", `/api/pair/${code.toLowerCase()}`)).body.status, "waiting", "the phone can type it in any case");
  assert.equal((await call("POST", "/api/pair/claim", { body: { pairId } })).body.status, "waiting");

  assert.equal((await call("POST", `/api/pair/${code}/confirm`, { body: { user: {} } })).status, 401, "a phone must be signed in");
  const token = await devToken();
  const confirmed = await call("POST", `/api/pair/${code}/confirm`, { token, body: { user: { id: 1, token: "forged", firstName: "ALEX" } } });
  assert.deepEqual(confirmed.body, { ok: true, status: "done" });
  assert.equal((await call("POST", `/api/pair/${code}/confirm`, { token, body: {} })).status, 409, "only once");

  const claimed = await call("POST", "/api/pair/claim", { body: { pairId } });
  assert.equal(claimed.body.status, "done");
  assert.deepEqual(claimed.body.user, { id: 835, token, firstName: "ALEX" }, "the account and token the server checked, not the body's");
  assert.equal((await call("POST", "/api/pair/claim", { body: { pairId } })).status, 404, "collected once");
});

test("codes expire, and a code alone cannot collect anything", async () => {
  const { call } = setup();
  const { code, pairId } = (await call("POST", "/api/pair/start")).body;
  assert.equal((await call("POST", "/api/pair/claim", { body: { pairId: code } })).status, 404);
  assert.equal((await call("GET", "/api/pair/NOTACODE1")).status, 404);
  const later = T0 + PAIR_TTL_MS;
  assert.equal((await call("GET", `/api/pair/${code}`, { now: later })).body.status, "expired");
  assert.equal((await call("POST", `/api/pair/${code}/confirm`, { token: await devToken(), now: later })).status, 404);
  assert.equal((await call("POST", "/api/pair/claim", { body: { pairId }, now: later })).status, 404);
  assert.equal(normalizeCode(" abcd-efgh "), "ABCDEFGH");
  assert.equal(normalizeCode("ABCDEFG0"), "", "no 0 in a code");
});
