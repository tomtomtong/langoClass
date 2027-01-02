import { pose } from "./story-poses.js";
import { KIT, PINK, BLUE, who, kai, kaiPen, writeKai, wipeKai, strokeCount, square, strokeCard, joinCard, wordCard, blankQuiz } from "./hanzi-kai.js";
import { helloFrom, saySentence, writeIcon, joinIcon } from "./hanzi-p1.js";
import {
  outdoor, land, cloud, sun, tree, loop, frame, words, beats, again, appear, bits, fling, spray, ring, open, wash, light, quake,
  glints, glint, drifts, drift, birds, flock, layer, strokeFx, joinFx, wordFx,
} from "./hanzi-p1-props.js";
// Lesson 4 of the primary Chinese character course, 「木同草花頭」 (lessons/hanzi-p1-04-mu.json): 木 林 樹 村 校 枝 果 花 草 葉.
// Jessica is the lead: an old map of Uncle Tommy's has a leaf over each of today's ten characters, and a leaf flies off for
// each one learnt. The movements follow the turns of each page's dialogue (beats).
//   p1-4-map     the map comes out of an old book, ten leaves on it; the classroom turns into a forest
//   p1-4-fork    two signs, 林 and 村; Dan reads the left half only, gets lost, and follows the branch arrows back
//   p1-4-meadow  tall grass over the path; three characters with 草花頭; a row of flowers leads on; one apple for two
//   p1-4-school  the village school: Dan reads 村校有大樹, and there is a box at the foot of the biggest tree
//   p1-4-grow    the note 「小樹想有朋友」: they plant more trees, and 木 and 木 make 林
//   p1-4-s-*     stroke cards (木 果); p1-4-j-* two parts (林 樹 村 枝 校 花 草 葉); p1-4-w-* word cards
//   p1-4-q-*     quiz pictures (they only ask); p1-4-a-hello, p1-4-a-say
const { INK, FONT, r2, drawOn, room, paper, q, breathe, hop, shake, emote, pop, fade, bubble, pill, pillIn, confetti, shell, start } = KIT;

const GREEN = "#3f9b4f", BARK = "#8a5a34";
const b = (p, id, x, y, w, tx, text, size = 28) => bubble(p, `${p}-${id}`, x, y, w, size + 32, tx, words(x + w / 2, y + size + 11, size, text));
const to = (L, sel, vars, at) => L.push(`      tl.to("${sel}", { ${vars} }, ${r2(at)});`);
const from = (L, sel, a, z, at) => L.push(`      tl.fromTo("${sel}", { ${a} }, { ${z}, immediateRender: false }, ${r2(at)});`);

// ---- Props ---------------------------------------------------------------------------------------------------------------
const LEAF = ["#6cc06a", "#e59b3a", "#8bbf3f", "#d9703a", "#4ea35a"];
const leaf = (id, x, y, s = 1, turn = 0, fill = LEAF[0], op = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"><g id="${id}" opacity="${op}"><path d="M-40 4 Q-20 -36 34 -22 Q42 -20 40 -12 Q26 38 -40 4Z" fill="${fill}" stroke="#ffffff" stroke-width="3"/><path d="M-52 10 L26 -10 M-14 0 L-4 -18 M4 -5 L12 -20 M-10 -1 L4 14 M8 -6 L20 6" stroke="#ffffff" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.75"/></g></g>`;
const blossom = (id, x, y, s = 1, fill = "#ff8fb3", mid = "#ffd54a") => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 Q4 30 0 62 M0 40 Q18 26 26 32 Q18 46 0 44" stroke="#4e9f4b" stroke-width="7" fill="#4e9f4b" stroke-linecap="round"/><g id="${id}">${[0, 72, 144, 216, 288].map((r) => `<ellipse transform="rotate(${r})" cx="0" cy="-19" rx="13" ry="19" fill="${fill}"/>`).join("")}<circle r="11" fill="${mid}"/></g></g>`;
const apple = (id, x, y, s = 1, fill = "#e0393e") => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}"><path d="M0 -22 C-18 -38 -48 -26 -44 6 C-42 36 -18 48 0 38 C18 48 42 36 44 6 C48 -26 18 -38 0 -22Z" fill="${fill}"/><path d="M0 -22 Q-2 -40 10 -50" fill="none" stroke="${BARK}" stroke-width="7" stroke-linecap="round"/><path d="M6 -38 Q26 -58 42 -40 Q24 -26 6 -38Z" fill="#6cc06a"/><path d="M-28 -8 Q-28 -20 -16 -24" stroke="#ffffff" stroke-width="6" stroke-linecap="round" fill="none" opacity="0.8"/></g></g>`;
const halfApple = (id, x, y, side) => `<g id="${id}" opacity="0"><g transform="translate(${x} ${y}) scale(${side} 1)"><path d="M0 -22 C18 -38 48 -26 44 6 C42 36 18 48 0 38Z" fill="#e0393e"/><path d="M0 -14 C14 -26 36 -18 34 6 C32 28 14 36 0 30Z" fill="#fff6d8"/><path d="M4 2 q8 -8 8 6 q-4 6 -8 -6Z" fill="${BARK}"/></g></g>`;
const butterfly = (p, key, x, y, fill = "#ffb03a", s = 1) => `<g id="${p}-${key}"><g transform="translate(${x} ${y}) scale(${s})"><g id="${p}-${key}w"><path d="M0 0 C-10 -34 -46 -30 -34 -4 C-46 14 -18 30 0 4 C18 30 46 14 34 -4 C46 -30 10 -34 0 0Z" fill="${fill}" stroke="#ffffff" stroke-width="3"/><circle cx="-22" cy="-10" r="5" fill="#ffffff"/><circle cx="22" cy="-10" r="5" fill="#ffffff"/></g><path d="M0 -12 V14 M0 -12 L-7 -22 M0 -12 L7 -22" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g></g>`;
// A butterfly wanders between the points `at` (offsets from where it is drawn) until the scene leaves.
const flutter = (L, p, key, begin, t, spots, dur = 1.9) => {
  loop(L, `#${p}-${key}w`, `scaleX: 1, transformOrigin: "50% 50%"`, "scaleX: 0.35", begin, t, 0.16);
  again(t, begin, dur, (at, k) => { const [x, y] = spots[k % spots.length]; to(L, `#${p}-${key}`, `x: ${x}, y: ${y}, duration: ${dur}, ease: "sine.inOut"`, at); }, 48);
};
// Slanting beams of sun between the trees.
const beams = (id, xs, color = "#fff6c8") => `<g id="${id}" opacity="0.25">${xs.map((x) => `<path d="M${x} -60 L${x + 80} -60 L${x - 120} 560 L${x - 300} 560Z" fill="${color}"/>`).join("")}</g>`;
// A wood a long way off: rounded tops in a row.
const wood = (y, fill, step = 90, r = 70, x0 = -60) => `<g>${Array.from({ length: Math.ceil(1240 / step) + 1 }, (_, i) => `<circle cx="${x0 + i * step}" cy="${y + (i % 3) * 14}" r="${r + (i % 2) * 12}" fill="${fill}"/>`).join("")}<rect x="-60" y="${y}" width="1220" height="600" fill="${fill}"/></g>`;
const pine = (id, x, y, s = 1, fill = "#2f7d4a") => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}"><rect x="-13" y="-46" width="26" height="50" fill="${BARK}"/><path d="M0 -300 L70 -196 H40 L92 -112 H54 L112 -34 H-112 L-54 -112 H-92 L-40 -196 H-70Z" fill="${fill}"/><path d="M0 -300 L70 -196 H40 L92 -112 H54 L112 -34 H20 Q40 -160 0 -300Z" fill="#1f5f38" opacity="0.35"/></g></g>`;
// Tufts of grass, `h` tall, growing from y: each blade leans its own way.
const grass = (id, x0, x1, y, h, fill, step = 26) => `<g id="${id}"><path d="${Array.from({ length: Math.ceil((x1 - x0) / step) }, (_, i) => { const x = x0 + i * step, up = h * (0.78 + ((i * 7) % 5) * 0.06), lean = ((i * 5) % 7) * 6 - 18; return `M${x - 16} ${y} Q${x - 4} ${r2(y - up * 0.55)} ${x + lean} ${r2(y - up)} Q${x + 10} ${r2(y - up * 0.5)} ${x + 18} ${y}Z`; }).join(" ")}" fill="${fill}"/></g>`;
// Three sticks that make an arrow, pointing right (or left).
const sticks = (id, x, y, s = 1, dir = 1) => `<g transform="translate(${x} ${y}) scale(${s * dir} ${s})"><g id="${id}" opacity="0"><path d="M-56 0 H44 M52 2 L14 -30 M52 -2 L14 30" stroke="#6b4226" stroke-width="15" stroke-linecap="round"/><path d="M-50 -3 H36 M46 -3 L16 -28" stroke="#b9814c" stroke-width="5" stroke-linecap="round"/><path d="M-30 -4 q-4 -20 12 -24 q4 16 -12 24Z" fill="#6cc06a"/></g></g>`;
const house = (p, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${paper(p, `<rect x="-190" y="-150" width="380" height="150" fill="#f3e3c3"/><path d="M-226 -140 L-176 -226 H176 L226 -140Z" fill="#7a6a72"/><path d="M-226 -140 H226 L220 -128 H-220Z" fill="#5d4f57"/><rect x="-34" y="-104" width="68" height="104" fill="#8a4b32"/><path d="M0 -104 V0" stroke="#5e2f1f" stroke-width="4"/><circle cx="-9" cy="-50" r="4" fill="#ffd54a"/><circle cx="9" cy="-50" r="4" fill="#ffd54a"/>`)}
  ${[-136, 82].map((a) => `<rect x="${a}" y="-104" width="56" height="52" rx="4" fill="#bfe3f2" stroke="#8a4b32" stroke-width="6"/><path d="M${a + 28} -104 v52 M${a} -78 h56" stroke="#8a4b32" stroke-width="5"/>`).join("")}<path d="M-190 -20 h110 M-160 -10 v-12 M80 -20 h110 M150 -10 v-12" stroke="#cdb48b" stroke-width="4"/></g>`;

// ---- The map ----------------------------------------------------------------------------------------------------------------
// 470 x 300 at scale 1, its top left at (x, y): ten characters along a dotted path that ends at the school. The first `clear`
// have no leaf; leaf k is `<id>-lf<k>`, character k `<id>-c<k>`.
const TEN = [..."木林樹村枝校花草葉果"];
const SPOT = [[24, 22], [122, 14], [220, 24], [318, 16], [388, 88], [290, 108], [192, 100], [94, 112], [24, 184], [122, 206]];
const mapSheet = (p, id, x, y, s, clear = 0) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${p}-${id}">${paper(p, `<path d="M-6 6 L40 -4 L120 5 L236 -5 L340 4 L474 -4 L468 96 L477 190 L468 304 L350 296 L230 306 L110 296 L-4 304 L4 200 L-7 100Z" fill="#f4deae"/>`)}
  <path d="M0 0 L120 5 L236 -5 L240 300 L110 296 L-4 304Z" fill="#e8cc92" opacity="0.35"/><path d="M118 4 V296 M236 -4 V304 M352 4 V296" stroke="#d9ba7c" stroke-width="3" opacity="0.7"/>
  <path d="M${SPOT.map(([a, c]) => `${a + 32} ${c + 32}`).join(" L")} L330 236" fill="none" stroke="#b5703a" stroke-width="6" stroke-dasharray="3 15" stroke-linecap="round" stroke-linejoin="round"/>
  <g transform="translate(372 286) scale(0.36)"><path d="M-160 -130 L0 -240 L160 -130Z" fill="#c9481f"/><rect x="-120" y="-130" width="240" height="130" fill="#fff7e3"/><rect x="-26" y="-80" width="52" height="80" fill="${BARK}"/></g>
  ${TEN.map((c, k) => `<g id="${p}-${id}-c${k}">${kai(`${p}-${id}-k${k}`, c, SPOT[k][0], SPOT[k][1], 66, { color: "#7a4322" })}</g>`).join("")}
  ${TEN.map((_, k) => (k < clear ? "" : leaf(`${p}-${id}-lf${k}`, SPOT[k][0] + 33 + (k ? 0 : 10), SPOT[k][1] + 34 + (k ? 0 : 12), k ? 1.02 : 0.86, (k * 53) % 70 - 30, LEAF[k % 5]))).join("")}</g></g>`;
const blowOff = (L, p, id, k, at, dx = 260) => { to(L, `#${p}-${id}-lf${k}`, `x: ${dx}, y: ${-120 + (k % 3) * 40}, rotation: ${k % 2 ? 320 : -280}, opacity: 0, duration: 1.1, ease: "power1.in", transformOrigin: "50% 50%"`, at); };

// ---- The story --------------------------------------------------------------------------------------------------------------
function mapScene(p, t) {
  const { L, g } = start(t);
  const X = 408, Y = 16;
  const forest = [[30, 440, 0.95], [330, 402, 0.8], [560, 396, 0.86], [790, 402, 0.8], [1070, 446, 1]];
  const svg = shell(p, `${room(p, "classroom")}
    <g id="${p}-forest" opacity="0"><defs><linearGradient id="${p}-fs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a5ddf2"/><stop offset="1" stop-color="#eefad9"/></linearGradient></defs><rect x="-60" y="-60" width="1220" height="660" fill="url(#${p}-fs)"/>${wood(280, "#a8d8a0")}${wood(340, "#7fc27c", 110, 60, -20)}${beams(`${p}-beam`, [260, 560, 900])}<path d="M-60 410 Q500 380 1160 414 V600 H-60Z" fill="#86c96f"/>${forest.map(([x, y, s], i) => tree(`${p}-tr${i}`, x, y, s)).join("")}</g>
    <g id="${p}-desk">${paper(p, `<path d="M440 452 H836 L856 482 H420Z" fill="#b97d47"/><rect x="452" y="482" width="24" height="50" fill="#8a5a34"/><rect x="800" y="482" width="24" height="50" fill="#8a5a34"/>`)}</g>
    <g id="${p}-rays" opacity="0">${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} 643 230)" d="M643 230 L612 -260 H674Z" fill="#fff0a8"/>`).join("")}</g>
    <g id="${p}-book">${paper(p, `<path d="M643 446 Q590 412 500 428 L494 456 Q590 440 643 466 Q696 440 792 456 L786 428 Q696 412 643 446Z" fill="#c0504d"/><path d="M643 442 Q590 402 506 418 V446 Q590 430 643 458 Q696 430 780 446 V418 Q696 402 643 442Z" fill="#fff7e3"/>`)}<path d="M643 444 V458 M530 426 q50 -4 92 14 M756 426 q-50 -4 -92 14" stroke="#d8c7a4" stroke-width="4" fill="none"/></g>
    ${mapSheet(p, "map", X, Y, 1)}
    ${ring(p, "mr", 643, 200, "#ffd54a", 11)}${bits(p, "ms", 643, 230, 18, { size: 14 })}${bits(p, "w0", X + 57, Y + 55, 10, { size: 10 })}${ring(p, "r0", X + 57, Y + 55, "#ff8fb3", 9)}
    ${who(p, "jessica", 130, 508, 258)}${who(p, "dan", 294, 510, 236, false, 3)}${who(p, "tommy", 982, 512, 290)}
    ${drifts(p, "lf", 9, LEAF)}
    ${b(p, "s1", 24, 150, 260, 140, "我哋幫你搵！", 32)}${b(p, "s2", 176, 186, 220, 300, "點睇呀？", 32)}${b(p, "s3", 24, 150, 240, 140, "係「木」字！", 34)}${b(p, "s4", 176, 186, 226, 300, "入樹林搵！", 32)}
    ${wash(p, "wash", "#fffbe0")}
    ${pill(p, `${p}-pill`, 643, 352, "一個字，一塊樹葉", "#e0577f", 28)}`);
  drawOn(L, p, t);
  ["jessica", "dan", "tommy"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.3, t, 1.5 + i * 0.1));
  drift(L, p, "lf", 9, t.at + 0.3, t);
  // while Uncle Tommy tells it: the book jumps, light comes up and the map flies out of it
  const M = r2(Math.min(t.at + 2.4, Math.max(t.at + 0.3, g - 0.9)));
  L.push(`      tl.set("#${p}-map", { scale: 0.05, y: 330, opacity: 0, transformOrigin: "50% 100%" }, ${t.at});`);
  shake(L, `#${p}-book`, r2(M - 0.3), 7);
  from(L, `#${p}-rays`, `opacity: 0, rotation: 0, svgOrigin: "643 230"`, `opacity: 0.6, duration: 0.4`, M);
  to(L, `#${p}-rays`, `rotation: ${Math.round((t.leave - M) * 9)}, svgOrigin: "643 230", duration: ${r2(t.leave - M)}, ease: "none"`, M);
  to(L, `#${p}-map`, "opacity: 1, duration: 0.15", M); to(L, `#${p}-map`, `scale: 1, y: 0, duration: 0.8, ease: "back.out(1.3)"`, M);
  open(L, p, "mr", M + 0.2, 5); fling(L, p, "ms", M + 0.2, 18, 330, 1.3); light(L, p, M, "wash", 0.35);
  loop(L, `#${p}-map`, "rotation: -0.8", "rotation: 0.8", M + 1.2, t, 1.5);
  if (g - M > 3) { pose(L, p, "tommy", M + 2.5, "magic"); hop(L, q(p, "jessica"), M + 0.6, 24, 2); pose(L, p, "jessica", M + 0.6, "show"); }
  const T = beats([20, 18, 15, 16]).map((x) => g + x), F = T[3] + 1.4;
  const wiggle = (at, ks, step = 0.12) => ks.forEach((k, i) => from(L, `#${p}-map-lf${k}`, `rotation: 0, transformOrigin: "50% 50%"`, `rotation: 16, duration: 0.1, yoyo: true, repeat: 5, ease: "sine.inOut"`, at + i * step));
  pose(L, p, "jessica", T[0], "show"); hop(L, q(p, "jessica"), T[0], 24, 2); pop(L, `#${p}-s1`, T[0] + 1); emote(L, q(p, "tommy"), "love", T[0] + 2, T[1]); fade(L, `#${p}-s1`, T[1], 0, 0.25);
  pose(L, p, "dan", T[1], "stretch"); pop(L, `#${p}-s2`, T[1] + 1.4); wiggle(T[1] + 0.9, [1, 2, 3, 4, 5, 6, 7, 8, 9]); emote(L, q(p, "dan"), "q", T[1] + 1, T[2]); fade(L, `#${p}-s2`, T[2], 0, 0.25);
  // one leaf has slipped: 木 shows
  pose(L, p, "jessica", T[2], "think"); to(L, `#${p}-map-lf0`, `x: 34, y: 26, rotation: 30, transformOrigin: "50% 50%", duration: 0.6, ease: "power2.out"`, T[2] + 0.8);
  open(L, p, "r0", T[2] + 1.2, 2.2); fling(L, p, "w0", T[2] + 1.2, 10, 110); from(L, `#${p}-map-c0`, `scale: 1, transformOrigin: "50% 50%"`, `scale: 1.35, duration: 0.3, yoyo: true, repeat: 3, ease: "sine.inOut"`, T[2] + 1.2);
  pose(L, p, "jessica", T[2] + 1.6, "show"); pop(L, `#${p}-s3`, T[2] + 1.8); fade(L, `#${p}-s3`, T[3] + 0.2, 0, 0.25);
  // and the classroom turns into the forest
  pose(L, p, "dan", T[3], "clap"); hop(L, q(p, "dan"), T[3], 26, 3); pop(L, `#${p}-s4`, F);
  light(L, p, F - 0.2, "wash", 0.75); appear(L, `#${p}-forest`, F, 0.5); to(L, `#${p}-bg, #${p}-desk, #${p}-book`, "opacity: 0, duration: 0.3", F + 0.3);
  forest.forEach((_, i) => from(L, `#${p}-tr${i}`, `scale: 0, transformOrigin: "50% 100%"`, `scale: 1, duration: 0.7, ease: "back.out(1.6)"`, F + 0.2 + (i * 2 % 5) * 0.14));
  loop(L, `#${p}-beam`, "opacity: 0.15", "opacity: 0.5", F + 1, t, 1.6);
  pose(L, p, "tommy", F, "present"); fade(L, `#${p}-s4`, F + 3.2, 0, 0.3); pillIn(L, `#${p}-pill`, F + 3);
  // a character learnt, a leaf gone
  again(t, F + 4, 6.5, (s) => {
    blowOff(L, p, "map", 0, s); open(L, p, "r0", s + 0.3, 2.6); fling(L, p, "w0", s + 0.3, 10, 130);
    from(L, `#${p}-map-c0`, `scale: 1, transformOrigin: "50% 50%"`, `scale: 1.4, duration: 0.3, yoyo: true, repeat: 1, ease: "sine.inOut"`, s + 0.4); wiggle(s + 1.4, [1, 2, 3, 4, 5, 6, 7, 8, 9], 0.2);
    L.push(`      tl.set("#${p}-map-lf0", { x: -40, y: -150, rotation: 0 }, ${r2(s + 4.4)});`); to(L, `#${p}-map-lf0`, `x: 34, y: 26, rotation: 30, opacity: 1, duration: 0.9, ease: "sine.in"`, s + 4.5);
    pose(L, p, "jessica", s, "think"); pose(L, p, "jessica", s + 1, "show"); pose(L, p, "dan", s, "stretch"); pose(L, p, "dan", s + 1, "clap"); pose(L, p, "tommy", s, "magic"); pose(L, p, "tommy", s + 2.4, "teach");
  });
  return { svg, lines: L.join("\n") };
}

// A signpost whose board shows one character, its left 木 in pink and the rest in blue, as on the cards.
const post = (p, id, ch, x, y, s = 126) => `<g id="${p}-${id}">${paper(p, `<rect x="${x - 10}" y="${y - 150}" width="20" height="154" fill="${BARK}"/><rect x="${x - s / 2 - 10}" y="${y - 150 - s}" width="${s + 20}" height="${s + 20}" rx="16" fill="#c98f52"/><rect x="${x - s / 2}" y="${y - 140 - s}" width="${s}" height="${s}" rx="10" fill="#fff7e3"/>`)}
  <g id="${p}-${id}a">${kai(`${p}-${id}ak`, ch, x - s / 2, y - 140 - s, s, { idx: [0, 1, 2, 3], color: PINK })}</g><g id="${p}-${id}b">${kai(`${p}-${id}bk`, ch, x - s / 2, y - 140 - s, s, { idx: Array.from({ length: strokeCount(ch) - 4 }, (_, k) => k + 4), color: BLUE })}</g></g>`;

function forkScene(p, t) {
  const { L, g } = start(t);
  const LX = 610, VX = 900, SY = 436, PX = 336, PY = 22, PS = 150;
  const pen = kaiPen(`${p}-pen`, "村", PX, PY, PS, { color: PINK, ghost: "#ece4da", idx: [0, 1, 2, 3] });
  const deep = [[90, 420, 1.1], [250, 392, 1], [420, 410, 1.15], [600, 388, 1], [770, 416, 1.2], [930, 392, 1.02], [1060, 430, 1.2]];
  const svg = shell(p, `<g id="${p}-path">${outdoor(p, ["#9fdcf5", "#f0fbe4"], `${sun(`${p}-sun`, 90, 80, 40)}${cloud(`${p}-cl1`, 980, 70, 0.6)}${wood(250, "#a8d8a0")}${wood(320, "#7fc27c", 110, 60, -20)}${land(p, "M-60 390 Q500 362 1160 396 V600 H-60Z", "#86c96f")}
      <path d="M-60 520 Q240 500 420 470 Q560 440 700 384 L746 388 Q620 450 560 490 Q760 440 1010 380 L1070 390 Q800 470 640 600 H-60Z" fill="#ecd3a0"/>`)}
    ${beams(`${p}-beam`, [260, 560, 900])}${birds(p, "bd", -40, 120, 4)}
    ${paper(p, `${tree(`${p}-t0`, 1060, 440, 0.8)}${tree(`${p}-t1`, 756, 384, 0.62)}`)}
    ${post(p, "lin", "林", LX, SY)}${post(p, "cun", "村", VX, SY)}${ring(p, "rl", LX, SY - 200, "#ffd54a", 11)}${ring(p, "rv", VX, SY - 200, "#ffd54a", 11)}${bits(p, "bl", LX, SY - 200, 14, { size: 12 })}${bits(p, "bv", VX, SY - 200, 14, { size: 12 })}
    ${sticks(`${p}-a0`, 470, 494, 0.62)}${sticks(`${p}-a1`, 586, 474, 0.56)}</g>
    <g id="${p}-deep" opacity="0"><rect x="-60" y="-60" width="1220" height="660" fill="#24523c"/>${wood(210, "#1f4a35", 100, 80)}<path d="M-60 400 Q500 372 1160 404 V600 H-60Z" fill="#2f6b45"/><path d="M-60 470 Q500 440 1160 470 V560 Q500 520 -60 560Z" fill="#6d6a48"/>${deep.map(([x, y, s], i) => pine(`${p}-pn${i}`, x, y, s, ["#2f7d4a", "#276e42", "#358a52"][i % 3])).join("")}
      ${[[176, 236], [676, 214], [1000, 250]].map(([x, y], i) => `<g id="${p}-ey${i}"><circle cx="${x - 13}" cy="${y}" r="11" fill="#ffe27a"/><circle cx="${x + 13}" cy="${y}" r="11" fill="#ffe27a"/><circle cx="${x - 13}" cy="${y}" r="5" fill="${INK}"/><circle cx="${x + 13}" cy="${y}" r="5" fill="${INK}"/></g>`).join("")}
      ${[0, 1, 2, 3].map((i) => `<ellipse id="${p}-gl${i}" cx="${940 - i * 150}" cy="486" rx="74" ry="26" fill="#ffe27a" opacity="0"/>`).join("")}${[0, 1, 2, 3].map((i) => sticks(`${p}-d${i}`, 940 - i * 150, 486, 0.72, -1)).join("")}</g>
    ${who(p, "jessica", 130, 510, 254)}${who(p, "dan", 300, 512, 236, false, 3)}
    ${drifts(p, "lf", 7, LEAF)}
    <g id="${p}-sq" opacity="0">${paper(p, square(PX, PY, PS))}${pen}</g>${ring(p, "rp", PX + PS / 2, PY + PS / 2, "#ff8fb3", 10)}
    ${b(p, "s1", 40, 150, 230, 150, "用樹枝做箭嘴", 28)}${b(p, "s2", 200, 186, 220, 306, "一樣嘅啫！", 32)}${b(p, "s3", 36, 150, 230, 150, "村喺邊呀？", 32)}${b(p, "s4", 200, 186, 230, 306, "好彩有箭嘴！", 30)}${b(p, "s5", 36, 150, 240, 150, "要睇埋右邊！", 30)}
    ${pill(p, `${p}-p1`, LX, 66, "木 + 木 = 林", "#e0577f", 26)}${pill(p, `${p}-p2`, 760, 484, "左邊一樣，右邊唔同", "#8a6bd1", 30)}${wash(p, "wash", "#fffbe0")}`);
  drawOn(L, p, t);
  ["jessica", "dan"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.3, t, 1.5 + i * 0.1));
  to(L, `#${p}-sun`, `rotation: 160, svgOrigin: "90 80", duration: ${r2(Math.max(4, t.leave - t.at))}, ease: "none"`, t.at);
  loop(L, `#${p}-beam`, "opacity: 0.12", "opacity: 0.45", t.at, t, 1.7); loop(L, `#${p}-cl1`, "x: 0", "x: 50", t.at, t, 4); flock(L, p, "bd", 4, t.at, t); drift(L, p, "lf", 7, t.at + 0.3, t);
  const T = beats([20, 21, 20, 20, 17]).map((x) => g + x), N = T[1] + 3.2, H = T[3] - 0.1;
  const twitch = (id, at, dx = 14) => from(L, `#${p}-${id}`, "x: 0", `x: ${dx}, duration: 0.24, yoyo: true, repeat: 3, ease: "power2.out"`, at);
  shake(L, `#${p}-lin`, t.at + 0.5, 6); shake(L, `#${p}-cun`, t.at + 0.8, 6);
  pose(L, p, "jessica", T[0], "ready"); pop(L, `#${p}-s1`, T[0] + 1.2); pop(L, `#${p}-a0`, T[0] + 1.8); pop(L, `#${p}-a1`, T[0] + 2.6); hop(L, q(p, "jessica"), T[0] + 1.8, 14, 3); fade(L, `#${p}-s1`, T[1], 0, 0.25);
  pose(L, p, "dan", T[1], "stretch"); twitch("lina", T[1] + 0.4, -12); twitch("cuna", T[1] + 0.8, -12); pop(L, `#${p}-s2`, T[1] + 1.4); hop(L, q(p, "dan"), T[1] + 2, 26, 3);
  // he is off, and the wood closes in
  fade(L, `#${p}-s2`, N, 0, 0.25); appear(L, `#${p}-deep`, N, 0.6); L.push(`      tl.set("#${p}-path", { visibility: "hidden" }, ${r2(N + 0.7)});`, `      tl.set("#${p}-path", { visibility: "visible" }, ${r2(H + 0.1)});`);
  deep.forEach((_, i) => from(L, `#${p}-pn${i}`, `scale: 0, transformOrigin: "50% 100%"`, `scale: 1, duration: 0.55, ease: "back.out(1.5)"`, N + 0.2 + (i * 3 % 7) * 0.2));
  [0, 1, 2].forEach((i) => { from(L, `#${p}-ey${i}`, "opacity: 0", "opacity: 1, duration: 0.2", N + 1.2 + i * 0.35); from(L, `#${p}-ey${i}`, `scaleY: 1, transformOrigin: "50% 50%"`, "scaleY: 0.1, duration: 0.09, yoyo: true, repeat: 5, repeatDelay: 0.3", N + 1.8 + i * 0.35); });
  pose(L, p, "dan", N + 0.8, "yawn"); emote(L, q(p, "dan"), "wow", N + 1, T[2] + 2.2); pose(L, p, "jessica", T[2], "think"); pop(L, `#${p}-s3`, T[2] + 1.2); fade(L, `#${p}-s3`, H, 0, 0.25);
  // the arrows light the way back, one after another
  [0, 1, 2, 3].forEach((i) => { const at = T[2] + 2.4 + i * 0.5; pop(L, `#${p}-d${i}`, at); from(L, `#${p}-gl${i}`, "opacity: 0", "opacity: 0.85, duration: 0.3, yoyo: true, repeat: 3", at); });
  light(L, p, H, "wash", 0.8); to(L, `#${p}-deep`, "opacity: 0, duration: 0.4", H + 0.15);
  pose(L, p, "dan", T[3] + 0.4, "clap"); pop(L, `#${p}-s4`, T[3] + 0.4); hop(L, q(p, "dan"), T[3] + 0.4, 20, 2);
  twitch("lina", T[3] + 2, -16); twitch("linb", T[3] + 2, 16); open(L, p, "rl", T[3] + 2, 3.2); fling(L, p, "bl", T[3] + 2, 14, 170); pillIn(L, `#${p}-p1`, T[3] + 2.4); fade(L, `#${p}-s4`, T[4], 0, 0.25);
  pose(L, p, "jessica", T[4], "show"); pop(L, `#${p}-s5`, T[4] + 1.4); twitch("cuna", T[4] + 0.2, -16); twitch("cunb", T[4] + 1.2, 18); open(L, p, "rv", T[4] + 1.2, 3.2); fling(L, p, "bv", T[4] + 1.2, 14, 170); pillIn(L, `#${p}-p2`, T[4] + 2); pose(L, p, "dan", T[4] + 1.6, "stretch");
  // the first half, written in the air: 橫 豎 撇 點
  const W = T[4] + 4.6, wd = 4 * 0.8;
  fade(L, `#${p}-s5`, W - 0.3, 0, 0.25); pop(L, `#${p}-sq`, W); writeKai(L, `${p}-pen`, "村", W + 0.5, 0.6, [0, 1, 2, 3]); open(L, p, "rp", W + 0.6 + wd, 2.8);
  again(t, W + wd + 3.4, wd + 5, (s) => {
    wipeKai(L, `${p}-pen`, "村", s - 0.5, [0, 1, 2, 3]); writeKai(L, `${p}-pen`, "村", s, 0.6, [0, 1, 2, 3]); open(L, p, "rp", s + wd + 0.1, 2.8);
    pose(L, p, "jessica", s, "write"); pose(L, p, "jessica", s + wd, "show"); pose(L, p, "dan", s, "stretch"); pose(L, p, "dan", s + wd, "clap");
    twitch("lina", s + wd + 0.3, -14); twitch("cuna", s + wd + 0.3, -14); twitch("linb", s + wd + 1.6, 14); twitch("cunb", s + wd + 1.6, 14); open(L, p, "rl", s + wd + 1.6, 3); open(L, p, "rv", s + wd + 1.6, 3); fling(L, p, "bl", s + wd + 1.6, 14, 150); fling(L, p, "bv", s + wd + 1.6, 14, 150);
  });
  return { svg, lines: L.join("\n") };
}

// A square with a 草花頭 character: the grass head in green, the rest in ink.
const HEADS = [..."花草葉"];
function meadowScene(p, t) {
  const { L, g } = start(t);
  const S = 118, X = (i) => 470 + i * 150, Y = 26;
  const row = Array.from({ length: 8 }, (_, i) => [r2(410 + i * 66), r2(470 - Math.sin((i / 7) * 1.5) * 96), r2(0.86 - i * 0.045), ["#ff8fb3", "#ffb03a", "#b79bff", "#ff6f7d"][i % 4]]);
  const svg = shell(p, `${outdoor(p, ["#8ed8f7", "#f1fbe2"], `${sun(`${p}-sun`, 80, 84, 42)}${cloud(`${p}-cl1`, 330, 90, 0.7)}${cloud(`${p}-cl2`, 1010, 70, 0.5)}${land(p, "M-60 300 Q220 220 520 296 Q820 214 1160 300 V600 H-60Z", "#b5dd98")}${land(p, "M-60 356 Q500 312 1160 350 V600 H-60Z", "#93cf77")}`)}
    ${birds(p, "bd", -40, 150, 4)}${grass(`${p}-gb`, -40, 1140, 372, 60, "#79bd61", 30)}
    ${paper(p, `<g id="${p}-ft">${tree(`${p}-ftt`, 1002, 400, 1.02)}</g>`)}<g id="${p}-fr">${[[940, 236], [990, 190], [1046, 214], [1064, 254], [996, 258]].map(([x, y], i) => `<g><circle cx="${x}" cy="${y}" r="17" fill="${["#8a4bb0", "#a35cc7"][i % 2]}" stroke="#ffffff" stroke-width="3"/><path d="M${x} ${y - 16} v-12" stroke="${BARK}" stroke-width="4"/>${[[-6, -5], [6, -2], [-1, 7]].map(([a, c]) => `<circle cx="${x + a}" cy="${y + c}" r="3" fill="#ffe27a"/>`).join("")}</g>`).join("")}</g>${glints(p, "fg", [[934, 220], [1000, 182], [1056, 204], [1072, 246]], "#ffffff", 10)}
    ${grass(`${p}-gm`, 330, 1140, 520, 128, "#6fb457", 26)}
    ${row.map(([x, y, s, c], i) => blossom(`${p}-bl${i}`, x, y, s, c)).join("")}${row.map(([x, y], i) => bits(p, `bs${i}`, x, y, 6, { size: 9 })).join("")}
    ${who(p, "dan", 130, 512, 232, false, 3)}${who(p, "jessica", 296, 512, 254)}
    ${apple(`${p}-ap`, 232, 300, 0.9)}${halfApple(`${p}-h0`, 226, 300, -1)}${halfApple(`${p}-h1`, 240, 300, 1)}${bits(p, "as", 234, 300, 12, { size: 12 })}
    <g id="${p}-tall">${grass(`${p}-g1`, -60, 1160, 560, 330, "#5fa64b", 34)}${grass(`${p}-g2`, -46, 1160, 580, 290, "#83c866", 38)}</g>
    ${grass(`${p}-g3`, -60, 1160, 560, 74, "#4f9440", 24)}
    ${butterfly(p, "bf0", 420, 330, "#ffb03a", 0.9)}${butterfly(p, "bf1", 860, 300, "#c294ff", 0.75)}
    <g id="${p}-card" opacity="0">${paper(p, `<rect x="${X(0) - 24}" y="${Y - 18}" width="466" height="224" rx="22" fill="#f4deae"/>`)}
      ${HEADS.map((c, i) => `${square(X(i), Y, S)}<g id="${p}-hd${i}">${kai(`${p}-hk${i}`, c, X(i), Y, S, { idx: [0, 1, 2, 3], color: GREEN })}</g>${kai(`${p}-ht${i}`, c, X(i), Y, S, { idx: Array.from({ length: strokeCount(c) - 4 }, (_, k) => k + 4) })}`).join("")}
      <g id="${p}-pic0" opacity="0">${blossom(`${p}-pf`, X(0) + S / 2, 162, 0.5)}</g><g id="${p}-pic1" opacity="0">${grass(`${p}-pg`, X(1) + 34, X(1) + 104, 194, 46, "#4e9f4b", 14)}</g><g id="${p}-pic2" opacity="0">${leaf(`${p}-pl`, X(2) + S / 2, 172, 0.72, -14)}</g></g>
    ${HEADS.map((_, i) => ring(p, `hr${i}`, X(i) + S / 2, Y + 34, "#7ddc7a", 9)).join("")}
    ${b(p, "s1", 150, 176, 230, 168, "條路呢？", 32)}${b(p, "s2", 200, 176, 230, 300, "個頭都一樣！", 30)}${b(p, "s3", 20, 194, 230, 136, "花、草、樹葉！", 28)}${b(p, "s4", 200, 176, 230, 300, "跟住啲花行！", 30)}${b(p, "s5", 20, 194, 230, 136, "食得唔得呀？", 28)}${b(p, "s6", 200, 176, 220, 300, "一人一半！", 32)}
    ${pill(p, `${p}-pill`, 679, 262, "草花頭", GREEN, 32)}`);
  drawOn(L, p, t);
  ["dan", "jessica"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.3, t, 1.5 + i * 0.1));
  to(L, `#${p}-sun`, `rotation: 160, svgOrigin: "80 84", duration: ${r2(Math.max(4, t.leave - t.at))}, ease: "none"`, t.at);
  loop(L, `#${p}-cl1`, "x: 0", "x: 60", t.at, t, 4); flock(L, p, "bd", 4, t.at, t);
  [["g1", 5, 1.3], ["g2", -6, 1.5], ["g3", 4, 1.1], ["gm", 4, 1.4], ["gb", -4, 1.7]].forEach(([k, a, d]) => loop(L, `#${p}-${k}`, `skewX: 0, transformOrigin: "50% 100%"`, `skewX: ${a}`, t.at, t, d));
  flutter(L, p, "bf0", t.at + 0.2, t, [[90, -60], [190, 20], [60, 60], [-60, -10], [0, 0]]); flutter(L, p, "bf1", t.at + 0.5, t, [[-80, 40], [40, -50], [120, 20], [0, 0]], 2.2);
  const T = beats([14, 19, 20, 24, 19, 21]).map((x) => g + x), F = T[3] + 1.2;
  L.push(`      tl.set("${row.map((_, i) => `#${p}-bl${i}`).join(", ")}", { scale: 0.15, transformOrigin: "50% 50%" }, ${t.at});`, `      tl.set("#${p}-ap", { opacity: 0 }, ${t.at});`, `      tl.set("#${p}-pf", { scale: 1 }, ${t.at});`);
  // the grass stands over their heads: Dan jumps to see
  again({ leave: T[1] - 0.3 }, t.at + 0.8, 1.3, (at) => from(L, q(p, "dan"), "y: 0", `y: -104, duration: 0.42, yoyo: true, repeat: 1, ease: "power2.out"`, at));
  pose(L, p, "dan", T[0], "stretch"); pop(L, `#${p}-s1`, T[0] + 1); fade(L, `#${p}-s1`, T[1] - 0.1, 0, 0.2);
  to(L, `#${p}-tall`, `y: 262, duration: 1, ease: "power2.inOut"`, T[1] - 0.3);
  // the three characters on the map
  pose(L, p, "jessica", T[1], "ready"); pop(L, `#${p}-card`, T[1] + 0.4); pop(L, `#${p}-s2`, T[1] + 2);
  const heads = (at, step = 0.35) => HEADS.forEach((_, i) => { from(L, `#${p}-hd${i}`, "y: 0", `y: -12, duration: 0.22, yoyo: true, repeat: 1, ease: "power2.out"`, at + i * step); open(L, p, `hr${i}`, at + i * step, 1.7); });
  heads(T[1] + 2.2); fade(L, `#${p}-s2`, T[2], 0, 0.25);
  pose(L, p, "dan", T[2], "clap"); pop(L, `#${p}-s3`, T[2] + 0.6); [0, 1, 2].forEach((i) => pop(L, `#${p}-pic${i}`, T[2] + 0.7 + i * 0.6)); pose(L, p, "dan", T[2] + 3, "stretch"); emote(L, q(p, "dan"), "q", T[2] + 3.2, T[3]); fade(L, `#${p}-s3`, T[3], 0, 0.25);
  // the flowers open one after another, like a road
  pose(L, p, "jessica", T[3], "show"); hop(L, q(p, "jessica"), T[3], 22, 1);
  const wave = (at, first) => row.forEach((_, i) => { const s = at + i * 0.28; if (first) from(L, `#${p}-bl${i}`, `scale: 0.15, rotation: -90, transformOrigin: "50% 50%"`, `scale: 1, rotation: 0, duration: 0.6, ease: "back.out(2.4)"`, s); else from(L, `#${p}-bl${i}`, `scale: 1, transformOrigin: "50% 50%"`, `scale: 1.45, duration: 0.25, yoyo: true, repeat: 1, ease: "power2.out"`, s); fling(L, p, `bs${i}`, s + 0.1, 6, 74); });
  wave(F, true); pop(L, `#${p}-s4`, F + 2); pose(L, p, "dan", F + 1, "clap"); fade(L, `#${p}-s4`, T[4], 0, 0.25);
  // the tree with fruit nobody knows
  hop(L, q(p, "dan"), T[4], 26, 2); shake(L, `#${p}-ft`, T[4] + 0.8, 6); shake(L, `#${p}-fr`, T[4] + 0.8, 6); glint(L, p, "fg", 4, T[4] + 0.8, t, 0.4); pose(L, p, "dan", T[4] + 0.6, "stretch"); emote(L, q(p, "dan"), "love", T[4] + 1, T[5]); pop(L, `#${p}-s5`, T[4] + 2.2); fade(L, `#${p}-s5`, T[5], 0, 0.25);
  // one apple, two halves
  const A = T[5] + 2.4; pose(L, p, "jessica", T[5], "think"); pose(L, p, "jessica", A, "show"); from(L, `#${p}-ap`, `opacity: 1, scale: 0.2, transformOrigin: "50% 50%"`, `scale: 1, duration: 0.4, ease: "back.out(2)"`, A);
  L.push(`      tl.set("#${p}-ap", { opacity: 0 }, ${r2(A + 1.2)});`, `      tl.set("#${p}-h0, #${p}-h1", { opacity: 1 }, ${r2(A + 1.2)});`); fling(L, p, "as", A + 1.2, 12, 130);
  to(L, `#${p}-h0`, `x: -30, y: 40, rotation: -14, transformOrigin: "50% 50%", duration: 0.6, ease: "power2.out"`, A + 1.2); to(L, `#${p}-h1`, `x: 24, y: 40, rotation: 14, transformOrigin: "50% 50%", duration: 0.6, ease: "power2.out"`, A + 1.2);
  pop(L, `#${p}-s6`, A + 1.4); pose(L, p, "dan", A + 1.2, "clap"); hop(L, q(p, "dan"), A + 1.4, 24, 2); fade(L, `#${p}-s6`, A + 4.4, 0, 0.3); pillIn(L, `#${p}-pill`, A + 3.6); heads(A + 3.8);
  again(t, A + 7, 5.5, (s) => { heads(s); wave(s + 1.5, false); shake(L, `#${p}-ft`, s + 3.6, 5); pose(L, p, "jessica", s, "ready"); pose(L, p, "jessica", s + 2.4, "show"); pose(L, p, "dan", s, "stretch"); pose(L, p, "dan", s + 2.4, "clap"); });
  return { svg, lines: L.join("\n") };
}

// The box, its foot at (x, y): the lid turns on its left end.
const box = (p, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${p}-box">${paper(p, `<rect x="-66" y="-62" width="132" height="62" rx="6" fill="#b06a35"/><rect x="-66" y="-40" width="132" height="10" fill="#8a4b22"/>`)}<g id="${p}-lid">${paper(p, `<path d="M-72 -62 Q-70 -96 -40 -98 H40 Q70 -96 72 -62Z" fill="#c98046"/>`)}<rect x="-11" y="-74" width="22" height="26" rx="4" fill="#ffd54a"/></g></g></g>`;
// The boy in the photo, planting a tiny tree.
const photo = (p, x, y, w = 232, h = 176) => `${paper(p, `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#ffffff"/>`)}<rect x="${x + 12}" y="${y + 12}" width="${w - 24}" height="${h - 38}" fill="#efe0bd"/><path d="M${x + 12} ${y + h - 58} H${x + w - 12} V${y + h - 26} H${x + 12}Z" fill="#c7ab74"/>
  <g transform="translate(${x + 78} ${y + h - 40})"><rect x="-15" y="-34" width="12" height="34" fill="#8b6a4e"/><rect x="3" y="-34" width="12" height="34" fill="#8b6a4e"/><path d="M-20 -72 H20 L24 -30 H-24Z" fill="#7d93a6"/><path d="M16 -64 L44 -44" stroke="#7d93a6" stroke-width="12" stroke-linecap="round"/><circle cx="48" cy="-41" r="7" fill="#e8bd94"/><circle cx="0" cy="-92" r="25" fill="#e8bd94"/><path d="M-26 -94 Q-24 -122 2 -120 Q28 -118 25 -92 Q12 -106 -8 -104 Q-20 -104 -26 -94Z" fill="#5b4636"/><circle cx="-7" cy="-90" r="3.5" fill="#5b4636"/><circle cx="11" cy="-90" r="3.5" fill="#5b4636"/><path d="M-40 -108 Q0 -94 42 -110 Q30 -118 22 -118 L8 -156 L-22 -114 Q-34 -114 -40 -108Z" fill="#4b4f86"/><path d="M-22 -112 Q0 -106 22 -116 L20 -124 Q0 -114 -18 -120Z" fill="#a35c9a"/><path d="M-6 -77 Q2 -70 10 -77" stroke="#5b4636" stroke-width="3" fill="none" stroke-linecap="round"/></g>
  <g transform="translate(${x + 160} ${y + h - 38})"><g id="${p}-baby"><path d="M0 0 V-46" stroke="#7a5a3a" stroke-width="6" stroke-linecap="round"/><path d="M0 -24 q-24 -4 -24 -22 q22 0 24 22Z M0 -34 q22 -4 24 -24 q-22 0 -24 24Z" fill="#8a9a5b"/></g></g>`;

const LINE = [..."村校有大樹"];
function schoolScene(p, t) {
  const { L, g } = start(t);
  const S = 92, X = (i) => 172 + i * 102, Y = 24, BX = 812, FY = 470;
  const svg = shell(p, `${outdoor(p, ["#9adcf6", "#fdf5da"], `<g id="${p}-heat" opacity="0.2">${Array.from({ length: 10 }, (_, i) => `<path transform="rotate(${i * 36} 60 70)" d="M60 70 L36 -300 H84Z" fill="#fff0b8"/>`).join("")}</g>${sun(`${p}-sun`, 60, 70, 40)}${cloud(`${p}-cl1`, 720, 60, 0.6)}${wood(300, "#a8d8a0", 100, 60)}${land(p, "M-60 400 Q500 376 1160 402 V600 H-60Z", "#a9d58a")}${land(p, "M-60 440 Q500 418 1160 440 V600 H-60Z", "#e9d2a2")}`)}
    ${birds(p, "bd", -40, 180, 4)}${house(p, 420, 418, 0.86)}
    ${paper(p, `<g id="${p}-t0">${tree(`${p}-t0t`, 650, 436, 0.52)}</g><g id="${p}-t1">${tree(`${p}-t1t`, 1062, 440, 0.82)}</g>`)}
    <defs><radialGradient id="${p}-gg"><stop offset="0" stop-color="#fff3a6"/><stop offset="0.6" stop-color="#fff3a6" stop-opacity="0.8"/><stop offset="1" stop-color="#fff3a6" stop-opacity="0"/></radialGradient></defs><g id="${p}-glow" opacity="0"><circle cx="${BX}" cy="210" r="300" fill="url(#${p}-gg)"/></g><g id="${p}-big">${paper(p, tree(`${p}-bigt`, BX, FY, 1.62))}</g>${ring(p, "tr", BX, 210, "#ffd54a", 12)}${bits(p, "ts", BX, 200, 16, { size: 14 })}
    ${bits(p, "dg", BX, 470, 12, { dust: true, size: 14, colors: ["#d8b98a", "#8a6b45", "#e9d3ad"] })}${box(p, BX, 494, 0.9)}<g id="${p}-pile">${[[-60, 0], [-34, -16], [-6, -4], [24, -18], [52, -2], [-20, 8], [34, 8], [6, -24]].map(([a, c], i) => leaf(`${p}-pl${i}`, BX + a, 482 + c, 0.8, (i * 61) % 180, LEAF[i % 5])).join("")}</g>${ring(p, "bx", BX, 450, "#ffd54a", 11)}${bits(p, "bs", BX, 440, 16, { size: 13 })}
    ${who(p, "jessica", 126, 512, 252)}${who(p, "dan", 290, 512, 236, false, 3)}${who(p, "tommy", 950, 514, 280)}
    ${drifts(p, "lf", 8, LEAF)}
    ${paper(p, `<g id="${p}-roll"><path d="M${X(0) - 26} ${Y - 14} H${X(4) + S + 26} L${X(4) + S + 18} ${Y + S / 2} L${X(4) + S + 26} ${Y + S + 14} H${X(0) - 26} L${X(0) - 18} ${Y + S / 2}Z" fill="#f4deae"/></g>`)}
    ${LINE.map((_, i) => ring(p, `lr${i}`, X(i) + S / 2, Y + S / 2, "#ffd54a", 9)).join("")}${LINE.map((c, i) => `<g id="${p}-h${i}">${square(X(i), Y, S)}${kai(`${p}-c${i}`, c, X(i), Y, S, { color: [BLUE, BLUE, INK, INK, GREEN][i] })}</g>`).join("")}
    <g id="${p}-ph" opacity="0">${photo(p, 500, 214)}</g>${bits(p, "ps", 616, 300, 14, { size: 12 })}
    ${b(p, "s1", 30, 176, 220, 150, "Dan，你讀！", 30)}${b(p, "s2", 180, 186, 250, 306, "村校有大樹！", 32)}${b(p, "s3", 30, 176, 230, 150, "全部啱晒！", 32)}${b(p, "s4", 180, 186, 210, 306, "有個盒呀！", 32)}${b(p, "s5", 30, 176, 300, 150, "好似 Uncle Tommy！", 28)}
    ${wash(p, "wash", "#fffbe0")}${confetti(p, L, g + 26, 20)}`);
  drawOn(L, p, t);
  ["jessica", "dan", "tommy"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.3, t, 1.5 + i * 0.1));
  to(L, `#${p}-sun`, `rotation: 160, svgOrigin: "60 70", duration: ${r2(Math.max(4, t.leave - t.at))}, ease: "none"`, t.at); to(L, `#${p}-heat`, `rotation: 140, svgOrigin: "60 70", duration: ${r2(t.leave - t.at)}, ease: "none"`, t.at); loop(L, `#${p}-heat`, "opacity: 0.12", "opacity: 0.42", t.at, t, 1.5);
  flock(L, p, "bd", 4, t.at, t); drift(L, p, "lf", 8, t.at + 0.3, t); loop(L, `#${p}-cl1`, "x: 0", "x: 60", t.at, t, 4);
  loop(L, `#${p}-big`, `rotation: -0.8, svgOrigin: "${BX} ${FY}"`, "rotation: 0.8", t.at, t, 1.7);
  L.push(`      tl.set("#${p}-roll", { scaleX: 0, transformOrigin: "50% 50%" }, ${t.at});`, `      tl.set("${LINE.map((_, i) => `#${p}-h${i}`).join(", ")}", { opacity: 0 }, ${t.at});`, `      tl.set("#${p}-box", { y: 66 }, ${t.at});`);
  const T = beats([17, 27, 17, 25, 18]).map((x) => g + x), R = T[1] + 1.9;
  shake(L, `#${p}-t0`, t.at + 0.5, 6); shake(L, `#${p}-t1`, t.at + 0.9, 6); pose(L, p, "tommy", g, "present");
  // the last line of the map
  pose(L, p, "jessica", T[0], "ready"); to(L, `#${p}-roll`, `scaleX: 1, duration: 0.7, ease: "back.out(1.2)"`, T[0] + 0.2);
  LINE.forEach((_, i) => { from(L, `#${p}-h${i}`, `opacity: 0, scale: 0.4, transformOrigin: "50% 50%"`, `opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2)"`, T[0] + 0.7 + i * 0.12); });
  pop(L, `#${p}-s1`, T[0] + 1.6); fade(L, `#${p}-s1`, T[1], 0, 0.25);
  const read = (at, step) => LINE.forEach((_, i) => { from(L, `#${p}-h${i}`, `scale: 1, transformOrigin: "50% 50%"`, `scale: 1.22, duration: 0.24, yoyo: true, repeat: 1, ease: "power2.out"`, at + i * step); open(L, p, `lr${i}`, at + i * step, 2); });
  pose(L, p, "dan", T[1], "stretch"); read(R, 0.52); pose(L, p, "dan", R + 2.6, "clap"); hop(L, q(p, "dan"), R + 2.7, 26, 2); pop(L, `#${p}-s2`, R + 2.7); fade(L, `#${p}-s2`, T[2], 0, 0.25);
  pose(L, p, "jessica", T[2], "show"); pop(L, `#${p}-s3`, T[2]);
  // the biggest tree
  const grow = (at) => { from(L, `#${p}-glow`, "opacity: 0", "opacity: 0.9, duration: 0.7, yoyo: true, repeat: 3, ease: \"sine.inOut\"", at); open(L, p, "tr", at, 4.6); fling(L, p, "ts", at, 16, 260, 1.1); };
  grow(T[2] + 1.6); from(L, `#${p}-bigt`, `scale: 1, svgOrigin: "${BX} ${FY}"`, `scale: 1.07, duration: 0.35, yoyo: true, repeat: 3, ease: "sine.inOut"`, T[2] + 1.6); fade(L, `#${p}-s3`, T[3], 0, 0.25);
  // the leaves blow off the box, and it opens
  pose(L, p, "dan", T[3], "stretch"); hop(L, q(p, "dan"), T[3], 28, 3); Array.from({ length: 8 }, (_, i) => to(L, `#${p}-pl${i}`, `x: ${(i % 2 ? 1 : -1) * (120 + i * 26)}, y: ${-90 - (i % 3) * 40}, rotation: ${i % 2 ? 300 : -300}, opacity: 0, duration: 0.9, ease: "power1.out", transformOrigin: "50% 50%"`, T[3] + 0.1 + (i % 4) * 0.05));
  spray(L, p, "dg", T[3] + 0.3, 12, 120, 90); to(L, `#${p}-box`, `y: 0, duration: 0.6, ease: "back.out(1.6)"`, T[3] + 0.4); pop(L, `#${p}-s4`, T[3] + 1); open(L, p, "bx", T[3] + 1, 3.6);
  to(L, `#${p}-lid`, `x: -44, y: -26, rotation: -24, transformOrigin: "50% 50%", duration: 0.5, ease: "back.out(1.4)"`, T[3] + 2); fling(L, p, "bs", T[3] + 2.1, 16, 220); light(L, p, T[3] + 2.1, "wash", 0.4);
  const P = T[3] + 2.7; from(L, `#${p}-ph`, `opacity: 1, scale: 0.1, x: 200, y: 140, rotation: 40, transformOrigin: "50% 50%"`, `scale: 1, x: 0, y: 0, rotation: -4, duration: 0.8, ease: "back.out(1.2)"`, P); fling(L, p, "ps", P + 0.7, 14, 200); fade(L, `#${p}-s4`, T[4], 0, 0.25);
  pose(L, p, "jessica", T[4], "think"); pop(L, `#${p}-s5`, T[4] + 1.4); pose(L, p, "tommy", T[4] + 1, "teach"); emote(L, q(p, "tommy"), "love", T[4] + 2.2, T[4] + 6); pose(L, p, "jessica", T[4] + 2.2, "show"); hop(L, q(p, "tommy"), T[4] + 2.4, 22, 2); fade(L, `#${p}-s5`, T[4] + 5, 0, 0.3);
  // the small tree in the photo, the big one in the yard
  again(t, T[4] + 5.4, 6.5, (s) => {
    from(L, `#${p}-baby`, `scale: 1, transformOrigin: "50% 100%"`, `scale: 1.7, duration: 0.6, yoyo: true, repeat: 1, ease: "back.out(1.6)"`, s); grow(s + 0.9); from(L, `#${p}-bigt`, `scale: 1, svgOrigin: "${BX} ${FY}"`, `scale: 1.07, duration: 0.4, yoyo: true, repeat: 1, ease: "sine.inOut"`, s + 0.9);
    read(s + 2.6, 0.45); pose(L, p, "dan", s, "stretch"); pose(L, p, "dan", s + 2.6, "clap"); pose(L, p, "jessica", s, "ready"); pose(L, p, "jessica", s + 2.6, "show"); pose(L, p, "tommy", s, "present"); pose(L, p, "tommy", s + 2.6, "teach");
  });
  return { svg, lines: L.join("\n") };
}

// A young tree in its heap of earth, 80 tall at scale 1.
const sapling = (id, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="2" rx="40" ry="11" fill="#a9794a"/><g id="${id}"><path d="M0 0 Q-3 -40 0 -76" stroke="${BARK}" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M0 -30 q-34 -4 -36 -32 q32 0 36 32Z M0 -42 q34 -4 36 -32 q-32 0 -36 32Z M0 -66 q-26 -10 -20 -38 q24 8 20 38Z M0 -66 q26 -10 20 -38 q-24 8 -20 38Z" fill="#6cc06a"/></g></g>`;
function growScene(p, t) {
  const { L, g } = start(t);
  const YOUNG = [[366, 500, 1], [470, 512, 1.06], [574, 502, 1]], LATER = [[70, 404, 0.8], [210, 392, 0.72], [330, 400, 0.84], [700, 398, 0.86], [830, 390, 0.74], [960, 402, 0.86], [1080, 396, 0.8]], EX = 640, EY = 18, ES = 116;
  const svg = shell(p, `${outdoor(p, ["#9adcf6", "#fdf5da"], `${sun(`${p}-sun`, 1030, 76, 42)}${cloud(`${p}-cl1`, 180, 60, 0.6)}${wood(310, "#b9e0ac", 100, 54)}${land(p, "M-60 396 Q500 370 1160 398 V600 H-60Z", "#a9d58a")}`)}
    ${beams(`${p}-beam`, [360, 660, 980])}${birds(p, "bd", -40, 170, 4)}
    ${LATER.map(([x, y, s], i) => `<g id="${p}-lt${i}" opacity="0">${tree(`${p}-ltt${i}`, x, y, s)}</g>`).join("")}
    <g id="${p}-big">${paper(p, tree(`${p}-bigt`, 540, 450, 1.42))}</g>${ring(p, "tr", 540, 200, "#ffd54a", 12)}${bits(p, "ts", 540, 200, 16, { size: 13 })}
    ${land(p, "M-60 462 Q500 440 1160 462 V600 H-60Z", "#86c96f")}
    ${YOUNG.map(([x, y, s], i) => `${bits(p, `dg${i}`, x, y, 8, { dust: true, size: 11, colors: ["#d8b98a", "#8a6b45"] })}${ring(p, `yr${i}`, x, y - 40, "#7ddc7a", 9)}<g id="${p}-yg${i}" opacity="0">${sapling(`${p}-y${i}`, x, y, s)}</g>${bits(p, `ys${i}`, x, y - 50, 8, { size: 10 })}`).join("")}
    ${who(p, "jessica", 104, 510, 250)}${who(p, "dan", 250, 512, 234, false, 3)}${who(p, "tommy", 716, 504, 262)}<g id="${p}-rr">${who(p, "ryan", 872, 512, 250, true, 1)}<g id="${p}-rs">${sapling(`${p}-rsy`, 816, 420, 0.6)}</g></g><g id="${p}-cc">${who(p, "chris", 1010, 512, 250, true)}</g>
    <g id="${p}-can" opacity="0">${paper(p, `<g transform="translate(926 402)"><path d="M-30 -34 H34 V26 H-30Z" fill="#54ADF4"/><path d="M-30 -10 L-78 -42 L-70 -50 L-30 -28Z" fill="#54ADF4"/><path d="M-88 -56 L-62 -36 L-72 -28 L-94 -46Z" fill="#2f7fc4"/><path d="M34 -22 q34 0 26 26 q-6 18 -26 14" fill="none" stroke="#2f7fc4" stroke-width="9"/></g>`)}</g>${bits(p, "wt", 506, 380, 16, { water: true, size: 12 })}
    ${drifts(p, "lf", 6, LEAF)}${butterfly(p, "bf0", 420, 300, "#ffb03a", 0.8)}${butterfly(p, "bf1", 760, 300, "#ff8fb3", 0.75)}
    <g id="${p}-note" opacity="0">${paper(p, `<path d="M30 44 L342 32 L352 128 L38 140Z" fill="#fff7d6"/>`)}<path d="M52 118 L336 106" stroke="#e2cd97" stroke-width="3"/><g transform="rotate(-2.2 190 90)">${words(192, 101, 40, "小樹想有朋友", "#7a4322")}</g></g>${ring(p, "nr", 190, 86, "#ffd54a", 10)}
    <g id="${p}-eq" opacity="0">${paper(p, `${square(EX, EY, ES)}${square(EX + 168, EY, ES)}`)}<g id="${p}-m0">${kai(`${p}-mk0`, "木", EX, EY, ES, { color: PINK })}</g><g id="${p}-m1">${kai(`${p}-mk1`, "木", EX + 168, EY, ES, { color: BLUE })}</g>${words(EX + 142, EY + 78, 46, "+", INK)}</g>
    <g id="${p}-lin" opacity="0">${paper(p, square(EX + 64, EY - 6, 140))}${kai(`${p}-lka`, "林", EX + 64, EY - 6, 140, { idx: [0, 1, 2, 3], color: PINK })}${kai(`${p}-lkb`, "林", EX + 64, EY - 6, 140, { idx: [4, 5, 6, 7], color: BLUE })}</g>${ring(p, "lr", EX + 134, EY + 62, "#ffd54a", 11)}${bits(p, "ls", EX + 134, EY + 62, 16, { size: 13 })}
    ${b(p, "s2", 130, 188, 230, 262, "種多幾棵！", 32)}${b(p, "s3", 770, 186, 200, 866, "我去攞！", 32)}${b(p, "s4", 880, 186, 190, 1004, "我攞水！", 32)}${b(p, "s5", 130, 188, 230, 262, "木加木，係林！", 28)}${b(p, "s6", 20, 176, 230, 120, "有朋友喇！", 32)}
    ${wash(p, "wash", "#fffbe0")}${confetti(p, L, g + 26, 24)}`);
  drawOn(L, p, t);
  ["jessica", "dan", "tommy", "ryan", "chris"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.07));
  to(L, `#${p}-sun`, `rotation: 160, svgOrigin: "1030 76", duration: ${r2(Math.max(4, t.leave - t.at))}, ease: "none"`, t.at); loop(L, `#${p}-beam`, "opacity: 0.1", "opacity: 0.4", t.at, t, 1.7); loop(L, `#${p}-cl1`, "x: 0", "x: 60", t.at, t, 4);
  flock(L, p, "bd", 4, t.at, t); drift(L, p, "lf", 6, t.at + 0.3, t); loop(L, `#${p}-big`, `rotation: -0.8, svgOrigin: "540 450"`, "rotation: 0.8", t.at, t, 1.7);
  flutter(L, p, "bf0", t.at + 0.2, t, [[-90, -40], [-30, 50], [80, -20], [0, 0]]); flutter(L, p, "bf1", t.at + 0.5, t, [[70, 30], [-60, -40], [20, 60], [0, 0]], 2.2);
  L.push(`      tl.set("#${p}-rs", { opacity: 0 }, ${t.at});`);
  // Ryan and Chris come in while Uncle Tommy talks
  const E = Math.max(0.6, Math.min(1.8, g - t.at - 0.1)); [["rr", 340], ["cc", 300]].forEach(([k, dx], i) => { from(L, `#${p}-${k}`, `x: ${dx}`, `x: 0, duration: ${r2(E)}, ease: "power1.out"`, t.at); from(L, `#${p}-${k}`, "y: 0", `y: -14, duration: 0.15, yoyo: true, repeat: ${2 * Math.floor(E / 0.3) - 1 + 0 * i}, ease: "sine.inOut"`, t.at); });
  const T = beats([14, 20, 13, 7, 19, 18]).map((x) => g + x), B = T[4] - 1.6;
  pose(L, p, "jessica", T[0], "ready"); pop(L, `#${p}-note`, T[0] + 0.2); open(L, p, "nr", T[0] + 0.5, 3.4); from(L, `#${p}-note`, `rotation: 0, transformOrigin: "50% 50%"`, `rotation: 3, duration: 0.3, yoyo: true, repeat: 5, ease: "sine.inOut"`, T[0] + 1.2); shake(L, `#${p}-big`, T[0] + 2, 4);
  pose(L, p, "dan", T[1], "clap"); hop(L, q(p, "dan"), T[1], 22, 1); pop(L, `#${p}-s2`, T[1] + 2); fade(L, `#${p}-s2`, T[2], 0, 0.25);
  // Ryan is off and back with a young tree; Chris fetches water
  pose(L, p, "ryan", T[2], "rush"); pop(L, `#${p}-s3`, T[2]); fade(L, `#${p}-s3`, T[2] + 1.6, 0, 0.2);
  to(L, `#${p}-rr`, `x: 380, duration: 0.7, ease: "power1.in"`, T[2] + 1.7); L.push(`      tl.set("#${p}-rs", { opacity: 1 }, ${r2(T[2] + 2.5)});`); to(L, `#${p}-rr`, `x: 0, duration: 0.8, ease: "power1.out"`, T[2] + 2.6); from(L, `#${p}-rr`, "y: 0", `y: -16, duration: 0.15, yoyo: true, repeat: 11, ease: "sine.inOut"`, T[2] + 1.7);
  pose(L, p, "chris", T[3], "cheer"); pop(L, `#${p}-s4`, T[3]); pop(L, `#${p}-can`, T[3] + 0.9); fade(L, `#${p}-s4`, T[3] + 1.8, 0, 0.2);
  // three young trees go in, and are watered
  L.push(`      tl.set("#${p}-rs", { opacity: 0 }, ${r2(B)});`);
  YOUNG.forEach((_, i) => { const at = B + i * 0.45; spray(L, p, `dg${i}`, at, 8, 70, 60); L.push(`      tl.set("#${p}-yg${i}", { opacity: 1 }, ${r2(at + 0.1)});`); from(L, `#${p}-y${i}`, `scale: 0, transformOrigin: "50% 100%"`, `scale: 0.7, duration: 0.5, ease: "back.out(2)"`, at + 0.1); open(L, p, `yr${i}`, at + 0.3, 2.2); });
  const water = (at) => { to(L, `#${p}-can`, `x: -330, y: -50, duration: 0.5, ease: "power2.inOut"`, at); to(L, `#${p}-can`, `rotation: -26, transformOrigin: "50% 50%", duration: 0.25`, at + 0.5); [0.7, 1.4].forEach((d) => spray(L, p, "wt", at + d, 16, 150, 46)); to(L, `#${p}-can`, "rotation: 0, duration: 0.25", at + 2.2); to(L, `#${p}-can`, `x: 0, y: 0, duration: 0.6, ease: "power2.inOut"`, at + 2.5); };
  water(B + 0.8); pose(L, p, "ryan", B + 1, "approve");
  // 木 + 木 = 林
  const merge = (at) => { to(L, `#${p}-m0`, `x: 40, duration: 0.5, ease: "power2.in"`, at); to(L, `#${p}-m1`, `x: -46, duration: 0.5, ease: "power2.in"`, at); L.push(`      tl.set("#${p}-eq", { opacity: 0 }, ${r2(at + 0.55)});`); pop(L, `#${p}-lin`, at + 0.5); open(L, p, "lr", at + 0.55, 3.6); fling(L, p, "ls", at + 0.55, 16, 230); };
  pose(L, p, "dan", T[4], "stretch"); pop(L, `#${p}-eq`, T[4] + 0.6); [0, 1].forEach((i) => from(L, `#${p}-m${i}`, "y: 0", `y: -16, duration: 0.24, yoyo: true, repeat: 1, ease: "power2.out"`, T[4] + 1.3 + i * 1.2)); pop(L, `#${p}-s5`, T[4] + 1.4);
  merge(T[4] + 3.2); pose(L, p, "dan", T[4] + 3.4, "clap"); hop(L, q(p, "dan"), T[4] + 3.4, 26, 2); fade(L, `#${p}-s5`, T[5], 0, 0.25);
  // the years go by: the young trees shoot up and a wood fills the yard
  const V = T[5] + 2; pose(L, p, "jessica", T[5], "show"); pop(L, `#${p}-s6`, T[5] + 1.6); emote(L, q(p, "jessica"), "love", T[5] + 1, V + 3);
  light(L, p, V, "wash", 0.6); LATER.forEach((_, i) => { L.push(`      tl.set("#${p}-lt${i}", { opacity: 1 }, ${r2(V + 0.2 + (i * 3 % 7) * 0.16)});`); from(L, `#${p}-ltt${i}`, `scale: 0, transformOrigin: "50% 100%"`, `scale: 1, duration: 0.9, ease: "back.out(1.5)"`, V + 0.2 + (i * 3 % 7) * 0.16); });
  YOUNG.forEach((_, i) => to(L, `#${p}-y${i}`, `scale: 1.25, duration: 0.9, ease: "back.out(1.7)"`, V + 0.2 + i * 0.15)); open(L, p, "tr", V + 0.8, 4.4); fling(L, p, "ts", V + 0.8, 16, 260, 1.1);
  ["tommy", "ryan", "chris", "dan"].forEach((w, i) => hop(L, q(p, w), V + 1 + i * 0.15, 24, 2)); pose(L, p, "tommy", V, "present"); fade(L, `#${p}-s6`, V + 4, 0, 0.3);
  again(t, V + 5, 6.5, (s) => {
    LATER.forEach((_, i) => from(L, `#${p}-ltt${i}`, `scaleY: 1, transformOrigin: "50% 100%"`, `scaleY: 1.12, duration: 0.3, yoyo: true, repeat: 1, ease: "sine.inOut"`, s + i * 0.16));
    YOUNG.forEach((_, i) => { fling(L, p, `ys${i}`, s + 1.2 + i * 0.2, 8, 90); open(L, p, `yr${i}`, s + 1.2 + i * 0.2, 2.2); }); water(s + 2.4);
    from(L, `#${p}-lin`, "y: 0", `y: 12, duration: 0.25, yoyo: true, repeat: 3, ease: "sine.inOut"`, s + 1); open(L, p, "lr", s + 1, 3.4); fling(L, p, "ls", s + 1, 16, 200); open(L, p, "tr", s + 4.2, 4.4); fling(L, p, "ts", s + 4.2, 16, 240, 1.1);
    [["jessica", "ready", "show"], ["dan", "stretch", "clap"], ["tommy", "teach", "present"], ["ryan", "boast", "approve"], ["chris", "point", "cheer"]].forEach(([w, x, y]) => { pose(L, p, w, s, x); pose(L, p, w, s + 2.6, y); });
  });
  return { svg, lines: L.join("\n") };
}

// ---- The character cards --------------------------------------------------------------------------------------------------------
const up = (draw) => ({ props: (p) => `<g id="${p}-up" opacity="0">${draw(p)}</g>`, act: (L, p, at) => pop(L, `#${p}-up`, at), reset: (L, p, at) => fade(L, `#${p}-up`, at, 0, 0.3) });
const mu = strokeCard("木", strokeFx({ rule: "橫，豎，撇，捺", color: GREEN, speak: "似唔似棵樹？", ...up((p) => tree(`${p}-tr`, 720, 380, 0.92)) }));
const guo = strokeCard("果", strokeFx({ rule: "上面似田，下面係木", color: "#c9481f", per: 0.55, actor: "dan", busy: "stretch", idle: "rest", done: "clap", speak: "好多果呀！", ...up((p) => `${tree(`${p}-tr`, 720, 380, 0.92)}${[[666, 236], [706, 190], [756, 206], [774, 246]].map(([x, y], i) => apple(`${p}-a${i}`, x, y, 0.4)).join("")}`) }));

const JP = [["jessica", 0.2, "ready"], ["jessica", 2.7, "show"]], DP = [["dan", 0.2, "stretch"], ["dan", 2.7, "clap"]];
// A framed bit of country behind the speaker's head.
const view = (p, sky, inner) => frame(p, "vw", 482, 190, 288, 170, sky, inner);
const rise = (L, p, ids, at, step = 0.18) => ids.forEach((id, i) => from(L, `#${p}-${id}`, `scale: 0.2, transformOrigin: "50% 100%"`, `scale: 1, duration: 0.6, ease: "back.out(1.7)"`, at + i * step));
const lin = joinCard("林", "木", joinFx({ left: "木", split: 4, speak: "好多樹呀！", poses: DP, rule: "木 + 木 = 林",
  picture: (p) => `${view(p, "#d8f0fb", `<path d="M460 318 Q620 296 800 318 V380 H460Z" fill="#86c96f"/>${[[524, 346, 0.5], [596, 336, 0.56], [672, 344, 0.52], [738, 338, 0.56]].map(([x, y, s], i) => tree(`${p}-v${i}`, x, y, s)).join("")}`)}${who(p, "dan", 610, 588, 226, false, 3)}`,
  act: (L, p, at) => rise(L, p, ["v0", "v1", "v2", "v3"], at) }));
const shu = joinCard("樹", "", joinFx({ left: "木", split: 4, tone: (k) => (k < 13 ? "#c07a12" : BLUE), speak: "好大棵樹！", poses: JP, rule: "木，十，豆，寸",
  picture: (p) => `${paper(p, tree(`${p}-v0`, 716, 540, 1.5))}${who(p, "jessica", 560, 588, 250)}`, act: (L, p, at) => rise(L, p, ["v0"], at) }));
const cottage = (id, x, y, s, roof) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}"><rect x="-44" y="-56" width="88" height="56" fill="#fff3d6"/><path d="M-58 -54 L0 -100 L58 -54Z" fill="${roof}"/><rect x="-11" y="-34" width="22" height="34" fill="${BARK}"/><rect x="18" y="-42" width="16" height="16" fill="#ffe08a"/></g></g>`;
const cun = joinCard("村", "寸", joinFx({ left: "木", split: 4, speak: "條村喺度！", poses: DP, rule: "木字旁 + 寸 = 村",
  picture: (p) => `${view(p, "#d8f0fb", `<path d="M460 306 Q620 280 800 306 V380 H460Z" fill="#86c96f"/>${tree(`${p}-tt`, 508, 330, 0.42)}${cottage(`${p}-v0`, 578, 332, 0.8, "#e0393e")}${cottage(`${p}-v1`, 660, 322, 0.72, "#54ADF4")}${cottage(`${p}-v2`, 732, 338, 0.8, "#F9B545")}`)}${who(p, "dan", 610, 588, 226, false, 3)}`,
  act: (L, p, at) => rise(L, p, ["v0", "v1", "v2"], at) }));
const branch = (id, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}"><path d="M-110 26 Q-30 14 100 -18 M-30 14 L8 -36 M26 2 L70 30" stroke="${BARK}" stroke-width="13" stroke-linecap="round" fill="none"/>${[[-2, -40, -50], [104, -22, -10], [74, 34, 30], [-66, 4, -70], [54, -14, -60]].map(([a, c, r], i) => `<path transform="translate(${a} ${c}) rotate(${r})" d="M0 0 Q18 -20 42 0 Q18 18 0 0Z" fill="${["#6cc06a", "#8bd584", "#5bb05a"][i % 3]}"/>`).join("")}</g></g>`;
const zhi = joinCard("枝", "支", joinFx({ left: "木", split: 4, speak: "樹枝砌箭嘴！", poses: JP, rule: "木字旁 + 支 = 枝",
  picture: (p) => `${branch(`${p}-v0`, 626, 262, 1.15)}${who(p, "jessica", 610, 588, 250)}`, act: (L, p, at) => from(L, `#${p}-v0`, `rotation: 0, transformOrigin: "0% 60%"`, `rotation: -9, duration: 0.3, yoyo: true, repeat: 5, ease: "sine.inOut"`, at) }));
const xiao = joinCard("校", "交", joinFx({ left: "木", split: 4, speak: "返學喇！", poses: JP, rule: "木字旁 + 交 = 校",
  picture: (p) => `${view(p, "#d8f0fb", `<path d="M460 330 H800 V380 H460Z" fill="#a9d58a"/>${house(p, 626, 336, 0.6)}<g id="${p}-bell"><path d="M626 196 q16 4 16 26 l6 8 h-44 l6 -8 q0 -22 16 -26Z" fill="#ffd54a" stroke="#c98f1a" stroke-width="3"/><circle cx="626" cy="234" r="5" fill="#c98f1a"/></g>`)}${who(p, "jessica", 606, 588, 246)}`,
  act: (L, p, at) => from(L, `#${p}-bell`, `rotation: -16, svgOrigin: "626 196"`, `rotation: 16, duration: 0.2, yoyo: true, repeat: 9, ease: "sine.inOut"`, at) }));
const head = (ch, rest, speak, rule, poses, picture, act) => joinCard(ch, rest, joinFx({ left: "艹", split: 4, tall: true, speak, rule, poses, picture, act }));
const spin = (L, p, ids, at) => ids.forEach((id, i) => from(L, `#${p}-${id}`, `scale: 0.2, rotation: -120, transformOrigin: "50% 50%"`, `scale: 1, rotation: 0, duration: 0.6, ease: "back.out(2)"`, at + i * 0.18));
const hua = head("花", "化", "開花喇！", "草花頭 + 化 = 花", JP, (p) => `${[[520, 226, 1.1, "#ff8fb3"], [612, 204, 1.3, "#ffb03a"], [706, 226, 1.1, "#b79bff"]].map(([x, y, s, c], i) => blossom(`${p}-v${i}`, x, y, s, c)).join("")}${who(p, "jessica", 612, 588, 250)}`, (L, p, at) => spin(L, p, ["v0", "v1", "v2"], at));
const cao = head("草", "早", "小草呀！", "草花頭 + 早 = 草", DP, (p) => `${view(p, "#d8f0fb", `<path d="M460 320 H800 V380 H460Z" fill="#a9d58a"/>${grass(`${p}-v0`, 480, 790, 344, 96, "#5fae4c", 22)}${grass(`${p}-v1`, 470, 790, 366, 60, "#8bd06b", 22)}`)}${who(p, "dan", 610, 588, 226, false, 3)}`,
  (L, p, at) => ["v0", "v1"].forEach((id, i) => from(L, `#${p}-${id}`, `scaleY: 0.1, transformOrigin: "50% 100%"`, `scaleY: 1, duration: 0.8, ease: "back.out(1.6)"`, at + i * 0.2)));
const ye = head("葉", "世 + 木", "好靚嘅樹葉！", "草花頭 + 世 + 木", JP, (p) => `${leaf(`${p}-v0`, 530, 250, 1.5, -20)}${leaf(`${p}-v1`, 640, 216, 1.7, 10, LEAF[1])}${leaf(`${p}-v2`, 734, 262, 1.4, 40, LEAF[3])}${who(p, "jessica", 612, 588, 250)}`,
  (L, p, at) => [0, 1, 2].forEach((i) => from(L, `#${p}-v${i}`, `y: -160, rotation: -120, transformOrigin: "50% 50%"`, `y: 0, rotation: 0, duration: 1.1, ease: "sine.out"`, at + i * 0.2)));

// ---- The words ----------------------------------------------------------------------------------------------------------------------
const pic = (p, sky, inner) => frame(p, "pic", 116, 276, 340, 284, sky, inner);
const JW = [["jessica", 0.2, "ready"], ["jessica", 1.8, "show"]], DW = [["dan", 0.2, "stretch"], ["dan", 1.8, "clap"]];
const girl = (p) => who(p, "jessica", 606, 590, 286), boy = (p) => who(p, "dan", 606, 590, 270, false, 3);
const bird = (id, x, y, s = 1, fill = "#54ADF4") => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}"><ellipse cx="0" cy="0" rx="26" ry="19" fill="${fill}"/><circle cx="24" cy="-15" r="14" fill="${fill}"/><path d="M36 -16 L52 -11 L36 -7Z" fill="#ffb03a"/><circle cx="28" cy="-18" r="3.5" fill="${INK}"/><path d="M-10 -6 Q-30 -34 -44 -20 Q-30 6 -6 6Z" fill="#2f7fc4"/><path d="M-24 4 L-46 12 L-26 14Z" fill="#2f7fc4"/><path d="M-2 18 v12 M8 18 v12" stroke="#c98f1a" stroke-width="4" stroke-linecap="round"/></g></g>`;
const shulin = wordCard("樹林", wordFx()({ color: GREEN, poses: JW,
  picture: (p) => `${pic(p, "#d8f0fb", `<path d="M100 470 Q290 440 480 470 V600 H100Z" fill="#86c96f"/>${[[160, 500, 0.7], [240, 486, 0.76], [330, 492, 0.74], [414, 502, 0.7]].map(([x, y, s], i) => tree(`${p}-v${i}`, x, y, s)).join("")}${bird(`${p}-b0`, 200, 320, 0.8)}${bird(`${p}-b1`, 340, 312, 0.7, "#ff8fb3")}`)}${girl(p)}`,
  act: (L, p, at) => { rise(L, p, ["v0", "v1", "v2", "v3"], at, 0.14); [0, 1].forEach((i) => hop(L, `#${p}-b${i}`, at + 0.8 + i * 0.2, 20, 3)); } }));
const shuzhi = wordCard("樹枝", wordFx()({ color: BARK, poses: DW,
  picture: (p) => `${pic(p, "#d8f0fb", `<g id="${p}-half">${branch(`${p}-v0`, 326, 410, 1.15)}</g><path d="M96 260 H168 Q156 420 180 600 H96Z" fill="${BARK}"/><path d="M150 470 Q190 462 216 466 L212 484 Q180 482 150 496Z" fill="${BARK}"/><path id="${p}-wd" d="M150 330 H330 Q360 328 354 308 M190 372 H400" stroke="#ffffff" stroke-width="8" fill="none" stroke-linecap="round" opacity="0"/>`)}${boy(p)}`,
  act: (L, p, at) => { from(L, `#${p}-wd`, "opacity: 0.95, x: -120", `opacity: 0, x: 140, duration: 0.8, ease: "power1.out"`, at); from(L, `#${p}-half`, `rotation: 0, y: 0, transformOrigin: "0% 50%"`, `rotation: 20, y: 24, duration: 0.6, ease: "bounce.out"`, at + 0.5); to(L, `#${p}-half`, "rotation: 0, y: 0, duration: 0.4", at + 3.4); } }));
const shuye = wordCard("樹葉", wordFx()({ color: GREEN, poses: JW,
  picture: (p) => `${pic(p, "#eaf7df", `${branch(`${p}-br`, 260, 330, 1.1)}${leaf(`${p}-v0`, 206, 440, 1.5, -20, "#6cc06a")}${leaf(`${p}-v1`, 350, 410, 1.6, 18, "#4ea35a")}${leaf(`${p}-v2`, 288, 510, 1.5, 0, "#8bd584")}`)}${girl(p)}`,
  act: (L, p, at) => [0, 1, 2].forEach((i) => from(L, `#${p}-v${i}`, `y: 0, rotation: 0, transformOrigin: "50% 50%"`, `y: -26, rotation: 22, duration: 0.5, yoyo: true, repeat: 3, ease: "sine.inOut"`, at + i * 0.18)) }));
const huacao = wordCard("花草", wordFx()({ color: PINK, poses: DW,
  picture: (p) => `${pic(p, "#d8f0fb", `<path d="M100 500 H480 V600 H100Z" fill="#a9d58a"/>${grass(`${p}-gr0`, 120, 470, 540, 84, "#6fb457", 22)}${[[170, 440, 1.1, "#ff8fb3"], [246, 416, 1.25, "#ffb03a"], [330, 430, 1.15, "#b79bff"], [404, 416, 1.2, "#ff6f7d"]].map(([x, y, s, c], i) => blossom(`${p}-v${i}`, x, y, s, c)).join("")}${grass(`${p}-gr1`, 110, 470, 568, 60, "#8bd06b", 20)}${butterfly(p, "bf", 290, 336, "#ffb03a", 0.9)}`)}${boy(p)}`,
  act: (L, p, at) => { spin(L, p, ["v0", "v1", "v2", "v3"], at); from(L, `#${p}-bf`, "x: -120, y: 30", `x: 110, y: -10, duration: 2.6, ease: "sine.inOut"`, at); from(L, `#${p}-bfw`, `scaleX: 1, transformOrigin: "50% 50%"`, "scaleX: 0.35, duration: 0.14, yoyo: true, repeat: 17", at); } }));
const guoshu = wordCard("果樹", wordFx()({ color: "#c9481f", poses: DW,
  picture: (p) => `${pic(p, "#d8f0fb", `<path d="M100 560 Q200 460 480 520 V600 H100Z" fill="#86c96f"/>${tree(`${p}-tr`, 286, 540, 1.12)}${[[222, 356], [274, 306], [330, 330], [354, 378], [284, 382]].map(([x, y], i) => apple(`${p}-v${i}`, x, y, 0.46)).join("")}`)}${boy(p)}`,
  act: (L, p, at) => [0, 1, 2, 3, 4].forEach((i) => from(L, `#${p}-v${i}`, `scale: 0.2, transformOrigin: "50% 0%"`, `scale: 1, duration: 0.5, ease: "back.out(2.4)"`, at + i * 0.15)) }));
const caodi = wordCard("草地", wordFx()({ mine: ["草"], color: GREEN, poses: [["dan", 0.2, "clap"], ["dan", 1.8, "stretch"]],
  picture: (p) => `${pic(p, "#cfeefc", `${sun(`${p}-sn`, 400, 326, 24)}<path d="M100 440 Q290 410 480 440 V600 H100Z" fill="#a9d58a"/>${grass(`${p}-gr0`, 110, 480, 484, 60, "#7cc163", 24)}<g id="${p}-run">${who(p, "ryan", 280, 548, 180, false, 1)}</g>${grass(`${p}-gr1`, 100, 480, 570, 60, "#5fae4c", 22)}`)}${boy(p)}`,
  act: (L, p, at) => { from(L, `#${p}-run`, "x: -130", `x: 110, duration: 2.6, ease: "none"`, at); from(L, `#${p}-run`, "y: 0", `y: -16, duration: 0.17, yoyo: true, repeat: 15, ease: "sine.inOut"`, at); } }));
const cunzi = wordCard("村子", wordFx()({ mine: ["村"], color: BLUE, poses: JW,
  picture: (p) => `${pic(p, "#d8f0fb", `<path d="M100 420 Q290 380 480 420 V600 H100Z" fill="#a9d58a"/>${tree(`${p}-tt`, 150, 440, 0.5)}${cottage(`${p}-v0`, 222, 446, 0.92, "#e0393e")}${cottage(`${p}-v1`, 326, 430, 0.86, "#54ADF4")}${cottage(`${p}-v2`, 408, 452, 0.9, "#F9B545")}<path d="M90 520 Q200 480 290 512 Q380 544 480 506 V556 Q380 590 290 558 Q200 528 90 566Z" fill="#54b4e6"/><g id="${p}-fl"><path d="M150 526 q18 8 40 0 M250 532 q20 10 44 6 M360 554 q20 6 40 -4" stroke="#ffffff" stroke-width="6" fill="none" stroke-linecap="round"/></g>`)}${girl(p)}`,
  act: (L, p, at) => { rise(L, p, ["v0", "v1", "v2"], at, 0.16); from(L, `#${p}-fl`, "x: -14", `x: 26, duration: 0.8, yoyo: true, repeat: 3, ease: "sine.inOut"`, at); } }));
const xuexiao = wordCard("學校", wordFx()({ mine: ["校"], color: BLUE, poses: JW,
  picture: (p) => `${pic(p, "#cfeefc", `<path d="M100 500 H480 V600 H100Z" fill="#e9d2a2"/>${house(p, 286, 510, 0.78)}<g id="${p}-flag"><path d="M286 336 V286" stroke="${BARK}" stroke-width="6"/><path id="${p}-fg" d="M289 288 q22 -10 44 0 q14 6 24 0 v28 q-14 8 -28 0 q-20 -8 -40 2Z" fill="#e0577f"/></g>`)}${girl(p)}`,
  act: (L, p, at) => from(L, `#${p}-fg`, `scaleX: 1, transformOrigin: "0% 50%"`, "scaleX: 0.78, skewY: 6, duration: 0.24, yoyo: true, repeat: 11, ease: \"sine.inOut\"", at) }));

// ---- The quizzes --------------------------------------------------------------------------------------------------------------------------
const quizZhi = layer(blankQuiz("小鳥站在樹", "上", ["村", "枝", "校"], { actor: "jessica", poses: ["think", "ready"], picture: (p) => `<path d="M130 500 H500" stroke="${BARK}" stroke-width="16" stroke-linecap="round" stroke-dasharray="2 34"/>` }),
  (p, L, t) => { again(t, t.at + 0.4, 2.2, (at) => { hop(L, `#${p}-bd`, at, 34, 2); from(L, `#${p}-bd`, "x: -70", `x: 70, duration: 1.1, yoyo: true, repeat: 1, ease: "sine.inOut"`, at); }, 24); return bird(`${p}-bd`, 320, 440, 1.6); });
const quizHua = layer(blankQuiz("", "開了，很香", ["草", "葉", "花"], { actor: "dan", poses: ["rest", "stretch"] }),
  (p, L, t) => [170, 250, 330, 410].map((x, i) => { again(t, t.at + 0.3 + i * 0.35, 2, (at) => { from(L, `#${p}-sm${i}`, "opacity: 0, y: 50", "opacity: 1, y: 0, duration: 0.8", at); to(L, `#${p}-sm${i}`, "opacity: 0, y: -46, duration: 0.8", at + 0.8); }, 30); return `<g id="${p}-sm${i}" opacity="0"><path d="M${x} 540 q-24 -30 0 -60 q24 -30 0 -60" stroke="${["#ff8fb3", "#ffb03a", "#b79bff", "#7ddc7a"][i]}" stroke-width="11" fill="none" stroke-linecap="round"/></g>`; }).join(""));
const quizYe = layer(blankQuiz("秋天，樹", "落下來", ["葉", "校", "村"], { actor: "jessica", poses: ["think", "ready"] }),
  (p, L, t) => ["M120 420 H330 Q372 418 364 388 Q350 366 328 384", "M150 470 H470 Q516 468 508 502 Q492 524 470 506", "M190 520 H360"].map((d, i) => { again(t, t.at + 0.3 + i * 0.4, 1.9, (at) => { from(L, `#${p}-gu${i}`, "opacity: 0, x: -150", `opacity: 1, x: 0, duration: 0.6, ease: "power1.out"`, at); to(L, `#${p}-gu${i}`, `opacity: 0, x: 90, duration: 0.7, ease: "power1.in"`, at + 0.8); }, 30); return `<g id="${p}-gu${i}" opacity="0"><path d="${d}" stroke="#9fc9e0" stroke-width="12" fill="none" stroke-linecap="round"/></g>`; }).join(""));

export const HANZI_P1_4_SCENES = {
  "p1-4-map": mapScene, "p1-4-fork": forkScene, "p1-4-meadow": meadowScene, "p1-4-school": schoolScene, "p1-4-grow": growScene,
  "p1-4-s-mu": mu, "p1-4-s-guo": guo,
  "p1-4-j-lin": lin, "p1-4-j-shu": shu, "p1-4-j-cun": cun, "p1-4-j-zhi": zhi, "p1-4-j-xiao": xiao, "p1-4-j-hua": hua, "p1-4-j-cao": cao, "p1-4-j-ye": ye,
  "p1-4-w-shulin": shulin, "p1-4-w-shuzhi": shuzhi, "p1-4-w-shuye": shuye, "p1-4-w-huacao": huacao,
  "p1-4-w-guoshu": guoshu, "p1-4-w-caodi": caodi, "p1-4-w-cunzi": cunzi, "p1-4-w-xuexiao": xuexiao,
  "p1-4-q-zhi": quizZhi, "p1-4-q-hua": quizHua, "p1-4-q-ye": quizYe,
  "p1-4-a-hello": helloFrom("jessica"), "p1-4-a-say": saySentence("jessica", ["木", "林", "花", "葉", "校", "果"]),
  "icon-p1-mu": writeIcon("木", GREEN), "icon-p1-lin": joinIcon("林", 4), "icon-p1-cun": joinIcon("村", 4), "icon-p1-hua": joinIcon("花", 4),
};
