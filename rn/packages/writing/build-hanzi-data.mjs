#!/usr/bin/env node
/**
 * Builds the bundled Traditional-Chinese stroke dataset used by the writing
 * exercise (`@lango/writing`).
 *
 * Source: animCJK `graphicsZhHant.txt` (CC-BY-SA / Arphic public licence).
 * Each line is `{"character","strokes","medians"}` in a 1024×1024, y-down box.
 *
 *   node build-hanzi-data.mjs                 # default course character set
 *   node build-hanzi-data.mjs 學寫字          # explicit characters
 *   node build-hanzi-data.mjs --from src/x.ts # harvest CJK chars from a file
 *   node build-hanzi-data.mjs --with-outlines # include filled SVG paths
 *
 * Only the characters we actually ship are bundled, so the payload stays far
 * below the 6 MB upstream file. Characters missing from the source are
 * reported, never silently dropped.
 *
 * Default output carries `medians` only: the trace template is drawn as a
 * thick round-capped polyline, and the scorer compares against medians. That
 * is both smaller (~1/10th) and a better tracing guide than a filled glyph.
 * `--with-outlines` adds the filled `s` paths for screens that want the real
 * typeface shape.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)));
const SOURCE_URL =
  'https://raw.githubusercontent.com/parsimonhi/animCJK/master/graphicsZhHant.txt';
const CACHE_DIR = join(ROOT, 'node_modules', '.cache', 'animcjk');
const CACHE_FILE = join(CACHE_DIR, 'graphicsZhHant.txt');
const OUT_FILE = join(ROOT, 'src', 'data', 'strokes.zhHant.ts');
// The big-screen demo page (public/figures/write.html) is plain JavaScript: it reads the same medians
// from this JSON, so the two never disagree.
const PAGE_FILE = join(ROOT, '..', '..', '..', 'public', 'figures', 'hanzi-strokes.json');
// The lesson validator (lib/autoclass-script.mjs) refuses a write scene with a character not in this list.
const WRITABLE_FILE = join(ROOT, '..', '..', '..', 'lib', 'hanzi-writable.mjs');

/** The square animCJK authors every character inside: 0..1024 on both axes. */
const UNIT = 1024;
/**
 * animCJK draws with `transform="scale(1,-1) translate(0,-900)"`: its y-up space has the baseline at
 * 900, so a character spans about y -124..900, not 0..1024. Flipping with UNIT - y instead of
 * ASCENT - y put every character 124 units (12%) too low and cut off its bottom strokes.
 */
const ASCENT = 900;
/**
 * Every character is then drawn at this fraction of the square, about its centre. The trace and the
 * start-of-stroke ring are thick and the canvas clips at its edge, so a stroke on the rim of the square
 * (animCJK's reach to within 2% of it) was cut off. 0.88 leaves an 8% margin all round.
 */
const INSET = 0.88;
const inset = (value) => Math.round(UNIT / 2 + (value - UNIT / 2) * INSET);

/**
 * Default character set: what a Cantonese beginner course can reasonably ask a
 * learner to write. Ordered by teaching sequence so the gaps are obvious when
 * auditing this list against real course content.
 *
 * Adding a character costs ~340 bytes of bundled medians, so this list is meant
 * to be regenerated from actual course content (`--from <file>`) once the
 * writing exercises are authored. Anything the CMS sends that is missing here
 * degrades to "no template available" rather than drawing a wrong character.
 */
const DEFAULT_CHARS = [
  // Numerals and the simplest building blocks.
  '一二三四五六七八九十百千萬',
  '人大口日月中田目手足心耳大小上下左右',
  // The demo course vocabulary.
  '蘋果香蕉橙汁早餐午餐晚飯水茶咖啡麵包米飯',
  '我你他她喜歡吃喝每天一個們是的有在學生老師學校書本讀寫字筆記',
  '朋友家爸媽哥姐弟妹',
  // Place and subject vocabulary.
  '香港九龍新界廣東話中文英文數學科學歷史地理',
  // Time, direction, and everyday verbs.
  '今明天年月星期幾點鐘分秒前後開關長短高低快慢新舊好壞對錯問答說聽看',
  '東西南北中間車船飛機走路跑跳坐站立睡醒起來',
].join('');

function parseArgs(argv) {
  const withOutlines = argv.includes('--with-outlines');
  const fromIndex = argv.indexOf('--from');
  if (fromIndex !== -1) {
    const file = argv[fromIndex + 1];
    if (!file) throw new Error('--from requires a file path');
    const text = readFileSync(resolve(ROOT, file), 'utf8');
    return { chars: uniqueCjk(text), source: file, withOutlines };
  }
  const explicit = argv.filter((arg) => !arg.startsWith('-')).join('');
  return { chars: uniqueCjk(explicit || DEFAULT_CHARS), source: null, withOutlines };
}

function uniqueCjk(text) {
  const seen = new Set();
  for (const char of text) {
    // CJK Unified Ideographs (incl. extension A) — skip punctuation, latin, digits.
    if (/[\u3400-\u4dbf\u4e00-\u9fff]/.test(char)) seen.add(char);
  }
  return [...seen].join('');
}

async function loadSource() {
  if (existsSync(CACHE_FILE)) {
    return readFileSync(CACHE_FILE, 'utf8');
  }
  process.stderr.write(`downloading ${SOURCE_URL}\n`);
  const response = await fetch(SOURCE_URL);
  if (!response.ok) {
    throw new Error(`download failed: ${response.status} ${response.statusText}`);
  }
  const text = await response.text();
  mkdirSync(CACHE_DIR, { recursive: true });
  writeFileSync(CACHE_FILE, text);
  return text;
}

function parseSource(text) {
  const byChar = new Map();
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    let record;
    try {
      record = JSON.parse(line);
    } catch {
      continue;
    }
    if (!record?.character || !Array.isArray(record.medians)) continue;
    byChar.set(record.character, {
      strokes: record.strokes ?? [],
      medians: record.medians,
    });
  }
  return byChar;
}

/** Rounds coordinates to whole units; the scorer never needs sub-pixel data. */
function compact(entry, withOutlines) {
  // animCJK authors coordinates y-UP; SVG is y-DOWN. Without this flip every
  // template renders vertically mirrored — the character looks upside down,
  // and stroke directions read backwards (撇 drawn bottom-to-top).
  const medians = entry.medians.map((stroke) =>
    stroke.map(([x, y]) => [inset(x), inset(ASCENT - y)]),
  );
  if (!withOutlines) return { m: medians };
  return {
    // Outlines stay in source orientation; render them under
    // `transform="scale(1,-1) translate(0,-{ASCENT})"`.
    s: entry.strokes,
    m: medians,
  };
}

async function main() {
  const { chars, source, withOutlines } = parseArgs(process.argv.slice(2));
  const byChar = parseSource(await loadSource());

  const characters = {};
  const missing = [];
  for (const char of chars) {
    const entry = byChar.get(char);
    if (!entry) {
      missing.push(char);
      continue;
    }
    characters[char] = compact(entry, withOutlines);
  }

  const payload = {
    schema_version: 1,
    script: 'zh-Hant',
    // Everything is authored inside this square; the UI scales to its canvas.
    units: UNIT,
    source: 'animCJK graphicsZhHant.txt (Arphic Public Licence)',
    characters,
  };

  mkdirSync(dirname(OUT_FILE), { recursive: true });
  const json = JSON.stringify(payload);
  // A .ts module: Node and Metro both load it without import attributes.
  writeFileSync(
    OUT_FILE,
    `// Generated by build-hanzi-data.mjs (animCJK graphicsZhHant.txt, Arphic Public License; see THIRD_PARTY_DATA.md).\n` +
      `// A .ts module rather than .json: Node and Metro both load it without import attributes.\n` +
      `const data = ${json};\nexport default data;\n`,
  );

  mkdirSync(dirname(PAGE_FILE), { recursive: true });
  writeFileSync(PAGE_FILE, json);
  writeFileSync(
    WRITABLE_FILE,
    `// The characters a writing scene can ask students to trace: the ones that have stroke data in\n` +
      `// rn/packages/writing (the phone) and public/figures/hanzi-strokes.json (the big screen).\n` +
      `// Generated by rn/packages/writing/build-hanzi-data.mjs; worker/autoclass-script.test.js checks it\n` +
      `// still matches the data. lib/autoclass-script.mjs refuses a write scene with any other character.\n` +
      `export const WRITABLE_CHARACTERS = ${JSON.stringify(Object.keys(characters).join(''))};\n`,
  );

  const digest = createHash('sha256').update(json).digest('hex').slice(0, 12);
  const kb = (Buffer.byteLength(json) / 1024).toFixed(1);
  process.stdout.write(
    `wrote ${Object.keys(characters).length} characters (${kb} KB, sha ${digest}) -> ${OUT_FILE}\n`,
  );
  if (withOutlines) process.stdout.write('included filled outlines (--with-outlines)\n');
  if (source) process.stdout.write(`character set harvested from ${source}\n`);
  if (missing.length) {
    process.stdout.write(
      `not in animCJK ZhHant (${missing.length}): ${missing.join('')}\n`,
    );
  }
}

main().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
