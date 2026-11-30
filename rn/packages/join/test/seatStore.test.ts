import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultSeatStore, memorySeatStore } from "../src/device/seatStore.ts";

function fakeStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
    data,
  };
}

test("web store keeps the seat under the old page's key, and forgets it", async () => {
  const storage = fakeStorage();
  (globalThis as any).localStorage = storage;
  const store = defaultSeatStore();
  assert.equal(await store.load(), null);
  await store.save({ roomId: "123456", userId: "web_1_abc", displayName: "May" });
  assert.ok(storage.data.has("lango_join_participant"));
  assert.deepEqual(await store.load(), { roomId: "123456", userId: "web_1_abc", displayName: "May" });
  await store.clear();
  assert.equal(await store.load(), null);
  delete (globalThis as any).localStorage;
});

test("web store ignores broken or old values", async () => {
  const storage = fakeStorage();
  (globalThis as any).localStorage = storage;
  storage.setItem("lango_join_participant", "{not json");
  assert.equal(await defaultSeatStore().load(), null);
  storage.setItem("lango_join_participant", JSON.stringify({ userId: "x" }));
  assert.equal(await defaultSeatStore().load(), null);
  delete (globalThis as any).localStorage;
});

test("without localStorage (an app) the seat lives in memory", async () => {
  const store = defaultSeatStore();
  await store.save({ roomId: "654321", userId: "u1", displayName: "Bo" });
  assert.equal((await store.load())?.roomId, "654321");
  const fresh = memorySeatStore();
  assert.equal(await fresh.load(), null);
});
