// How fast Tommy talks in the lesson on screen (Settings, src/LessonShell.tsx). It holds for all his lines
// (the lesson's, the results pages', his answers) and changes the one being said at once; music and sound
// effects keep their own speed. 1 outside a lesson.
let rate = 1;
const followers = new Set<(rate: number) => void>();

export function speechRate(): number {
  return rate;
}

export function setSpeechRate(next: number) {
  if (next === rate) return;
  rate = next;
  followers.forEach((apply) => apply(rate));
}

// Gives a line the speed now and at each change, until the returned function is called.
export function followSpeechRate(apply: (rate: number) => void): () => void {
  if (rate !== 1) apply(rate);
  followers.add(apply);
  return () => followers.delete(apply);
}

// A time limit on Tommy's talking, longer when he talks slowly so he is not cut off.
export function speechLimit(ms: number): number {
  return Math.round(ms / Math.min(1, rate));
}
