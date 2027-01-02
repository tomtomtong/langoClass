import { KIT, who as actor } from "./hanzi-kai.js";
import { pose as change } from "./story-poses.js";

// Extra cells follow the original four. Shared by running, science and detective stories.
const actions = {
  dan: ["protest", "admit", "listen", "shrug", "self"],
  chris: ["pant", "worry", "water", "clap", "invite"],
  jessica: ["shrug", "listen", "clap", "wave", "invite"],
  ryan: ["think", "idea", "point", "proof", "wave"],
};
export const who = (p, name, x, y, h, flip, initial) => actor(p, name, x, y, h, flip, initial, actions[name]);
export const pose = (L, p, name, at, action) => change(L, p, name, at, action, actions[name]);
import { outdoor, cloud, sun, tree, loop, words, appear, bits } from "./hanzi-p1-props.js";
// Props shared by the lessons of the running trivia course (run-trivia-1.js to run-trivia-5.js): the sports ground, photos,
// cameras, the horse, and short names for the timeline calls. Live player only.
const { CREAM, FONT, r2, paper, bubble } = KIT;
export const RED = "#d8664a", PURPLE = "#8a6bd1", BLUE = "#2f7fc4", PINK = "#e0577f", GREEN = "#2f9e6e", GOLD = "#ffd54a";
export const to = (L, sel, vars, at) => L.push(`      tl.to("${sel}", { ${vars} }, ${r2(at)});`);
export const from = (L, sel, a, z, at) => L.push(`      tl.fromTo("${sel}", { ${a} }, { ${z}, immediateRender: false }, ${r2(at)});`);
export const set = (L, sel, vars, at) => L.push(`      tl.set("${sel}", { ${vars} }, ${r2(at)});`);
export const b = (p, id, x, y, w, tx, text, size = 28, fill) => bubble(p, `${p}-${id}`, x, y, w, size + 32, tx, words(x + w / 2, y + size + 11, size, text), fill);
// A loop in CSS on one element; nothing moves for readers who ask for less motion.
export const css = (p, id, frames, dur, { delay = 0, ease = "linear", dir = "normal", origin = "" } = {}) => `<style>@keyframes ${p}-k-${id}{${frames}}#${p}-${id}{animation:${p}-k-${id} ${dur}s ${ease} ${delay}s infinite ${dir};${origin ? `transform-box:fill-box;transform-origin:${origin};` : ""}}@media (prefers-reduced-motion:reduce){#${p}-${id}{animation:none}}</style>`;

// ---- The sports ground --------------------------------------------------------------------------------------------------------
const FLAGS = ["#F9B545", "#F57FA8", "#54ADF4", "#C294FF", "#3FBFA5"];
export const bunting = (x0, x1, y, n = 14) => `<path d="M${x0} ${y} Q${(x0 + x1) / 2} ${y + 46} ${x1} ${y}" fill="none" stroke="#ffffff" stroke-width="4"/>${Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n, x = x0 + (x1 - x0) * u, h = y + 4 * 23 * u * (1 - u); return `<path d="M${r2(x - 15)} ${r2(h)} h30 l-15 32Z" fill="${FLAGS[i % 5]}"/>`; }).join("")}`;
export const school = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-190" y="-120" width="380" height="120" fill="#fff3dc"/><rect x="-206" y="-136" width="412" height="20" rx="4" fill="#e0876a"/><rect x="-46" y="-176" width="92" height="176" fill="#ffe7bd"/><path d="M-60 -170 L0 -212 L60 -170Z" fill="#e0876a"/><circle cx="0" cy="-138" r="17" fill="#ffffff" stroke="#b9745a" stroke-width="4"/><path d="M0 -138 V-149 M0 -138 L8 -133" stroke="#344356" stroke-width="3" stroke-linecap="round"/><rect x="-20" y="-52" width="40" height="52" rx="3" fill="#8fb6c9"/>${[-166, -120, -84, 66, 102, 146].map((a) => `<rect x="${a}" y="-92" width="24" height="30" rx="3" fill="#a9d6ea"/><rect x="${a}" y="-46" width="24" height="26" rx="3" fill="#a9d6ea"/>`).join("")}</g>`;
// The red track lies from y 372 down. `run`: its marks slide past, as if the picture followed the runner.
const LANES = [[372, 3], [410, 4], [462, 5], [528, 6]];
export const track = (p, { run = false, far = "", dur = 0.9 } = {}) => `${outdoor(p, ["#8fd3f2", "#e9f8f3"], `${sun(`${p}-sun`, 985, 76, 36)}<g id="${p}-sky1">${cloud(`${p}-c1`, 190, 96, 0.7)}${cloud(`${p}-c2`, 760, 70, 0.58)}</g>
  <path d="M-60 300 Q180 250 430 288 T900 270 T1170 296 V420 H-60Z" fill="#b9e2b2"/>${school(545, 322, 1)}${tree(`${p}-t1`, 60, 340, 0.72)}${tree(`${p}-t2`, 250, 328, 0.5)}${tree(`${p}-t3`, 1040, 340, 0.74)}${tree(`${p}-t4`, 850, 328, 0.5)}
  <path d="M-60 326 Q540 306 1160 326 V400 H-60Z" fill="#86c96f"/>${bunting(-30, 560, 126, 11)}${bunting(540, 1130, 126, 11)}${far}`)}
  ${css(p, "sky1", "from{transform:translate(0px,0px)}to{transform:translate(46px,0px)}", 14, { ease: "ease-in-out", dir: "alternate" })}
  <rect x="-60" y="368" width="1220" height="240" fill="${RED}"/><rect x="-60" y="368" width="1220" height="240" filter="url(#${p}-pageGrain)"/>${LANES.map(([y, w]) => `<path d="M-60 ${y} H1160" stroke="#ffffff" stroke-width="${w}" opacity="0.9"/>`).join("")}
  ${run ? `<g id="${p}-marks">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 220 - 100} 436 h74 M${i * 220 + 10} 494 h104" stroke="#f3a48f" stroke-width="7" stroke-linecap="round"/>`).join("")}</g>${css(p, "marks", "from{transform:translate(0px,0px)}to{transform:translate(-220px,0px)}", dur)}` : ""}`;

// ---- Props ----------------------------------------------------------------------------------------------------------------------
export const camera = (id, x, y, s = 1, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"><g id="${id}"><path d="M-46 -24 H-20 L-12 -38 H14 L22 -24 H46 Q52 -24 52 -18 V30 Q52 36 46 36 H-46 Q-52 36 -52 30 V-18 Q-52 -24 -46 -24Z" fill="#3a3f58" stroke="${CREAM}" stroke-width="5"/><circle cx="0" cy="6" r="23" fill="#59607f"/><circle cx="0" cy="6" r="15" fill="#9fdcff"/><circle cx="-5" cy="1" r="5" fill="#ffffff"/><rect x="30" y="-16" width="13" height="9" rx="2" fill="${GOLD}"/></g></g>`;
export const tablet = (id, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}"><rect x="-56" y="-38" width="112" height="76" rx="10" fill="#3a3f58" stroke="${CREAM}" stroke-width="5"/><rect x="-47" y="-30" width="94" height="60" rx="5" fill="#e8f6ff"/><circle cx="-30" cy="-17" r="6" fill="#e0393e"/><path d="M-10 -14 L16 0 L-10 14Z" fill="${BLUE}"/></g></g>`;
// A picture `w` x `h` with a white border, its top left at (x, y), a bit of the track in it; `inner` is drawn in its own box.
let clipN = 0;
export function snap(p, id, x, y, w, h, inner, { tag = "", tone = PURPLE, hidden = true, floor = 0.84 } = {}) {
  const c = `${p}-${id}-c${clipN++ % 1000}`, fy = r2(h * floor);
  return `<g id="${p}-${id}"${hidden ? ' opacity="0"' : ""}><g filter="url(#${p}-soft)"><rect x="${x - 9}" y="${y - 9}" width="${w + 18}" height="${h + (tag ? 42 : 18)}" rx="12" fill="#ffffff"/></g><clipPath id="${c}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/></clipPath>
    <g clip-path="url(#${c})"><g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" fill="#bfe7f5"/><path d="M0 ${fy - 34} Q${w / 2} ${fy - 52} ${w} ${fy - 34} V${fy} H0Z" fill="#9bd18a"/><rect y="${fy - 10}" width="${w}" height="${h}" fill="${RED}"/><path d="M0 ${fy - 10} H${w}" stroke="#ffffff" stroke-width="3"/>${inner}</g></g>${tag ? words(x + w / 2, y + h + 25, 24, tag, tone) : ""}</g>`;
}
// The space between the shoes and the ground, marked: a dashed line at each height and arrows between them.
export const gapMark = (id, x0, x1, ground, air, color = "#ffe83d") => { const d = `M${x0} ${ground} H${x1} M${x0} ${r2(ground - air)} H${x1}`, heads = [x0 + 10, x1 - 10].map((x) => `M${x} ${r2(ground - air + 6)} V${ground - 6} M${x - 6} ${r2(ground - air + 12)} L${x} ${r2(ground - air + 5)} L${x + 6} ${r2(ground - air + 12)} M${x - 6} ${ground - 12} L${x} ${ground - 5} L${x + 6} ${ground - 12}`).join(" "); return `<g id="${id}" opacity="0" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d} ${heads}" stroke="#7a2f1c" stroke-width="9" opacity="0.55"/><path d="${d}" stroke="${color}" stroke-width="4.5" stroke-dasharray="11 8"/><path d="${heads}" stroke="${color}" stroke-width="4.5"/></g>`; };
export const lens = (id, x, y, r = 60) => `<g id="${id}" opacity="0"><path d="M${r2(x + r * 0.72)} ${r2(y + r * 0.72)} l${r2(r * 0.62)} ${r2(r * 0.62)}" stroke="#8a5a34" stroke-width="${r2(r * 0.26)}" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" fill-opacity="0.16" stroke="${GOLD}" stroke-width="${r2(r * 0.15)}"/></g>`;
export const print = (id, x, y, flip) => `<g id="${id}" opacity="0"><g transform="translate(${x} ${y}) scale(1 ${flip ? -0.5 : 0.5})"><path d="M-24 -4 Q-26 -13 -14 -13 Q2 -10 14 -14 Q30 -14 30 0 Q30 13 12 11 Q-2 7 -14 10 Q-25 9 -24 -4Z" fill="#b94c34"/></g></g>`;
// Footprints appear one after another.
export const prints = (L, p, key, n, at, step) => { for (let i = 0; i < n; i++) { appear(L, `#${p}-${key}${i}`, at + i * step, 0.1, 0.8); } };
// A sprite gives way to the runner of the same child, or comes back.
export const swap = (L, out, into, at) => { to(L, out, "opacity: 0, duration: 0.15", at); to(L, into, "opacity: 1, duration: 0.15", at); };
export const puff = (p, key, x, y) => bits(p, key, x, y, 9, { dust: true, size: 11, colors: ["#ffffff", "#f6dccf"] });

export const plain = (p) => `<g id="${p}-bg"><rect x="-40" y="-40" width="880" height="680" fill="#F3EBDD"/><rect x="-40" y="-40" width="880" height="680" filter="url(#${p}-pageGrain)"/></g><g filter="url(#${p}-paperF)"><path d="M-40 -40 H140 Q110 40 40 60 Q-10 74 -40 60Z" fill="#54ADF4"/><path d="M840 -40 V110 Q770 100 740 40 Q730 0 742 -40Z" fill="#F9B545"/></g>`;
export const ground = (p, y, { run = true, dur = 0.9 } = {}) => `<rect x="-60" y="${y}" width="920" height="${700 - y}" fill="${RED}"/><path d="M-60 ${y} H860" stroke="#ffffff" stroke-width="6"/>${run ? `<g id="${p}-marks">${Array.from({ length: 7 }, (_, i) => `<path d="M${i * 220 - 120} ${y + 46} h96" stroke="#f3a48f" stroke-width="8" stroke-linecap="round"/>`).join("")}</g>${css(p, "marks", "from{transform:translate(0px,0px)}to{transform:translate(-220px,0px)}", dur)}` : ""}`;

// A horse in old brown, its legs on the same kind of CSS loop: all four are off the ground for part of each stride.
export function horse(p, x, y, s) {
  const A = "#5b3a24", B = "#472b19", legs = [[-62, 0.02, B], [52, 0.14, B], [-74, 0.1, A], [42, 0.24, A]];
  const gait = (i, d) => `<style>@keyframes ${p}-hu${i}{0%{transform:rotate(-34deg)}30%{transform:rotate(30deg)}62%{transform:rotate(12deg)}100%{transform:rotate(-34deg)}}@keyframes ${p}-hl${i}{0%{transform:rotate(6deg)}30%{transform:rotate(14deg)}62%{transform:rotate(${i % 2 ? 96 : 74}deg)}100%{transform:rotate(6deg)}}#${p}-hu${i}{animation:${p}-hu${i} 0.82s linear ${-d}s infinite}#${p}-hl${i}{animation:${p}-hl${i} 0.82s linear ${-d}s infinite}@media (prefers-reduced-motion:reduce){#${p}-hu${i},#${p}-hl${i}{animation:none}}</style>`;
  const one = ([lx, d, c], i) => `${gait(i, d)}<g transform="translate(${lx} 24)"><g id="${p}-hu${i}" transform="rotate(${[-30, -26, 30, 26][i]})"><path d="M0 0 V44" stroke="${c}" stroke-width="18" stroke-linecap="round"/><g transform="translate(0 44)"><g id="${p}-hl${i}" transform="rotate(${[10, 12, 44, 40][i]})"><path d="M0 0 V42" stroke="${c}" stroke-width="11" stroke-linecap="round"/><path d="M-6 40 h15 l3 11 h-19Z" fill="#2b1a10"/></g></g></g></g>`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><g id="${p}-hb">${one(legs[0], 0)}${one(legs[1], 1)}<path id="${p}-tail" d="M-88 -10 Q-132 -20 -150 20 Q-122 8 -112 16 Q-100 4 -84 10Z" fill="${B}"/><path d="M-92 -8 Q-90 -38 -50 -36 Q0 -28 46 -40 L92 -100 Q98 -112 108 -110 L112 -126 L122 -108 Q150 -92 164 -66 Q164 -54 148 -56 Q128 -60 120 -66 Q104 -50 92 -22 Q84 30 50 34 Q-10 26 -52 40 Q-88 34 -92 -8Z" fill="${A}"/><path d="M50 -44 L92 -108 L108 -116 L100 -92 L66 -36Z" fill="${B}"/><circle cx="128" cy="-88" r="4.5" fill="#ffffff"/>${one(legs[2], 2)}${one(legs[3], 3)}</g></g>
    <style>@keyframes ${p}-hb{0%,100%{transform:translate(0px,-16px) rotate(-3deg)}34%{transform:translate(0px,4px) rotate(3deg)}62%{transform:translate(0px,-24px) rotate(0deg)}}#${p}-hb{animation:${p}-hb 0.82s ease-in-out infinite}@media (prefers-reduced-motion:reduce){#${p}-hb{animation:none}}</style>`;
}

// A coil of wire with its foot at (x, y); `id` is scaled from the foot.
export const coil = (id, x, y, w = 92, n = 5, gap = 30, color = BLUE) => `<g transform="translate(${x} ${y})"><g id="${id}"><path d="M${-w / 2} 0 ${Array.from({ length: n }, (_, i) => `C${-w / 2} ${-i * gap - 14} ${w / 2} ${-i * gap - 4} ${w / 2} ${-i * gap - gap / 2} C${w / 2} ${-i * gap - gap / 2 - 14} ${-w / 2} ${-i * gap - gap / 2 - 4} ${-w / 2} ${-(i + 1) * gap}`).join(" ")}" fill="none" stroke="#ffffff" stroke-width="20" stroke-linecap="round"/><path d="M${-w / 2} 0 ${Array.from({ length: n }, (_, i) => `C${-w / 2} ${-i * gap - 14} ${w / 2} ${-i * gap - 4} ${w / 2} ${-i * gap - gap / 2} C${w / 2} ${-i * gap - gap / 2 - 14} ${-w / 2} ${-i * gap - gap / 2 - 4} ${-w / 2} ${-(i + 1) * gap}`).join(" ")}" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round"/></g></g>`;
export const arrow = (id, x, y, turn, s = 1, color = PINK) => `<g id="${id}" opacity="0"><g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"><path d="M-9 50 V-10 H-26 L0 -46 L26 -10 H9 V50Z" fill="${color}" stroke="#ffffff" stroke-width="5" stroke-linejoin="round"/></g></g>`;

export const nod = (L, p, at, _, t) => loop(L, `#${p}-r`, "rotation: -1.5, svgOrigin: '120 158'", "rotation: 1.5", at, t, 0.9);
export const tileFloor = (color) => `<path d="M14 160 H226" stroke="${color}" stroke-width="9" stroke-linecap="round"/>`;

// ---- Shared by lessons 2 to 5 -----------------------------------------------------------------------------------------------------
// Who lights up when a child speaks (autoclass-scene-frame.html looks for this name): for a child who is not a cast sprite here.
export const talks = (p, name, inner) => `<g><defs><pattern id="${p}-pose-${name.toLowerCase()}" width="1" height="1"/></defs><g>${inner}</g></g>`;
// A small classmate in a paper cut, walking on the spot; feet at (x, y), `s` 1 is about 150 tall.
export const tot = (p, key, x, y, s, { shirt = "#54ADF4", hair = "#3b2a22", skin = "#f7d3b5", at = 0, flag = "" } = {}) => `<style>@keyframes ${p}-tb{from{transform:translate(0px,0px) rotate(-4deg)}50%{transform:translate(0px,-7px) rotate(0deg)}to{transform:translate(0px,0px) rotate(4deg)}}@keyframes ${p}-ta{from{transform:rotate(34deg)}to{transform:rotate(-34deg)}}@keyframes ${p}-tz{from{transform:rotate(-34deg)}to{transform:rotate(34deg)}}#${p}-${key} .tb{animation:${p}-tb .42s ease-in-out ${-at}s infinite alternate}#${p}-${key} .ta{animation:${p}-ta .42s ease-in-out ${-at}s infinite alternate}#${p}-${key} .tz{animation:${p}-tz .42s ease-in-out ${-at}s infinite alternate}@media (prefers-reduced-motion:reduce){#${p}-${key} *{animation:none!important}}</style>
  <g id="${p}-${key}"><g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="2" cy="1" rx="34" ry="6" fill="#3C2814" opacity="0.25"/><g class="tb"><g filter="url(#${p}-paperF)">
  <g transform="translate(-7 -42)"><g class="ta"><path d="M0 0 V34 h9" stroke="#39415f" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g></g><g transform="translate(7 -42)"><g class="tz"><path d="M0 0 V34 h9" stroke="#39415f" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g></g>
  <path d="M-20 -36 Q-22 -78 -12 -84 H12 Q22 -78 20 -36Z" fill="${shirt}"/><circle cx="2" cy="-112" r="35" fill="${hair}"/><path d="M-27 -108 Q-22 -128 4 -124 Q28 -124 33 -106 Q32 -80 4 -79 Q-24 -80 -27 -108Z" fill="${skin}"/></g>
  <circle cx="2" cy="-104" r="3.6" fill="#33291f"/><circle cx="22" cy="-104" r="3.6" fill="#33291f"/><path d="M6 -94 q7 7 13 0" stroke="#33291f" stroke-width="3" fill="none" stroke-linecap="round"/>
  <g transform="translate(-15 -70)"><g class="tz"><path d="M0 0 V26" stroke="${skin}" stroke-width="11" stroke-linecap="round"/>${flag ? `<g transform="translate(0 30)"><path d="M0 0 V-52" stroke="#8a5a34" stroke-width="4"/><path d="M0 -52 h28 l-9 10 l9 10 h-28Z" fill="${flag}"/></g>` : ""}</g></g></g></g></g>`;
export const TOTS = [{ shirt: "#F57FA8", hair: "#4a2f22" }, { shirt: "#54ADF4", hair: "#2a2430" }, { shirt: "#F9B545", hair: "#6b4226" }, { shirt: "#3FBFA5", hair: "#33261f" }];
// A panel for one of two things side by side.
export const panel = (p, x, y, w, h, color) => paper(p, `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="30" fill="${color}"/>`);
// A sheet of white paper with words or a picture on it, pinned at the top.
export const sheet = (p, id, x, y, w, h, inner, fill = "#ffffff", hidden = true) => `<g id="${p}-${id}"${hidden ? ' opacity="0"' : ""}>${paper(p, `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${fill}"/>`)}${inner}</g>`;
export const tickMark = (id, x, y, s = 1, yes = true) => `<g id="${id}" opacity="0"><g transform="translate(${x} ${y}) scale(${s})"><circle r="30" fill="${yes ? GREEN : "#d8453a"}" stroke="#ffffff" stroke-width="6"/><path d="${yes ? "M-14 1 L-4 12 L15 -11" : "M-11 -11 L11 11 M11 -11 L-11 11"}" stroke="#ffffff" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
// Curved arrow round (x, y), from angle a to b (degrees, 0 = right, clockwise on screen), with a head at b.
export const turnArrow = (id, x, y, rad, a, z, color = PINK, w = 13) => { const P = (d) => [x + rad * Math.cos((d * Math.PI) / 180), y + rad * Math.sin((d * Math.PI) / 180)], [x0, y0] = P(a), [x1, y1] = P(z), cw = z > a; return `<g id="${id}"><path d="M${r2(x0)} ${r2(y0)} A${rad} ${rad} 0 ${Math.abs(z - a) > 180 ? 1 : 0} ${cw ? 1 : 0} ${r2(x1)} ${r2(y1)}" fill="none" stroke="#ffffff" stroke-width="${w + 9}" stroke-linecap="round"/><path d="M${r2(x0)} ${r2(y0)} A${rad} ${rad} 0 ${Math.abs(z - a) > 180 ? 1 : 0} ${cw ? 1 : 0} ${r2(x1)} ${r2(y1)}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/><path transform="translate(${r2(x1)} ${r2(y1)}) rotate(${z + (cw ? 90 : -90)})" d="M-6 -24 L30 0 L-6 24Z" fill="${color}" stroke="#ffffff" stroke-width="5" stroke-linejoin="round"/></g>`; };
// The back of a right hand, fingers up; `flip` for the left.
export const palm = (flip) => `<g transform="scale(${flip ? -1 : 1} 1)"><path d="M0 42 Q-34 40 -36 8 L-36 -18 Q-36 -28 -28 -28 Q-22 -28 -21 -20 V-40 Q-21 -50 -13 -50 Q-5 -50 -5 -40 V-52 Q-4 -60 3 -60 Q11 -60 11 -50 V-8 Q16 -22 24 -18 Q30 -14 26 -2 Q16 40 0 42Z" fill="#f7cdb4" stroke="#d99a74" stroke-width="4" stroke-linejoin="round"/></g>`;
