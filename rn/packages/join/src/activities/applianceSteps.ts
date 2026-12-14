// The steps a phone should report when a student has finished step `index` of a play-along (the
// writing pad reports a character each time it is checked). The room only counts a step when it is the
// next one in order, so a phone that is behind (an answer not back yet, a dropped message) reports
// every step from the one it knows the room has counted up to this one, in order. A step the room
// already has is answered "not counted" and does no harm.
export function stepsToReport(steps: readonly { id: string }[], done: number, index: number): string[] {
  if (!Number.isInteger(index) || index < 0 || index >= steps.length || index < done) return [];
  const out: string[] = [];
  for (let i = Math.max(0, done); i <= index; i += 1) out.push(steps[i].id);
  return out;
}
