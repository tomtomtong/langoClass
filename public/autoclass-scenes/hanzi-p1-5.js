import { pose } from "./story-poses.js";
import { KIT, PINK, BLUE, who, kai, strokeCount, square, strokeCard, joinCard, wordCard, blankQuiz } from "./hanzi-kai.js";
import { writeIcon, joinIcon } from "./hanzi-p1.js";
import { loop, frame, words, beats, again, appear, bits, fling, ring, open, wash, light, glints, glint, layer, strokeFx, joinFx, wordFx } from "./hanzi-p1-props.js";
// Lesson 5 of the primary Chinese character course, 「口同手」 (lessons/hanzi-p1-05-kou-shou.json): 口 手 問 叫 唱 吃 喝 打 拍 找.
// Uncle Tommy is the lead, as a magician: he makes Chris's parrot 波波 vanish and forgets how to bring him back. 波波 sits in
// Uncle Tommy's own hat all along (his tail feathers show on top of it), waiting for the applause that nobody gave.
//   p1-5-stage   the curtain opens, a cloth falls over 波波, and he is gone; the magic book says 口 and 手
//   p1-5-call    the children ask and shout; a feather falls beside Uncle Tommy; 口 moves over to become 口字旁
//   p1-5-snack   everyone covers their eyes and sings; 波波 slips out of the hat, eats, drinks and slips back in
//   p1-5-boxes   three boxes backstage, no 波波; seed shells on Uncle Tommy's shoulder; Chris thinks of applause
//   p1-5-back    the class claps, and 波波 comes up out of the hat and bows
//   p1-5-encore  波波 makes Uncle Tommy vanish; they clap and shout: 他們拍手大叫
//   p1-5-s-*     stroke cards (口 手); p1-5-j-* two parts (問 叫 唱 吃 喝 打 拍 找); p1-5-w-* word cards
//   p1-5-q-*     quiz pictures (they only ask); p1-5-a-hello, p1-5-a-say
const { INK, FONT, r2, drawOn, paper, q, breathe, hop, shake, emote, pop, fade, bubble, pill, pillIn, confetti, parrot, flap, shell, start } = KIT;

const PURPLE = "#8a6bd1", AMBER = "#c07a12", GOLD = "#ffd54a", RED = "#c8384a", WOOD = "#b97d47", DARKWOOD = "#8a5a34";
const b = (p, id, x, y, w, tx, text, size = 30) => bubble(p, `${p}-${id}`, x, y, w, size + 32, tx, words(x + w / 2, y + size + 11, size, text));
const to = (L, sel, vars, at) => L.push(`      tl.to("${sel}", { ${vars} }, ${r2(at)});`);
const from = (L, sel, a, z, at) => L.push(`      tl.fromTo("${sel}", { ${a} }, { ${z}, immediateRender: false }, ${r2(at)});`);
const set = (L, sel, vars, at) => L.push(`      tl.set("${sel}", { ${vars} }, ${r2(at)});`);

// ---- The theatre ----------------------------------------------------------------------------------------------------------
// One half of the curtain, 560 wide, its outer edge at x = 0.
const drape = (flip) => `<g${flip ? ` transform="translate(1100 0) scale(-1 1)"` : ""}><path d="M-60 -60 H560 Q548 200 562 486 ${Array.from({ length: 10 }, (_, i) => `q-31 26 -62 0`).join(" ")} V-60Z" fill="${RED}"/>${Array.from({ length: 10 }, (_, i) => `<path d="M${-30 + i * 62} -60 Q${-42 + i * 62} 220 ${-32 + i * 62} 492 Q${-14 + i * 62} 498 ${-4 + i * 62} 490 Q${-12 + i * 62} 200 ${-2 + i * 62} -60Z" fill="#9c2436" opacity="0.55"/>`).join("")}<path d="M553 -60 Q541 200 555 486" stroke="${GOLD}" stroke-width="7" fill="none"/></g>`;
const BULBS = Array.from({ length: 12 }, (_, i) => [50 + i * 91, 46 + (i % 2) * 6]);
// Wall, spotlights and boards; `front` is hung over the cast: the two halves of the curtain drawn aside, and the valance.
const stage = (p) => `<defs><linearGradient id="${p}-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#35276b"/><stop offset="1" stop-color="#8d68c9"/></linearGradient><linearGradient id="${p}-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c8" stop-opacity="0.6"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0.12"/></linearGradient></defs>
  <g id="${p}-bg"><rect x="-60" y="-60" width="1220" height="660" fill="url(#${p}-wall)"/>${Array.from({ length: 22 }, (_, i) => `<circle cx="${(i * 173) % 1100}" cy="${70 + ((i * 97) % 290)}" r="${3 + (i % 3)}" fill="#ffffff" opacity="0.35"/>`).join("")}
    <path d="M-60 404 H1160 V600 H-60Z" fill="#d79a5c"/><path d="M-60 404 H1160 V418 H-60Z" fill="#a8703b"/>${Array.from({ length: 13 }, (_, i) => `<path d="M${550 + (i - 6) * 92} 418 L${550 + (i - 6) * 150} 600" stroke="#b97d47" stroke-width="4"/>`).join("")}<rect x="-60" y="-60" width="1220" height="660" filter="url(#${p}-pageGrain)"/></g>
  ${[["a", 250, 300], ["c", 850, 760]].map(([k, x, f]) => `<g id="${p}-sp${k}"><path d="M${x - 22} -40 H${x + 22} L${f + 170} 500 Q${f} 540 ${f - 170} 500Z" fill="url(#${p}-beam)"/></g>`).join("")}`;
const front = (p) => `<g id="${p}-cu0"><g transform="translate(-500 0)">${drape(false)}</g></g><g id="${p}-cu1"><g transform="translate(500 0)">${drape(true)}</g></g>
  ${paper(p, `<path d="M-60 -60 H1160 V26 ${Array.from({ length: 10 }, () => "q-61 52 -122 0").join(" ")}Z" fill="#b02c40"/>`)}<path d="M1160 26 ${Array.from({ length: 10 }, () => "q-61 52 -122 0").join(" ")}" fill="none" stroke="${GOLD}" stroke-width="6"/>${glints(p, "bulb", BULBS, "#fff3a6", 12)}`;
const theatre = (L, p, t) => {
  loop(L, `#${p}-spa`, `rotation: -5, svgOrigin: "250 -40"`, "rotation: 8", t.at, t, 2.6); loop(L, `#${p}-spc`, `rotation: 6, svgOrigin: "850 -40"`, "rotation: -7", t.at, t, 2.9);
  loop(L, `#${p}-cu0`, `scaleX: 1, svgOrigin: "0 0"`, "scaleX: 1.08", t.at, t, 2.1); loop(L, `#${p}-cu1`, `scaleX: 1, svgOrigin: "1100 0"`, "scaleX: 1.08", t.at + 0.3, t, 2.3);
  glint(L, p, "bulb", BULBS.length, t.at + 0.3, t);
};

// ---- Props ---------------------------------------------------------------------------------------------------------------
// Uncle Tommy in his hat, his feet at (x, 512): `behind` is drawn behind the hat, at its top. 波波's tail shows there as a clue.
const feather = (id, x, y, turn = 0, fill = "#e0393e", s = 1, op = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"><g id="${id}" opacity="${op}"><path d="M0 0 Q-20 -30 -8 -70 Q4 -84 12 -66 Q20 -32 0 0Z" fill="${fill}" stroke="#ffffff" stroke-width="3"/><path d="M1 10 Q0 -30 3 -64 M0 -16 L-9 -28 M1 -28 L11 -40 M1 -40 L-8 -52" stroke="#ffffff" stroke-width="3" fill="none" stroke-linecap="round"/></g></g>`;
const tail = (p, h) => `<g id="${p}-tail">${feather(`${p}-tf0`, -h * 0.05 - 12, -h * 0.93, -44, "#2f8f3a", 0.62)}${feather(`${p}-tf1`, -h * 0.05 - 4, -h * 0.93, -22, "#e0393e", 0.72)}</g>`;
const uncle = (p, x, h, { clue = true, behind = "" } = {}) => `<g transform="translate(${x} 512)"><g id="${p}-ut">${behind}${clue ? tail(p, h) : ""}${who(p, "tommy", 0, 0, h)}</g></g>`;
// The hat gives a wriggle, as if something in it turned over.
const wriggle = (L, p, at, n = 5) => { from(L, `#${p}-tail`, `rotation: -14, transformOrigin: "50% 100%"`, `rotation: 14, duration: 0.11, yoyo: true, repeat: ${n * 2 - 1}, ease: "sine.inOut"`, at); to(L, `#${p}-tail`, "rotation: 0, duration: 0.1", at + n * 0.22 + 0.02); };
const bobo = (p, x, y, s = 1, op = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${p}-fly" opacity="${op}">${parrot(p)}</g></g>`;
const bow = (L, p, at) => { to(L, `#${p}-bobo`, `rotation: -46, transformOrigin: "50% 100%", duration: 0.35, ease: "power2.out", yoyo: true, repeat: 1, repeatDelay: 0.35`, at); };
// A round table with a star on its cloth, its top at y.
const table = (p, x, y = 382, w = 76) => paper(p, `<ellipse cx="${x}" cy="${y + 128}" rx="${w * 0.62}" ry="10" fill="#6b4226"/><rect x="${x - 9}" y="${y}" width="18" height="128" fill="${DARKWOOD}"/><path d="M${x - w} ${y} H${x + w} L${x + w - 8} ${y + 54} q-${r2(w / 4)} 16 -${r2(w / 2 - 4)} 0 q-${r2(w / 4)} 16 -${r2(w / 2 - 4)} 0 q-${r2(w / 4)} 16 -${r2(w / 2 - 4)} 0 q-${r2(w / 4)} 16 -${r2(w / 2 - 4)} 0 L${x - w} ${y}Z" fill="#54ADF4"/><ellipse cx="${x}" cy="${y}" rx="${w}" ry="13" fill="#8fd0f8"/>`);
const STAR5 = (x, y, r) => `M${Array.from({ length: 10 }, (_, i) => { const a = (Math.PI * i) / 5 - Math.PI / 2, d = i % 2 ? r * 0.45 : r; return `${r2(x + Math.cos(a) * d)} ${r2(y + Math.sin(a) * d)}`; }).join(" L")}Z`;
// The magic cloth, hung over something w wide and h tall that stands at (x, y).
const cloth = (p, id, x, y, w, h) => `<g id="${p}-${id}">${paper(p, `<path d="M${x - w / 2} ${y} Q${x - w * 0.46} ${y - h * 0.8} ${x - w * 0.2} ${y - h * 0.97} Q${x} ${y - h * 1.04} ${x + w * 0.2} ${y - h * 0.97} Q${x + w * 0.46} ${y - h * 0.8} ${x + w / 2} ${y} q-${r2(w / 8)} 20 -${r2(w / 4)} 0 q-${r2(w / 8)} 20 -${r2(w / 4)} 0 q-${r2(w / 8)} 20 -${r2(w / 4)} 0 q-${r2(w / 8)} 20 -${r2(w / 4)} 0Z" fill="#5a3fb0"/>`)}
  <path d="${[[-0.22, 0.3], [0.14, 0.46], [-0.06, 0.66], [0.26, 0.2], [-0.3, 0.08], [0.02, 0.12], [0.12, 0.82]].map(([a, c], i) => STAR5(x + a * w, y - c * h, 8 + (i % 3) * 4)).join(" ")}" fill="${GOLD}"/></g>`;
// A paper hand, palm out, its wrist at (x, y). `clapper` is a pair that can clap.
const SKINS = ["#f7d3b5", "#e9b48d", "#c98f6c", "#fbe0c8"], SLEEVES = ["#e0577f", "#54ADF4", "#F9B545", "#3FBFA5", "#8a6bd1", "#ff8f4a"];
const hand = (skin, sleeve) => `<rect x="-24" y="-8" width="48" height="74" rx="10" fill="${sleeve}"/><rect x="-28" y="-18" width="56" height="16" rx="8" fill="#ffffff"/><rect x="-25" y="-66" width="50" height="56" rx="18" fill="${skin}"/>${[-18, -6, 6, 18].map((dx, i) => `<rect x="${dx - 6.5}" y="${-104 - [0, 8, 9, 2][i]}" width="13" height="${58 + [0, 8, 9, 2][i]}" rx="6.5" fill="${skin}" stroke="#c98f6c" stroke-width="1.5"/>`).join("")}<rect x="-24" y="-58" width="48" height="40" rx="14" fill="${skin}"/><rect transform="rotate(-42 -20 -34)" x="-27" y="-72" width="14" height="44" rx="7" fill="${skin}" stroke="#c98f6c" stroke-width="1.5"/>`;
const clapper = (id, x, y, s = 1, k = 0) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}l"><g transform="translate(-34 0) rotate(8) scale(-1 1)">${hand(SKINS[k % 4], SLEEVES[k % 6])}</g></g><g id="${id}r"><g transform="translate(34 0) rotate(-8)">${hand(SKINS[k % 4], SLEEVES[k % 6])}</g></g></g>`;
const clapping = (L, id, at, n = 6, d = 0.16) => { from(L, `#${id}l`, "x: -16", `x: 24, duration: ${d}, yoyo: true, repeat: ${2 * n - 1}, ease: "power1.in"`, at); from(L, `#${id}r`, "x: 16", `x: -24, duration: ${d}, yoyo: true, repeat: ${2 * n - 1}, ease: "power1.in"`, at); };
// The front row of the class: six pairs of hands along the bottom edge.
const ROW = [80, 260, 440, 640, 830, 1020];
const frontRow = (p) => ROW.map((x, k) => clapper(`${p}-h${k}`, x, 528 + (k % 2) * 8, 0.74, k)).join("");
const rowClaps = (L, p, at, n = 6) => ROW.forEach((_, k) => clapping(L, `${p}-h${k}`, at + k * 0.05, n));
const note = (id, x, y, s = 1, fill = GOLD, two = false) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}" opacity="0">${two ? `<path d="M-16 20 V-34 L24 -44 V10" fill="none" stroke="${fill}" stroke-width="8"/><path d="M-16 -34 L24 -44 V-28 L-16 -18Z" fill="${fill}"/><ellipse cx="-25" cy="21" rx="13" ry="9" transform="rotate(-18 -25 21)" fill="${fill}"/><ellipse cx="15" cy="11" rx="13" ry="9" transform="rotate(-18 15 11)" fill="${fill}"/>` : `<path d="M0 20 V-42 Q22 -34 20 -8" fill="none" stroke="${fill}" stroke-width="8" stroke-linecap="round"/><ellipse cx="-9" cy="21" rx="13" ry="9" transform="rotate(-18 -9 21)" fill="${fill}"/>`}</g></g>`;
// Notes that float up one after another from `at`, `n` rounds.
const NOTES = ["#ffd54a", "#ff8fb3", "#7cc8ff", "#b6f0a0", "#ffb03a"];
const sing = (L, p, n, at, rounds = 1, up = 90) => { for (let k = 0; k < n * rounds; k++) { const s = at + k * 0.32, id = `#${p}-nt${k % n}`; from(L, id, "opacity: 0, y: 20, x: 0, rotation: -10", `opacity: 1, y: ${-up * 0.5}, x: ${k % 2 ? 16 : -14}, rotation: 10, duration: 0.5, ease: "sine.out"`, s); to(L, id, `opacity: 0, y: ${-up}, x: ${k % 2 ? -8 : 10}, duration: 0.5, ease: "sine.in"`, s + 0.52); } };
const SEED = "M0 -9 Q8 0 0 9 Q-8 0 0 -9Z";
const seed = (x, y, turn) => `<path transform="translate(${x} ${y}) rotate(${turn})" d="${SEED}" fill="#4b4038" stroke="#f4ead8" stroke-width="2"/>`;
const shell2 = (id, x, y, turn = 0, op = 1) => `<g id="${id}" opacity="${op}"><path transform="translate(${x} ${y}) rotate(${turn}) scale(1.35)" d="${SEED}" fill="#fff3d6" stroke="#4b4038" stroke-width="2.4"/><path transform="translate(${x} ${y}) rotate(${turn})" d="M0 -8 V8" stroke="#4b4038" stroke-width="2"/></g>`;
const PILE = [[-22, 0, 30], [-9, 2, 100], [5, 1, 60], [19, 1, 140], [-14, -9, 80], [0, -9, 20], [13, -9, 120], [-5, -18, 60], [7, -18, 150]];
const plate = (p, x, y) => `${paper(p, `<ellipse cx="${x}" cy="${y}" rx="46" ry="11" fill="#ffffff"/><ellipse cx="${x}" cy="${y - 2}" rx="32" ry="6" fill="#dfeaf5"/>`)}${PILE.map(([a, c, r], i) => `<g id="${p}-sd${i}">${seed(x + a, y - 7 + c, r)}</g>`).join("")}`;
// A glass of water: the water is `<id>w`, `s` scales it from the foot at (x, y).
const glass = (id, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}"><clipPath id="${id}c"><path d="M-21 -66 H21 L16 0 H-16Z"/></clipPath><path d="M-24 -70 H24 L18 3 H-18Z" fill="#f3fbff" opacity="0.9" stroke="#8fb9d2" stroke-width="4" stroke-linejoin="round"/><g clip-path="url(#${id}c)"><g id="${id}w"><rect x="-30" y="-54" width="60" height="120" fill="#54b4e6"/><path d="M-30 -54 q10 -7 20 0 t20 0 t20 0" fill="none" stroke="#d6f0ff" stroke-width="5"/></g></g><path d="M-13 -58 L-10 -16" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.9"/></g></g>`;
// Both hands over somebody's eyes, each drawn about the point between them.
const shade = (id, x, y, s, skin) => `<g id="${id}" opacity="0">${[-1, 1].map((d) => `<g transform="translate(${x + d * 13.5 * s} ${y + 32 * s}) rotate(${d * 8}) scale(${d * 0.52 * s} ${0.52 * s})"><rect x="-25" y="-66" width="50" height="56" rx="18" fill="${skin}"/>${[-18, -6, 6, 18].map((dx) => `<rect x="${dx - 6.5}" y="-104" width="13" height="60" rx="6.5" fill="${skin}" stroke="#b9805e" stroke-width="2"/>`).join("")}</g>`).join("")}</g>`;
const KIDS = ["chris", "jessica", "ryan", "dan"];
const line = (p, xs, h = 214, flip = []) => KIDS.map((w, i) => who(p, w, xs[i], 510, h, flip.includes(w), { chris: 1, jessica: 0, ryan: 0, dan: 1 }[w])).join("");
const alive = (L, p, t, cast = ["tommy", ...KIDS]) => cast.forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.07));
// The smoke and stars of a trick at (x, y).
const puff = (p, key, x, y) => `${ring(p, `${key}r`, x, y, "#ffffff", 12)}${bits(p, `${key}d`, x, y, 10, { dust: true, size: 26, colors: ["#ffffff", "#e4d8ff", "#ffe3ee"] })}${bits(p, `${key}s`, x, y, 16, { size: 14 })}`;
const poof = (L, p, key, at, rad = 190) => { open(L, p, `${key}r`, at, 4); fling(L, p, `${key}d`, at, 10, rad * 0.55, 1); fling(L, p, `${key}s`, at, 16, rad, 1.2); };
const say = (L, p, id, at, off) => { pop(L, `#${p}-${id}`, at); fade(L, `#${p}-${id}`, off, 0, 0.25); };
const act = (L, p, t, list) => list.forEach(([w, at, x]) => pose(L, p, w, Math.max(t.go, at), x));

// ---- The story --------------------------------------------------------------------------------------------------------------
const AT = [132, 246, 360, 470]; // Chris, Jessica, Ryan, Dan
function stageScene(p, t) {
  const { L, g } = start(t);
  const B = 936, card = (ch, k, x) => `<g id="${p}-cd${k}" opacity="0">${paper(p, square(x, 100, 118))}${kai(`${p}-ck${k}`, ch, x, 100, 118, { color: ch === "口" ? PINK : BLUE })}</g>`;
  const svg = shell(p, `${stage(p)}${table(p, B)}<g id="${p}-fe" opacity="0">${feather(`${p}-fef`, B - 26, 388, 66, "#2f8f3a", 1)}</g>
    ${bobo(p, B, 376, 1.12)}${cloth(p, "cl", B, 396, 150, 170)}${puff(p, "pf", B, 310)}
    ${line(p, AT)}${uncle(p, 690, 352)}${front(p)}
    ${card("口", 0, 790)}${card("手", 1, 920)}${ring(p, "kr", 914, 160, GOLD, 10)}
    ${b(p, "s1", 76, 164, 240, 140, "波波去咗邊？")}${b(p, "s2", 150, 164, 250, 250, "得一條羽毛！")}${b(p, "s3", 268, 164, 190, 364, "好犀利！")}${b(p, "s4", 320, 164, 280, 474, "變返佢出嚟啦！")}
    ${wash(p, "wash", "#fffbe0")}${pill(p, `${p}-pill`, 330, 112, "要用口，要用手", "#e0577f", 32)}`);
  drawOn(L, p, t); alive(L, p, t); theatre(L, p, t);
  // while he talks: the curtain opens, 波波 flaps, the cloth comes down, one, two, three
  const D = Math.max(0.6, g - t.at), P = r2(Math.max(t.at + 0.5, g - 0.7)), C = r2(Math.min(P - 0.3, t.at + D * 0.5));
  from(L, `#${p}-cu0`, "x: 500", `x: 0, duration: ${r2(Math.min(1.5, D * 0.4))}, ease: "power2.inOut"`, t.at); from(L, `#${p}-cu1`, "x: -500", `x: 0, duration: ${r2(Math.min(1.5, D * 0.4))}, ease: "power2.inOut"`, t.at);
  set(L, `#${p}-cl`, "y: -420, opacity: 0", t.at); set(L, `#${p}-tail`, "opacity: 0", t.at);
  flap(L, p, t.at + Math.min(1.2, D * 0.3), 9); to(L, `#${p}-cl`, "opacity: 1, duration: 0.1", C); to(L, `#${p}-cl`, `y: 0, duration: ${r2(Math.min(0.7, P - C))}, ease: "power1.in"`, C);
  if (P - C > 2) [0, 1, 2].forEach((i) => from(L, `#${p}-cl`, `scaleY: 1, transformOrigin: "50% 100%"`, `scaleY: 1.07, duration: 0.2, yoyo: true, repeat: 1, ease: "sine.inOut"`, P - 1.8 + i * 0.6));
  poof(L, p, "pf", P); light(L, p, P, "wash", 0.55); set(L, `#${p}-fly`, "opacity: 0", P + 0.05); to(L, `#${p}-cl`, `scaleY: 0.1, transformOrigin: "50% 100%", duration: 0.35, ease: "power2.in"`, P + 0.1); set(L, `#${p}-tail`, "opacity: 1", P + 0.3);
  const T = beats([10, 16, 14, 14]).map((x) => g + x), W = T[3] + 3.6;
  act(L, p, t, [["tommy", g, "magic"], ["chris", T[0], "think"], ["jessica", T[1], "think"], ["ryan", T[2], "oops"], ["dan", T[3], "stretch"], ["tommy", W, "teach"], ["chris", T[1], "look"]]);
  say(L, p, "s1", T[0] + 0.8, T[1]); emote(L, q(p, "chris"), "q", T[0] + 0.4, T[1]);
  // under the cloth there is only a feather
  to(L, `#${p}-cl`, `x: 96, y: 118, rotation: 8, duration: 0.7, ease: "power2.inOut"`, T[1] + 0.3); set(L, `#${p}-fe`, "opacity: 1", T[1] + 0.3); from(L, `#${p}-fe`, "y: 0", `y: -40, duration: 0.5, yoyo: true, repeat: 1, ease: "power2.out"`, T[1] + 1.6); say(L, p, "s2", T[1] + 1.9, T[2]); wriggle(L, p, T[1] + 2.2);
  hop(L, q(p, "ryan"), T[2], 22, 2); say(L, p, "s3", T[2] + 0.4, T[3]); emote(L, q(p, "ryan"), "wow", T[2] + 0.5, T[3]);
  hop(L, q(p, "dan"), T[3], 24, 2); say(L, p, "s4", T[3] + 0.8, W + 0.4);
  // oh dear, he has forgotten; but the magic book knows
  emote(L, q(p, "tommy"), "sad", W, W + 3); shake(L, `#${p}-ut`, W, 7); wriggle(L, p, W + 1.6);
  const show = (at) => [0, 1].forEach((i) => { from(L, `#${p}-cd${i}`, `opacity: 0, x: ${-170 - i * 134}, y: 160, scale: 0.2, rotation: -40, transformOrigin: "50% 50%"`, `opacity: 1, x: 0, y: 0, scale: 1, rotation: 0, duration: 0.8, ease: "back.out(1.5)"`, at + i * 0.8); });
  show(W + 4.6); act(L, p, t, [["tommy", W + 4.4, "present"]]); open(L, p, "kr", W + 6.1, 3.4); pillIn(L, `#${p}-pill`, W + 5.6);
  again(t, W + 8.5, 6, (s) => {
    wriggle(L, p, s); [0, 1].forEach((i) => hop(L, `#${p}-cd${i}`, s + 1.4 + i * 0.5, 22, 1)); open(L, p, "kr", s + 1.9, 3);
    from(L, `#${p}-fe`, "y: 0, rotation: 0", `y: -26, rotation: 12, duration: 0.5, yoyo: true, repeat: 1, ease: "sine.inOut"`, s + 0.6);
    act(L, p, t, [["tommy", s, "teach"], ["tommy", s + 3, "magic"], ["chris", s, "think"], ["chris", s + 3, "point"], ["jessica", s, "ready"], ["jessica", s + 3, "think"], ["ryan", s, "boast"], ["ryan", s + 3, "oops"], ["dan", s, "yawn"], ["dan", s + 3, "stretch"]]);
  });
  return { svg, lines: L.join("\n") };
}

function callScene(p, t) {
  const { L, g } = start(t);
  const X = 866, Y = 92, S = 140;
  const svg = shell(p, `${stage(p)}<g id="${p}-bd">${paper(p, `<path d="M${X + 20} ${Y + S} L${X - 8} 505 M${X + S - 20} ${Y + S} L${X + S + 8} 505" stroke="${DARKWOOD}" stroke-width="12"/><rect x="${X - 14}" y="${Y - 14}" width="${S + 28}" height="${S + 28}" rx="14" fill="${WOOD}"/>${square(X, Y, S)}`)}
      <rect id="${p}-hole" x="${X + 50}" y="${Y + 20}" width="78" height="100" rx="10" fill="none" stroke="${PURPLE}" stroke-width="5" stroke-dasharray="10 9" opacity="0"/><g id="${p}-kou">${kai(`${p}-kk`, "口", X, Y, S, { color: PINK })}</g>${ring(p, "kr", X + S / 2, Y + S / 2, GOLD, 9)}</g>
    ${line(p, AT)}${uncle(p, 672, 346)}${front(p)}<g id="${p}-fe" opacity="0">${feather(`${p}-fef`, 584, 488, 76, "#2f8f3a", 1)}</g>${ring(p, "fr", 614, 484, GOLD, 8)}
    ${[["c", 132, 372], ["d", 470, 372]].map(([k, x, y]) => [0, 1, 2].map((i) => ring(p, `w${k}${i}`, x, y, ["#ffffff", GOLD, "#ffb7cf"][i], 9)).join("")).join("")}
    ${[0, 1, 2, 3].map((i) => `<g id="${p}-cr${i}" opacity="0">${words([170, 190, 510, 530][i], [330, 290, 320, 280][i], [30, 36, 42, 50][i], "波波！", ["#ffffff", "#ffe27a"][i % 2])}</g>`).join("")}
    ${b(p, "s1", 76, 164, 230, 140, "你喺邊呀？")}${b(p, "s2", 350, 164, 250, 474, "快啲出嚟呀！")}${b(p, "s3", 256, 164, 240, 364, "跌咗條羽毛！")}${b(p, "s4", 170, 164, 180, 250, "奇怪喎。")}${b(p, "s5", 76, 164, 220, 140, "佢肚餓喇！")}
    ${pill(p, `${p}-pill`, 936, 296, "口字旁", "#e0577f", 32)}`);
  drawOn(L, p, t); alive(L, p, t); theatre(L, p, t);
  again(t, t.at + 0.6, 1.6, (s) => { if (s < g - 0.6) { from(L, `#${p}-kou`, `scale: 1, transformOrigin: "50% 50%"`, `scale: 1.16, duration: 0.3, yoyo: true, repeat: 1, ease: "sine.inOut"`, s); open(L, p, "kr", s, 1.9); } });
  const shout = (k, at, big) => { [0, 1, 2].forEach((i) => open(L, p, `w${k}${i}`, at + i * 0.22, big, 0.9)); (k === "c" ? [0, 1] : [2, 3]).forEach((i, n) => { from(L, `#${p}-cr${i}`, `opacity: 0, x: 0, y: 0, scale: 0.4, transformOrigin: "0% 50%"`, `opacity: 1, x: 130, y: -24, scale: 1, duration: 0.5, ease: "power2.out"`, at + n * 0.7); to(L, `#${p}-cr${i}`, `opacity: 0, x: 300, duration: 0.5, ease: "power1.in"`, at + n * 0.7 + 0.5); }); };
  const T = beats([9, 15, 13, 17, 20]).map((x) => g + x), W = T[4] + 5;
  act(L, p, t, [["chris", T[0], "cheer"], ["dan", T[1], "stretch"], ["ryan", T[2], "oops"], ["jessica", T[3], "think"], ["chris", T[4], "point"], ["tommy", T[3], "present"], ["tommy", W, "teach"], ["chris", T[1], "look"]]);
  shout("c", T[0] + 0.1, 2.6); say(L, p, "s1", T[0] + 1.2, T[1]); hop(L, q(p, "chris"), T[0], 18, 2);
  shout("d", T[1] + 1.1, 4.2); hop(L, q(p, "dan"), T[1] + 1, 26, 3); say(L, p, "s2", T[1] + 1.9, T[2]); from(L, `#${p}-ut`, "x: 0", `x: 6, duration: 0.06, yoyo: true, repeat: 9`, T[1] + 1.4); wriggle(L, p, T[1] + 1.5, 7);
  // a feather comes down out of the hat
  const drop = (at) => { set(L, `#${p}-fe`, "opacity: 1, x: 66, y: -330, rotation: -50", at); to(L, `#${p}-fe`, `y: 0, duration: 1.8, ease: "sine.in"`, at); to(L, `#${p}-fe`, `x: 20, rotation: 30, duration: 0.6, ease: "sine.inOut"`, at); to(L, `#${p}-fe`, `x: 60, rotation: -24, duration: 0.6, ease: "sine.inOut"`, at + 0.6); to(L, `#${p}-fe`, `x: 0, rotation: 0, duration: 0.6, ease: "sine.inOut"`, at + 1.2); open(L, p, "fr", at + 1.8, 1.8); };
  emote(L, q(p, "ryan"), "q", T[2], T[2] + 1.4); drop(T[2] + 0.9); wriggle(L, p, T[2] + 0.5); say(L, p, "s3", T[2] + 1.7, T[3]);
  emote(L, q(p, "jessica"), "q", T[3] + 0.4, T[4]); open(L, p, "fr", T[3] + 0.6, 2); say(L, p, "s4", T[3] + 2.4, T[4]);
  emote(L, q(p, "chris"), "wow", T[4], T[4] + 2); hop(L, q(p, "chris"), T[4], 26, 1); say(L, p, "s5", T[4] + 1, W + 0.5);
  // 口 draws in to the left of the square and leaves room for another part
  const aside = (at) => { to(L, `#${p}-kou`, `x: -42, y: -8, scale: 0.5, transformOrigin: "50% 50%", duration: 0.8, ease: "power2.inOut"`, at); appear(L, `#${p}-hole`, at + 0.7); open(L, p, "kr", at + 0.8, 2.4); };
  aside(W + 2); pillIn(L, `#${p}-pill`, W + 3.4);
  again(t, W + 7, 6.5, (s) => {
    fade(L, `#${p}-hole`, s, 0); to(L, `#${p}-kou`, `x: 0, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.6)"`, s + 0.1); aside(s + 1.6); wriggle(L, p, s + 3.2); drop(s + 3.4);
    act(L, p, t, [["tommy", s, "teach"], ["tommy", s + 3.4, "present"], ["chris", s, "look"], ["chris", s + 3, "point"], ["jessica", s, "ready"], ["jessica", s + 3.4, "think"], ["ryan", s, "boast"], ["ryan", s + 3.4, "oops"], ["dan", s, "rest"], ["dan", s + 3, "stretch"]]); shout("d", s + 3, 3.4);
  });
  return { svg, lines: L.join("\n") };
}

function snackScene(p, t) {
  const { L, g } = start(t);
  const B = 668, H = 346, U = 916, HX = U - H * 0.05, HY = 512 - H * 0.95; // the top of the hat
  const trail = Array.from({ length: 10 }, (_, i) => [B + 70 + i * 32, 484 + (i % 3) * 9, i * 47]);
  const eyes = [["chris", AT[0], 510 - 214 * 0.69, 0.84, SKINS[0]], ["jessica", AT[1], 510 - 214 * 0.71, 0.84, SKINS[0]], ["ryan", AT[2], 510 - 214 * 0.7, 0.84, "#f0b080"], ["dan", AT[3], 510 - 214 * 0.73, 0.84, SKINS[0]], ["tommy", U - H * 0.075, 512 - H * 0.72, 1.3, SKINS[0]]];
  const svg = shell(p, `${stage(p)}${table(p, B, 382, 92)}${plate(p, B - 32, 378)}${glass(`${p}-gl`, B + 46, 378, 0.95)}
    <g transform="translate(-236 0)"><g id="${p}-sign">${paper(p, `<path d="M1012 40 V74 M1062 40 V74" stroke="#4b3a63" stroke-width="5"/><path d="M972 74 H1072 L1096 100 L1072 126 H972Z" fill="#fff3d6"/>`)}${words(1030, 112, 32, "後台", "#7a4322")}</g></g>
    ${line(p, AT)}${uncle(p, U, H)}${front(p)}
    ${eyes.map(([w, x, y, s, c]) => shade(`${p}-ey-${w}`, x, y, s, c)).join("")}${trail.map(([x, y, r], i) => shell2(`${p}-sh${i}`, x, y, r, 0)).join("")}${bobo(p, B, 378, 0.96, 0)}
    ${[[176, 260], [290, 236], [410, 262], [520, 240], [770, 200]].map(([x, y], i) => note(`${p}-nt${i}`, x, y, 1, NOTES[i], i % 2 === 1)).join("")}${bits(p, "nb", B - 32, 360, 10, { size: 8 })}
    ${b(p, "s1", 110, 164, 250, 250, "我哋唱歌啦！")}${b(p, "s2", 350, 164, 240, 474, "唔好偷睇呀！")}${b(p, "s3", 236, 164, 250, 364, "瓜子食晒喇！")}${b(p, "s4", 76, 164, 280, 140, "波波出過嚟呀！")}${b(p, "s5", 350, 164, 250, 474, "去到後台喎！")}
    ${pill(p, `${p}-pill`, 540, 112, "唱，吃，喝", "#e0577f", 34)}`);
  drawOn(L, p, t); alive(L, p, t); theatre(L, p, t);
  from(L, `#${p}-sign`, `rotation: -4, svgOrigin: "1030 40"`, `rotation: 4, duration: 1.2, yoyo: true, repeat: ${2 * Math.max(1, Math.floor((t.leave - t.at) / 2.4)) - 1}, ease: "sine.inOut"`, t.at); wriggle(L, p, t.at + 0.3);
  const T = beats([17, 15, 19, 11, 14, 17]).map((x) => g + x), W = T[5] + 4.3, N = T[2] - 0.5;
  act(L, p, t, [["jessica", T[0], "show"], ["dan", T[1], "stretch"], ["chris", T[1] + 1, "cheer"], ["ryan", T[1] + 1, "approve"], ["tommy", T[1], "present"], ["ryan", T[3] + 0.9, "oops"], ["chris", T[4], "point"], ["jessica", T[3], "think"], ["dan", T[5], "stretch"], ["tommy", W, "teach"]]);
  hop(L, q(p, "jessica"), T[0], 20, 2); sing(L, p, 2, T[0] + 0.5, 2); say(L, p, "s1", T[0] + 2, T[1]); say(L, p, "s2", T[1] + 1.9, T[2] + 0.2);
  const cover = (at, on) => eyes.forEach(([w], i) => (on ? from(L, `#${p}-ey-${w}`, "opacity: 0, y: 60", `opacity: 1, y: 0, duration: 0.35, ease: "back.out(1.5)"`, at + i * 0.07) : to(L, `#${p}-ey-${w}`, "opacity: 0, y: 60, duration: 0.25", at + i * 0.05)));
  // 波波 slips out of the hat, eats every seed, has a drink, and slips back in
  const bite = (i) => to(L, `#${p}-sd${i}`, "opacity: 0, duration: 0.05", N + 1.7 + i * 0.2), fly = (at, x, y, d, e = "sine.inOut") => to(L, `#${p}-fly`, `x: ${r2((x - B) / 0.96)}, y: ${r2((y - 378) / 0.96)}, duration: ${d}, ease: "${e}"`, at);
  cover(T[1] + 1.2, true); sing(L, p, 5, T[2], 3);
  set(L, `#${p}-tail`, "opacity: 0", N + 0.1); set(L, `#${p}-fly`, `x: ${r2((HX - B) / 0.96)}, y: ${r2((HY + 40 - 378) / 0.96)}, scale: 0.5, transformOrigin: "50% 100%"`, N); set(L, `#${p}-fly`, "opacity: 1", N + 0.1); fly(N + 0.1, HX, HY - 20, 0.3, "power2.out"); to(L, `#${p}-fly`, "scale: 1, duration: 0.3", N + 0.1);
  flap(L, p, N + 0.3, 19, -50); fly(N + 0.5, B + 8, 376, 0.9); from(L, `#${p}-bobo`, `rotation: 0, transformOrigin: "50% 100%"`, `rotation: -32, duration: 0.1, yoyo: true, repeat: 17, ease: "sine.inOut"`, N + 1.6);
  PILE.forEach((_, i) => bite(8 - i)); fling(L, p, "nb", N + 2.4, 10, 60, 0.7);
  to(L, `#${p}-bobo`, `scaleX: -1, transformOrigin: "50% 50%", duration: 0.12`, N + 3.5); to(L, `#${p}-glw`, `y: 27, duration: 0.8, ease: "none"`, N + 3.7);
  flap(L, p, N + 4.6, 11, -50); fly(N + 4.6, HX, HY - 30, 0.9); to(L, `#${p}-fly`, "scale: 0.5, duration: 0.25", N + 5.5); fly(N + 5.5, HX, HY + 50, 0.25, "power1.in"); set(L, `#${p}-fly`, "opacity: 0", N + 5.75); set(L, `#${p}-tail`, "opacity: 1", N + 5.7); wriggle(L, p, N + 5.8, 3);
  trail.forEach((_, i) => { set(L, `#${p}-sh${i}`, "opacity: 1", N + 4.7 + i * 0.09); from(L, `#${p}-sh${i}`, "y: -110", `y: 0, duration: 0.45, ease: "bounce.out"`, N + 4.7 + i * 0.09); });
  const R = Math.max(T[3] + 0.8, N + 5.9);
  cover(R, false); hop(L, q(p, "ryan"), R + 0.2, 26, 2); emote(L, q(p, "ryan"), "wow", R + 0.2, T[4] + 0.5); say(L, p, "s3", T[3] + 1.6, T[4] + 0.1);
  from(L, `#${p}-gl`, "rotation: 0, transformOrigin: \"50% 100%\"", `rotation: 7, duration: 0.14, yoyo: true, repeat: 7, ease: "sine.inOut"`, T[4] + 0.3); say(L, p, "s4", T[4] + 1.7, T[5]);
  trail.forEach((_, i) => from(L, `#${p}-sh${i}`, "y: 0", `y: -18, duration: 0.18, yoyo: true, repeat: 1, ease: "power2.out"`, T[5] + 1 + i * 0.13)); say(L, p, "s5", T[5] + 2.2, W + 0.4); wriggle(L, p, W + 1.5); pillIn(L, `#${p}-pill`, W + 1.5);
  again(t, W + 5, 5.5, (s) => {
    wriggle(L, p, s); trail.forEach((_, i) => from(L, `#${p}-sh${i}`, "y: 0", `y: -14, duration: 0.16, yoyo: true, repeat: 1, ease: "power2.out"`, s + 0.8 + i * 0.12)); sing(L, p, 5, s + 2.4, 1);
    act(L, p, t, [["tommy", s, "present"], ["tommy", s + 2.6, "teach"], ["jessica", s, "think"], ["jessica", s + 2.4, "show"], ["chris", s, "look"], ["chris", s + 2.4, "cheer"], ["ryan", s, "boast"], ["ryan", s + 2.4, "approve"], ["dan", s, "yawn"], ["dan", s + 2.4, "stretch"]]);
  });
  return { svg, lines: L.join("\n") };
}

// A box with a lid that swings up; `inside` rises out of it. Its foot is at (x, 502).
const crate = (p, k, x, fill, dark, inside) => `<defs><clipPath id="${p}-bx${k}c"><rect x="${x - 120}" y="60" width="240" height="342"/></clipPath></defs><g clip-path="url(#${p}-bx${k}c)"><g id="${p}-in${k}">${inside}</g></g><g id="${p}-bx${k}">${paper(p, `<rect x="${x - 56}" y="400" width="112" height="102" rx="8" fill="${fill}"/><rect x="${x - 56}" y="400" width="112" height="16" fill="${dark}"/>`)}<path d="${STAR5(x, 458, 24)}" fill="#fff6c8"/></g><g id="${p}-ld${k}">${paper(p, `<rect x="${x - 62}" y="380" width="124" height="24" rx="8" fill="${dark}"/>`)}</g>`;
const bunny = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-20 -52 Q-34 -112 -18 -116 Q-4 -112 -8 -54Z M20 -52 Q34 -112 18 -116 Q4 -112 8 -54Z" fill="#ffffff"/><path d="M-18 -62 Q-24 -102 -17 -104 Q-10 -100 -12 -62Z M18 -62 Q24 -102 17 -104 Q10 -100 12 -62Z" fill="#ffc4d6"/><ellipse cx="0" cy="22" rx="36" ry="40" fill="#ffffff"/><circle cx="0" cy="-30" r="32" fill="#ffffff"/><circle cx="-12" cy="-34" r="4.5" fill="${INK}"/><circle cx="12" cy="-34" r="4.5" fill="${INK}"/><path d="M-5 -23 h10 l-5 6Z" fill="#ff8fb3"/><path d="M0 -17 q-7 8 -12 2 M0 -17 q7 8 12 2" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`;
const bloom = (x, y, s, fill) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 V70" stroke="#4e9f4b" stroke-width="7"/>${[0, 72, 144, 216, 288].map((r) => `<ellipse transform="rotate(${r})" cx="0" cy="-17" rx="12" ry="17" fill="${fill}"/>`).join("")}<circle r="10" fill="${GOLD}"/></g>`;
function boxesScene(p, t) {
  const { L, g } = start(t);
  const BX = [448, 584, 720], H = 322, U = 872, SX = U - H * 0.16, SY = 512 - H * 0.58;
  const svg = shell(p, `<g id="${p}-bg"><rect x="-60" y="-60" width="1220" height="660" fill="#6d5a86"/>${Array.from({ length: 9 }, (_, r) => Array.from({ length: 13 }, (_, c) => `<rect x="${-50 + c * 96 - (r % 2) * 48}" y="${-46 + r * 50}" width="90" height="44" rx="5" fill="${["#7d6998", "#85709f", "#766392"][(r * 5 + c * 3) % 3]}"/>`).join("")).join("")}
      <path d="M-60 404 H1160 V600 H-60Z" fill="#b5804c"/><path d="M-60 404 H1160 V416 H-60Z" fill="#8a5a34"/><path d="M160 -60 V120 M166 120 q-10 20 0 34 M1040 -60 V60" stroke="#e9d2a2" stroke-width="7" fill="none"/><rect x="-60" y="-60" width="1220" height="660" filter="url(#${p}-pageGrain)"/></g>
    <g id="${p}-lamp"><path d="M584 -40 V34" stroke="#3a3f58" stroke-width="6"/><path d="M544 70 Q548 32 584 32 Q620 32 624 70Z" fill="#f0c14b"/><circle cx="584" cy="74" r="13" fill="#fff8d8"/><path d="M548 74 H620 L760 500 H408Z" fill="#fff6c8" opacity="0.2"/></g>
    ${crate(p, 0, BX[0], "#e0577f", "#b93f63", bunny(BX[0], 362))}
    ${crate(p, 1, BX[1], "#54ADF4", "#2f7fc4", ["#ffb03a", "#ff8fb3", "#7ddc7a", "#b79bff", "#ffe27a"].map((c, i) => `<path id="${p}-sc${i}" d="M${BX[1] - 34 + i * 17} 470 Q${BX[1] - 70 + i * 34} 380 ${BX[1] - 50 + i * 24} 300 Q${BX[1] - 84 + i * 42} 262 ${BX[1] - 62 + i * 31} ${226 + (i % 2) * 22}" stroke="${c}" stroke-width="20" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join(""))}
    ${crate(p, 2, BX[2], "#F9B545", "#c98420", [[-34, 320, 1.1, "#ff6f7d"], [0, 292, 1.3, "#7cc8ff"], [34, 322, 1.1, "#ffb7cf"]].map(([a, y, s, c]) => bloom(BX[2] + a, y, s, c)).join(""))}
    ${BX.map((x, k) => `${ring(p, `or${k}`, x, 370, "#ffffff", 10)}${bits(p, `os${k}`, x, 370, 12, { size: 11 })}`).join("")}
    ${who(p, "chris", 84, 510, 208, false, 1)}${who(p, "dan", 194, 510, 206, false, 1)}${who(p, "ryan", 304, 510, 208)}${who(p, "jessica", 1038, 510, 208)}${uncle(p, U, H)}
    ${[[-22, 10, 20], [-2, -2, 100], [18, 2, 60], [36, -4, 150]].map(([a, c, r], i) => shell2(`${p}-ss${i}`, SX + a, SY + c, r)).join("")}${[[792, 500, 20], [820, 512, 80], [850, 502, 130], [906, 508, 50]].map(([x, y, r], i) => shell2(`${p}-sf${i}`, x, y, r)).join("")}${ring(p, "sr", SX, SY + 5, GOLD, 8)}
    <g id="${p}-th" opacity="0">${paper(p, `<path d="M70 92 Q72 54 116 60 Q140 30 184 46 Q226 24 252 54 Q304 48 306 92 Q330 128 296 156 Q288 190 240 184 Q210 206 172 190 Q124 204 104 176 Q52 172 60 132 Q48 108 70 92Z" fill="#ffffff"/><circle cx="118" cy="220" r="14" fill="#ffffff"/><circle cx="102" cy="250" r="9" fill="#ffffff"/>`)}${clapper(`${p}-tc`, 128, 160, 0.62, 0)}${bobo(p, 238, 168, 0.9)}</g>
    ${b(p, "s1", 210, 164, 200, 308, "係隻白兔！")}${b(p, "s2", 100, 164, 220, 198, "好多絲巾！")}${b(p, "s3", 200, 164, 250, 308, "波波唔喺度！")}${b(p, "s4", 818, 72, 262, 1030, "膊頭有瓜子殼？", 31)}
    ${pill(p, `${p}-pill`, 600, 128, "仲未有人拍手！", "#e0577f", 34)}`);
  drawOn(L, p, t); alive(L, p, t); loop(L, `#${p}-lamp`, `rotation: -4, svgOrigin: "584 -40"`, "rotation: 4", t.at, t, 1.9);
  BX.forEach((_, k) => set(L, `#${p}-in${k}`, "y: 190", t.at)); wriggle(L, p, t.at + 0.4);
  again(t, t.at + 0.5, 1.5, (s, k) => { if (s < g - 0.4) from(L, `#${p}-bx${k % 3}, #${p}-ld${k % 3}`, "x: 0", "x: 7, duration: 0.07, yoyo: true, repeat: 7", s); });
  const lift = (k, at) => { to(L, `#${p}-ld${k}`, `rotation: -112, svgOrigin: "${BX[k] - 60} 400", duration: 0.45, ease: "back.out(1.4)"`, at); to(L, `#${p}-in${k}`, `y: 0, duration: 0.6, ease: "back.out(1.7)"`, at + 0.15); open(L, p, `or${k}`, at + 0.15, 2.8); fling(L, p, `os${k}`, at + 0.15, 12, 130); };
  const T = beats([14, 11, 20, 18, 22]).map((x) => g + x), W = T[4] + 5.4;
  act(L, p, t, [["ryan", T[0], "rush"], ["ryan", T[0] + 1.6, "approve"], ["dan", T[1], "stretch"], ["ryan", T[2], "oops"], ["jessica", T[3], "think"], ["chris", T[3], "think"], ["chris", T[4], "point"], ["tommy", T[3], "present"], ["tommy", W, "teach"], ["jessica", T[4], "show"]]);
  lift(0, T[0] + 1); hop(L, `#${p}-in0`, T[0] + 2, 20, 2); say(L, p, "s1", T[0] + 1.9, T[1]); lift(1, T[1] + 0.9); [0, 1, 2, 3, 4].forEach((i) => loop(L, `#${p}-sc${i}`, `rotation: -5, transformOrigin: "50% 100%"`, "rotation: 5", T[1] + 1.5 + i * 0.1, t, 0.9)); hop(L, q(p, "dan"), T[1], 22, 2); say(L, p, "s2", T[1] + 1.4, T[2]);
  lift(2, T[2] + 0.9); say(L, p, "s3", T[2] + 3, T[3]); emote(L, q(p, "ryan"), "sad", T[2] + 2.8, T[3]);
  [0, 1.1, 2.2].forEach((d) => open(L, p, "sr", T[3] + 0.8 + d, 1.3)); [0, 1, 2, 3].forEach((i) => from(L, `#${p}-ss${i}`, "y: 0", `y: -12, duration: 0.16, yoyo: true, repeat: 3, ease: "sine.inOut"`, T[3] + 1 + i * 0.07)); say(L, p, "s4", T[3] + 1.6, T[4]); emote(L, q(p, "jessica"), "q", T[3], T[4]); wriggle(L, p, T[3] + 2);
  pop(L, `#${p}-th`, T[4] + 0.9); hop(L, q(p, "chris"), T[4], 26, 2); const think = (at) => { clapping(L, `${p}-tc`, at, 6, 0.15); bow(L, p, at + 1.2); flap(L, p, at + 0.4, 5); }; think(T[4] + 2);
  emote(L, q(p, "tommy"), "wow", W, W + 2.4); hop(L, `#${p}-ut`, W, 18, 1); pillIn(L, `#${p}-pill`, W + 2.4);
  again(t, W + 5.5, 6, (s) => {
    think(s); hop(L, `#${p}-in0`, s + 1, 20, 2); wriggle(L, p, s + 2.6); BX.forEach((_, k) => fling(L, p, `os${k}`, s + 2 + k * 0.4, 12, 110)); open(L, p, "sr", s + 3.4, 1.3);
    act(L, p, t, [["tommy", s, "present"], ["tommy", s + 3, "teach"], ["chris", s, "cheer"], ["chris", s + 3, "point"], ["jessica", s, "ready"], ["jessica", s + 3, "show"], ["ryan", s, "boast"], ["ryan", s + 3, "approve"], ["dan", s, "rest"], ["dan", s + 3, "stretch"]]);
  });
  return { svg, lines: L.join("\n") };
}

const WIDE = [986, 138, 268, 858]; // Chris, Jessica, Ryan, Dan, on both sides of Uncle Tommy
function backScene(p, t) {
  const { L, g } = start(t);
  const H = 326, U = 568, HY = -H * 0.95;
  const svg = shell(p, `${stage(p)}<g id="${p}-rays" opacity="0">${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} 552 170)" d="M552 170 L518 -300 H586Z" fill="#fff0a8"/>`).join("")}</g>
    ${line(p, WIDE, 212)}${uncle(p, U, H, { behind: `${bobo(p, -H * 0.05, HY + 8, 0.98)}` })}${puff(p, "pf", 552, 170)}${front(p)}${frontRow(p)}
    ${b(p, "s1", 74, 164, 260, 142, "頂帽度有聲！")}${b(p, "s2", 180, 164, 270, 272, "頂帽郁緊呀！")}${b(p, "s3", 720, 164, 220, 862, "出嚟喇！")}${b(p, "s4", 800, 164, 260, 990, "匿喺頂帽度！")}
    ${wash(p, "wash", "#fffbe0")}${pill(p, `${p}-pill`, 300, 112, "肯問，肯找", "#e0577f", 36)}`);
  drawOn(L, p, t); alive(L, p, t); theatre(L, p, t);
  const T = beats([18, 13, 16, 20]).map((x) => g + x), O = T[2] - 0.1, W = T[3] + 5;
  set(L, `#${p}-fly`, `y: 96, opacity: 0`, t.at);
  // the front row claps from the word go, faster when the hat begins to shake
  for (let s = t.at + Math.min(2.6, (g - t.at) * 0.55), k = 0; s < T[1] && k < 12; s += 2.2, k++) rowClaps(L, p, s, 5); rowClaps(L, p, T[1] + 0.2, 7); rowClaps(L, p, O, 9);
  act(L, p, t, [["dan", g, "clap"], ["ryan", g, "approve"], ["jessica", T[0], "think"], ["chris", g, "look"], ["tommy", g, "present"], ["ryan", T[1], "oops"], ["jessica", T[1], "show"], ["dan", T[2], "stretch"], ["chris", T[3], "point"], ["tommy", O, "magic"], ["ryan", O + 0.5, "approve"], ["tommy", W, "teach"], ["chris", W, "cheer"]]);
  wriggle(L, p, T[0] + 0.4, 6); wriggle(L, p, T[0] + 2.4, 6); emote(L, q(p, "jessica"), "wow", T[0], T[1]); say(L, p, "s1", T[0] + 1.6, T[1]);
  from(L, `#${p}-ut`, "x: 0", "x: 7, duration: 0.06, yoyo: true, repeat: 39", T[1] + 0.4); wriggle(L, p, T[1] + 0.2, 13); hop(L, q(p, "ryan"), T[1], 22, 2); say(L, p, "s2", T[1] + 0.5, T[2]);
  // here he is
  set(L, `#${p}-tail`, "opacity: 0", O); set(L, `#${p}-fly`, "opacity: 1", O); to(L, `#${p}-fly`, `y: 0, duration: 0.5, ease: "back.out(2)"`, O); poof(L, p, "pf", O, 260); light(L, p, O, "wash", 0.6); flap(L, p, O + 0.2, 11, -50);
  from(L, `#${p}-rays`, `opacity: 0, rotation: 0, svgOrigin: "552 170"`, "opacity: 0.45, duration: 0.4", O); to(L, `#${p}-rays`, `rotation: ${Math.round((t.leave - O) * 10)}, svgOrigin: "552 170", duration: ${r2(Math.max(1, t.leave - O))}, ease: "none"`, O);
  ["dan", "ryan", "jessica", "chris"].forEach((w, i) => hop(L, q(p, w), O + 0.3 + i * 0.12, 30, 3)); say(L, p, "s3", O + 0.4, T[3]); bow(L, p, O + 1.5); bow(L, p, O + 2.8);
  say(L, p, "s4", T[3] + 1.4, W); emote(L, q(p, "chris"), "love", T[3] + 2, W + 2); emote(L, q(p, "tommy"), "wow", T[3], T[3] + 2);
  const ride = (at) => { flap(L, p, at, 23, -50); [[-250, 30], [-120, -24], [150, -10], [290, 50], [0, 0]].forEach(([x, y], i) => to(L, `#${p}-fly`, `x: ${x}, y: ${y}, duration: 0.7, ease: "sine.inOut"`, at + i * 0.7)); };
  pillIn(L, `#${p}-pill`, W + 5); ride(W + 1);
  again(t, W + 7, 7, (s) => {
    rowClaps(L, p, s, 7); rowClaps(L, p, s + 3.6, 7); bow(L, p, s + 0.4); ride(s + 2); poof(L, p, "pf", s + 5.8, 220);
    act(L, p, t, [["tommy", s, "magic"], ["tommy", s + 3.4, "present"], ["chris", s, "look"], ["chris", s + 2, "cheer"], ["jessica", s, "ready"], ["jessica", s + 2, "show"], ["ryan", s, "boast"], ["ryan", s + 2, "approve"], ["dan", s, "stretch"], ["dan", s + 2, "clap"]]);
  });
  return { svg, lines: L.join("\n") };
}

const LINE6 = [..."他們拍手大叫"];
function encoreScene(p, t) {
  const { L, g } = start(t);
  const H = 330, U = 568, S = 104, X0 = 568 - (6 * (S + 8) - 8) / 2;
  const T = beats([13, 16, 15, 15]).map((x) => g + x), R = T[3] + 3.6, W = R + 0.4;
  const svg = shell(p, `${stage(p)}<g id="${p}-rays" opacity="0">${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} 568 330)" d="M568 330 L530 -260 H606Z" fill="#fff0a8"/>`).join("")}</g>
    ${line(p, WIDE, 212)}<g id="${p}-gone">${uncle(p, U, H, { clue: false })}</g>${cloth(p, "cl", U, 514, 240, 344)}${puff(p, "pf", U, 330)}${front(p)}
    ${bobo(p, U, 178, 0.96)}${frontRow(p)}
    ${LINE6.map((c, i) => `<g id="${p}-l${i}" opacity="0">${paper(p, square(X0 + i * (S + 8), 62, S))}${kai(`${p}-lk${i}`, c, X0 + i * (S + 8), 62, S, { color: [PINK, PURPLE, BLUE][i % 3] })}</g>`).join("")}
    ${b(p, "s1", 200, 164, 220, 272, "唔見咗喇！")}${b(p, "s2", 690, 164, 270, 862, "擺碟瓜子先？")}${b(p, "s3", 74, 164, 310, 142, "今次我哋識做喇！")}${b(p, "s4", 820, 164, 240, 990, "一，二，三！")}
    ${wash(p, "wash", "#fffbe0")}${confetti(p, L, R, 34)}`);
  drawOn(L, p, t); alive(L, p, t); theatre(L, p, t);
  // 波波 takes off from the hat, comes back with the cloth and lets it fall over Uncle Tommy
  const D = Math.max(0.6, g - t.at), P = r2(Math.max(t.at + 0.5, g - 0.6)), C = r2(Math.min(P - 0.4, t.at + D * 0.62)), fly = (x, y, d, at, e = "sine.inOut") => to(L, `#${p}-fly`, `x: ${x}, y: ${y}, duration: ${r2(d)}, ease: "${e}"`, at);
  set(L, `#${p}-cl`, "y: -560, opacity: 0", t.at);
  if (C - t.at > 2.4) { flap(L, p, t.at + 0.4, 2 * Math.floor((C - t.at) / 0.3) - 1, -50); fly(330, 30, 1, t.at + 0.5); fly(-320, 20, C - t.at - 2, t.at + 1.5); fly(0, -50, 0.5, C - 0.5); }
  to(L, `#${p}-cl`, "opacity: 1, duration: 0.1", C - 0.1); to(L, `#${p}-cl`, `y: 0, duration: ${r2(Math.min(0.8, P - C))}, ease: "power1.in"`, C); if (P - C > 1.4) from(L, `#${p}-cl`, "x: 0", "x: 8, duration: 0.08, yoyo: true, repeat: 7", C + 0.8);
  poof(L, p, "pf", P, 260); light(L, p, P, "wash", 0.55); set(L, `#${p}-gone`, "opacity: 0", P + 0.05); to(L, `#${p}-cl`, `scaleY: 0.07, transformOrigin: "50% 100%", duration: 0.4, ease: "power2.in"`, P + 0.1); fly(0, 272, 0.9, P + 0.5, "bounce.out");
  act(L, p, t, [["ryan", T[0], "oops"], ["dan", T[1], "yawn"], ["jessica", T[2], "show"], ["chris", T[3], "cheer"], ["ryan", T[3], "approve"], ["dan", T[3], "clap"], ["tommy", R - 0.2, "magic"], ["chris", T[0], "look"], ["tommy", W + 3, "present"]]);
  hop(L, q(p, "ryan"), T[0], 26, 2); emote(L, q(p, "ryan"), "wow", T[0], T[1]); say(L, p, "s1", T[0] + 1.4, T[1]); flap(L, p, T[0] + 1, 9); say(L, p, "s2", T[1] + 1.4, T[2]); emote(L, q(p, "dan"), "q", T[1], T[2]);
  hop(L, q(p, "jessica"), T[2], 24, 2); say(L, p, "s3", T[2] + 0.6, T[3]); say(L, p, "s4", T[3] + 0.5, R - 0.2); bow(L, p, T[2] + 1);
  // one, two, three: they clap and shout, and he is back, with the line over his head
  rowClaps(L, p, T[3] + 1.8, 8); flap(L, p, R - 1, 13, -50); fly(312, 112, 0.8, R - 0.9); poof(L, p, "pf", R, 300); light(L, p, R, "wash", 0.7); set(L, `#${p}-gone`, "opacity: 1", R + 0.1); from(L, `#${p}-gone`, `scale: 0.3, svgOrigin: "568 512"`, `scale: 1, duration: 0.6, ease: "back.out(1.8)"`, R + 0.1); fade(L, `#${p}-cl`, R, 0, 0.15);
  from(L, `#${p}-rays`, `opacity: 0, rotation: 0, svgOrigin: "568 330"`, "opacity: 0.45, duration: 0.4", R); to(L, `#${p}-rays`, `rotation: ${Math.round(Math.max(1, t.leave - R) * 10)}, svgOrigin: "568 330", duration: ${r2(Math.max(1, t.leave - R))}, ease: "none"`, R);
  KIDS.forEach((w, i) => hop(L, q(p, w), R + 0.2 + i * 0.1, 30, 3)); LINE6.forEach((_, i) => { from(L, `#${p}-l${i}`, `opacity: 0, y: -170, rotation: ${i % 2 ? 24 : -24}, transformOrigin: "50% 50%"`, `opacity: 1, y: 0, rotation: 0, duration: 0.6, ease: "bounce.out"`, W + 0.9 + i * 0.34); }); emote(L, q(p, "jessica"), "love", W + 2, W + 6);
  again(t, W + 6, 6.5, (s) => {
    LINE6.forEach((_, i) => hop(L, `#${p}-l${i}`, s + i * 0.36, 20, 1)); rowClaps(L, p, s + 2.6, 8); poof(L, p, "pf", s + 2.8, 260); flap(L, p, s, 11, -50); fly(-316, 108, 1.6, s); flap(L, p, s + 3, 11, -50); fly(312, 112, 1.6, s + 3); KIDS.forEach((w, i) => hop(L, q(p, w), s + 2.8 + i * 0.12, 24, 2));
    act(L, p, t, [["tommy", s, "teach"], ["tommy", s + 2.6, "magic"], ["chris", s, "point"], ["chris", s + 2.6, "cheer"], ["jessica", s, "ready"], ["jessica", s + 2.6, "show"], ["ryan", s, "boast"], ["ryan", s + 2.6, "approve"], ["dan", s, "clap"], ["dan", s + 2.6, "stretch"]]);
  });
  return { svg, lines: L.join("\n") };
}

// ---- The warm-up, and "say a sentence" -----------------------------------------------------------------------------------------
function hello(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${stage(p)}${table(p, 520, 396, 62)}${bobo(p, 520, 390, 1)}${["jessica", "dan", "chris", "ryan"].map((w, i) => who(p, w, 664 + i * 112, 510, 208, true)).join("")}${uncle(p, 290, 352, { clue: false })}${front(p)}${bits(p, "hs", 330, 250, 16, { size: 13 })}
    ${b(p, "say", 384, 76, 430, 410, "你好！我係 Uncle Tommy！", 32)}${bubble(p, `${p}-say2`, 800, 196, 170, 64, 812, words(885, 239, 31, "早晨！"), "#E3F7F1")}`);
  drawOn(L, p, t); alive(L, p, t); theatre(L, p, t);
  from(L, `#${p}-cu0`, "x: 500", `x: 0, duration: ${r2(Math.max(0.4, Math.min(1.4, g - t.at)))}, ease: "power2.inOut"`, t.at); from(L, `#${p}-cu1`, "x: -500", `x: 0, duration: ${r2(Math.max(0.4, Math.min(1.4, g - t.at)))}, ease: "power2.inOut"`, t.at);
  const wave = (at) => { act(L, p, t, [["tommy", at, "present"], ["tommy", at + 3, "magic"]]); hop(L, `#${p}-ut`, at, 18, 2); fling(L, p, "hs", at, 16, 250, 1.1); flap(L, p, at + 0.6, 9, -45); bow(L, p, at + 2.2); [["jessica", "show"], ["dan", "stretch"], ["chris", "cheer"], ["ryan", "approve"]].forEach(([w, x], i) => { act(L, p, t, [[w, at + 1.5 + i * 0.2, x]]); hop(L, q(p, w), at + 1.5 + i * 0.2, 20, 1); }); };
  wave(g + 0.2); pop(L, `#${p}-say`, g + 0.3); pop(L, `#${p}-say2`, g + 1.7);
  again(t, g + 7, 6.5, (s) => { act(L, p, t, [["jessica", s - 1, "ready"], ["dan", s - 1, "rest"], ["chris", s - 1, "look"], ["ryan", s - 1, "boast"]]); wave(s); });
  return { svg, lines: L.join("\n") };
}
const SAID = [..."口唱吃打拍找"];
function saying(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${stage(p)}${who(p, "chris", 250, 510, 268, false, 1)}${uncle(p, 800, 340, { clue: false })}${bobo(p, 783, 190, 0.98)}${front(p)}
    ${bubble(p, `${p}-b`, 372, 84, 270, 190, 372, words(507, 260, 24, "用一個字講一句", PURPLE))}${SAID.map((c, i) => kai(`${p}-o${i}`, c, 442, 98, 130, { color: [PINK, PURPLE, BLUE][i % 3], hidden: true })).join("")}`);
  drawOn(L, p, t); alive(L, p, t, ["tommy", "chris"]); theatre(L, p, t); pop(L, `#${p}-b`, g + 0.1);
  again(t, g + 0.5, 1.4, (s, k) => { from(L, `#${p}-o${k % 6}`, `opacity: 0, y: 24`, "opacity: 1, y: 0, duration: 0.3", s); to(L, `#${p}-o${k % 6}`, "opacity: 0, y: -24, duration: 0.25", s + 1.15); }, 60);
  again(t, g + 0.2, 2.8, (s, k) => { act(L, p, t, [["chris", s, k % 2 ? "cheer" : "think"], ["tommy", s, k % 2 ? "teach" : "present"]]); flap(L, p, s + 0.4, 7); if (k % 2) bow(L, p, s + 1.4); }, 24);
  return { svg, lines: L.join("\n") };
}

// ---- The character cards --------------------------------------------------------------------------------------------------------
const up = (draw) => ({ props: (p) => `<g id="${p}-up" opacity="0">${draw(p)}</g>`, act: (L, p, at) => pop(L, `#${p}-up`, at), reset: (L, p, at) => fade(L, `#${p}-up`, at, 0, 0.3) });
// An open mouth, smiling.
const mouth = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-70 -18 Q0 -44 70 -18 Q60 58 0 60 Q-60 58 -70 -18Z" fill="#a3243b" stroke="#e0577f" stroke-width="13" stroke-linejoin="round"/><path d="M-54 -18 Q0 -36 54 -18 L48 0 Q0 -14 -48 0Z" fill="#ffffff"/><path d="M-34 42 Q0 14 34 42 Q0 60 -34 42Z" fill="#ff8fa0"/></g>`;
const TM = { actor: "tommy", busy: "teach", idle: "magic", done: "present" };
const kou = strokeCard("口", strokeFx({ rule: "豎，橫折，橫", color: PINK, speak: "開口講嘢！", ...TM, ...up((p) => mouth(728, 234, 0.72)) }));
const shou = strokeCard("手", strokeFx({ rule: "撇，橫，橫，彎鈎", color: BLUE, speak: "舉起小手！", ...TM, ...up(() => `<g transform="translate(724 262) scale(0.9)">${hand(SKINS[0], SLEEVES[1])}</g>`) }));

const JP = [["jessica", 0.2, "ready"], ["jessica", 2.7, "show"]], DP = [["dan", 0.2, "rest"], ["dan", 2.7, "stretch"]], RP = [["ryan", 0.2, "boast"], ["ryan", 2.7, "approve"]], CP = [["chris", 0.2, "think"], ["chris", 2.7, "point"]];
const beside = (ch, left, rest, rule, speak, poses, picture, act, tone) => joinCard(ch, rest, joinFx({ left, split: 3, rule, speak, poses, picture, act, ...(tone ? { tone } : {}) }));
const wen = joinCard("問", "口", joinFx({ left: "門", split: 8, rule: "門 + 口 = 問", speak: "我有嘢想問！", poses: [["jessica", 0.2, "ready"], ["jessica", 2.7, "think"]],
  picture: (p) => `${[[520, 226, 78, "#ff8fb3"], [708, 210, 92, "#7cc8ff"], [756, 300, 56, "#ffb03a"]].map(([x, y, s, c], i) => `<g id="${p}-v${i}">${words(x, y, s, "?", c)}</g>`).join("")}${who(p, "jessica", 616, 588, 256)}`,
  act: (L, p, at) => [0, 1, 2].forEach((i) => from(L, `#${p}-v${i}`, `y: 30, rotation: -16, scale: 0.4, transformOrigin: "50% 50%"`, `y: 0, rotation: 0, scale: 1, duration: 0.6, ease: "back.out(2.4)"`, at + i * 0.2)) }));
const jiao = beside("叫", "口", "兩筆", "口字旁 + 兩筆", "波波！", DP, (p) => `${[0, 1, 2].map((i) => `<path id="${p}-v${i}" d="M${672 + i * 26} ${300 - i * 22} q${24 + i * 8} ${26 + i * 22} 0 ${52 + i * 44}" stroke="${["#ffb03a", "#ff8fb3", "#7cc8ff"][i]}" stroke-width="11" stroke-linecap="round" fill="none"/>`).join("")}${who(p, "dan", 594, 588, 236, false, 1)}`,
  (L, p, at) => [0, 1, 2].forEach((i) => from(L, `#${p}-v${i}`, "opacity: 0, x: -24", `opacity: 1, x: 0, duration: 0.3, yoyo: true, repeat: 6, repeatDelay: 0.1`, at + i * 0.15)));
const chang = beside("唱", "口", "日 + 日", "口字旁 + 日 + 日", "啦啦啦！", JP, (p) => `${[[500, 236], [574, 196], [690, 200], [752, 244]].map(([x, y], i) => note(`${p}-v${i}`, x, y, 1.1, NOTES[i + 1] === "#b6f0a0" ? "#6cc06a" : ["#ffb03a", "#ff8fb3", "#54ADF4", "#8a6bd1"][i], i % 2 === 1)).join("")}${who(p, "jessica", 616, 588, 256)}`,
  (L, p, at) => [0, 1, 2, 3].forEach((i) => { from(L, `#${p}-v${i}`, "opacity: 0, y: 40", `opacity: 1, y: 0, duration: 0.4, ease: "back.out(2)"`, at + i * 0.2); from(L, `#${p}-v${i}`, "rotation: -10", `rotation: 10, duration: 0.3, yoyo: true, repeat: 7, ease: "sine.inOut"`, at + 0.5 + i * 0.2); }), (k) => (k < 7 ? AMBER : BLUE));
// A bowl of rice, its rim at (x, y); steam `<id>s<i>` and a pair of chopsticks.
const bowl = (p, id, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${[-26, 0, 26].map((a, i) => `<path id="${id}s${i}" d="M${a} -50 q-12 -16 0 -32 q12 -16 0 -32" stroke="#c9dbe8" stroke-width="8" fill="none" stroke-linecap="round" opacity="0"/>`).join("")}${paper(p, `<path d="M-58 0 Q-50 -42 0 -46 Q50 -42 58 0Z" fill="#ffffff"/><path d="M-70 -4 H70 Q66 56 26 64 H-26 Q-66 56 -70 -4Z" fill="#54ADF4"/><path d="M-26 64 H26 V74 H-26Z" fill="#2f7fc4"/>`)}<path d="M-66 14 Q0 30 66 14" stroke="#ffffff" stroke-width="5" fill="none"/>${[[-30, -18], [-8, -30], [14, -20], [32, -12], [-16, -12]].map(([a, c]) => `<ellipse cx="${a}" cy="${c}" rx="6" ry="3.6" fill="#e9eef2"/>`).join("")}<g id="${id}c"><path d="M14 -30 L96 -92 M28 -22 L108 -78" stroke="#a3243b" stroke-width="8" stroke-linecap="round"/></g></g>`;
const steam = (L, id, at, n = 3) => [0, 1, 2].forEach((i) => from(L, `#${id}s${i}`, "opacity: 0, y: 16", `opacity: 0.95, y: -12, duration: 0.7, yoyo: true, repeat: ${n}, ease: "sine.inOut"`, at + i * 0.2));
const dig = (L, id, at) => from(L, `#${id}c`, `rotation: 0, transformOrigin: "0% 100%"`, `rotation: -14, duration: 0.25, yoyo: true, repeat: 7, ease: "sine.inOut"`, at);
const chi = beside("吃", "口", "乞", "口字旁 + 乞 = 吃", "好香呀！", [["dan", 0.2, "rest"], ["dan", 2.7, "clap"]], (p) => `${bowl(p, `${p}-v`, 676, 262, 0.94)}${who(p, "dan", 586, 588, 236, false, 1)}`, (L, p, at) => { steam(L, `${p}-v`, at); dig(L, `${p}-v`, at + 0.3); });
const sip = (L, id, at, y = 44) => { to(L, `#${id}w`, `y: ${y}, duration: 1.6, ease: "none"`, at + 0.3); to(L, `#${id}w`, `y: 0, duration: 0.6, ease: "sine.inOut"`, at + 3.6); from(L, `#${id}`, `rotation: 0, transformOrigin: "50% 100%"`, `rotation: -12, duration: 0.3, yoyo: true, repeat: 1, repeatDelay: 1, ease: "sine.inOut"`, at + 0.2); };
const he = beside("喝", "口", "日，人", "口字旁，日，人", "水呀！", RP, (p) => `${glass(`${p}-v`, 716, 318, 1.9)}${who(p, "ryan", 580, 588, 246)}`, (L, p, at) => sip(L, `${p}-v`, at), (k) => (k < 7 ? AMBER : k === 9 || k === 10 ? "#3f9b4f" : BLUE));
const handSide = (ch, rest, ...a) => beside(ch, "扌", rest, `提手旁 + ${rest} = ${ch}`, ...a);
// A box that opens: lid `<id>l`, and a light `<id>g` that comes out.
const openBox = (p, id, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path id="${id}g" d="M-50 -74 L-96 -176 H96 L50 -74Z" fill="#fff0a8" opacity="0"/><g id="${id}">${paper(p, `<rect x="-56" y="-76" width="112" height="76" rx="8" fill="#e0577f"/>`)}<path d="${STAR5(0, -36, 22)}" fill="#fff6c8"/></g><g id="${id}l">${paper(p, `<rect x="-62" y="-96" width="124" height="24" rx="8" fill="#b93f63"/>`)}</g></g>`;
const unlid = (L, id, at, back = 3.2) => { to(L, `#${id}l`, `rotation: -100, transformOrigin: "0% 100%", duration: 0.5, ease: "back.out(1.5)"`, at); to(L, `#${id}g`, "opacity: 0.9, duration: 0.4", at + 0.2); to(L, `#${id}g`, "opacity: 0, duration: 0.3", at + back); to(L, `#${id}l`, `rotation: 0, duration: 0.3, ease: "power2.in"`, at + back); };
const da = handSide("打", "丁", "打開喇！", RP, (p) => `${openBox(p, `${p}-v`, 706, 330, 0.96)}${who(p, "ryan", 580, 588, 246)}`, (L, p, at) => unlid(L, `${p}-v`, at));
const pai = handSide("拍", "白", "啪啪啪！", [["dan", 0.2, "rest"], ["dan", 2.7, "clap"]], (p) => `${clapper(`${p}-v`, 690, 300, 1.05, 0)}${who(p, "dan", 560, 588, 236, false, 1)}`, (L, p, at) => clapping(L, `${p}-v`, at, 8));
const lens = (id, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}"><path d="M30 30 L76 76" stroke="${DARKWOOD}" stroke-width="17" stroke-linecap="round"/><circle r="42" fill="#e8f6ff" fill-opacity="0.55" stroke="${INK}" stroke-width="8"/><path d="M-24 -10 Q-18 -26 -4 -28" stroke="#ffffff" stroke-width="7" stroke-linecap="round" fill="none"/></g></g>`;
const zhao = handSide("找", "戈", "喺邊呢？", CP, (p) => `${feather(`${p}-ft`, 706, 330, 16, "#2f8f3a", 1.1)}${lens(`${p}-v`, 704, 286, 1.05)}${who(p, "chris", 572, 588, 256, false, 1)}`, (L, p, at) => { from(L, `#${p}-v`, "x: -60, y: -60", `x: 0, y: 0, duration: 1.1, ease: "power2.inOut"`, at); from(L, `#${p}-ft`, `scale: 1, transformOrigin: "50% 50%"`, `scale: 1.25, duration: 0.25, yoyo: true, repeat: 5, ease: "sine.inOut"`, at + 1.1); });

// ---- The words ----------------------------------------------------------------------------------------------------------------------
const pic = (p, sky, inner) => frame(p, "pic", 116, 276, 340, 284, sky, inner);
const JW = [["jessica", 0.2, "ready"], ["jessica", 1.8, "show"]], DW = [["dan", 0.2, "rest"], ["dan", 1.8, "stretch"]], RW = [["ryan", 0.2, "boast"], ["ryan", 1.8, "approve"]], CW = [["chris", 0.2, "think"], ["chris", 1.8, "point"]];
const girl = (p) => who(p, "jessica", 606, 590, 286), boy = (p) => who(p, "dan", 606, 590, 270, false, 1), ryan = (p) => who(p, "ryan", 606, 590, 276), chris = (p) => who(p, "chris", 606, 590, 284, false, 1);
const menkou = wordCard("門口", wordFx()({ mine: ["口"], color: PINK, poses: JW,
  picture: (p) => `${pic(p, "#fbe3c0", `<rect x="110" y="520" width="360" height="60" fill="#d79a5c"/><rect x="206" y="300" width="160" height="224" fill="#6b4226"/><rect x="218" y="312" width="136" height="212" fill="#bfe8fb"/><path d="M218 470 Q286 440 354 470 V524 H218Z" fill="#8bd06b"/><circle cx="326" cy="344" r="17" fill="${GOLD}"/><g id="${p}-door"><rect x="218" y="312" width="136" height="212" fill="#e0577f"/><rect x="236" y="332" width="100" height="74" rx="6" fill="#c94469"/><rect x="236" y="424" width="100" height="82" rx="6" fill="#c94469"/><circle cx="338" cy="420" r="8" fill="${GOLD}"/></g><path d="M196 536 H376 L392 556 H180Z" fill="#54ADF4"/>`)}${girl(p)}`,
  act: (L, p, at) => { to(L, `#${p}-door`, `scaleX: 0.16, svgOrigin: "218 418", duration: 0.7, ease: "power2.inOut"`, at); to(L, `#${p}-door`, `scaleX: 1, duration: 0.6, ease: "power2.inOut"`, at + 3.6); } }));
const mic = (id, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}"><path d="M-11 0 H11 L7 92 H-7Z" fill="#3a3f58"/><circle cy="-18" r="29" fill="#c9d3e0"/><path d="M-27 -22 H27 M-24 -6 H24 M-10 -44 V8 M10 -44 V8" stroke="#8b98ab" stroke-width="3"/><rect x="-18" y="6" width="36" height="12" rx="6" fill="${GOLD}"/></g></g>`;
const changge = wordCard("唱歌", wordFx()({ mine: ["唱"], color: AMBER, poses: DW,
  picture: (p) => `${pic(p, "#ffe3ee", `<path d="M100 520 H480 V600 H100Z" fill="#ffc4d6"/>${mic(`${p}-mc`, 288, 430, 1.25)}${[[172, 380], [226, 330], [352, 336], [404, 390]].map(([x, y], i) => note(`${p}-v${i}`, x, y, 1.05, ["#ffb03a", "#8a6bd1", "#54ADF4", "#e0577f"][i], i % 2 === 1)).join("")}`)}${boy(p)}`,
  act: (L, p, at) => { from(L, `#${p}-mc`, `rotation: -8, transformOrigin: "50% 100%"`, `rotation: 8, duration: 0.3, yoyo: true, repeat: 9, ease: "sine.inOut"`, at); [0, 1, 2, 3].forEach((i) => { from(L, `#${p}-v${i}`, "opacity: 0, y: 40", `opacity: 1, y: 0, duration: 0.4, ease: "back.out(2)"`, at + i * 0.22); to(L, `#${p}-v${i}`, `y: -16, duration: 0.3, yoyo: true, repeat: 5, ease: "sine.inOut"`, at + 0.5 + i * 0.22); }); } }));
const heshui = wordCard("喝水", wordFx(true)({ mine: ["喝"], color: BLUE, poses: RW,
  picture: (p) => `${pic(p, "#d8f0fb", `<path d="M100 500 H480 V600 H100Z" fill="#e87a5d"/><path d="M100 528 H480 M100 558 H480" stroke="#ffffff" stroke-width="5"/>${glass(`${p}-v`, 286, 540, 2.9)}`)}${ryan(p)}`, act: (L, p, at) => sip(L, `${p}-v`, at, 46) }));
const chifan = wordCard("吃飯", wordFx()({ mine: ["吃"], color: "#c9481f", poses: [["dan", 0.2, "rest"], ["dan", 1.8, "clap"]],
  picture: (p) => `${pic(p, "#fff0cf", `<path d="M100 490 H480 V600 H100Z" fill="#d79a5c"/>${bowl(p, `${p}-v`, 274, 446, 1.35)}`)}${boy(p)}`, act: (L, p, at) => { steam(L, `${p}-v`, at, 5); dig(L, `${p}-v`, at + 0.4); } }));
const dakai = wordCard("打開", wordFx()({ mine: ["打"], color: PINK, poses: CW,
  picture: (p) => `${pic(p, "#e7e0fb", `<path d="M100 510 H480 V600 H100Z" fill="#b97d47"/><path d="M286 500 Q350 462 428 478 V356 Q350 340 286 378Z" fill="#fff7e3" stroke="#d8c7a4" stroke-width="4"/><path d="M308 400 Q356 378 408 384 M308 428 Q356 406 408 412 M308 456 Q356 434 408 440" stroke="#c9b68e" stroke-width="5" fill="none"/><g id="${p}-pg"><path d="M286 500 Q350 462 428 478 V356 Q350 340 286 378Z" fill="#2f7fc4"/><path d="${STAR5(358, 412, 30)}" fill="${GOLD}"/></g><path id="${p}-lg" d="M286 378 L214 290 H360Z" fill="#fff0a8" opacity="0"/>`)}${chris(p)}`,
  act: (L, p, at) => { to(L, `#${p}-pg`, `scaleX: -1, svgOrigin: "286 440", duration: 0.9, ease: "power2.inOut"`, at); to(L, `#${p}-lg`, "opacity: 0.9, duration: 0.4", at + 0.7); to(L, `#${p}-lg`, "opacity: 0, duration: 0.3", at + 3.4); to(L, `#${p}-pg`, `scaleX: 1, duration: 0.7, ease: "power2.inOut"`, at + 3.6); } }));
const zhaodao = wordCard("找到", wordFx()({ mine: ["找"], color: BLUE, poses: [["jessica", 0.2, "think"], ["jessica", 2, "show"]],
  picture: (p) => `${pic(p, "#fff0cf", `<path d="M100 470 H480 V600 H100Z" fill="#d79a5c"/><g id="${p}-pc"><g transform="translate(286 486) rotate(-24)"><rect x="-76" y="-13" width="128" height="26" fill="${GOLD}"/><rect x="-96" y="-13" width="22" height="26" rx="6" fill="#ff8fb3"/><path d="M52 -13 L92 0 L52 13Z" fill="#f7d3b5"/><path d="M78 -5 L92 0 L78 5Z" fill="${INK}"/></g></g>${lens(`${p}-v`, 286, 470, 1.9)}`)}${girl(p)}`,
  act: (L, p, at) => { from(L, `#${p}-v`, "x: -70, y: -60", `x: 50, y: -70, duration: 0.7, ease: "sine.inOut"`, at); to(L, `#${p}-v`, `x: 0, y: 0, duration: 0.5, ease: "back.out(1.6)"`, at + 0.75); from(L, `#${p}-pc`, `scale: 1, transformOrigin: "50% 50%"`, `scale: 1.16, duration: 0.25, yoyo: true, repeat: 5, ease: "sine.inOut"`, at + 1.3); } }));
const dajiao = wordCard("大叫", wordFx()({ mine: ["叫"], color: "#c9481f", poses: [["dan", 0.2, "yawn"], ["dan", 1.8, "stretch"]],
  picture: (p) => `${pic(p, "#ffe9a8", `<g id="${p}-mo">${mouth(214, 430, 1.05)}</g>${[0, 1, 2].map((i) => `<path id="${p}-v${i}" d="M${318 + i * 40} ${390 - i * 24} q${26 + i * 8} ${40 + i * 24} 0 ${80 + i * 48}" stroke="${["#e0577f", "#8a6bd1", "#54ADF4"][i]}" stroke-width="15" stroke-linecap="round" fill="none"/>`).join("")}`)}${boy(p)}`,
  act: (L, p, at) => { from(L, `#${p}-mo`, `scale: 0.85, transformOrigin: "50% 50%"`, `scale: 1.12, duration: 0.25, yoyo: true, repeat: 9, ease: "sine.inOut"`, at); [0, 1, 2].forEach((i) => from(L, `#${p}-v${i}`, "opacity: 0, x: -30", `opacity: 1, x: 0, duration: 0.35, yoyo: true, repeat: 6, repeatDelay: 0.1`, at + i * 0.14)); } }));
const paishou = wordCard("拍手", wordFx()({ color: PURPLE, poses: JW,
  picture: (p) => `${pic(p, "#e7e0fb", `${ring(p, "pr", 286, 420, GOLD, 12)}${clapper(`${p}-v`, 290, 500, 1.5, 0)}${bits(p, "ps", 286, 400, 12, { size: 13 })}`)}${girl(p)}`,
  act: (L, p, at) => { clapping(L, `${p}-v`, at, 8, 0.18); [0, 1, 2].forEach((i) => open(L, p, "pr", at + 0.2 + i * 0.9, 2.4)); fling(L, p, "ps", at + 0.5, 12, 150); } }));

// ---- The quizzes --------------------------------------------------------------------------------------------------------------------------
const quizHe = layer(blankQuiz("他口渴，要", "水", ["吃", "喝", "唱"], { actor: "ryan", poses: ["boast", "rush"] }),
  (p, L, t) => { again(t, t.at + 0.4, 2.4, (at) => { from(L, `#${p}-gw`, `rotation: 0, transformOrigin: "50% 100%"`, `rotation: 9, duration: 0.16, yoyo: true, repeat: 7, ease: "sine.inOut"`, at); [0, 1, 2].forEach((i) => { from(L, `#${p}-dr${i}`, "opacity: 0, y: -50", "opacity: 1, y: 0, duration: 0.4", at + i * 0.3); to(L, `#${p}-dr${i}`, "opacity: 0, y: 40, duration: 0.35", at + 0.5 + i * 0.3); }); }, 24); return `${glass(`${p}-gw`, 300, 568, 2.3)}${[170, 430, 480].map((x, i) => `<path id="${p}-dr${i}" d="M${x} 420 q24 34 20 48 a20 20 0 0 1 -40 0 q-4 -14 20 -48Z" fill="#7cc8ff" opacity="0"/>`).join("")}`; });
const quizDa = layer(blankQuiz("他用手", "開箱子", ["拍", "找", "打"], { actor: "chris", poses: ["think", "look"] }),
  (p, L, t) => { again(t, t.at + 0.4, 2, (at) => { from(L, `#${p}-qb, #${p}-qbl`, "x: 0", "x: 9, duration: 0.07, yoyo: true, repeat: 9", at); from(L, `#${p}-qbl`, `rotation: 0, transformOrigin: "0% 100%"`, `rotation: -9, duration: 0.18, yoyo: true, repeat: 3, ease: "sine.inOut"`, at + 0.7); }, 28); return openBox(p, `${p}-qb`, 310, 566, 2); });
const quizPai = layer(blankQuiz("大家開心得", "手", ["拍", "打", "找"], { actor: "dan", poses: ["rest", "stretch"] }),
  (p, L, t) => [150, 290, 430].map((x, i) => { again(t, t.at + 0.3 + i * 0.2, 1.7, (at) => hop(L, `#${p}-hh${i}`, at, 30, 2), 30); return `<g id="${p}-hh${i}"><g transform="translate(${x} 540) scale(${i % 2 ? -1 : 1} 1) rotate(${[-8, 0, 8][i]})">${hand(SKINS[i], SLEEVES[i])}</g></g>`; }).join(""));

export const HANZI_P1_5_SCENES = {
  "p1-5-stage": stageScene, "p1-5-call": callScene, "p1-5-snack": snackScene, "p1-5-boxes": boxesScene, "p1-5-back": backScene, "p1-5-encore": encoreScene,
  "p1-5-s-kou": kou, "p1-5-s-shou": shou,
  "p1-5-j-wen": wen, "p1-5-j-jiao": jiao, "p1-5-j-chang": chang, "p1-5-j-chi": chi, "p1-5-j-he": he, "p1-5-j-da": da, "p1-5-j-pai": pai, "p1-5-j-zhao": zhao,
  "p1-5-w-menkou": menkou, "p1-5-w-changge": changge, "p1-5-w-heshui": heshui, "p1-5-w-chifan": chifan,
  "p1-5-w-dakai": dakai, "p1-5-w-zhaodao": zhaodao, "p1-5-w-dajiao": dajiao, "p1-5-w-paishou": paishou,
  "p1-5-q-he": quizHe, "p1-5-q-da": quizDa, "p1-5-q-pai": quizPai,
  "p1-5-a-hello": hello, "p1-5-a-say": saying,
  "icon-p1-kou": writeIcon("口", PINK), "icon-p1-shou": writeIcon("手", BLUE), "icon-p1-chang": joinIcon("唱", 3), "icon-p1-pai": joinIcon("拍", 3),
};
