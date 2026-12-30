import { pose } from "./story-poses.js";
import { KIT, PINK, BLUE, who, kai, kaiPen, writeKai, wipeKai, strokeCount, square, strokeCard, joinCard, wordCard, orderQuiz, blankQuiz, iconOf, say, loops, turns } from "./hanzi-kai.js";
// The drawings of 「小一上・人物同身體」, the first unit of the primary Chinese character course, in the Lango Book A
// look with the cast of 「Jessica 學寫字」. The character cards come from the kit in hanzi-kai.js. Live player only.
//
// Lesson 1, 「人企喺度」 (lessons/hanzi-p1-01-ren.json):
// Dan is the lead: he cannot find his place in class, and the board that would tell him has lost three characters.
//   p1-welcome      the wind takes three sheets off the welcome board, 每＿＿都有＿; Dan wonders where his chair is
//   p1-dan-shapes   Dan stands (人), spreads his arms (大), gets a bar over his head (天) or a ball at his feet (太)
//   p1-ren-slim     Dan's 人 is too wide to stand beside 也, so it slims down into 亻: 他
//   p1-wei-zhu      Dan standing in his place: 亻 + 立 = 位; Chris at home: 亻 + 主 = 住
//   p1-board-done   Ryan writes what Dan calls out, 每個人都有位, and Dan finds the chair with his name
//   p1-s-*          stroke cards (人 大 天 太); p1-j-* 亻 cards (你 他 們 個 位 住); p1-w-* word cards
//   p1-a-hello      the lead of the lesson says hello; the others stand behind
//   p1-q-*          quiz pictures (they only ask); p1-a-say the closing question
const { INK, CREAM, FONT, SKIN, r2, drawOn, room, paper, q, breathe, hop, shake, emote, pop, fade, bubble, pill, pillIn, burst, confetti, shell, start } = KIT;

// ---- Paper props -------------------------------------------------------------------------------------------------
const chair = (id, x, y, s = 1, c = "#F9B545") => `<g id="${id}"><g transform="translate(${x} ${y}) scale(${s})"><rect x="-46" y="-150" width="92" height="74" rx="14" fill="${c}"/><rect x="-40" y="-84" width="12" height="30" fill="#9a6a44"/><rect x="28" y="-84" width="12" height="30" fill="#9a6a44"/><rect x="-54" y="-62" width="108" height="20" rx="8" fill="${c}"/><rect x="-46" y="-42" width="12" height="42" rx="4" fill="#9a6a44"/><rect x="34" y="-42" width="12" height="42" rx="4" fill="#9a6a44"/></g></g>`;
// A chair with a name on its back.
const namedChair = (id, name, x, y, s = 1, c) => `<g id="${id}">${chair(`${id}-c`, x, y, s, c)}<rect x="${x - 38 * s}" y="${y - 134 * s}" width="${76 * s}" height="${40 * s}" rx="8" fill="#ffffff"/><text x="${x}" y="${y - 104 * s}" text-anchor="middle" font-size="${28 * s}" ${FONT} fill="${INK}">${name}</text></g>`;
const house = (id, x, y, s = 1) => `<g id="${id}"><g transform="translate(${x} ${y}) scale(${s})"><rect x="-120" y="-170" width="240" height="170" rx="8" fill="#FFF3C4"/><path d="M-150 -160 L0 -280 L150 -160Z" fill="#e0393e"/><rect x="60" y="-268" width="30" height="56" fill="#b52c33"/><rect x="-28" y="-96" width="58" height="96" rx="8" fill="#9a6a44"/><circle cx="18" cy="-46" r="5" fill="#ffd54a"/></g></g>`;
const windowPane = (id, x, y, w = 58) => `<g id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${w}" rx="6" fill="#ffe08a" stroke="#9a6a44" stroke-width="6"/><path d="M${x + w / 2} ${y} V${y + w} M${x} ${y + w / 2} H${x + w}" stroke="#9a6a44" stroke-width="5"/></g>`;
const apple = (id, x, y, s = 1) => `<g id="${id}" opacity="0"><g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -22 C-18 -38 -48 -26 -44 6 C-42 36 -18 48 0 38 C18 48 42 36 44 6 C48 -26 18 -38 0 -22Z" fill="#e0393e"/><path d="M0 -22 Q-2 -40 10 -50" fill="none" stroke="#7a4b2a" stroke-width="6" stroke-linecap="round"/><path d="M8 -38 Q30 -54 40 -36 Q22 -26 8 -38Z" fill="#5aa84e"/><ellipse cx="-22" cy="-4" rx="7" ry="12" fill="#ff9aa0"/></g></g>`;
const ball = (id, x, y, r = 24) => `<g id="${id}" opacity="0"><circle cx="${x}" cy="${y}" r="${r}" fill="#e0393e"/><path d="M${x - r} ${y} Q${x} ${y - r * 0.7} ${x + r} ${y}" fill="none" stroke="#fff" stroke-width="4"/></g>`;
const lady = (id, x, y, s = 1) => `<g id="${id}"><g transform="translate(${x} ${y}) scale(${s})">
  <rect x="-24" y="-60" width="15" height="56" rx="6" fill="${SKIN}"/><rect x="9" y="-60" width="15" height="56" rx="6" fill="${SKIN}"/><path d="M-32 -4 Q-30 -14 -8 -10 L-8 0 L-32 0Z M32 -4 Q30 -14 8 -10 L8 0 L32 0Z" fill="#7a4b9a"/>
  <path d="M-34 -178 Q0 -194 34 -178 L62 -54 Q0 -34 -62 -54Z" fill="#8a6bd1"/><path d="M-32 -170 Q-64 -130 -52 -96" fill="none" stroke="#8a6bd1" stroke-width="20" stroke-linecap="round"/><path d="M32 -170 Q66 -134 56 -100" fill="none" stroke="#8a6bd1" stroke-width="20" stroke-linecap="round"/>
  <circle cx="-52" cy="-90" r="10" fill="${SKIN}"/><circle cx="56" cy="-92" r="10" fill="${SKIN}"/><rect x="38" y="-88" width="40" height="36" rx="8" fill="#F57FA8"/><path d="M46 -88 Q58 -110 70 -88" fill="none" stroke="#c65b84" stroke-width="5"/>
  <circle cx="0" cy="-300" r="24" fill="#4a332a"/><circle cx="0" cy="-236" r="58" fill="${SKIN}"/><path d="M-59 -230 Q-62 -298 0 -298 Q62 -298 59 -230 Q44 -268 0 -266 Q-44 -268 -59 -230Z" fill="#4a332a"/>
  <circle cx="-20" cy="-232" r="6" fill="${INK}"/><circle cx="20" cy="-232" r="6" fill="${INK}"/><circle cx="-34" cy="-214" r="9" fill="#f7a8b8"/><circle cx="34" cy="-214" r="9" fill="#f7a8b8"/><path d="M-14 -208 Q0 -194 14 -208" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
  <path d="M-24 -178 Q0 -160 24 -178" fill="none" stroke="#ffffff" stroke-width="7" stroke-dasharray="1 11" stroke-linecap="round"/></g></g>`;

// ---- Lesson 1: the story -----------------------------------------------------------------------------------------
// The welcome board: six paper squares in a row, 每 個 人 都 有 位. The three in `gaps` are today's.
const BOARD = [..."每個人都有位"], GAPS = [1, 2, 5];
const board = (p, x, y, s) => {
  const step = s + 10, w = BOARD.length * step + 30;
  return `${paper(p, `<rect x="${x - 20}" y="${y - 20}" width="${w}" height="${s + 40}" rx="18" fill="#9a6a44"/><rect x="${x - 8}" y="${y - 8}" width="${w - 24}" height="${s + 16}" rx="10" fill="#FFF7E3"/>`)}
    ${BOARD.map((_, i) => square(x + i * step, y, s)).join("")}`;
};
const boardX = (x, s, i) => x + i * (s + 10);

function welcomeScene(p, t) {
  const { L, g } = start(t);
  const X = 215, Y = 92, S = 104;
  const svg = shell(p, `${room(p, "corridor")}
    ${board(p, X, Y, S)}
    ${BOARD.map((c, i) => (GAPS.includes(i) ? "" : `<g id="${p}-h${i}">${kai(`${p}-c${i}`, c, boardX(X, S, i), Y, S)}</g>`)).join("")}
    ${GAPS.map((i, k) => `<g id="${p}-gap${k}" opacity="0"><rect x="${boardX(X, S, i) + 7}" y="${Y + 7}" width="${S - 14}" height="${S - 14}" rx="10" fill="#fff3c4" stroke="#e0577f" stroke-width="5" stroke-dasharray="12 9"/><text x="${boardX(X, S, i) + S / 2}" y="${Y + S / 2 + 22}" text-anchor="middle" font-size="62" ${FONT} fill="#e0577f">?</text></g>`).join("")}
    ${who(p, "dan", 430, 510, 245, false, 3)}${who(p, "ryan", 785, 510, 240, true)}
    <g id="${p}-think" opacity="0"><circle cx="352" cy="330" r="9" fill="${CREAM}"/><circle cx="330" cy="318" r="14" fill="${CREAM}"/><path d="M130 330 Q92 300 130 268 Q136 226 190 234 Q236 206 270 240 Q320 246 312 292 Q324 336 276 346 Q240 376 204 354 Q152 368 130 330Z" fill="${CREAM}"/>${chair(`${p}-chair`, 194, 348, 0.62)}<text x="264" y="318" text-anchor="middle" font-size="58" ${FONT} fill="#e0577f">?</text></g>
    ${bubble(p, `${p}-say`, 505, 236, 220, 62, 520, `<text x="615" y="278" text-anchor="middle" font-size="30" ${FONT} fill="${INK}">我個位喺邊？</text>`)}
    ${bubble(p, `${p}-say2`, 850, 236, 210, 62, 868, `<text x="955" y="278" text-anchor="middle" font-size="30" ${FONT} fill="${INK}">補返啲字！</text>`)}
    ${GAPS.map((i, k) => `<g id="${p}-sheet${k}"><rect x="${boardX(X, S, i) + 3}" y="${Y + 3}" width="${S - 6}" height="${S - 6}" rx="8" fill="#ffffff" stroke="#e4d9c4" stroke-width="3"/></g>`).join("")}
    <g id="${p}-wind" opacity="0" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round"><path d="M60 96 H300 Q352 94 344 60 Q328 34 304 58"/><path d="M110 236 H470 Q520 236 512 206 Q498 184 478 204"/><path d="M40 170 H230"/></g>
    ${pill(p, `${p}-pill`, 550, 40, "歡迎牌仲差三個字", PINK, 34)}`);
  drawOn(L, p, t);
  ["dan", "ryan"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.25, t, 1.5 + i * 0.1));
  // while the question is asked: a gust takes three sheets off the board
  const gust = t.at + 0.9;
  L.push(`      tl.fromTo("#${p}-wind", { opacity: 0, x: -260 }, { opacity: 1, x: 60, duration: 0.7, ease: "power1.out", immediateRender: false }, ${r2(gust)});`);
  L.push(`      tl.to("#${p}-wind", { opacity: 0, x: 420, duration: 0.8, ease: "power1.in" }, ${r2(gust + 0.7)});`);
  GAPS.forEach((i, k) => {
    const at = gust + 0.35 + k * 0.22, cx = boardX(X, S, i) + S / 2;
    L.push(`      tl.to("#${p}-sheet${k}", { x: ${r2((1300 - cx) * 0.45)}, y: ${[120, -60, 90][k]}, rotation: ${[140, -120, 160][k]}, svgOrigin: "${cx} ${Y + S / 2}", duration: 0.6, ease: "power1.in" }, ${r2(at)});`);
    L.push(`      tl.to("#${p}-sheet${k}", { x: ${1330 - cx}, y: ${[-40, 70, -30][k]}, rotation: ${[320, -300, 350][k]}, opacity: 0, duration: 0.7, ease: "none" }, ${r2(at + 0.6)});`);
    L.push(`      tl.to("#${p}-gap${k}", { opacity: 1, duration: 0.25 }, ${r2(at + 0.3)});`);
  });
  // go: Dan wonders where his place is; Ryan knows how to find out
  emote(L, q(p, "dan"), "q", g + 0.2, g + 3.2);
  pop(L, `#${p}-think`, g + 0.4);
  pop(L, `#${p}-say`, g + 0.8);
  shake(L, `#${p}-chair`, g + 1.4, 5);
  pose(L, p, "ryan", g + 3.4, "rush");
  pop(L, `#${p}-say2`, g + 3.4);
  hop(L, q(p, "ryan"), g + 3.4, 24, 2);
  pose(L, p, "dan", g + 5, "stretch");
  hop(L, q(p, "dan"), g + 5, 22, 1);
  pillIn(L, `#${p}-pill`, g + 5.4);
  for (let s = g + 8, k = 0; k < loops(t, s, 5); k++, s += 5) {
    GAPS.forEach((_, j) => L.push(`      tl.to("#${p}-gap${j}", { y: -10, duration: 0.22, yoyo: true, repeat: 1, ease: "power2.out" }, ${r2(s + j * 0.25)});`));
    pose(L, p, "dan", s + 1, "clap");
    shake(L, `#${p}-chair`, s + 1.2, 5);
    pose(L, p, "dan", s + 3, "stretch");
  }
  return { svg, lines: L.join("\n") };
}

// Dan makes the shapes; the character lifts off him and lands on the paper square.
function danShapesScene(p, t) {
  const { L, g } = start(t);
  const X = 560, Y = 80, S = 330, DX = 330, DY = 500, DH = 340;
  const chars = ["人", "大", "天", "太"], INKS = [PINK, BLUE, "#8a6bd1", "#c9481f"], step = 2.6;
  // the character lies over Dan: its box as tall as he is, centred on him
  const over = { x: DX - 185 - X, y: DY - 345 - Y, scale: 370 / S };
  const svg = shell(p, `${room(p, "playroom")}
    ${paper(p, square(X, Y, S))}
    ${who(p, "dan", DX, DY, DH, false, 3)}
    <g id="${p}-bar" opacity="0"><rect x="${DX - 80}" y="${DY - DH - 28}" width="160" height="24" rx="12" fill="#54ADF4" stroke="#fff" stroke-width="4"/></g>
    ${ball(`${p}-ball`, DX, DY - 22, 24)}
    ${chars.map((c, i) => kai(`${p}-k${i}`, c, X, Y, S, { color: INKS[i], hidden: true })).join("")}
    ${chars.map((c, i) => `<g id="${p}-t${i}" opacity="0"><rect x="${X + i * 84}" y="${Y + S + 16}" width="76" height="76" rx="12" fill="${CREAM}" stroke="${INKS[i]}" stroke-width="5"/>${kai(`${p}-tk${i}`, c, X + i * 84 + 6, Y + S + 22, 64)}</g>`).join("")}
    ${who(p, "ryan", 1000, 505, 235, true)}`);
  drawOn(L, p, t);
  breathe(L, q(p, "dan"), t.at, t);
  breathe(L, q(p, "ryan"), t.at + 0.3, t);
  const play = (at, first) => {
    chars.forEach((_, i) => {
      const s = at + i * step;
      pose(L, p, "dan", s, i === 0 ? "clap" : "stretch");
      if (i) hop(L, q(p, "dan"), s, 16, 1);
      if (i === 2) L.push(`      tl.fromTo("#${p}-bar", { opacity: 0, y: -90 }, { opacity: 1, y: 0, duration: 0.45, ease: "bounce.out", immediateRender: false }, ${r2(s)});`);
      if (i === 3) {
        L.push(`      tl.to("#${p}-bar", { opacity: 0, y: -90, duration: 0.3 }, ${r2(s - 0.2)});`);
        L.push(`      tl.fromTo("#${p}-ball", { opacity: 1, x: -190, rotation: -360, transformOrigin: "50% 50%" }, { x: 0, rotation: 0, duration: 0.7, ease: "power2.out", immediateRender: false }, ${r2(s)});`);
      }
      L.push(`      tl.fromTo("#${p}-k${i}", { opacity: 0, x: ${r2(over.x)}, y: ${r2(over.y)}, scale: ${r2(over.scale)}, svgOrigin: "${X} ${Y}" }, { opacity: 0.85, duration: 0.35, immediateRender: false }, ${r2(s + 0.6)});`);
      L.push(`      tl.to("#${p}-k${i}", { opacity: 1, x: 0, y: 0, scale: 1, duration: 0.6, ease: "power2.inOut" }, ${r2(s + 1.15)});`);
      if (i < 3) L.push(`      tl.to("#${p}-k${i}", { opacity: 0, duration: 0.25 }, ${r2(s + step + 0.4)});`);
      if (first) pop(L, `#${p}-t${i}`, s + 1.7);
      else L.push(`      tl.to("#${p}-t${i}", { y: -10, duration: 0.2, yoyo: true, repeat: 1 }, ${r2(s + 1.7)});`);
      pose(L, p, "ryan", s + 0.7, "rush");
      pose(L, p, "ryan", s + 1.8, "approve");
    });
  };
  play(g + 0.2, true);
  const every = chars.length * step + 3;
  for (let k = 0, s = g + 0.2 + every; k < loops(t, s, every); k++, s += every) {
    L.push(`      tl.to("#${p}-k3, #${p}-ball", { opacity: 0, duration: 0.3 }, ${r2(s - 0.5)});`);
    play(s, false);
  }
  return { svg, lines: L.join("\n") };
}

// 人 is too wide to stand beside 也; it slims down into 亻 and the two make 他.
function renSlimScene(p, t) {
  const { L, g } = start(t);
  const X = 385, Y = 80, S = 330;
  const svg = shell(p, `${room(p, "classroom")}
    ${paper(p, square(X, Y, S))}
    ${kai(`${p}-ye`, "他", X, Y, S, { idx: [2, 3, 4], color: BLUE })}
    ${kai(`${p}-ren`, "人", X - 150, Y + 60, 250, { color: PINK })}
    ${kai(`${p}-slim`, "他", X, Y, S, { idx: [0, 1], color: PINK, hidden: true })}
    ${who(p, "dan", 190, 508, 255, false, 3)}${who(p, "ryan", 870, 508, 255, true)}
    ${bubble(p, `${p}-say`, 14, 160, 210, 64, 180, `<text x="119" y="203" text-anchor="middle" font-size="31" ${FONT} fill="${INK}">迫唔入呀！</text>`)}
    ${bubble(p, `${p}-say2`, 738, 150, 262, 64, 870, `<text x="869" y="193" text-anchor="middle" font-size="31" ${FONT} fill="${INK}">要減肥先得啦！</text>`)}
    ${pill(p, `${p}-pill`, X + S / 2, 455, "人 變 亻（企人邊）", "#8a6bd1", 34)}
    ${burst(p, L, "bz", X + S / 2, Y + S / 2, g + 5.3, 8, 190)}`);
  drawOn(L, p, t);
  breathe(L, q(p, "dan"), t.at, t);
  breathe(L, q(p, "ryan"), t.at + 0.3, t, 1.6);
  L.push(`      tl.set("#${p}-ren", { x: -70 }, ${t.at});`);
  // go: 人 pushes in, bumps into 也 and bounces back, twice
  pose(L, p, "dan", g + 0.2, "stretch");
  [0.3, 1.3].forEach((d) => {
    L.push(`      tl.to("#${p}-ren", { x: 20, duration: 0.4, ease: "power2.in" }, ${r2(g + d)});`);
    L.push(`      tl.to("#${p}-ren", { x: -50, duration: 0.35, ease: "back.out(2)" }, ${r2(g + d + 0.42)});`);
    shake(L, `#${p}-ye`, g + d + 0.4, 5);
  });
  pose(L, p, "dan", g + 2.2, "clap");
  shake(L, q(p, "dan"), g + 2.2, 5);
  pop(L, `#${p}-say`, g + 2.2);
  emote(L, q(p, "dan"), "sad", g + 2.3, g + 5);
  pose(L, p, "ryan", g + 3.4, "boast");
  pop(L, `#${p}-say2`, g + 3.4);
  // it breathes in, gets thin and becomes 亻
  fade(L, `#${p}-say`, g + 5, 0, 0.3);
  L.push(`      tl.to("#${p}-ren", { x: 0, scaleX: 0.55, svgOrigin: "${X - 25} ${Y + 185}", duration: 0.7, ease: "power1.inOut" }, ${r2(g + 4.2)});`);
  L.push(`      tl.to("#${p}-ren", { opacity: 0, x: 70, duration: 0.35 }, ${r2(g + 4.9)});`);
  L.push(`      tl.fromTo("#${p}-slim", { opacity: 0, x: -90 }, { opacity: 1, x: 0, duration: 0.45, ease: "back.out(1.6)" }, ${r2(g + 4.95)});`);
  pose(L, p, "dan", g + 5.4, "stretch");
  pose(L, p, "ryan", g + 5.6, "approve");
  hop(L, q(p, "dan"), g + 5.4, 24, 2);
  pillIn(L, `#${p}-pill`, g + 5.7);
  for (let k = 0, s = g + 10; k < loops(t, s, 6); k++, s += 6) {
    L.push(`      tl.to("#${p}-slim", { x: -34, duration: 0.35, yoyo: true, repeat: 1, repeatDelay: 0.5, ease: "power1.inOut" }, ${r2(s)});`);
    L.push(`      tl.to("#${p}-ye", { x: 34, duration: 0.35, yoyo: true, repeat: 1, repeatDelay: 0.5, ease: "power1.inOut" }, ${r2(s)});`);
    pose(L, p, "dan", s, "clap");
    pose(L, p, "dan", s + 1.2, "stretch");
  }
  return { svg, lines: L.join("\n") };
}

// Two places: Dan stands by his chair (位), Chris stands at home (住).
function weiZhuScene(p, t) {
  const { L, g } = start(t);
  const S = 220, X1 = 320, X2 = 560, Y = 70;
  const svg = shell(p, `${room(p, "park")}
    ${paper(p, chair(`${p}-chair`, 118, 500, 1.15))}${paper(p, house(`${p}-house`, 985, 500, 0.85))}
    ${windowPane(`${p}-win`, 1024, 392, 46)}
    ${who(p, "dan", 225, 508, 235, false, 1)}${who(p, "chris", 855, 510, 235)}
    ${[["位", X1, "a"], ["住", X2, "b"]].map(([c, x, k]) => `${paper(p, square(x, Y, S))}${kai(`${p}-${k}l`, c, x, Y, S, { idx: [0, 1], color: PINK })}${kai(`${p}-${k}r`, c, x, Y, S, { idx: [2, 3, 4, 5, 6], color: BLUE })}`).join("")}
    ${pill(p, `${p}-p1`, X1 + S / 2, Y + S + 48, "亻 + 立 = 位", "#8a6bd1", 28)}${pill(p, `${p}-p2`, X2 + S / 2, Y + S + 48, "亻 + 主 = 住", "#3FBFA5", 28)}`);
  drawOn(L, p, t);
  ["dan", "chris"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.3, t, 1.5 + i * 0.1));
  L.push(`      tl.set("#${p}-al, #${p}-bl", { x: -26 }, ${t.at});`, `      tl.set("#${p}-ar, #${p}-br", { x: 26 }, ${t.at});`);
  const slide = (k, at) => L.push(`      tl.to("#${p}-${k}l, #${p}-${k}r", { x: 0, duration: 0.5, ease: "back.in(1.5)" }, ${r2(at)});`);
  pose(L, p, "dan", g + 0.6, "clap");
  hop(L, q(p, "dan"), g + 0.6, 20, 1);
  slide("a", g + 1.2);
  pillIn(L, `#${p}-p1`, g + 1.8);
  pose(L, p, "chris", g + 3.4, "cheer");
  hop(L, q(p, "chris"), g + 3.4, 20, 1);
  L.push(`      tl.to("#${p}-win", { opacity: 0.45, duration: 0.3, yoyo: true, repeat: 5 }, ${r2(g + 3.4)});`);
  slide("b", g + 4);
  pillIn(L, `#${p}-p2`, g + 4.6);
  for (let k = 0, s = g + 9; k < loops(t, s, 7); k++, s += 7) {
    ["a", "b"].forEach((c, i) => {
      L.push(`      tl.to("#${p}-${c}l", { x: -26, duration: 0.3 }, ${r2(s + i * 2.5)});`, `      tl.to("#${p}-${c}r", { x: 26, duration: 0.3 }, ${r2(s + i * 2.5)});`);
      slide(c, s + i * 2.5 + 1);
    });
    hop(L, q(p, "dan"), s + 1.5, 18, 1);
    hop(L, q(p, "chris"), s + 4, 18, 1);
  }
  return { svg, lines: L.join("\n") };
}

function boardDoneScene(p, t) {
  const { L, g } = start(t);
  const X = 215, Y = 92, S = 104, per = 0.24;
  // the three new characters are written one after another
  const ends = [];
  let at = g + 0.4;
  GAPS.forEach((i) => { const s = at; at += strokeCount(BOARD[i]) * (per + 0.2) + 0.2; ends.push([s, at]); });
  const svg = shell(p, `${room(p, "corridor")}
    ${board(p, X, Y, S)}
    ${BOARD.map((c, i) => (GAPS.includes(i) ? kaiPen(`${p}-n${i}`, c, boardX(X, S, i), Y, S, { color: [PINK, BLUE, "#c9481f"][GAPS.indexOf(i)] }) : `<g id="${p}-h${i}">${kai(`${p}-c${i}`, c, boardX(X, S, i), Y, S)}</g>`)).join("")}
    ${who(p, "jessica", 120, 508, 225)}${who(p, "chris", 270, 508, 225)}${who(p, "tommy", 985, 512, 265)}${who(p, "ryan", 425, 510, 240)}
    <g id="${p}-seat" opacity="0">${paper(p, namedChair(`${p}-chair`, "Dan", 790, 512, 1.3))}</g>
    ${who(p, "dan", 610, 510, 270, false, 3)}
    ${bubble(p, `${p}-say`, 690, 222, 210, 60, 700, `<text x="795" y="263" text-anchor="middle" font-size="30" ${FONT} fill="${INK}">我有位喇！</text>`)}
    ${pill(p, `${p}-pill`, 550, 46, "歡迎大家！", "#3FBFA5", 38)}
    ${confetti(p, L, at + 1.6)}`);
  drawOn(L, p, t);
  ["dan", "ryan", "chris", "jessica", "tommy"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  // Dan calls out each character with his body, Ryan writes it down
  pose(L, p, "ryan", g + 0.2, "rush");
  GAPS.forEach((i, k) => {
    writeKai(L, `${p}-n${i}`, BOARD[i], ends[k][0], per);
    pose(L, p, "dan", ends[k][0], "stretch");
    hop(L, q(p, "dan"), ends[k][0], 18, 1);
    pose(L, p, "dan", ends[k][0] + 0.7, "clap");
  });
  // everyone has a place, and here is Dan's
  pose(L, p, "ryan", at + 0.1, "approve");
  L.push(`      tl.fromTo("#${p}-seat", { opacity: 0, y: -160 }, { opacity: 1, y: 0, duration: 0.6, ease: "bounce.out", immediateRender: false }, ${r2(at + 0.6)});`);
  pose(L, p, "chris", at + 0.6, "point");
  pose(L, p, "dan", at + 1.2, "stretch");
  pop(L, `#${p}-say`, at + 1.4);
  pose(L, p, "jessica", at + 1.5, "show");
  pose(L, p, "chris", at + 2.4, "cheer");
  pose(L, p, "tommy", at + 1.4, "magic");
  pillIn(L, `#${p}-pill`, at + 1.5);
  ["dan", "ryan", "chris", "jessica", "tommy"].forEach((w, i) => { hop(L, q(p, w), at + 1.6 + i * 0.12, 26, 3); emote(L, q(p, w), "love", at + 1.8 + i * 0.12, at + 5 + i * 0.1); });
  // the class reads along: each square lifts in turn
  for (let s = at + 6, k = 0; k < loops(t, s, 6); k++, s += 6) BOARD.forEach((_, i) =>
    L.push(`      tl.to("#${p}-${GAPS.includes(i) ? "n" : "h"}${i}", { y: -14, duration: 0.24, yoyo: true, repeat: 1, ease: "power2.out" }, ${r2(s + i * 0.5)});`));
  return { svg, lines: L.join("\n") };
}

// ---- Lesson 1: the character cards ---------------------------------------------------------------------------------
const danCard = (ch, rule, color, speak, done, extra = {}) => strokeCard(ch, { rule, color, speak, actor: "dan", busy: "clap", idle: "clap", done, ...extra });
const ren = danCard("人", "先撇，後捺", "#e0577f", "我企直！", "clap");
const da = danCard("大", "一橫，再撇捺", "#2f7fc4", "我好大！", "stretch");
const tian = danCard("天", "大字上面加一橫", "#8a6bd1", "頂住個天！", "stretch", {
  props: (p) => `<g id="${p}-sky" opacity="0"><rect x="510" y="222" width="220" height="24" rx="12" fill="#54ADF4" stroke="#fff" stroke-width="4"/></g>`,
  act: (L, p, at) => L.push(`      tl.fromTo("#${p}-sky", { opacity: 0, y: -70 }, { opacity: 1, y: 0, duration: 0.5, ease: "bounce.out", immediateRender: false }, ${r2(at)});`),
  reset: (L, p, at) => fade(L, `#${p}-sky`, at, 0, 0.3),
});
const tai = danCard("太", "最後先寫嗰一點", "#c9481f", "仲有一點！", "stretch", {
  front: (p) => ball(`${p}-ball`, 620, 566, 24),
  act: (L, p, at) => L.push(`      tl.fromTo("#${p}-ball", { opacity: 1, x: 200, rotation: 360, transformOrigin: "50% 50%" }, { x: 0, rotation: 0, duration: 0.8, ease: "power2.out", immediateRender: false }, ${r2(at)});`),
  reset: (L, p, at) => fade(L, `#${p}-ball`, at, 0, 0.3),
});

const ni = joinCard("你", "尔", {
  speak: "你好！",
  picture: (p) => `${who(p, "chris", 555, 585, 290)}${who(p, "dan", 715, 585, 235, true, 1)}`,
  poses: [["chris", 0.2, "look"], ["chris", 2.7, "point"], ["dan", 0.3, "rest"], ["dan", 3.2, "stretch"]],
  act: (L, p, at) => hop(L, q(p, "dan"), at + 0.6, 18, 1),
});
const ta = joinCard("他", "也", {
  speak: "他係 Ryan！",
  picture: (p) => `${who(p, "ryan", 735, 420, 165)}${who(p, "chris", 545, 585, 290)}`,
  poses: [["chris", 0.2, "think"], ["chris", 2.7, "point"], ["ryan", 0.3, "boast"], ["ryan", 3.3, "approve"]],
  act: (L, p, at) => hop(L, q(p, "ryan"), at + 0.7, 18, 1),
});
const men = joinCard("們", "門", {
  speak: "好多人呀！",
  picture: (p) => `${who(p, "jessica", 510, 585, 245)}${who(p, "chris", 720, 585, 245)}${who(p, "dan", 615, 590, 225, false, 1)}`,
  poses: [["dan", 0.2, "rest"], ["dan", 2.7, "stretch"], ["chris", 0.2, "look"], ["chris", 2.9, "cheer"], ["jessica", 0.2, "ready"], ["jessica", 2.8, "show"]],
  act: (L, p, at) => ["jessica", "dan", "chris"].forEach((w, i) => hop(L, q(p, w), at + i * 0.2, 22, 1)),
});
const ge = joinCard("個", "固", {
  speak: "一個、兩個！",
  picture: (p) => `${who(p, "ryan", 560, 585, 280)}${paper(p, `<rect x="640" y="500" width="150" height="20" rx="8" fill="#9a6a44"/>`)}${apple(`${p}-a0`, 686, 460, 0.8)}${apple(`${p}-a1`, 752, 460, 0.8)}`,
  poses: [["ryan", 0.2, "boast"], ["ryan", 3, "approve"]],
  act: (L, p, at) => { fade(L, `#${p}-a0, #${p}-a1`, at - 1, 0, 0.2); pop(L, `#${p}-a0`, at + 0.3); pop(L, `#${p}-a1`, at + 1.2); },
});
const wei = joinCard("位", "立", {
  speak: "呢個係我位！",
  picture: (p) => `${paper(p, chair(`${p}-chair`, 560, 585, 1.25))}${who(p, "dan", 690, 588, 280, false, 1)}`,
  poses: [["dan", 0.2, "rest"], ["dan", 2.7, "clap"]],
  act: (L, p, at) => { hop(L, q(p, "dan"), at, 22, 1); L.push(`      tl.to("#${p}-chair", { y: -10, duration: 0.2, yoyo: true, repeat: 1 }, ${r2(at + 0.5)});`); },
});
const zhu = joinCard("住", "主", {
  speak: "我住喺度！",
  picture: (p) => `${paper(p, house(`${p}-house`, 665, 585, 0.92))}${windowPane(`${p}-win`, 712, 462, 46)}${who(p, "chris", 530, 588, 250)}`,
  poses: [["chris", 0.2, "look"], ["chris", 2.7, "cheer"]],
  act: (L, p, at) => { hop(L, q(p, "chris"), at, 22, 1); L.push(`      tl.to("#${p}-win", { opacity: 0.4, duration: 0.3, yoyo: true, repeat: 5 }, ${r2(at)});`); },
});

// ---- Lesson 1: the words ---------------------------------------------------------------------------------------------
const daren = wordCard("大人", {
  picture: (p) => `${who(p, "tommy", 330, 590, 340)}${who(p, "dan", 535, 590, 215, false, 1)}`,
  poses: [["tommy", 0.2, "teach"], ["tommy", 1.8, "present"], ["dan", 0.3, "rest"], ["dan", 2.2, "stretch"]],
  act: (L, p, at) => hop(L, q(p, "tommy"), at, 16, 1),
});
const DAYS = ["星期一", "星期二", "星期三"];
const tiantian = wordCard("天天", {
  color: "#8a6bd1", every: 6.6,
  picture: (p) => `${paper(p, `<rect x="180" y="290" width="250" height="250" rx="18" fill="#ffffff"/><rect x="180" y="290" width="250" height="60" rx="18" fill="#e0393e"/>`)}<path d="M240 278 V306 M370 278 V306" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
    ${DAYS.map((d, i) => `<g id="${p}-d${i}" opacity="0"><text x="305" y="466" text-anchor="middle" font-size="62" ${FONT} fill="${INK}">${d}</text></g>`).join("")}${who(p, "ryan", 580, 590, 300)}`,
  poses: [["ryan", 0.3, "rush"], ["ryan", 2.3, "approve"], ["ryan", 3.3, "rush"], ["ryan", 5.3, "approve"]],
  act: (L, p, at) => DAYS.forEach((_, i) => {
    L.push(`      tl.fromTo("#${p}-d${i}", { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.3, immediateRender: false }, ${r2(at + i * 1.7)});`);
    L.push(`      tl.to("#${p}-d${i}", { opacity: 0, y: -26, duration: 0.25 }, ${r2(at + i * 1.7 + 1.4)});`);
  }),
});
const taitai = wordCard("太太", {
  color: "#c9481f",
  picture: (p) => `${paper(p, lady(`${p}-lady`, 310, 588, 1.05))}${who(p, "dan", 540, 590, 235, true, 3)}${say(p, 400, 246, 260, 540, "陳太太，早晨！", 30)}`,
  poses: [["dan", 0.2, "clap"], ["dan", 1.2, "stretch"], ["dan", 4.6, "clap"]],
  act: (L, p, at) => { pop(L, `#${p}-say`, at); hop(L, `#${p}-lady`, at + 1, 14, 1); },
});
const nimen = wordCard("你們", {
  color: BLUE,
  picture: (p) => `${who(p, "tommy", 230, 590, 320, true)}${who(p, "jessica", 450, 590, 250)}${who(p, "dan", 600, 590, 235, false, 1)}`,
  poses: [["tommy", 0.2, "teach"], ["tommy", 1.2, "present"], ["jessica", 0.3, "ready"], ["jessica", 2, "show"], ["dan", 0.3, "rest"], ["dan", 2.2, "stretch"]],
  act: (L, p, at) => { hop(L, q(p, "jessica"), at + 1, 18, 1); hop(L, q(p, "dan"), at + 1.2, 18, 1); },
});
const tamen = wordCard("他們", {
  color: BLUE,
  picture: (p) => `${who(p, "ryan", 545, 500, 165)}${who(p, "dan", 670, 500, 158, false, 1)}${who(p, "chris", 300, 590, 325)}`,
  poses: [["chris", 0.2, "think"], ["chris", 1.2, "point"], ["ryan", 0.3, "boast"], ["ryan", 2.2, "approve"], ["dan", 0.3, "rest"], ["dan", 2.4, "stretch"]],
  act: (L, p, at) => { hop(L, q(p, "ryan"), at + 1, 18, 1); hop(L, q(p, "dan"), at + 1.2, 18, 1); },
});
const geren = wordCard("個人", {
  picture: (p) => `<g id="${p}-light"><path d="M400 232 L250 590 H550Z" fill="#ffe08a" opacity="0.75"/><ellipse cx="400" cy="588" rx="150" ry="18" fill="#ffd54a"/></g>${who(p, "ryan", 400, 590, 285)}${who(p, "chris", 135, 590, 190)}${who(p, "dan", 660, 590, 180, false, 1)}`,
  poses: [["ryan", 0.2, "boast"], ["ryan", 1.6, "approve"], ["chris", 0.3, "look"], ["chris", 2.2, "cheer"], ["dan", 0.3, "rest"], ["dan", 2.4, "clap"]],
  act: (L, p, at) => { L.push(`      tl.to("#${p}-light", { opacity: 0.5, duration: 0.3, yoyo: true, repeat: 3 }, ${r2(at)});`); hop(L, q(p, "ryan"), at + 0.4, 22, 2); },
});
const zuowei = wordCard("座位", {
  mine: ["位"], color: BLUE,
  picture: (p) => `${[190, 330, 470].map((x, i) => paper(p, chair(`${p}-ch${i}`, x, 588, 1.15, ["#F57FA8", "#F9B545", "#54ADF4"][i]))).join("")}${who(p, "dan", 625, 590, 270, false, 1)}`,
  poses: [["dan", 0.2, "rest"], ["dan", 1.2, "clap"], ["dan", 4.4, "stretch"]],
  act: (L, p, at) => [0, 1, 2].forEach((i) => L.push(`      tl.to("#${p}-ch${i}", { y: -16, duration: 0.2, yoyo: true, repeat: 1, ease: "power2.out" }, ${r2(at + i * 0.3)});`)),
});
const juzhu = wordCard("居住", {
  mine: ["住"], color: BLUE,
  picture: (p) => `${paper(p, house(`${p}-house`, 330, 588, 1.2))}${windowPane(`${p}-win`, 206, 440, 60)}${who(p, "chris", 580, 590, 280)}`,
  poses: [["chris", 0.2, "look"], ["chris", 1.4, "cheer"], ["chris", 5, "point"]],
  act: (L, p, at) => { L.push(`      tl.to("#${p}-win", { opacity: 0.4, duration: 0.3, yoyo: true, repeat: 5 }, ${r2(at)});`); hop(L, q(p, "chris"), at + 0.4, 18, 1); },
});

// ---- Lesson 1: the quizzes and the closing question ------------------------------------------------------------------
// Two halves make 們: 亻 stands there, the other half is under a cloth that wriggles.
function quizMen(p, t) {
  const { L, g } = start(t);
  const X = 130, Y = 70, S = 390;
  const svg = shell(p, `${KIT.page(p).replace(/width="1180"/g, 'width="880"').replace(/height="600"/g, 'height="680"')}
    ${paper(p, square(X, Y, S))}
    ${kai(`${p}-l`, "們", X, Y, S, { idx: [0, 1], color: PINK })}
    <g id="${p}-cloth"><path d="M${X + 120} ${Y + 350} Q${X + 118} ${Y + 90} ${X + 160} ${Y + 66} Q${X + 245} ${Y + 34} ${X + 330} ${Y + 66} Q${X + 372} ${Y + 90} ${X + 370} ${Y + 350} Q${X + 340} ${Y + 336} ${X + 308} ${Y + 350} Q${X + 276} ${Y + 336} ${X + 245} ${Y + 350} Q${X + 214} ${Y + 336} ${X + 182} ${Y + 350} Q${X + 150} ${Y + 336} ${X + 120} ${Y + 350}Z" fill="#C294FF"/><text x="${X + 245}" y="${Y + 262}" text-anchor="middle" font-size="150" ${FONT} fill="#ffffff">?</text></g>
    ${who(p, "chris", 645, 590, 260, true)}`, 800, 600);
  drawOn(L, p, t);
  breathe(L, q(p, "chris"), t.at, t);
  emote(L, q(p, "chris"), "q", g + 0.3);
  for (let s = g + 0.4, k = 0; s < t.leave - 1 && k < 25; s += 3, k++) {
    L.push(`      tl.to("#${p}-cloth", { rotation: 2, svgOrigin: "${X + 245} ${Y + 350}", duration: 0.12, yoyo: true, repeat: 5 }, ${r2(s)});`);
    pose(L, p, "chris", s, k % 2 ? "look" : "think");
  }
  return { svg, lines: L.join("\n") };
}

// The warm-up: the lesson's lead stands in front and says their name, the other three greet back.
const CHEER = { dan: "stretch", chris: "cheer", ryan: "approve", jessica: "show" }, REST = { dan: "clap", chris: "look", ryan: "boast", jessica: "ready" };
const NAMES = { dan: "Dan", chris: "Chris", ryan: "Ryan", jessica: "Jessica" };
export const helloFrom = (lead) => (p, t) => {
  const { L, g } = start(t);
  const w = lead === "jessica" ? 350 : 300; // the longest name needs a wider bubble
  const others = Object.keys(NAMES).filter((w) => w !== lead).map((w, i) => [w, [590, 740, 890][i], 215]);
  const svg = shell(p, `${room(p, "corridor")}
    ${others.map(([w, x, h]) => who(p, w, x, 508, h, true)).join("")}${who(p, lead, 330, 510, 330, false, lead === "dan" ? 3 : 0)}
    ${bubble(p, `${p}-say`, 430, 60, w, 76, 450, `<text x="${430 + w / 2}" y="110" text-anchor="middle" font-size="34" ${FONT} fill="${INK}">你好！我叫 ${NAMES[lead]}！</text>`)}
    ${bubble(p, `${p}-say2`, 760, 196, 170, 64, 770, `<text x="845" y="239" text-anchor="middle" font-size="31" ${FONT} fill="${INK}">早晨！</text>`, "#E3F7F1")}`);
  drawOn(L, p, t);
  [[lead], ...others].forEach(([w], i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  const once = (at) => {
    pose(L, p, lead, at, CHEER[lead]);
    hop(L, q(p, lead), at, 28, 2);
    others.forEach(([w], i) => { pose(L, p, w, at + 1.5 + i * 0.25, CHEER[w]); hop(L, q(p, w), at + 1.5 + i * 0.25, 20, 1); });
  };
  once(g + 0.2);
  pop(L, `#${p}-say`, g + 0.3);
  pop(L, `#${p}-say2`, g + 1.7);
  for (let k = 0, at = g + 7; k < loops(t, at, 7); k++, at += 7) {
    [[lead], ...others].forEach(([w]) => pose(L, p, w, at - 1, REST[w]));
    once(at);
  }
  return { svg, lines: L.join("\n") };
};

// "Say a sentence": today's characters float past the lead's speech bubble.
export const saySentence = (lead, chars) => (p, t) => {
  const { L, g } = start(t);
  const svg = shell(p, `${room(p, "classroom")}
    ${who(p, lead, 330, 508, 290, false, lead === "dan" ? 3 : 0)}${who(p, "tommy", 830, 510, 330)}
    ${bubble(p, `${p}-b`, 440, 60, 270, 190, 430, `<text x="575" y="236" text-anchor="middle" font-size="24" ${FONT} fill="#8a6bd1">用一個字講一句</text>`)}
    ${chars.map((c, i) => kai(`${p}-o${i}`, c, 510, 74, 130, { color: [PINK, "#8a6bd1", BLUE][i % 3], hidden: true })).join("")}`);
  drawOn(L, p, t);
  breathe(L, q(p, lead), t.at, t);
  breathe(L, q(p, "tommy"), t.at + 0.3, t, 1.6);
  pop(L, `#${p}-b`, g + 0.1);
  turns(L, chars.map((_, i) => `${p}-o${i}`), g + 0.5, t, 1.4);
  for (let s = g + 0.2, k = 0; s < t.leave && k < 20; s += 2.8, k++) { pose(L, p, lead, s, (k % 2 ? CHEER : REST)[lead]); pose(L, p, "tommy", s, k % 2 ? "teach" : "present"); }
  return { svg, lines: L.join("\n") };
};

// ---- Icons for the opening tiles and the closing rows ----------------------------------------------------------------
export const writeIcon = (ch, color) => iconOf(
  (p) => `${paper(p, square(48, 16, 146))}${kaiPen(`${p}-k`, ch, 48, 16, 146, { color, ghost: "#ece4da" })}`,
  (L, p, at, _, t) => {
    const every = strokeCount(ch) * 0.8 + 3;
    for (let s = at, k = 0; k < 9 && s < t.leave - every; k++, s += every) {
      if (k) wipeKai(L, `${p}-k`, ch, s - 0.5);
      writeKai(L, `${p}-k`, ch, s, 0.6);
    }
  });
export const joinIcon = (ch, split = 2) => iconOf(
  (p) => `${paper(p, square(48, 16, 146))}${kai(`${p}-l`, ch, 48, 16, 146, { idx: Array.from({ length: split }, (_, k) => k), color: PINK })}${kai(`${p}-r`, ch, 48, 16, 146, { idx: Array.from({ length: strokeCount(ch) - split }, (_, k) => k + split), color: BLUE })}`,
  (L, p, at, n) => {
    L.push(`      tl.fromTo("#${p}-l", { x: -20 }, { x: 0, duration: 0.8, ease: "power2.inOut", yoyo: true, repeat: ${n(3.2)}, repeatDelay: 0.8, immediateRender: false }, ${r2(at)});`);
    L.push(`      tl.fromTo("#${p}-r", { x: 20 }, { x: 0, duration: 0.8, ease: "power2.inOut", yoyo: true, repeat: ${n(3.2)}, repeatDelay: 0.8, immediateRender: false }, ${r2(at)});`);
  });

export const HANZI_P1_SCENES = {
  "p1-welcome": welcomeScene,
  "p1-dan-shapes": danShapesScene,
  "p1-ren-slim": renSlimScene,
  "p1-wei-zhu": weiZhuScene,
  "p1-board-done": boardDoneScene,
  "p1-s-ren": ren,
  "p1-s-da": da,
  "p1-s-tian": tian,
  "p1-s-tai": tai,
  "p1-j-ni": ni,
  "p1-j-ta": ta,
  "p1-j-men": men,
  "p1-j-ge": ge,
  "p1-j-wei": wei,
  "p1-j-zhu": zhu,
  "p1-w-daren": daren,
  "p1-w-tiantian": tiantian,
  "p1-w-taitai": taitai,
  "p1-w-nimen": nimen,
  "p1-w-tamen": tamen,
  "p1-w-geren": geren,
  "p1-w-zuowei": zuowei,
  "p1-w-juzhu": juzhu,
  "p1-q-da": orderQuiz("大"),
  "p1-q-men": quizMen,
  "p1-q-zhu": blankQuiz("我", "喺香港", ["位", "住"], { picture: (p) => `${paper(p, house(`${p}-house`, 330, 588, 0.82))}${windowPane(`${p}-win`, 372, 482, 42)}` }),
  "p1-q-tai": blankQuiz("陳", "太", ["大", "太", "天"], { actor: "ryan", poses: ["oops", "boast"], picture: (p) => paper(p, lady(`${p}-lady`, 330, 592, 0.76)) }),
  "p1-q-ta": blankQuiz("", "係 Ryan", ["你", "他"], { poses: ["think", "point"], picture: (p) => who(p, "ryan", 300, 590, 200) }),
  "p1-a-hello": helloFrom("dan"),
  "p1-a-say": saySentence("dan", ["你", "天", "住", "們", "大", "位"]),
  "icon-p1-ren": writeIcon("人", PINK),
  "icon-p1-tian": writeIcon("天", "#8a6bd1"),
  "icon-p1-ta": joinIcon("他"),
  "icon-p1-wei": joinIcon("位"),
};
