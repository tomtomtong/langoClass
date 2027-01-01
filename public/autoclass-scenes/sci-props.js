import { KIT, who } from "./hanzi-kai.js";
import { words, loop } from "./hanzi-p1-props.js";
import { PURPLE, BLUE, PINK, GREEN, GOLD, plain } from "./run-trivia-props.js";
import { stage, g, at } from "./ai-scam-props.js";
import { TURNS, CHOICES } from "./sci-data.js";
// Shared by the five science lessons as animated stories (sci-1.js to sci-5.js). Each lesson comes in Japanese, in English and in
// Japanese teaching English, so the drawings hold no words, only numbers and signs. Only the time a line takes differs: a story page is
// drawn once and made for both tongues (sci1-s1-ja, sci1-s1-en), with the lengths of its lines from sci-data.js.
const { INK, paper } = KIT;
export const SKY = ["#8fd3f2", "#eaf7ff"], WOOD = "#8a5a34";

// The cast is drawn under the English names; the pages call them by the name the class sees.
const NAMES = { jessica: ["ジェシカ"], ryan: ["ライアン"], dan: ["ダン"], chris: ["クリス"], tommy: ["uncle tommy", "トミーおじさん"], "波波": ["bobo", "ポポ"] };
const named = (p, svg) => Object.entries(NAMES).reduce((s, [id, more]) => s.replaceAll(`<defs><pattern id="${p}-pose-${id}"`, `<defs>${more.map((n) => `<pattern id="${p}-pose-${n}" width="1" height="1"/>`).join("")}<pattern id="${p}-pose-${id}"`), svg);
export const pic = (draw, act, o) => { const make = stage(draw, act, o); return (p, t) => { const d = make(p, t); return { ...d, svg: named(p, d.svg) }; }; };
// A story page: `act(m, T)` gets the time each of its six lines starts, and T[6], when the talking is over.
export const tale = (name, draw, act) => Object.fromEntries(["ja", "en"].map((lang) => [`${name}-${lang}`, (p, t) => { let s = 0; const T = [0, ...(TURNS[`${name}-${lang}`] || [3, 3, 3, 3, 3, 3]).map((d) => (s += d))].map((x) => x + t.go); return pic(draw, (m) => act(m, T))(p, t); }]));
// A teaching card (800 x 600, no words on it).
export const cardPic = (draw, act) => pic((p, m) => `${plain(p)}${draw(p, m)}`, act, { w: 800, h: 600 });
// A quiz: the left half is `draw`, the card on the right shows each answer in turn and settles on the one the class is told.
// `opts` are all the answers any language uses, drawn round (0, 0) in about 260 x 260; CHOICES says which belong to this one.
export const quizPic = (name, draw, opts, act = () => {}) => Object.fromEntries(["ja", "en", "je"].map((lang) => { const key = `${name}-${lang}`, used = CHOICES[key] || {}, ids = [...new Set(Object.values(used))]; return [key, (p, t) => ({
  ...pic((p2, m) => `${plain(p2)}${draw(p2, m)}${paper(p2, `<rect x="410" y="120" width="354" height="390" rx="28" fill="#ffffff"/>`)}${ids.map((i, k) => g(p2, `o${i}`, at(587, 315, 1.1, opts[i](p2, `o${i}x`)), k > 0)).join("")}${ids.map((_, k) => `<circle cx="${587 + (k - (ids.length - 1) / 2) * 34}" cy="548" r="9" fill="${[PINK, BLUE, GREEN, PURPLE][k]}"/>`).join("")}`,
    (m) => { act(m); m.every(m.g + 1.2, 1.7, (a, k) => { m.to(`o${ids[k % ids.length]}`, "opacity: 0, duration: 0.2", a); m.on(`o${ids[(k + 1) % ids.length]}`, a, 0.2); }, 40); }, { w: 800, h: 600 })(p, t),
  choices: Object.fromEntries(Object.entries(used).map(([text, i]) => [text, `${p}-o${i}`])) })]; }));
export const qmark = (p, x, y, size = 110, color = PINK, key = "qm") => g(p, key, words(x, y, size, "？", color));
export const kid = (p, name, x, y, h, pose = 0, flip = false) => who(p, name, x, y, h, flip, pose);

// ---- Small things -------------------------------------------------------------------------------------------------------------------
export const heart = (p, key, x, y, s = 1, hidden = true, c = PINK) => g(p, key, at(x, y, s, `<path d="M0 34 C-62 -6 -40 -52 0 -22 C40 -52 62 -6 0 34Z" fill="${c}" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>`), hidden);
export const zzz = (p, x, y, s = 1, key = "z") => at(x, y, s, [0, 1, 2].map((i) => `<path id="${p}-${key}${i}" d="M${i * 26} ${-i * 30} h${18 + i * 6} l${-18 - i * 6} ${20 + i * 6} h${18 + i * 6}" stroke="#ffffff" stroke-width="${6 + i}" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="0"/>`).join(""));
export const sleepFx = (m, key, a, n = 20) => m.every(a, 2.6, (b) => [0, 1, 2].forEach((i) => { m.from(`${key}${i}`, "opacity: 0, y: 14", "opacity: 1, y: -6, duration: 0.7", b + i * 0.35); m.to(`${key}${i}`, "opacity: 0, y: -24, duration: 0.6", b + 1.5 + i * 0.2); }), n);
export const note = (c = PURPLE) => `<path d="M-14 30 V-34 L30 -46 V18" stroke="${c}" stroke-width="9" fill="none" stroke-linejoin="round"/><ellipse cx="-26" cy="32" rx="15" ry="11" fill="${c}"/><ellipse cx="18" cy="20" rx="15" ry="11" fill="${c}"/>`;
export const spark = (p, key, x, y, r, c = GOLD, hidden = true) => g(p, key, `<path d="M${Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12, d = i % 2 ? r * 0.62 : r; return `${Math.round(x + Math.cos(a) * d)} ${Math.round(y + Math.sin(a) * d)}`; }).join(" L")}Z" fill="${c}" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>`, hidden);
export const arrowTo = (c = BLUE, len = 120) => `<path d="M${-len / 2} 0 H${len / 2 - 8} M${len / 2 - 36} -30 L${len / 2} 0 L${len / 2 - 36} 30" stroke="${c}" stroke-width="17" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
export const iconPic = (draw, act) => (p, t) => pic((q, m) => draw(q, m), act, { w: 240, h: 184 })(p, t);
export { loop };
