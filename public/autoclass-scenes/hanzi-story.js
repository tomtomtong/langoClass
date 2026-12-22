import { sprite, pose } from "./story-poses.js";
// The story cards of 「Jessica 學寫字」 (the Chinese-writing storytelling lesson, lessons/hanzi-story-writing.json),
// in the Lango Book A look, drawn with the same kit as the AI scam course (ai-scam.js): the real cast as paper
// cut-outs, the Book A paper rooms, cream bubbles, colour pills, sparkles and confetti. Live player only.
//   hz-jessica-card    Jessica writes 十 on a card for her host family, the wrong way round; Ryan brags he is fastest
//   hz-stroke-order    three paper squares: 十, 人 and 日 write themselves stroke by stroke, numbered
//   hz-ryan-race       Ryan scribbles 日 fast and gets it wrong; Jessica writes it in order and gets it right
//   hz-xiu-tree        Dan leans on a tree: 人 and 木 slide together into 休
//   hz-ming-sun-moon   the sun and the moon slide together: 日 and 月 make 明
//   hz-jia-home        a roof comes down, a pig trots in under it: 家; Bobo cheers
//   hz-card-done       Jessica's finished card, 家 and 好, for everyone; confetti
// and the lesson's teaching cards (teach pairs and poll explanations), in place of emoji:
//   hz-t-heng-shu, hz-t-pie-na, hz-t-top-down, hz-t-left-right, hz-t-middle, hz-t-close
//                      one paper square writes 十 / 人 / 三 / 好 / 小 / 日 in order, numbered, with its rule; Jessica writes
//   hz-t-ming, hz-t-xiu, hz-t-kan, hz-t-jia, hz-t-zi, hz-t-xue
//                      pictures (sun and moon, a child and a tree, a hand and an eye, a roof and a pig, a roof and a
//                      baby, two hands, a roof and a baby) slide together into the character
//   hz-e-peng, hz-e-you, hz-e-wo, hz-e-xin
//                      the poll's four stories: two strings of shells, two right hands, an old saw-toothed weapon, a heart
//   hz-a-hello, hz-a-name
//                      the two questions to the class: the four friends wave hello; Jessica's name card with a favourite square
//   hz-q-heng, hz-q-pie, hz-q-close, hz-q-xiu, hz-q-jia, hz-q-hao
//                      the six quiz pictures: they only ask (a pale 十 / 人 / 日, a magnifying glass over 休, something
//                      wriggling under a cloth below a roof, 女 beside a box with a question mark); none shows the answer
// and small moving icons for the opening tiles and the closing rows: icon-hz-card, -write, -xiu, -ming, -close, -jia
import { BOOK_A } from "./ai-scam.js";

const { INK, CREAM, FONT, COLS, SKIN, r2, yoyos, ink, drawOn, room, page, paper, emotes, q, breathe, hop, tilt, lean, talk, shake,
  walkIn, emote, pop, fade, bob, bubble, pill, pillIn, burst, confetti, tick, redX, sparkle, heart, parrot, flap, shell, start } = BOOK_A;

function who(p, name, x, y, h, flip = false, initial = 0) {
  const actor = name.startsWith("tommy") ? "tommy" : name;
  const id = q(p, name).slice(1);
  return `<g transform="translate(${x} ${y})"><g id="${id}">${paper(p, sprite(p, actor, h, flip, initial))}${emotes(id, h)}</g></g>`;
}

// Lower the pencil with each stroke and lift it in the gap.
function pencil(L, p, at, strokes, duration) {
  for (let i = 0; i < strokes; i++) {
    const down = at + i * (duration + 0.15);
    pose(L, p, "jessica", down, "write");
    pose(L, p, "jessica", down + duration, "ready");
  }
}

const HAN = `font-family="'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif" font-weight="900"`;
// A big character glyph centred at (x, y).
const glyph = (id, x, y, size, ch, fill = INK, hidden = true) =>
  `<text id="${id}"${hidden ? ' opacity="0"' : ""} x="${x}" y="${r2(y + size * 0.36)}" text-anchor="middle" font-size="${size}" ${HAN} fill="${fill}">${ch}</text>`;

// How thick a character's strokes are (in its 100 box): a character of two halves, 好, writes thinner so each half
// keeps its shape.
const STROKE_W = { "好": 6.5 };
// Brush strokes, each drawn on in turn. A stroke is a path in a 100 x 100 box; the box is placed at (x, y), s wide.
const STROKES = {
  "十": ["M18 46 L82 46", "M50 12 L50 90"],
  "人": ["M52 14 Q50 52 16 86", "M46 46 Q62 72 86 86"],
  "日": ["M26 14 L26 88", "M26 14 L74 14 L74 88", "M26 50 L74 50", "M26 88 L74 88"],
  "三": ["M28 22 L72 22", "M34 50 L66 50", "M14 82 L86 82"],
  // 女 in the left half: 撇點 (down-left to a clear turn below the 橫, then down-right), 撇 from upper right to lower
  // left, then the rising 橫 across both; 子 in the right.
  "好": ["M26 8 Q20 33 11 60 Q29 74 43 92", "M38 31 Q34 66 5 93", "M2 47 L47 41", "M58 15 L89 15 L73 33", "M73.5 33 L73.5 85 Q73.5 93 64 89", "M54 54 L95 52"],
  "小": ["M50 12 L50 84 Q50 92 41 88", "M30 40 L19 66", "M70 40 L82 64"],
};
function strokes(id, ch, x, y, s, color = INK, order = null) {
  const list = STROKES[ch], idx = order || list.map((_, i) => i);
  return `<g id="${id}" transform="translate(${x} ${y}) scale(${r2(s / 100)})">${idx.map((k) =>
    `<path id="${id}-s${k}" d="${list[k]}" fill="none" stroke="${color}" stroke-width="${STROKE_W[ch] || 11}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="200 200" stroke-dashoffset="200"/>`).join("")}</g>`;
}
// Draw the strokes of `id` on in the given order, `per` seconds each, from `at`; returns the time it ends.
function write(L, id, n, at, per = 0.55, order = null) {
  const idx = order || [...Array(n).keys()];
  idx.forEach((k, i) => L.push(`      tl.to("#${id}-s${k}", { attr: { "stroke-dashoffset": 0 }, duration: ${r2(per)}, ease: "power1.inOut" }, ${r2(at + i * (per + 0.15))});`));
  return at + idx.length * (per + 0.15);
}
// A small numbered badge for a stroke.
const badge = (id, x, y, n, fill = "#F57FA8") =>
  `<g id="${id}" opacity="0"><circle cx="${x}" cy="${y}" r="17" fill="${fill}" stroke="#fff" stroke-width="3"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" ${FONT} fill="#fff">${n}</text></g>`;
// A paper writing square (田字格) at (x, y), s wide, with its dashed guide lines.
const square = (x, y, s) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="10" ${ink("#ffffff")}/>
  <path d="M${x + s / 2} ${y + 8} L${x + s / 2} ${y + s - 8} M${x + 8} ${y + s / 2} L${x + s - 8} ${y + s / 2}" stroke="#f2a7b8" stroke-width="3" stroke-dasharray="9 8"/>`;
// A greeting card (cream paper with a pink edge) at (x, y), w x h.
const card = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" ${ink("#F57FA8")}/><rect x="${x + 12}" y="${y + 12}" width="${w - 24}" height="${h - 24}" rx="12" ${ink(CREAM)}/>`;

// Paper props.
const tree = (id, x, y) => `<g id="${id}"><rect x="${x - 24}" y="${y - 220}" width="48" height="220" rx="10" ${ink("#9a6a44")}/>
  <circle cx="${x - 62}" cy="${y - 230}" r="66" ${ink("#5aa84e")}/><circle cx="${x + 58}" cy="${y - 236}" r="70" ${ink("#6bbf59")}/><circle cx="${x}" cy="${y - 290}" r="76" ${ink("#7fcc66")}/></g>`;
const sun = (id, x, y, r = 58) => `<g id="${id}"><g transform="translate(${x} ${y})"><g id="${id}-rays">${[...Array(8).keys()].map((i) =>
  `<rect x="-8" y="${-r - 34}" width="16" height="28" rx="8" fill="#F9B545" transform="rotate(${i * 45})"/>`).join("")}</g><circle r="${r}" fill="#ffcf4a"/><circle cx="-18" cy="-8" r="6" fill="${INK}"/><circle cx="18" cy="-8" r="6" fill="${INK}"/><path d="M-16 14 Q0 28 16 14" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></g></g>`;
const moon = (id, x, y, r = 78) => `<g id="${id}"><path d="M${x + 10} ${y - r} A${r} ${r} 0 1 0 ${x + 10} ${y + r} A${r2(r * 0.42)} ${r} 0 0 1 ${x + 10} ${y - r}Z" fill="#ffe08a"/><circle cx="${x - 30}" cy="${y - 8}" r="5" fill="${INK}"/><path d="M${x - 42} ${y + 16} Q${x - 34} ${y + 24} ${x - 26} ${y + 16}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g>`;
const roof = (id, x, y) => `<g id="${id}"><path d="M${x - 150} ${y + 40} L${x} ${y - 70} L${x + 150} ${y + 40}Z" fill="#e0393e"/><rect x="${x - 120}" y="${y + 30}" width="240" height="22" rx="8" fill="#b52c33"/><rect x="${x - 12}" y="${y - 96}" width="24" height="34" rx="6" fill="#b52c33"/></g>`;
function pig(id, x, y, s = 1) {
  const P = "#F7A8C0", D = "#e57d9c";
  return `<g id="${id}"><g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-46" y="20" width="18" height="34" rx="8" fill="${D}"/><rect x="-14" y="22" width="18" height="34" rx="8" fill="${D}"/><rect x="16" y="22" width="18" height="34" rx="8" fill="${D}"/><rect x="40" y="20" width="18" height="34" rx="8" fill="${D}"/>
    <path d="M68 -6 Q86 -18 80 -2 Q74 10 88 6" fill="none" stroke="${D}" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="6" cy="0" rx="70" ry="46" fill="${P}"/>
    <path d="M-70 -46 L-58 -76 L-44 -50Z M-36 -52 L-24 -80 L-12 -54Z" fill="${D}"/>
    <circle cx="-52" cy="-20" r="36" fill="${P}"/><ellipse cx="-80" cy="-12" rx="16" ry="12" fill="${D}"/>
    <circle cx="-84" cy="-13" r="3" fill="${INK}"/><circle cx="-76" cy="-13" r="3" fill="${INK}"/><circle cx="-52" cy="-32" r="5" fill="${INK}"/></g></g>`;
}
const zzz = (id, x, y) => `<g id="${id}" opacity="0"><text x="${x}" y="${y}" font-size="34" ${FONT} fill="#54ADF4">Z</text><text x="${x + 26}" y="${y - 30}" font-size="26" ${FONT} fill="#54ADF4">z</text><text x="${x + 46}" y="${y - 54}" font-size="20" ${FONT} fill="#54ADF4">z</text></g>`;
// A cream glyph tile (paper square with a big character), centred at (x, y).
const tile = (p, id, x, y, s, ch, bg = CREAM, color = INK) => `<g id="${id}" opacity="0">${paper(p, `<rect x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" rx="${r2(s * 0.16)}" fill="${bg}"/>`)}${glyph(`${id}-g`, x, y, r2(s * 0.7), ch, color, false)}</g>`;

// ---------------------------------------------------------------------------------------------------------------
function jessicaCardScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${room(p, "classroom")}
    ${who(p, "jessica", 300, 505, 290)}${who(p, "ryan", 930, 505, 300)}
    ${paper(p, card(470, 150, 300, 250))}
    ${strokes(`${p}-ten`, "十", 545, 190, 150, INK, [1, 0])}
    ${badge(`${p}-b1`, 620, 184, 1, "#e0393e")}${badge(`${p}-b2`, 556, 250, 2, "#e0393e")}
    ${bubble(p, `${p}-say`, 690, 40, 300, 74, 860, `<text x="840" y="89" text-anchor="middle" font-size="32" ${FONT} fill="${INK}">我寫得最快！</text>`)}
    ${pill(p, `${p}-pill`, 620, 450, "點寫先啱？", "#54ADF4")}`);
  pencil(L, p, g + 0.2, 2, 0.6);
  drawOn(L, p, t);
  breathe(L, q(p, "jessica"), t.at, t);
  breathe(L, q(p, "ryan"), t.at + 0.4, t, 1.6);
  // go: Jessica writes 十 down-stroke first (the wrong way), then wonders; Ryan brags
  const end = write(L, `${p}-ten`, 2, g + 0.2, 0.6, [1, 0]);
  pose(L, p, "jessica", end, "think");
  pop(L, `#${p}-b1`, g + 0.3);
  pop(L, `#${p}-b2`, g + 1.05);
  emote(L, q(p, "jessica"), "q", end + 0.1);
  tilt(L, q(p, "jessica"), end + 0.1, 4, 3);
  pop(L, `#${p}-say`, end + 0.9);
  hop(L, q(p, "ryan"), end + 0.9, 26, 2);
  pillIn(L, `#${p}-pill`, end + 2);
  return { svg, lines: L.join("\n") };
}

function strokeOrderScene(p, t) {
  const { L, g } = start(t);
  const X = [110, 370, 630], Y = 90, S = 220;
  const marks = [
    [[X[0] + 60, Y + 100], [X[0] + 110, Y + 28]],
    [[X[1] + 118, Y + 30], [X[1] + 128, Y + 114]],
    [[X[2] + 40, Y + 40], [X[2] + 120, Y + 20], [X[2] + 116, Y + 112], [X[2] + 116, Y + 194]],
  ];
  const svg = shell(p, `${page(p)}
    ${paper(p, square(X[0], Y, S) + square(X[1], Y, S) + square(X[2], Y, S))}
    ${strokes(`${p}-c0`, "十", X[0], Y, S)}${strokes(`${p}-c1`, "人", X[1], Y, S)}${strokes(`${p}-c2`, "日", X[2], Y, S)}
    ${marks.map((m, c) => m.map(([x, y], i) => badge(`${p}-b${c}${i}`, x, y, i + 1, c === 2 && i === 3 ? "#e0393e" : "#F57FA8")).join("")).join("")}
    ${pill(p, `${p}-p0`, X[0] + S / 2, 370, "先橫後豎", "#54ADF4", 30)}${pill(p, `${p}-p1`, X[1] + S / 2, 370, "先撇後捺", "#3FBFA5", 30)}${pill(p, `${p}-p2`, X[2] + S / 2, 370, "最後封口", "#e0393e", 30)}
    ${who(p, "tommyFinger", 985, 505, 300)}`);
  drawOn(L, p, t);
  breathe(L, q(p, "tommyFinger"), t.at, t, 1.6);
  // go: each character writes itself, stroke by stroke, with its number; then its rule
  let at = g + 0.2;
  [2, 2, 4].forEach((n, c) => {
    pose(L, p, "tommy", at, "teach");
    for (let i = 0; i < n; i++) pop(L, `#${p}-b${c}${i}`, at + i * 0.6);
    at = write(L, `${p}-c${c}`, n, at, 0.45);
    pillIn(L, `#${p}-p${c}`, at);
    pose(L, p, "tommy", at - 0.4, c === 2 ? "magic" : "present");
    talk(L, q(p, "tommyFinger"), at - 0.6, 0.8);
    at += 0.5;
  });
  L.push(`      tl.fromTo("#${p}-c2-s3", { attr: { stroke: "${INK}" } }, { attr: { stroke: "#e0393e" }, duration: 0.3, yoyo: true, repeat: 3, immediateRender: false }, ${r2(at - 0.3)});`);
  return { svg, lines: L.join("\n") };
}

function ryanRaceScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${room(p, "classroom")}
    ${who(p, "ryan", 170, 505, 300)}${who(p, "jessica", 930, 505, 290, true)}
    ${paper(p, square(330, 130, 200) + square(570, 130, 200))}
    <g id="${p}-mess"><path id="${p}-mess-s0" d="M375 160 L420 300 M380 165 Q470 150 480 190 L470 310 M372 230 Q430 250 500 215 M380 300 Q440 260 490 300" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round" stroke-dasharray="900 900" stroke-dashoffset="900"/></g>
    ${strokes(`${p}-neat`, "日", 590, 150, 160)}
    ${redX(`${p}-x`, 500, 140)}${tick(`${p}-ok`, 740, 140)}
    ${pill(p, `${p}-pill`, 550, 420, "跟筆順，又快又靚", "#3FBFA5", 34)}`);
  pose(L, p, "ryan", g, "rush");
  pose(L, p, "ryan", g + 0.98, "boast");
  pencil(L, p, g + 0.2, 4, 0.4);
  drawOn(L, p, t);
  breathe(L, q(p, "ryan"), t.at, t, 1.5);
  breathe(L, q(p, "jessica"), t.at + 0.3, t);
  // go: Ryan scribbles 日 in one rush; Jessica writes it in order; Ryan's is wrong, Jessica's is right
  shake(L, q(p, "ryan"), g, 13);
  L.push(`      tl.to("#${p}-mess-s0", { attr: { "stroke-dashoffset": 0 }, duration: 0.9, ease: "power1.in" }, ${r2(g)});`);
  const end = write(L, `${p}-neat`, 4, g + 0.2, 0.4);
  pose(L, p, "ryan", end + 0.25, "oops");
  pose(L, p, "jessica", end + 0.84, "show");
  pose(L, p, "ryan", end + 3.1, "approve");
  pop(L, `#${p}-x`, end + 0.2);
  emote(L, q(p, "ryan"), "sad", end + 0.3);
  lean(L, q(p, "ryan"), end + 0.3, -4);
  pop(L, `#${p}-ok`, end + 0.8);
  emote(L, q(p, "jessica"), "love", end + 0.9);
  hop(L, q(p, "jessica"), end + 0.9, 26, 2);
  pillIn(L, `#${p}-pill`, end + 1.8);
  L.push(`      tl.to("${q(p, "ryan")}", { rotation: 0, duration: 0.3 }, ${r2(end + 3)});`);
  emote(L, q(p, "ryan"), "wow", end + 3.1);
  return { svg, lines: L.join("\n") };
}

function xiuTreeScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${room(p, "park")}
    ${paper(p, tree(`${p}-tree`, 760, 505))}
    ${who(p, "dan", 640, 505, 250)}
    ${who(p, "jessica", 140, 510, 215, false, 2)}
    ${zzz(`${p}-z`, 690, 230)}
    ${tile(p, `${p}-ren`, 110, 130, 110, "人", "#DFF1FF")}${tile(p, `${p}-mu`, 530, 130, 110, "木", "#DFF5E4")}
    ${tile(p, `${p}-xiu`, 320, 140, 160, "休", "#FFE7B0")}
    ${pill(p, `${p}-pill`, 320, 290, "人 + 木 = 休", "#F9B545", 34, INK)}
    ${burst(p, L, "sp", 320, 140, g + 2.6, 7, 120)}`);
  breathe(L, q(p, "jessica"), t.at, t, 2);
  pose(L, p, "jessica", g + 3.6, "show");
  pose(L, p, "dan", g + 0.55, "rest");
  fade(L, `#${p}-z`, g + 4.1, 0);
  lean(L, q(p, "dan"), g + 4.1, 0);
  pose(L, p, "dan", g + 4.4, "stretch");
  drawOn(L, p, t);
  breathe(L, q(p, "dan"), t.at, t, 2);
  // go: Dan leans back on the tree and dozes; 人 and 木 come in and slide together into 休
  lean(L, q(p, "dan"), g, 7);
  fade(L, `#${p}-z`, g + 0.6);
  bob(L, `#${p}-z`, g + 0.6, t, -10, 1.2);
  pop(L, `#${p}-ren`, g + 0.4);
  pop(L, `#${p}-mu`, g + 0.9);
  L.push(`      tl.to("#${p}-ren", { x: 210, duration: 0.8, ease: "power2.in" }, ${r2(g + 1.8)});`);
  L.push(`      tl.to("#${p}-mu", { x: -210, duration: 0.8, ease: "power2.in" }, ${r2(g + 1.8)});`);
  L.push(`      tl.to("#${p}-ren, #${p}-mu", { opacity: 0, duration: 0.2 }, ${r2(g + 2.5)});`);
  pop(L, `#${p}-xiu`, g + 2.55);
  pillIn(L, `#${p}-pill`, g + 3.2);
  emote(L, q(p, "dan"), "love", g + 3.6);
  return { svg, lines: L.join("\n") };
}

function mingSunMoonScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${page(p)}
    ${who(p, "chris", 120, 505, 230)}${who(p, "jessica", 985, 505, 230, true)}
    <g id="${p}-left">${paper(p, sun(`${p}-sun`, 330, 190))}${glyph(`${p}-ri`, 330, 345, 90, "日", INK, false)}</g>
    <g id="${p}-right">${paper(p, moon(`${p}-moon`, 770, 190))}${glyph(`${p}-yue`, 770, 345, 90, "月", INK, false)}</g>
    ${tile(p, `${p}-ming`, 550, 230, 190, "明", "#FFF3C4")}
    ${pill(p, `${p}-pill`, 550, 410, "日 + 月 = 明", "#C294FF", 34)}
    ${burst(p, L, "sp", 550, 230, g + 2.3, 8, 150)}`);
  pose(L, p, "chris", g, "look");
  pose(L, p, "chris", g + 0.6, "point");
  pose(L, p, "jessica", g + 0.6, "think");
  pose(L, p, "chris", g + 2.4, "cheer");
  pencil(L, p, g + 3.5, 2, 0.52);
  drawOn(L, p, t);
  breathe(L, q(p, "chris"), t.at, t);
  breathe(L, q(p, "jessica"), t.at + 0.3, t);
  L.push(`      tl.to("#${p}-sun-rays", { rotation: 360, transformOrigin: "50% 50%", duration: 8, ease: "none" }, ${t.at});`);
  // go: the sun and the moon slide together; a bright 明 comes out where they meet
  L.push(`      tl.to("#${p}-left", { x: 150, duration: 1.4, ease: "power2.inOut" }, ${r2(g + 0.6)});`);
  L.push(`      tl.to("#${p}-right", { x: -150, duration: 1.4, ease: "power2.inOut" }, ${r2(g + 0.6)});`);
  L.push(`      tl.to("#${p}-left, #${p}-right", { opacity: 0.25, duration: 0.3 }, ${r2(g + 2)});`);
  pop(L, `#${p}-ming`, g + 2.2);
  pillIn(L, `#${p}-pill`, g + 3);
  emote(L, q(p, "chris"), "wow", g + 2.4);
  emote(L, q(p, "jessica"), "wow", g + 2.6);
  hop(L, q(p, "jessica"), g + 2.6, 24, 2);
  return { svg, lines: L.join("\n") };
}

function jiaHomeScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${room(p, "home")}
    ${who(p, "jessica", 210, 505, 280)}
    ${paper(p, roof(`${p}-roof`, 560, 190))}
    ${paper(p, pig(`${p}-pig`, 560, 330, 1.05))}
    <g transform="translate(930 470)">${parrot(p)}</g>
    ${tile(p, `${p}-jia`, 870, 130, 150, "家", "#FFE0EA")}
    ${pill(p, `${p}-pill`, 560, 450, "屋頂 + 豬 = 家", "#F57FA8", 34)}`);
  pose(L, p, "jessica", g + 0.25, "think");
  pencil(L, p, g + 2.85, 2, 0.48);
  pose(L, p, "jessica", g + 4.2, "show");
  drawOn(L, p, t);
  breathe(L, q(p, "jessica"), t.at, t);
  bob(L, `#${p}-bobo`, t.at, t, -5, 1);
  // go: the roof drops in; the pig trots in under it; then 家 pops and Bobo flaps
  L.push(`      tl.fromTo("#${p}-roof", { y: -320 }, { y: 0, duration: 0.7, ease: "bounce.out", immediateRender: false }, ${r2(g + 0.2)});`);
  walkIn(L, `#${p}-pig`, 700, g + 1.1, 1.4);
  emote(L, q(p, "jessica"), "wow", g + 2.6);
  pop(L, `#${p}-jia`, g + 2.9);
  flap(L, p, g + 2.9, 9, -40);
  pillIn(L, `#${p}-pill`, g + 3.5);
  emote(L, q(p, "jessica"), "love", g + 4.2);
  hop(L, q(p, "jessica"), g + 4.2, 26, 2);
  return { svg, lines: L.join("\n") };
}

function cardDoneScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${room(p, "home")}
    ${who(p, "chris", 110, 505, 230)}${who(p, "dan", 255, 505, 220, false, 2)}${who(p, "jessica", 420, 505, 280)}
    ${who(p, "ryan", 860, 505, 260, true)}${who(p, "tommyWave", 1010, 505, 270)}
    <g id="${p}-card" opacity="0">${paper(p, card(510, 90, 260, 300))}
      ${glyph(`${p}-g1`, 640, 175, 110, "家", "#e0393e", false)}${glyph(`${p}-g2`, 640, 300, 110, "好", "#54ADF4", false)}</g>
    ${heart(`${p}-h`, 760, 100, 1.2)}
    ${bubble(p, `${p}-say`, 440, 10, 300, 70, 470, `<text x="590" y="57" text-anchor="middle" font-size="32" ${FONT} fill="${INK}">多謝你哋！</text>`)}
    ${confetti(p, L, g + 2)}`);
  pose(L, p, "jessica", g + 0.3, "show");
  pose(L, p, "chris", g + 0.7, "point");
  pose(L, p, "ryan", g + 1.45, "approve");
  pose(L, p, "chris", g + 1.95, "cheer");
  pose(L, p, "dan", g + 2.1, "clap");
  pose(L, p, "tommy", g + 0.55, "present");
  pose(L, p, "tommy", g + 2.3, "magic");
  drawOn(L, p, t);
  ["chris", "dan", "jessica", "ryan", "tommyWave"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  // go: Jessica holds up her card; everyone cheers; confetti falls
  L.push(`      tl.fromTo("#${p}-card", { opacity: 0, y: 60, rotation: -8, scale: 0.6, transformOrigin: "50% 100%" }, { opacity: 1, y: 0, rotation: 0, scale: 1, duration: 0.7, ease: "back.out(1.6)" }, ${r2(g + 0.2)});`);
  pop(L, `#${p}-say`, g + 1);
  pop(L, `#${p}-h`, g + 1.4);
  L.push(`      tl.to("#${p}-h", { scale: 1.2, transformOrigin: "50% 50%", duration: 0.3, yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 1.8), 0.6)} }, ${r2(g + 1.8)});`);
  ["chris", "dan", "jessica", "ryan", "tommyWave"].forEach((w, i) => { hop(L, q(p, w), g + 2 + i * 0.12, 28, 3); emote(L, q(p, w), "love", g + 2.2 + i * 0.12); });
  return { svg, lines: L.join("\n") };
}

// ---------------------------------------------------------------------------------------------------------------
// The teaching cards of the same lesson (a teach pair's stage.scene, a poll option's explain scene), so no card in
// the middle of the lesson is an emoji. The stroke and word cards are drawn 800 x 600 (a teach card's picture is
// 4:3); the four poll cards are 1100 x 520, the action kept in the middle (a poll's picture is wider). The top left
// corner of a teach card is left clear: the player lays the big word there. Each plays its action once and then
// writes or plays it again every few seconds while Tommy talks.
const TW = 800, TH = 600;
const desk = (p) =>
  `<g id="${p}-bg"><rect x="-40" y="-40" width="${TW + 80}" height="${TH + 80}" fill="#F3EBDD"/><rect x="-40" y="-40" width="${TW + 80}" height="${TH + 80}" filter="url(#${p}-pageGrain)"/></g>
  <g filter="url(#${p}-paperF)"><path d="M-30 500 Q30 450 80 490 Q120 540 80 640 L-30 640Z" fill="#F57FA8"/><path d="M830 60 Q760 40 745 100 Q740 160 830 170Z" fill="#C294FF"/><path d="M830 400 Q775 395 768 450 Q770 505 830 512Z" fill="#54ADF4"/></g>`;
const LOOP = 7.5; // seconds between replays of a card's action
const loops = (t, from) => Math.max(0, Math.min(6, Math.floor((t.leave - from) / LOOP)));

// Where a stroke starts, for its number badge.
const startOf = (d) => d.match(/M\s*([\d.]+)\s+([\d.]+)/).slice(1).map(Number);

// A stroke-order card: one big paper square writes `ch` stroke by stroke with numbers, the rule's pill below it,
// and a cast member beside it. `marks(p, x, y, s)` adds rule art (a tinted half, an arrow); `act(L, at)` its moves.
function strokeCard(ch, rule, color, extra = {}) {
  return (p, t) => {
    const { L, g } = start(t);
    const X = 70, Y = 96, S = 360, n = STROKES[ch].length, per = extra.per || 0.6;
    const used = [];
    const badges = STROKES[ch].map((d, k) => {
      const [sx, sy] = startOf(d);
      let bx = X + (sx / 100) * S - 20, by = Y + (sy / 100) * S - 18;
      // two strokes that start at one point (日's first two) get their numbers side by side
      while (used.some(([ux, uy]) => Math.hypot(ux - bx, uy - by) < 30)) bx += 38;
      used.push([bx, by]);
      return badge(`${p}-b${k}`, r2(bx), r2(by), k + 1, extra.lastRed && k === n - 1 ? "#e0393e" : color);
    }).join("");
    const svg = shell(p, `${desk(p)}
      ${paper(p, square(X, Y, S))}
      ${extra.under ? extra.under(p, X, Y, S) : ""}
      ${strokes(`${p}-ch`, ch, X, Y, S)}
      ${badges}
      ${extra.over ? extra.over(p, X, Y, S) : ""}
      ${who(p, "jessica", 625, 575, 320)}
      ${bubble(p, `${p}-say`, 490, 70, 260, 70, 600, `<text x="620" y="116" text-anchor="middle" font-size="32" ${FONT} fill="${INK}">${extra.say || "一、二！"}</text>`)}
      ${pill(p, `${p}-pill`, X + S / 2, 525, rule, color, 38)}`, TW, TH);
    drawOn(L, p, t);
    breathe(L, q(p, "jessica"), t.at, t);
    const once = (at, first) => {
      pencil(L, p, at, n, per);
      STROKES[ch].forEach((_, k) => pop(L, `#${p}-b${k}`, at + k * (per + 0.15)));
      if (extra.act) extra.act(L, p, at, per);
      const end = write(L, `${p}-ch`, n, at, per);
      if (extra.lastRed) L.push(`      tl.fromTo("#${p}-ch-s${n - 1}", { attr: { stroke: "${INK}" } }, { attr: { stroke: "#e0393e" }, duration: 0.3, yoyo: true, repeat: 3, immediateRender: false }, ${r2(end)});`);
      pose(L, p, "jessica", end + 0.1, "show");
      hop(L, q(p, "jessica"), end + 0.1, 22, 1);
      if (first) {
        pillIn(L, `#${p}-pill`, end + 0.2);
        pop(L, `#${p}-say`, end + 0.5);
        emote(L, q(p, "jessica"), "love", end + 0.4, end + 2.2);
      }
      return end;
    };
    let end = once(g + 0.2, true);
    for (let k = 0, at = g + 0.2 + LOOP; k < loops(t, at); k++, at += LOOP) {
      // wipe the square and write it again, the numbers too
      L.push(`      tl.to("#${p}-ch path", { attr: { "stroke-dashoffset": 200 }, duration: 0.35, ease: "power1.in" }, ${r2(at - 0.6)});`);
      L.push(`      tl.to("${STROKES[ch].map((_, j) => `#${p}-b${j}`).join(", ")}", { opacity: 0, duration: 0.25 }, ${r2(at - 0.6)});`);
      if (extra.reset) extra.reset(L, p, at - 0.6);
      pose(L, p, "jessica", at - 0.3, "ready");
      end = once(at, false);
    }
    return { svg, lines: L.join("\n") };
  };
}

// An arrow drawn on along a path (its head pops at the end).
const arrow = (id, d, hx, hy, rot, color = "#7a5cd6") =>
  `<g id="${id}"><path id="${id}-line" d="${d}" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round" stroke-dasharray="400 400" stroke-dashoffset="400"/>
  <path id="${id}-head" d="M-16 -14 L8 0 L-16 14Z" fill="${color}" opacity="0" transform="translate(${hx} ${hy}) rotate(${rot})"/></g>`;
const drawArrow = (L, id, at, d = 0.8) => {
  L.push(`      tl.to("#${id}-line", { attr: { "stroke-dashoffset": 0 }, duration: ${d}, ease: "power1.inOut" }, ${r2(at)});`);
  L.push(`      tl.fromTo("#${id}-head", { opacity: 0 }, { opacity: 1, duration: 0.15, immediateRender: false }, ${r2(at + d - 0.1)});`);
};

const hengShu = strokeCard("十", "先橫後豎", "#54ADF4", {
  under: (p, X, Y, S) => `<rect id="${p}-row" x="${X + 14}" y="${Y + S * 0.46 - 30}" width="${S - 28}" height="60" rx="14" fill="#DFF1FF" opacity="0"/><rect id="${p}-col" x="${X + S / 2 - 30}" y="${Y + 14}" width="60" height="${S - 28}" rx="14" fill="#FFF3C4" opacity="0"/>`,
  act: (L, p, at, per) => { fade(L, `#${p}-row`, at, 1, 0.25); fade(L, `#${p}-row`, at + per + 0.15, 0, 0.25); fade(L, `#${p}-col`, at + per + 0.15, 1, 0.25); fade(L, `#${p}-col`, at + 2 * (per + 0.15) + 0.3, 0, 0.4); },
});
const pieNa = strokeCard("人", "先撇後捺", "#3FBFA5", {
  under: (p, X, Y, S) => `<g id="${p}-sides" opacity="0"><text x="${X + 70}" y="${Y + S - 30}" text-anchor="middle" font-size="34" ${FONT} fill="#3FBFA5">左</text><text x="${X + S - 60}" y="${Y + S - 30}" text-anchor="middle" font-size="34" ${FONT} fill="#3FBFA5">右</text></g>`,
  act: (L, p, at) => fade(L, `#${p}-sides`, at + 0.2, 0.9),
  say: "左先，右後！",
});
const topDown = strokeCard("三", "由上到下", "#F9B545", {
  over: (p, X, Y, S) => arrow(`${p}-arr`, `M${X + S + 40} ${Y + 40} L${X + S + 40} ${Y + S - 40}`, X + S + 40, Y + S - 34, 90, "#F9B545"),
  act: (L, p, at) => drawArrow(L, `${p}-arr`, at, 2),
  reset: (L, p, at) => { L.push(`      tl.set("#${p}-arr-line", { attr: { "stroke-dashoffset": 400 } }, ${r2(at + 0.3)});`); L.push(`      tl.to("#${p}-arr-head", { opacity: 0, duration: 0.25 }, ${r2(at)});`); },
  say: "一、二、三！",
});
const leftRight = strokeCard("好", "由左到右", "#F57FA8", {
  per: 0.42,
  under: (p, X, Y, S) => `<rect id="${p}-lhalf" x="${X + 8}" y="${Y + 8}" width="${S / 2 - 12}" height="${S - 16}" rx="10" fill="#DFF1FF" opacity="0"/><rect id="${p}-rhalf" x="${X + S / 2 + 4}" y="${Y + 8}" width="${S / 2 - 12}" height="${S - 16}" rx="10" fill="#FFE0EA" opacity="0"/>`,
  over: (p, X, Y, S) => `${arrow(`${p}-arr`, `M${X + 50} ${Y + S + 38} L${X + S - 50} ${Y + S + 38}`, X + S - 44, Y + S + 38, 0, "#F57FA8")}
    <text id="${p}-nv" opacity="0" x="${X + S / 4}" y="${Y - 14}" text-anchor="middle" font-size="34" ${FONT} fill="#3a8fd6">女</text><text id="${p}-zi" opacity="0" x="${X + (3 * S) / 4}" y="${Y - 14}" text-anchor="middle" font-size="34" ${FONT} fill="#e0577f">子</text>`,
  act: (L, p, at, per) => {
    fade(L, `#${p}-lhalf, #${p}-nv`, at, 1, 0.3);
    fade(L, `#${p}-lhalf`, at + 3 * (per + 0.15), 0.35, 0.3);
    fade(L, `#${p}-rhalf, #${p}-zi`, at + 3 * (per + 0.15), 1, 0.3);
    drawArrow(L, `${p}-arr`, at, 6 * (per + 0.15));
  },
  reset: (L, p, at) => {
    L.push(`      tl.set("#${p}-arr-line", { attr: { "stroke-dashoffset": 400 } }, ${r2(at + 0.3)});`);
    L.push(`      tl.to("#${p}-arr-head, #${p}-lhalf, #${p}-rhalf, #${p}-nv, #${p}-zi", { opacity: 0, duration: 0.25 }, ${r2(at)});`);
  },
  say: "先女，後子！",
});
const middleFirst = strokeCard("小", "先中間，後兩邊", "#C294FF", {
  under: (p, X, Y, S) => `<rect id="${p}-mid" x="${X + S / 2 - 40}" y="${Y + 14}" width="80" height="${S - 28}" rx="14" fill="#EFE4FF" opacity="0"/>`,
  act: (L, p, at) => fade(L, `#${p}-mid`, at, 1, 0.3),
  reset: (L, p, at) => fade(L, `#${p}-mid`, at, 0, 0.25),
  say: "中間先！",
});
const closeLast = strokeCard("日", "最後封口", "#e0393e", {
  per: 0.5,
  lastRed: true,
  under: (p, X, Y, S) => `<rect id="${p}-lid" x="${X + S * 0.2}" y="${Y + S * 0.88 - 26}" width="${S * 0.6}" height="52" rx="14" fill="#FFE0E0" opacity="0"/>`,
  act: (L, p, at, per) => fade(L, `#${p}-lid`, at + 3 * (per + 0.15), 1, 0.25),
  reset: (L, p, at) => fade(L, `#${p}-lid`, at, 0, 0.25),
  say: "一、二、三、四！",
});

// Small paper pictures for the word cards, each centred at (x, y).
const kid = (id, x, y, s = 1, shirt = "#54ADF4") => `<g id="${id}"><g transform="translate(${x} ${y}) scale(${s})">
  <rect x="-20" y="30" width="16" height="50" rx="7" fill="#5a6b8c"/><rect x="4" y="30" width="16" height="50" rx="7" fill="#5a6b8c"/>
  <rect x="-34" y="-20" width="68" height="62" rx="22" fill="${shirt}"/><circle cy="-50" r="32" fill="${SKIN}"/>
  <path d="M-32 -56 Q-28 -88 0 -86 Q30 -88 32 -56 Q16 -70 0 -66 Q-16 -70 -32 -56Z" fill="#3b2a20"/>
  <circle cx="-11" cy="-48" r="4" fill="${INK}"/><circle cx="11" cy="-48" r="4" fill="${INK}"/><path d="M-9 -34 Q0 -27 9 -34" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/></g></g>`;
const baby = (id, x, y, s = 1) => `<g id="${id}"><g transform="translate(${x} ${y}) scale(${s})">
  <ellipse cx="0" cy="34" rx="40" ry="44" fill="#FFF3C4" stroke="#F9B545" stroke-width="5"/><path d="M-30 20 Q0 40 30 20" fill="none" stroke="#F9B545" stroke-width="4"/>
  <circle cy="-26" r="34" fill="${SKIN}"/><path d="M-4 -60 Q4 -74 12 -62" fill="none" stroke="#3b2a20" stroke-width="5" stroke-linecap="round"/>
  <path d="M-16 -28 Q-11 -23 -6 -28 M6 -28 Q11 -23 16 -28" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><circle cx="-20" cy="-14" r="6" fill="#f7a8b8"/><circle cx="20" cy="-14" r="6" fill="#f7a8b8"/><path d="M-6 -10 Q0 -5 6 -10" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g></g>`;
// A paper hand, fingers up, centred at (x, y); `flip` mirrors it (a left hand).
const hand = (id, x, y, s = 1, flip = false, rot = 0) => `<g id="${id}"><g transform="translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})">
  ${[[-26, -46], [-10, -60], [6, -62], [22, -54]].map(([fx, fy]) => `<rect x="${fx - 7}" y="${fy}" width="15" height="${-fy + 10}" rx="7.5" fill="${SKIN}" stroke="#c98f6c" stroke-width="2.5"/>`).join("")}
  <rect x="-34" y="-8" width="66" height="58" rx="24" fill="${SKIN}" stroke="#c98f6c" stroke-width="2.5"/><rect x="26" y="-6" width="16" height="40" rx="8" fill="${SKIN}" stroke="#c98f6c" stroke-width="2.5" transform="rotate(-38 30 20)"/></g></g>`;
const eye = (id, x, y, s = 1) => `<g id="${id}"><g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-70 0 Q0 -58 70 0 Q0 58 -70 0Z" fill="#ffffff" stroke="${INK}" stroke-width="5"/><circle id="${id}-iris" r="24" fill="#6b4a2e"/><circle r="11" fill="${INK}"/><circle cx="8" cy="-8" r="5" fill="#fff"/>
  <path id="${id}-lid" d="M-70 0 Q0 -58 70 0 Q0 -58 -70 0Z" fill="${SKIN}" stroke="${INK}" stroke-width="5"/></g></g>`;
const shells = (id, x, y, s = 1) => `<g id="${id}"><g transform="translate(${x} ${y}) scale(${s})">
  <path d="M0 -112 L0 112" stroke="#9a6a44" stroke-width="5"/>${[-84, -42, 0, 42, 84].map((sy) =>
    `<ellipse cx="0" cy="${sy}" rx="24" ry="18" fill="#FFF3E6" stroke="#d9a77a" stroke-width="3"/><path d="M-14 ${sy} Q0 ${sy + 5} 14 ${sy}" fill="none" stroke="#b07a52" stroke-width="3"/>`).join("")}
  <circle cx="0" cy="-118" r="8" fill="#e0393e"/></g></g>`;
const halberd = (id, x, y, s = 1) => `<g id="${id}"><g transform="translate(${x} ${y}) scale(${s})">
  <rect x="-7" y="-140" width="14" height="200" rx="7" fill="#9a6a44"/><rect x="-11" y="-96" width="22" height="16" rx="5" fill="#e0393e"/>
  <path d="M6 -118 L104 -108 ${[0, 1, 2, 3, 4, 5].map((i) => `L${96 - i * 16} -82 L${88 - i * 16} -94`).join(" ")} L6 -88Z" fill="#c8d2dc" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M20 -108 L92 -102" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.7"/>
  <path d="M-6 -134 L-8 -170 L6 -140Z" fill="#c8d2dc" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g></g>`;
const bigHeart = (id, x, y, s = 1) => `<g id="${id}"><g transform="translate(${x} ${y}) scale(${s})">
  <path d="M0 70 C-90 10 -70 -70 0 -30 C70 -70 90 10 0 70Z" fill="#ff6b8b" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M-36 -26 Q-48 -6 -40 10" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity="0.7"/></g></g>`;
const plus = (id, x, y) => `<text id="${id}" opacity="0" x="${x}" y="${y + 18}" text-anchor="middle" font-size="64" ${FONT} fill="#7a5cd6">+</text>`;
const label = (id, x, y, txt, color = INK, size = 36) => `<text id="${id}" opacity="0" x="${x}" y="${y}" text-anchor="middle" font-size="${size}" ${HAN} fill="${color}">${txt}</text>`;

// A word card: pictures come in with their names and pluses, slide together into one character tile, its sum on a
// pill, and a cast member cheers. `parts` are [svgOf(id), x, y, name]; `idle(L, p, from)` adds their own little moves.
function wordCard({ parts, ch, sum, color, tileBg, actor, wide = false, poseFrom, poseTo, idle, y = 200 }) {
  return (p, t) => {
    const { L, g } = start(t);
    const W = wide ? 1100 : TW, H = wide ? 520 : TH;
    const cx = wide ? 450 : 330, ty = wide ? 220 : y + 20;
    const ax = wide ? 870 : 680, ay = wide ? 505 : 585, ah = wide ? 290 : 250;
    const pluses = parts.slice(1).map((_, i) => plus(`${p}-plus${i}`, r2((parts[i][1] + parts[i + 1][1]) / 2), y)).join("");
    const svg = shell(p, `${wide ? page(p) : desk(p)}
      ${parts.map(([make, x, py], i) => `<g id="${p}-part${i}" opacity="0">${paper(p, make(`${p}-pic${i}`, x, py ?? y))}</g>`).join("")}
      ${parts.map(([, x, , name], i) => label(`${p}-lab${i}`, x, (wide ? 400 : y + 150), name, "#7a5cd6", wide ? 46 : 36)).join("")}
      ${pluses}
      ${tile(p, `${p}-tile`, cx, ty, wide ? 200 : 210, ch, tileBg)}
      ${burst(p, L, "sp", cx, ty, g + 3.6, 8, 150)}
      ${who(p, actor, ax, ay, ah, !wide)}
      ${pill(p, `${p}-pill`, cx, wide ? 455 : 470, sum, color, wide ? 42 : 36)}`, W, H);
    drawOn(L, p, t);
    breathe(L, q(p, actor), t.at, t);
    pose(L, p, actor === "tommy" || actor.startsWith("tommy") ? "tommy" : actor, g + 0.2, poseFrom);
    if (idle) idle(L, p, t.at, t);
    const once = (at, first) => {
      parts.forEach((_, i) => {
        pop(L, `#${p}-part${i}`, at + i * 0.55);
        fade(L, `#${p}-lab${i}`, at + i * 0.55 + 0.25);
        if (i) pop(L, `#${p}-plus${i - 1}`, at + i * 0.55 - 0.2);
      });
      const slide = at + parts.length * 0.55 + 0.6;
      parts.forEach(([, x], i) => L.push(`      tl.to("#${p}-part${i}, #${p}-lab${i}", { x: ${r2(cx - x)}, scale: 0.55, transformOrigin: "50% 50%", duration: 0.8, ease: "power2.in" }, ${r2(slide)});`));
      L.push(`      tl.to("${parts.map((_, i) => `#${p}-part${i}, #${p}-lab${i}`).concat(parts.slice(1).map((_, i) => `#${p}-plus${i}`)).join(", ")}", { opacity: 0, duration: 0.2 }, ${r2(slide + 0.7)});`);
      pop(L, `#${p}-tile`, slide + 0.8);
      L.push(`      tl.to("#${p}-tile", { scale: 1.06, transformOrigin: "50% 50%", duration: 0.35, yoyo: true, repeat: 3 }, ${r2(slide + 1.3)});`);
      pose(L, p, actor.startsWith("tommy") ? "tommy" : actor, slide + 0.8, poseTo);
      hop(L, q(p, actor), slide + 0.9, 24, 2);
      if (first) {
        pillIn(L, `#${p}-pill`, slide + 1.2);
        emote(L, q(p, actor), "wow", slide + 0.9, slide + 2.6);
      }
      return slide + 1.2;
    };
    once(g + 0.2, true);
    for (let k = 0, at = g + 0.2 + LOOP; k < loops(t, at); k++, at += LOOP) {
      // the tile steps back and the pictures come in again
      L.push(`      tl.to("#${p}-tile", { opacity: 0, scale: 0.6, duration: 0.3 }, ${r2(at - 0.5)});`);
      L.push(`      tl.set("${parts.map((_, i) => `#${p}-part${i}, #${p}-lab${i}`).join(", ")}", { x: 0, scale: 1 }, ${r2(at - 0.15)});`);
      pose(L, p, actor.startsWith("tommy") ? "tommy" : actor, at, poseFrom);
      once(at, false);
    }
    return { svg, lines: L.join("\n") };
  };
}

const ming = wordCard({
  parts: [[(id, x, y) => sun(id, x, y, 56), 170, null, "日"], [(id, x, y) => moon(id, x, y, 70), 490, null, "月"]],
  ch: "明", sum: "日 + 月 = 明", color: "#C294FF", tileBg: "#FFF3C4", actor: "chris", poseFrom: "look", poseTo: "cheer",
  idle: (L, p, from, t) => L.push(`      tl.to("#${p}-pic0-rays", { rotation: 360, transformOrigin: "50% 50%", duration: 8, ease: "none", repeat: ${Math.max(1, Math.ceil((t.leave - from) / 8))} }, ${from});`),
});
const xiu = wordCard({
  parts: [[(id, x, y) => kid(id, x, y + 10, 1.05, "#F9B545"), 170, null, "人"], [(id, x, y) => `<g id="${id}"><g transform="translate(${x} ${y + 96}) scale(0.6) translate(${-x} ${-(y + 96)})">${tree(`${id}-t`, x, y + 96)}</g></g>`, 490, null, "木"]],
  ch: "休", sum: "人 + 木 = 休", color: "#F9B545", tileBg: "#DFF5E4", actor: "dan", poseFrom: "yawn", poseTo: "rest",
});
const kan = wordCard({
  parts: [[(id, x, y) => hand(id, x, y, 1.15, false, -12), 170, null, "手"], [(id, x, y) => eye(id, x, y, 1), 490, null, "目"]],
  ch: "看", sum: "手 + 目 = 看", color: "#54ADF4", tileBg: "#DFF1FF", actor: "chris", poseFrom: "think", poseTo: "look",
  idle: (L, p, from, t) => {
    L.push(`      tl.fromTo("#${p}-pic1-lid", { scaleY: 1 }, { scaleY: 0, transformOrigin: "50% 0%", duration: 0.25, immediateRender: false }, ${r2(from + 0.3)});`);
    L.push(`      tl.to("#${p}-pic1-lid", { scaleY: 1, transformOrigin: "50% 50%", duration: 0.12, yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - from - 3), 3)}, repeatDelay: 2.6 }, ${r2(from + 3)});`);
    L.push(`      tl.set("#${p}-pic1-lid", { scaleY: 0, transformOrigin: "50% 0%" }, ${r2(from + 0.6)});`);
    L.push(`      tl.to("#${p}-pic1-iris", { x: 10, duration: 0.8, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - from), 1.6)} }, ${r2(from + 1)});`);
  },
});
const jia = wordCard({
  parts: [[(id, x, y) => `<g id="${id}"><g transform="translate(${x} ${y}) scale(0.7) translate(${-x} ${-y})">${roof(`${id}-r`, x, y)}</g></g>`, 170, null, "屋頂"], [(id, x, y) => pig(id, x, y + 10, 0.85), 490, null, "豬"]],
  ch: "家", sum: "屋頂 + 豬 = 家", color: "#F57FA8", tileBg: "#FFE0EA", actor: "jessica", poseFrom: "think", poseTo: "show",
});
const zi = wordCard({
  parts: [[(id, x, y) => `<g id="${id}"><g transform="translate(${x} ${y}) scale(0.7) translate(${-x} ${-y})">${roof(`${id}-r`, x, y)}</g></g>`, 170, null, "屋頂"], [(id, x, y) => baby(id, x, y, 1.05), 490, null, "孩子"]],
  ch: "字", sum: "屋頂 + 孩子 = 字", color: "#3FBFA5", tileBg: "#E3F7F1", actor: "jessica", poseFrom: "ready", poseTo: "show",
});
const xue = wordCard({
  parts: [
    [(id, x, y) => `<g id="${id}">${hand(`${id}-l`, x - 34, y, 0.75, true, 14)}${hand(`${id}-r`, x + 34, y, 0.75, false, -14)}</g>`, 120, null, "雙手"],
    [(id, x, y) => `<g id="${id}"><g transform="translate(${x} ${y}) scale(0.55) translate(${-x} ${-y})">${roof(`${id}-r`, x, y)}</g></g>`, 330, null, "屋頂"],
    [(id, x, y) => baby(id, x, y, 0.9), 540, null, "孩子"],
  ],
  ch: "學", sum: "雙手 + 屋頂 + 孩子 = 學", color: "#7a5cd6", tileBg: "#EFE4FF", actor: "tommyFinger", poseFrom: "teach", poseTo: "magic",
});

// The four poll cards (which character's story the class wants): wider, the same kind of card.
const peng = wordCard({
  wide: true, parts: [[(id, x, y) => shells(id, x, y, 1.45), 250, 200, "一串貝殼"], [(id, x, y) => shells(id, x, y, 1.45), 650, 200, "一串貝殼"]],
  ch: "朋", sum: "兩串貝殼 = 朋", color: "#F9B545", tileBg: "#FFF3E6", actor: "chris", poseFrom: "point", poseTo: "cheer",
  idle: (L, p, from, t) => L.push(`      tl.fromTo("#${p}-pic0, #${p}-pic1", { rotation: -4 }, { rotation: 4, transformOrigin: "50% 0%", duration: 0.9, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - from), 1.8)}, immediateRender: false }, ${r2(from)});`),
});
const you = wordCard({
  wide: true, parts: [[(id, x, y) => hand(id, x, y, 2.3, false, -10), 250, 230, "右手"], [(id, x, y) => hand(id, x, y, 2.3, false, 10), 650, 230, "右手"]],
  ch: "友", sum: "兩隻手互相幫手 = 友", color: "#3FBFA5", tileBg: "#E3F7F1", actor: "dan", poseFrom: "stretch", poseTo: "clap",
  idle: (L, p, from, t) => L.push(`      tl.to("#${p}-pic0, #${p}-pic1", { y: -10, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - from), 1)}, stagger: 0.25 }, ${r2(from)});`),
});
const wo = wordCard({
  wide: true, parts: [[(id, x, y) => halberd(id, x, y + 70, 1.3), 450, 190, "古時一種兵器"]],
  ch: "我", sum: "後來借嚟講「自己」", color: "#54ADF4", tileBg: "#DFF1FF", actor: "jessica", poseFrom: "think", poseTo: "show",
  idle: (L, p, from, t) => L.push(`      tl.fromTo("#${p}-pic0", { rotation: -5 }, { rotation: 5, transformOrigin: "50% 80%", duration: 1, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - from), 2)}, immediateRender: false }, ${r2(from)});`),
});
const xin = wordCard({
  wide: true, parts: [[(id, x, y) => bigHeart(id, x, y, 2.05), 450, 190, "心臟"]],
  ch: "心", sum: "古人畫嘅心臟 = 心", color: "#F57FA8", tileBg: "#FFE0EA", actor: "ryan", poseFrom: "boast", poseTo: "approve",
  idle: (L, p, from, t) => L.push(`      tl.to("#${p}-pic0", { scale: 1.08, transformOrigin: "50% 50%", duration: 0.25, ease: "power1.out", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - from), 0.9)}, repeatDelay: 0.4 }, ${r2(from)});`),
});

// ---------------------------------------------------------------------------------------------------------------
// The two questions to the class (an ask scene's `scene`), 1100 x 520 like the poll cards, the action kept in the
// middle (the picture over the question is about 1.74 : 1).
function helloScene(p, t) {
  const { L, g } = start(t);
  const cast = [["jessica", 290, 280, "show"], ["chris", 450, 260, "cheer"], ["dan", 620, 250, "clap"], ["ryan", 790, 280, "approve"]];
  const svg = shell(p, `${page(p)}
    ${cast.map(([w, x, h]) => who(p, w, x, 505, h)).join("")}
    ${bubble(p, `${p}-say`, 300, 30, 300, 74, 330, `<text x="450" y="79" text-anchor="middle" font-size="34" ${FONT} fill="${INK}">你好！我叫 Jessica！</text>`)}
    ${bubble(p, `${p}-say2`, 640, 60, 220, 70, 780, `<text x="750" y="106" text-anchor="middle" font-size="32" ${FONT} fill="${INK}">早晨！</text>`, "#E3F7F1")}`);
  drawOn(L, p, t);
  cast.forEach(([w], i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  // go: one by one they hop up and wave; Jessica says hello, Ryan says good morning
  const once = (at, first) => {
    cast.forEach(([w, , , move], i) => {
      hop(L, q(p, w), at + i * 0.35, 26, 1);
      tilt(L, q(p, w), at + i * 0.35 + 0.4, 5, 3);
      pose(L, p, w, at + i * 0.35, move);
    });
    if (first) {
      pop(L, `#${p}-say`, at + 0.3);
      pop(L, `#${p}-say2`, at + 1.6);
      emote(L, q(p, "dan"), "love", at + 1.2, at + 3);
    }
  };
  once(g + 0.2, true);
  for (let k = 0, at = g + 0.2 + LOOP; k < loops(t, at); k++, at += LOOP) {
    pose(L, p, "jessica", at - 0.4, "ready");
    pose(L, p, "chris", at - 0.4, "look");
    once(at, false);
  }
  return { svg, lines: L.join("\n") };
}

function nameScene(p, t) {
  const { L, g } = start(t);
  const X = [400, 530, 660], Y = 170, S = 110;
  const svg = shell(p, `${room(p, "home")}
    ${paper(p, card(370, 110, 420, 250))}
    <text x="580" y="160" text-anchor="middle" font-size="34" ${FONT} fill="#F57FA8">我個名</text>
    ${paper(p, X.map((x) => square(x, Y, S)).join(""))}
    ${X.map((x, i) => `<g id="${p}-q${i}" opacity="0"><text x="${x + S / 2}" y="${Y + 78}" text-anchor="middle" font-size="68" ${HAN} fill="${COLS[i % COLS.length]}">？</text></g>`).join("")}
    <rect id="${p}-glow" x="${X[1] - 8}" y="${Y - 8}" width="${S + 16}" height="${S + 16}" rx="16" fill="none" stroke="#F9B545" stroke-width="8" opacity="0"/>
    ${heart(`${p}-h`, X[1] + S - 4, Y + S - 8, 1)}
    ${who(p, "jessica", 230, 505, 280)}${who(p, "chris", 900, 505, 250, true)}
    ${pill(p, `${p}-pill`, 580, 420, "邊個字最鍾意？", "#F57FA8", 34)}`);
  drawOn(L, p, t);
  breathe(L, q(p, "jessica"), t.at, t);
  breathe(L, q(p, "chris"), t.at + 0.3, t, 1.6);
  pose(L, p, "jessica", g, "think");
  pose(L, p, "chris", g, "look");
  // go: three question marks pop into the name squares; the middle one glows with a heart; then the question
  const once = (at, first) => {
    X.forEach((_, i) => pop(L, `#${p}-q${i}`, at + 0.2 + i * 0.4));
    L.push(`      tl.fromTo("#${p}-glow", { opacity: 0 }, { opacity: 1, duration: 0.3, yoyo: true, repeat: 3, immediateRender: false }, ${r2(at + 1.6)});`);
    pop(L, `#${p}-h`, at + 1.8);
    pose(L, p, "jessica", at + 1.8, "show");
    pose(L, p, "chris", at + 2.1, "point");
    hop(L, q(p, "jessica"), at + 1.9, 24, 1);
    if (first) {
      pillIn(L, `#${p}-pill`, at + 2.4);
      emote(L, q(p, "jessica"), "love", at + 2, at + 3.6);
    }
  };
  once(g + 0.2, true);
  for (let k = 0, at = g + 0.2 + LOOP; k < loops(t, at); k++, at += LOOP) {
    L.push(`      tl.to("${X.map((_, i) => `#${p}-q${i}`).join(", ")}, #${p}-h", { opacity: 0, duration: 0.25 }, ${r2(at - 0.4)});`);
    pose(L, p, "jessica", at - 0.2, "think");
    once(at, false);
  }
  return { svg, lines: L.join("\n") };
}

// Small moving icons (240 x 180, transparent) for the opening tiles and the closing rows (intro.emojis and an outro
// row's fifth part, "scene:hz-card" ... drawn as icon-hz-card). Each pops in and then keeps doing its one thing.
const iconSvg = (p, inner) => shell(p, `<g id="${p}-icon" opacity="0">${inner}</g>`, 240, 180);
function iconOf(draw, move) {
  return (p, t) => {
    const L = [];
    // the paper pieces (ink) start see-through for drawOn's lay-in; an icon shows them at once
    L.push(`      tl.set("#${p}-scene .ink", { attr: { "fill-opacity": (i, el) => el.getAttribute("data-op") || 1 } }, ${r2(t.at)});`);
    L.push(`      tl.fromTo("#${p}-icon", { opacity: 0, scale: 0.4, svgOrigin: "120 170" }, { opacity: 1, scale: 1, svgOrigin: "120 170", duration: 0.5, ease: "back.out(1.7)" }, ${r2(t.at)});`);
    move(L, p, t.at + 0.5, (period) => yoyos(Math.max(1, t.leave - t.at - 0.5), period));
    return { svg: iconSvg(p, draw(p)), lines: L.join("\n") };
  };
}
const HANZI_ICONS = {
  "icon-hz-card": iconOf(
    (p) => `<g id="${p}-c">${paper(p, card(50, 26, 140, 128))}</g>${heart(`${p}-h`, 120, 86, 1.6).replace(' opacity="0"', "")}`,
    (L, p, at, n) => {
      L.push(`      tl.to("#${p}-h", { scale: 1.18, transformOrigin: "50% 50%", duration: 0.3, yoyo: true, repeat: ${n(0.6)} }, ${r2(at)});`);
      L.push(`      tl.fromTo("#${p}-c", { rotation: -4 }, { rotation: 4, svgOrigin: "120 150", duration: 1.1, ease: "sine.inOut", yoyo: true, repeat: ${n(2.2)}, immediateRender: false }, ${r2(at)});`);
    }),
  "icon-hz-write": iconOf(
    (p) => `${paper(p, square(70, 20, 140))}<path id="${p}-s" d="M92 90 L188 90" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round" stroke-dasharray="120 120" stroke-dashoffset="120"/>
      <g id="${p}-pen"><g transform="translate(92 90) rotate(35)"><rect x="-8" y="-88" width="16" height="74" rx="4" fill="#F9B545" stroke="${INK}" stroke-width="3"/><path d="M-8 -14 L0 2 L8 -14Z" fill="#f2d2a9" stroke="${INK}" stroke-width="3"/></g></g>`,
    (L, p, at, n) => {
      const reps = n(2.4);
      L.push(`      tl.fromTo("#${p}-s", { attr: { "stroke-dashoffset": 120 } }, { attr: { "stroke-dashoffset": 0 }, duration: 1, ease: "power1.inOut", repeat: ${reps}, repeatDelay: 1.4, immediateRender: false }, ${r2(at)});`);
      L.push(`      tl.fromTo("#${p}-pen", { x: 0 }, { x: 96, duration: 1, ease: "power1.inOut", repeat: ${reps}, repeatDelay: 1.4, immediateRender: false }, ${r2(at)});`);
    }),
  "icon-hz-xiu": iconOf(
    (p) => `<g transform="translate(150 168) scale(0.42) translate(-150 -168)">${paper(p, tree(`${p}-t`, 150, 168))}</g>${paper(p, kid(`${p}-k`, 96, 120, 0.62, "#F9B545"))}${zzz(`${p}-z`, 70, 50)}`,
    (L, p, at, n) => {
      L.push(`      tl.to("#${p}-k", { rotation: 8, svgOrigin: "96 170", duration: 0.5, ease: "back.out(1.6)" }, ${r2(at)});`);
      L.push(`      tl.to("#${p}-z", { opacity: 1, duration: 0.3 }, ${r2(at + 0.4)});`);
      L.push(`      tl.to("#${p}-z", { y: -8, duration: 0.7, ease: "sine.inOut", yoyo: true, repeat: ${n(1.4)} }, ${r2(at + 0.4)});`);
    }),
  "icon-hz-ming": iconOf(
    (p) => `${paper(p, sun(`${p}-sun`, 74, 96, 34))}${paper(p, moon(`${p}-moon`, 178, 92, 44))}`,
    (L, p, at, n) => {
      L.push(`      tl.to("#${p}-sun-rays", { rotation: 360, transformOrigin: "50% 50%", duration: 8, ease: "none", repeat: ${Math.max(1, Math.ceil(n(8) / 2))} }, ${r2(at)});`);
      L.push(`      tl.to("#${p}-moon", { y: -8, duration: 0.9, ease: "sine.inOut", yoyo: true, repeat: ${n(1.8)} }, ${r2(at)});`);
    }),
  "icon-hz-close": iconOf(
    (p) => `${paper(p, square(70, 20, 140))}${strokes(`${p}-ri`, "日", 70, 20, 140, INK)}`,
    (L, p, at, n) => {
      [0, 1, 2].forEach((k) => L.push(`      tl.set("#${p}-ri-s${k}", { attr: { "stroke-dashoffset": 0 } }, ${r2(at)});`));
      L.push(`      tl.fromTo("#${p}-ri-s3", { attr: { "stroke-dashoffset": 200, stroke: "#e0393e" } }, { attr: { "stroke-dashoffset": 0 }, duration: 0.8, ease: "power1.inOut", repeat: ${n(2.2)}, repeatDelay: 1.4, immediateRender: false }, ${r2(at)});`);
    }),
  "icon-hz-jia": iconOf(
    (p) => `<g transform="translate(120 70) scale(0.5) translate(-120 -70)">${paper(p, roof(`${p}-r`, 120, 70))}</g>${paper(p, pig(`${p}-pig`, 124, 128, 0.5))}`,
    (L, p, at, n) => {
      L.push(`      tl.fromTo("#${p}-r", { y: -60 }, { y: 0, duration: 0.6, ease: "bounce.out", immediateRender: false }, ${r2(at - 0.3)});`);
      L.push(`      tl.to("#${p}-pig", { y: -6, duration: 0.45, ease: "sine.inOut", yoyo: true, repeat: ${n(0.9)} }, ${r2(at + 0.4)});`);
    }),
};

// ---------------------------------------------------------------------------------------------------------------
// The quiz pictures (a quiz's `scene`, 800 x 600 like the teach cards, the action kept in the middle 600 so a square
// box shows it too). They only ask: a pale character, question marks, someone thinking. None shows the answer.
const ghost = (id, ch, x, y, s, only = null) => `<g id="${id}" transform="translate(${x} ${y}) scale(${r2(s / 100)})">${STROKES[ch].map((d, k) => only && !only.includes(k) ? "" :
  `<path id="${id}-s${k}" d="${d}" fill="none" stroke="#e2d6c6" stroke-width="${STROKE_W[ch] || 11}" stroke-linecap="round" stroke-linejoin="round"/>`).join("")}</g>`;
const qmark = (id, x, y, r = 30, fill = "#F57FA8") => `<g id="${id}" opacity="0"><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="#fff" stroke-width="4"/><text x="${x}" y="${r2(y + r * 0.42)}" text-anchor="middle" font-size="${r2(r * 1.3)}" ${FONT} fill="#fff">?</text></g>`;
// Question marks that take turns popping, until the card leaves.
function qTurns(L, ids, at, t, step = 0.9) {
  const n = Math.max(1, Math.floor((t.leave - at) / (step * ids.length)));
  for (let k = 0; k < Math.min(n, 40); k++) ids.forEach((id, i) => {
    const s = at + (k * ids.length + i) * step;
    L.push(`      tl.fromTo("#${id}", { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2.2)", immediateRender: false }, ${r2(s)});`);
    L.push(`      tl.to("#${id}", { opacity: 0.25, scale: 0.85, duration: 0.3 }, ${r2(s + step - 0.25)});`);
  });
}
// The thinker: a cast member at the side who thinks, then looks, again and again.
function thinker(L, p, who_, t, a, b) {
  for (let s = t.go, k = 0; s < t.leave && k < 20; s += 2.4, k++) pose(L, p, who_, s, k % 2 ? b : a);
}
function quizStroke(ch, marks, actor = "jessica", poses = ["think", "ready"]) {
  return (p, t) => {
    const { L, g } = start(t);
    const X = 150, Y = 80, S = 360;
    const svg = shell(p, `${desk(p)}
      ${paper(p, square(X, Y, S))}
      ${ghost(`${p}-gh`, ch, X, Y, S)}
      ${marks.map(([mx, my], i) => qmark(`${p}-q${i}`, r2(X + (mx / 100) * S), r2(Y + (my / 100) * S), 30, COLS[i % COLS.length])).join("")}
      ${who(p, actor, 640, 590, 250, true)}`, TW, TH);
    drawOn(L, p, t);
    breathe(L, q(p, actor), t.at, t);
    thinker(L, p, actor, t, ...poses);
    emote(L, q(p, actor), "q", g + 0.3);
    qTurns(L, marks.map((_, i) => `${p}-q${i}`), g + 0.4, t);
    return { svg, lines: L.join("\n") };
  };
}
const qHeng = quizStroke("十", [[22, 30], [64, 14]]);
const qPie = quizStroke("人", [[30, 30], [76, 62]]);
const qClose = quizStroke("日", [[50, 50]]);

function quizXiu(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${desk(p)}
    ${tile(p, `${p}-xiu`, 330, 260, 280, "休", "#DFF5E4").replace(' opacity="0"', "")}
    <g id="${p}-lens"><circle cx="0" cy="0" r="62" fill="#ffffff" fill-opacity="0.35" stroke="#7a5cd6" stroke-width="12"/><rect x="40" y="40" width="22" height="80" rx="10" fill="#9a6a44" transform="rotate(-45 40 40)"/></g>
    ${qmark(`${p}-q0`, 160, 120)}${qmark(`${p}-q1`, 500, 120, 30, "#54ADF4")}
    ${who(p, "chris", 640, 590, 250, true)}`, TW, TH);
  drawOn(L, p, t);
  breathe(L, q(p, "chris"), t.at, t);
  thinker(L, p, "chris", t, "think", "look");
  // the magnifying glass looks over the left half, then the right, again and again
  L.push(`      tl.fromTo("#${p}-lens", { x: 240, y: 240 }, { x: 420, y: 270, duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g), 3.2)}, immediateRender: false }, ${r2(g)});`);
  qTurns(L, [`${p}-q0`, `${p}-q1`], g + 0.5, t, 1.6);
  return { svg, lines: L.join("\n") };
}

function quizJia(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${desk(p)}
    ${paper(p, roof(`${p}-roof`, 330, 200))}
    <g id="${p}-cloth"><path d="M210 420 Q220 300 330 290 Q440 300 450 420 Q420 410 390 420 Q360 410 330 420 Q300 410 270 420 Q240 410 210 420Z" fill="#C294FF" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M260 330 Q290 315 320 325" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.6"/></g>
    ${qmark(`${p}-q0`, 330, 350, 34, "#F57FA8")}
    ${who(p, "jessica", 640, 590, 250, true)}`, TW, TH);
  drawOn(L, p, t);
  breathe(L, q(p, "jessica"), t.at, t);
  thinker(L, p, "jessica", t, "think", "ready");
  // something under the cloth wriggles
  L.push(`      tl.to("#${p}-cloth", { x: 6, rotation: 1.5, svgOrigin: "330 420", duration: 0.12, yoyo: true, repeat: 7 }, ${r2(g + 0.4)});`);
  for (let s = g + 3, k = 0; s < t.leave && k < 20; s += 3, k++) L.push(`      tl.to("#${p}-cloth", { x: -5, rotation: -1.2, svgOrigin: "330 420", duration: 0.12, yoyo: true, repeat: 5 }, ${r2(s)});`);
  qTurns(L, [`${p}-q0`], g + 0.6, t, 1.5);
  return { svg, lines: L.join("\n") };
}

function quizHao(p, t) {
  const { L, g } = start(t);
  const X = 150, Y = 80, S = 360;
  const svg = shell(p, `${desk(p)}
    ${paper(p, square(X, Y, S))}
    <g transform="translate(${X} ${Y}) scale(${r2(S / 100)})">${STROKES["好"].slice(0, 3).map((d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${STROKE_W["好"]}" stroke-linecap="round" stroke-linejoin="round"/>`).join("")}</g>
    <rect id="${p}-box" x="${X + S / 2 + 8}" y="${Y + 20}" width="${S / 2 - 28}" height="${S - 40}" rx="14" fill="#FFE0EA" stroke="#F57FA8" stroke-width="5" stroke-dasharray="14 10"/>
    ${qmark(`${p}-q0`, X + (3 * S) / 4 - 4, Y + S / 2, 40, "#F57FA8")}
    <text x="${X + S / 4}" y="${Y + S + 52}" text-anchor="middle" font-size="40" ${HAN} fill="#3a8fd6">女</text>
    <text x="${X + (3 * S) / 4}" y="${Y + S + 52}" text-anchor="middle" font-size="40" ${HAN} fill="#e0577f">？</text>
    ${who(p, "chris", 640, 590, 250, true)}`, TW, TH);
  drawOn(L, p, t);
  breathe(L, q(p, "chris"), t.at, t);
  thinker(L, p, "chris", t, "think", "point");
  L.push(`      tl.to("#${p}-box", { attr: { "stroke-dashoffset": -48 }, duration: 1, ease: "none", repeat: ${Math.max(1, Math.ceil(t.leave - g))} }, ${r2(g)});`);
  qTurns(L, [`${p}-q0`], g + 0.4, t, 1.4);
  return { svg, lines: L.join("\n") };
}

export const HANZI_STORY_SCENES = {
  "hz-jessica-card": jessicaCardScene,
  "hz-stroke-order": strokeOrderScene,
  "hz-ryan-race": ryanRaceScene,
  "hz-xiu-tree": xiuTreeScene,
  "hz-ming-sun-moon": mingSunMoonScene,
  "hz-jia-home": jiaHomeScene,
  "hz-card-done": cardDoneScene,
  "hz-t-heng-shu": hengShu,
  "hz-t-pie-na": pieNa,
  "hz-t-top-down": topDown,
  "hz-t-left-right": leftRight,
  "hz-t-middle": middleFirst,
  "hz-t-close": closeLast,
  "hz-t-ming": ming,
  "hz-t-xiu": xiu,
  "hz-t-kan": kan,
  "hz-t-jia": jia,
  "hz-t-zi": zi,
  "hz-t-xue": xue,
  "hz-e-peng": peng,
  "hz-e-you": you,
  "hz-e-wo": wo,
  "hz-e-xin": xin,
  "hz-a-hello": helloScene,
  "hz-a-name": nameScene,
  "hz-q-heng": qHeng,
  "hz-q-pie": qPie,
  "hz-q-close": qClose,
  "hz-q-xiu": quizXiu,
  "hz-q-jia": quizJia,
  "hz-q-hao": quizHao,
  ...HANZI_ICONS,
};
