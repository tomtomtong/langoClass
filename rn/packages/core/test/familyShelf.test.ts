import assert from "node:assert/strict";
import test from "node:test";
import { firstLesson, freeLesson, lessonGate, movedPlace, nextChange, resumeScene, timeLeft, type FamilyAccount } from "../src/host/family.ts";
import { createHostApi, type CourseSummary } from "../src/host/api.ts";
import { playingScene, scriptScene } from "../src/autoclass/solo.ts";

const HOUR = 3600_000;
const now = 1_000 * HOUR;
const lesson = (lessonId: string, more: Partial<CourseSummary> = {}) => ({ id: 0, name: lessonId, lessonId, sceneCount: 10, open: true, ...more }) as CourseSummary;
const free = lesson("free", { open: false, freeFrom: now - HOUR, freeUntil: now + HOUR });
const soon = lesson("soon", { open: false, freeFrom: now + HOUR, freeUntil: now + 2 * HOUR });
const out: FamilyAccount = { signedIn: false, canSignIn: true, name: "", progress: [] };
const signedIn: FamilyAccount = { ...out, signedIn: true };

test("a lesson is open, free for a signed-in family in its time, or shut", () => {
  assert.equal(lessonGate(lesson("a"), out, now), "yes");
  assert.equal(lessonGate(free, out, now), "signIn");
  assert.equal(lessonGate(free, signedIn, now), "yes");
  assert.equal(lessonGate(free, { signedIn: false, canSignIn: false }, now), "shut");
  assert.equal(lessonGate(free, signedIn, now + HOUR), "shut", "from the moment it ends");
  assert.equal(lessonGate(soon, signedIn, now), "soon");
  assert.equal(lessonGate(soon, signedIn, now + HOUR), "yes", "from the moment it starts");
  assert.equal(nextChange([lesson("a"), free, soon], now), now + HOUR);
  assert.equal(nextChange([lesson("a")], now), null);
});

test("the time left is in its biggest whole unit and never nothing", () => {
  assert.deepEqual(timeLeft(1), { unit: "minutes", n: 1 });
  assert.deepEqual(timeLeft(59 * 60_000), { unit: "minutes", n: 59 });
  assert.deepEqual(timeLeft(47 * HOUR), { unit: "hours", n: 47 });
  assert.deepEqual(timeLeft(50 * HOUR), { unit: "days", n: 2 });
});

test("home offers the lesson left halfway, then the free one, then the pick", () => {
  const list = [lesson("a"), lesson("b"), free, soon];
  const pick = (playable: CourseSummary[]) => playable[0] || null;
  assert.deepEqual([firstLesson(list, out, now, pick).course?.lessonId, firstLesson(list, out, now, pick).why], ["free", "free"]);
  const halfway = { ...signedIn, progress: [movedPlace(null, "b", { scene: 4 }, now)] };
  assert.deepEqual([firstLesson(list, halfway, now, pick).course?.lessonId, firstLesson(list, halfway, now, pick).why], ["b", "resume"]);
  const played = { ...signedIn, progress: [movedPlace(null, "free", { stars: 3 }, now)] };
  assert.equal(freeLesson(list, played, now), null);
  assert.equal(firstLesson(list, played, now, pick).course?.lessonId, "a");
  // One left halfway in a free time that is over is not offered.
  assert.equal(firstLesson([lesson("a"), free], { ...signedIn, progress: [movedPlace(null, "free", { scene: 4 }, now)] }, now + HOUR, pick).course?.lessonId, "a");
});

test("a place is kept until the end, which keeps the best stars", () => {
  const half = movedPlace(null, "a", { scene: 3 }, 1);
  assert.equal(resumeScene(lesson("a"), [half]), 3);
  const done = movedPlace(half, "a", { stars: 2 }, 2);
  assert.deepEqual([done.scene, done.stars, done.finished], [-1, 2, true]);
  assert.equal(resumeScene(lesson("a"), [done]), 0);
  assert.deepEqual([movedPlace(done, "a", { scene: 1 }, 3).stars, movedPlace(done, "a", { scene: 1 }, 3).finished], [2, true]);
  assert.equal(resumeScene(lesson("a", { sceneCount: 3 }), [half]), 0, "a lesson that got shorter starts over");
});

test("a place is the same scene played alone or together", () => {
  const scenes = [{ kind: "teach" }, { kind: "qa" }, { kind: "quiz" }, { kind: "speak" }, { kind: "qa" }];
  assert.equal(scriptScene(scenes, 2, true), 2);
  assert.equal(scriptScene(scenes, 2, false), 1);
  assert.equal(scriptScene(scenes, 0, true), -1);
  assert.equal(playingScene(scenes, 2, true), 2);
  assert.equal(playingScene(scenes, 2, false), 3);
  assert.equal(playingScene(scenes, 1, true), 2, "one that is left out gives way to the next");
  assert.equal(playingScene(scenes, 4, true), 0);
  assert.equal(playingScene(scenes, 0, false), 0);
});

test("free times are told by this device's clock, whatever the server's is", async () => {
  const server = Date.now() - 5 * HOUR;
  const fetcher = (async () => new Response(JSON.stringify({ now: server, lessons: [{ id: "a", open: false, freeFrom: server - HOUR, freeUntil: server + HOUR }] }))) as unknown as typeof fetch;
  const [course] = await createHostApi({ origin: "https://x", auth: () => null, fetcher }).publicLessons();
  assert.equal(lessonGate(course!, signedIn, Date.now()), "yes");
  assert.ok(Math.abs(course!.freeUntil! - Date.now() - HOUR) < 2000);
});
