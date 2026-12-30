// The family host on a phone held on its side: it has the width of a small tablet and a third of its height, so its
// pages and its lesson are laid out for that and not scaled down from the big screen.

// Shorter than this and on its side, the window is a phone (the tallest is about 440, the shortest iPad about 700).
const PHONE_MAX_HEIGHT = 500;
export function isPhoneOnItsSide(width: number, height: number): boolean {
  return width > height && height < PHONE_MAX_HEIGHT;
}

// The largest 16:9 picture that fits a room.
export function widestStage(room: { width: number; height: number }): { width: number; height: number } {
  const width = Math.floor(Math.min(room.width, (room.height * 16) / 9));
  return { width, height: Math.floor((width * 9) / 16) };
}

// The options go one under the other where that fits under a question of two lines, else two in a row, so every one
// of them is a full-sized button (`touch`) without scrolling.
export function phoneColumns(options: number, height: number, touch: number): 1 | 2 {
  return options > 2 && options * (touch + 8) + 62 > height ? 2 : 1;
}

// The size at which a line of words fits: `most` when it is short, down to `least`. A Chinese character is one em
// wide, a letter about half.
export function fitWords(text: string, width: number, { lines, most, least }: { lines: number; most: number; least: number }): number {
  const ems = [...text].reduce((sum, ch) => sum + (ch > "\u2e80" ? 1 : 0.54), 0);
  // A little is lost at the end of each line, where a word does not fit.
  return Math.round(Math.max(least, Math.min(most, ((lines - 0.15) * width) / Math.max(1, ems))));
}
