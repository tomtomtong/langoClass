import { pose } from "./story-poses.js";
import { KIT, PINK, BLUE, who, kai, kaiPen, writeKai, wipeKai, strokeCount, square, strokeCard, joinCard, wordCard, blankQuiz, loops } from "./hanzi-kai.js";
import { helloFrom, saySentence, writeIcon, joinIcon } from "./hanzi-p1.js";
import {
  outdoor, land, cloud, sun, tree, rain, loop, frame, words, beats, again, appear, bits, fling, spray, ring, open, wash, light, quake,
  glints, glint, drifts, drift, birds, flock, streaks, rush, strokeWet, joinWet, wordFx,
} from "./hanzi-p1-props.js";
// Lesson 3 of the primary Chinese character course, 「水同三點水」 (lessons/hanzi-p1-03-shui.json): 水 河 海 洋 流 浪 汗 汁 冰 雨.
// Ryan is the lead: he takes an iced juice from the top of the hill to Jessica on the beach. He can't read the signpost and
// he can't slow down; by the end he does both. The movements follow the turns of each page's dialogue (beats).
//   p1-3-hill    the hilltop, Jessica on the phone, a signpost with 海 and 河 on it
//   p1-3-run     Ryan runs down: sweat drips, juice drips; 汗 and 汁 both start with three dots
//   p1-3-river   the wet riverbank, a leaf on the water; Uncle Tommy's boat, 河 written on its sail
//   p1-3-beach   the beach: half a glass left, so Jessica adds ice and water and there is enough for everybody
//   p1-3-waves   sunset: Ryan stops to read the board 海浪大; 河水流，海浪大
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
  const svg = shell(p, `${outdoor(p, ["#7fd0f5", "#e9f8ff"], `<g id="${p}-heat" opacity="0.2">${Array.from({ length: 10 }, (_, i) => `<path transform="rotate(${i * 36} 560 82)" d="M560 82 L536 -260 H584Z" fill="#fff0b8"/>`).join("")}</g>${sun(`${p}-sun`, 560, 82, 48)}${cloud(`${p}-cl1`, 400, 150, 0.55)}
      <rect x="-60" y="300" width="1220" height="300" fill="#54b4e6"/>${wave(`${p}-w1`, 322, 1100, 7, "#6cc4ee")}<path d="M-60 380 Q240 340 520 372 Q820 350 1160 384 V600 H-60Z" fill="#f6dfa4"/>
      ${land(p, "M-60 420 Q120 392 330 416 Q700 372 1160 420 V600 H-60Z", "#86c96f")}`)}
    ${paper(p, tree(`${p}-tree`, 60, 462, 0.95))}
    ${birds(p, "bd", -40, 210, 4)}${glints(p, "sg", [[140, 330], [260, 344], [390, 326], [500, 350], [660, 334], [860, 346], [980, 328], [1070, 348]], "#ffffff", 10)}
    ${signpost(p, 760, 480)}${ring(p, "sr", 800, 340, "#54ADF4", 9)}${["pr0", "pr1"].map((k) => ring(p, k, 960, 150, "#ffffff", 8)).join("")}${bits(p, "rb", 500, 330, 14, { size: 12 })}
    ${who(p, "dan", 270, 508, 240, false, 3)}${who(p, "ryan", 500, 510, 262)}
    <g id="${p}-cup">${glass(p, `${p}-g`, 588, 420, 0.86)}${glints(p, "ig", [[566, 356], [606, 384], [582, 402]], "#ffffff", 11)}</g>
    <g id="${p}-phone">${paper(p, `<circle cx="960" cy="150" r="122" fill="#ffffff"/>`)}<defs><clipPath id="${p}-pc"><circle cx="960" cy="150" r="110"/></clipPath></defs>
      <g clip-path="url(#${p}-pc)"><rect x="840" y="30" width="240" height="240" fill="#bfeaff"/><rect x="840" y="146" width="240" height="60" fill="#54b4e6"/><rect x="840" y="196" width="240" height="80" fill="#f6dfa4"/>${who(p, "jessica", 960, 330, 270)}</g></g>
    ${b(p, "s1", 640, 40, 190, 822, "好熱呀！", 32)}${b(p, "s2", 420, 160, 200, 502, "我跑得最快！", 30)}${b(p, "s3", 160, 190, 200, 270, "小心倒瀉！", 30)}
    ${pill(p, `${p}-pill`, 740, 238, "呢兩個係咩字？", "#e0577f", 28)}`);
  drawOn(L, p, t);
  ["dan", "ryan"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.3, t, 1.5 + i * 0.1));
  L.push(`      tl.to("#${p}-sun", { rotation: 160, svgOrigin: "560 82", duration: ${r2(Math.max(4, t.leave - t.at))}, ease: "none" }, ${t.at});`);
  flow(L, `${p}-w1`, t.at, t, 110, 5);
  loop(L, `#${p}-cl1`, "x: 0", "x: 60", t.at, t, 4);
  const T = beats([19, 16, 15, 18]).map((x) => g + x);
  flock(L, p, "bd", 4, t.at, t); glint(L, p, "sg", 8, t.at + 0.4, t); glint(L, p, "ig", 3, t.at + 0.9, t, 0.4);
  L.push(`      tl.to("#${p}-heat", { rotation: 140, svgOrigin: "560 82", duration: ${r2(t.leave - t.at)}, ease: "none" }, ${t.at});`); loop(L, `#${p}-heat`, "opacity: 0.15", "opacity: 0.5", t.at, t, 1.4);
  pop(L, `#${p}-phone`, T[0] - 0.2); again(t, T[0], 0.7, (at, k) => open(L, p, `pr${k % 2}`, at, 3, 1), 4);
  pop(L, `#${p}-s1`, T[0] + 0.3); pose(L, p, "jessica", T[0] + 0.3, "think"); shake(L, `#${p}-phone`, T[0] + 0.1, 4);
  pose(L, p, "ryan", T[1], "boast"); hop(L, q(p, "ryan"), T[1], 24, 2); hop(L, `#${p}-cup`, T[1], 24, 2); pop(L, `#${p}-s2`, T[1] + 0.1); fling(L, p, "rb", T[1] + 0.2, 14, 190);
  pose(L, p, "jessica", T[1] + 0.6, "show"); fade(L, `#${p}-s1`, T[1], 0, 0.25);
  fade(L, `#${p}-s2`, T[2], 0, 0.3); pose(L, p, "dan", T[2], "stretch"); hop(L, q(p, "dan"), T[2], 18, 2); pop(L, `#${p}-s3`, T[2]); shake(L, `#${p}-cup`, T[2] + 0.8, 7);
  fade(L, `#${p}-s3`, T[3], 0, 0.3);
  pose(L, p, "ryan", T[3], "rush"); pose(L, p, "ryan", T[3] + 1.2, "oops"); emote(L, q(p, "ryan"), "q", T[3] + 1.3, T[3] + 4.5);
  shake(L, `#${p}-sign`, T[3] + 1.2, 7); open(L, p, "sr", T[3] + 1.4, 3.4); pillIn(L, `#${p}-pill`, T[3] + 1.6);
  again(t, T[3] + 4.5, 6, (s) => {
    ["hai", "he"].forEach((id, i) => L.push(`      tl.to("#${p}-${id}", { y: -10, duration: 0.24, yoyo: true, repeat: 1 }, ${r2(s + i * 0.7)});`));
    open(L, p, "sr", s, 3.2); open(L, p, "sr", s + 1, 3.2);
    pose(L, p, "ryan", s, "rush"); pose(L, p, "ryan", s + 2.6, "oops"); pose(L, p, "dan", s, "clap"); pose(L, p, "dan", s + 2.6, "stretch");
  });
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
    ${streaks(p, "sl", [[250, 300, 150], [330, 350, 120], [300, 250, 110], [220, 420, 170], [350, 460, 120], [380, 200, 140], [270, 380, 90]])}${bits(p, "du0", 556, 500, 6, { dust: true, size: 13, colors: ["#d8b98a", "#e9d3ad"] })}${bits(p, "du1", 580, 502, 6, { dust: true, size: 11, colors: ["#d8b98a", "#e9d3ad"] })}${bits(p, "jb", 706, 346, 12, { water: true, size: 13, colors: ["#ff9f3f", "#ffb866"] })}
    ${["han", "zhi", "bing"].map((k, i) => ring(p, `r${k}`, X[i] + S / 2, Y + S / 2, "#7cc8ff", 10)).join("")}${split(p, "han", "汗", X[0], Y, S, 3)}${split(p, "zhi", "汁", X[1], Y, S, 3)}${split(p, "bing", "冰", X[2], Y, S, 2)}
    ${b(p, "s1", 100, 196, 130, 218, "停呀！", 32)}${["han", "zhi", "bing"].map((k, i) => bits(p, `w${k}`, X[i] + 46, Y + S / 2, 10, { water: true, size: 11 })).join("")}${b(p, "s2", 640, 176, 236, 664, "得返半杯咋！", 30)}
    ${pill(p, `${p}-p1`, 559, 226, "左邊都係三點水", BLUE, 28)}${pill(p, `${p}-p2`, X[2] + S / 2, 226, "冰，得兩點", "#8a6bd1", 28)}`);
  drawOn(L, p, t);
  breathe(L, q(p, "dan"), t.at, t, 1.5);
  // Running on the spot while the hills go by, until Dan calls out
  const T = beats([14, 22, 24, 19]).map((x) => g + x), stop = T[1] - 0.6, n = Math.max(2, Math.floor((stop - t.at - 0.3) / 0.17));
  L.push(`      tl.fromTo("#${p}-run", { y: 0, rotation: 5, svgOrigin: "600 508" }, { y: -16, rotation: 5, duration: 0.17, yoyo: true, repeat: ${n | 1}, ease: "sine.inOut", immediateRender: false }, ${r2(t.at + 0.2)});`);
  L.push(`      tl.to("#${p}-run", { y: 0, rotation: 0, duration: 0.2 }, ${r2(stop)});`);
  L.push(`      tl.fromTo("#${p}-back", { x: 120 }, { x: -120, duration: ${r2(stop - t.at)}, ease: "none" }, ${t.at});`);
  rush(L, p, "sl", 7, t.at + 0.2, Math.floor((stop - t.at) / 0.36) - 2);
  again({ leave: stop }, t.at + 0.3, 0.5, (at, k) => spray(L, p, `du${k % 2}`, at, 6, 50, 34));
  ["d0", "d1", "d2"].forEach((d, i) => drips(L, `#${p}-${d}`, t.at + 0.4 + i * 0.4, t, 80, 1.5));
  ["j0", "j1"].forEach((d, i) => drips(L, `#${p}-${d}`, t.at + 0.6 + i * 0.7, t, 56, 1.8));
  again({ leave: stop }, g - 0.4, 1.2, (at) => spray(L, p, "jb", at, 12, 80, 70));
  pose(L, p, "dan", T[0] + 0.1, "stretch"); pop(L, `#${p}-s1`, T[0] + 0.1); hop(L, q(p, "dan"), T[0] + 0.1, 20, 3);
  // The stop: the juice flies out of the glass
  spray(L, p, "jb", stop, 12, 130, 130); spray(L, p, "du0", stop, 6, 90, 40); quake(L, `#${p}-trees`, stop, 5);
  pose(L, p, "ryan", stop + 0.1, "oops"); pop(L, `#${p}-s2`, T[1]); shake(L, `#${p}-cup`, stop + 0.2, 7); emote(L, q(p, "ryan"), "sad", T[1] + 2, T[2]);
  fade(L, `#${p}-s1`, stop + 0.4, 0, 0.25); fade(L, `#${p}-s2`, T[2] - 0.2, 0, 0.25);
  const beat = (id, at) => { L.push(`      tl.to("#${p}-${id}a", { x: -12, duration: 0.24, yoyo: true, repeat: 3, ease: "power2.out" }, ${r2(at)});`); fling(L, p, `w${id}`, at, 10, 130); };
  const C = T[2] + 1.6;
  pose(L, p, "dan", T[2], "clap");
  pop(L, `#${p}-han`, C); open(L, p, "rhan", C + 0.1, 3); pop(L, `#${p}-zhi`, C + 0.7); open(L, p, "rzhi", C + 0.8, 3);
  beat("han", C + 1.6); beat("zhi", C + 1.6); pillIn(L, `#${p}-p1`, C + 1.9);
  pose(L, p, "ryan", T[3], "approve"); hop(L, q(p, "ryan"), T[3], 22, 1); hop(L, `#${p}-cup`, T[3], 22, 1);
  pop(L, `#${p}-bing`, T[3] + 0.9); open(L, p, "rbing", T[3] + 1, 3); beat("bing", T[3] + 1.8); pillIn(L, `#${p}-p2`, T[3] + 2.4);
  again(t, T[3] + 6, 6, (s) => {
    beat("han", s); beat("zhi", s + 0.8); beat("bing", s + 2);
    pose(L, p, "ryan", s, "oops"); pose(L, p, "ryan", s + 2.4, "approve"); pose(L, p, "dan", s, "stretch"); pose(L, p, "dan", s + 2.4, "clap");
  });
  return { svg, lines: L.join("\n") };
}

function riverScene(p, t) {
  const { L, g } = start(t);
  const pen = kaiPen(`${p}-rv`, "河", 36, -256, 150, { color: BLUE, ghost: "#e6eef5" });
  const svg = shell(p, `${outdoor(p, ["#8fa9bd", "#d3e2ea"], `${land(p, "M-60 300 Q240 230 560 290 Q860 240 1160 300 V600 H-60Z", "#7fae86")}`)}
    ${wave(`${p}-w1`, 366, 1100, 8, "#6fb6dc")}${wave(`${p}-w2`, 398, 1100, 9, "#54a5d4", 130)}
    ${paper(p, `${cloud(`${p}-c1`, 180, 76, 1.2, "#8593a3")}${cloud(`${p}-c2`, 560, 58, 1.1, "#96a3b2")}`)}
    <g id="${p}-sail"><g id="${p}-float">${boat(p, 760, 412, 0.92, pen)}<g id="${p}-tm">${who(p, "tommy", 670, 396, 210)}</g></g>${ring(p, "hr", 866, 246, "#54ADF4", 9)}${bits(p, "hb", 866, 246, 14, { size: 11 })}</g>${["bw0", "bw1"].map((k) => bits(p, k, 600, 440, 10, { water: true, size: 13 })).join("")}
    ${wave(`${p}-w3`, 440, 1100, 9, "#3f93c6", 150, 160)}
    <g id="${p}-leaf"><path d="M420 432 Q452 404 494 424 Q462 452 420 432Z" fill="#7bc043" stroke="#4b8b2b" stroke-width="3"/><path d="M424 432 L486 425" stroke="#4b8b2b" stroke-width="3"/></g>
    ${land(p, "M-60 420 Q120 398 330 424 Q440 444 470 600 H-60Z", "#b99768")}
    ${[[560, 470], [700, 500], [860, 476], [1010, 502], [520, 420], [1060, 440], [780, 452]].map(([x, y], i) => ring(p, `rp${i}`, x, y, "#e4f4ff", 5, 0.3)).join("")}${drifts(p, "lf", 6, ["#7bc043", "#a5cf4f", "#d9a441"])}
    ${rain(p, L, t, t.at + 0.3, { n: 34, color: "#ffffff", op: 0.75 })}
    ${who(p, "dan", 90, 506, 232, false, 0)}${who(p, "ryan", 280, 508, 254, false, 2)}
    <g id="${p}-cup">${glass(p, `${p}-g`, 384, 440, 0.8, 0.5, 2)}</g>
    ${ring(p, "ir", 282, 170, "#ffd54a", 11)}<g id="${p}-bulb" opacity="0"><circle cx="282" cy="170" r="50" fill="#fff3a6" opacity="0.55"/><path d="M282 130 a36 36 0 0 1 20 66 v14 h-40 v-14 a36 36 0 0 1 20 -66Z" fill="#ffd54a" stroke="#ffffff" stroke-width="5"/><path d="M266 218 h32 M270 228 h24" stroke="#7a6a58" stroke-width="6" stroke-linecap="round"/></g>${bits(p, "ib", 282, 170, 12, { size: 12 })}
    ${b(p, "s1", 210, 190, 190, 292, "冰溶緊呀！", 30)}${b(p, "s2", 24, 200, 170, 96, "睇塊樹葉！", 28)}${b(p, "s3", 170, 186, 210, 292, "坐船仲快！", 32)}
    ${pill(p, `${p}-pill`, 900, 60, "三點水 + 可 = 河", BLUE, 28)}${wash(p, "wash", "#fff3c4")}`);
  drawOn(L, p, t);
  ["dan", "ryan"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.3, t, 1.5 + i * 0.1));
  [[1, 110, 3.4], [2, 130, 3], [3, 150, 2.6]].forEach(([i, dx, d]) => flow(L, `${p}-w${i}`, t.at, t, dx, d));
  const T = beats([16, 21, 20, 14]).map((x) => g + x), D = T[2] + 3.4;
  for (let i = 0; i < 7; i++) again(t, t.at + 0.5 + i * 0.27, 1.9, (at) => open(L, p, `rp${i}`, at, 1, 0.75), 45);
  drift(L, p, "lf", 6, t.at + 0.5, t);
  loop(L, `#${p}-float`, "y: 0, rotation: -1.2, svgOrigin: \"760 430\"", "y: 7, rotation: 1.2", t.at, t, 1.1);
  for (let s = t.at + 0.4, k = 0; s < t.leave - 5 && k < 14; s += 6, k++) L.push(`      tl.fromTo("#${p}-leaf", { x: 0, opacity: 1 }, { x: 720, duration: 5.6, ease: "none", immediateRender: false }, ${r2(s)});`);
  loop(L, `#${p}-c1`, "x: 0", "x: 40", t.at, t, 3.4);
  L.push(`      tl.set("#${p}-sail", { x: 760 }, ${t.at});`);
  pose(L, p, "ryan", T[0] + 0.1, "rush"); pose(L, p, "ryan", T[0] + 1.2, "oops"); pop(L, `#${p}-s1`, T[0] + 1); shake(L, `#${p}-cup`, T[0] + 1.2, 6); emote(L, q(p, "ryan"), "sad", T[0] + 2, T[1]);
  fade(L, `#${p}-s1`, T[1], 0, 0.25);
  pose(L, p, "dan", T[1], "stretch"); hop(L, q(p, "dan"), T[1], 20, 1); pop(L, `#${p}-s2`, T[1]);
  fade(L, `#${p}-s2`, T[2] - 0.2, 0, 0.25);
  // The idea, then the boat that Uncle Tommy brings
  pop(L, `#${p}-bulb`, T[2]); open(L, p, "ir", T[2] + 0.1, 3.4); fling(L, p, "ib", T[2] + 0.1, 12, 150); light(L, p, T[2] + 0.05, "wash", 0.22);
  pose(L, p, "ryan", T[2], "boast"); hop(L, q(p, "ryan"), T[2], 26, 2); hop(L, `#${p}-cup`, T[2], 26, 2);
  fade(L, `#${p}-bulb`, T[2] + 2.2, 0, 0.3); pop(L, `#${p}-s3`, T[2] + 2.4);
  L.push(`      tl.to("#${p}-sail", { x: 0, duration: 2.2, ease: "power2.out" }, ${r2(D)});`); [0.2, 0.8, 1.4].forEach((d, k) => spray(L, p, `bw${k % 2}`, D + d + 0.5, 10, 90, 80));
  pose(L, p, "dan", T[3], "clap"); hop(L, q(p, "dan"), T[3], 20, 2); fade(L, `#${p}-s3`, T[3] + 1, 0, 0.3);
  const w0 = Math.max(D + 2.8, T[3] + 2.6), wd = strokeCount("河") * 0.62;
  const shine = (at) => { open(L, p, "hr", at, 3.2); fling(L, p, "hb", at, 14, 170); };
  writeKai(L, `${p}-rv`, "河", w0, 0.55); pose(L, p, "tommy", w0, "magic"); pillIn(L, `#${p}-pill`, w0 + wd + 0.3); shine(w0 + wd + 0.1);
  again(t, w0 + wd + 6, wd + 6, (s) => {
    wipeKai(L, `${p}-rv`, "河", s - 0.6); writeKai(L, `${p}-rv`, "河", s, 0.55); shine(s + wd + 0.1); pose(L, p, "tommy", s, "magic"); pose(L, p, "tommy", s + wd, "present");
    pose(L, p, "ryan", s, "approve"); pose(L, p, "ryan", s + wd, "boast"); spray(L, p, "bw0", s + 1, 10, 80, 60);
  });
  return { svg, lines: L.join("\n") };
}

// The jug on its crate: juice at the bottom, room for ice and water. Its foot at (x, y).
const jug = (p, x, y) => `${paper(p, `<path d="M${x - 74} ${y} H${x + 74} V${y + 66} H${x - 74}Z" fill="#c98f52"/><path d="M${x - 74} ${y + 22} H${x + 74} M${x - 74} ${y + 44} H${x + 74}" stroke="#a06a36" stroke-width="5"/>`)}
  <g id="${p}-jug"><path d="M${x + 44} ${y - 96} q44 0 40 36 q-4 32 -42 34" fill="none" stroke="#ffffff" stroke-width="12"/>${paper(p, `<path d="M${x - 58} ${y - 124} L${x - 46} ${y - 118} H${x + 48} L${x + 42} ${y} H${x - 42}Z" fill="#eaf7ff"/>`)}
  <defs><clipPath id="${p}-jc"><path d="M${x - 44} ${y - 114} H${x + 44} L${x + 38} ${y - 5} H${x - 38}Z"/></clipPath></defs><g clip-path="url(#${p}-jc)"><g id="${p}-juice"><rect x="${x - 60}" y="${y - 32}" width="120" height="140" fill="#ff9f3f"/><path d="M${x - 60} ${y - 32} h120" stroke="#ffc27a" stroke-width="7"/>${[[-20, 4], [8, 10], [26, 2]].map(([a, c], i) => `<rect id="${p}-ic${i}" x="${x + a - 10}" y="${y - 34 + c}" width="20" height="20" rx="4" fill="#ffffff" stroke="#bfe3f7" stroke-width="2" opacity="${i ? 0 : 0.9}"/>`).join("")}</g></g>
  <path d="M${x - 34} ${y - 100} L${x - 28} ${y - 18}" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity="0.8"/></g>`;

const parasol = (p, x, y) => paper(p, `<g transform="translate(${x} ${y})"><path d="M-5 0 V-230 H5 V0Z" fill="#ffffff"/><path d="M-130 -190 Q0 -330 130 -190 Q86 -210 44 -192 Q0 -212 -44 -192 Q-86 -210 -130 -190Z" fill="#F57FA8"/><path d="M-44 -192 Q-30 -260 0 -276 Q30 -260 44 -192 Q0 -212 -44 -192Z" fill="#ffffff"/></g>`);
function beachScene(p, t) {
  const { L, g } = start(t);
  const JX = 356, JY = 442, TOP = ["冰", "水", "汁"], S = 104, X = (i) => 300 + i * 176;
  const cup = (i, x, y) => `<g id="${p}-c${i}" opacity="0">${glass(p, `${p}-g${i}`, x, y, 0.62, 0.86, 2)}</g>`;
  const svg = shell(p, `${outdoor(p, ["#7fd3f7", "#fdf3d7"], `${sun(`${p}-sun`, 990, 82, 44)}${cloud(`${p}-cl1`, 120, 210, 0.6)}<rect x="-60" y="270" width="1220" height="330" fill="#49b0e4"/>`)}
    ${birds(p, "bd", -40, 130, 4)}${wave(`${p}-w1`, 292, 1100, 9, "#62bdea")}
    <g id="${p}-float">${boat(p, 900, 338, 0.6, kai(`${p}-sail`, "河", 40, -240, 130, { color: BLUE }))}</g>
    ${wave(`${p}-w2`, 336, 1100, 14, "#3fa3da", 160)}${wave(`${p}-w3`, 372, 1100, 12, "#8fd4f2", 140, 60)}
    ${glints(p, "sg", [[80, 312], [220, 330], [420, 306], [560, 326], [700, 310], [1050, 326]], "#ffffff", 10)}
    ${["sw0", "sw1"].map((k, i) => bits(p, k, [640, 1030][i], 396, 10, { water: true, size: 13 })).join("")}
    ${land(p, "M-60 402 Q260 384 600 404 Q900 390 1160 408 V600 H-60Z", "#f6dfa4")}
    <path id="${p}-foam" d="M-60 400 Q260 382 600 402 Q900 388 1160 406" fill="none" stroke="#ffffff" stroke-width="12" stroke-linecap="round" opacity="0.9"/>
    ${parasol(p, 110, 470)}
    ${who(p, "jessica", 230, 508, 250)}${who(p, "ryan", 566, 510, 258, false, 3)}${who(p, "dan", 752, 508, 232, false, 3)}${who(p, "tommy", 960, 510, 280)}
    ${jug(p, JX, JY)}<g id="${p}-stream" opacity="0"><path d="M${JX - 40} ${JY - 190} Q${JX - 10} ${JY - 196} ${JX - 6} ${JY - 40}" fill="none" stroke="#9fdcff" stroke-width="14" stroke-linecap="round"/></g>
    ${[0, 1, 2].map((i) => `<g id="${p}-fi${i}" opacity="0"><rect x="${JX - 24 + i * 16}" y="${JY - 130}" width="24" height="24" rx="5" fill="#ffffff" stroke="#8fd0ee" stroke-width="3"/></g>`).join("")}
    ${bits(p, "jw", JX, JY - 110, 12, { water: true, size: 13, colors: ["#ffb866", "#9fdcff", "#ffffff"] })}${ring(p, "jr", JX, JY - 60, "#ffd54a", 11)}${bits(p, "js", JX, JY - 60, 16, { size: 13 })}
    <g id="${p}-cup">${glass(p, `${p}-g`, 486, 440, 0.84, 0.5, 2)}</g>
    ${cup(0, 300, 430)}${cup(1, 642, 436)}${cup(2, 822, 436)}${cup(3, 884, 430)}
    ${[[300, 380], [642, 386], [822, 386], [884, 380]].map(([x, y], i) => bits(p, `cb${i}`, x, y, 8, { size: 10 })).join("")}
    ${TOP.map((c, i) => `${ring(p, `tr${i}`, X(i) + S / 2, 26 + S / 2, "#ffffff", 9)}<g id="${p}-t${i}" opacity="0">${paper(p, square(X(i), 26, S))}${kai(`${p}-tk${i}`, c, X(i), 26, S, { color: [BLUE, "#2f7fc4", "#c9481f"][i] })}</g>`).join("")}
    ${[0, 1].map((i) => `<g id="${p}-pl${i}" opacity="0">${words(X(i) + S + 36, 100, 56, "+", INK)}</g>`).join("")}
    ${b(p, "s1", 120, 180, 220, 232, "仲有冰喎！", 32)}${b(p, "s2", 460, 180, 230, 576, "倒瀉咗半杯…", 30)}${b(p, "s3", 640, 190, 230, 754, "佢諗到坐船！", 30)}${b(p, "s5", 482, 172, 180, 576, "乾杯！", 36)}
    ${confetti(p, L, g + 23, 22)}`);
  drawOn(L, p, t);
  ["jessica", "ryan", "dan", "tommy"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.25, t, 1.5 + i * 0.08));
  [[1, 110, 4], [2, 160, 3], [3, 140, 3.4]].forEach(([i, dx, d]) => flow(L, `${p}-w${i}`, t.at, t, dx, d));
  loop(L, `#${p}-w2`, "y: 0", "y: -16", t.at, t, 1.3); loop(L, `#${p}-foam`, "y: 0", "y: 16", t.at, t, 1.5);
  flock(L, p, "bd", 4, t.at, t); glint(L, p, "sg", 6, t.at + 0.5, t); again(t, t.at + 1.2, 3, (at, k) => spray(L, p, `sw${k % 2}`, at, 10, 110, 70), 24);
  L.push(`      tl.fromTo("#${p}-float", { x: 380 }, { x: 0, duration: ${r2(Math.max(1, g - t.at + 0.6))}, ease: "power2.out" }, ${t.at});`);
  L.push(`      tl.to("#${p}-sun", { rotation: 160, svgOrigin: "990 82", duration: ${r2(Math.max(4, t.leave - t.at))}, ease: "none" }, ${t.at});`);
  const T = beats([18, 16, 16, 23, 16]).map((x) => g + x), P = T[3] + 0.6;
  pose(L, p, "jessica", T[0] + 0.1, "show"); hop(L, q(p, "jessica"), T[0] + 0.1, 26, 2); pop(L, `#${p}-s1`, T[0] + 0.3); hop(L, `#${p}-cup`, T[0] + 0.6, 14, 2);
  fade(L, `#${p}-s1`, T[1], 0, 0.25); pose(L, p, "ryan", T[1], "oops"); pop(L, `#${p}-s2`, T[1] + 0.2); emote(L, q(p, "ryan"), "sad", T[1] + 0.4, T[2]);
  fade(L, `#${p}-s2`, T[2], 0, 0.25); pose(L, p, "dan", T[2], "stretch"); hop(L, q(p, "dan"), T[2], 20, 2); pop(L, `#${p}-s3`, T[2] + 0.2); pose(L, p, "tommy", T[2] + 1, "present");
  L.push(`      tl.set("#${p}-juice", { y: 44 }, ${t.at});`);
  // Jessica has ice and water: juice, ice, water into the jug, and it fills to the top
  fade(L, `#${p}-s3`, T[3], 0, 0.25); pose(L, p, "jessica", T[3], "ready"); pose(L, p, "ryan", T[3], "rush");
  L.push(`      tl.to("#${p}-cup", { x: -92, y: -96, rotation: -70, transformOrigin: "50% 50%", duration: 0.5, ease: "power2.out" }, ${r2(T[2] + 2.6)});`, `      tl.to("#${p}-cup", { opacity: 0, duration: 0.3 }, ${r2(T[2] + 3.4)});`); spray(L, p, "jw", T[2] + 3.1, 12, 70, 50);
  const up = (at, y) => L.push(`      tl.to("#${p}-juice", { y: ${y}, duration: 0.7, ease: "power1.out" }, ${r2(at)});`), top = (i, at) => { pop(L, `#${p}-t${i}`, at); open(L, p, `tr${i}`, at + 0.05, 2.4); };
  up(T[2] + 3.1, -4); top(2, T[2] + 3.1);
  [0, 1, 2].forEach((i) => L.push(`      tl.fromTo("#${p}-fi${i}", { opacity: 1, y: -210, rotation: 0, transformOrigin: "50% 50%" }, { y: 60, rotation: ${90 + i * 50}, duration: 0.5, ease: "power1.in", immediateRender: false }, ${r2(P + 0.8 + i * 0.22)});`, `      tl.set("#${p}-fi${i}", { opacity: 0 }, ${r2(P + 1.3 + i * 0.22)});`));
  top(0, P + 0.8); appear(L, `#${p}-pl0`, P + 1.6, 0.2, 1); spray(L, p, "jw", P + 1.35, 12, 80, 90); up(P + 1.3, -32); [1, 2].forEach((i) => appear(L, `#${p}-ic${i}`, P + 1.6, 0.2, 0.9));
  appear(L, `#${p}-stream`, P + 2, 0.15, 1); top(1, P + 2); appear(L, `#${p}-pl1`, P + 2.4, 0.2, 1); up(P + 2.1, -72); spray(L, p, "jw", P + 2.7, 12, 80, 80); fade(L, `#${p}-stream`, P + 3.1, 0, 0.2);
  open(L, p, "jr", P + 3.3, 3.8); fling(L, p, "js", P + 3.3, 16, 210);
  pose(L, p, "ryan", T[4], "approve"); hop(L, q(p, "ryan"), T[4], 26, 2); pop(L, `#${p}-s5`, T[4] + 2.2); pose(L, p, "jessica", T[4], "show"); pose(L, p, "dan", T[4], "clap"); pose(L, p, "tommy", T[4] + 1, "teach");
  const clink = (at) => [0, 1, 2, 3].forEach((i) => { L.push(`      tl.to("#${p}-c${i}", { y: -24, rotation: ${i % 2 ? -9 : 9}, transformOrigin: "50% 100%", duration: 0.25, yoyo: true, repeat: 1, ease: "power2.out" }, ${r2(at + i * 0.08)});`); fling(L, p, `cb${i}`, at + 0.2 + i * 0.08, 8, 90); });
  [0, 1, 2, 3].forEach((i) => pop(L, `#${p}-c${i}`, T[4] + 0.4 + i * 0.25)); clink(T[4] + 2.4);
  again(t, T[4] + 7, 5, (s) => { clink(s); open(L, p, "jr", s + 1.6, 3.4); fling(L, p, "js", s + 1.6, 16, 170); pose(L, p, "ryan", s, "boast"); pose(L, p, "ryan", s + 2.4, "approve"); pose(L, p, "jessica", s, "ready"); pose(L, p, "jessica", s + 2.4, "show"); pose(L, p, "dan", s, "stretch"); pose(L, p, "dan", s + 2.4, "clap"); });
  return { svg, lines: L.join("\n") };
}

const LINE = [..."河水流海浪大"];
function wavesScene(p, t) {
  const { L, g } = start(t);
  const T = beats([14, 9, 20, 17, 13]).map((x) => g + x), R = T[4] + 3.4;
  const S = 88, gap = 10, mid = 34, W = LINE.length * (S + gap) - gap + mid, x0 = 470 - W / 2, Y = 26, X = (i) => r2(x0 + i * (S + gap) + (i > 2 ? mid : 0)), BX = 806, BS = 78;
  const dolphin = `<path d="M-62 18 Q-20 -46 42 -18 Q58 -10 76 -10 Q60 6 40 4 Q-6 0 -44 30 L-72 44 L-62 26 L-86 14Z" fill="#5d7fb8" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/><path d="M-6 -30 Q-2 -52 -22 -56 Q-24 -40 -26 -26Z" fill="#5d7fb8"/><circle cx="46" cy="-10" r="4" fill="${INK}"/>`;
  const svg = shell(p, `${outdoor(p, ["#7fd3f7", "#fdf3d7"], `<defs><linearGradient id="${p}-ds" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8f6b"/><stop offset="0.55" stop-color="#ffd08a"/></linearGradient></defs><g id="${p}-dusk" opacity="0"><rect x="-60" y="-60" width="1220" height="660" fill="url(#${p}-ds)"/></g>
      <g id="${p}-set">${sun(`${p}-sun`, 700, 190, 54)}</g>${cloud(`${p}-cl1`, 200, 190, 0.6)}<rect x="-60" y="270" width="1220" height="330" fill="#49b0e4"/>`)}
    ${birds(p, "bd", -40, 150, 4)}${wave(`${p}-w1`, 292, 1100, 9, "#62bdea")}
    <g id="${p}-dol" opacity="0"><g transform="translate(640 306)">${dolphin}</g></g>${["da", "dz"].map((k, i) => bits(p, k, [566, 790][i], 316, 8, { water: true, size: 11 })).join("")}
    <g id="${p}-big"><path d="M560 460 Q610 250 790 214 Q900 204 916 280 Q856 246 812 290 Q776 350 860 460Z" fill="#2f8fca"/><path d="M660 306 Q740 214 836 220 Q900 226 916 280 Q856 246 812 290 Q776 262 660 306Z" fill="#ffffff"/></g>
    ${wave(`${p}-w2`, 336, 1100, 14, "#3fa3da", 160)}${wave(`${p}-w3`, 372, 1100, 12, "#8fd4f2", 140, 60)}
    <g id="${p}-gold" opacity="0"><path d="M660 300 h80 M630 322 h140 M676 344 h60 M640 366 h130" stroke="#ffe9a8" stroke-width="7" stroke-linecap="round"/></g>
    ${glints(p, "sg", [[80, 312], [330, 330], [480, 306], [560, 336], [720, 318], [980, 326], [1060, 306]], "#fffbe0", 11)}${bits(p, "cr", 850, 330, 16, { water: true, size: 17 })}
    ${land(p, "M-60 402 Q260 384 600 404 Q900 390 1160 408 V600 H-60Z", "#f6dfa4")}
    <path id="${p}-foam" d="M-60 400 Q260 382 600 402 Q900 388 1160 406" fill="none" stroke="#ffffff" stroke-width="14" stroke-linecap="round" opacity="0.9"/>
    <g id="${p}-board">${paper(p, `<rect x="${BX + 118}" y="330" width="18" height="150" fill="#8a5a34"/><rect x="${BX - 10}" y="236" width="${BS * 3 + 40}" height="${BS + 24}" rx="14" fill="#fff3d6"/>`)}${[..."海浪大"].map((c, i) => `<g id="${p}-bd-${i}">${kai(`${p}-bk${i}`, c, BX + 10 + i * BS, 248, BS, { color: "#c9481f" })}</g>`).join("")}</g>
    ${[0, 1, 2].map((i) => ring(p, `br${i}`, BX + 10 + i * BS + BS / 2, 287, "#ffd54a", 9)).join("")}
    ${who(p, "jessica", 150, 508, 246)}${who(p, "dan", 330, 508, 230, false, 3)}<g id="${p}-run">${who(p, "ryan", 650, 510, 256, false, 1)}</g>
    ${bits(p, "du0", 640, 498, 8, { dust: true, size: 13, colors: ["#e6c98a", "#fff0cc"] })}${bits(p, "rb", 650, 330, 14, { size: 13 })}
    ${LINE.map((c, i) => `<g id="${p}-h${i}" opacity="0">${paper(p, square(X(i), Y, S))}${kai(`${p}-c${i}`, c, X(i), Y, S, { color: [BLUE, INK, BLUE, BLUE, BLUE, INK][i] })}</g>`).join("")}<g id="${p}-comma" opacity="0">${words(r2(X(2) + S + 22), Y + S - 4, 60, "，")}</g>
    ${LINE.map((_, i) => bits(p, `ln${i}`, r2(X(i) + S / 2), Y + S / 2, 6, { water: true, size: 9 })).join("")}
    ${b(p, "s1", 510, 170, 220, 640, "鬥快去玩水！", 30)}${b(p, "s2", 230, 186, 210, 336, "識唔識睇呀？", 30)}${b(p, "s3", 545, 170, 190, 640, "海浪大！", 36)}${b(p, "s4", 70, 176, 180, 156, "你好叻呀！", 30)}`);
  drawOn(L, p, t);
  ["jessica", "ryan", "dan"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.3, t, 1.5 + i * 0.1));
  [[1, 110, 4], [2, 160, 3], [3, 140, 3.4]].forEach(([i, dx, d]) => flow(L, `${p}-w${i}`, t.at, t, dx, d));
  loop(L, `#${p}-w2`, "y: 0", "y: -16", t.at, t, 1.3); loop(L, `#${p}-foam`, "y: 0", "y: 18", t.at, t, 1.5);
  flock(L, p, "bd", 4, t.at, t); glint(L, p, "sg", 7, t.at + 0.5, t);
  // the big wave rises behind the board and breaks, again and again
  L.push(`      tl.set("#${p}-big", { y: 170 }, ${t.at});`);
  again(t, t.at + 0.5, 4.2, (at) => { L.push(`      tl.fromTo("#${p}-big", { y: 170, x: -70 }, { y: 0, x: 0, duration: 1.4, ease: "sine.out", immediateRender: false }, ${r2(at)});`, `      tl.to("#${p}-big", { y: 170, x: 60, duration: 1, ease: "sine.in" }, ${r2(at + 1.6)});`); spray(L, p, "cr", at + 1.7, 16, 220, 130); }, 21);
  // Ryan races off, then sees the board
  L.push(`      tl.set("#${p}-run", { x: -190 }, ${t.at});`);
  L.push(`      tl.to("#${p}-run", { x: 0, duration: 1.7, ease: "power1.in" }, ${r2(T[0] + 0.3)});`, `      tl.fromTo("#${p}-run", { y: 0 }, { y: -15, duration: 0.16, yoyo: true, repeat: 9, ease: "sine.inOut", immediateRender: false }, ${r2(T[0] + 0.3)});`);
  pop(L, `#${p}-s1`, T[0] + 0.1); fade(L, `#${p}-s1`, T[0] + 1.9, 0, 0.2);
  spray(L, p, "du0", T[0] + 2, 8, 100, 50); pose(L, p, "ryan", T[0] + 2, "oops"); emote(L, q(p, "ryan"), "wow", T[0] + 2.1, T[2] - 0.2); shake(L, `#${p}-board`, T[0] + 2.2, 7);
  pose(L, p, "dan", T[1], "stretch"); pop(L, `#${p}-s2`, T[1]); fade(L, `#${p}-s2`, T[2], 0, 0.25);
  // he reads it, a character at a time
  const read = (at, step) => [0, 1, 2].forEach((i) => { L.push(`      tl.fromTo("#${p}-bd-${i}", { scale: 1, transformOrigin: "50% 50%" }, { scale: 1.3, duration: 0.24, yoyo: true, repeat: 1, ease: "power2.out", immediateRender: false }, ${r2(at + i * step)});`); open(L, p, `br${i}`, at + i * step, 2); });
  pose(L, p, "ryan", T[2], "rush"); read(T[2] + 0.6, 0.55);
  pose(L, p, "ryan", T[2] + 2.3, "approve"); pop(L, `#${p}-s3`, T[2] + 2.3); fling(L, p, "rb", T[2] + 2.4, 14, 210); hop(L, q(p, "ryan"), T[2] + 2.4, 24, 2);
  fade(L, `#${p}-s3`, T[3], 0, 0.25); pose(L, p, "jessica", T[3], "show"); hop(L, q(p, "jessica"), T[3], 24, 2); pop(L, `#${p}-s4`, T[3]); pose(L, p, "dan", T[3] + 0.4, "clap");
  L.push(`      tl.to("#${p}-run", { x: -130, duration: 1.6, ease: "sine.inOut" }, ${r2(T[3] + 1)});`); fade(L, `#${p}-s4`, T[4], 0, 0.25);
  // the sun goes down over the sea
  appear(L, `#${p}-dusk`, T[3] + 1.4, 3.4); appear(L, `#${p}-gold`, T[3] + 2.6, 2, 0.9);
  L.push(`      tl.to("#${p}-set", { y: 62, duration: 4.4, ease: "sine.inOut" }, ${r2(T[3] + 1.4)});`);
  loop(L, `#${p}-gold`, "x: -8", "x: 8", T[3] + 2.6, t, 0.8);
  pose(L, p, "ryan", T[4], "boast");
  // dolphins far out
  again(t, T[4] + 0.4, 5.2, (at) => {
    L.push(`      tl.fromTo("#${p}-dol", { opacity: 1, x: -90, y: 70, rotation: -46, transformOrigin: "50% 50%" }, { x: 160, duration: 1.4, ease: "none", immediateRender: false }, ${r2(at)});`, `      tl.to("#${p}-dol", { y: -58, rotation: 0, duration: 0.7, ease: "power2.out" }, ${r2(at)});`, `      tl.to("#${p}-dol", { y: 74, rotation: 50, duration: 0.7, ease: "power2.in" }, ${r2(at + 0.7)});`, `      tl.set("#${p}-dol", { opacity: 0 }, ${r2(at + 1.4)});`);
    spray(L, p, "da", at + 0.1, 8, 50, 50); spray(L, p, "dz", at + 1.3, 8, 60, 60);
  });
  LINE.forEach((_, i) => { pop(L, `#${p}-h${i}`, R + i * 0.25); fling(L, p, `ln${i}`, R + 0.15 + i * 0.25, 6, 90); }); pop(L, `#${p}-comma`, R + 0.8);
  again(t, R + 4.2, 5.5, (s) => {
    LINE.forEach((_, i) => { L.push(`      tl.to("#${p}-h${i}", { y: -13, duration: 0.24, yoyo: true, repeat: 1, ease: "power2.out" }, ${r2(s + i * 0.45)});`); fling(L, p, `ln${i}`, s + i * 0.45, 6, 80); });
    read(s + 1.35, 0.45);
    pose(L, p, "ryan", s, "approve"); pose(L, p, "ryan", s + 2.7, "boast"); pose(L, p, "jessica", s, "ready"); pose(L, p, "jessica", s + 2.7, "show"); pose(L, p, "dan", s, "stretch"); pose(L, p, "dan", s + 2.7, "clap");
  });
  return { svg, lines: L.join("\n") };
}

// ---- The character cards --------------------------------------------------------------------------------------------------------
const ryanCard = (ch, rule, color, speak, extra = {}) => strokeCard(ch, strokeWet({ rule, color, speak, actor: "ryan", busy: "rush", idle: "oops", done: "approve", ...extra }));
const over = (draw) => ({ props: (p) => `<g id="${p}-up" opacity="0">${draw(p)}</g>`, act: (L, p, at) => pop(L, `#${p}-up`, at), reset: (L, p, at) => fade(L, `#${p}-up`, at, 0, 0.3) });
const shui = ryanCard("水", "先寫中間，再寫兩邊", BLUE, "飲水先！");
const yu = ryanCard("雨", "最後寫四點", "#2f7fc4", "落雨喇！", over((p) => `${cloud(`${p}-cl`, 700, 208, 0.5, "#9fb0c2")}${drop(`${p}-a`, 676, 246, 0.8)}${drop(`${p}-b`, 724, 246, 0.8)}`));
const liu = ryanCard("流", "三點水開頭", "#8a6bd1", "流呀流！", { per: 0.55 });

const rp = [["ryan", 0.2, "oops"], ["ryan", 2.7, "approve"]];
const bing = joinCard("冰", "水", joinWet({ left: "冫", split: 2, speak: "好凍呀！", poses: rp, rule: "兩點 + 水 = 冰",
  picture: (p) => `${glass(p, `${p}-g`, 730, 350, 1.25)}${who(p, "ryan", 580, 588, 270)}`,
  act: (L, p, at) => [0, 1, 2].forEach((i) => L.push(`      tl.fromTo("#${p}-g-i${i}", { y: 0 }, { y: ${-9 + i * 3}, duration: 0.2, yoyo: true, repeat: 5, immediateRender: false }, ${r2(at + i * 0.1)});`)) }));
const zhi = joinCard("汁", "十", joinWet({ left: "氵", split: 3, speak: "果汁呀！", poses: rp, rule: "三點水 + 十 = 汁",
  picture: (p) => `${glass(p, `${p}-g`, 730, 350, 1.25)}${drop(`${p}-j0`, 762, 366, 1, "#ff9f3f", 0)}${drop(`${p}-j1`, 706, 370, 0.8, "#ff9f3f", 0)}${who(p, "ryan", 580, 588, 270)}`,
  act: (L, p, at) => [0, 1].forEach((i) => L.push(`      tl.fromTo("#${p}-j${i}", { opacity: 1, y: 0 }, { opacity: 0, y: 90, duration: 0.8, ease: "power1.in", repeat: 1, immediateRender: false }, ${r2(at + i * 0.3)});`)) }));
const han = joinCard("汗", "干", joinWet({ left: "氵", split: 3, speak: "出汗喇！", poses: [["ryan", 0.2, "rush"], ["ryan", 2.7, "oops"]], rule: "三點水 + 干 = 汗",
  picture: (p) => `${who(p, "ryan", 620, 588, 300)}${[[530, 330], [716, 320], [512, 392], [736, 388]].map(([x, y], i) => drop(`${p}-d${i}`, x, y, 1, "#54ADF4", 0)).join("")}`,
  act: (L, p, at) => [0, 1, 2, 3].forEach((i) => L.push(`      tl.fromTo("#${p}-d${i}", { opacity: 1, y: 0 }, { opacity: 0, y: 100, duration: 0.9, ease: "power1.in", repeat: 1, immediateRender: false }, ${r2(at + i * 0.2)});`)) }));
// A framed bit of water behind the lead's head.
const water = (p, sky, inner) => frame(p, "wt", 482, 190, 288, 170, sky, inner);
const surge = (L, p, id, at, dy = -14) => L.push(`      tl.fromTo("#${p}-${id}", { y: 0 }, { y: ${dy}, duration: 0.4, yoyo: true, repeat: 5, ease: "sine.inOut", immediateRender: false }, ${r2(at)});`);
const slide = (L, p, id, at, dx, d = 2.6) => L.push(`      tl.fromTo("#${p}-${id}", { x: 0 }, { x: ${dx}, duration: ${d}, ease: "none", immediateRender: false }, ${r2(at)});`);
const riverIn = (p) => `<path d="M460 250 Q540 214 620 246 Q700 214 800 250 V380 H460Z" fill="#86c96f"/><path d="M600 240 Q640 280 560 300 Q500 324 540 380 H720 Q650 330 700 304 Q730 280 640 240Z" fill="#54b4e6"/><g id="${p}-fl"><path d="M604 262 q14 8 28 2 M584 302 q20 9 44 2 M576 334 q24 10 52 2" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
const he = joinCard("河", "可", joinWet({ left: "氵", split: 3, speak: "河邊到喇！", poses: rp, rule: "三點水 + 可 = 河",
  picture: (p) => `${water(p, "#cfeefc", riverIn(p))}${who(p, "ryan", 600, 588, 246)}`, act: (L, p, at) => surge(L, p, "fl", at, 16) }));
const hai = joinCard("海", "每", joinWet({ left: "氵", split: 3, speak: "大海呀！", rule: "三點水 + 每 = 海", poses: [["jessica", 0.2, "ready"], ["jessica", 2.7, "show"]],
  picture: (p) => `${water(p, "#cfeefc", `${wave(`${p}-w1`, 270, 820, 9, "#62bdea", 90, 120, 380)}${wave(`${p}-w2`, 312, 820, 10, "#3fa3da", 110, 100, 360)}`)}${who(p, "jessica", 600, 588, 246)}`,
  act: (L, p, at) => { slide(L, p, "w1", at, 40); surge(L, p, "w2", at, -10); } }));
const yang = joinCard("洋", "羊", joinWet({ left: "氵", split: 3, speak: "洋同羊，同音！", rule: "三點水 + 羊 = 洋", poses: [["dan", 0.2, "stretch"], ["dan", 2.7, "clap"]],
  picture: (p) => `${water(p, "#cfeefc", `${wave(`${p}-w1`, 262, 820, 7, "#62bdea", 90, 120, 380)}<g id="${p}-ship"><path d="M560 268 H690 L674 296 H578Z" fill="#c9713a"/><path d="M618 266 V212 L660 256 H624" fill="#ffffff" stroke="#8a5a34" stroke-width="4"/></g>${wave(`${p}-w2`, 300, 820, 8, "#3fa3da", 110, 100, 360)}`)}${who(p, "dan", 610, 588, 226, false, 3)}`,
  act: (L, p, at) => slide(L, p, "ship", at, 60) }));
const lang = joinCard("浪", "良", joinWet({ left: "氵", split: 3, speak: "個浪好大！", rule: "三點水 + 良 = 浪", poses: rp,
  picture: (p) => `${water(p, "#cfeefc", `<g id="${p}-big"><path d="M470 360 Q490 230 600 214 Q660 212 672 254 Q640 236 616 258 Q596 286 640 360Z" fill="#3fa3da"/><path d="M536 262 Q576 214 640 220 Q664 226 672 254 Q640 236 616 258 Q604 240 536 262Z" fill="#ffffff"/></g>${wave(`${p}-w2`, 326, 820, 10, "#62bdea", 110, 100, 360)}`)}${who(p, "ryan", 620, 588, 236)}`,
  act: (L, p, at) => L.push(`      tl.fromTo("#${p}-big", { y: 60, x: -20 }, { y: 0, x: 24, duration: 0.7, yoyo: true, repeat: 3, ease: "sine.inOut", immediateRender: false }, ${r2(at)});`) }));

// ---- The words ----------------------------------------------------------------------------------------------------------------------
const pic = (p, sky, inner) => frame(p, "pic", 116, 276, 340, 284, sky, inner);
const RP = [["ryan", 0.2, "oops"], ["ryan", 1.8, "approve"]];
const heliu = wordCard("河流", wordFx(true)({ color: BLUE, poses: RP,
  picture: (p) => `${pic(p, "#cfeefc", `<path d="M90 370 Q200 300 290 356 Q380 300 480 366 V600 H90Z" fill="#86c96f"/><path d="M270 352 Q330 400 220 440 Q130 480 200 600 H400 Q300 500 360 450 Q400 400 310 350Z" fill="#54b4e6"/><g id="${p}-fl"><path d="M280 386 q14 8 30 2 M236 446 q24 11 54 2 M208 506 q28 12 62 2" stroke="#ffffff" stroke-width="6" fill="none" stroke-linecap="round"/></g>`)}${who(p, "ryan", 606, 590, 286)}`,
  act: (L, p, at) => surge(L, p, "fl", at, 24) }));
const liushui = wordCard("流水", wordFx(true)({ color: "#8a6bd1", poses: [["dan", 0.2, "stretch"], ["dan", 1.8, "clap"]],
  picture: (p) => `${pic(p, "#e6f4ea", `<path d="M116 276 H220 V430 Q200 440 116 440Z M456 276 H352 V430 Q380 440 456 440Z" fill="#9a8f80"/><path d="M220 300 H352 V520 H220Z" fill="#7cc8ee"/>${[0, 1, 2, 3, 4].map((i) => `<path id="${p}-f${i}" d="M${236 + i * 25} 306 v60" stroke="#ffffff" stroke-width="8" stroke-linecap="round"/>`).join("")}<ellipse cx="286" cy="532" rx="150" ry="36" fill="#54b4e6"/>`)}${who(p, "dan", 606, 590, 270, false, 3)}`,
  act: (L, p, at) => [0, 1, 2, 3, 4].forEach((i) => L.push(`      tl.fromTo("#${p}-f${i}", { y: 0 }, { y: 160, duration: 0.55, ease: "power1.in", repeat: 4, immediateRender: false }, ${r2(at + i * 0.13)});`)) }));
const haiyang = wordCard("海洋", wordFx(true)({ color: BLUE, poses: [["jessica", 0.2, "ready"], ["jessica", 1.8, "show"]],
  picture: (p) => `${pic(p, "#3f9fd6", `<rect x="100" y="260" width="380" height="60" fill="#cfeefc"/>${wave(`${p}-wv1`, 326, 480, 8, "#3f9fd6", 90, 300, 0)}<g id="${p}-fish"><path d="M196 432 Q240 396 296 432 Q240 468 196 432Z" fill="#ff9f3f"/><path d="M200 432 L166 408 V456Z" fill="#ff9f3f"/><circle cx="274" cy="426" r="5" fill="${INK}"/></g><path d="M150 560 q-14 -40 4 -70 q14 -30 -2 -60 M410 560 q14 -36 -2 -66 q-12 -28 4 -56" stroke="#3b9b5c" stroke-width="12" fill="none" stroke-linecap="round"/>`)}${who(p, "jessica", 606, 590, 286)}`,
  act: (L, p, at) => { slide(L, p, "wv1", at, 90, 3.4); slide(L, p, "fish", at, 110, 3); } }));
const hailang = wordCard("海浪", wordFx(true)({ color: BLUE, poses: RP,
  picture: (p) => `${pic(p, "#cfeefc", `<g id="${p}-big"><path d="M100 560 Q130 340 280 316 Q372 312 386 384 Q340 352 304 390 Q276 440 340 560Z" fill="#3fa3da"/><path d="M196 392 Q240 322 330 324 Q376 334 386 384 Q340 352 304 390 Q284 362 196 392Z" fill="#ffffff"/></g>${wave(`${p}-wv2`, 510, 480, 12, "#62bdea", 120, 100, 0)}`)}${who(p, "ryan", 606, 590, 286)}`,
  act: (L, p, at) => L.push(`      tl.fromTo("#${p}-big", { y: 80, x: -30 }, { y: 0, x: 40, duration: 0.8, yoyo: true, repeat: 3, ease: "sine.inOut", immediateRender: false }, ${r2(at)});`) }));
const yushui = wordCard("雨水", wordFx(true)({ color: "#2f7fc4", poses: [["dan", 0.2, "stretch"], ["dan", 1.8, "clap"]],
  picture: (p) => `${pic(p, "#dfe8ee", `${cloud(`${p}-cl`, 286, 346, 1.2, "#8593a3")}${[0, 1, 2, 3, 4].map((i) => drop(`${p}-d${i}`, 196 + i * 46, 404, 0.9)).join("")}<ellipse cx="286" cy="536" rx="130" ry="20" fill="#7cc8ee"/>`)}${who(p, "dan", 606, 590, 270, false, 3)}`,
  act: (L, p, at) => [0, 1, 2, 3, 4].forEach((i) => L.push(`      tl.fromTo("#${p}-d${i}", { opacity: 1, y: 0 }, { opacity: 0.2, y: 124, duration: 0.6, ease: "power1.in", repeat: 4, immediateRender: false }, ${r2(at + (i * 2 % 5) * 0.12)});`)) }));
const guozhi = wordCard("果汁", wordFx(true)({ mine: ["汁"], color: "#c9481f", poses: [["jessica", 0.2, "ready"], ["jessica", 1.8, "show"]],
  picture: (p) => `<g id="${p}-or">${paper(p, `<circle cx="170" cy="526" r="52" fill="#ff9f3f"/><path d="M170 476 q10 -26 40 -24 q-8 26 -40 24Z" fill="#6cc06a"/>`)}</g>${glass(p, `${p}-g`, 330, 584, 2.2)}${who(p, "jessica", 606, 590, 286)}`,
  act: (L, p, at) => { hop(L, `#${p}-or`, at, 26, 2); hop(L, `#${p}-g`, at + 0.5, 14, 2); } }));
const hanshui = wordCard("汗水", wordFx(true)({ color: BLUE, poses: [["ryan", 0.2, "rush"], ["ryan", 3, "oops"]],
  picture: (p) => `${who(p, "ryan", 400, 590, 320)}${[[296, 330], [506, 322], [280, 400], [528, 396], [310, 460]].map(([x, y], i) => drop(`${p}-d${i}`, x, y, 1.1)).join("")}`,
  act: (L, p, at) => { hop(L, q(p, "ryan"), at, 24, 4); [0, 1, 2, 3, 4].forEach((i) => L.push(`      tl.fromTo("#${p}-d${i}", { opacity: 1, y: 0 }, { opacity: 0, y: 120, duration: 0.9, ease: "power1.in", repeat: 2, immediateRender: false }, ${r2(at + i * 0.16)});`, `      tl.set("#${p}-d${i}", { opacity: 1, y: 0 }, ${r2(at + 3.6)});`)); } }));
const bingshui = wordCard("冰水", wordFx(true)({ color: "#2f7fc4", poses: [["dan", 0.2, "rest"], ["dan", 1.8, "clap"]],
  picture: (p) => `<g transform="translate(290 584) scale(2.5)"><g id="${p}-g">${paper(p, `<path d="M-32 -84 H32 L24 0 H-24Z" fill="#eaf7ff"/>`)}<path d="M-29 -66 H29 L22 -5 H-22Z" fill="#a8dcf7"/>${[[-13, -58, -12], [10, -52, 14], [-1, -36, 6]].map(([a, c, r], i) => `<rect id="${p}-i${i}" x="${a - 9}" y="${c - 10}" width="19" height="19" rx="4" transform="rotate(${r} ${a} ${c})" fill="#ffffff" stroke="#7fc4e8" stroke-width="2"/>`).join("")}</g></g>${who(p, "dan", 606, 590, 270, false, 1)}`,
  act: (L, p, at) => [0, 1, 2].forEach((i) => L.push(`      tl.fromTo("#${p}-i${i}", { y: 0 }, { y: ${-7 + i * 2}, duration: 0.3, yoyo: true, repeat: 7, ease: "sine.inOut", immediateRender: false }, ${r2(at + i * 0.15)});`)) }));

// ---- The quizzes --------------------------------------------------------------------------------------------------------------------------
const quizHan = blankQuiz("跑步會出", "", ["汗", "汁"], { actor: "ryan", poses: ["rush", "oops"], picture: (p) => `<g transform="translate(0 -4)">${paper(p, `<ellipse cx="320" cy="500" rx="170" ry="56" fill="#e2725b"/><ellipse cx="320" cy="500" rx="96" ry="24" fill="#8fd07a"/>`)}<ellipse cx="320" cy="500" rx="133" ry="40" fill="none" stroke="#ffffff" stroke-width="4" stroke-dasharray="18 12"/></g>` });
const quizHai = blankQuiz("", "浪很大", ["海", "明", "汗"], { actor: "ryan", poses: ["oops", "rush"], picture: (p) => frame(p, "sea", 170, 370, 300, 190, "#cfeefc", `<path d="M160 560 Q190 430 290 416 Q350 412 362 456 Q330 436 306 462 Q290 494 330 560Z" fill="#3fa3da"/><path d="M226 462 Q262 418 322 420 Q354 426 362 456 Q330 436 306 462 Q294 444 226 462Z" fill="#ffffff"/>${wave(`${p}-w`, 524, 480, 10, "#62bdea", 110, 80, 40)}`) });
const umbrella = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-4 -90 H4 V60 Q4 84 -16 84 Q-34 84 -34 66 H-26 Q-26 76 -16 76 Q-4 76 -4 60Z" fill="#8a5a34"/><path d="M-110 -16 Q-96 -112 0 -116 Q96 -112 110 -16 Q82 -36 56 -16 Q28 -36 0 -16 Q-28 -36 -56 -16 Q-82 -36 -110 -16Z" fill="#8a6bd1"/><path d="M-56 -16 Q-44 -90 0 -116 Q44 -90 56 -16 Q28 -36 0 -16 Q-28 -36 -56 -16Z" fill="#F9B545"/></g>`;
const quizYu = blankQuiz("下", "了，快打傘", ["冰", "雨", "早"], { actor: "dan", poses: ["rest", "stretch"], picture: (p) => paper(p, umbrella(320, 486, 0.86)) });

export const HANZI_P1_3_SCENES = {
  "p1-3-hill": hillScene, "p1-3-run": runScene, "p1-3-river": riverScene, "p1-3-beach": beachScene, "p1-3-waves": wavesScene,
  "p1-3-s-shui": shui, "p1-3-s-yu": yu, "p1-3-s-liu": liu,
  "p1-3-j-bing": bing, "p1-3-j-zhi": zhi, "p1-3-j-han": han, "p1-3-j-he": he, "p1-3-j-hai": hai, "p1-3-j-yang": yang, "p1-3-j-lang": lang,
  "p1-3-w-heliu": heliu, "p1-3-w-liushui": liushui, "p1-3-w-haiyang": haiyang, "p1-3-w-hailang": hailang,
  "p1-3-w-yushui": yushui, "p1-3-w-guozhi": guozhi, "p1-3-w-hanshui": hanshui, "p1-3-w-bingshui": bingshui,
  "p1-3-q-han": quizHan, "p1-3-q-hai": quizHai, "p1-3-q-yu": quizYu,
  "p1-3-a-hello": helloFrom("ryan"), "p1-3-a-say": saySentence("ryan", ["水", "雨", "河", "海", "冰", "汗"]),
  "icon-p1-shui": writeIcon("水", BLUE), "icon-p1-he": joinIcon("河", 3), "icon-p1-hai": joinIcon("海", 3), "icon-p1-yu": writeIcon("雨", "#8a6bd1"),
};
