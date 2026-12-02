import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createHostApi,
  formatPairCode,
  pairPageUrl,
  emptyHostProgress,
  extractClassList,
  lobbyRows,
  waitingLeft,
  formatWaitingTimer,
  newlyJoined,
  sectionCards,
  startingSection,
  teacherDisplayName,
  exerciseSubtitleKey,
  type CmsSection,
} from "../src/index.ts";

const sections: CmsSection[] = [
  { id: 2, order: 2, title: "Numbers", exercises: [{ id: 21, type: "mc_quiz", order: 1, items: [] }] },
  { id: 1, order: 1, title: "Fruit", exercises: [{ id: 11, type: "mc_quiz", order: 1 }, { id: 12, type: "buzz_in", order: 2 }] },
  { id: 3, order: 3, title: "Empty", exercises: [] },
  { id: 4, order: 4, title: "Colours", exercises: [{ id: 41, type: "open_answer", order: 1 }] },
];

test("sections open one after another as the one before is finished", () => {
  let cards = sectionCards(sections, emptyHostProgress());
  assert.deepEqual(cards.map((c) => [c.section.title, c.number, c.unlocked]), [
    ["Fruit", 1, true],
    ["Numbers", 2, false],
    ["Colours", 3, false],
  ]);
  const progress = { ...emptyHostProgress(), completedExerciseIds: [11, 12] };
  cards = sectionCards(sections, progress);
  assert.deepEqual(cards.map((c) => [c.unlocked, c.complete, c.doneCount]), [
    [true, true, 2],
    [true, false, 0],
    [false, false, 0],
  ]);
  assert.equal(startingSection(cards, progress)?.section.title, "Numbers");
  assert.equal(startingSection(cards, { ...progress, lastSectionId: 1 })?.section.title, "Fruit");
  assert.equal(startingSection(cards, { ...emptyHostProgress(), lastSectionId: 4 })?.section.title, "Numbers");
});

test("waiting room lists joined students first, then guests, then the rest", () => {
  const roster = [
    { id: 1, studentCode: "5A-01", fullName: "Amy Chan" },
    { id: 2, studentCode: "5A-02", fullName: "Ben Lee" },
    { id: 3, studentCode: "5A-03", firstName: "Cat", lastName: "Wong" },
  ];
  const lobby = lobbyRows(roster, [
    { userId: "5A-02", displayName: "Ben" },
    { userId: "web_1", displayName: "cat  wong" },
    { userId: "web_2", displayName: "Guest May" },
    { userId: "web_3", displayName: "Gone", online: false },
  ]);
  assert.deepEqual(lobby.rows.map((r) => [r.name, r.joined, r.guest]), [
    ["Ben", true, false],
    ["cat  wong", true, false],
    ["Guest May", true, true],
    ["Amy Chan", false, false],
  ]);
  assert.deepEqual([lobby.rosterJoined, lobby.rosterTotal, lobby.online, lobby.guests], [2, 3, 3, 1]);
});

test("class list shapes, teacher name and exercise subtitles", () => {
  assert.equal(extractClassList({ classList: [{ id: 1, name: "5A" }] }).length, 1);
  assert.equal(extractClassList({ data: { classes: [{ id: 1, name: "5A" }] } }).length, 1);
  assert.deepEqual(extractClassList(null), []);
  assert.equal(teacherDisplayName({ firstName: "ALEX", lastName: "Kyaw", token: "t", id: 1 }), "ALEX Kyaw");
  assert.equal(teacherDisplayName({ username: "amy", token: "t", id: 1 }), "amy");
  assert.deepEqual(exerciseSubtitleKey({ id: 1, type: "buzz_in" }), { key: "exercise.buzzinFallback" });
  assert.deepEqual(exerciseSubtitleKey({ id: 1, type: "mc_quiz", subTitle: " Hi " }), { text: "Hi" });
});

test("the API sends the token and teacher id, and reads errors", async () => {
  const calls: { url: string; init: any }[] = [];
  const fetcher = (async (url: string, init: any) => {
    calls.push({ url, init });
    if (url.endsWith("/api/lango/login")) return new Response(JSON.stringify({ token: "tok", user: { id: 835, username: "alex" } }));
    if (url.includes("/api/lango/classList")) return new Response(JSON.stringify({ classList: [{ id: 62, name: "5A" }] }));
    return new Response(JSON.stringify({ message: "Nope" }), { status: 401 });
  }) as typeof fetch;
  let user: any = null;
  const api = createHostApi({ origin: "https://x.test/", auth: () => user, fetcher });
  user = await api.login({ username: " Alex ", password: "pw" });
  assert.equal(user.token, "tok");
  assert.deepEqual(JSON.parse(calls[0].init.body), { login: "alex", username: "alex", password: "pw" });
  const classes = await api.classes();
  assert.equal(classes[0].name, "5A");
  assert.equal(calls[1].init.headers.Authorization, "Bearer tok");
  assert.equal(calls[1].init.headers["X-Teacher-Id"], "835");
  await assert.rejects(api.courses(62), /Nope/);
});

test("the waiting room's clock and who has just joined", () => {
  assert.equal(waitingLeft(10_000, 0), 10);
  assert.equal(waitingLeft(10_000, 9_001), 1);
  assert.equal(waitingLeft(10_000, 12_000), 0);
  assert.equal(formatWaitingTimer(300), "05 : 00");
  assert.equal(formatWaitingTimer(247), "04 : 07");
  assert.equal(formatWaitingTimer(-3), "00 : 00");
  const row = (key: string, joined = true) => ({ key, name: key, joined, guest: false });
  const first = newlyJoined([row("a"), row("b", false)], null);
  assert.deepEqual(first.keys, [], "the first look only learns who is there");
  const next = newlyJoined([row("a"), row("b"), row("p:c")], first.seen);
  assert.deepEqual(next.keys, ["b", "p:c"]);
  assert.deepEqual(newlyJoined([row("b")], next.seen).keys, []);
  assert.deepEqual(newlyJoined([row("a")], new Set(["b"])).keys, ["a"], "back after leaving pops again");
});

test("pairing a TV: the phone's page, the code as shown, and collecting the sign-in", async () => {
  assert.equal(pairPageUrl("https://class.lango.ai/", "ABCDEFGH"), "https://class.lango.ai/host-next/pair?code=ABCDEFGH");
  assert.equal(formatPairCode("abcdefgh"), "ABCD EFGH");
  const replies: Record<string, [number, unknown]> = {
    waiting: [200, { ok: true, status: "waiting" }],
    done: [200, { ok: true, status: "done", user: { id: 835, token: "t" } }],
    gone: [404, { ok: false, status: "expired", message: "This code has expired." }],
  };
  const fetcher = (async (_url: string, init: any) => {
    const [status, body] = replies[JSON.parse(init.body).pairId];
    return new Response(JSON.stringify(body), { status });
  }) as typeof fetch;
  const api = createHostApi({ origin: "https://x.test", auth: () => null, fetcher });
  assert.deepEqual(await api.pairClaim("waiting"), { status: "waiting" });
  assert.deepEqual(await api.pairClaim("done"), { status: "done", user: { id: 835, token: "t" } });
  assert.deepEqual(await api.pairClaim("gone"), { status: "expired" });
});

test("nextHostStep: the next exercise, then the next open section", async () => {
  const { nextHostStep, emptyHostProgress } = await import("../src/index.ts");
  const sections: any[] = [
    { id: 1, order: 1, title: "Fruit", exercises: [{ id: 11, order: 1 }, { id: 12, order: 2 }] },
    { id: 2, order: 2, title: "Numbers", exercises: [{ id: 21, order: 1 }, { id: 22, order: 2 }] },
  ];
  const progress = emptyHostProgress();
  assert.equal(nextHostStep(sections, progress, 11, 1)?.exercise.id, 12);
  assert.equal(nextHostStep(sections, progress, 11, 1)?.type, "exercise");
  // 12 is the last of section 1; 11 is not done, so section 2 stays shut.
  assert.equal(nextHostStep(sections, progress, 12, 1), null);
  const step = nextHostStep(sections, { ...progress, completedExerciseIds: [11] }, 12, 1);
  assert.equal(step?.type, "section");
  assert.equal(step?.sectionNumber, 2);
  assert.equal(step?.exercise.id, 21);
  // Skips what is done in the next section.
  assert.equal(nextHostStep(sections, { ...progress, completedExerciseIds: [11, 21] }, 12, 1)?.exercise.id, 22);
  // The last section has nothing after it.
  assert.equal(nextHostStep(sections, progress, 22, 2), null);
});
