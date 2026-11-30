// The spelling race (worker/room-spell.js), as join-spell.js plays it: tap a
// tile to fill the next box, tap a box to take its letter back; a full word
// is sent; "skip" moves to the next unsolved word.

export type SpellPuzzle = { emoji?: string; hint?: string; letters: string[] };
export type SpellRace = { id: string | number; puzzles: SpellPuzzle[]; seconds: number; deadline: number };
export type SpellState = {
  race: SpellRace | null;
  solved: number[];
  points: number;
  current: number;
  // Tile indexes, in the order tapped.
  filled: number[];
  busy: boolean;
  // [{ word, emoji }] once the race has ended.
  answers: { word: string; emoji?: string }[] | null;
};

export function initialSpellState(): SpellState {
  return { race: null, solved: [], points: 0, current: 0, filled: [], busy: false, answers: null };
}

export function nextUnsolved(state: SpellState, from: number): number {
  const count = state.race?.puzzles.length || 0;
  for (let step = 1; step <= count; step += 1) {
    const index = (from + step) % count;
    if (!state.solved.includes(index)) return index;
  }
  return from;
}

// spell_state from the room (or the join ack's spell).
export function applySpellState(state: SpellState, data: any, now: number): SpellState {
  if (!data) return state;
  if (!data.open) {
    if (state.race && data.id === state.race.id && Array.isArray(data.words)) return { ...state, answers: data.words, busy: false };
    return initialSpellState();
  }
  if (!Array.isArray(data.puzzles) || !data.puzzles.length) return state;
  const fresh = state.race?.id !== data.id;
  const base = fresh ? initialSpellState() : state;
  const solved = [...new Set([...(fresh ? [] : base.solved), ...((data.solved || []) as number[])])];
  const next: SpellState = {
    ...base,
    race: { id: data.id, puzzles: data.puzzles, seconds: data.seconds || 60, deadline: now + (Number(data.msLeft) || 0) },
    solved,
    points: data.points || base.points,
    answers: null,
    filled: [],
    busy: false,
  };
  return solved.includes(next.current) ? { ...next, current: nextUnsolved(next, next.current) } : next;
}

export function spellAllSolved(state: SpellState): boolean {
  return !!state.race && state.solved.length >= state.race.puzzles.length;
}

export function tapTile(state: SpellState, tile: number): SpellState {
  if (!state.race || state.busy || state.filled.includes(tile)) return state;
  return { ...state, filled: [...state.filled, tile] };
}

export function tapSlot(state: SpellState, slot: number): SpellState {
  if (state.busy || slot >= state.filled.length) return state;
  return { ...state, filled: state.filled.filter((_, index) => index !== slot) };
}

export function skipWord(state: SpellState): SpellState {
  if (!state.race || state.busy) return state;
  return { ...state, current: nextUnsolved(state, state.current), filled: [] };
}

// The word in the boxes once every box is full, else "".
export function spellWord(state: SpellState): string {
  const puzzle = state.race?.puzzles[state.current];
  if (!puzzle || state.filled.length !== puzzle.letters.length) return "";
  return state.filled.map((tile) => puzzle.letters[tile]).join("");
}

export function spellAnswered(state: SpellState, index: number, correct: boolean, points?: number): SpellState {
  if (!correct) return { ...state, filled: [], busy: false };
  const solved = state.solved.includes(index) ? state.solved : [...state.solved, index];
  const next = { ...state, solved, points: points ?? state.points, filled: [], busy: false };
  return spellAllSolved(next) ? next : { ...next, current: nextUnsolved(next, index) };
}
