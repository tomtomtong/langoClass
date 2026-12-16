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
