import assert from "node:assert/strict";
import test from "node:test";
import { handleStoreApi } from "./d1-api.js";
import { developerToken, memoryD1, memoryR2 } from "./test-env.js";
import { handleAutoclassApi } from "./autoclass-api.js";
import { model } from "./autoclass-ai.js";
import { AI_PRICES, saveTokenSettings, tokenAccount } from "./autoclass-tokens.js";
import { lessonWarnings, validateLessonScript } from "../lib/autoclass-script.mjs";
import { checkScene, normalizeOutline, parseJson } from "../lib/autoclass-ai.mjs";

const OUTLINE = {
  title: "Ordering tea",
  items: [
    { kind: "warmup", title: "Hello", brief: "Say hi." },
    { kind: "teach", title: "Tea words", brief: "Three tea words." },
    { kind: "quiz", title: "Which tea?", brief: "Pick the tea." },
    { kind: "poll", title: "Favourite", brief: "Vote." },
    { kind: "ask", title: "Memory", brief: "Share." },
    { kind: "speak", title: "Say it", brief: "Order tea." },
    { kind: "qa", title: "Q&A", brief: "Questions." },
  ],
};

const SCENES = {
  warmup: { kind: "ask", warmup: true, emoji: "👋", q: "早晨！你叫咩名？", ask: "同大家講聲早晨，再講你個名。", reveal: "多謝大家！好靚嘅聲。", seconds: 20 },
  teach: { kind: "teach", title: ["茶", "嘅", "叫法"], hl: 0, say: "我哋學三個字。", pairs: [{ emoji: "🍵", home: "熱茶", sentence: "我想要一杯熱茶。", say: "熱茶就係熱嘅茶。", repeat: "跟我講：熱茶。" }] },
  quiz: { kind: "quiz", q: "邊杯係奶茶？", options: ["🍵", "🧋"], correct: 1, line: "奶茶有奶。", ask: "邊杯係奶茶？A，綠茶。B，奶茶。用手機答。", reveal: "答案係 B，奶茶！好叻！", timeLimit: 20 },
  poll: { kind: "poll", q: "你鍾意飲咩？", options: ["🍵 熱茶", "🧋 奶茶"], ask: "你鍾意飲咩？用手機投票。", thanks: "多謝大家。", seconds: 20, explain: [{ say: ["熱茶好暖胃。"], emoji: "🍵" }, { say: ["奶茶好香滑。"], emoji: "🧋" }] },
  ask: { kind: "ask", open: true, emoji: "💭", q: "你第一次飲茶係幾時？", ask: "你第一次飲茶係幾時？大聲講出嚟。", reveal: "多謝分享，好有趣。", seconds: 30 },
  speak: { kind: "speak", emoji: "🗣️", sentence: "我想要一杯熱茶。", ask: "撳咪，講：我想要一杯熱茶。", again: "再一齊講一次。", seconds: 15 },
  qa: { kind: "qa", title: "問答", say: "有冇問題想問我？撳手機上面嘅掣。", close: "好，我哋繼續。", seconds: 60 },
};

const SHELL = {
  title: "點茶",
  intro: { title: ["點茶"], hl: 0, sub: "學點茶", emojis: ["🍵"], say: ["大家好，我係 Tommy。今日學點茶。"] },
  outro: { rows: [["🍵", "熱茶", "", "熱茶"]], say: "今日學咗點茶，多謝大家。", bye: "下次見！" },
};

// A model that answers by what it is asked for.
function fakeModel({ failFirstScene = false } = {}) {
  const calls = [];
  const complete = async (_env, messages) => {
    const system = messages[0].content;
    const user = messages[messages.length - 1].content;
    calls.push({ system, user, messages: messages.length });
    if (system.includes("Plan the lesson as an outline")) return `Sure!\n\`\`\`json\n${JSON.stringify(OUTLINE)}\n\`\`\``;
    if (system.includes("Write the opening and the closing")) return JSON.stringify(SHELL);
    const kind = /Write scene \d+ now: (\w+)/.exec(messages[1].content)?.[1];
    if (failFirstScene && messages.length === 2) return JSON.stringify({ kind: "quiz", q: "bad", options: ["only one"], correct: 5 });
    return JSON.stringify(SCENES[kind]);
  };
  return { complete, calls };
}

async function setup({ tokens = 100 } = {}) {
  const env = { DB: memoryD1(), UPLOADS: memoryR2(), CMS_API_BASE: "https://cms.test", AUTOCLASS: "1" };
  const auth = await developerToken(handleStoreApi, env);
  await saveTokenSettings(env, { defaultMonthly: tokens });
  const call = async (path, json) => {
    const url = new URL(path, "https://class.lango.ai");
    const res = await handleAutoclassApi(
      new Request(url, { method: "POST", headers: { authorization: `Bearer ${auth}`, "content-type": "application/json" }, body: JSON.stringify(json) }),
      env,
      url
    );
    return { status: res.status, body: await res.json() };
  };
  return { env, call };
}

test("the model's reply is read even with a fence around it", () => {
  assert.deepEqual(parseJson('Here:\n```json\n{"a":1}\n```'), { a: 1 });
  assert.equal(parseJson("no json"), null);
  assert.equal(parseJson("{broken"), null);
});

test("an outline always opens with a warm-up and ends with question time", () => {
  const items = normalizeOutline([{ kind: "quiz", title: "Q", brief: "b" }, { kind: "qa", title: "Q&A" }, { kind: "teach", title: "T" }, { kind: "bogus" }], { language: "en-US" });
  assert.deepEqual(items.map((i) => i.kind), ["warmup", "quiz", "teach", "qa"]);
  assert.equal(normalizeOutline(undefined, {}).length, 2);
});

test("every kind of scene the model is shown passes the lesson check", () => {
  for (const [key, scene] of Object.entries(SCENES)) {
    const checked = checkScene(scene, { language: "yue-HK", theme: "elderly" });
    assert.equal(checked.ok, true, `${key}: ${checked.errors}`);
  }
});

test("a whole lesson from the three calls is a valid lesson", async () => {
  const { env, call } = await setup();
  const fake = fakeModel();
  model.complete = fake.complete;
  const outline = await call("/api/autoclass/ai/outline", { topic: "點茶", language: "yue-HK", length: 7 });
  assert.equal(outline.status, 200);
  assert.deepEqual(outline.body.items.map((i) => i.kind), OUTLINE.items.map((i) => i.kind));
  const shell = await call("/api/autoclass/ai/shell", { id: "tea1", title: outline.body.title, outline: outline.body.items, language: "yue-HK", theme: "elderly" });
  assert.equal(shell.status, 200);
  assert.equal(shell.body.shell.voice.language, "yue-HK");
  assert.equal(shell.body.shell.tutor.language, "yue");
  assert.equal(shell.body.shell.theme, "elderly");
  const scenes = [];
  for (let index = 0; index < outline.body.items.length; index++) {
    const made = await call("/api/autoclass/ai/scene", { title: outline.body.title, outline: outline.body.items, index, language: "yue-HK", theme: "elderly" });
    assert.equal(made.status, 200, JSON.stringify(made.body));
    scenes.push(made.body.scene);
  }
  const checked = validateLessonScript({ ...shell.body.shell, scenes });
  assert.deepEqual(checked.errors, []);
  assert.deepEqual(lessonWarnings(checked.script), []);
  // outline 2 + shell 1 + seven scenes
  const account = await tokenAccount(env, 835);
  assert.equal(100 - account.balance, AI_PRICES.outline + AI_PRICES.shell + AI_PRICES.scene * 7);
});

test("a scene the check refuses is sent back to the model with the problems", async () => {
  const { call } = await setup();
  const fake = fakeModel({ failFirstScene: true });
  model.complete = fake.complete;
  const made = await call("/api/autoclass/ai/scene", { title: "t", outline: OUTLINE.items, index: 2, language: "yue-HK" });
  assert.equal(made.status, 200);
  assert.equal(made.body.scene.kind, "quiz");
  const retry = fake.calls.find((c) => c.messages === 4);
  assert.ok(retry, "the model was asked again with its own answer and what was wrong");
  assert.match(retry.user, /options/);
});

test("a scene of the wrong kind is asked for again, and a model that never gets it right costs nothing", async () => {
  const { env, call } = await setup();
  model.complete = async () => JSON.stringify(SCENES.teach);
  const made = await call("/api/autoclass/ai/scene", { title: "t", outline: OUTLINE.items, index: 2, language: "en-US" });
  assert.equal(made.status, 422);
  assert.equal((await tokenAccount(env, 835)).balance, 100);
});

test("a model that cannot be reached costs nothing", async () => {
  const { env, call } = await setup();
  model.complete = async () => {
    throw new Error("down");
  };
  const made = await call("/api/autoclass/ai/outline", { topic: "tea" });
  assert.equal(made.status, 502);
  assert.equal((await tokenAccount(env, 835)).balance, 100);
});

test("with too few tokens the model is not called", async () => {
  const { call } = await setup({ tokens: 1 });
  const fake = fakeModel();
  model.complete = fake.complete;
  const made = await call("/api/autoclass/ai/outline", { topic: "tea" });
  assert.equal(made.status, 402);
  assert.equal(fake.calls.length, 0);
});

test("an outline needs a topic or some material, a shell needs an id and a title", async () => {
  const { call } = await setup();
  model.complete = fakeModel().complete;
  assert.equal((await call("/api/autoclass/ai/outline", {})).status, 400);
  assert.equal((await call("/api/autoclass/ai/shell", { title: "x" })).status, 400);
  assert.equal((await call("/api/autoclass/ai/shell", { id: "ok" })).status, 400);
  assert.equal((await call("/api/autoclass/ai/scene", { outline: OUTLINE.items, index: 99 })).status, 400);
});

// ── Step 2: the scene plan, changes, pictures ─────────────────────────────────────────────────
import { planShots } from "../lib/autoclass-ai.mjs";
import { indexPicture } from "./autoclass-media.js";

test("every scene is planned a shot and music, and a shot never runs for more than three scenes", () => {
  const planned = planShots(Array.from({ length: 8 }, () => ({ kind: "teach", title: "t", brief: "b", tommy: "bust", bgm: "" })));
  assert.ok(planned.every((i) => i.bgm === "warm"));
  let run = 0;
  let last = "";
  for (const { tommy } of planned) {
    run = tommy === last ? run + 1 : 1;
    last = tommy;
    assert.ok(run <= 3, "no shot four times in a row");
  }
  const outline = normalizeOutline([{ kind: "quiz", title: "q", tommy: "nonsense", bgm: "loud" }], { language: "en-US" });
  assert.deepEqual(outline.map((i) => [i.kind, i.tommy, i.bgm]), [["warmup", "side", "warm"], ["quiz", "side", "playful"], ["qa", "bust", "warm"]]);
});

test("a scene carries the shot and music the outline planned, and the whole lesson passes the check", async () => {
  const { call } = await setup();
  model.complete = fakeModel().complete;
  const outline = OUTLINE.items.map((item, i) => ({ ...item, tommy: i === 2 ? "full" : "side", bgm: i === 2 ? "silent" : "warm" }));
  const made = await call("/api/autoclass/ai/scene", { title: "t", plan: "For older learners.", outline, index: 2, language: "yue-HK" });
  assert.equal(made.status, 200, JSON.stringify(made.body));
  assert.equal(made.body.scene.tommy, "full");
  assert.equal(made.body.scene.bgm, "silent");
});

test("pictures from the library are attached where the model asked for one, and nothing is charged for them", async () => {
  const { env, call } = await setup();
  await indexPicture(env, "uploads/autoclass/_media/milk-tea.png", { size: 10 });
  const asked = { ...SCENES.quiz, imageQuery: "milk tea" };
  model.complete = async () => JSON.stringify(asked);
  const made = await call("/api/autoclass/ai/scene", { title: "t", outline: OUTLINE.items, index: 2, language: "yue-HK", pictures: true });
  assert.equal(made.status, 200);
  assert.equal(made.body.scene.image, "/uploads/autoclass/_media/milk-tea.png");
  assert.deepEqual(made.body.pictures.map((p) => p.path), ["image"]);
  assert.equal(100 - made.body.account.balance, AI_PRICES.scene);
  const none = await call("/api/autoclass/ai/scene", { title: "t", outline: OUTLINE.items, index: 2, language: "yue-HK", pictures: false });
  assert.equal(none.body.scene.image, undefined);
  model.complete = async () => JSON.stringify({ ...SCENES.quiz, imageQuery: "volcano" });
  const miss = await call("/api/autoclass/ai/scene", { title: "t", outline: OUTLINE.items, index: 2, language: "yue-HK", pictures: true });
  assert.equal(miss.body.scene.image, undefined);
  assert.deepEqual(miss.body.pictures, []);
});

test("a teaching card's pair can get its own picture", async () => {
  const { env, call } = await setup();
  await indexPicture(env, "uploads/autoclass/_media/hot-tea.png", { size: 10 });
  model.complete = async () => JSON.stringify({ ...SCENES.teach, pairs: [{ ...SCENES.teach.pairs[0], imageQuery: "hot tea" }] });
  const made = await call("/api/autoclass/ai/scene", { title: "t", outline: OUTLINE.items, index: 1, language: "yue-HK", pictures: true });
  assert.equal(made.status, 200);
  assert.equal(made.body.scene.pairs[0].image, "/uploads/autoclass/_media/hot-tea.png");
});

test("a scene is changed as the teacher asks, keeping its kind, shot and picture", async () => {
  const { env, call } = await setup();
  const scene = { ...SCENES.quiz, tommy: "side", bgm: "playful", image: "/uploads/autoclass/_media/milk-tea.png" };
  let seen;
  model.complete = async (_env, messages) => {
    seen = messages;
    return JSON.stringify({ ...scene, q: "邊杯係熱奶茶？", options: ["🍵", "🧋", "☕"] });
  };
  const made = await call("/api/autoclass/ai/revise", { title: "t", scene, instruction: "加多一個選項，問題講熱奶茶", language: "yue-HK" });
  assert.equal(made.status, 200, JSON.stringify(made.body));
  assert.equal(made.body.scene.options.length, 3);
  assert.equal(made.body.scene.tommy, "side");
  assert.equal(made.body.scene.image, scene.image);
  assert.match(seen[1].content, /加多一個選項/);
  assert.equal((await tokenAccount(env, 835)).balance, 100 - AI_PRICES.revise);
});

test("a change that turns the scene into another kind is refused, and nothing is charged", async () => {
  const { env, call } = await setup();
  model.complete = async () => JSON.stringify(SCENES.teach);
  const made = await call("/api/autoclass/ai/revise", { title: "t", scene: SCENES.quiz, instruction: "make it easier", language: "yue-HK" });
  assert.equal(made.status, 422);
  assert.equal((await tokenAccount(env, 835)).balance, 100);
  assert.equal((await call("/api/autoclass/ai/revise", { scene: SCENES.quiz, instruction: "" })).status, 400);
  assert.equal((await call("/api/autoclass/ai/revise", { instruction: "x" })).status, 400);
  assert.equal((await call("/api/autoclass/ai/revise", { scene: { kind: "city", spot: "minibus" }, instruction: "x" })).status, 422);
});

test("a new picture is kept in the library, searchable at once, and costs 5", async () => {
  const { env, call } = await setup();
  const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  model.image = async () => png;
  const made = await call("/api/autoclass/ai/picture", { prompt: "milk tea in a glass" });
  assert.equal(made.status, 200, JSON.stringify(made.body));
  assert.match(made.body.url, /^\/uploads\/autoclass\/_media\/ai-milk-tea-in-a-glass-[a-f0-9]{6}\.png$/);
  assert.ok(await env.UPLOADS.get(made.body.url.slice(1)), "the file is in storage");
  assert.equal(100 - made.body.account.balance, AI_PRICES.picture);
  const { searchPictures } = await import("./autoclass-media.js");
  assert.equal((await searchPictures(env, "milk tea")).length, 1);
  model.image = async () => {
    throw new Error("no image");
  };
  const failed = await call("/api/autoclass/ai/picture", { prompt: "x" });
  assert.equal(failed.status, 502);
  assert.equal((await tokenAccount(env, 835)).balance, 100 - AI_PRICES.picture);
  assert.equal((await call("/api/autoclass/ai/picture", { prompt: " " })).status, 400);
});

test("a teacher can make only so many AI calls a day, and nothing is charged past it", async () => {
  const { env, call } = await setup();
  env.AUTOCLASS_AI_DAILY_LIMIT = "2";
  model.complete = fakeModel().complete;
  assert.equal((await call("/api/autoclass/ai/outline", { topic: "tea" })).status, 200);
  assert.equal((await call("/api/autoclass/ai/outline", { topic: "tea" })).status, 200);
  const before = (await tokenAccount(env, 835)).balance;
  const over = await call("/api/autoclass/ai/outline", { topic: "tea" });
  assert.equal(over.status, 429);
  assert.equal(over.body.limit, 2);
  assert.equal((await tokenAccount(env, 835)).balance, before);
  // yesterday's calls do not count
  const { hkDayStart, aiCallsToday } = await import("./autoclass-ai.js");
  assert.equal(await aiCallsToday(env, 835), 2);
  assert.equal(await aiCallsToday(env, 835, new Date(Date.now() + 26 * 3600 * 1000)), 0);
  assert.equal(hkDayStart(new Date("2026-12-16T17:00:00Z")), "2026-12-16T16:00:00.000Z"); // 01:00 on the 17th in Hong Kong
  assert.equal(hkDayStart(new Date("2026-12-16T15:59:00Z")), "2026-12-15T16:00:00.000Z");
});

test("the outline suggests a screen style, an unknown one is dropped, and the shell carries the chosen one", async () => {
  const { call } = await setup();
  const fake = fakeModel();
  model.complete = async (env, messages) => {
    const text = await fake.complete(env, messages);
    if (!messages[0].content.includes("Plan the lesson as an outline")) return text;
    return JSON.stringify({ ...OUTLINE, visualStyle: "chalkboard", styleWhy: "reading lesson" });
  };
  const outline = await call("/api/autoclass/ai/outline", { topic: "點茶", language: "yue-HK" });
  assert.equal(outline.body.visualStyle, "chalkboard");
  assert.equal(outline.body.styleWhy, "reading lesson");
  model.complete = async (env, messages) => {
    const text = await fake.complete(env, messages);
    if (!messages[0].content.includes("Plan the lesson as an outline")) return text;
    return JSON.stringify({ ...OUTLINE, visualStyle: "neon-disco" });
  };
  const odd = await call("/api/autoclass/ai/outline", { topic: "點茶", language: "yue-HK" });
  assert.equal(odd.body.visualStyle, "");
  model.complete = fake.complete;
  const shell = await call("/api/autoclass/ai/shell", { id: "tea2", title: "點茶", outline: outline.body.items, language: "yue-HK", visualStyle: "retro-pixel" });
  assert.equal(shell.body.shell.visualStyle, "retro-pixel");
  const none = await call("/api/autoclass/ai/shell", { id: "tea3", title: "點茶", outline: outline.body.items, language: "yue-HK", visualStyle: "bogus" });
  assert.equal(none.body.shell.visualStyle, undefined);
});
