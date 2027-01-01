import { sprite, pose } from "./story-poses.js";
import { BOOK_A } from "./ai-scam.js";
import { KAI } from "./hanzi-kai-strokes.js";
// The card kit of the primary Chinese character course (「小學 3000 字課程系列」, lessons/hanzi-p1-*.json). A lesson's
// character cards are made from data: name the character and the card writes it, takes it apart or puts it in a word.
//   strokeCard("天", …)        a paper square writes the character stroke by stroke, numbered, a cast member beside it
//   joinCard("他", "也", …)    亻 (or another first half) and the rest slide together into the character
//   wordCard("大人", …)        the word on two paper squares over a picture
//   orderQuiz("大", …)         a pale character with question marks where a stroke could start
//   blankQuiz("我", "喺香港", …) a sentence with a gap; the choices take turns over it
// The characters are drawn in Kai style (hanzi-kai-strokes.js, animCJK, Arphic Public License), the hand-writing form
// taught in primary schools, never in the screen's own font. Live player only.
export const KIT = BOOK_A;
const { INK, CREAM, FONT, r2, yoyos, ink, drawOn, paper, emotes, q, breathe, hop, emote, pop, fade, bubble, pill, pillIn, burst, shell, start } = BOOK_A;

export const PINK = "#e0577f", BLUE = "#2f7fc4";
export const TW = 800, TH = 600;
const LOOP = 8; // seconds between replays of a card's action
export const loops = (t, from, every = LOOP) => Math.max(0, Math.min(8, Math.floor((t.leave - from) / every)));

// A cast member in the paper look with a pose strip, the feet at (x, y), h tall.
export function who(p, name, x, y, h, flip = false, initial = 0, extra = null) {
  const actor = name.startsWith("tommy") ? "tommy" : name;
  const id = q(p, name).slice(1);
  return `<g transform="translate(${x} ${y})"><g id="${id}">${paper(p, sprite(p, actor, h, flip, initial, extra))}${emotes(id, h)}</g></g>`;
}

// ---- Characters --------------------------------------------------------------------------------------------------
export const strokeCount = (ch) => KAI[ch].s.length;
const all = (ch) => KAI[ch].s.map((_, k) => k);
// The box of a character `s` wide with its top left at (x, y): the outlines are 1024 wide, y up.
const box = (x, y, s) => `translate(${r2(x)} ${r2(y)}) scale(${+(s / 1024).toFixed(4)}) translate(0 900) scale(1 -1)`;
// Where a stroke starts, on the card.
export function strokeStart(ch, k, x, y, s) {
  const [mx, my] = KAI[ch].m[k][0];
  return [r2(x + (mx / 1024) * s), r2(y + ((900 - my) / 1024) * s)];
}
// The finished character (or the strokes in `idx`), each stroke `id-f<k>`.
export const kai = (id, ch, x, y, s, { color = INK, idx = all(ch), hidden = false } = {}) =>
  `<g id="${id}"${hidden ? ' opacity="0"' : ""}><g transform="${box(x, y, s)}">${idx.map((k) => `<path id="${id}-f${k}" d="${KAI[ch].s[k]}" fill="${typeof color === "function" ? color(k) : color}"/>`).join("")}</g></g>`;

// The same character, ready to be written: each stroke's outline is a window, and a thick line runs along the
// stroke's middle behind it. `ghost` shows the whole character pale underneath.
const lineLength = (m) => m.slice(1).reduce((n, [x, y], i) => n + Math.hypot(x - m[i][0], y - m[i][1]), 0);
const PEN = 190;
export function kaiPen(id, ch, x, y, s, { color = INK, ghost = "", idx = all(ch) } = {}) {
  const T = box(x, y, s), { s: outline, m } = KAI[ch];
  return `<g id="${id}">${ghost ? `<g transform="${T}">${idx.map((k) => `<path d="${outline[k]}" fill="${ghost}"/>`).join("")}</g>` : ""}
    <defs>${idx.map((k) => `<clipPath id="${id}-c${k}"><path d="${outline[k]}"/></clipPath>`).join("")}</defs>
    <g transform="${T}">${idx.map((k) => {
      const len = Math.ceil(lineLength(m[k])) + 20;
      return `<g clip-path="url(#${id}-c${k})"><path id="${id}-s${k}" opacity="0" d="M${m[k].map((a) => a.join(" ")).join(" L")}" fill="none" stroke="${color}" stroke-width="${PEN}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${len} ${len + 400}" stroke-dashoffset="${len}"/></g>`;
    }).join("")}</g></g>`;
}
// Write strokes `idx` one after another from `at`, `per` seconds each with a short lift between; returns the end.
export const GAP = 0.2;
export function writeKai(L, id, ch, at, per = 0.6, idx = all(ch)) {
  idx.forEach((k, i) => {
    const s = r2(at + i * (per + GAP)), len = Math.ceil(lineLength(KAI[ch].m[k])) + 20;
    L.push(`      tl.set("#${id}-s${k}", { opacity: 1 }, ${s});`);
    L.push(`      tl.fromTo("#${id}-s${k}", { attr: { "stroke-dashoffset": ${len} } }, { attr: { "stroke-dashoffset": 0 }, duration: ${r2(per)}, ease: "power1.inOut", immediateRender: false }, ${s});`);
  });
  return at + idx.length * (per + GAP);
}
export const wipeKai = (L, id, ch, at, idx = all(ch)) => L.push(`      tl.to("${idx.map((k) => `#${id}-s${k}`).join(", ")}", { opacity: 0, duration: 0.3 }, ${r2(at)});`);

// ---- Paper pieces ------------------------------------------------------------------------------------------------
// A writing square (田字格) at (x, y), s wide.
export const square = (x, y, s) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="10" ${ink("#ffffff")}/>
  <path d="M${x + s / 2} ${y + 8} L${x + s / 2} ${y + s - 8} M${x + 8} ${y + s / 2} L${x + s - 8} ${y + s / 2}" stroke="#f2a7b8" stroke-width="3" stroke-dasharray="9 8"/>`;
const badge = (id, x, y, n, fill) =>
  `<g id="${id}" opacity="0"><circle cx="${x}" cy="${y}" r="17" fill="${fill}" stroke="#fff" stroke-width="3"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" ${FONT} fill="#fff">${n}</text></g>`;
// The teach card's background (800 x 600): warm paper, torn blobs at the edges; the player lays the big word top left.
export const desk = (p) =>
  `<g id="${p}-bg"><rect x="-40" y="-40" width="${TW + 80}" height="${TH + 80}" fill="#F3EBDD"/><rect x="-40" y="-40" width="${TW + 80}" height="${TH + 80}" filter="url(#${p}-pageGrain)"/></g>
  <g filter="url(#${p}-paperF)"><path d="M-30 500 Q30 450 80 490 Q120 540 80 640 L-30 640Z" fill="#F57FA8"/><path d="M830 60 Q760 40 745 100 Q740 160 830 170Z" fill="#C294FF"/><path d="M830 400 Q775 395 768 450 Q770 505 830 512Z" fill="#54ADF4"/></g>`;
export const say = (p, x, y, w, tx, text, size = 32) => bubble(p, `${p}-say`, x, y, w, size + 40, tx, `<text x="${x + w / 2}" y="${y + size + 13}" text-anchor="middle" font-size="${size}" ${FONT} fill="${INK}">${text}</text>`);
export const qmark = (id, x, y, r = 30, fill = "#F57FA8") => `<g id="${id}" opacity="0"><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="#fff" stroke-width="4"/><text x="${x}" y="${r2(y + r * 0.42)}" text-anchor="middle" font-size="${r2(r * 1.3)}" ${FONT} fill="#fff">?</text></g>`;
// Things that take turns popping until the card leaves.
export function turns(L, ids, at, t, step = 1) {
  const n = Math.max(1, Math.floor((t.leave - at) / (step * ids.length)));
  for (let k = 0; k < Math.min(n, 30); k++) ids.forEach((id, i) => {
    const s = at + (k * ids.length + i) * step;
    L.push(`      tl.fromTo("#${id}", { opacity: 0, scale: 0.4, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2)", immediateRender: false }, ${r2(s)});`);
    L.push(`      tl.to("#${id}", { opacity: 0, scale: 0.8, duration: 0.25 }, ${r2(s + step - 0.25)});`);
  });
}
const thinker = (L, p, name, t, a, b) => { for (let s = t.go, k = 0; s < t.leave && k < 20; s += 2.4, k++) pose(L, p, name, s, k % 2 ? b : a); };

// ---- Cards -------------------------------------------------------------------------------------------------------
// One character written stroke by stroke. `rule` is the pill under the square; `actor` stands beside it, writing in
// pose `busy` and ending in pose `done`; `props(p)` draws things behind the actor, `front(p)` in front, and `act(L, p, at)` moves them once
// the character is finished.
export function strokeCard(ch, { rule, color = "#54ADF4", speak = "", per = 0.7, actor = "jessica", busy = "write", idle = "ready", done = "show", props, front, act, reset }) {
  return (p, t) => {
    const { L, g } = start(t);
    const X = 60, Y = 92, S = 370, n = strokeCount(ch), used = [];
    const badges = KAI[ch].s.map((_, k) => {
      let [bx, by] = strokeStart(ch, k, X, Y, S);
      by -= 16; bx -= 12;
      while (used.some(([ux, uy]) => Math.hypot(ux - bx, uy - by) < 34)) bx += 36;
      used.push([bx, by]);
      return badge(`${p}-b${k}`, r2(bx), r2(by), k + 1, color);
    }).join("");
    const svg = shell(p, `${desk(p)}
      ${paper(p, square(X, Y, S))}
      ${kaiPen(`${p}-ch`, ch, X, Y, S, { ghost: "#ece4da" })}
      ${badges}
      ${props ? props(p) : ""}
      ${who(p, actor, 620, 580, 320)}
      ${front ? front(p) : ""}
      ${speak ? say(p, 490, 60, 260, 610, speak) : ""}
      ${pill(p, `${p}-pill`, X + S / 2, 525, rule, color, 38)}`, TW, TH);
    drawOn(L, p, t);
    breathe(L, q(p, actor), t.at, t);
    const once = (at, first) => {
      for (let k = 0; k < n; k++) {
        const s = at + k * (per + GAP);
        pop(L, `#${p}-b${k}`, s);
        pose(L, p, actor, s, busy);
        pose(L, p, actor, s + per, idle);
      }
      const end = writeKai(L, `${p}-ch`, ch, at, per);
      pose(L, p, actor, end + 0.05, done);
      hop(L, q(p, actor), end + 0.05, 20, 1);
      if (act) act(L, p, end + 0.2);
      if (first) {
        pillIn(L, `#${p}-pill`, end + 0.2);
        if (speak) pop(L, `#${p}-say`, end + 0.5);
        emote(L, q(p, actor), "love", end + 0.4, end + 2.2);
      }
    };
    const every = n * (per + GAP) + 5;
    once(g + 0.2, true);
    for (let k = 0, at = g + 0.2 + every; k < loops(t, at, every); k++, at += every) {
      wipeKai(L, `${p}-ch`, ch, at - 0.7);
      L.push(`      tl.to("${KAI[ch].s.map((_, j) => `#${p}-b${j}`).join(", ")}", { opacity: 0, duration: 0.25 }, ${r2(at - 0.7)});`);
      if (reset) reset(L, p, at - 0.7);
      pose(L, p, actor, at - 0.35, idle);
      once(at, false);
    }
    return { svg, lines: L.join("\n") };
  };
}

// 亻 and the other half slide together. `rest` is the other half's name for the pill; `split` is how many of the
// character's own strokes belong to 亻. The halves are those strokes, so each half has the shape it has inside the
// character. Another first half has its name in `left`; `tall` puts the halves one above the other (日 over 生), and
// `tone` colours the rest (one colour, or a function of the stroke), and
// `rule` replaces the pill's words when a half has no name of its own. `picture(p)` draws the meaning at the right, `act(L, p, at)` moves it when the character is whole.
export function joinCard(ch, rest, { left: first = "亻", split = 2, tall = false, tone = BLUE, rule = `${first} + ${rest} = ${ch}`, speak = "", picture, act, poses = [] }) {
  const A = tall ? { x: 8, y: -34, rotation: -5 } : { x: -46, y: -14, rotation: -7 }, B = tall ? { x: -6, y: 34, rotation: 4 } : { x: 44, y: 16, rotation: 6 };
  const off = (o) => `x: ${o.x}, y: ${o.y}, rotation: ${o.rotation}`;
  return (p, t) => {
    const { L, g } = start(t);
    const X = 60, Y = 92, S = 370, left = all(ch).slice(0, split), right = all(ch).slice(split);
    const svg = shell(p, `${desk(p)}
      ${paper(p, square(X, Y, S))}
      ${kai(`${p}-l`, ch, X, Y, S, { idx: left, color: PINK })}
      ${kai(`${p}-r`, ch, X, Y, S, { idx: right, color: tone })}
      ${picture(p)}
      ${speak ? say(p, 470, 60, 290, 610, speak) : ""}
      ${pill(p, `${p}-pill`, X + S / 2, 525, rule, "#8a6bd1", 38)}
      ${burst(p, L, "bz", X + S / 2, Y + S / 2, g + 2.35, 7, 200)}`, TW, TH);
    drawOn(L, p, t);
    L.push(`      tl.set("#${p}-l", { ${off(A)}, svgOrigin: "${tall ? X + S / 2 : X + 60} ${tall ? Y + 80 : Y + S / 2}" }, ${t.at});`);
    L.push(`      tl.set("#${p}-r", { ${off(B)}, svgOrigin: "${tall ? X + S / 2 : X + S - 90} ${tall ? Y + S - 80 : Y + S / 2}" }, ${t.at});`);
    const once = (at, first) => {
      // each half says "here I am", then they slide together with a little bump
      L.push(`      tl.to("#${p}-l", { y: ${A.y - 16}, duration: 0.25, yoyo: true, repeat: 1, ease: "power2.out" }, ${r2(at)});`);
      L.push(`      tl.to("#${p}-r", { y: ${B.y - 16}, duration: 0.25, yoyo: true, repeat: 1, ease: "power2.out" }, ${r2(at + 0.6)});`);
      L.push(`      tl.to("#${p}-l, #${p}-r", { x: 0, y: 0, rotation: 0, duration: 0.7, ease: "back.in(1.4)" }, ${r2(at + 1.4)});`);
      L.push(`      tl.fromTo("#${p}-l, #${p}-r", { scale: 1 }, { scale: 1.06, svgOrigin: "${X + S / 2} ${Y + S / 2}", duration: 0.14, yoyo: true, repeat: 1, immediateRender: false }, ${r2(at + 2.12)});`);
      if (first) pillIn(L, `#${p}-pill`, at + 2.5);
      if (first && speak) pop(L, `#${p}-say`, at + 2.9);
      if (act) act(L, p, at + 2.6);
      poses.forEach(([name, dt, action]) => pose(L, p, name, at + dt, action));
    };
    once(g + 0.2, true);
    for (let k = 0, at = g + 0.2 + LOOP; k < loops(t, at); k++, at += LOOP) {
      L.push(`      tl.to("#${p}-l", { ${off(A)}, duration: 0.4, ease: "power1.out" }, ${r2(at - 0.6)});`);
      L.push(`      tl.to("#${p}-r", { ${off(B)}, duration: 0.4, ease: "power1.out" }, ${r2(at - 0.6)});`);
      once(at, false);
    }
    return { svg, lines: L.join("\n") };
  };
}

// A word on two paper squares across the top right, the picture below. `mine` marks the characters learnt today.
export function wordCard(word, { mine = [...word], color = PINK, picture, act, poses = [], every = 6 }) {
  return (p, t) => {
    const { L, g } = start(t);
    const S = 190, chars = [...word], X0 = TW / 2 - (chars.length * (S + 16) - 16) / 2;
    const svg = shell(p, `${desk(p)}
      ${chars.map((c, i) => `<g id="${p}-w${i}" opacity="0">${paper(p, square(X0 + i * (S + 16), 30, S))}
        ${kai(`${p}-g${i}`, c, X0 + i * (S + 16), 30, S, { color: mine.includes(c) ? color : INK })}</g>`).join("")}
      ${picture(p)}`, TW, TH);
    drawOn(L, p, t);
    chars.forEach((_, i) => pop(L, `#${p}-w${i}`, g + 0.1 + i * 0.45));
    const once = (at) => {
      chars.forEach((_, i) => L.push(`      tl.to("#${p}-w${i}", { y: -12, duration: 0.2, yoyo: true, repeat: 1, ease: "power2.out" }, ${r2(at + 0.9 + i * 0.35)});`));
      if (act) act(L, p, at + 1);
      poses.forEach(([name, dt, action]) => pose(L, p, name, at + dt, action));
    };
    once(g);
    for (let k = 0, at = g + every; k < loops(t, at, every); k++, at += every) once(at);
    return { svg, lines: L.join("\n") };
  };
}

// Which stroke comes first? A pale character with a question mark where each of its strokes starts.
export function orderQuiz(ch, { actor = "jessica", poses = ["think", "ready"], idx = all(ch) } = {}) {
  return (p, t) => {
    const { L, g } = start(t);
    const X = 130, Y = 70, S = 390;
    const marks = [];
    idx.forEach((k) => {
      let [mx, my] = strokeStart(ch, k, X, Y, S);
      if (marks.some(([a, b]) => Math.hypot(a - mx, b - my) < 64)) { mx += 44; my += 44; }
      marks.push([mx, my]);
    });
    const svg = shell(p, `${desk(p)}
      ${paper(p, square(X, Y, S))}
      ${kai(`${p}-gh`, ch, X, Y, S, { color: "#d9ccbb" })}
      ${marks.map(([mx, my], i) => qmark(`${p}-q${i}`, r2(mx), r2(my), 28, ["#F57FA8", "#54ADF4", "#F9B545", "#C294FF"][i % 4])).join("")}
      ${who(p, actor, 645, 590, 260, true)}`, TW, TH);
    drawOn(L, p, t);
    breathe(L, q(p, actor), t.at, t);
    thinker(L, p, actor, t, ...poses);
    emote(L, q(p, actor), "q", g + 0.3);
    turns(L, marks.map((_, i) => `${p}-q${i}`), g + 0.4, t, 0.9);
    return { svg, lines: L.join("\n") };
  };
}

// Which character fits the gap? The sentence on a paper strip, its gap a dashed square; the choices take turns over
// the gap, so the picture never says which one is right until the player sends the answer (autoclass-scene-frame.html).
export function blankQuiz(before, after, choices, { actor = "chris", poses = ["think", "look"], picture } = {}) {
  return (p, t) => {
    const { L, g } = start(t);
    const F = 60, G = 130, wide = (s) => r2([...s].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e80 ? 1 : 0.55), 0) * F), w1 = wide(before), w2 = wide(after), W = w1 + w2 + G + 90, x0 = r2((TW - 60 - W) / 2), gx = x0 + 35 + w1 + (w1 ? 10 : 0);
    const text = (x, s) => `<text x="${x}" y="252" font-size="${F}" ${FONT} fill="${INK}">${s}</text>`;
    const svg = shell(p, `${desk(p)}
      ${paper(p, `<rect x="${x0}" y="150" width="${W}" height="164" rx="26" fill="${CREAM}"/>`)}
      ${before ? text(x0 + 35, before) : ""}${after ? text(gx + G + 10, after) : ""}
      <rect id="${p}-gap" x="${gx}" y="${167}" width="${G}" height="${G}" rx="14" fill="#ffffff" stroke="#8a6bd1" stroke-width="6" stroke-dasharray="14 10"/>
      ${choices.map((c, i) => kai(`${p}-o${i}`, c, gx + 8, 175, G - 16, { color: ["#c65b84", "#2f7fc4", "#c07a12"][i], hidden: true })).join("")}
      ${picture ? picture(p) : ""}
      ${who(p, actor, 640, 592, 250, true)}`, TW, TH);
    drawOn(L, p, t);
    breathe(L, q(p, actor), t.at, t);
    thinker(L, p, actor, t, ...poses);
    emote(L, q(p, actor), "q", g + 0.3);
    L.push(`      tl.to("#${p}-gap", { attr: { "stroke-dashoffset": -48 }, duration: 1.4, ease: "none", repeat: ${Math.max(1, Math.ceil((t.leave - g) / 1.4))} }, ${r2(g)});`);
    turns(L, choices.map((_, i) => `${p}-o${i}`), g + 0.4, t, 1.3);
    return { svg, lines: L.join("\n"), choices: Object.fromEntries(choices.map((c, i) => [c, `${p}-o${i}`])) };
  };
}

// A small moving picture (240 x 180) for the opening tiles and the closing rows.
export function iconOf(draw, move) {
  return (p, t) => {
    const L = [];
    L.push(`      tl.set("#${p}-scene .ink", { attr: { "fill-opacity": (i, el) => el.getAttribute("data-op") || 1 } }, ${r2(t.at)});`);
    L.push(`      tl.fromTo("#${p}-icon", { opacity: 0, scale: 0.4, svgOrigin: "120 170" }, { opacity: 1, scale: 1, svgOrigin: "120 170", duration: 0.5, ease: "back.out(1.7)" }, ${r2(t.at)});`);
    const svg = shell(p, `<g id="${p}-icon">${draw(p)}</g>`, 240, 180);
    move(L, p, t.at + 0.5, (period) => yoyos(Math.max(1, t.leave - t.at - 0.5), period), t);
    return { svg, lines: L.join("\n") };
  };
}
export { fade };
