const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..", "public");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const LOCALES = ["en", "zh-TW", "yue", "zh-CN"];
const holes = (text) => (text.match(/\{\w+\}/g) || []).sort().join();

// Runs a page's script far enough to hand over its messages (it registers them first of all).
function messagesOf(name) {
  const all = {};
  const window = {
    LangoI18n: {
      addMessagesAll: (byLocale) => {
        for (const [locale, words] of Object.entries(byLocale)) Object.assign((all[locale] ||= {}), words);
      },
      applyDom() {
        throw new Error("messages are in");
      },
    },
  };
  try {
    vm.runInNewContext(read(name), { window, document: {} });
  } catch (error) {
    if (error.message !== "messages are in") throw error;
  }
  return all;
}

function sameInEveryLanguage(all, keys) {
  assert.ok(keys.length);
  for (const locale of LOCALES) {
    for (const key of keys) {
      assert.ok(all[locale][key], `${locale} ${key}`);
      assert.equal(holes(all[locale][key]), holes(all.en[key]), `${locale} ${key}`);
    }
  }
}

test("the AI waiting steps have every text in every language, and every text used exists", () => {
  const all = messagesOf("cms-ai-wait.js");
  sameInEveryLanguage(all, Object.keys(all.en));
  const used = [read("cms.js"), read("cms-ai-wait.js")].join("\n").match(/["']aiw\.[\w.]+["']/g);
  for (const key of new Set(used.map((text) => text.slice(1, -1)))) assert.ok(all.en[key], key);
});

test("the students' answers page has every text in every language, and every text used exists", () => {
  const all = messagesOf("autoclass-answers.js");
  sameInEveryLanguage(all, Object.keys(all.en));
  const used = [read("autoclass-answers.html"), read("autoclass-answers.js")].join("\n").match(/["']answers\.\w+["']/g);
  for (const key of new Set(used.map((text) => text.slice(1, -1)))) assert.ok(all.en[key], key);
});

test("Community and sign in are translated in every Chinese", () => {
  const window = {};
  const context = vm.createContext({ window, globalThis: window });
  for (const file of ["i18n.js", "i18n-cms.js"]) vm.runInContext(read(file), context);
  const i18n = window.LangoI18n;
  const keys = new Set([...read("cms.html").matchAll(/data-i18n="(cms\.(?:community|login|templates)\.\w+)"/g)].map((match) => match[1]));
  for (const [, key] of read("cms.js").matchAll(/"(cms\.(?:community|login)\.\w+)"/g)) keys.add(key);
  assert.ok(keys.size > 30);
  const words = {};
  for (const locale of LOCALES) {
    i18n.setLocale(locale, { persist: false, apply: false });
    words[locale] = Object.fromEntries([...keys].map((key) => [key, i18n.t(key)]));
  }
  for (const key of keys) assert.notEqual(words.en[key], key, key);
  for (const locale of LOCALES.slice(1)) {
    assert.deepEqual([...keys].filter((key) => words[locale][key] === words.en[key]), [], locale);
  }
});

test("the studio's pages stand in the frame of the CMS, with the look loaded after their own styles", () => {
  for (const page of ["autoclass-studio.html", "autoclass-answers.html"]) {
    const html = read(page);
    assert.match(html, /id="app-shell"[\s\S]*class="sidebar"[\s\S]*class="topbar[\s\S]*\/cms-frame\.js[\s\S]*<main/, page);
    assert.ok(html.indexOf("/cms-look.css") > html.indexOf("/autoclass-studio.css"), page);
  }
  const frame = read("cms-frame.js");
  // The menu's links open a screen of cms.html by its #name.
  const cms = read("cms.js");
  for (const [, screen] of frame.matchAll(/\/cms\.html#(\w+)/g)) assert.ok(cms.includes(`"#${screen}"`) || cms.includes(`${screen}:`), screen);
});
