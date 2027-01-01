import { pose } from "./story-poses.js";
import { KIT, who, iconOf } from "./hanzi-kai.js";
import { outdoor, land, cloud, sun, tree, loop, words, beats, again, appear, bits, fling, ring, open, wash, light } from "./hanzi-p1-props.js";
import { runner, jointsAt } from "./runner.js";
// Running trivia, lesson 1: 「跑步係咪飛緊？」 (lessons/run-trivia-1-flying.json). Ryan is the lead: his photo of Dan running
// shows both feet off the ground, Jessica thinks he changed it, and Chris's slow motion settles it.
//   run-hello    Ryan runs in and leaves footprints; everyone says hello
//   run-photo    Dan runs past, flash, the photo: a gap under both shoes
//   run-guess    a question board hides the feet
//   run-slowmo   24 old cameras and a horse; then the tablet, and five frames of Dan's stride
//   run-try      walk and run side by side, with floor lights under the feet
//   run-step, run-push, run-air   the three teaching cards: the leg and a spring
//   run-frames   three frames to choose from
//   run-poster   the four run together; frame by frame until all four are in the air; the poster in the corridor
// Runners, clouds and the track move by CSS, so a page is alive while the narrator asks the question (runner.js).
const { INK, CREAM, FONT, r2, drawOn, room, paper, q, breathe, hop, shake, emote, pop, fade, bubble, pill, pillIn, confetti, shell, start } = KIT;
const RED = "#d8664a", PURPLE = "#8a6bd1", BLUE = "#2f7fc4", PINK = "#e0577f", GREEN = "#2f9e6e", GOLD = "#ffd54a";
const to = (L, sel, vars, at) => L.push(`      tl.to("${sel}", { ${vars} }, ${r2(at)});`);
const from = (L, sel, a, z, at) => L.push(`      tl.fromTo("${sel}", { ${a} }, { ${z}, immediateRender: false }, ${r2(at)});`);
const set = (L, sel, vars, at) => L.push(`      tl.set("${sel}", { ${vars} }, ${r2(at)});`);
const b = (p, id, x, y, w, tx, text, size = 28, fill) => bubble(p, `${p}-${id}`, x, y, w, size + 32, tx, words(x + w / 2, y + size + 11, size, text), fill);
// A loop in CSS on one element; nothing moves for readers who ask for less motion.
const css = (p, id, frames, dur, { delay = 0, ease = "linear", dir = "normal", origin = "" } = {}) => `<style>@keyframes ${p}-k-${id}{${frames}}#${p}-${id}{animation:${p}-k-${id} ${dur}s ${ease} ${delay}s infinite ${dir};${origin ? `transform-box:fill-box;transform-origin:${origin};` : ""}}@media (prefers-reduced-motion:reduce){#${p}-${id}{animation:none}}</style>`;

// ---- The sports ground --------------------------------------------------------------------------------------------------------
const FLAGS = ["#F9B545", "#F57FA8", "#54ADF4", "#C294FF", "#3FBFA5"];
const bunting = (x0, x1, y, n = 14) => `<path d="M${x0} ${y} Q${(x0 + x1) / 2} ${y + 46} ${x1} ${y}" fill="none" stroke="#ffffff" stroke-width="4"/>${Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n, x = x0 + (x1 - x0) * u, h = y + 4 * 23 * u * (1 - u); return `<path d="M${r2(x - 15)} ${r2(h)} h30 l-15 32Z" fill="${FLAGS[i % 5]}"/>`; }).join("")}`;
const school = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-190" y="-120" width="380" height="120" fill="#fff3dc"/><rect x="-206" y="-136" width="412" height="20" rx="4" fill="#e0876a"/><rect x="-46" y="-176" width="92" height="176" fill="#ffe7bd"/><path d="M-60 -170 L0 -212 L60 -170Z" fill="#e0876a"/><circle cx="0" cy="-138" r="17" fill="#ffffff" stroke="#b9745a" stroke-width="4"/><path d="M0 -138 V-149 M0 -138 L8 -133" stroke="#344356" stroke-width="3" stroke-linecap="round"/><rect x="-20" y="-52" width="40" height="52" rx="3" fill="#8fb6c9"/>${[-166, -120, -84, 66, 102, 146].map((a) => `<rect x="${a}" y="-92" width="24" height="30" rx="3" fill="#a9d6ea"/><rect x="${a}" y="-46" width="24" height="26" rx="3" fill="#a9d6ea"/>`).join("")}</g>`;
// The red track lies from y 372 down. `run`: its marks slide past, as if the picture followed the runner.
const LANES = [[372, 3], [410, 4], [462, 5], [528, 6]];
const track = (p, { run = false, far = "", dur = 0.9 } = {}) => `${outdoor(p, ["#8fd3f2", "#e9f8f3"], `${sun(`${p}-sun`, 985, 76, 36)}<g id="${p}-sky1">${cloud(`${p}-c1`, 190, 96, 0.7)}${cloud(`${p}-c2`, 760, 70, 0.58)}</g>
  <path d="M-60 300 Q180 250 430 288 T900 270 T1170 296 V420 H-60Z" fill="#b9e2b2"/>${school(545, 322, 1)}${tree(`${p}-t1`, 60, 340, 0.72)}${tree(`${p}-t2`, 250, 328, 0.5)}${tree(`${p}-t3`, 1040, 340, 0.74)}${tree(`${p}-t4`, 850, 328, 0.5)}
  <path d="M-60 326 Q540 306 1160 326 V400 H-60Z" fill="#86c96f"/>${bunting(-30, 560, 126, 11)}${bunting(540, 1130, 126, 11)}${far}`)}
  ${css(p, "sky1", "from{transform:translate(0px,0px)}to{transform:translate(46px,0px)}", 14, { ease: "ease-in-out", dir: "alternate" })}
  <rect x="-60" y="368" width="1220" height="240" fill="${RED}"/><rect x="-60" y="368" width="1220" height="240" filter="url(#${p}-pageGrain)"/>${LANES.map(([y, w]) => `<path d="M-60 ${y} H1160" stroke="#ffffff" stroke-width="${w}" opacity="0.9"/>`).join("")}
  ${run ? `<g id="${p}-marks">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 220 - 100} 436 h74 M${i * 220 + 10} 494 h104" stroke="#f3a48f" stroke-width="7" stroke-linecap="round"/>`).join("")}</g>${css(p, "marks", "from{transform:translate(0px,0px)}to{transform:translate(-220px,0px)}", dur)}` : ""}`;

// ---- Props ----------------------------------------------------------------------------------------------------------------------
const camera = (id, x, y, s = 1, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"><g id="${id}"><path d="M-46 -24 H-20 L-12 -38 H14 L22 -24 H46 Q52 -24 52 -18 V30 Q52 36 46 36 H-46 Q-52 36 -52 30 V-18 Q-52 -24 -46 -24Z" fill="#3a3f58" stroke="${CREAM}" stroke-width="5"/><circle cx="0" cy="6" r="23" fill="#59607f"/><circle cx="0" cy="6" r="15" fill="#9fdcff"/><circle cx="-5" cy="1" r="5" fill="#ffffff"/><rect x="30" y="-16" width="13" height="9" rx="2" fill="${GOLD}"/></g></g>`;
const tablet = (id, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}"><rect x="-56" y="-38" width="112" height="76" rx="10" fill="#3a3f58" stroke="${CREAM}" stroke-width="5"/><rect x="-47" y="-30" width="94" height="60" rx="5" fill="#e8f6ff"/><circle cx="-30" cy="-17" r="6" fill="#e0393e"/><path d="M-10 -14 L16 0 L-10 14Z" fill="${BLUE}"/></g></g>`;
// A picture `w` x `h` with a white border, its top left at (x, y), a bit of the track in it; `inner` is drawn in its own box.
let clipN = 0;
function snap(p, id, x, y, w, h, inner, { tag = "", tone = PURPLE, hidden = true, floor = 0.84 } = {}) {
  const c = `${p}-${id}-c${clipN++ % 1000}`, fy = r2(h * floor);
  return `<g id="${p}-${id}"${hidden ? ' opacity="0"' : ""}><g filter="url(#${p}-soft)"><rect x="${x - 9}" y="${y - 9}" width="${w + 18}" height="${h + (tag ? 42 : 18)}" rx="12" fill="#ffffff"/></g><clipPath id="${c}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/></clipPath>
    <g clip-path="url(#${c})"><g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" fill="#bfe7f5"/><path d="M0 ${fy - 34} Q${w / 2} ${fy - 52} ${w} ${fy - 34} V${fy} H0Z" fill="#9bd18a"/><rect y="${fy - 10}" width="${w}" height="${h}" fill="${RED}"/><path d="M0 ${fy - 10} H${w}" stroke="#ffffff" stroke-width="3"/>${inner}</g></g>${tag ? words(x + w / 2, y + h + 25, 24, tag, tone) : ""}</g>`;
}
// The space between the shoes and the ground, marked: a dashed line at each height and arrows between them.
const gapMark = (id, x0, x1, ground, air, color = "#ffe83d") => { const d = `M${x0} ${ground} H${x1} M${x0} ${r2(ground - air)} H${x1}`, heads = [x0 + 10, x1 - 10].map((x) => `M${x} ${r2(ground - air + 6)} V${ground - 6} M${x - 6} ${r2(ground - air + 12)} L${x} ${r2(ground - air + 5)} L${x + 6} ${r2(ground - air + 12)} M${x - 6} ${ground - 12} L${x} ${ground - 5} L${x + 6} ${ground - 12}`).join(" "); return `<g id="${id}" opacity="0" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d} ${heads}" stroke="#7a2f1c" stroke-width="9" opacity="0.55"/><path d="${d}" stroke="${color}" stroke-width="4.5" stroke-dasharray="11 8"/><path d="${heads}" stroke="${color}" stroke-width="4.5"/></g>`; };
const lens = (id, x, y, r = 60) => `<g id="${id}" opacity="0"><path d="M${r2(x + r * 0.72)} ${r2(y + r * 0.72)} l${r2(r * 0.62)} ${r2(r * 0.62)}" stroke="#8a5a34" stroke-width="${r2(r * 0.26)}" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" fill-opacity="0.16" stroke="${GOLD}" stroke-width="${r2(r * 0.15)}"/></g>`;
const print = (id, x, y, flip) => `<g id="${id}" opacity="0"><g transform="translate(${x} ${y}) scale(1 ${flip ? -0.5 : 0.5})"><path d="M-24 -4 Q-26 -13 -14 -13 Q2 -10 14 -14 Q30 -14 30 0 Q30 13 12 11 Q-2 7 -14 10 Q-25 9 -24 -4Z" fill="#b94c34"/></g></g>`;
// Footprints appear one after another.
const prints = (L, p, key, n, at, step) => { for (let i = 0; i < n; i++) { appear(L, `#${p}-${key}${i}`, at + i * step, 0.1, 0.8); } };
// A sprite gives way to the runner of the same child, or comes back.
const swap = (L, out, into, at) => { to(L, out, "opacity: 0, duration: 0.15", at); to(L, into, "opacity: 1, duration: 0.15", at); };
const puff = (p, key, x, y) => bits(p, key, x, y, 9, { dust: true, size: 11, colors: ["#ffffff", "#f6dccf"] });

// ---- Page 1: hello ------------------------------------------------------------------------------------------------------------
function helloScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${track(p)}
    ${Array.from({ length: 7 }, (_, i) => print(`${p}-fp${i}`, 24 + i * 46, i % 2 ? 498 : 484, i % 2)).join("")}
    ${who(p, "jessica", 620, 506, 222)}${who(p, "dan", 785, 508, 212, false, 3)}${who(p, "chris", 950, 508, 222)}
    ${who(p, "ryan", 345, 510, 296)}${runner(p, "rr", "ryan", 345, 508, 0.95, { hidden: true })}${puff(p, "pf", 345, 500)}
    ${b(p, "say", 408, 62, 292, 440, "你好！我叫 Ryan！", 32)}${b(p, "say2", 742, 168, 150, 775, "你好！", 30, "#E3F7F1")}`);
  drawOn(L, p, t);
  ["ryan", "jessica", "dan", "chris"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  set(L, q(p, "ryan"), "opacity: 0", t.at);
  const once = (at, k) => {
    if (k) swap(L, q(p, "ryan"), `#${p}-rr`, at - 0.15); else to(L, `#${p}-rr`, "opacity: 1, duration: 0.1", at);
    from(L, `#${p}-rr`, "x: -470", `x: 0, duration: 2.1, ease: "none"`, at);
    if (!k) prints(L, p, "fp", 7, at + 0.45, 0.24);
    swap(L, `#${p}-rr`, q(p, "ryan"), at + 2.1);
    fling(L, p, "pf", at + 2.1, 9, 80, 0.6);
    pose(L, p, "ryan", at + 2.1, "approve");
    hop(L, q(p, "ryan"), at + 2.3, 26, 2);
    pop(L, `#${p}-say`, at + 2.4);
    pop(L, `#${p}-say2`, at + 4);
    [["jessica", "show"], ["dan", "stretch"], ["chris", "cheer"]].forEach(([w, a], i) => { pose(L, p, w, at + 3.9 + i * 0.2, a); hop(L, q(p, w), at + 3.9 + i * 0.2, 20, 2); });
    [["jessica", "ready"], ["dan", "clap"], ["chris", "look"], ["ryan", "boast"]].forEach(([w, a]) => pose(L, p, w, at + 9, a));
    to(L, `#${p}-say, #${p}-say2`, "opacity: 0, duration: 0.3", at + 9.4);
  };
  again(t, g, 11, once, 6);
  return { svg, lines: L.join("\n") };
}

// ---- Page 2: the photo -----------------------------------------------------------------------------------------------------------
const FLY = 0.34; // the moment of the stride that is in Ryan's photo
function photoScene(p, t) {
  const { L, g } = start(t);
  const T = beats([18, 22, 12, 12, 13, 10]).map((s) => s + g);
  const PX = 440, PY = 44, W = 330, H = 262, s = 0.68, ground = H * 0.9, air = jointsAt("run", FLY).air * s;
  const svg = shell(p, `${track(p, { run: true })}
    ${runner(p, "dr", "dan", 590, 482, 0.98, { dur: 0.7 })}${who(p, "dan", 955, 510, 236, false, 3)}
    ${who(p, "jessica", 335, 508, 242)}${who(p, "ryan", 158, 512, 268, false, 1)}<g id="${p}-camera">${camera(`${p}-cam`, 176, 356, 0.86, -4)}</g>
    ${snap(p, "ph", PX, PY, W, H, `${runner(p, "ps", "dan", 158, ground, s, { still: FLY })}${gapMark(`${p}-gap`, 62, 262, r2(ground), r2(air))}`, { floor: 0.84 })}
    ${lens(`${p}-lens`, PX + 158, PY + H * 0.82, 66)}
    ${pill(p, `${p}-fake`, PX + W / 2, PY + H + 46, "改圖？", PINK, 38)}${pill(p, `${p}-real`, PX + W / 2, PY + H + 46, "冇改過！", GREEN, 38)}${pill(p, `${p}-find`, PX + W / 2, PY + H + 46, "搵證據！", PURPLE, 40)}
    ${ring(p, "fl", 176, 360, "#ffffff", 14)}${bits(p, "sp", PX + W / 2, PY + H / 2, 16, { size: 13 })}${wash(p)}`);
  drawOn(L, p, t);
  ["ryan", "jessica", "dan"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.12));
  set(L, q(p, "dan"), "opacity: 0", t.at);
  // 1. flash, and the picture flies out of the camera
  light(L, p, g, "wash", 0.9);
  open(L, p, "fl", g, 6, 0.7);
  from(L, `#${p}-cam`, "scale: 1, transformOrigin: '50% 50%'", "scale: 1.18, duration: 0.12, yoyo: true, repeat: 1", g);
  to(L, `#${p}-dr`, `x: 700, duration: 0.9, ease: "power1.in"`, g + 0.1);
  from(L, `#${p}-ph`, `opacity: 0, scale: 0.1, x: -430, y: 190, rotation: -24, transformOrigin: "50% 50%"`, `opacity: 1, scale: 1, x: 0, y: 0, rotation: -2, duration: 0.8, ease: "back.out(1.3)"`, g + 0.5);
  fling(L, p, "sp", g + 1.2, 16, 210);
  pose(L, p, "ryan", g + 0.9, "boast");
  hop(L, `${q(p, "ryan")}, #${p}-camera`, g + 1, 24, 2);
  to(L, `#${p}-cam`, `y: 46, scale: 0.84, duration: 0.5, ease: "power1.inOut"`, g + 0.6);
  from(L, q(p, "dan"), "opacity: 0, x: 170", "opacity: 1, x: 0, duration: 0.6", g + 1.9);
  // 2. Jessica looks at the feet
  pose(L, p, "jessica", T[1], "think");
  emote(L, q(p, "jessica"), "q", T[1] + 0.2, T[2]);
  from(L, `#${p}-lens`, "opacity: 0, x: -150, y: 70", `opacity: 1, x: 0, y: 0, duration: 0.7, ease: "power2.out"`, T[1] + 0.3);
  fade(L, `#${p}-gap`, T[1] + 1.1);
  from(L, `#${p}-gap`, "y: 0", `y: 0, opacity: 0.35, duration: 0.35, yoyo: true, repeat: 7`, T[1] + 1.6);
  pillIn(L, `#${p}-fake`, T[1] + 3.2);
  // 3. Ryan: no!
  to(L, `#${p}-fake`, "opacity: 0, duration: 0.2", T[2]);
  pillIn(L, `#${p}-real`, T[2] + 0.2);
  pose(L, p, "ryan", T[2], "oops");
  shake(L, `${q(p, "ryan")}, #${p}-camera`, T[2] + 0.1, 9);
  // 4. Dan runs on the spot to show it
  pose(L, p, "dan", T[3], "stretch");
  hop(L, q(p, "dan"), T[3] + 0.1, 16, 4);
  // 5. Jessica is firm; 6. Ryan will find proof
  pose(L, p, "jessica", T[4], "ready");
  emote(L, q(p, "jessica"), "wow", T[4] + 0.1, T[5]);
  to(L, `#${p}-real`, "opacity: 0, duration: 0.2", T[5]);
  pose(L, p, "ryan", T[5], "approve");
  hop(L, `${q(p, "ryan")}, #${p}-camera`, T[5] + 0.1, 32, 2);
  pillIn(L, `#${p}-find`, T[5] + 0.3);
  again(t, T[5] + 3, 3.2, (at, k) => { from(L, `#${p}-ph`, "rotation: -2", `rotation: ${k % 2 ? -5 : 3}, duration: 0.5, yoyo: true, repeat: 1, ease: "sine.inOut"`, at); pose(L, p, "jessica", at, k % 2 ? "ready" : "think"); from(L, `#${p}-gap`, "opacity: 1", "opacity: 0.3, duration: 0.4, yoyo: true, repeat: 3", at + 0.4); }, 12);
  return { svg, lines: L.join("\n") };
}

// ---- Page 3: the first question --------------------------------------------------------------------------------------------------
const plain = (p) => `<g id="${p}-bg"><rect x="-40" y="-40" width="880" height="680" fill="#F3EBDD"/><rect x="-40" y="-40" width="880" height="680" filter="url(#${p}-pageGrain)"/></g><g filter="url(#${p}-paperF)"><path d="M-40 -40 H140 Q110 40 40 60 Q-10 74 -40 60Z" fill="#54ADF4"/><path d="M840 -40 V110 Q770 100 740 40 Q730 0 742 -40Z" fill="#F9B545"/></g>`;
const ground = (p, y, { run = true, dur = 0.9 } = {}) => `<rect x="-60" y="${y}" width="920" height="${700 - y}" fill="${RED}"/><path d="M-60 ${y} H860" stroke="#ffffff" stroke-width="6"/>${run ? `<g id="${p}-marks">${Array.from({ length: 7 }, (_, i) => `<path d="M${i * 220 - 120} ${y + 46} h96" stroke="#f3a48f" stroke-width="8" stroke-linecap="round"/>`).join("")}</g>${css(p, "marks", "from{transform:translate(0px,0px)}to{transform:translate(-220px,0px)}", dur)}` : ""}`;
function guessScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${plain(p)}${ground(p, 500)}
    ${runner(p, "dr", "dan", 400, 522, 1.48, { dur: 0.74 })}
    <g id="${p}-board">${paper(p, `<path d="M176 392 Q400 376 628 394 L636 560 Q400 574 168 558Z" fill="${PURPLE}"/>`)}${words(400, 520, 118, "?", "#ffffff")}</g>
    ${[[130, 250, 52], [690, 210, 66], [640, 330, 40]].map(([x, y, s], i) => `<g id="${p}-qm${i}">${words(x, y, s, "?", [PINK, BLUE, "#c07a12"][i])}</g>`).join("")}${bits(p, "sp", 400, 470, 16, { size: 15 })}`, 800, 600);
  drawOn(L, p, t);
  [0, 1, 2].forEach((i) => loop(L, `#${p}-qm${i}`, "y: 0, rotation: -8, transformOrigin: '50% 50%'", "y: -16, rotation: 10", g + i * 0.3, t, 0.9 + i * 0.15));
  // The board lifts a little, and drops before anything shows.
  again(t, g + 1, 3.4, (at) => { from(L, `#${p}-board`, "y: 0, rotation: 0, transformOrigin: '50% 100%'", `y: 16, rotation: 1.6, duration: 0.16, yoyo: true, repeat: 3, ease: "sine.inOut"`, at); fling(L, p, "sp", at + 0.1, 16, 250, 0.9); }, 20);
  return { svg, lines: L.join("\n") };
}

// ---- Page 4: 24 cameras, and a tablet --------------------------------------------------------------------------------------------
// A horse in old brown, its legs on the same kind of CSS loop: all four are off the ground for part of each stride.
function horse(p, x, y, s) {
  const A = "#5b3a24", B = "#472b19", legs = [[-62, 0.02, B], [52, 0.14, B], [-74, 0.1, A], [42, 0.24, A]];
  const gait = (i, d) => `<style>@keyframes ${p}-hu${i}{0%{transform:rotate(-34deg)}30%{transform:rotate(30deg)}62%{transform:rotate(12deg)}100%{transform:rotate(-34deg)}}@keyframes ${p}-hl${i}{0%{transform:rotate(6deg)}30%{transform:rotate(14deg)}62%{transform:rotate(${i % 2 ? 96 : 74}deg)}100%{transform:rotate(6deg)}}#${p}-hu${i}{animation:${p}-hu${i} 0.82s linear ${-d}s infinite}#${p}-hl${i}{animation:${p}-hl${i} 0.82s linear ${-d}s infinite}@media (prefers-reduced-motion:reduce){#${p}-hu${i},#${p}-hl${i}{animation:none}}</style>`;
  const one = ([lx, d, c], i) => `${gait(i, d)}<g transform="translate(${lx} 24)"><g id="${p}-hu${i}" transform="rotate(${[-30, -26, 30, 26][i]})"><path d="M0 0 V44" stroke="${c}" stroke-width="18" stroke-linecap="round"/><g transform="translate(0 44)"><g id="${p}-hl${i}" transform="rotate(${[10, 12, 44, 40][i]})"><path d="M0 0 V42" stroke="${c}" stroke-width="11" stroke-linecap="round"/><path d="M-6 40 h15 l3 11 h-19Z" fill="#2b1a10"/></g></g></g></g>`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><g id="${p}-hb">${one(legs[0], 0)}${one(legs[1], 1)}<path id="${p}-tail" d="M-88 -10 Q-132 -20 -150 20 Q-122 8 -112 16 Q-100 4 -84 10Z" fill="${B}"/><path d="M-92 -8 Q-90 -38 -50 -36 Q0 -28 46 -40 L92 -100 Q98 -112 108 -110 L112 -126 L122 -108 Q150 -92 164 -66 Q164 -54 148 -56 Q128 -60 120 -66 Q104 -50 92 -22 Q84 30 50 34 Q-10 26 -52 40 Q-88 34 -92 -8Z" fill="${A}"/><path d="M50 -44 L92 -108 L108 -116 L100 -92 L66 -36Z" fill="${B}"/><circle cx="128" cy="-88" r="4.5" fill="#ffffff"/>${one(legs[2], 2)}${one(legs[3], 3)}</g></g>
    <style>@keyframes ${p}-hb{0%,100%{transform:translate(0px,-16px) rotate(-3deg)}34%{transform:translate(0px,4px) rotate(3deg)}62%{transform:translate(0px,-24px) rotate(0deg)}}#${p}-hb{animation:${p}-hb 0.82s ease-in-out infinite}@media (prefers-reduced-motion:reduce){#${p}-hb{animation:none}}</style>`;
}
const SHOTS = [0.08, 0.34, 0.6, 0.72, 0.9]; // five moments of Dan's stride: down, up, down, up, up
function slowmoScene(p, t) {
  const { L, g } = start(t);
  const T = beats([19, 9, 15, 15, 23, 16]).map((s) => s + g);
  const FW = 166, FH = 160, X = (i) => 46 + i * 205, Y = 30, s = 0.43, air = (i) => jointsAt("run", SHOTS[i]).air * s;
  const cams = Array.from({ length: 24 }, (_, i) => { const x = r2(34 + i * 44.9); return `<g transform="translate(${x} 470)"><path d="M0 8 L-13 42 M0 8 L13 42 M0 8 V40" stroke="#5b4630" stroke-width="4"/><rect x="-17" y="-22" width="34" height="32" rx="4" fill="#7a5a3a" stroke="#f1e2c4" stroke-width="3"/><circle cy="-6" r="9" fill="#2f2418"/><circle cy="-6" r="5" fill="#c9b48c"/></g><g id="${p}-fl${i}" opacity="0"><circle cx="${x}" cy="440" r="17" fill="#fffbe0"/></g><style>@keyframes ${p}-fl{0%,6%{opacity:0}2%{opacity:.95}100%{opacity:0}}#${p}-fl${i}{animation:${p}-fl 2.9s linear ${r2(i * 0.085)}s infinite}@media (prefers-reduced-motion:reduce){#${p}-fl${i}{animation:none}}</style>`; }).join("");
  const svg = shell(p, `${track(p)}
    ${runner(p, "dr", "dan", 560, 404, 0.86, { dur: 0.72, hidden: true })}
    ${who(p, "chris", 150, 512, 206)}<g id="${p}-pad">${tablet(`${p}-tab`, 174, 424, 0.62)}</g>${who(p, "ryan", 340, 512, 206)}${who(p, "jessica", 770, 510, 206)}${who(p, "dan", 955, 512, 200, false, 3)}
    ${SHOTS.map((f, i) => snap(p, `f${i}`, X(i), Y, FW, FH, `${runner(p, `s${i}`, "dan", 80, FH * 0.9, s, { still: f })}${i === 1 ? gapMark(`${p}-gap`, 24, 138, r2(FH * 0.9), r2(air(1))) : ""}`, { tag: `第 ${i + 1} 格`, tone: i === 1 ? PINK : "#6d7686" })).join("")}
    <rect id="${p}-box" x="${X(0) - 14}" y="${Y - 14}" width="${FW + 28}" height="${FH + 52}" rx="18" fill="none" stroke="${GOLD}" stroke-width="9" opacity="0"/>
    ${pill(p, `${p}-down`, X(0) + FW / 2, Y + FH + 64, "踩住地", "#6d7686", 30)}${pill(p, `${p}-up`, X(1) + FW / 2, Y + FH + 92, "飛喇！", PINK, 38)}${bits(p, "sp", X(1) + FW / 2, Y + FH / 2, 18, { size: 14 })}${ring(p, "r", X(1) + FW / 2, Y + FH / 2, GOLD, 10)}
    <g id="${p}-old"><rect x="-60" y="-60" width="1220" height="660" fill="#e9d5ac"/><path d="M-60 300 Q300 250 620 286 T1170 276 V600 H-60Z" fill="#d6bb88"/><rect x="-60" y="396" width="1220" height="210" fill="#c3a271"/><path d="M-60 396 H1160" stroke="#a8875a" stroke-width="5"/><g id="${p}-dust">${Array.from({ length: 10 }, (_, i) => `<path d="M${i * 160 - 120} ${414 + (i % 2) * 12} h66" stroke="#b08f60" stroke-width="6" stroke-linecap="round"/>`).join("")}</g>${css(p, "dust", "from{transform:translate(0px,0px)}to{transform:translate(-320px,0px)}", 0.9)}
      ${horse(p, 540, 300, 1.5)}${cams}<rect x="-60" y="-60" width="1220" height="660" filter="url(#${p}-pageGrain)"/>${paper(p, `<path d="M396 34 H704 L716 62 L704 90 H396 L384 62Z" fill="#8a5a34"/>`)}${words(550, 75, 34, "24 部相機影馬", "#fff3d6")}</g>${wash(p)}`);
  drawOn(L, p, t);
  ["chris", "ryan", "jessica", "dan"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  // 1. out of the old picture, back to the sports ground
  light(L, p, g - 0.05, "wash", 1);
  to(L, `#${p}-old`, "opacity: 0, duration: 0.25", g + 0.15);
  pose(L, p, "chris", g + 0.2, "point");
  hop(L, `${q(p, "chris")}, #${p}-pad`, g + 0.5, 24, 2);
  from(L, `#${p}-tab`, "y: 0, rotation: 0, transformOrigin: '50% 50%'", `y: -26, rotation: 8, duration: 0.3, yoyo: true, repeat: 3, ease: "sine.inOut"`, g + 0.7);
  // 2. Dan runs past behind them, then again in slow motion
  swap(L, q(p, "dan"), `#${p}-dr`, T[1] - 0.1);
  from(L, `#${p}-dr`, "x: -720", `x: 640, duration: 2.5, ease: "none"`, T[1] - 0.1);
  to(L, `#${p}-dr`, "opacity: 0, duration: 0.1", T[1] + 2.3);
  from(L, q(p, "dan"), "opacity: 0, x: 200", "opacity: 1, x: 0, duration: 0.5", T[1] + 2.5);
  ["ryan", "jessica"].forEach((w, i) => from(L, q(p, w), "rotation: -5, transformOrigin: '50% 100%'", `rotation: 5, duration: 1, ease: "sine.inOut"`, T[1] + 0.3 + i * 0.3));
  to(L, `${q(p, "ryan")}, ${q(p, "jessica")}`, "rotation: 0, duration: 0.3", T[1] + 1.8);
  // 3. the five frames drop in; the first has a foot down
  SHOTS.forEach((_, i) => from(L, `#${p}-f${i}`, `opacity: 0, y: -250, rotation: ${i % 2 ? 8 : -8}, transformOrigin: "50% 50%"`, `opacity: 1, y: 0, rotation: 0, duration: 0.5, ease: "back.out(1.5)"`, T[2] + i * 0.16));
  fade(L, `#${p}-box`, T[2] + 1.3);
  pillIn(L, `#${p}-down`, T[2] + 1.7);
  pose(L, p, "chris", T[2], "look");
  // 4. the second: both feet up
  to(L, `#${p}-box`, `x: ${X(1) - X(0)}, duration: 0.45, ease: "power2.inOut"`, T[3]);
  to(L, `#${p}-f1`, `scale: 1.13, transformOrigin: "50% 30%", duration: 0.4, ease: "back.out(2)"`, T[3] + 0.4);
  to(L, `#${p}-box`, `scale: 1.13, transformOrigin: "50% 30%", duration: 0.4, ease: "back.out(2)"`, T[3] + 0.4);
  fade(L, `#${p}-gap`, T[3] + 0.8);
  pillIn(L, `#${p}-up`, T[3] + 1.1);
  open(L, p, "r", T[3] + 0.9, 4);
  fling(L, p, "sp", T[3] + 1, 18, 220);
  pose(L, p, "ryan", T[3], "approve");
  hop(L, q(p, "ryan"), T[3] + 0.3, 36, 3);
  // 5. Jessica is sorry; 6. it is all right
  pose(L, p, "jessica", T[4], "think");
  emote(L, q(p, "jessica"), "wow", T[4] + 0.1, T[4] + 1.6);
  to(L, q(p, "jessica"), `x: -190, duration: 1.1, ease: "power1.inOut"`, T[4] + 2);
  hop(L, q(p, "jessica"), T[4] + 2, 10, 2);
  pose(L, p, "jessica", T[5] - 0.6, "show");
  emote(L, q(p, "ryan"), "love", T[5] + 0.2);
  emote(L, q(p, "jessica"), "love", T[5] + 0.8);
  hop(L, q(p, "ryan"), T[5] + 0.2, 22, 2);
  to(L, `#${p}-down`, "opacity: 0, duration: 0.3", T[5]);
  pose(L, p, "chris", T[5] + 1, "cheer");
  pose(L, p, "dan", T[5] + 1, "stretch");
  hop(L, `${q(p, "chris")}, #${p}-pad, ${q(p, "dan")}`, T[5] + 1.1, 24, 3);
  // Then the box reads the frames in turn: a foot down, up, down, up, up.
  again(t, T[5] + 5, 5.5, (at) => [0, 1, 2, 3, 1].forEach((i, k) => to(L, `#${p}-box`, `x: ${X(i) - X(0)}, duration: 0.35, ease: "power2.inOut"`, at + k * 1)), 9);
  return { svg, lines: L.join("\n") };
}

// ---- Page 5: try it ----------------------------------------------------------------------------------------------------------------
// Two children on a floor of light: the tile is on while a foot is down. The run's tile goes out as both feet leave it.
function tryScene(p, t) {
  const { L, g } = start(t);
  const panel = (x, color) => paper(p, `<rect x="${x}" y="28" width="400" height="464" rx="30" fill="${color}"/>`);
  const RUN = 0.84, tile = (id, x, on) => `<path d="M${x - 108} 414 H${x + 108} L${x + 136} 446 H${x - 136}Z" fill="#6d7686"/><g id="${p}-${id}"><path d="M${x - 108} 414 H${x + 108} L${x + 136} 446 H${x - 136}Z" fill="${on}"/></g>`;
  const svg = shell(p, `${room(p, "classroom")}
    ${panel(24, "#e4f3ff")}${panel(676, "#ffe9ee")}
    ${tile("tw", 224, "#7ee0a4")}${tile("tr", 876, GOLD)}
    <style>@keyframes ${p}-k-tr{0%{opacity:1}40%{opacity:1}44%{opacity:0}95%{opacity:0}100%{opacity:1}}#${p}-tr{animation:${p}-k-tr ${RUN / 2}s linear infinite}@keyframes ${p}-k-up{0%,40%{opacity:0}46%,92%{opacity:1}100%{opacity:0}}#${p}-up{animation:${p}-k-up ${RUN / 2}s linear infinite}@media (prefers-reduced-motion:reduce){#${p}-tr,#${p}-up{animation:none}}</style>
    ${runner(p, "jw", "jessica", 218, 430, 0.97, { gait: "walk", dur: 1.5 })}${runner(p, "dr", "dan", 868, 430, 0.97, { dur: RUN })}
    <g id="${p}-up">${words(1018, 404, 42, "飛！", PINK)}</g>
    ${pill(p, `${p}-l1`, 224, 72, "行路", BLUE, 40)}${pill(p, `${p}-l2`, 876, 72, "跑步", PINK, 40)}
    ${words(224, 479, 25, "成日都有一隻腳掂地", BLUE)}${words(876, 479, 25, "有一刻，兩隻腳離地", "#b8335f")}
    ${who(p, "tommy", 550, 512, 330)}`);
  drawOn(L, p, t);
  breathe(L, q(p, "tommy"), t.at, t);
  pillIn(L, `#${p}-l1`, t.at + 0.2);
  pillIn(L, `#${p}-l2`, t.at + 0.35);
  again(t, g, 1.8, (at, k) => { pose(L, p, "tommy", at, k % 2 ? "teach" : "present"); hop(L, q(p, "tommy"), at, 12, 1); }, 44);
  return { svg, lines: L.join("\n") };
}

// ---- Page 6: three cards: step, push, fly ------------------------------------------------------------------------------------------
// A coil of wire with its foot at (x, y); `id` is scaled from the foot.
const coil = (id, x, y, w = 92, n = 5, gap = 30, color = BLUE) => `<g transform="translate(${x} ${y})"><g id="${id}"><path d="M${-w / 2} 0 ${Array.from({ length: n }, (_, i) => `C${-w / 2} ${-i * gap - 14} ${w / 2} ${-i * gap - 4} ${w / 2} ${-i * gap - gap / 2} C${w / 2} ${-i * gap - gap / 2 - 14} ${-w / 2} ${-i * gap - gap / 2 - 4} ${-w / 2} ${-(i + 1) * gap}`).join(" ")}" fill="none" stroke="#ffffff" stroke-width="20" stroke-linecap="round"/><path d="M${-w / 2} 0 ${Array.from({ length: n }, (_, i) => `C${-w / 2} ${-i * gap - 14} ${w / 2} ${-i * gap - 4} ${w / 2} ${-i * gap - gap / 2} C${w / 2} ${-i * gap - gap / 2 - 14} ${-w / 2} ${-i * gap - gap / 2 - 4} ${-w / 2} ${-(i + 1) * gap}`).join(" ")}" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round"/></g></g>`;
const arrow = (id, x, y, turn, s = 1, color = PINK) => `<g id="${id}" opacity="0"><g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"><path d="M-9 50 V-10 H-26 L0 -46 L26 -10 H9 V50Z" fill="${color}" stroke="#ffffff" stroke-width="5" stroke-linejoin="round"/></g></g>`;
const teachCard = (word, color, { span, dur, sway, extra = () => "", act, still }) => (p, t) => {
  const { L, g } = start(t), Y = 500;
  const svg = shell(p, `${plain(p)}${ground(p, Y, { run: false })}
    ${extra(p, "back")}${runner(p, "rr", "ryan", 292, Y + 24, 1.38, { span, dur, sway, at: still ?? 0 })}
    ${coil(`${p}-coil`, 610, Y + 14)}<g id="${p}-ball">${paper(p, `<circle cx="610" cy="${Y - 180}" r="42" fill="${color}"/>`)}<circle cx="596" cy="${Y - 188}" r="5" fill="${INK}"/><circle cx="622" cy="${Y - 188}" r="5" fill="${INK}"/><path d="M598 ${Y - 172} q11 10 22 0" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/></g>
    ${puff(p, "pf", 300, Y + 18)}${bits(p, "sp", 610, Y - 220, 12, { size: 13 })}${extra(p, "front")}${pill(p, `${p}-w`, 610, 84, word, color, 64)}`, 800, 600);
  drawOn(L, p, t);
  pillIn(L, `#${p}-w`, g);
  act(L, p, t, g);
  return { svg, lines: L.join("\n") };
};
const COIL = 150; // the spring's height at rest
const squash = (L, p, at, k, dur, ease) => { to(L, `#${p}-coil`, `scaleY: ${k}, svgOrigin: "0 0", duration: ${dur}, ease: "${ease}"`, at); to(L, `#${p}-ball`, `y: ${r2(COIL * (1 - k))}, duration: ${dur}, ease: "${ease}"`, at); };
const stepCard = teachCard("踩", BLUE, {
  span: [0, 0.1], dur: 1.6, sway: true, still: 0.06,
  extra: (p, side) => (side === "front" ? `${arrow(`${p}-a`, 610, 196, 180, 1, BLUE)}${ring(p, "r", 318, 524, "#ffffff", 9, 0.28)}` : ""),
  act: (L, p, t, g) => again(t, g, 1.6, (at) => { squash(L, p, at, 0.52, 0.55, "power2.in"); squash(L, p, at + 0.85, 1, 0.5, "sine.out"); fade(L, `#${p}-a`, at, 1, 0.2); fade(L, `#${p}-a`, at + 0.8, 0, 0.2); open(L, p, "r", at + 0.55, 2.6, 0.7); fling(L, p, "pf", at + 0.55, 9, 90, 0.7); }, 40),
});
const pushCard = teachCard("彈", "#c07a12", {
  span: [0.08, 0.3], dur: 1.8, sway: true, still: 0.2,
  extra: (p, side) => (side === "front" ? `${arrow(`${p}-a`, 470, 300, 42, 1.25, "#F9B545")}${ring(p, "r", 610, 320, GOLD, 9)}` : ""),
  act: (L, p, t, g) => again(t, g, 1.8, (at) => { squash(L, p, at, 0.5, 0.35, "power2.in"); to(L, `#${p}-coil`, `scaleY: 1.25, duration: 0.25, ease: "power3.out"`, at + 0.45); to(L, `#${p}-coil`, `scaleY: 1, duration: 0.6, ease: "elastic.out(1,0.4)"`, at + 0.7); to(L, `#${p}-ball`, `y: -130, duration: 0.45, ease: "power2.out"`, at + 0.45); to(L, `#${p}-ball`, `y: 0, duration: 0.45, ease: "power2.in"`, at + 0.95); fade(L, `#${p}-a`, at + 0.45, 1, 0.12); from(L, `#${p}-a`, "x: -24, y: 24", `x: 12, y: -12, duration: 0.5, ease: "power2.out"`, at + 0.45); fade(L, `#${p}-a`, at + 1.15, 0, 0.25); open(L, p, "r", at + 0.5, 3); fling(L, p, "sp", at + 0.5, 12, 130); }, 36),
});
const airCard = teachCard("飛", PINK, {
  span: [0.24, 0.46], dur: 2, sway: true, still: 0.34,
  extra: (p, side) => (side === "front"
    ? `${gapMark(`${p}-gap`, 190, 400, 524, 46)}<g>${Array.from({ length: 10 }, (_, i) => `<rect x="${78 + i * 66}" y="552" width="56" height="34" rx="8" fill="#ffffff" opacity="0.35"/><g id="${p}-u${i}" opacity="0"><rect x="${78 + i * 66}" y="552" width="56" height="34" rx="8" fill="${i < 4 ? "#6d7686" : GOLD}"/>${words(106 + i * 66, 577, 21, i < 4 ? "踩" : "飛", i < 4 ? "#ffffff" : "#8a3a12")}</g>`).join("")}</g>`
    : `<g id="${p}-cl">${cloud(`${p}-c1`, 130, 420, 0.5)}${cloud(`${p}-c2`, 520, 330, 0.45)}${cloud(`${p}-c3`, 900, 440, 0.5)}</g>${css(p, "cl", "from{transform:translate(60px,0px)}to{transform:translate(-160px,0px)}", 5)}`),
  act: (L, p, t, g) => {
    fade(L, `#${p}-gap`, g + 0.6);
    loop(L, `#${p}-ball`, "y: -60, rotation: -6, transformOrigin: '50% 50%'", "y: -120, rotation: 8", g, t, 0.9);
    again(t, g + 1.2, 9, (at, k) => { if (k) to(L, `${Array.from({ length: 10 }, (_, i) => `#${p}-u${i}`).join(", ")}`, "opacity: 0, duration: 0.25", at - 0.6); for (let i = 0; i < 10; i++) pop(L, `#${p}-u${i}`, at + i * 0.32, 0.4); fling(L, p, "sp", at + 3.3, 12, 150); }, 9);
  },
});

// ---- Page 7: which frame? ------------------------------------------------------------------------------------------------------------
function framesScene(p, t) {
  const { L, g } = start(t);
  const W = 222, H = 300, X = (i) => 39 + i * 250, Y = 150, s = 0.78, base = H * 0.9;
  const shots = [["run", 0.06], ["run", 0.34], ["walk", 0.0]];
  const svg = shell(p, `${plain(p)}${pill(p, `${p}-w`, 400, 78, "邊格一定係跑緊？", PURPLE, 42)}
    ${shots.map(([gait, f], i) => `<g id="${p}-o${i}">${snap(p, `f${i}`, X(i), Y, W, H, runner(p, `s${i}`, "dan", 106, base, s, { still: f, gait }), { tag: `第${"一二三"[i]}格`, tone: INK, hidden: false })}</g>`).join("")}
    ${lens(`${p}-lens`, X(0) + 110, Y + 250, 56)}${bits(p, "sp", X(1) + W / 2, Y + H / 2, 12)}`, 800, 600);
  drawOn(L, p, t);
  pillIn(L, `#${p}-w`, t.at + 0.3);
  [0, 1, 2].forEach((i) => from(L, `#${p}-o${i}`, `y: 40, rotation: ${i - 1}, transformOrigin: "50% 50%"`, `y: 0, rotation: ${(i - 1) * 1.2}, duration: 0.5, ease: "back.out(1.6)"`, t.at + 0.1 + i * 0.1));
  fade(L, `#${p}-lens`, g);
  // The glass goes along the three pairs of feet, as long on each.
  again(t, g + 0.3, 4.8, (at) => [1, 2, 0].forEach((i, k) => to(L, `#${p}-lens`, `x: ${X(i) - X(0)}, duration: 0.6, ease: "power2.inOut"`, at + 1 + k * 1.6)), 18);
  return { svg, lines: L.join("\n"), choices: { 第一格: `${p}-o0`, 第二格: `${p}-o1`, 第三格: `${p}-o2` } };
}

// ---- Page 8: the poster ------------------------------------------------------------------------------------------------------------------
const TEAM = ["chris", "jessica", "dan", "ryan"];
// Where each child is in the stride: in the first picture Jessica still has a foot down, in the second everyone is up.
const ONE = { chris: 0.3, jessica: 0.1, dan: 0.36, ryan: 0.32 }, TWO = { chris: 0.38, jessica: 0.33, dan: 0.84, ryan: 0.3 };
const four = (p, key, at, w, base, s) => TEAM.map((n, i) => runner(p, `${key}${i}`, n, w * (0.14 + i * 0.235), base, s, { still: at[n] })).join("");
function posterScene(p, t) {
  const { L, g } = start(t);
  const T = beats([8, 25, 13, 15, 9, 19]).map((s) => s + g), END = T[5] + 19 * 0.22 + 2.2;
  const W = 620, H = 232, X = 240, Y = 64, base = H * 0.9, s = 0.56;
  const svg = shell(p, `${track(p)}
    <path d="M1010 500 L1036 400 L1062 500 M1036 410 V500" stroke="#5b4630" stroke-width="8" stroke-linecap="round" fill="none"/>${tablet(`${p}-tab`, 1036, 384, 0.8)}
    ${TEAM.map((n, i) => runner(p, `go${i}`, n, 190 + i * 185, 502 - (i % 2) * 12, 0.72, { dur: 0.66 + i * 0.02, at: i * 0.21, hidden: true })).join("")}
    ${["三", "二", "一"].map((c, i) => `<g id="${p}-n${i}" opacity="0">${words(550, 250, 190, c, ["#ffffff", GOLD, PINK][i])}</g>`).join("")}
    ${snap(p, "A", X, Y, W, H, `${four(p, "a", ONE, W, base, s)}<g id="${p}-foot" opacity="0"><ellipse cx="${r2(W * 0.375 + 10)}" cy="${base - 4}" rx="60" ry="26" fill="none" stroke="${PINK}" stroke-width="7"/></g>`)}
    ${snap(p, "B", X, Y, W, H, `${four(p, "b", TWO, W, base, s)}<path id="${p}-line" d="M14 ${r2(base)} H${W - 14}" stroke="${GOLD}" stroke-width="6" stroke-dasharray="16 12" stroke-linecap="round" opacity="0"/>`)}
    <g id="${p}-head" opacity="0">${paper(p, `<path d="M${X + 90} ${Y - 56} L${X + W - 90} ${Y - 60} L${X + W - 80} ${Y + 4} L${X + 80} ${Y + 8}Z" fill="${PINK}"/>`)}${words(X + W / 2, Y - 10, 46, "我哋識飛！", "#ffffff")}</g>
    ${bits(p, "sp", X + W / 2, Y + H / 2, 22, { size: 15 })}${ring(p, "r", X + W / 2, Y + H / 2, GOLD, 10)}${puff(p, "pf", 470, 500)}
    <g id="${p}-hall" opacity="0"><image href="/assets/autoclass/ai-scam/bg-corridor.webp" x="-20" y="-96" width="1140" height="641" preserveAspectRatio="xMidYMid slice"/>
      <g id="${p}-hung"><g transform="translate(232 2)">${paper(p, `<rect x="0" y="0" width="640" height="298" rx="6" fill="#ffffff"/>`)}<clipPath id="${p}-pc"><rect x="16" y="62" width="608" height="222"/></clipPath>${words(320, 49, 40, "我哋識飛！", PINK)}<g clip-path="url(#${p}-pc)"><rect x="16" y="62" width="608" height="222" fill="#bfe7f5"/><path d="M16 236 Q320 212 624 236 V290 H16Z" fill="#9bd18a"/><rect x="16" y="250" width="608" height="60" fill="${RED}"/><path d="M16 250 H624" stroke="#ffffff" stroke-width="3"/><g transform="translate(16 0)">${four(p, "h", TWO, 608, 270, 0.57)}</g></g>${[[14, 12], [626, 12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#e0393e" stroke="#ffffff" stroke-width="3"/>`).join("")}</g></g></g>
    ${who(p, "chris", 190, 512, 206, false, 1)}${who(p, "jessica", 375, 510, 206)}${who(p, "dan", 560, 512, 200, false, 3)}${who(p, "ryan", 745, 512, 208)}<!--rain-->`);
  drawOn(L, p, t);
  TEAM.forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  // 1. three, two, one, run!
  [0, 1, 2].forEach((i) => { pop(L, `#${p}-n${i}`, g + i * 0.5, 0.3); to(L, `#${p}-n${i}`, `opacity: 0, scale: 1.7, transformOrigin: "50% 50%", duration: 0.2`, g + i * 0.5 + 0.34); });
  TEAM.forEach((w, i) => { swap(L, q(p, w), `#${p}-go${i}`, g + 1.5); from(L, `#${p}-go${i}`, "x: 0", `x: 1150, duration: 2, ease: "power1.in"`, g + 1.6); to(L, `#${p}-go${i}`, "opacity: 0, duration: 0.1", g + 3.5); });
  fling(L, p, "pf", g + 1.6, 9, 190, 0.9);
  // 2. back to look: the first picture
  from(L, `#${p}-A`, `opacity: 0, scale: 0.1, x: 480, y: 190, transformOrigin: "50% 50%"`, `opacity: 1, scale: 1, x: 0, y: 0, duration: 0.7, ease: "back.out(1.3)"`, T[1] + 0.3);
  TEAM.forEach((w, i) => from(L, q(p, w), `opacity: 0, x: ${i < 2 ? -260 : 260}`, "opacity: 1, x: 0, duration: 0.6", T[1] + 0.2));
  fade(L, `#${p}-foot`, T[1] + 2.4);
  from(L, `#${p}-foot`, "opacity: 1", "opacity: 0.25, duration: 0.3, yoyo: true, repeat: 7", T[1] + 2.8);
  pose(L, p, "chris", T[1], "point");
  pose(L, p, "jessica", T[1] + 2.6, "think");
  // 3. on to the next frame
  pose(L, p, "jessica", T[2], "ready");
  hop(L, q(p, "jessica"), T[2], 18, 1);
  to(L, `#${p}-A`, `x: -900, duration: 0.7, ease: "power2.in"`, T[3] - 0.9);
  from(L, `#${p}-B`, "opacity: 1, x: 900", `x: 0, duration: 0.7, ease: "power2.out"`, T[3] - 0.5);
  // 4. all four
  pose(L, p, "dan", T[3], "stretch");
  hop(L, q(p, "dan"), T[3] + 0.1, 36, 3);
  fade(L, `#${p}-line`, T[3] + 0.9);
  open(L, p, "r", T[3] + 0.7, 7, 1);
  fling(L, p, "sp", T[3] + 0.7, 22, 330, 1.2);
  // 5. Jessica flies; 6. the poster gets its name
  pose(L, p, "jessica", T[4], "show");
  hop(L, q(p, "jessica"), T[4], 46, 3);
  emote(L, q(p, "jessica"), "love", T[4] + 0.2);
  pose(L, p, "ryan", T[5], "approve");
  from(L, `#${p}-head`, `opacity: 0, y: -160, rotation: -7`, `opacity: 1, y: 0, rotation: 0, duration: 0.6, ease: "bounce.out"`, T[5] + 1.6);
  pose(L, p, "chris", T[5] + 1.8, "cheer");
  TEAM.forEach((w, i) => hop(L, q(p, w), T[5] + 2 + i * 0.1, 34, 3));
  const paperRain = confetti(p, L, T[5] + 1.9, 34);
  // Then it hangs in the corridor, and everyone who goes by stops to look.
  fade(L, `#${p}-hall`, END, 1, 0.5);
  from(L, `#${p}-hung`, `y: -360`, `y: 0, duration: 0.8, ease: "back.out(1.1)"`, END + 0.2);
  TEAM.forEach((w, i) => { set(L, `${q(p, w)}-e-love`, "opacity: 0", END); pose(L, p, w, END, { chris: "look", jessica: "ready", dan: "clap", ryan: "boast" }[w]); });
  again(t, END + 3, 4, (at, k) => { const w = TEAM[(k * 2 + 1) % 4]; hop(L, q(p, w), at, 22, 2); pose(L, p, "jessica", at, k % 2 ? "ready" : "show"); pose(L, p, "dan", at + 1, k % 2 ? "clap" : "stretch"); }, 16);
  return { svg: svg.replace("<!--rain-->", paperRain), lines: L.join("\n") };
}

// ---- Icons for the opening tiles and the closing rows -----------------------------------------------------------------------------------
const nod = (L, p, at, _, t) => loop(L, `#${p}-r`, "rotation: -1.5, svgOrigin: '120 158'", "rotation: 1.5", at, t, 0.9);
const tileFloor = (color) => `<path d="M14 160 H226" stroke="${color}" stroke-width="9" stroke-linecap="round"/>`;
const walkIcon = iconOf((p) => `${tileFloor("#7ecf9d")}${runner(p, "r", "jessica", 118, 158, 0.45, { gait: "walk", dur: 1.4 })}`, nod);
const flyIcon = iconOf((p) => `${tileFloor(RED)}${runner(p, "r", "dan", 118, 158, 0.42, { dur: 0.74 })}`, nod);
const bounceIcon = iconOf((p) => `${tileFloor("#c9b48c")}<g transform="translate(120 156) scale(0.62)">${coil(`${p}-coil`, 0, 0)}<g id="${p}-ball"><circle cx="0" cy="-196" r="42" fill="#F9B545" stroke="#ffffff" stroke-width="6"/><circle cx="-13" cy="-204" r="5" fill="${INK}"/><circle cx="13" cy="-204" r="5" fill="${INK}"/><path d="M-11 -188 q11 10 22 0" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/></g></g>`,
  (L, p, at, _, t) => again(t, at, 1.5, (s) => { to(L, `#${p}-coil`, `scaleY: 0.5, svgOrigin: "0 0", duration: 0.35, ease: "power2.in"`, s); to(L, `#${p}-ball`, `y: 75, duration: 0.35, ease: "power2.in"`, s); to(L, `#${p}-coil`, `scaleY: 1, duration: 0.5, ease: "back.out(3)"`, s + 0.4); to(L, `#${p}-ball`, `y: -40, duration: 0.35, ease: "power2.out"`, s + 0.4); to(L, `#${p}-ball`, `y: 0, duration: 0.35, ease: "power2.in"`, s + 0.78); }, 50));
const slowIcon = iconOf((p) => `<rect x="18" y="30" width="204" height="134" rx="16" fill="#3a3f58" stroke="#ffffff" stroke-width="5"/><clipPath id="${p}-gl"><rect x="30" y="42" width="180" height="110" rx="7"/></clipPath><g clip-path="url(#${p}-gl)"><rect x="30" y="42" width="180" height="110" fill="#bfe7f5"/><rect x="30" y="138" width="180" height="20" fill="${RED}"/>${runner(p, "r", "dan", 118, 142, 0.3, { dur: 3.4 })}</g><circle cx="48" cy="58" r="6" fill="#e0393e"/>`, nod);

export const RUN_TRIVIA_1_SCENES = {
  "run-hello": helloScene,
  "run-photo": photoScene,
  "run-guess": guessScene,
  "run-slowmo": slowmoScene,
  "run-try": tryScene,
  "run-step": stepCard,
  "run-push": pushCard,
  "run-air": airCard,
  "run-frames": framesScene,
  "run-poster": posterScene,
  "icon-run-walk": walkIcon,
  "icon-run-fly": flyIcon,
  "icon-run-bounce": bounceIcon,
  "icon-run-slow": slowIcon,
};
