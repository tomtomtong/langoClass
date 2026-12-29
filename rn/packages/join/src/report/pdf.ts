// The student's report as a PDF, made on the phone (web only; needs a canvas). It follows the look of
// Lango 3.0's school usage report (scripts/school-reports.mjs in Lango3.0): a pale-blue hero card with
// the Lango wordmark and Tommy, coloured summary cards, a green "highlights" card beside a yellow "next
// steps" card, purple-barred headings, tables with a purple header, and a footer with the page number.
// Each A4 page is drawn on a canvas with the phone's own Chinese font (a PDF font for Chinese would be
// megabytes) and stored as a JPEG inside a small hand-written PDF, so there is no library to ship.
import type { ClassReportData, ReportSound, SayVerdict } from "@lango/core";
import { Autoclass, appTipKey, cornKind, DIMENSION_KEYS, quizTally, type DimensionKey } from "@lango/core";

type T = (key: string, vars?: Record<string, string | number>) => string;
export type ReportImages = { wordmark?: HTMLImageElement | null; tommy?: HTMLImageElement | null };
// `adult`: the look of the lessons for adult learners (Lango IELTS). `practice`: the lesson's name in the Lango app.
export type ReportInfo = { name: string; dateText: string; corn: number; t: T; images?: ReportImages; adult?: boolean; practice?: string };

const MM = 5.906; // A4 at 150 dpi
const W = 1240;
const H = 1754;
const M = Math.round(14 * MM);
const CW = W - 2 * M;
const BOTTOM = H - Math.round(18 * MM);
const FONT = '"Nunito","PingFang HK","PingFang TC","Noto Sans TC","Microsoft JhengHei","Heiti TC","Segoe UI",sans-serif';
const STANDARD = {
  page: "#EAF1FF",
  pageDeep: "#DDE9FF",
  surface: "#FFFDF8",
  primary: "#A1268E",
  primaryDeep: "#743C9B",
  teal: "#007F78",
  tealSoft: "#D8F7F2",
  yellow: "#F9B545",
  yellowSoft: "#FFF1D6",
  amber: "#D98A00",
  amberText: "#A86500",
  sel: "#2D73B5",
  ink: "#344356",
  muted: "#526579",
  line: "#C8D5E6",
  stripe: "#F6F9FF",
  track: "#E6EAF2",
};
const WORKPLACE: typeof STANDARD = {
  ...STANDARD,
  page: "#F4F2EA",
  pageDeep: "#D9E7E3",
  surface: "#FFFFFF",
  primary: "#09695F",
  primaryDeep: "#142E40",
  teal: "#0B6B3C",
  tealSoft: "#E1F0EA",
  yellow: "#F9C688",
  yellowSoft: "#FBF0DF",
  sel: "#2F6480",
  ink: "#142E40",
  muted: "#48606C",
  line: "#CED9D6",
  stripe: "#F7F8F4",
  track: "#E4EAE8",
};
// The report being drawn (drawReport picks it; drawing is one go, so two reports never mix).
let C = STANDARD;
const levelColor = (level: SayVerdict): string => ({ great: C.teal, almost: C.sel, tried: C.amber })[level];
const LEVEL_KEY: Record<SayVerdict, string> = { great: "report.levelGreat", almost: "report.levelAlmost", tried: "report.levelTried" };
const LEVEL_FILL: Record<SayVerdict, number> = { great: 100, almost: 66, tried: 33 };
const LABELS = "ABCDEFGH";

// How the report's language joins a list, quotes someone and counts. Chinese and Japanese use their own marks;
// English says "1 question" and "2 questions", written [question|questions] in its messages (messages/en.ts).
export function wording(t: T) {
  const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/.test(t("report.kicker"));
  return {
    cjk,
    list: (items: string[]) => items.join(cjk ? "、" : ", "),
    quote: (text: string) => (cjk ? `「${text}」` : `“${text}”`),
    count: (key: string, n: number, vars: Record<string, string | number> = {}) =>
      t(key, { n, ...vars }).replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, one, many) => (n === 1 ? one : many)),
  };
}

function round(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

class Sheet {
  pages: HTMLCanvasElement[] = [];
  ctx!: CanvasRenderingContext2D;
  y = 0;
  constructor() {
    this.page();
  }
  page() {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "top";
    this.pages.push(canvas);
    this.ctx = ctx;
    this.y = M;
  }
  room(height: number) {
    if (this.y + height > BOTTOM) this.page();
  }
  font(size: number, weight: string) {
    this.ctx.font = `${weight} ${size}px ${FONT}`;
  }
  // Wraps Chinese and Japanese by character and keeps a Latin word (with its digits and IPA, "caau4", "Tommy")
  // whole; a word wider than the line is still broken by character.
  lines(text: string, size: number, weight: string, maxWidth: number): string[] {
    this.font(size, weight);
    const out: string[] = [];
    const fits = (value: string) => this.ctx.measureText(value).width <= maxWidth;
    for (const paragraph of String(text).split("\n")) {
      let line = "";
      // An opening bracket stays with what follows it, closing punctuation with what comes before.
      const tokens = paragraph.match(/[「『（(“]*(?:[\p{Script=Latin}\p{N}\u0250-\u02AF\u0370-\u03FF'’-]+|\S)[」』）)”、。，！？：；.,!?]*|\s+/gsu) || [];
      for (const token of tokens) {
        if (fits(line + token)) {
          line += token;
          continue;
        }
        if (/^\s+$/.test(token)) {
          out.push(line);
          line = "";
          continue;
        }
        if (line) out.push(line);
        line = "";
        if (fits(token)) {
          line = token;
          continue;
        }
        for (const ch of token) {
          if (line && !fits(line + ch)) {
            out.push(line);
            line = ch;
          } else line += ch;
        }
      }
      out.push(line);
    }
    return out;
  }
  // Draws text at (x, y) without moving the cursor; returns its height.
  put(text: string, x: number, y: number, { size = 25, weight = "400", color = C.ink, width = CW, align = "left" as CanvasTextAlign } = {}): number {
    const step = Math.round(size * 1.5);
    const lines = this.lines(text, size, weight, width);
    this.font(size, weight);
    this.ctx.fillStyle = color;
    this.ctx.textAlign = align;
    lines.forEach((line, i) => this.ctx.fillText(line, x, y + i * step));
    this.ctx.textAlign = "left";
    return lines.length * step;
  }
  height(text: string, size: number, weight: string, width: number): number {
    return this.lines(text, size, weight, width).length * Math.round(size * 1.5);
  }
}

// --- parts, each like its twin in the school report ---

function hero(sheet: Sheet, info: ReportInfo) {
  const { ctx } = sheet;
  const { t } = info;
  const x = M;
  const y = sheet.y;
  const h = Math.round(58 * MM);
  ctx.save();
  round(ctx, x, y, CW, h, 5 * MM);
  const g = ctx.createLinearGradient(x, y, x + CW * 0.45, y + h);
  g.addColorStop(0, C.page);
  g.addColorStop(1, C.pageDeep);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  const { wordmark, tommy } = info.images || {};
  if (tommy) {
    const th = Math.round(56 * MM);
    // The adult Tommy is the last square (a thumbs up) of his strip of poses.
    const side = tommy.height;
    const tw = info.adult ? th : (tommy.width / side) * th;
    if (info.adult) ctx.drawImage(tommy, tommy.width - side, 0, side, side, x + CW - tw - 2 * MM, y + h - th, tw, th);
    else ctx.drawImage(tommy, x + CW - tw - 4 * MM, y + h - th + 3 * MM, tw, th);
  }
  ctx.restore();
  [C.primary, C.teal, C.yellow].forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    // The adult Tommy is drawn wider than the cartoon one, so the dots start further from him.
    ctx.arc(x + CW - (info.adult ? 66 : 52) * MM + i * 5.2 * MM + 1.6 * MM, y + 9.6 * MM, 1.6 * MM, 0, Math.PI * 2);
    ctx.fill();
  });
  let cy = y + 7 * MM;
  if (wordmark) {
    const lh = 11 * MM;
    ctx.drawImage(wordmark, x + 8 * MM, cy, (wordmark.width / wordmark.height) * lh, lh);
  }
  cy += 16 * MM;
  const kicker = t("report.kicker");
  sheet.font(21, "800");
  const kw = ctx.measureText(kicker).width + 8 * MM;
  round(ctx, x + 8 * MM, cy, kw, 7.4 * MM, 4 * MM);
  ctx.fillStyle = C.primary;
  ctx.fill();
  sheet.put(kicker, x + 8 * MM + 4 * MM, cy + 1.1 * MM, { size: 21, weight: "800", color: C.surface, width: kw });
  cy += 10.4 * MM;
  const used = sheet.put(t("report.heroTitle", { name: info.name || "" }), x + 8 * MM, cy, { size: 46, weight: "900", color: C.primaryDeep, width: 125 * MM });
  sheet.put(t("report.heroSub", { date: info.dateText }), x + 8 * MM, cy + used + 6, { size: 21, weight: "700", color: C.muted, width: 125 * MM });
  sheet.y = y + h + 5 * MM;
}

type Kpi = { value: string; label: string; color: string };

function kpis(sheet: Sheet, items: Kpi[]) {
  if (!items.length) return;
  const gap = 3 * MM;
  const w = (CW - gap * (items.length - 1)) / items.length;
  const labelH = Math.max(...items.map((k) => sheet.height(k.label, 21, "700", w - 7 * MM)));
  const h = 1.4 * MM + 3 * MM + 46 + 8 + labelH + 3 * MM;
  sheet.room(h);
  const { ctx } = sheet;
  items.forEach((k, i) => {
    const x = M + i * (w + gap);
    const y = sheet.y;
    ctx.save();
    round(ctx, x, y, w, h, 3.5 * MM);
    ctx.fillStyle = C.surface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = C.line;
    ctx.stroke();
    ctx.clip();
    ctx.fillStyle = k.color;
    ctx.fillRect(x, y, w, 1.4 * MM);
    ctx.restore();
    sheet.put(k.value, x + 3.5 * MM, y + 1.4 * MM + 3 * MM, { size: 44, weight: "900", color: k.color, width: w - 7 * MM });
    sheet.put(k.label, x + 3.5 * MM, y + 1.4 * MM + 3 * MM + 46 + 8, { size: 21, weight: "700", color: C.muted, width: w - 7 * MM });
  });
  sheet.y += h + 5 * MM;
}

function bulletCard(sheet: Sheet, x: number, y: number, w: number, h: number, title: string, points: string[], tone: "good" | "next") {
  const { ctx } = sheet;
  const fill = tone === "good" ? C.tealSoft : C.yellowSoft;
  const accent = tone === "good" ? C.teal : C.amber;
  const titleColor = tone === "good" ? C.teal : C.amberText;
  round(ctx, x, y, w, h, 3.5 * MM);
  ctx.fillStyle = fill;
  ctx.fill();
  let cy = y + 4.5 * MM;
  cy += sheet.put(title, x + 4.5 * MM, cy, { size: 29, weight: "900", color: titleColor, width: w - 9 * MM }) + 2 * MM;
  for (const point of points) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(x + 4.5 * MM + 1.3 * MM, cy + 14, 1.3 * MM, 0, Math.PI * 2);
    ctx.fill();
    cy += sheet.put(point, x + 4.5 * MM + 6 * MM, cy, { size: 24, weight: "600", color: C.ink, width: w - 9 * MM - 6 * MM }) + 2 * MM;
  }
}

function twoCards(sheet: Sheet, good: { title: string; points: string[] }, next: { title: string; points: string[] }) {
  const gap = 4 * MM;
  const w = (CW - gap) / 2;
  const inner = w - 9 * MM - 6 * MM;
  const measure = (c: { title: string; points: string[] }) =>
    4.5 * MM + sheet.height(c.title, 29, "900", w - 9 * MM) + 2 * MM + c.points.reduce((sum, p) => sum + sheet.height(p, 24, "600", inner) + 2 * MM, 0) + 2.5 * MM;
  const h = Math.max(measure(good), measure(next));
  sheet.room(h);
  bulletCard(sheet, M, sheet.y, w, h, good.title, good.points, "good");
  bulletCard(sheet, M + w + gap, sheet.y, w, h, next.title, next.points, "next");
  sheet.y += h + 5 * MM;
}

// A heading is never left alone at the foot of a page: there is room for the block that follows it.
function heading(sheet: Sheet, label: string, keep = 240) {
  sheet.room(keep);
  sheet.y += 2 * MM;
  const { ctx } = sheet;
  const h = sheet.height(label, 29, "900", CW - 6 * MM);
  ctx.fillStyle = C.primary;
  ctx.fillRect(M, sheet.y, 1.6 * MM, h);
  sheet.put(label, M + 3 * MM + 1.6 * MM, sheet.y, { size: 29, weight: "900", color: C.primaryDeep, width: CW - 6 * MM });
  sheet.y += h + 2.5 * MM;
}

type Column = { head: string; share: number; align?: CanvasTextAlign };
type Cell = { text: string; color?: string; weight?: string };

function table(sheet: Sheet, columns: Column[], rows: Cell[][]) {
  const pad = 2.4 * MM;
  const widths = columns.map((c) => c.share * CW);
  const headH = 24 + 2 * 1.8 * MM + 6;
  // Every column name stays on one line: they all get smaller together when one is too long.
  let headSize = 22;
  while (headSize > 14 && columns.some((c, i) => sheet.lines(c.head, headSize, "800", widths[i] - 2 * pad).length > 1)) headSize--;
  const rowH = (row: Cell[]) =>
    Math.max(...row.map((cell, i) => sheet.height(cell.text, 23, cell.weight || "500", widths[i] - 2 * pad))) + 2 * 1.6 * MM;
  // A table with no column names (the lesson recap) has no header bar.
  const headless = columns.every((c) => !c.head);
  const drawHead = () => {
    sheet.room(headH + 80);
    if (headless) return;
    sheet.ctx.fillStyle = C.primaryDeep;
    round(sheet.ctx, M, sheet.y, CW, headH, 2 * MM);
    sheet.ctx.fill();
    let x = M;
    columns.forEach((c, i) => {
      const align = c.align || "left";
      sheet.put(c.head, align === "right" ? x + widths[i] - pad : align === "center" ? x + widths[i] / 2 : x + pad, sheet.y + 1.8 * MM + (22 - headSize) * 0.75, { size: headSize, weight: "800", color: C.surface, width: widths[i] - 2 * pad, align });
      x += widths[i];
    });
    sheet.y += headH;
  };
  drawHead();
  rows.forEach((row, index) => {
    const h = rowH(row);
    if (sheet.y + h > BOTTOM) {
      sheet.page();
      drawHead();
    }
    const y = sheet.y;
    sheet.ctx.fillStyle = index % 2 ? C.stripe : "#FFFFFF";
    sheet.ctx.fillRect(M, y, CW, h);
    sheet.ctx.fillStyle = C.line;
    sheet.ctx.fillRect(M, y, CW, 2);
    let x = M;
    row.forEach((cell, i) => {
      const align = columns[i].align || "left";
      sheet.put(cell.text, align === "right" ? x + widths[i] - pad : align === "center" ? x + widths[i] / 2 : x + pad, y + 1.6 * MM, { size: 23, weight: cell.weight || "500", color: cell.color || C.ink, width: widths[i] - 2 * pad, align });
      x += widths[i];
    });
    sheet.y += h;
  });
  sheet.ctx.strokeStyle = C.line;
  sheet.ctx.lineWidth = 2;
  sheet.ctx.beginPath();
  sheet.ctx.moveTo(M, sheet.y);
  sheet.ctx.lineTo(M + CW, sheet.y);
  sheet.ctx.stroke();
  sheet.y += 4 * MM;
}

function dimensionBars(sheet: Sheet, items: { label: string; value: number }[], note: string) {
  const rowH = 11 * MM;
  const pad = 4.5 * MM;
  const h = pad * 2 + items.length * rowH + sheet.height(note, 20, "600", CW - 2 * pad) + 1 * MM;
  sheet.room(h);
  const { ctx } = sheet;
  const x = M;
  const y = sheet.y;
  round(ctx, x, y, CW, h, 3.5 * MM);
  ctx.fillStyle = C.surface;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = C.line;
  ctx.stroke();
  sheet.font(24, "700");
  const labelW = Math.min(70 * MM, Math.max(46 * MM, ...items.map((item) => ctx.measureText(item.label).width + 4 * MM)));
  const valueW = 16 * MM;
  const barX = x + pad + labelW;
  const barW = CW - 2 * pad - labelW - valueW;
  items.forEach((item, i) => {
    const ry = y + pad + i * rowH;
    const color = item.value >= 80 ? C.teal : item.value >= 50 ? C.sel : C.amber;
    sheet.put(item.label, x + pad, ry + 1.4 * MM, { size: 24, weight: "700", width: labelW - 2 * MM });
    ctx.fillStyle = C.track;
    round(ctx, barX, ry + 2.6 * MM, barW, 3.2 * MM, 1.6 * MM);
    ctx.fill();
    ctx.fillStyle = color;
    round(ctx, barX, ry + 2.6 * MM, Math.max(3.2 * MM, (barW * item.value) / 100), 3.2 * MM, 1.6 * MM);
    ctx.fill();
    sheet.put(String(item.value), x + CW - pad, ry + 1.2 * MM, { size: 28, weight: "900", color, width: valueW, align: "right" });
  });
  sheet.put(note, x + pad, y + pad + items.length * rowH + 0.5 * MM, { size: 20, weight: "600", color: C.muted, width: CW - 2 * pad });
  sheet.y += h + 5 * MM;
}

export function drawReport(data: ClassReportData, info: ReportInfo): HTMLCanvasElement[] {
  C = info.adult ? WORKPLACE : STANDARD;
  const { t } = info;
  const { cjk, list, quote, count } = wording(t);
  const sheet = new Sheet();
  hero(sheet, info);

  const tally = quizTally(data);
  const p = data.pronunciation;
  const cards: Kpi[] = [];
  if (tally.total) cards.push({ value: `${tally.right} / ${tally.total}`, label: t("report.kpiQuiz"), color: C.primary });
  if (p) cards.push({ value: String(p.progress), label: count("report.kpiPron", p.goes, { level: t(LEVEL_KEY[p.level]) }), color: levelColor(p.level) });
  const spellWords = data.spells.flatMap((race) => race.words);
  const spelled = spellWords.filter((w) => w.solved).length;
  if (spellWords.length) cards.push({ value: `${spelled} / ${spellWords.length}`, label: t("report.kpiSpell"), color: C.teal });
  if (info.corn > 0) cards.push({ value: String(info.corn), label: t("report.kpiCorn"), color: C.sel });
  kpis(sheet, cards.slice(0, 4));

  // What the lesson taught (its recap card) and the student's time in it.
  const lesson = data.lesson;
  if (lesson && (lesson.summary.length || lesson.title)) {
    heading(sheet, t("report.lessonTitle"));
    const title = lesson.title || "Lango";
    const meta = lesson.minutes != null
      ? t("report.lessonMeta", { title, minutes: lesson.minutes, students: lesson.students })
      : t("report.lessonMetaShort", { title, students: lesson.students });
    sheet.room(60);
    sheet.y += sheet.put(meta, M, sheet.y, { size: 23, weight: "700", color: C.muted }) + 2 * MM;
    if (lesson.summary.length) {
      table(
        sheet,
        [
          { head: "", share: 0.34 },
          { head: "", share: 0.66 },
        ],
        lesson.summary.map((row) => [
          { text: `${row.emoji ? `${row.emoji} ` : ""}${row.label}`, weight: "800", color: C.primaryDeep },
          { text: row.text, weight: "600" },
        ])
      );
    }
  }

  // Highlights are always something kind; "next steps" always ends with a way to keep going (appTipKey).
  const goodPoints: string[] = [];
  if (tally.right > 0) goodPoints.push(count("report.goodQuiz", tally.right, { right: tally.right }));
  const greats = data.say.filter((s) => s.verdict === "great").length;
  if (greats > 0) goodPoints.push(count("report.goodSay", greats));
  if (p?.beatPercent != null) goodPoints.push(t("report.pronBeat", { n: p.beatPercent }));
  if (data.asks.length) goodPoints.push(count("report.goodAsk", data.asks.length));
  if (spelled > 0) goodPoints.push(count("report.goodSpell", spelled));
  if (data.opens.length) goodPoints.push(count("report.goodOpen", data.opens.length));
  if (data.roleplays.length) goodPoints.push(count("report.goodRoleplay", data.roleplays.length));
  const finished = data.machines.filter((m) => m.done >= m.steps.length).length;
  if (finished) goodPoints.push(count("report.goodMachine", finished));
  if (data.polls.length) goodPoints.push(count("report.goodPoll", data.polls.length));
  if (info.corn > 0) goodPoints.push(t("report.goodCorn", { n: info.corn }));
  if (!goodPoints.length) goodPoints.push(t("report.goodAny"));
  const nextPoints: string[] = [];
  const review = data.quiz.filter((q) => !q.correct).length;
  if (review > 0) nextPoints.push(count("report.nextQuiz", review));
  const more = data.say.filter((s) => s.verdict !== "great").length;
  if (more > 0) nextPoints.push(count("report.nextSay", more));
  const weakWords = [...new Set(data.say.flatMap((item) => item.detail?.weak || []))].slice(0, 8);
  if (weakWords.length) nextPoints.push(t("report.nextWords", { words: list(weakWords) }));
  // The weakest sounds and tones across the class (each once), lowest first.
  const soundText = (s: ReportSound) => t(s.tone ? "report.toneOf" : "report.soundOf", { word: s.word, sound: s.sound });
  const allSounds = [...new Map(data.say.flatMap((item) => item.detail?.sounds || []).sort((a, b) => a.score - b.score).map((s) => [soundText(s), s])).values()].slice(0, 4);
  if (allSounds.length) nextPoints.push(t("report.nextSounds", { sounds: list(allSounds.map(soundText)) }));
  // The host app sends no lesson language: an adult lesson is English, so not the beginner Cantonese lessons.
  nextPoints.push(info.practice ? t("report.nextPractice", { title: info.practice }) : t(info.adult ? "report.nextAppOther" : appTipKey(data)));
  twoCards(sheet, { title: t("report.goodTitle"), points: goodPoints }, { title: t("report.nextTitle"), points: nextPoints });

  const dims = p?.dimensions;
  const dimItems = DIMENSION_KEYS.filter((key) => dims?.[key] != null).map((key) => ({ label: t(`report.dim.${key}`), value: dims![key]! }));
  if (dimItems.length) {
    // Keep the heading with its whole card of bars.
    heading(sheet, t("report.dimTitle"), dimItems.length * 11 * MM + 9 * MM + 120);
    dimensionBars(sheet, dimItems, t("report.dimNote"));
  }

  if (data.say.length) {
    heading(sheet, t("report.pronTitle"));
    // A column for each dimension Suntone returned for at least one of the goes.
    const present: DimensionKey[] = DIMENSION_KEYS.filter((key) => data.say.some((item) => item.detail?.[key] != null));
    // Latin column names ("Accuracy") are wider than Chinese ones, so they get some of the sentence's room.
    const scoreShare = cjk ? 0.14 : 0.11;
    const sentenceShare = cjk ? 0.4 : 0.39;
    const rest = 1 - sentenceShare - scoreShare;
    const share = present.length ? rest / present.length : 0;
    table(
      sheet,
      [
        { head: t("report.colSentence"), share: present.length ? sentenceShare : 0.66 },
        { head: t("report.colScore"), share: present.length ? scoreShare : 0.34, align: "right" as CanvasTextAlign },
        ...present.map((key) => ({ head: t(`report.dimShort.${key}`), share, align: "right" as CanvasTextAlign })),
      ],
      data.say.map((item) => [
        // The go's weakest sounds go under the sentence.
        { text: item.detail?.sounds?.length ? `${item.sentence}\n${t("report.sayHint", { sounds: list(item.detail.sounds.map(soundText)) })}` : item.sentence, weight: "700" },
        { text: item.score == null ? "—" : String(item.score), color: levelColor(item.verdict), weight: "800" },
        ...present.map((key) => ({ text: item.detail?.[key] == null ? "—" : String(item.detail[key]), color: C.ink, weight: "600" })),
      ])
    );
  }

  if (data.quiz.length) {
    heading(sheet, t("report.answersTitle"));
    const option = (q: (typeof data.quiz)[number], index: number | null) => (index == null ? "" : `${LABELS[index] || "?"}. ${q.options[index] ?? ""}`.trim());
    table(
      sheet,
      [
        { head: t("report.colQuestion"), share: 0.44 },
        { head: t("report.colYours"), share: 0.22 },
        { head: t("report.colRight"), share: 0.22 },
        { head: t("report.colResult"), share: 0.12, align: "right" },
      ],
      data.quiz.map((q, i) => [
        { text: `${i + 1}. ${q.text}`, weight: "700" },
        { text: q.answerIndex == null ? t("report.noAnswer") : option(q, q.answerIndex), color: q.correct ? C.teal : C.ink },
        { text: option(q, q.correctIndex), color: C.teal },
        q.correct ? { text: `✓ ${t("report.right")}`, color: C.teal, weight: "800" } : { text: t("report.review"), color: C.amberText, weight: "800" },
      ])
    );
  }

  if (data.opens.length) {
    heading(sheet, t("report.openTitle"));
    const verdictColor = { correct: C.teal, partial: C.sel, incorrect: C.amberText } as const;
    table(
      sheet,
      [
        { head: t("report.colQuestion"), share: 0.3 },
        { head: t("report.colSaid"), share: 0.35 },
        { head: t("report.colFeedback"), share: 0.35 },
      ],
      data.opens.map((item, i) => [
        { text: `${i + 1}. ${item.question}`, weight: "700" },
        { text: quote(item.text), color: C.primaryDeep, weight: "600" },
        { text: [item.verdict ? t(`report.verdict.${item.verdict}`) : "", item.feedback].filter(Boolean).join(" · ") || "—", color: item.verdict ? verdictColor[item.verdict] : C.ink },
      ])
    );
  }

  if (data.spells.length) {
    heading(sheet, t("report.spellTitle"));
    table(
      sheet,
      [
        { head: t("report.colWord"), share: 0.7 },
        { head: t("report.colResult"), share: 0.3, align: "right" },
      ],
      spellWords.map((w) => [
        { text: `${w.emoji ? `${w.emoji} ` : ""}${w.word}`, weight: "700" },
        w.solved ? { text: `✓ ${t("report.spelled")}`, color: C.teal, weight: "800" } : { text: t("report.notSpelled"), color: C.amberText, weight: "800" },
      ])
    );
  }

  if (data.roleplays.length) {
    heading(sheet, t("report.roleplayTitle"));
    table(
      sheet,
      [
        { head: t("report.colCue"), share: 0.32 },
        { head: t("report.colSaid"), share: 0.34 },
        { head: t("report.colReply"), share: 0.34 },
      ],
      data.roleplays.map((item) => [
        { text: item.cue || "—", weight: "600", color: C.muted },
        { text: quote(item.said), weight: "700", color: C.primaryDeep },
        { text: item.reply, weight: "500" },
      ])
    );
  }

  if (data.polls.length) {
    heading(sheet, t("report.pollTitle"));
    table(
      sheet,
      [
        { head: t("report.colPoll"), share: 0.44 },
        { head: t("report.colYourVote"), share: 0.28 },
        { head: t("report.colClass"), share: 0.28, align: "right" },
      ],
      data.polls.map((item) => {
        const total = item.counts.reduce((sum, n) => sum + n, 0);
        return [
          { text: item.question, weight: "700" },
          { text: `${LABELS[item.index] || "?"}. ${item.options[item.index] ?? ""}`, color: C.primaryDeep, weight: "700" },
          { text: total ? t("report.pollSame", { n: item.counts[item.index] || 0, total }) : "—", color: C.muted, weight: "600" },
        ];
      })
    );
  }

  if (data.machines.length) {
    const writing = data.machines.every((m) => m.write);
    heading(sheet, t(writing ? "report.writeTitle" : "report.machineTitle"));
    table(
      sheet,
      [
        { head: t("report.colActivity"), share: 0.64 },
        { head: t("report.colDone"), share: 0.36, align: "right" },
      ],
      data.machines.map((m) => {
        const all = m.done >= m.steps.length;
        const label = m.write ? `✍️ ${m.steps.join(" ")}` : m.title || m.steps.join(" → ");
        const count = m.write ? t("report.writeChars", { done: m.done, total: m.steps.length }) : t("report.machineSteps", { done: m.done, total: m.steps.length });
        return [
          { text: label, weight: "700" },
          { text: all ? `✓ ${t("report.machineAll")}` : count, color: all ? C.teal : C.amberText, weight: "800" },
        ];
      })
    );
  }

  if (data.corn.length) {
    heading(sheet, t("report.cornTitle"));
    // One row per kind of activity, most corn first.
    const byKind = new Map<string, number>();
    for (const c of data.corn) byKind.set(cornKind(c.type), (byKind.get(cornKind(c.type)) || 0) + c.corn);
    table(
      sheet,
      [
        { head: t("report.colActivity"), share: 0.7 },
        { head: t("report.colCorn"), share: 0.3, align: "right" },
      ],
      [...byKind.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([kind, corn]) => [
          { text: `🌽 ${t(`report.cornKind.${kind}`)}`, weight: "700" },
          { text: `+${corn}`, color: C.sel, weight: "800" },
        ])
    );
  }

  if (data.asks.length) {
    heading(sheet, t("report.askTitle"));
    table(
      sheet,
      [
        { head: t("report.colAsked"), share: 0.34 },
        { head: t("report.colTommy"), share: 0.66 },
      ],
      data.asks.map((item) => [
        { text: quote(item.question), weight: "700", color: C.primaryDeep },
        { text: item.answer, weight: "500" },
      ])
    );
  }

  // The footer of every page, with its number.
  sheet.pages.forEach((canvas, i) => {
    sheet.ctx = canvas.getContext("2d")!;
    sheet.ctx.textBaseline = "top";
    sheet.put(t("report.footerLine", { name: info.name || "", date: info.dateText }), M, H - Math.round(11 * MM), { size: 17, weight: "500", color: C.muted, width: CW - 40 * MM });
    sheet.put(`${i + 1} / ${sheet.pages.length}`, M + CW, H - Math.round(11 * MM), { size: 17, weight: "500", color: C.muted, width: 40 * MM, align: "right" });
  });
  return sheet.pages;
}

// --- a PDF with one full-page JPEG on each page ---

function bytes(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i) & 0xff;
  return out;
}

function fromDataUrl(url: string): Uint8Array {
  const binary = atob(url.slice(url.indexOf(",") + 1));
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

export function jpegPdf(jpegs: Uint8Array[], pixelWidth: number, pixelHeight: number): Uint8Array {
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (chunk: Uint8Array | string) => {
    const data = typeof chunk === "string" ? bytes(chunk) : chunk;
    chunks.push(data);
    length += data.length;
  };
  const object = (id: number, body: (Uint8Array | string)[]) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    body.forEach(push);
    push("\nendobj\n");
  };
  const count = jpegs.length;
  push("%PDF-1.4\n");
  object(1, ["<< /Type /Catalog /Pages 2 0 R >>"]);
  object(2, [`<< /Type /Pages /Count ${count} /Kids [${jpegs.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`]);
  jpegs.forEach((jpeg, i) => {
    const page = 3 + i * 3;
    const content = `q 595.28 0 0 841.89 0 0 cm /Im0 Do Q`;
    object(page, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${page + 2} 0 R >> >> /Contents ${page + 1} 0 R >>`]);
    object(page + 1, [`<< /Length ${content.length} >>\nstream\n${content}\nendstream`]);
    object(page + 2, [`<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, "\nendstream"]);
  });
  const xref = length;
  const total = 3 + count * 3;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let id = 1; id < total; id++) push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(length);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

export function canMakeReportPdf(): boolean {
  return typeof document !== "undefined" && typeof document.createElement === "function" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function";
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

// The Lango wordmark and Tommy, from the page's own site (public/assets/report/). A picture that does
// not load is just left out; the report still makes.
export async function loadReportImages(base = "", adult = false): Promise<ReportImages> {
  const root = base.replace(/\/+$/, "");
  const [wordmark, tommy] = await Promise.all([loadImage(`${root}/assets/report/lango-wordmark.png`), loadImage(root + (adult ? Autoclass.castArt("tommy", "suit") : "/assets/report/tommy.png"))]);
  return { wordmark, tommy };
}

// The report as a PDF file, for the download below and for sending it by WhatsApp (ReportCard).
export async function makeReportPdf(data: ClassReportData, info: ReportInfo): Promise<Blob> {
  const images = info.images || (await loadReportImages("", info.adult));
  const pages = drawReport(data, { ...info, images });
  const pdf = jpegPdf(pages.map((canvas) => fromDataUrl(canvas.toDataURL("image/jpeg", 0.92))), W, H);
  return new Blob([pdf as BlobPart], { type: "application/pdf" });
}

export async function downloadReportPdf(data: ClassReportData, info: ReportInfo): Promise<void> {
  const url = URL.createObjectURL(await makeReportPdf(data, info));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${info.t("report.fileName")}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
