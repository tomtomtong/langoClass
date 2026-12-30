import { pose } from "./story-poses.js";
import { KIT, PINK, BLUE, who, kai, square, strokeCard, joinCard, wordCard, blankQuiz, say, loops } from "./hanzi-kai.js";
import { helloFrom, saySentence, writeIcon, joinIcon } from "./hanzi-p1.js";
import {
  outdoor, land, cloud, sun, moon, star, tree, rain, loop, frame, words, beats, again, appear, bits, fling, ring, open, wash, light, quake, meteor, shoot,
  glints, glint, drifts, drift, birds, flock, tunnel, whirl, strokeFx, joinFx, wordFx, layer,
} from "./hanzi-p1-props.js";
// Lesson 2 of the primary Chinese character course, 「日同月」 (lessons/hanzi-p1-02-ri-yue.json): 日 月 明 早 晚 時 星 春 今 年.
// Chris is the lead: Jessica can't wait for tonight's shooting stars, so he takes her in his time machine, which goes to
// whatever character is keyed in, and his parrot has just stepped on the keys. She wishes to see them with everybody,
// so they come back and wait for the night together. The movements follow the turns of each page's dialogue (beats).
//   p1-2-machine   the garden by day, a bare tree; Bobo lands on the keys and every character on them comes apart
//   p1-2-morning   the machine lands at sunrise: its screen says 早
//   p1-2-spring    with 晚 alone it lands on a rainy night with the tree in blossom; 今 goes in front of 晚
//   p1-2-tonight   the same garden, the tree bare again, stars, moon and a shooting star, 今晚有星有月
//   p1-2-home      back in the day; with Dan and Ryan they watch it get dark, and the sky fills with shooting stars
//   p1-2-s-*       stroke cards (日 月 早 今 年); p1-2-j-* two halves (明 時 晚 星 春); p1-2-w-* word cards
//   p1-2-q-*       quiz pictures (they only ask); p1-2-a-hello, p1-2-a-say
const { INK, FONT, r2, drawOn, paper, q, breathe, hop, shake, emote, pop, fade, bubble, pill, pillIn, burst, confetti, parrot, flap, shell, start } = KIT;

// ---- The time machine ----------------------------------------------------------------------------------------------
// Its feet at (x, y), about 300 tall at s = 1. `screen` holds up to two characters; the keys are drawn by the scene.
const machine = (p, x, y, s, screen = "", id = `${p}-tm`) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}">${paper(p, `
  <path d="M-96 -20 L-128 0 H-84Z M96 -20 L128 0 H84Z" fill="#6E3A9E"/>
  <path d="M-140 -40 Q-150 -210 -76 -250 Q0 -284 76 -250 Q150 -210 140 -40 Q130 -14 96 -14 H-96 Q-130 -14 -140 -40Z" fill="#8a6bd1"/>
  <path d="M-141 -70 H141 L139 -46 H-139Z" fill="#F9B545"/>
  <circle cx="0" cy="-296" r="34" fill="#ffffff"/><circle cx="0" cy="-296" r="26" fill="#fff3c4"/><path d="M-6 -264 h12 v14 h-12Z" fill="#6E3A9E"/>
  <rect x="-92" y="-232" width="184" height="112" rx="16" fill="#344356"/>`)}
  <path id="${id}-hand" d="M0 -296 V-316" stroke="#e0393e" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="-296" r="4" fill="${INK}"/>
  <rect x="-82" y="-222" width="164" height="92" rx="10" fill="#dff3ff"/>
  ${[...screen].map((c, i, a) => kai(`${id}-c${i}`, c, a.length === 1 ? -44 : -84 + i * 82, a.length === 1 ? -220 : -217, a.length === 1 ? 88 : 82, { color: "#6E3A9E" })).join("")}
  ${[-110, -84, 84, 110].map((c, i) => `<circle id="${id}-l${i}" cx="${c}" cy="-58" r="8" fill="${["#54ADF4", "#F57FA8", "#F57FA8", "#54ADF4"][i]}"/>`).join("")}</g></g>`;
const lights = (L, id, at, t) => { [0, 1, 2, 3].forEach((i) => loop(L, `#${id}-l${i}`, "opacity: 1", "opacity: 0.25", at + i * 0.2, t, 0.45)); L.push(`      tl.to("#${id}-hand", { rotation: 720, svgOrigin: "0 -296", duration: ${r2(Math.max(4, t.leave - at))}, ease: "none" }, ${r2(at)});`); };
const rock = (L, id, at, n = 9, deg = 3) => L.push(`      tl.fromTo("#${id}", { rotation: ${-deg} }, { rotation: ${deg}, svgOrigin: "0 0", duration: 0.09, yoyo: true, repeat: ${n}, immediateRender: false }, ${r2(at)});`, `      tl.to("#${id}", { rotation: 0, duration: 0.1 }, ${r2(at + 0.1 * (n + 1))});`);
const puff = (p, x, y) => `<g id="${p}-puff" opacity="0" fill="#ffffff"><circle cx="${x - 130}" cy="${y}" r="26"/><circle cx="${x - 96}" cy="${y - 14}" r="20"/><circle cx="${x + 130}" cy="${y}" r="26"/><circle cx="${x + 96}" cy="${y - 14}" r="20"/></g>${ring(p, "lr", x, y - 4, "#ffffff", 9, 0.25)}${bits(p, "lb", x, y - 30, 12, { size: 11 })}`;
const land2 = (L, p, id, x, at) => { // the machine drops in with a bump
  L.push(`      tl.fromTo("#${id}", { y: -420 }, { y: 0, duration: 0.7, ease: "bounce.out" }, ${r2(at)});`);
  L.push(`      tl.fromTo("#${p}-puff", { opacity: 0, scale: 0.4, svgOrigin: "${x} 480" }, { opacity: 0.9, scale: 1.1, duration: 0.3, yoyo: true, repeat: 1, immediateRender: false }, ${r2(at + 0.3)});`);
  open(L, p, "lr", at + 0.28, 4.4, 0.8); fling(L, p, "lb", at + 0.28, 12, 200);
};
const b = (p, id, x, y, w, tx, text, size = 30) => bubble(p, `${p}-${id}`, x, y, w, size + 32, tx, words(x + w / 2, y + size + 11, size, text));

// ---- The story --------------------------------------------------------------------------------------------------------
const KEYS = [["早", 4], ["春", 5], ["晚", 4], ["今", 2], ["明", 4], ["時", 4]];
function machineScene(p, t) {
  const { L, g } = start(t);
  const X = 560, Y = 486, S = 66, kx = (i) => 688 + (i % 3) * 78, ky = (i) => 330 + Math.floor(i / 3) * 78;
  const svg = shell(p, `${outdoor(p, ["#9fdcf7", "#eaf8ff"], `${sun(`${p}-sun`, 120, 92, 44)}${cloud(`${p}-cl1`, 330, 86, 0.8)}${cloud(`${p}-cl2`, 960, 70, 0.7)}${land(p, "M-60 350 Q200 280 480 340 Q800 290 1160 350 V600 H-60Z", "#bfe5a8")}${land(p, "M-60 430 Q300 390 620 424 Q900 396 1160 430 V600 H-60Z", "#93cf7e")}`)}
    ${birds(p, "bd", -40, 150)}<g id="${p}-cam">
    ${paper(p, tree(`${p}-tree`, 985, 442, 1.15, "bare"))}
    ${tunnel(p, "tn", X - 40, 330)}${ring(p, "gr", X - 40, 476, "#ffe27a", 8, 0.25)}
    <g id="${p}-up">${machine(p, X - 40, Y, 1.02, "")}
    <g id="${p}-qm">${words(X - 40, Y - 150, 74, "?", "#6E3A9E")}</g></g>
    ${paper(p, `<path d="M668 306 H918 Q930 306 930 318 V490 H656 V318 Q656 306 668 306Z" fill="#6E3A9E"/>`)}
    ${KEYS.map(([c, n], i) => { const cnt = [...Array(20).keys()], a = cnt.slice(0, n), all = kai("x", c, 0, 0, 1).match(/<path/g).length, z = cnt.slice(n, all); return `<g id="${p}-key${i}"><rect x="${kx(i)}" y="${ky(i)}" width="${S}" height="${S}" rx="12" fill="#fffbf2" stroke="#F9B545" stroke-width="4"/>${kai(`${p}-a${i}`, c, kx(i) + 3, ky(i) + 3, S - 6, { idx: a, color: PINK })}${kai(`${p}-z${i}`, c, kx(i) + 3, ky(i) + 3, S - 6, { idx: z, color: BLUE })}</g>`; }).join("")}
    </g>${ring(p, "kr", 792, 400, "#ff9fc0", 12)}${bits(p, "kb", 792, 380, 16, { size: 12 })}${bits(p, "tw", X - 40, 300, 12, { size: 12 })}
    ${who(p, "jessica", 112, 508, 250)}${who(p, "chris", 268, 510, 262)}
    <g transform="translate(792 318)"><g id="${p}-fly">${parrot(p)}</g></g>
    ${b(p, "s1", 150, 146, 236, 262, "我砌咗部時光機！", 28)}${b(p, "s2", 24, 186, 190, 100, "今晚有流星！", 28)}
    <g id="${p}-wish" opacity="0">${frame(p, "wf", 236, 36, 190, 118, "#26306e", `${star(`${p}-ws1`, 262, 62, 9)}${star(`${p}-ws2`, 398, 128, 8)}${meteor(p, "wm", 300, 118, 0.62)}`)}</g>${b(p, "s3", 110, 168, 250, 262, "波波，唔好踩呀！", 28)}
    ${pill(p, `${p}-pill`, 790, 40, "啲字散開晒！", PINK, 34)}${wash(p)}`);
  flock(L, p, "bd", 3, t.at, t);
  drawOn(L, p, t);
  ["jessica", "chris"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.3, t, 1.5 + i * 0.1));
  L.push(`      tl.set("#${p}-fly", { x: 330, y: -260 }, ${t.at});`);
  lights(L, `${p}-tm`, t.at + 0.4, t);
  loop(L, `#${p}-cl1`, "x: 0", "x: 40", t.at, t, 4);
  // Jessica wants the shooting stars, Chris shows the machine
  const B = beats([18, 17, 16, 19]).map((x) => g + x);
  pose(L, p, "jessica", B[0] + 0.1, "show"); hop(L, q(p, "jessica"), B[0] + 0.1, 24, 2); pop(L, `#${p}-s2`, B[0] + 0.2);
  pop(L, `#${p}-wish`, B[0] + 0.9); again(t, B[0] + 1.2, 1.5, (at) => shoot(L, p, "wm", at, 0.8), 2);
  fade(L, `#${p}-s2, #${p}-wish`, B[1] - 0.2, 0, 0.25);
  pose(L, p, "chris", B[1], "point"); hop(L, q(p, "chris"), B[1], 22, 1); pop(L, `#${p}-s1`, B[1]); fling(L, p, "tw", B[1] + 0.3, 12, 230);
  fade(L, `#${p}-s1`, B[1] + 1.5, 0, 0.25);
  // Bobo flies in and lands on the keys
  const fly = B[1] + 1.2, hit = fly + 1.3;
  flap(L, p, fly, 9);
  L.push(`      tl.to("#${p}-fly", { x: 0, y: 0, duration: 1.3, ease: "power2.in" }, ${r2(fly)});`);
  pose(L, p, "chris", fly + 0.4, "look"); pop(L, `#${p}-s3`, fly + 0.5);
  KEYS.forEach((_, i) => {
    const s = hit + i * 0.09, d = i % 2 ? 1 : -1;
    L.push(`      tl.to("#${p}-key${i}", { y: 9, duration: 0.09, yoyo: true, repeat: 1 }, ${r2(s)});`);
    L.push(`      tl.to("#${p}-a${i}", { x: ${-9 - i * 2}, y: ${-10 * d - 6}, rotation: ${-24 * d}, transformOrigin: "50% 50%", duration: 0.45, ease: "back.out(2)" }, ${r2(s + 0.1)});`);
    L.push(`      tl.to("#${p}-z${i}", { x: ${9 + i}, y: ${12 * d + 6}, rotation: ${28 * d}, transformOrigin: "50% 50%", duration: 0.45, ease: "back.out(2)" }, ${r2(s + 0.1)});`);
  });
  light(L, p, hit, "wash", 0.55); fling(L, p, "kb", hit, 16, 190); open(L, p, "kr", hit, 3.4); quake(L, `#${p}-cam`, hit);
  hop(L, `#${p}-fly`, hit + 0.1, 24, 2); flap(L, p, hit, 11);
  rock(L, `${p}-tm`, hit + 0.3, 21);
  fade(L, `#${p}-s3`, hit + 1.4, 0, 0.25); emote(L, q(p, "chris"), "wow", hit + 1.7, hit + 4); emote(L, q(p, "jessica"), "wow", hit + 1.9, hit + 4);
  pose(L, p, "jessica", hit + 0.3, "think");
  pillIn(L, `#${p}-pill`, hit + 0.7);
  // The machine starts by itself: rings of light turn behind it and it lifts off the grass
  whirl(L, p, "tn", X - 40, 330, B[3], t);
  L.push(`      tl.fromTo("#${p}-up", { y: 0 }, { y: -26, duration: 1.1, ease: "power1.out", immediateRender: false }, ${r2(B[3])});`);
  loop(L, `#${p}-up`, "y: -26", "y: -14", B[3] + 1.1, t, 0.7);
  again(t, B[3], 2.6, (at, k) => { fling(L, p, k % 2 ? "tw" : "kb", at, k % 2 ? 12 : 16, 250); open(L, p, "gr", at, 4.2, 1); });
  again(t, B[3] + 0.4, 5, (s) => {
    rock(L, `${p}-tm`, s, 13); flap(L, p, s, 7); hop(L, `#${p}-fly`, s, 20, 2);
    pose(L, p, "chris", s, "look"); pose(L, p, "chris", s + 2.4, "think"); shake(L, `#${p}-qm`, s + 1.4, 5);
  });
  return { svg, lines: L.join("\n") };
}

// A big paper square that shows what the machine's screen says, its halves in two colours.
const show2 = (p, c, x, y, s, n) => { const all = [...Array(30).keys()].slice(0, kai("x", c, 0, 0, 1).match(/<path/g).length); return `<g id="${p}-big" opacity="0">${paper(p, square(x, y, s))}${kai(`${p}-b1`, c, x, y, s, { idx: all.slice(0, n), color: PINK })}${kai(`${p}-b2`, c, x, y, s, { idx: all.slice(n), color: BLUE })}</g>`; };

function morningScene(p, t) {
  const { L, g } = start(t);
  const X = 936, B = 400, S = 200;
  const svg = shell(p, `${outdoor(p, ["#ffb27a", "#ffe9c2"], `<g id="${p}-rise"><g id="${p}-rays" opacity="0.4">${Array.from({ length: 9 }, (_, i) => `<path transform="rotate(${i * 40} 250 300)" d="M250 300 L214 -160 H286Z" fill="#fff0b8"/>`).join("")}</g>${sun(`${p}-sun`, 250, 300, 62)}</g>${cloud(`${p}-cl1`, 120, 92, 0.8, "#ffe0cf")}${cloud(`${p}-cl2`, 760, 74, 0.9, "#ffd7c4")}${land(p, "M-60 330 Q160 270 420 340 Q760 280 1160 340 V600 H-60Z", "#e7c07a")}${land(p, "M-60 420 Q260 380 620 420 Q900 390 1160 424 V600 H-60Z", "#a9cf72")}`)}
    ${birds(p, "bd", -60, 120, 4, "#c9702e")}${paper(p, tree(`${p}-tree`, 50, 446, 1.05))}${glints(p, "dew", [[330, 462], [420, 486], [560, 470], [650, 494], [250, 494], [500, 440]], "#fffbe0", 11)}
    ${puff(p, X, 480)}${machine(p, X, 492, 0.98, "早")}
    ${who(p, "jessica", 180, 508, 250)}${who(p, "chris", 726, 510, 262)}
    ${ring(p, "zr", B + S / 2, 40 + S / 2, "#ffffff", 12)}${show2(p, "早", B, 40, S, 4)}${bits(p, "zb", B + S / 2, 40 + S / 2, 16, { size: 13 })}
    ${b(p, "s1", 44, 168, 226, 170, "點解咁光嘅？", 30)}${b(p, "s2", 634, 172, 210, 716, "寫住「早」！", 30)}
    ${pill(p, `${p}-pill`, B + S / 2, 282, "日 + 十 = 早", "#8a6bd1", 32)}`);
  drawOn(L, p, t);
  ["jessica", "chris"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.3, t, 1.5 + i * 0.1));
  L.push(`      tl.fromTo("#${p}-rise", { y: 120 }, { y: -90, duration: ${r2(g - t.at + 5)}, ease: "power1.out" }, ${t.at});`);
  L.push(`      tl.to("#${p}-sun", { rotation: 120, svgOrigin: "250 300", duration: ${r2(Math.max(4, t.leave - t.at))}, ease: "none" }, ${t.at});`);
  land2(L, p, `${p}-tm`, X, t.at + 0.2);
  lights(L, `${p}-tm`, t.at + 1, t);
  const T = beats([19, 24, 17, 15]).map((x) => g + x);
  L.push(`      tl.to("#${p}-rays", { rotation: 200, svgOrigin: "250 300", duration: ${r2(t.leave - t.at)}, ease: "none" }, ${t.at});`);
  loop(L, `#${p}-rays`, "opacity: 0.28", "opacity: 0.6", t.at, t, 1.6);
  flock(L, p, "bd", 4, t.at + 0.5, t, 1400, 11); glint(L, p, "dew", 6, t.at + 0.8, t);
  pose(L, p, "jessica", T[0] + 0.1, "think"); pop(L, `#${p}-s1`, T[0] + 0.1);
  pose(L, p, "chris", T[0] + 0.3, "think");
  pose(L, p, "chris", T[1], "point"); pop(L, `#${p}-s2`, T[1]); fade(L, `#${p}-s1`, T[1], 0, 0.3);
  shake(L, `#${p}-tm-c0`, T[1] + 0.2, 7); shake(L, `#${p}-tm-c0`, T[1] + 1.4, 7);
  pop(L, `#${p}-big`, T[1] + 1.6); open(L, p, "zr", T[1] + 1.8, 3.2); fling(L, p, "zb", T[1] + 1.8, 16, 230);
  pillIn(L, `#${p}-pill`, T[1] + 2.8);
  pose(L, p, "jessica", T[2], "show"); hop(L, q(p, "jessica"), T[2], 20, 1); emote(L, q(p, "jessica"), "wow", T[2] + 0.2, T[3]);
  pose(L, p, "chris", T[3], "cheer"); hop(L, q(p, "chris"), T[3], 26, 2); fling(L, p, "zb", T[3] + 0.2, 16, 230);
  again(t, T[3] + 4, 6, (s) => {
    L.push(`      tl.to("#${p}-b1", { y: -14, duration: 0.24, yoyo: true, repeat: 1 }, ${r2(s)});`, `      tl.to("#${p}-b2", { y: 14, duration: 0.24, yoyo: true, repeat: 1 }, ${r2(s + 0.6)});`);
    open(L, p, "zr", s + 0.9, 3.2); fling(L, p, "zb", s + 0.9, 16, 210);
    pose(L, p, "chris", s, "point"); pose(L, p, "chris", s + 2.4, "cheer"); pose(L, p, "jessica", s + 1, "think"); pose(L, p, "jessica", s + 3, "show");
  });
  return { svg, lines: L.join("\n") };
}

function springScene(p, t) {
  const { L, g } = start(t);
  const X = 936, Y = 26, S = 144, X1 = 420, X2 = 578;
  const svg = shell(p, `${outdoor(p, ["#2b2f63", "#6a62a8"], `${land(p, "M-60 350 Q240 300 520 350 Q840 306 1160 352 V600 H-60Z", "#4b5a86")}${land(p, "M-60 430 Q300 396 640 428 Q920 398 1160 430 V600 H-60Z", "#3f7a68")}`)}
    ${paper(p, tree(`${p}-tree`, 300, 446, 1.12, "pink"))}
    ${puff(p, X, 480)}${machine(p, X, 492, 0.98, "")}<g transform="translate(${X} 492) scale(0.98)">${kai(`${p}-scr1`, "晚", -44, -220, 88, { color: "#6E3A9E" })}<g id="${p}-scr2" opacity="0">${[..."今晚"].map((c, i) => kai(`${p}-sc${i}`, c, -84 + i * 82, -217, 82, { color: "#e0393e" })).join("")}</g></g>
    ${paper(p, `${cloud(`${p}-c1`, 140, 80, 1.25, "#8c8fbb")}${cloud(`${p}-c3`, 960, 70, 1.2, "#8c8fbb")}`)}
    ${rain(p, L, t, t.at + 0.3, { n: 30 })}${drifts(p, "pt", 12, ["#ffb7cf", "#ffc9db", "#ff9fc0"], [620, 520])}
    ${[[90, 470], [240, 492], [400, 466], [520, 496], [620, 470], [1050, 496]].map(([x, y], i) => ring(p, `rp${i}`, x, y, "#bfe0ff", 5, 0.3)).join("")}
    ${who(p, "jessica", 118, 508, 250)}${who(p, "chris", 726, 510, 262)}
    <g id="${p}-sq">${paper(p, square(X2, Y, S))}${kai(`${p}-wan`, "晚", X2, Y, S, { color: BLUE })}</g>
    <g id="${p}-sq0">${paper(p, `<rect x="${X1}" y="${Y}" width="${S}" height="${S}" rx="12" fill="#fff3c4"/>`)}<rect x="${X1 + 10}" y="${Y + 10}" width="${S - 20}" height="${S - 20}" rx="12" fill="none" stroke="#e0577f" stroke-width="6" stroke-dasharray="14 10"/>${words(X1 + S / 2, Y + S / 2 + 34, 100, "?", "#e0577f")}</g>
    <g id="${p}-jin" opacity="0">${paper(p, square(X1, Y, S))}${kai(`${p}-j`, "今", X1, Y, S, { color: PINK })}</g>
    ${b(p, "s1", 24, 176, 210, 110, "冇流星嘅？", 30)}${b(p, "s2", 500, 180, 240, 706, "呢度係春天！", 30)}${b(p, "s3", 500, 180, 240, 706, "加個「今」字！", 30)}
    ${pill(p, `${p}-pill`, X1 + S + 7, 204, "今日嘅夜晚 = 今晚", "#8a6bd1", 30)}
    ${ring(p, "jr", X1 + S / 2, Y + S / 2, "#ffe27a", 12)}${bits(p, "jb", X1 + S / 2, Y + S / 2, 16, { size: 13 })}${bits(p, "mb", X, 300, 14, { size: 12 })}${wash(p, "wash", "#fff3c4")}`);
  drawOn(L, p, t);
  ["jessica", "chris"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.3, t, 1.5 + i * 0.1));
  land2(L, p, `${p}-tm`, X, t.at + 0.2);
  lights(L, `${p}-tm`, t.at + 1, t);
  loop(L, `#${p}-c1`, "x: 0", "x: 46", t.at, t, 3.4); loop(L, `#${p}-c3`, "x: 0", "x: -46", t.at, t, 3.8);
  const T = beats([17, 26, 13, 18]).map((x) => g + x), D = T[3] + 1.6;
  drift(L, p, "pt", 12, t.at + 0.6, t);
  for (let i = 0; i < 6; i++) again(t, t.at + 0.6 + i * 0.31, 1.9, (at) => open(L, p, `rp${i}`, at, 0.9, 0.7), 45);
  pose(L, p, "jessica", T[0] + 0.1, "think"); pop(L, `#${p}-s1`, T[0] + 0.1); emote(L, q(p, "jessica"), "sad", T[0] + 2, T[1]);
  pose(L, p, "chris", T[0] + 0.2, "look");
  fade(L, `#${p}-s1`, T[1], 0, 0.3); pose(L, p, "chris", T[1], "cheer"); pose(L, p, "chris", T[1] + 1.2, "point"); pop(L, `#${p}-s2`, T[1] + 1.2);
  L.push(`      tl.to("#${p}-tree", { rotation: 2, svgOrigin: "300 446", duration: 0.3, yoyo: true, repeat: 11, ease: "sine.inOut" }, ${r2(T[1] + 2)});`);
  fade(L, `#${p}-s2`, T[2], 0, 0.25); pose(L, p, "jessica", T[2], "ready"); pose(L, p, "chris", T[2], "think"); shake(L, `#${p}-sq0`, T[2] + 0.6, 7);
  pose(L, p, "chris", T[3], "point"); hop(L, q(p, "chris"), T[3], 24, 1); pop(L, `#${p}-s3`, T[3]);
  L.push(`      tl.fromTo("#${p}-jin", { opacity: 0, y: -200, rotation: -30, svgOrigin: "${X1 + S / 2} ${Y + S / 2}" }, { opacity: 1, y: 0, rotation: 0, duration: 0.6, ease: "bounce.out", immediateRender: false }, ${r2(D)});`);
  open(L, p, "jr", D + 0.25, 3.4); fling(L, p, "jb", D + 0.25, 16, 220); light(L, p, D + 0.25, "wash", 0.45);
  // the screen now says 今晚, and the machine is ready to go
  fade(L, `#${p}-scr1`, D + 0.9, 0, 0.2); appear(L, `#${p}-scr2`, D + 1); fling(L, p, "mb", D + 1, 14, 230); rock(L, `${p}-tm`, D + 1, 11);
  fade(L, `#${p}-s3`, D + 1.4, 0, 0.3); pillIn(L, `#${p}-pill`, D + 1.5);
  pose(L, p, "chris", D + 1.4, "cheer"); pose(L, p, "jessica", D + 1.4, "show"); hop(L, q(p, "jessica"), D + 1.4, 22, 2);
  again(t, D + 6, 6, (s) => {
    [`${p}-jin`, `${p}-sq`].forEach((id, i) => L.push(`      tl.to("#${id}", { y: -14, duration: 0.24, yoyo: true, repeat: 1, ease: "power2.out" }, ${r2(s + i * 0.5)});`));
    open(L, p, "jr", s, 3.4); fling(L, p, "jb", s, 16, 200); fling(L, p, "mb", s + 1.2, 14, 220);
    pose(L, p, "chris", s, "point"); pose(L, p, "chris", s + 2.4, "cheer"); pose(L, p, "jessica", s + 0.6, "ready"); pose(L, p, "jessica", s + 2.8, "show");
  });
  return { svg, lines: L.join("\n") };
}

const LINE = [..."今晚有星有月"];
const STARS = [[70, 60, 15], [150, 160, 10], [44, 210, 12], [205, 54, 11], [262, 200, 9], [900, 190, 10], [1050, 230, 13], [830, 226, 12], [1060, 60, 11], [350, 228, 11], [720, 220, 9], [560, 236, 12]];
function tonightScene(p, t) {
  const { L, g } = start(t);
  const X = 950, S = 92, x0 = 550 - (LINE.length * (S + 10) - 10) / 2, Y = 34;
  const svg = shell(p, `${outdoor(p, ["#141a4a", "#3d4a96"], `${land(p, "M-60 350 Q200 280 480 340 Q800 290 1160 350 V600 H-60Z", "#2f3f7c")}${land(p, "M-60 430 Q300 390 620 424 Q900 396 1160 430 V600 H-60Z", "#2f6a62")}`)}
    ${paper(p, tree(`${p}-tree`, 110, 446, 1.1, "bare"))}
    ${STARS.map(([x, y, r], i) => star(`${p}-st${i}`, x, y, r * 1.25)).join("")}<g id="${p}-moonup">${moon(`${p}-moon`, 960, 104, 58)}</g>
    ${puff(p, X, 480)}${machine(p, X, 492, 0.92, "今晚")}
    <g transform="translate(${X + 78} 268)"><g id="${p}-nap">${parrot(p)}<circle cx="-8" cy="-86" r="8" fill="#4cb84c"/><path d="M-15 -85 Q-8 -79 -2 -85" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/></g>
      ${[0, 1, 2].map((i) => `<text id="${p}-zz${i}" x="${20 + i * 18}" y="${-104 - i * 20}" font-size="${22 + i * 7}" ${FONT} fill="#ffffff" opacity="0">z</text>`).join("")}</g>
    ${who(p, "chris", 660, 510, 262)}${who(p, "jessica", 300, 508, 254)}
    ${LINE.map((c, i) => `<g id="${p}-h${i}" opacity="0">${paper(p, square(x0 + i * (S + 10), Y, S))}${kai(`${p}-c${i}`, c, x0 + i * (S + 10), Y, S, { color: [PINK, PINK, INK, BLUE, INK, "#c9481f"][i] })}</g>`).join("")}
    ${meteor(p, "m0", 420, 214, 1.25)}${meteor(p, "m1", 700, 190, 0.8)}${meteor(p, "m2", 180, 190, 0.7)}${glints(p, "ff", [[60, 470], [220, 452], [400, 480], [520, 456], [600, 492], [770, 470]], "#e9ff9a", 10)}${bits(p, "wb", 300, 270, 14, { size: 12 })}
    ${b(p, "s1", 330, 168, 220, 336, "好多星星呀！", 30)}${b(p, "s3", 330, 168, 220, 336, "流星呀！許願！", 30)}${b(p, "s2", 566, 168, 210, 646, "棵樹冇花！", 30)}
    ${LINE.map((_, i) => bits(p, `ln${i}`, x0 + i * (S + 10) + S / 2, Y + S / 2, 5, { size: 9 })).join("")}`);
  drawOn(L, p, t);
  ["chris", "jessica"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.3, t, 1.5 + i * 0.1));
  L.push(`      tl.fromTo("#${p}-moonup", { y: 150 }, { y: 0, duration: ${r2(g - t.at + 2.5)}, ease: "power1.out" }, ${t.at});`);
  STARS.forEach((_, i) => loop(L, `#${p}-st${i}`, "opacity: 0.25, scale: 0.7", "opacity: 1, scale: 1.15", t.at + (i % 5) * 0.3, t, 0.9 + (i % 3) * 0.2, `, transformOrigin: "50% 50%"`));
  land2(L, p, `${p}-tm`, X, t.at + 0.2);
  L.push(`      tl.fromTo("#${p}-nap", { y: -420 }, { y: 0, duration: 0.7, ease: "bounce.out" }, ${r2(t.at + 0.2)});`);
  lights(L, `${p}-tm`, t.at + 1, t);
  for (let s = g, k = 0; s < t.leave - 2.4 && k < 24; s += 2.4, k++) [0, 1, 2].forEach((i) => { L.push(`      tl.fromTo("#${p}-zz${i}", { opacity: 0, y: 8 }, { opacity: 0.95, y: -6, duration: 0.6, immediateRender: false }, ${r2(s + i * 0.35)});`); L.push(`      tl.to("#${p}-zz${i}", { opacity: 0, duration: 0.3 }, ${r2(s + 1.7 + i * 0.1)});`); });
  const T = beats([14, 19, 9, 14, 24]).map((x) => g + x), R = T[4] + 5.5;
  glint(L, p, "ff", 6, t.at + 0.6, t, 0.8);
  pose(L, p, "chris", T[0] + 0.1, "look");
  pose(L, p, "jessica", T[0] + 0.1, "show"); hop(L, q(p, "jessica"), T[0] + 0.1, 28, 2); pop(L, `#${p}-s1`, T[0] + 0.2);
  fade(L, `#${p}-s1`, T[1], 0, 0.3); pose(L, p, "chris", T[1], "cheer"); hop(L, q(p, "chris"), T[1], 26, 2); pop(L, `#${p}-s2`, T[1] + 0.6);
  L.push(`      tl.to("#${p}-tree", { rotation: 2, svgOrigin: "110 446", duration: 0.3, yoyo: true, repeat: 7, ease: "sine.inOut" }, ${r2(T[1] + 1)});`);
  // the shooting star, then the wish
  fade(L, `#${p}-s2`, T[2] - 0.2, 0, 0.3); shoot(L, p, "m0", T[2] - 0.9, 1.3); pop(L, `#${p}-s3`, T[2] + 0.1); emote(L, q(p, "chris"), "wow", T[2] + 0.2, T[3]);
  pose(L, p, "jessica", T[2], "write"); shoot(L, p, "m1", T[2] + 1.2, 1); shoot(L, p, "m2", T[3] + 0.4, 1);
  fade(L, `#${p}-s3`, T[3], 0, 0.3); pose(L, p, "chris", T[3], "think");
  pose(L, p, "jessica", T[4], "show"); fling(L, p, "wb", T[4] + 0.2, 14, 200, 1.4); emote(L, q(p, "jessica"), "love", T[4] + 0.3, T[4] + 4); pose(L, p, "chris", T[4] + 2.4, "cheer");
  LINE.forEach((_, i) => { pop(L, `#${p}-h${i}`, R + i * 0.25); fling(L, p, `ln${i}`, R + 0.15 + i * 0.25, 5, 90); });
  again(t, T[4] + 1.6, 4.2, (at, k) => { shoot(L, p, `m${k % 3}`, at, 1.1); shoot(L, p, `m${(k + 1) % 3}`, at + 1.8, 0.9); });
  again(t, R + 4, 5.5, (s) => {
    LINE.forEach((_, i) => { L.push(`      tl.to("#${p}-h${i}", { y: -13, duration: 0.24, yoyo: true, repeat: 1, ease: "power2.out" }, ${r2(s + i * 0.45)});`); fling(L, p, `ln${i}`, s + i * 0.45, 5, 80); });
    pose(L, p, "chris", s, "point"); pose(L, p, "chris", s + 2.7, "cheer"); pose(L, p, "jessica", s, "ready"); pose(L, p, "jessica", s + 2.7, "show");
  });
  return { svg, lines: L.join("\n") };
}

// Back where they started, with Dan and Ryan. The day goes by in one page: the sun sets, the lights of the sky come on.
const HOME_STARS = [[70, 70, 14], [170, 130, 10], [268, 56, 12], [380, 118, 9], [470, 48, 13], [600, 110, 10], [700, 40, 12], [790, 120, 9], [880, 60, 12], [1040, 150, 13], [320, 180, 8], [540, 176, 9]];
function homeScene(p, t) {
  const { L, g } = start(t);
  const T = beats([14, 16, 17, 14, 18]).map((x) => g + x), N = T[2] + 0.6, X = 985;
  const hills = (a, c) => `<path d="M-60 350 Q200 280 480 340 Q800 290 1160 350 V600 H-60Z" fill="${a}"/><path d="M-60 430 Q300 390 620 424 Q900 396 1160 430 V600 H-60Z" fill="${c}"/>`;
  const svg = shell(p, `${outdoor(p, ["#9fdcf7", "#eaf8ff"], `
      <g id="${p}-dusk" opacity="0"><defs><linearGradient id="${p}-dk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d5bb0"/><stop offset="0.6" stop-color="#ff9a6b"/><stop offset="1" stop-color="#ffd59a"/></linearGradient></defs><rect x="-60" y="-60" width="1220" height="660" fill="url(#${p}-dk)"/></g>
      <g id="${p}-night" opacity="0"><defs><linearGradient id="${p}-nt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141a4a"/><stop offset="1" stop-color="#3d4a96"/></linearGradient></defs><rect x="-60" y="-60" width="1220" height="660" fill="url(#${p}-nt)"/></g>
      ${HOME_STARS.map(([x, y, r], i) => `<g id="${p}-sg${i}" opacity="0">${star(`${p}-st${i}`, x, y, r)}</g>`).join("")}
      ${["m0", "m1", "m2", "m3", "m4"].map((k, i) => meteor(p, k, [250, 520, 760, 130, 640][i], [190, 150, 200, 130, 70][i], [1.1, 0.8, 0.95, 0.7, 0.75][i])).join("")}
      <g id="${p}-mn" opacity="0">${moon(`${p}-moon`, 930, 96, 48)}</g><g id="${p}-set">${sun(`${p}-sun`, 640, 96, 48)}</g><g id="${p}-cls">${cloud(`${p}-cl1`, 330, 86, 0.8)}${cloud(`${p}-cl2`, 830, 120, 0.6)}</g>
      ${land(p, "M-60 350 Q200 280 480 340 Q800 290 1160 350 V600 H-60Z", "#bfe5a8")}${land(p, "M-60 430 Q300 390 620 424 Q900 396 1160 430 V600 H-60Z", "#93cf7e")}
      <g id="${p}-dark" opacity="0">${hills("#2f3f7c", "#2f6a62")}</g>`)}
    ${paper(p, tree(`${p}-tree`, 60, 446, 1.05, "bare"))}
    ${puff(p, X, 470)}${machine(p, X, 478, 0.72, "今天")}
    ${glints(p, "ff", [[120, 470], [250, 490], [380, 462], [545, 486], [680, 464], [800, 492]], "#e9ff9a", 10)}
    ${who(p, "jessica", 230, 508, 242)}${who(p, "chris", 420, 510, 256)}${who(p, "ryan", 620, 510, 250, false, 2)}${who(p, "dan", 800, 508, 232, false, 0)}
    <g transform="translate(466 372) scale(0.62)"><g id="${p}-fly">${parrot(p)}</g></g>
    ${bits(p, "bb", 466, 330, 12, { size: 10 })}
    ${b(p, "s1", 300, 172, 240, 430, "今晚有流星！", 32)}${b(p, "s2", 520, 172, 230, 630, "坐唔坐得晒？", 32)}${b(p, "s3", 120, 172, 270, 240, "一齊等天黑！", 34)}${b(p, "s4", 660, 178, 240, 800, "好多流星呀！", 32)}
    ${pill(p, `${p}-pill`, 550, 44, "一齊睇，最開心！", "#e0577f", 34)}`);
  drawOn(L, p, t);
  ["jessica", "chris", "ryan", "dan"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.08));
  land2(L, p, `${p}-tm`, X, t.at + 0.2); lights(L, `${p}-tm`, t.at + 1, t);
  L.push(`      tl.set("#${p}-fly", { x: 860, y: -100 }, ${t.at});`);
  loop(L, `#${p}-cls`, "x: 0", "x: 40", t.at, t, 4);
  pose(L, p, "chris", T[0] + 0.1, "point"); hop(L, q(p, "chris"), T[0] + 0.1, 24, 2); pop(L, `#${p}-s1`, T[0] + 0.1); emote(L, q(p, "dan"), "wow", T[0] + 1, T[1]);
  fade(L, `#${p}-s1`, T[1], 0, 0.25); pose(L, p, "ryan", T[1], "oops"); pop(L, `#${p}-s2`, T[1] + 0.6);
  fade(L, `#${p}-s2`, T[2], 0, 0.25); pose(L, p, "jessica", T[2], "show"); hop(L, q(p, "jessica"), T[2], 24, 2); pop(L, `#${p}-s3`, T[2] + 0.1); pose(L, p, "chris", T[2] + 1, "look");
  // the day goes by
  L.push(`      tl.to("#${p}-set", { x: -330, y: 330, duration: 2.3, ease: "power1.in" }, ${r2(N)});`, `      tl.to("#${p}-set", { opacity: 0, duration: 0.2 }, ${r2(N + 2.1)});`);
  appear(L, `#${p}-dusk`, N, 1.4); appear(L, `#${p}-night, #${p}-dark`, N + 2.1, 1.7);
  L.push(`      tl.to("#${p}-cls", { opacity: 0.12, duration: 1.4 }, ${r2(N + 1.7)});`);
  L.push(`      tl.fromTo("#${p}-mn", { opacity: 0, y: 200 }, { opacity: 1, y: 0, duration: 1.8, ease: "power2.out", immediateRender: false }, ${r2(N + 2)});`);
  HOME_STARS.forEach((_, i) => { appear(L, `#${p}-sg${i}`, N + 2.6 + i * 0.12, 0.4); loop(L, `#${p}-st${i}`, "opacity: 0.35, scale: 0.75", "opacity: 1, scale: 1.2", N + 2.6 + i * 0.12, t, 0.9 + (i % 3) * 0.2, `, transformOrigin: "50% 50%"`); });
  glint(L, p, "ff", 6, N + 3, t, 0.8);
  // the shooting stars
  fade(L, `#${p}-s3`, T[3], 0, 0.25); pose(L, p, "dan", T[3], "stretch"); hop(L, q(p, "dan"), T[3], 26, 2); pop(L, `#${p}-s4`, T[3] + 0.8);
  again(t, T[3] + 0.2, 3.4, (at, k) => [0, 1, 2, 3, 4].forEach((i) => shoot(L, p, `m${(i + k) % 5}`, at + i * 0.62, 0.95)), 14);
  pose(L, p, "ryan", T[3] + 1.4, "approve"); hop(L, q(p, "ryan"), T[3] + 1.4, 22, 2);
  // Bobo sits on Chris's shoulder this time, not on the keys
  fade(L, `#${p}-s4`, T[4], 0, 0.25); pose(L, p, "chris", T[4], "look"); flap(L, p, T[4], 10);
  L.push(`      tl.to("#${p}-fly", { x: 0, y: 0, duration: 1.5, ease: "power1.inOut" }, ${r2(T[4])});`);
  fling(L, p, "bb", T[4] + 1.6, 12, 110); pose(L, p, "chris", T[4] + 1.8, "point"); pillIn(L, `#${p}-pill`, T[4] + 3.6);
  again(t, T[4] + 5, 6, (s) => {
    ["jessica", "chris", "ryan", "dan"].forEach((w, i) => { if (w !== "chris") hop(L, q(p, w), s + i * 0.3, 22, 1); });
    pose(L, p, "jessica", s, "show"); pose(L, p, "jessica", s + 3, "ready"); pose(L, p, "ryan", s + 0.6, "approve"); pose(L, p, "ryan", s + 3.4, "boast"); pose(L, p, "dan", s + 0.9, "stretch"); pose(L, p, "dan", s + 3.6, "clap");
    flap(L, p, s + 1, 5);
  });
  return { svg, lines: L.join("\n") };
}

// ---- The character cards --------------------------------------------------------------------------------------------------
const chrisCard = (ch, rule, color, speak, extra = {}) => strokeCard(ch, strokeFx({ rule, color, speak, actor: "chris", busy: "point", idle: "look", done: "cheer", ...extra }));
// Something in the sky over the lead's head once the character is written.
const above = (draw) => ({
  props: (p) => `<g id="${p}-up" opacity="0">${draw(p)}</g>`,
  act: (L, p, at) => pop(L, `#${p}-up`, at),
  reset: (L, p, at) => fade(L, `#${p}-up`, at, 0, 0.3),
});
const ri = chrisCard("日", "最後一橫，封口", PINK, "太陽出嚟喇！", above((p) => sun(`${p}-sun`, 740, 216, 34)));
const yue = chrisCard("月", "底下唔封口", "#8a6bd1", "月亮出嚟喇！", above((p) => moon(`${p}-moon`, 740, 216, 38)));
const zao = chrisCard("早", "日 + 十 = 早", BLUE, "早晨！");
const nian = chrisCard("年", "最後先寫長豎", "#c9481f", "新年快樂！", { per: 0.6 });
const jin = chrisCard("今", "人字下面，兩筆", PINK, "就係而家！");

const poseChris = (a, z) => [["chris", 0.2, a], ["chris", 2.7, z]];
const ming = joinCard("明", "月", joinFx({
  left: "日", split: 4, speak: "好光呀！",
  picture: (p) => `<g id="${p}-lamp" opacity="0.2">${sun(`${p}-sun`, 530, 250, 34)}${moon(`${p}-moon`, 700, 250, 34)}</g>${who(p, "chris", 615, 588, 280)}`,
  poses: poseChris("think", "cheer"),
  act: (L, p, at) => { L.push(`      tl.fromTo("#${p}-lamp", { opacity: 0.2 }, { opacity: 1, duration: 0.3, yoyo: true, repeat: 4, immediateRender: false }, ${r2(at)});`); hop(L, q(p, "chris"), at, 22, 1); },
}));
const clock = (id, x, y, r) => `<g id="${id}"><circle cx="${x}" cy="${y}" r="${r}" fill="#54ADF4"/><circle cx="${x}" cy="${y}" r="${r * 0.84}" fill="#ffffff"/>${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} ${x} ${y})" d="M${x} ${y - r * 0.76} v${r * (i % 3 ? 0.08 : 0.16)}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`).join("")}<path id="${id}-h" d="M${x} ${y} v${-r * 0.42}" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path id="${id}-m" d="M${x} ${y} v${-r * 0.64}" stroke="#e0393e" stroke-width="7" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="8" fill="${INK}"/></g>`;
const turnClock = (L, p, x, y, at, d = 2.4, h = 90) => L.push(`      tl.fromTo("#${p}-clk-m", { rotation: 0 }, { rotation: ${h * 12}, svgOrigin: "${x} ${y}", duration: ${d}, ease: "power1.inOut", immediateRender: false }, ${r2(at)});`, `      tl.fromTo("#${p}-clk-h", { rotation: 0 }, { rotation: ${h}, svgOrigin: "${x} ${y}", duration: ${d}, ease: "power1.inOut", immediateRender: false }, ${r2(at)});`);
const shi = joinCard("時", "寺", joinFx({
  left: "日", split: 4, speak: "幾多點呀？",
  picture: (p) => `${paper(p, clock(`${p}-clk`, 712, 250, 66))}${who(p, "chris", 580, 588, 280)}`,
  poses: poseChris("look", "point"), act: (L, p, at) => turnClock(L, p, 712, 250, at, 2.2, 90),
}));
const wan = joinCard("晚", "免", joinFx({
  left: "日", split: 4, speak: "天黑喇！",
  picture: (p) => `${frame(p, "sky", 490, 190, 280, 170, "#26306e", `${moon(`${p}-moon`, 700, 250, 34)}${star(`${p}-s0`, 530, 236, 13)}${star(`${p}-s1`, 600, 300, 10)}${star(`${p}-s2`, 616, 226, 9)}`)}${who(p, "chris", 590, 588, 250)}`,
  poses: poseChris("think", "cheer"),
  act: (L, p, at) => { L.push(`      tl.fromTo("#${p}-moon", { y: 110 }, { y: 0, duration: 0.9, ease: "power2.out", immediateRender: false }, ${r2(at - 0.4)});`); [0, 1, 2].forEach((i) => pop(L, `#${p}-s${i}`, at + 0.5 + i * 0.25)); },
}));
const xing = joinCard("星", "生", joinFx({
  left: "日", split: 4, tall: true, speak: "星星呀！",
  picture: (p) => `${[[505, 250, 20], [592, 208, 15], [690, 220, 22], [744, 300, 14]].map(([x, y, r], i) => star(`${p}-s${i}`, x, y, r, "#f5b820")).join("")}${who(p, "jessica", 625, 588, 280)}`,
  poses: [["jessica", 0.2, "think"], ["jessica", 2.7, "show"]],
  act: (L, p, at) => { [0, 1, 2, 3].forEach((i) => pop(L, `#${p}-s${i}`, at + i * 0.25)); hop(L, q(p, "jessica"), at + 0.4, 22, 1); },
}));
const chun = joinCard("春", "日", joinFx({
  split: 5, tall: true, rule: "春字下面有個「日」", speak: "開花喇！",
  picture: (p) => `${paper(p, tree(`${p}-tree`, 668, 588, 1.12, "pink"))}${who(p, "jessica", 555, 588, 255)}`,
  poses: [["jessica", 0.2, "ready"], ["jessica", 2.7, "show"]],
  act: (L, p, at) => L.push(`      tl.fromTo("#${p}-tree", { rotation: -3 }, { rotation: 3, svgOrigin: "668 588", duration: 0.35, yoyo: true, repeat: 5, ease: "sine.inOut", immediateRender: false }, ${r2(at)});`),
}));

// ---- The words ----------------------------------------------------------------------------------------------------------------
// A tear-off calendar: the page 今天 flies away and 明天 is underneath.
const calendar = (p, x, y, under, over) => `${paper(p, `<rect x="${x}" y="${y}" width="250" height="250" rx="18" fill="#ffffff"/>`)}${words(x + 125, y + 172, 74, under)}
  <g id="${p}-leaf">${over ? `<rect x="${x + 6}" y="${y + 50}" width="238" height="190" rx="10" fill="#fff9e8" stroke="#e4d9c4" stroke-width="3"/>${words(x + 125, y + 172, 74, over, "#9a8f80")}` : ""}</g>
  <path d="M${x} ${y + 60} V${y + 18} Q${x} ${y} ${x + 18} ${y} H${x + 232} Q${x + 250} ${y} ${x + 250} ${y + 18} V${y + 60}Z" fill="#e0393e"/><path d="M${x + 60} ${y - 12} V${y + 18} M${x + 190} ${y - 12} V${y + 18}" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>`;
const tearOff = (L, p, x, y, at) => L.push(`      tl.fromTo("#${p}-leaf", { opacity: 1, x: 0, y: 0, rotation: 0, svgOrigin: "${x + 125} ${y + 60}" }, { opacity: 0, x: 160, y: 120, rotation: 50, duration: 0.9, ease: "power1.in", immediateRender: false }, ${r2(at)});`);
const mingtian = wordCard("明天", wordFx()({
  mine: ["明"], picture: (p) => `${calendar(p, 170, 296, "明天", "今天")}${who(p, "chris", 580, 590, 290)}`,
  poses: [["chris", 0.2, "think"], ["chris", 1.8, "point"], ["chris", 3.6, "cheer"]], act: (L, p, at) => tearOff(L, p, 170, 296, at + 0.6),
}));
const zaoshang = wordCard("早上", wordFx()({
  mine: ["早"], color: "#c9481f",
  picture: (p) => `${frame(p, "sky", 120, 272, 330, 290, "#ffd9a8", `<g id="${p}-up">${sun(`${p}-sun`, 285, 400, 56)}</g><path d="M100 480 Q200 440 300 476 Q400 440 470 480 V600 H100Z" fill="#93cf7e"/>`)}${who(p, "jessica", 600, 590, 290)}`,
  poses: [["jessica", 0.2, "ready"], ["jessica", 1.8, "show"]],
  act: (L, p, at) => L.push(`      tl.fromTo("#${p}-up", { y: 150 }, { y: 0, duration: 1.5, ease: "power1.out", immediateRender: false }, ${r2(at)});`),
}));
const wanshang = wordCard("晚上", wordFx()({
  mine: ["晚"], color: BLUE,
  picture: (p) => `${frame(p, "sky", 120, 272, 330, 290, "#26306e", `<g id="${p}-up">${moon(`${p}-moon`, 320, 370, 48)}</g>${[[170, 330, 13], [226, 392, 10], [190, 452, 11], [400, 460, 12], [406, 320, 9]].map(([x, y, r], i) => star(`${p}-s${i}`, x, y, r)).join("")}<path d="M100 520 Q200 490 300 518 Q400 490 470 520 V600 H100Z" fill="#3c4f7c"/>`)}${who(p, "chris", 600, 590, 290)}`,
  poses: [["chris", 0.2, "look"], ["chris", 1.8, "point"], ["chris", 3.8, "cheer"]],
  act: (L, p, at) => { L.push(`      tl.fromTo("#${p}-up", { y: 180 }, { y: 0, duration: 1.4, ease: "power1.out", immediateRender: false }, ${r2(at)});`); [0, 1, 2, 3, 4].forEach((i) => pop(L, `#${p}-s${i}`, at + 0.9 + i * 0.2)); },
}));
const shijian = wordCard("時間", wordFx()({
  mine: ["時"], color: "#8a6bd1",
  picture: (p) => `${paper(p, clock(`${p}-clk`, 285, 422, 130))}${who(p, "ryan", 590, 590, 290)}`,
  poses: [["ryan", 0.2, "boast"], ["ryan", 1.4, "rush"], ["ryan", 3.8, "approve"]], act: (L, p, at) => turnClock(L, p, 285, 422, at, 3, 120),
}));
const xingxing = wordCard("星星", wordFx()({
  color: BLUE,
  picture: (p) => `${frame(p, "sky", 110, 272, 350, 290, "#26306e", [[160, 330, 20], [240, 306, 13], [326, 344, 22], [410, 314, 14], [200, 420, 15], [286, 440, 18], [386, 424, 16], [150, 510, 13], [250, 526, 12], [350, 516, 19], [430, 500, 11]].map(([x, y, r], i) => star(`${p}-s${i}`, x, y, r)).join(""))}${who(p, "jessica", 610, 590, 290)}`,
  poses: [["jessica", 0.2, "think"], ["jessica", 1.6, "show"]],
  act: (L, p, at) => Array.from({ length: 11 }, (_, i) => L.push(`      tl.fromTo("#${p}-s${i}", { scale: 1 }, { scale: 1.4, transformOrigin: "50% 50%", duration: 0.28, yoyo: true, repeat: 1, immediateRender: false }, ${r2(at + i * 0.18)});`)),
}));
const chuntian = wordCard("春天", wordFx()({
  mine: ["春"], picture: (p) => `${paper(p, tree(`${p}-tree`, 250, 588, 1.22, "pink"))}${["#ffb7cf", "#ff9fc0", "#ffc9db", "#ffb7cf"].map((c, i) => `<ellipse id="${p}-pt${i}" cx="${180 + i * 62}" cy="330" rx="8" ry="11" fill="${c}" opacity="0"/>`).join("")}${who(p, "dan", 580, 590, 290, false, 3)}`,
  poses: [["dan", 0.2, "clap"], ["dan", 1.6, "stretch"], ["dan", 4, "clap"]],
  act: (L, p, at) => [0, 1, 2, 3].forEach((i) => L.push(`      tl.fromTo("#${p}-pt${i}", { opacity: 1, x: 0, y: 0, rotation: 0 }, { opacity: 0.9, x: ${50 + i * 12}, y: 240, rotation: 260, transformOrigin: "50% 50%", duration: 2.2, ease: "sine.in", immediateRender: false }, ${r2(at + i * 0.4)});`)),
}));
const jintian = wordCard("今天", wordFx()({
  mine: ["今"], picture: (p) => `${calendar(p, 170, 296, "今天", "")}<circle id="${p}-ring" cx="295" cy="440" r="98" fill="none" stroke="#e0577f" stroke-width="10" stroke-dasharray="620" stroke-dashoffset="620"/>${who(p, "ryan", 590, 590, 290)}`,
  poses: [["ryan", 0.2, "boast"], ["ryan", 1.8, "rush"], ["ryan", 3.4, "approve"]],
  act: (L, p, at) => L.push(`      tl.fromTo("#${p}-ring", { attr: { "stroke-dashoffset": 620 } }, { attr: { "stroke-dashoffset": 0 }, duration: 1.1, ease: "power1.inOut", immediateRender: false }, ${r2(at + 0.3)});`),
}));
const jinnian = wordCard("今年", wordFx()({
  color: "#c9481f",
  picture: (p) => `<g id="${p}-sign">${paper(p, `<rect x="130" y="304" width="310" height="150" rx="16" fill="#ffffff"/><rect x="252" y="452" width="22" height="140" fill="#9a6a44"/><rect x="300" y="452" width="22" height="140" fill="#9a6a44"/>`)}${words(285, 404, 66, "小一課室", "#2f7fc4")}</g>${who(p, "dan", 570, 590, 290, false, 3)}`,
  poses: [["dan", 0.2, "rest"], ["dan", 1.5, "stretch"], ["dan", 4.2, "clap"]],
  act: (L, p, at) => { hop(L, `#${p}-sign`, at, 12, 1); hop(L, q(p, "dan"), at + 0.6, 22, 2); },
}));

// ---- The quizzes ------------------------------------------------------------------------------------------------------------------
const quizWan = blankQuiz("", "上有月亮", ["時", "晚"], { poses: ["think", "look"], picture: (p) => `${frame(p, "sky", 190, 370, 260, 190, "#26306e", `${moon(`${p}-moon`, 380, 440, 36)}<path d="M180 530 Q300 500 460 530 V600 H180Z" fill="#3c4f7c"/>`)}` });
const quizMing = blankQuiz("", "天見！", ["早", "大", "明"], { poses: ["point", "cheer"], picture: (p) => `<g transform="translate(110 100) scale(.78)">${calendar(p, 170, 340, "", "")}</g>${words(341, 490, 80, "?", "#8a6bd1")}` });
const quizXing = blankQuiz("滿天都是", "星", ["早", "星", "你"], { actor: "jessica", poses: ["think", "ready"], picture: (p) => frame(p, "sky", 170, 366, 300, 196, "#26306e", `${moon(`${p}-moon`, 410, 430, 30)}<path d="M160 540 Q300 510 480 540 V600 H160Z" fill="#3c4f7c"/>`) });

export const HANZI_P1_2_SCENES = {
  "p1-2-machine": machineScene, "p1-2-morning": morningScene, "p1-2-spring": springScene, "p1-2-tonight": tonightScene, "p1-2-home": homeScene,
  "p1-2-s-ri": ri, "p1-2-s-yue": yue, "p1-2-s-zao": zao, "p1-2-s-nian": nian, "p1-2-s-jin": jin,
  "p1-2-j-ming": ming, "p1-2-j-shi": shi, "p1-2-j-wan": wan, "p1-2-j-xing": xing, "p1-2-j-chun": chun,
  "p1-2-w-mingtian": mingtian, "p1-2-w-zaoshang": zaoshang, "p1-2-w-wanshang": wanshang, "p1-2-w-shijian": shijian,
  "p1-2-w-xingxing": xingxing, "p1-2-w-chuntian": chuntian, "p1-2-w-jintian": jintian, "p1-2-w-jinnian": jinnian,
  "p1-2-q-wan": quizWan, "p1-2-q-ming": quizMing, "p1-2-q-xing": quizXing,
  "p1-2-a-hello": helloFrom("chris"), "p1-2-a-say": saySentence("chris", ["今", "早", "晚", "春", "明", "年"]),
  "icon-p1-ri": writeIcon("日", PINK), "icon-p1-ming": joinIcon("明", 4), "icon-p1-shi": joinIcon("時", 4), "icon-p1-jin": writeIcon("今", "#8a6bd1"),
};
