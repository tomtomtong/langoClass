const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..", "public");
const editor = fs.readFileSync(path.join(root, "cms-course-editor.js"), "utf8");
const cmsJs = fs.readFileSync(path.join(root, "cms.js"), "utf8");
const cmsHtml = fs.readFileSync(path.join(root, "cms.html"), "utf8");

// The messages are a plain object at the top of the file.
const start = editor.indexOf("const MESSAGES = ");
const messages = new Function(`${editor.slice(start, editor.indexOf("\n  };", start) + 5)} return MESSAGES;`)();

test("the course editor has every text in every language", () => {
  const english = Object.keys(messages.en);
  assert.ok(english.length > 50);
  for (const locale of ["zh-TW", "yue", "zh-CN"]) {
    const missing = english.filter((key) => !messages[locale][key]);
    assert.deepEqual(missing, [], locale);
    for (const key of english) {
      const holes = (text) => (text.match(/\{\w+\}/g) || []).sort().join();
      assert.equal(holes(messages[locale][key]), holes(messages.en[key]), `${locale} ${key}`);
    }
  }
});

test("every editor text that is used exists", () => {
  const used = [editor, cmsJs, cmsHtml].join("\n").match(/["']cms\.(?:editor|form)\.\w+["']/g);
  for (const key of new Set(used.map((text) => text.slice(1, -1)))) assert.ok(messages.en[key], key);
});

test("every question type a teacher can add has its class picture", () => {
  const types = [...cmsHtml.matchAll(/data-type-picture="(\w+)"/g)].map((match) => match[1]);
  assert.ok(types.length >= 7);
  for (const type of types) {
    const names = type === "autoclass" ? [type] : ["en", "yue", "zh"].map((language) => `${type}.${language}`);
    for (const name of names) assert.ok(fs.existsSync(path.join(root, "assets/cms/types", `${name}.webp`)), name);
  }
});
