import { pose } from "./story-poses.js";
import { KIT, PINK, BLUE, who, kai, kaiPen, writeKai, wipeKai, strokeCount, square, strokeCard, joinCard, wordCard, blankQuiz, loops } from "./hanzi-kai.js";
import { helloFrom, saySentence, writeIcon, joinIcon } from "./hanzi-p1.js";
import { outdoor, land, cloud, sun, tree, rain, loop, frame, words } from "./hanzi-p1-props.js";
// Lesson 3 of the primary Chinese character course, 「水同三點水」 (lessons/hanzi-p1-03-shui.json): 水 河 海 洋 流 浪 汗 汁 冰 雨.
// Ryan is the lead: he takes an iced juice from the top of the hill to Jessica on the beach, and finds out that the river
// gets there better than his running does.
//   p1-3-hill    the hilltop, Jessica on the phone, a signpost with 海 and 河 on it
//   p1-3-run     Ryan runs down: sweat drips, juice drips; 汗 and 汁 both start with three dots
//   p1-3-river   the wet riverbank, a leaf on the water; Uncle Tommy's boat, 河 written on its sail
//   p1-3-beach   the beach, the juice still iced; 河水流，海浪大
//   p1-3-s-*     stroke cards (水 雨 流); p1-3-j-* two halves (冰 汁 汗 河 海 洋 浪); p1-3-w-* word cards
//   p1-3-q-*     quiz pictures (they only ask); p1-3-a-hello, p1-3-a-say
const { INK, FONT, r2, drawOn, paper, q, breathe, hop, shake, emote, pop, fade, bubble, pill, pillIn, burst, confetti, shell, start } = KIT;

const b = (p, id, x, y, w, tx, text, size = 28) => bubble(p, `${p}-${id}`, x, y, w, size + 32, tx, words(x + w / 2, y + size + 11, size, text));
// ---- Props ---------------------------------------------------------------------------------------------------------------
const drop = (id, x, y, s = 1, fill = "#54ADF4", op = 1) => `<g id="${id}" opacity="${op}"><path transform="translate(${x} ${y}) scale(${s})" d="M0 -16 Q13 2 11 10 A11 11 0 0 1 -11 10 Q-13 2 0 -16Z" fill="${fill}"/></g>`;
// A glass of iced juice, its foot at (x, y), about 92 tall; `full` is how high the juice stands (0 to 1).
const glass = (p, id, x, y, s = 1, full = 0.86, ice = 3) => {
  const top = r2(-78 * full);
  return `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}">${paper(p, `<path d="M-32 -84 H32 L24 0 H-24Z" fill="#eaf7ff"/><path d="M8 -84 L24 -122 L31 -119 L17 -84Z" fill="#e0577f"/>`)}
    <path d="M${r2(-28 - full * 1.6)} ${top} H${r2(28 + full * 1.6)} L22 -5 H-22Z" fill="#ff9f3f"/>
    ${[[-14, 6, -12], [10, 12, 14], [-2, 28, 6]].slice(0, ice).map(([a, c, r], i) => `<rect id="${id}-i${i}" x="${a - 9}" y="${top + c - 10}" width="19" height="19" rx="4" transform="rotate(${r} ${a} ${top + c})" fill="#ffffff" opacity="0.88" stroke="#bfe3f7" stroke-width="2"/>`).join("")}
    <path d="M-23 -72 L-18 -14" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.8"/></g></g>`;
};
// A line of water that scrolls sideways for as long as the scene runs.
const wave = (id, y, w, h, fill, step = 110, deep = 200, x0 = -220) => { let d = `M${x0} ${y}`; for (let x = x0; x < w + 220; x += step) d += ` q${step / 4} ${-h} ${step / 2} 0 t${step / 2} 0`; return `<path id="${id}" d="${d} V${y + deep} H${x0}Z" fill="${fill}"/>`; };
const flow = (L, id, from, t, dx, dur) => L.push(`      tl.fromTo("#${id}", { x: 0 }, { x: ${dx}, duration: ${dur}, ease: "none", repeat: ${Math.max(0, Math.floor((t.leave - from) / dur))}, immediateRender: false }, ${r2(from)});`);
// Drips that fall again and again from (x, y).
const drips = (L, sel, from, t, dy = 90, every = 1.4) => { const n = Math.max(1, Math.min(24, Math.floor((t.leave - from) / every))); L.push(`      tl.fromTo("${sel}", { opacity: 1, y: 0 }, { opacity: 0, y: ${dy}, duration: ${every * 0.8}, ease: "power1.in", repeat: ${n - 1}, repeatDelay: ${r2(every * 0.2)}, immediateRender: false }, ${r2(from)});`); };
const signpost = (p, x, y) => `<g id="${p}-sign">${paper(p, `<rect x="${x - 9}" y="${y - 210}" width="18" height="214" fill="#8a5a34"/><path d="M${x - 24} ${y - 200} H${x + 96} L${x + 122} ${y - 166} L${x + 96} ${y - 132} H${x - 24}Z" fill="#fff3d6"/><path d="M${x - 24} ${y - 118} H${x + 96} L${x + 122} ${y - 84} L${x + 96} ${y - 50} H${x - 24}Z" fill="#fff3d6"/>`)}${kai(`${p}-hai`, "海", x + 6, y - 198, 62, { color: BLUE })}${kai(`${p}-he`, "河", x + 6, y - 116, 62, { color: BLUE })}</g>`;
// The boat: hull, mast and a white sail; the sail's middle is 105 right of x and 190 above y.
const boat = (p, x, y, s = 1, onSail = "", id = `${p}-boat`) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}">${paper(p, `<path d="M-6 -300 h12 V-30 h-12Z" fill="#8a5a34"/><path d="M12 -296 Q210 -240 220 -92 H12Z" fill="#fffdf6"/><path d="M-6 -300 L-46 -286 L-6 -270Z" fill="#e0393e"/><path d="M-190 -44 H250 Q236 40 176 52 H-120 Q-176 40 -190 -44Z" fill="#c9713a"/><path d="M-190 -44 H250 L245 -22 H-186Z" fill="#F9B545"/>`)}${onSail}</g></g>`;

// ---- The story --------------------------------------------------------------------------------------------------------------
function hillScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${outdoor(p, ["#7fd0f5", "#e9f8ff"], `${sun(`${p}-sun`, 560, 82, 48)}${cloud(`${p}-cl1`, 400, 150, 0.55)}
      <rect x="-60" y="300" width="1220" height="300" fill="#54b4e6"/>${wave(`${p}-w1`, 322, 1100, 7, "#6cc4ee")}<path d="M-60 380 Q240 340 520 372 Q820 350 1160 384 V600 H-60Z" fill="#f6dfa4"/>
      ${land(p, "M-60 420 Q120 392 330 416 Q700 372 1160 420 V600 H-60Z", "#86c96f")}`)}
    ${paper(p, tree(`${p}-tree`, 60, 462, 0.95))}
    ${signpost(p, 760, 480)}
    ${who(p, "dan", 270, 508, 240, false, 3)}${who(p, "ryan", 500, 510, 262)}
    <g id="${p}-cup">${glass(p, `${p}-g`, 588, 420, 0.86)}</g>
    <g id="${p}-phone">${paper(p, `<circle cx="960" cy="150" r="122" fill="#ffffff"/>`)}<defs><clipPath id="${p}-pc"><circle cx="960" cy="150" r="110"/></clipPath></defs>
      <g clip-path="url(#${p}-pc)"><rect x="840" y="30" width="240" height="240" fill="#bfeaff"/><rect x="840" y="146" width="240" height="60" fill="#54b4e6"/><rect x="840" y="196" width="240" height="80" fill="#f6dfa4"/>${who(p, "jessica", 960, 330, 270)}</g></g>
    ${b(p, "s1", 640, 40, 190, 822, "好熱呀！", 32)}${b(p, "s2", 420, 160, 200, 502, "我跑得最快！", 30)}${b(p, "s3", 160, 190, 200, 270, "小心倒瀉！", 30)}
    ${pill(p, `${p}-pill`, 740, 238, "呢兩個係咩字？", "#e0577f", 28)}`);
  drawOn(L, p, t);
  ["dan", "ryan"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.3, t, 1.5 + i * 0.1));
  L.push(`      tl.to("#${p}-sun", { rotation: 160, svgOrigin: "560 82", duration: ${r2(Math.max(4, t.leave - t.at))}, ease: "none" }, ${t.at});`);
  flow(L, `${p}-w1`, t.at, t, 110, 5);
  loop(L, `#${p}-cl1`, "x: 0", "x: 60", t.at, t, 4);
  pop(L, `#${p}-phone`, g + 0.1); pop(L, `#${p}-s1`, g + 0.6); pose(L, p, "jessica", g + 0.6, "think"); shake(L, `#${p}-phone`, g + 0.6, 4);
  pose(L, p, "ryan", g + 2.8, "boast"); hop(L, q(p, "ryan"), g + 2.8, 24, 2); hop(L, `#${p}-cup`, g + 2.8, 24, 2); pop(L, `#${p}-s2`, g + 2.9);
  pose(L, p, "jessica", g + 3.4, "show"); fade(L, `#${p}-s1`, g + 3, 0, 0.25);
  pose(L, p, "dan", g + 5, "stretch"); pop(L, `#${p}-s3`, g + 5);
  fade(L, `#${p}-s2, #${p}-s3`, g + 7.6, 0, 0.3);
  pose(L, p, "ryan", g + 7.8, "oops"); emote(L, q(p, "ryan"), "q", g + 8, g + 11);
  shake(L, `#${p}-sign`, g + 8, 5); pillIn(L, `#${p}-pill`, g + 8.3);
  for (let k = 0, s = g + 12; k < loops(t, s, 6); k++, s += 6) {
    ["hai", "he"].forEach((id, i) => L.push(`      tl.to("#${p}-${id}", { y: -10, duration: 0.24, yoyo: true, repeat: 1 }, ${r2(s + i * 0.7)});`));
    pose(L, p, "ryan", s, "rush"); pose(L, p, "ryan", s + 2.6, "oops"); pose(L, p, "dan", s, "clap"); pose(L, p, "dan", s + 2.6, "stretch");
  }
  return { svg, lines: L.join("\n") };
}

// A square with a character in it: the left part in blue, the rest in ink.
const split = (p, id, c, x, y, s, n) => { const all = [...Array(strokeCount(c)).keys()]; return `<g id="${p}-${id}" opacity="0">${paper(p, square(x, y, s))}${kai(`${p}-${id}a`, c, x, y, s, { idx: all.slice(0, n), color: BLUE })}${kai(`${p}-${id}b`, c, x, y, s, { idx: all.slice(n) })}</g>`; };

function runScene(p, t) {
  const { L, g } = start(t);
  const S = 172, Y = 34, X = [380, 566, 806];
  const svg = shell(p, `${outdoor(p, ["#8fd6f7", "#edf9ff"], `${sun(`${p}-sun`, 110, 90, 42)}<g id="${p}-back">${cloud(`${p}-cl1`, 260, 96, 0.6)}${land(p, "M-300 330 Q60 250 420 340 Q800 270 1400 350 V600 H-300Z", "#a9dc92")}</g>
      ${land(p, "M-60 420 Q400 410 1160 470 V600 H-60Z", "#86c96f")}${land(p, "M-60 456 Q400 446 1160 500 V600 H-60Z", "#e3c48d")}`)}
    ${paper(p, `<g id="${p}-trees">${tree(`${p}-tr1`, 60, 440, 0.8)}${tree(`${p}-tr2`, 1010, 462, 0.9)}</g>`)}
    ${who(p, "dan", 250, 500, 236, false, 0)}
    <g id="${p}-run">${who(p, "ryan", 600, 508, 258, false, 1)}<g id="${p}-cup">${glass(p, `${p}-g`, 706, 420, 0.86, 0.5, 2)}</g>
      ${drop(`${p}-d0`, 540, 300, 0.95)}${drop(`${p}-d1`, 520, 338, 0.8)}${drop(`${p}-d2`, 664, 290, 0.8)}
      ${drop(`${p}-j0`, 738, 440, 0.8, "#ff9f3f")}${drop(`${p}-j1`, 680, 446, 0.7, "#ff9f3f")}</g>
    ${split(p, "han", "汗", X[0], Y, S, 3)}${split(p, "zhi", "汁", X[1], Y, S, 3)}${split(p, "bing", "冰", X[2], Y, S, 2)}
    ${b(p, "s1", 100, 196, 130, 218, "停呀！", 32)}${b(p, "s2", 640, 176, 236, 664, "得返半杯咋！", 30)}
    ${pill(p, `${p}-p1`, 559, 226, "左邊都係三點水", BLUE, 28)}${pill(p, `${p}-p2`, X[2] + S / 2, 226, "冰，得兩點", "#8a6bd1", 28)}`);
  drawOn(L, p, t);
  breathe(L, q(p, "dan"), t.at, t, 1.5);
  // Running on the spot while the hills go by, until Dan calls out
  const stop = g + 2.2, n = Math.max(2, Math.floor((stop - t.at - 0.3) / 0.17));
  L.push(`      tl.fromTo("#${p}-run", { y: 0, rotation: 5, svgOrigin: "600 508" }, { y: -16, rotation: 5, duration: 0.17, yoyo: true, repeat: ${n | 1}, ease: "sine.inOut", immediateRender: false }, ${r2(t.at + 0.2)});`);
  L.push(`      tl.to("#${p}-run", { y: 0, rotation: 0, duration: 0.2 }, ${r2(stop)});`);
  L.push(`      tl.fromTo("#${p}-back", { x: 120 }, { x: -120, duration: ${r2(stop - t.at)}, ease: "none" }, ${t.at});`);
  ["d0", "d1", "d2"].forEach((d, i) => drips(L, `#${p}-${d}`, t.at + 0.4 + i * 0.4, t, 80, 1.5));
  ["j0", "j1"].forEach((d, i) => drips(L, `#${p}-${d}`, t.at + 0.6 + i * 0.7, t, 56, 1.8));
  pose(L, p, "dan", g + 0.3, "stretch"); pop(L, `#${p}-s1`, g + 0.3); hop(L, q(p, "dan"), g + 0.3, 20, 2);
  pose(L, p, "ryan", stop, "oops"); pop(L, `#${p}-s2`, stop + 0.4); shake(L, `#${p}-cup`, stop + 0.4, 5);
  fade(L, `#${p}-s1`, stop + 0.6, 0, 0.25); fade(L, `#${p}-s2`, g + 5, 0, 0.25);
  pop(L, `#${p}-han`, g + 5.3); pop(L, `#${p}-zhi`, g + 6); pose(L, p, "dan", g + 5.3, "clap");
  const beat = (id, at) => L.push(`      tl.to("#${p}-${id}a", { x: -12, duration: 0.24, yoyo: true, repeat: 3, ease: "power2.out" }, ${r2(at)});`);
  beat("han", g + 6.8); beat("zhi", g + 6.8); pillIn(L, `#${p}-p1`, g + 7);
  pose(L, p, "ryan", g + 7.4, "approve"); hop(L, q(p, "ryan"), g + 7.4, 22, 1); hop(L, `#${p}-cup`, g + 7.4, 22, 1);
  pop(L, `#${p}-bing`, g + 9.6); beat("bing", g + 10.2); pillIn(L, `#${p}-p2`, g + 10.4);
  for (let k = 0, s = g + 14; k < loops(t, s, 6); k++, s += 6) {
    beat("han", s); beat("zhi", s + 0.8); beat("bing", s + 2);
    pose(L, p, "ryan", s, "oops"); pose(L, p, "ryan", s + 2.4, "approve"); pose(L, p, "dan", s, "stretch"); pose(L, p, "dan", s + 2.4, "clap");
  }
  return { svg, lines: L.join("\n") };
}

function riverScene(p, t) {
  const { L, g } = start(t);
  const pen = kaiPen(`${p}-rv`, "河", 36, -256, 150, { color: BLUE, ghost: "#e6eef5" });
  const svg = shell(p, `${outdoor(p, ["#8fa9bd", "#d3e2ea"], `${land(p, "M-60 300 Q240 230 560 290 Q860 240 1160 300 V600 H-60Z", "#7fae86")}`)}
    ${wave(`${p}-w1`, 366, 1100, 8, "#6fb6dc")}${wave(`${p}-w2`, 398, 1100, 9, "#54a5d4", 130)}
    ${paper(p, `${cloud(`${p}-c1`, 180, 76, 1.2, "#8593a3")}${cloud(`${p}-c2`, 560, 58, 1.1, "#96a3b2")}`)}
    <g id="${p}-float">${boat(p, 760, 412, 0.92, pen)}<g id="${p}-tm">${who(p, "tommy", 670, 396, 210)}</g></g>
    ${wave(`${p}-w3`, 440, 1100, 9, "#3f93c6", 150, 160)}
    <g id="${p}-leaf"><path d="M420 432 Q452 404 494 424 Q462 452 420 432Z" fill="#7bc043" stroke="#4b8b2b" stroke-width="3"/><path d="M424 432 L486 425" stroke="#4b8b2b" stroke-width="3"/></g>
    ${land(p, "M-60 420 Q120 398 330 424 Q440 444 470 600 H-60Z", "#b99768")}
    ${rain(p, L, t, t.at + 0.3, { n: 30, color: "#ffffff", op: 0.75 })}
    ${who(p, "dan", 90, 506, 232, false, 0)}${who(p, "ryan", 280, 508, 254, false, 2)}
    <g id="${p}-cup">${glass(p, `${p}-g`, 384, 440, 0.8, 0.5, 2)}</g>
    ${b(p, "s1", 210, 190, 190, 292, "冰溶緊呀！", 30)}${b(p, "s2", 24, 200, 170, 96, "睇塊樹葉！", 28)}${b(p, "s3", 170, 186, 210, 292, "坐船仲快！", 32)}
    ${pill(p, `${p}-pill`, 900, 60, "三點水 + 可 = 河", BLUE, 28)}`);
  drawOn(L, p, t);
  ["dan", "ryan"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.3, t, 1.5 + i * 0.1));
  [[1, 110, 3.4], [2, 130, 3], [3, 150, 2.6]].forEach(([i, dx, d]) => flow(L, `${p}-w${i}`, t.at, t, dx, d));
  loop(L, `#${p}-float`, "y: 0, rotation: -1.2, svgOrigin: \"760 430\"", "y: 7, rotation: 1.2", t.at, t, 1.1);
  for (let s = t.at + 0.4, k = 0; s < t.leave - 5 && k < 14; s += 6, k++) L.push(`      tl.fromTo("#${p}-leaf", { x: 0, opacity: 1 }, { x: 720, duration: 5.6, ease: "none", immediateRender: false }, ${r2(s)});`);
  loop(L, `#${p}-c1`, "x: 0", "x: 40", t.at, t, 3.4);
  pose(L, p, "ryan", g + 0.2, "oops"); pose(L, p, "ryan", g + 0.4, "rush"); pose(L, p, "ryan", g + 1.4, "oops"); pop(L, `#${p}-s1`, g + 0.3); shake(L, `#${p}-cup`, g + 0.4, 6);
  fade(L, `#${p}-s1`, g + 2.6, 0, 0.25);
  pose(L, p, "dan", g + 2.8, "stretch"); hop(L, q(p, "dan"), g + 2.8, 20, 1); pop(L, `#${p}-s2`, g + 2.8);
  fade(L, `#${p}-s2`, g + 5.4, 0, 0.25);
  pose(L, p, "tommy", g + 5.6, "present");
  pose(L, p, "ryan", g + 7.6, "boast"); pop(L, `#${p}-s3`, g + 7.6); hop(L, q(p, "ryan"), g + 7.6, 26, 2); hop(L, `#${p}-cup`, g + 7.6, 26, 2);
  pose(L, p, "dan", g + 7.8, "clap");
  const w0 = g + 9.8, wd = strokeCount("河") * 0.62;
  writeKai(L, `${p}-rv`, "河", w0, 0.55); pose(L, p, "tommy", w0, "magic"); pillIn(L, `#${p}-pill`, w0 + wd + 0.3); fade(L, `#${p}-s3`, w0 + 2, 0, 0.3);
  for (let k = 0, s = w0 + wd + 6; k < loops(t, s, wd + 6); k++, s += wd + 6) {
    wipeKai(L, `${p}-rv`, "河", s - 0.6); writeKai(L, `${p}-rv`, "河", s, 0.55); pose(L, p, "tommy", s, "magic"); pose(L, p, "tommy", s + wd, "present");
    pose(L, p, "ryan", s, "approve"); pose(L, p, "ryan", s + wd, "boast");
  }
  return { svg, lines: L.join("\n") };
}

const LINE = [..."河水流海浪大"];
function beachScene(p, t) {
  const { L, g } = start(t);
  const S = 92, gap = 10, mid = 34, W = LINE.length * (S + gap) - gap + mid, x0 = 520 - W / 2, Y = 30, X = (i) => r2(x0 + i * (S + gap) + (i > 2 ? mid : 0));
  const svg = shell(p, `${outdoor(p, ["#7fd3f7", "#fdf3d7"], `${sun(`${p}-sun`, 990, 82, 44)}${cloud(`${p}-cl1`, 120, 210, 0.6)}<rect x="-60" y="270" width="1220" height="330" fill="#49b0e4"/>`)}
    ${wave(`${p}-w1`, 292, 1100, 9, "#62bdea")}
    <g id="${p}-float">${boat(p, 880, 338, 0.6, kai(`${p}-sail`, "河", 40, -240, 130, { color: BLUE }))}</g>
    ${wave(`${p}-w2`, 336, 1100, 14, "#3fa3da", 160)}${wave(`${p}-w3`, 372, 1100, 12, "#8fd4f2", 140, 60)}
    ${land(p, "M-60 402 Q260 384 600 404 Q900 390 1160 408 V600 H-60Z", "#f6dfa4")}
    <path id="${p}-foam" d="M-60 400 Q260 382 600 402 Q900 388 1160 406" fill="none" stroke="#ffffff" stroke-width="12" stroke-linecap="round" opacity="0.9"/>
    ${paper(p, `<g transform="translate(130 470)"><path d="M-5 0 V-230 H5 V0Z" fill="#ffffff"/><path d="M-130 -190 Q0 -330 130 -190 Q86 -210 44 -192 Q0 -212 -44 -192 Q-86 -210 -130 -190Z" fill="#F57FA8"/><path d="M-44 -192 Q-30 -260 0 -276 Q30 -260 44 -192 Q0 -212 -44 -192Z" fill="#ffffff"/></g>`)}
    ${who(p, "jessica", 260, 508, 250)}${who(p, "ryan", 500, 510, 260, false, 3)}${who(p, "dan", 740, 508, 236, false, 3)}
    <g id="${p}-cup">${glass(p, `${p}-g`, 384, 456, 0.9, 0.5, 2)}</g>
    ${LINE.map((c, i) => `<g id="${p}-h${i}" opacity="0">${paper(p, square(X(i), Y, S))}${kai(`${p}-c${i}`, c, X(i), Y, S, { color: [BLUE, INK, BLUE, BLUE, BLUE, INK][i] })}</g>`).join("")}<g id="${p}-comma" opacity="0">${words(r2(X(2) + S + 22), Y + S - 4, 60, "，")}</g>
    ${b(p, "s1", 120, 180, 220, 262, "仲有冰喎！", 32)}${b(p, "s2", 440, 180, 220, 520, "坐船最好！", 32)}
    ${confetti(p, L, g + 6.6, 22)}`);
  drawOn(L, p, t);
  ["jessica", "ryan", "dan"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.3, t, 1.5 + i * 0.1));
  [[1, 110, 4], [2, 160, 3], [3, 140, 3.4]].forEach(([i, dx, d]) => flow(L, `${p}-w${i}`, t.at, t, dx, d));
  loop(L, `#${p}-w2`, "y: 0", "y: -16", t.at, t, 1.3); loop(L, `#${p}-foam`, "y: 0", "y: 16", t.at, t, 1.5);
  L.push(`      tl.fromTo("#${p}-float", { x: 380 }, { x: 0, duration: ${r2(Math.max(1, g - t.at + 0.6))}, ease: "power2.out" }, ${t.at});`);
  L.push(`      tl.to("#${p}-sun", { rotation: 160, svgOrigin: "990 82", duration: ${r2(Math.max(4, t.leave - t.at))}, ease: "none" }, ${t.at});`);
  pose(L, p, "jessica", g + 0.4, "show"); hop(L, q(p, "jessica"), g + 0.4, 26, 2); pop(L, `#${p}-s1`, g + 0.4); hop(L, `#${p}-cup`, g + 0.6, 14, 2);
  fade(L, `#${p}-s1`, g + 2.8, 0, 0.25);
  pose(L, p, "ryan", g + 3, "boast"); hop(L, q(p, "ryan"), g + 3, 26, 2); pop(L, `#${p}-s2`, g + 3); pose(L, p, "dan", g + 3.6, "stretch");
  fade(L, `#${p}-s2`, g + 5.8, 0, 0.25);
  LINE.forEach((_, i) => pop(L, `#${p}-h${i}`, g + 6.2 + i * 0.25)); pop(L, `#${p}-comma`, g + 7);
  pose(L, p, "dan", g + 6.6, "clap");
  for (let s = g + 10.5, k = 0; k < loops(t, s, 5.5); k++, s += 5.5) {
    LINE.forEach((_, i) => L.push(`      tl.to("#${p}-h${i}", { y: -13, duration: 0.24, yoyo: true, repeat: 1, ease: "power2.out" }, ${r2(s + i * 0.45)});`));
    pose(L, p, "ryan", s, "approve"); pose(L, p, "ryan", s + 2.7, "boast"); pose(L, p, "jessica", s, "ready"); pose(L, p, "jessica", s + 2.7, "show"); pose(L, p, "dan", s, "stretch"); pose(L, p, "dan", s + 2.7, "clap");
  }
  return { svg, lines: L.join("\n") };
}

// ---- The character cards --------------------------------------------------------------------------------------------------------
const ryanCard = (ch, rule, color, speak, extra = {}) => strokeCard(ch, { rule, color, speak, actor: "ryan", busy: "rush", idle: "oops", done: "approve", ...extra });
const over = (draw) => ({ props: (p) => `<g id="${p}-up" opacity="0">${draw(p)}</g>`, act: (L, p, at) => pop(L, `#${p}-up`, at), reset: (L, p, at) => fade(L, `#${p}-up`, at, 0, 0.3) });
const shui = ryanCard("水", "先寫中間，再寫兩邊", BLUE, "飲水先！");
const yu = ryanCard("雨", "最後寫四點", "#2f7fc4", "落雨喇！", over((p) => `${cloud(`${p}-cl`, 700, 208, 0.5, "#9fb0c2")}${drop(`${p}-a`, 676, 246, 0.8)}${drop(`${p}-b`, 724, 246, 0.8)}`));
const liu = ryanCard("流", "三點水開頭", "#8a6bd1", "流呀流！", { per: 0.55 });

const rp = [["ryan", 0.2, "oops"], ["ryan", 2.7, "approve"]];
const bing = joinCard("冰", "水", { left: "冫", split: 2, speak: "好凍呀！", poses: rp, rule: "兩點 + 水 = 冰",
  picture: (p) => `${glass(p, `${p}-g`, 730, 350, 1.25)}${who(p, "ryan", 580, 588, 270)}`,
  act: (L, p, at) => [0, 1, 2].forEach((i) => L.push(`      tl.fromTo("#${p}-g-i${i}", { y: 0 }, { y: ${-9 + i * 3}, duration: 0.2, yoyo: true, repeat: 5, immediateRender: false }, ${r2(at + i * 0.1)});`)) });
const zhi = joinCard("汁", "十", { left: "氵", split: 3, speak: "果汁呀！", poses: rp, rule: "三點水 + 十 = 汁",
  picture: (p) => `${glass(p, `${p}-g`, 730, 350, 1.25)}${drop(`${p}-j0`, 762, 366, 1, "#ff9f3f", 0)}${drop(`${p}-j1`, 706, 370, 0.8, "#ff9f3f", 0)}${who(p, "ryan", 580, 588, 270)}`,
  act: (L, p, at) => [0, 1].forEach((i) => L.push(`      tl.fromTo("#${p}-j${i}", { opacity: 1, y: 0 }, { opacity: 0, y: 90, duration: 0.8, ease: "power1.in", repeat: 1, immediateRender: false }, ${r2(at + i * 0.3)});`)) });
const han = joinCard("汗", "干", { left: "氵", split: 3, speak: "出汗喇！", poses: [["ryan", 0.2, "rush"], ["ryan", 2.7, "oops"]], rule: "三點水 + 干 = 汗",
  picture: (p) => `${who(p, "ryan", 620, 588, 300)}${[[530, 330], [716, 320], [512, 392], [736, 388]].map(([x, y], i) => drop(`${p}-d${i}`, x, y, 1, "#54ADF4", 0)).join("")}`,
  act: (L, p, at) => [0, 1, 2, 3].forEach((i) => L.push(`      tl.fromTo("#${p}-d${i}", { opacity: 1, y: 0 }, { opacity: 0, y: 100, duration: 0.9, ease: "power1.in", repeat: 1, immediateRender: false }, ${r2(at + i * 0.2)});`)) });
// A framed bit of water behind the lead's head.
const water = (p, sky, inner) => frame(p, "wt", 482, 190, 288, 170, sky, inner);
const surge = (L, p, id, at, dy = -14) => L.push(`      tl.fromTo("#${p}-${id}", { y: 0 }, { y: ${dy}, duration: 0.4, yoyo: true, repeat: 5, ease: "sine.inOut", immediateRender: false }, ${r2(at)});`);
const slide = (L, p, id, at, dx, d = 2.6) => L.push(`      tl.fromTo("#${p}-${id}", { x: 0 }, { x: ${dx}, duration: ${d}, ease: "none", immediateRender: false }, ${r2(at)});`);
const riverIn = (p) => `<path d="M460 250 Q540 214 620 246 Q700 214 800 250 V380 H460Z" fill="#86c96f"/><path d="M600 240 Q640 280 560 300 Q500 324 540 380 H720 Q650 330 700 304 Q730 280 640 240Z" fill="#54b4e6"/><g id="${p}-fl"><path d="M604 262 q14 8 28 2 M584 302 q20 9 44 2 M576 334 q24 10 52 2" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
const he = joinCard("河", "可", { left: "氵", split: 3, speak: "河邊到喇！", poses: rp, rule: "三點水 + 可 = 河",
  picture: (p) => `${water(p, "#cfeefc", riverIn(p))}${who(p, "ryan", 600, 588, 246)}`, act: (L, p, at) => surge(L, p, "fl", at, 16) });
const hai = joinCard("海", "每", { left: "氵", split: 3, speak: "大海呀！", rule: "三點水 + 每 = 海", poses: [["jessica", 0.2, "ready"], ["jessica", 2.7, "show"]],
  picture: (p) => `${water(p, "#cfeefc", `${wave(`${p}-w1`, 270, 820, 9, "#62bdea", 90, 120, 380)}${wave(`${p}-w2`, 312, 820, 10, "#3fa3da", 110, 100, 360)}`)}${who(p, "jessica", 600, 588, 246)}`,
  act: (L, p, at) => { slide(L, p, "w1", at, 40); surge(L, p, "w2", at, -10); } });
const yang = joinCard("洋", "羊", { left: "氵", split: 3, speak: "洋同羊，同音！", rule: "三點水 + 羊 = 洋", poses: [["dan", 0.2, "stretch"], ["dan", 2.7, "clap"]],
  picture: (p) => `${water(p, "#cfeefc", `${wave(`${p}-w1`, 262, 820, 7, "#62bdea", 90, 120, 380)}<g id="${p}-ship"><path d="M560 268 H690 L674 296 H578Z" fill="#c9713a"/><path d="M618 266 V212 L660 256 H624" fill="#ffffff" stroke="#8a5a34" stroke-width="4"/></g>${wave(`${p}-w2`, 300, 820, 8, "#3fa3da", 110, 100, 360)}`)}${who(p, "dan", 610, 588, 226, false, 3)}`,
  act: (L, p, at) => slide(L, p, "ship", at, 60) });
const lang = joinCard("浪", "良", { left: "氵", split: 3, speak: "個浪好大！", rule: "三點水 + 良 = 浪", poses: rp,
  picture: (p) => `${water(p, "#cfeefc", `<g id="${p}-big"><path d="M470 360 Q490 230 600 214 Q660 212 672 254 Q640 236 616 258 Q596 286 640 360Z" fill="#3fa3da"/><path d="M536 262 Q576 214 640 220 Q664 226 672 254 Q640 236 616 258 Q604 240 536 262Z" fill="#ffffff"/></g>${wave(`${p}-w2`, 326, 820, 10, "#62bdea", 110, 100, 360)}`)}${who(p, "ryan", 620, 588, 236)}`,
  act: (L, p, at) => L.push(`      tl.fromTo("#${p}-big", { y: 60, x: -20 }, { y: 0, x: 24, duration: 0.7, yoyo: true, repeat: 3, ease: "sine.inOut", immediateRender: false }, ${r2(at)});`) });

// ---- The words ----------------------------------------------------------------------------------------------------------------------
const pic = (p, sky, inner) => frame(p, "pic", 116, 276, 340, 284, sky, inner);
const RP = [["ryan", 0.2, "oops"], ["ryan", 1.8, "approve"]];
const heliu = wordCard("河流", { color: BLUE, poses: RP,
  picture: (p) => `${pic(p, "#cfeefc", `<path d="M90 370 Q200 300 290 356 Q380 300 480 366 V600 H90Z" fill="#86c96f"/><path d="M270 352 Q330 400 220 440 Q130 480 200 600 H400 Q300 500 360 450 Q400 400 310 350Z" fill="#54b4e6"/><g id="${p}-fl"><path d="M280 386 q14 8 30 2 M236 446 q24 11 54 2 M208 506 q28 12 62 2" stroke="#ffffff" stroke-width="6" fill="none" stroke-linecap="round"/></g>`)}${who(p, "ryan", 606, 590, 286)}`,
  act: (L, p, at) => surge(L, p, "fl", at, 24) });
const liushui = wordCard("流水", { color: "#8a6bd1", poses: [["dan", 0.2, "stretch"], ["dan", 1.8, "clap"]],
  picture: (p) => `${pic(p, "#e6f4ea", `<path d="M116 276 H220 V430 Q200 440 116 440Z M456 276 H352 V430 Q380 440 456 440Z" fill="#9a8f80"/><path d="M220 300 H352 V520 H220Z" fill="#7cc8ee"/>${[0, 1, 2, 3, 4].map((i) => `<path id="${p}-f${i}" d="M${236 + i * 25} 306 v60" stroke="#ffffff" stroke-width="8" stroke-linecap="round"/>`).join("")}<ellipse cx="286" cy="532" rx="150" ry="36" fill="#54b4e6"/>`)}${who(p, "dan", 606, 590, 270, false, 3)}`,
  act: (L, p, at) => [0, 1, 2, 3, 4].forEach((i) => L.push(`      tl.fromTo("#${p}-f${i}", { y: 0 }, { y: 160, duration: 0.55, ease: "power1.in", repeat: 4, immediateRender: false }, ${r2(at + i * 0.13)});`)) });
const haiyang = wordCard("海洋", { color: BLUE, poses: [["jessica", 0.2, "ready"], ["jessica", 1.8, "show"]],
  picture: (p) => `${pic(p, "#3f9fd6", `<rect x="100" y="260" width="380" height="60" fill="#cfeefc"/>${wave(`${p}-wv1`, 326, 480, 8, "#3f9fd6", 90, 300, 0)}<g id="${p}-fish"><path d="M196 432 Q240 396 296 432 Q240 468 196 432Z" fill="#ff9f3f"/><path d="M200 432 L166 408 V456Z" fill="#ff9f3f"/><circle cx="274" cy="426" r="5" fill="${INK}"/></g><path d="M150 560 q-14 -40 4 -70 q14 -30 -2 -60 M410 560 q14 -36 -2 -66 q-12 -28 4 -56" stroke="#3b9b5c" stroke-width="12" fill="none" stroke-linecap="round"/>`)}${who(p, "jessica", 606, 590, 286)}`,
  act: (L, p, at) => { slide(L, p, "wv1", at, 90, 3.4); slide(L, p, "fish", at, 110, 3); } });
const hailang = wordCard("海浪", { color: BLUE, poses: RP,
  picture: (p) => `${pic(p, "#cfeefc", `<g id="${p}-big"><path d="M100 560 Q130 340 280 316 Q372 312 386 384 Q340 352 304 390 Q276 440 340 560Z" fill="#3fa3da"/><path d="M196 392 Q240 322 330 324 Q376 334 386 384 Q340 352 304 390 Q284 362 196 392Z" fill="#ffffff"/></g>${wave(`${p}-wv2`, 510, 480, 12, "#62bdea", 120, 100, 0)}`)}${who(p, "ryan", 606, 590, 286)}`,
  act: (L, p, at) => L.push(`      tl.fromTo("#${p}-big", { y: 80, x: -30 }, { y: 0, x: 40, duration: 0.8, yoyo: true, repeat: 3, ease: "sine.inOut", immediateRender: false }, ${r2(at)});`) });
const yushui = wordCard("雨水", { color: "#2f7fc4", poses: [["dan", 0.2, "stretch"], ["dan", 1.8, "clap"]],
  picture: (p) => `${pic(p, "#dfe8ee", `${cloud(`${p}-cl`, 286, 346, 1.2, "#8593a3")}${[0, 1, 2, 3, 4].map((i) => drop(`${p}-d${i}`, 196 + i * 46, 404, 0.9)).join("")}<ellipse cx="286" cy="536" rx="130" ry="20" fill="#7cc8ee"/>`)}${who(p, "dan", 606, 590, 270, false, 3)}`,
  act: (L, p, at) => [0, 1, 2, 3, 4].forEach((i) => L.push(`      tl.fromTo("#${p}-d${i}", { opacity: 1, y: 0 }, { opacity: 0.2, y: 124, duration: 0.6, ease: "power1.in", repeat: 4, immediateRender: false }, ${r2(at + (i * 2 % 5) * 0.12)});`)) });
const guozhi = wordCard("果汁", { mine: ["汁"], color: "#c9481f", poses: [["jessica", 0.2, "ready"], ["jessica", 1.8, "show"]],
  picture: (p) => `<g id="${p}-or">${paper(p, `<circle cx="170" cy="526" r="52" fill="#ff9f3f"/><path d="M170 476 q10 -26 40 -24 q-8 26 -40 24Z" fill="#6cc06a"/>`)}</g>${glass(p, `${p}-g`, 330, 584, 2.2)}${who(p, "jessica", 606, 590, 286)}`,
  act: (L, p, at) => { hop(L, `#${p}-or`, at, 26, 2); hop(L, `#${p}-g`, at + 0.5, 14, 2); } });
const hanshui = wordCard("汗水", { color: BLUE, poses: [["ryan", 0.2, "rush"], ["ryan", 3, "oops"]],
  picture: (p) => `${who(p, "ryan", 400, 590, 320)}${[[296, 330], [506, 322], [280, 400], [528, 396], [310, 460]].map(([x, y], i) => drop(`${p}-d${i}`, x, y, 1.1)).join("")}`,
  act: (L, p, at) => { hop(L, q(p, "ryan"), at, 24, 4); [0, 1, 2, 3, 4].forEach((i) => L.push(`      tl.fromTo("#${p}-d${i}", { opacity: 1, y: 0 }, { opacity: 0, y: 120, duration: 0.9, ease: "power1.in", repeat: 2, immediateRender: false }, ${r2(at + i * 0.16)});`, `      tl.set("#${p}-d${i}", { opacity: 1, y: 0 }, ${r2(at + 3.6)});`)); } });
const bingshui = wordCard("冰水", { color: "#2f7fc4", poses: [["dan", 0.2, "rest"], ["dan", 1.8, "clap"]],
  picture: (p) => `<g transform="translate(290 584) scale(2.5)"><g id="${p}-g">${paper(p, `<path d="M-32 -84 H32 L24 0 H-24Z" fill="#eaf7ff"/>`)}<path d="M-29 -66 H29 L22 -5 H-22Z" fill="#a8dcf7"/>${[[-13, -58, -12], [10, -52, 14], [-1, -36, 6]].map(([a, c, r], i) => `<rect id="${p}-i${i}" x="${a - 9}" y="${c - 10}" width="19" height="19" rx="4" transform="rotate(${r} ${a} ${c})" fill="#ffffff" stroke="#7fc4e8" stroke-width="2"/>`).join("")}</g></g>${who(p, "dan", 606, 590, 270, false, 1)}`,
  act: (L, p, at) => [0, 1, 2].forEach((i) => L.push(`      tl.fromTo("#${p}-i${i}", { y: 0 }, { y: ${-7 + i * 2}, duration: 0.3, yoyo: true, repeat: 7, ease: "sine.inOut", immediateRender: false }, ${r2(at + i * 0.15)});`)) });

// ---- The quizzes --------------------------------------------------------------------------------------------------------------------------
const quizHan = blankQuiz("跑步會出", "", ["汗", "汁"], { actor: "ryan", poses: ["rush", "oops"], picture: (p) => `<g transform="translate(0 -4)">${paper(p, `<ellipse cx="320" cy="500" rx="170" ry="56" fill="#e2725b"/><ellipse cx="320" cy="500" rx="96" ry="24" fill="#8fd07a"/>`)}<ellipse cx="320" cy="500" rx="133" ry="40" fill="none" stroke="#ffffff" stroke-width="4" stroke-dasharray="18 12"/></g>` });
const quizHai = blankQuiz("", "浪很大", ["海", "明", "汗"], { actor: "ryan", poses: ["oops", "rush"], picture: (p) => frame(p, "sea", 170, 370, 300, 190, "#cfeefc", `<path d="M160 560 Q190 430 290 416 Q350 412 362 456 Q330 436 306 462 Q290 494 330 560Z" fill="#3fa3da"/><path d="M226 462 Q262 418 322 420 Q354 426 362 456 Q330 436 306 462 Q294 444 226 462Z" fill="#ffffff"/>${wave(`${p}-w`, 524, 480, 10, "#62bdea", 110, 80, 40)}`) });
const umbrella = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-4 -90 H4 V60 Q4 84 -16 84 Q-34 84 -34 66 H-26 Q-26 76 -16 76 Q-4 76 -4 60Z" fill="#8a5a34"/><path d="M-110 -16 Q-96 -112 0 -116 Q96 -112 110 -16 Q82 -36 56 -16 Q28 -36 0 -16 Q-28 -36 -56 -16 Q-82 -36 -110 -16Z" fill="#8a6bd1"/><path d="M-56 -16 Q-44 -90 0 -116 Q44 -90 56 -16 Q28 -36 0 -16 Q-28 -36 -56 -16Z" fill="#F9B545"/></g>`;
const quizYu = blankQuiz("下", "了，快打傘", ["冰", "雨", "早"], { actor: "dan", poses: ["rest", "stretch"], picture: (p) => paper(p, umbrella(320, 486, 0.86)) });

export const HANZI_P1_3_SCENES = {
  "p1-3-hill": hillScene, "p1-3-run": runScene, "p1-3-river": riverScene, "p1-3-beach": beachScene,
  "p1-3-s-shui": shui, "p1-3-s-yu": yu, "p1-3-s-liu": liu,
  "p1-3-j-bing": bing, "p1-3-j-zhi": zhi, "p1-3-j-han": han, "p1-3-j-he": he, "p1-3-j-hai": hai, "p1-3-j-yang": yang, "p1-3-j-lang": lang,
  "p1-3-w-heliu": heliu, "p1-3-w-liushui": liushui, "p1-3-w-haiyang": haiyang, "p1-3-w-hailang": hailang,
  "p1-3-w-yushui": yushui, "p1-3-w-guozhi": guozhi, "p1-3-w-hanshui": hanshui, "p1-3-w-bingshui": bingshui,
  "p1-3-q-han": quizHan, "p1-3-q-hai": quizHai, "p1-3-q-yu": quizYu,
  "p1-3-a-hello": helloFrom("ryan"), "p1-3-a-say": saySentence("ryan", ["水", "雨", "河", "海", "冰", "汗"]),
  "icon-p1-shui": writeIcon("水", BLUE), "icon-p1-he": joinIcon("河", 3), "icon-p1-hai": joinIcon("海", 3), "icon-p1-yu": writeIcon("雨", "#8a6bd1"),
};
