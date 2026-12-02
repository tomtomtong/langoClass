import { test } from "node:test";
import assert from "node:assert/strict";
import { lookupStudentRoom } from "../src/index.ts";

function fakeFetch(status: number, body: unknown, seen: string[] = []) {
  return (async (url: string) => {
    seen.push(url);
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  }) as unknown as typeof fetch;
}

test("finds the open class for a student id (Lango 3.0 links carry no room code)", async () => {
  const seen: string[] = [];
  const room = await lookupStudentRoom("https://class.lango.ai/", " S-9 ", {
    fetcher: fakeFetch(200, { ok: true, roomId: "123456", userId: "s-9", displayName: "陳太", className: "A" }, seen),
  });
  assert.deepEqual(room, { roomId: "123456", userId: "s-9", displayName: "陳太" });
  assert.equal(seen[0], "https://class.lango.ai/api/join/lookup?studentId=S-9");
});

test("no class open is null, a broken server throws", async () => {
  assert.equal(await lookupStudentRoom("", "s-9", { fetcher: fakeFetch(404, { ok: false }) }), null);
  assert.equal(await lookupStudentRoom("", "", { fetcher: fakeFetch(200, {}) }), null);
  await assert.rejects(lookupStudentRoom("", "s-9", { fetcher: fakeFetch(500, { ok: false }) }));
  await assert.rejects(lookupStudentRoom("", "s-9", { fetcher: fakeFetch(403, { ok: false, code: "turnstile_failed" }) }));
});
