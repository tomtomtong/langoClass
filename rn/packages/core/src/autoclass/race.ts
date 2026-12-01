// Polls and spelling races in a lesson (public/autoclass.js runPoll, runSpell). Both run over the
// "watch" exercise, so the phones go straight back to watching when they end.
//   A poll has no right answer and no points; the big screen draws it over the paused video and
// the bars grow as the phones vote (worker/room-poll.js).
//   A spelling race: every phone spells the words from scrambled tiles at its own pace
// (worker/room-spell.js) and each right word scores. Each student counts as option 0 (spelled them
// all), 1 (some) or 2 (tried, none yet), so the results page and Tommy's lines work as for a quiz.
import type { Cue } from "./lesson.ts";

export type Poll = { id: string; question: string; options: string[]; seconds?: number; askAudio?: string; doneAudio?: string };
export type SpellWord = { word: string; emoji?: string; hint?: string };
export type Spell = { id: string; seconds?: number; words: SpellWord[] };
export type SpellPlayer = { id: string; name: string; score?: number; solved: number; tried?: boolean };
export type SpellWordResult = { word: string; emoji?: string; right: number; misses: number };
export type SpellResult = { playerId: string; name: string; solved: number; answerIndex: number | null; correct: boolean };

export const POLL_SECONDS = 20;
export const POLL_ALL_IN_MS = 1200; // after the last student votes
export const POLL_HOLD_MS = 4000; // the finished bars stay up this long
export const SPELL_LATE_MS = 1500; // the room still takes answers sent just as the time runs out
export const SPELL_ALL_IN_MS = 1200; // after the last student has spelled every word

export function pollOf(cue: Cue | null | undefined): Poll | null {
  const poll = cue?.poll as Poll | undefined;
  return poll && typeof poll === "object" && Array.isArray(poll.options) ? poll : null;
}

export function spellOf(cue: Cue | null | undefined): Spell | null {
  const spell = cue?.spell as Spell | undefined;
  return spell && typeof spell === "object" && Array.isArray(spell.words) ? spell : null;
}

// Each bar is that option's share of the class, so a bar only ever grows.
export function pollShares(counts: number[], voters: number, online: number, options: number): number[] {
  const everyone = Math.max(online, voters, 1);
  return Array.from({ length: options }, (_, i) => (counts[i] || 0) / everyone);
}

// The race's players as a quiz's results: those who tried, and those online who did not (silent).
export function spellResults(players: SpellPlayer[], words: number, online: Set<string>): SpellResult[] {
  return players
    .filter((p) => p.tried || online.has(p.id))
    .map((p) => ({
      playerId: p.id,
      name: p.name,
      solved: p.solved,
      answerIndex: p.solved >= words ? 0 : p.solved > 0 ? 1 : p.tried ? 2 : null,
      correct: p.solved >= words,
    }));
}

// The word fewest students spelled (most wrong tries breaks a tie), or null when everyone who
// took part spelled every word.
export function hardestWord(results: { answerIndex: number | null }[], words: SpellWordResult[]): SpellWordResult | null {
  const tried = results.filter((r) => r.answerIndex !== null).length;
  const hard = words.filter((w) => w.right < tried || w.misses > 0);
  if (!tried || !hard.length) return null;
  return hard.reduce((worst, w) => (w.right < worst.right || (w.right === worst.right && w.misses > worst.misses) ? w : worst));
}

// A race names its top spellers, most words first.
export function topSpellers(results: SpellResult[]): { name: string; solved: number }[] {
  return results
    .filter((r) => r.solved > 0 && r.name)
    .sort((a, b) => b.solved - a.solved)
    .map((r) => ({ name: r.name, solved: r.solved }));
}
