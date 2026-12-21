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
import { BOOK_A } from "./ai-scam.js";

const { INK, CREAM, FONT, COLS, r2, yoyos, ink, drawOn, room, page, paper, emotes, q, breathe, hop, tilt, lean, talk, shake,
  walkIn, emote, pop, fade, bob, bubble, pill, pillIn, burst, confetti, tick, redX, heart, parrot, flap, shell, start } = BOOK_A;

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

// Brush strokes, each drawn on in turn. A stroke is a path in a 100 x 100 box; the box is placed at (x, y), s wide.
const STROKES = {
  "十": ["M18 46 L82 46", "M50 12 L50 90"],
  "人": ["M52 14 Q50 52 16 86", "M46 46 Q62 72 86 86"],
  "日": ["M26 14 L26 88", "M26 14 L74 14 L74 88", "M26 50 L74 50", "M26 88 L74 88"],
};
function strokes(id, ch, x, y, s, color = INK, order = null) {
  const list = STROKES[ch], idx = order || list.map((_, i) => i);
  return `<g id="${id}" transform="translate(${x} ${y}) scale(${r2(s / 100)})">${idx.map((k) =>
    `<path id="${id}-s${k}" d="${list[k]}" fill="none" stroke="${color}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="200 200" stroke-dashoffset="200"/>`).join("")}</g>`;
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

export const HANZI_STORY_SCENES = {
  "hz-jessica-card": jessicaCardScene,
  "hz-stroke-order": strokeOrderScene,
  "hz-ryan-race": ryanRaceScene,
  "hz-xiu-tree": xiuTreeScene,
  "hz-ming-sun-moon": mingSunMoonScene,
  "hz-jia-home": jiaHomeScene,
  "hz-card-done": cardDoneScene,
};
