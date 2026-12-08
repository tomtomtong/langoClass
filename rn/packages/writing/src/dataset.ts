import bundled from './data/strokes.zhHant.ts';
import type { Polyline } from './geometry.ts';

/**
 * Reference stroke data, keyed by character.
 *
 * The bundle carries medians only (see `scripts/build-hanzi-data.mjs`), which
 * is all the tracing template and the scorer need. Bundled rather than
 * fetched so a writing exercise works with no network at all — the same
 * offline promise the rest of the practice flow keeps.
 */
interface BundledEntry {
  /** Filled outlines. Only present when built with `--with-outlines`. */
  s?: string[];
  /** Stroke medians, in 1024-unit space. */
  m: number[][][];
}

interface BundledDataset {
  schema_version: number;
  script: string;
  units: number;
  source: string;
  characters: Record<string, BundledEntry>;
}

const data = bundled as BundledDataset;

export const HANZI_UNITS = data.units;

/** A character the CMS asked for that we have no stroke data for. */
export type CharacterLookup =
  | { ok: true; character: string; strokes: Polyline[] }
  | { ok: false; character: string; reason: 'unsupported_script' | 'not_in_dataset' };

export function lookupCharacter(character: string): CharacterLookup {
  const trimmed = character.trim();
  const entry = data.characters[trimmed];
  if (entry) {
    return {
      ok: true,
      character: trimmed,
      strokes: entry.m.map((median) => median.map(([x, y]) => ({ x, y }))),
    };
  }
  // A non-CJK target is a content bug, not a coverage gap, and deserves a
  // different message. Anything else is a character we simply haven't bundled.
  return {
    ok: false,
    character: trimmed,
    reason: /[\u3400-\u4dbf\u4e00-\u9fff]/.test(trimmed) ? 'not_in_dataset' : 'unsupported_script',
  };
}

/**
 * Splits a target word into the characters that can actually be practised.
 * 蘋果 → 蘋, 果; anything unbundled is reported so the caller can tell the
 * learner instead of silently skipping a character.
 */
export function resolveTarget(
  word: string,
): { characters: { character: string; strokes: Polyline[] }[]; unsupported: string[] } {
  const characters: { character: string; strokes: Polyline[] }[] = [];
  const unsupported: string[] = [];
  for (const character of [...word.trim()]) {
    if (!/[\u3400-\u4dbf\u4e00-\u9fff]/.test(character)) continue;
    const lookup = lookupCharacter(character);
    if (lookup.ok) characters.push({ character: lookup.character, strokes: lookup.strokes });
    else unsupported.push(character);
  }
  return { characters, unsupported };
}

export function bundledCharacterCount(): number {
  return Object.keys(data.characters).length;
}

/** Every character the bundle can draw a template for. */
export function bundledCharacters(): string[] {
  return Object.keys(data.characters);
}
