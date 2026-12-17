import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { VISUAL_STYLES, validateLessonScript } from "../lib/autoclass-script.mjs";

const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), "utf8");
const styles = createRequire(import.meta.url)("../public/autoclass-visual-styles.js");
const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/animal-homes.json", import.meta.url), "utf8"));

test("the Worker and the players know the same screen styles", () => {
  assert.deepEqual(styles.ids, VISUAL_STYLES);
  assert.equal(new Set(styles.ids).size, styles.ids.length);
  for (const id of styles.kit) assert.ok(styles.ids.includes(id));
});

test("a lesson may pick any listed screen style, and nothing else", () => {
  for (const id of VISUAL_STYLES) {
    const { errors, script } = validateLessonScript({ ...fixture(), visualStyle: id });
    assert.deepEqual(errors, [], id);
    assert.equal(script.visualStyle, id);
  }
  const bad = validateLessonScript({ ...fixture(), visualStyle: "neon-disco" });
  assert.deepEqual(bad.errors.map((e) => e.path), ["visualStyle"]);
  assert.match(bad.errors[0].message, /chalkboard.*retro-pixel/);
  assert.equal(validateLessonScript(fixture()).script.visualStyle, undefined);
});

test("every kit style has its look in the player and in the studio preview, and every page loads it", () => {
  const css = read("autoclass-visual-styles.css");
  for (const id of styles.kit) {
    assert.ok(css.includes(`.theme-${id}`), `${id}: player block`);
    assert.ok(css.includes(`.pv[data-style="${id}"]`), `${id}: preview block`);
    for (const v of ["--vs-page", "--vs-ink", "--vs-card", "--vs-edge", "--vs-radius", "--vs-chip-bg", "--vs-letter-bg", "--vs-correct-edge", "--vs-fill-1", "--vs-fill-4", "--vs-veil", "--vs-accent", "--vs-font"]) {
      const block = css.slice(css.indexOf(`.theme-${id},`), css.indexOf("}", css.indexOf(`.theme-${id},`)));
      assert.ok(block.includes(v), `${id} sets ${v}`);
    }
  }
  for (const page of ["autoclass.html", "autoclass-studio.html"]) {
    const html = read(page);
    assert.match(html, /autoclass-visual-styles\.css/, `${page} loads the kit CSS`);
    assert.match(html, /autoclass-visual-styles\.js/, `${page} loads the list`);
  }
});

test("the studio offers each style, with a name in every language", () => {
  const studio = read("autoclass-studio.js");
  assert.match(studio, /LangoVisualStyles\?\.kit/);
  for (const id of styles.kit) assert.equal(studio.split(`"studio.vstyle.${id}":`).length - 1, 3, `${id} named in English, Cantonese and Traditional`);
});
