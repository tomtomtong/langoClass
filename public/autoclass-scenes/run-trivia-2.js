import { KIT, iconOf } from "./hanzi-kai.js";
import { loop, words, beats, again, bits, fling, ring, open, wash } from "./hanzi-p1-props.js";
import { runner } from "./runner.js";
import { pose, who, RED, PURPLE, BLUE, PINK, GREEN, GOLD, to, from, set, b, css, track, tablet, puff, plain, ground, nod, tileFloor, talks, tot, TOTS, panel, tickMark, turnArrow } from "./run-trivia-props.js";
// Running trivia, lesson 2: 「對手唔郁，跑步會點？」 (lessons/run-trivia-2-arms.json). Jessica is the lead: her pineapple suit has
// no holes for the arms, so she cannot run straight, until Ryan has tried it out and Chris has cut two holes.
//   run2-hello    the pineapple waddles in           run2-legs, run2-arms, run2-straight   three cards seen from above
//   run2-wobble   it runs, tips and lands on a mat   run2-pick     which hand goes forward?
//   run2-guess    three ways to hold the arms        run2-parade   arms out, and a lap with the first years
//   run2-test     Ryan on a running machine: 100, 103 and 113 bars of battery
//   run2-try      march with arms and without
const { INK, CREAM, r2, drawOn, room, paper, q, breathe, hop, emote, pop, fade, pill, pillIn, confetti, shell, start } = KIT;

// ---- The pineapple suit ---------------------------------------------------------------------------------------------------------
const LEAF = [[-46, -30, -34], [-26, -52, -18], [0, -66, 0], [26, -52, 18], [46, -30, 34]];
// The face is a registered, independently selectable cell inside the costume opening.
const suit = (arms) => ({ arm }) => {
  const body = "M0 -238 C66 -238 92 -170 92 -104 C92 -30 58 22 0 22 C-58 22 -92 -30 -92 -104 C-92 -170 -66 -238 0 -238Z";
  const leaves = LEAF.map(([x, y, a], i) => `<path transform="translate(${x * 0.55} -226) rotate(${a})" d="M-15 8 Q-20 ${y - 6} 0 ${y - 34} Q20 ${y - 6} 15 8Z" fill="${i % 2 ? "#5bb05a" : "#3f9a4f"}" stroke="${CREAM}" stroke-width="5" stroke-linejoin="round"/>`).join("");
  const grid = Array.from({ length: 8 }, (_, i) => `M${-150 + i * 40} 30 L${10 + i * 40} -250 M${150 - i * 40} 30 L${-10 - i * 40} -250`).join(" ");
  return `${arms ? `<g transform="translate(60 -92)">${arm("r", true)}</g>` : ""}${leaves}<path d="${body}" fill="${CREAM}" stroke="${CREAM}" stroke-width="13"/><path d="${body}" fill="#F7B733"/><clipPath id="@-pc"><path d="${body}"/></clipPath><g clip-path="url(#@-pc)"><path d="${grid}" stroke="#d98e1f" stroke-width="5" fill="none"/><path d="M-96 -60 Q-70 24 0 26 Q70 24 96 -60 V60 H-96Z" fill="#d98e1f" opacity="0.28"/></g>
    <circle cx="8" cy="-150" r="62" fill="#5bb05a"/><circle cx="8" cy="-150" r="55" fill="#fff3dc"/><clipPath id="@-fc"><circle cx="8" cy="-150" r="55"/></clipPath><g clip-path="url(#@-fc)"><defs><pattern id="@-face" width="1" height="1" viewBox="${arms ? 7 : 4} 0 1 1"><image href="/assets/autoclass/story-poses/jessica-run.webp" width="9" height="1"/></pattern></defs><rect x="-116" y="-219" width="248" height="248" fill="url(#@-face)"/></g>
    ${arms ? `<ellipse cx="30" cy="-84" rx="19" ry="17" fill="#8a5a1c"/><g transform="translate(30 -84)">${arm("l", false)}</g>` : `<path d="M-40 -62 q40 16 84 0" stroke="#d98e1f" stroke-width="6" fill="none" stroke-linecap="round"/>`}`;
};
const pine = (p, key, x, y, s, { arms = false, ...o } = {}) => runner(p, key, "jessica", x, y, s, { ...o, costume: suit(arms) }).replaceAll("@-", `${p}-${key}-`);
const mat = (p, x, y) => paper(p, `<path d="M${x - 150} ${y - 34} H${x + 150} L${x + 176} ${y} H${x - 176}Z" fill="#54ADF4"/><path d="M${x - 176} ${y} H${x + 176} V${y + 22} H${x - 176}Z" fill="#2f7fc4"/>`);

// ---- Page 1: hello ------------------------------------------------------------------------------------------------------------
function helloScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${track(p)}${who(p, "ryan", 660, 508, 222)}${who(p, "dan", 815, 508, 212, false, 3)}${who(p, "chris", 970, 508, 222)}
    ${pine(p, "pa", 320, 508, 1.05, { gait: "walk", dur: 1, wobble: 7 })}${puff(p, "pf", 320, 500)}
    ${b(p, "say", 420, 62, 330, 452, "你好！我係大菠蘿！", 32)}${b(p, "say2", 800, 168, 150, 820, "你好！", 30, "#E3F7F1")}`);
  drawOn(L, p, t);
  ["ryan", "dan", "chris"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  again(t, g, 11, (at, k) => {
    if (k) to(L, `#${p}-pa`, "opacity: 1, duration: 0.1", at);
    from(L, `#${p}-pa`, "x: -520", `x: 0, duration: 2.4, ease: "none"`, at);
    fling(L, p, "pf", at + 2.4, 9, 80, 0.6);
    hop(L, `#${p}-pa`, at + 2.5, 26, 2);
    pop(L, `#${p}-say`, at + 2.7);
    pop(L, `#${p}-say2`, at + 4.2);
    [["ryan", "approve"], ["dan", "stretch"], ["chris", "cheer"]].forEach(([w, a], i) => { pose(L, p, w, at + 4.1 + i * 0.2, a); hop(L, q(p, w), at + 4.1 + i * 0.2, 20, 2); });
    [["ryan", "boast"], ["dan", "clap"], ["chris", "look"]].forEach(([w, a]) => pose(L, p, w, at + 9, a));
    to(L, `#${p}-say, #${p}-say2`, "opacity: 0, duration: 0.3", at + 9.6);
  }, 6);
  return { svg, lines: L.join("\n") };
}

// ---- Page 2: the pineapple falls ------------------------------------------------------------------------------------------------
function wobbleScene(p, t) {
  const { L, g } = start(t);
  const T = beats([10, 23, 15, 13, 10, 15]).map((s) => s + g);
  const svg = shell(p, `${track(p, { run: true })}${mat(p, 560, 486)}
    ${who(p, "ryan", 160, 510, 232)}${who(p, "chris", 950, 510, 232)}
    ${talks(p, "jessica", `<g id="${p}-go">${pine(p, "pa", 400, 486, 0.98, { dur: 0.66, wobble: 13 })}</g><g id="${p}-sit" opacity="0">${pine(p, "pb", 560, 480, 0.98, { gait: "walk", still: 0.3 })}</g>`)}
    ${puff(p, "pf", 640, 470)}${bits(p, "sp", 640, 330, 14, { size: 14 })}${ring(p, "r", 620, 480, "#ffffff", 10, 0.3)}
    ${pill(p, `${p}-oh`, 330, 76, "哎呀！", PINK, 48)}${pill(p, `${p}-no`, 790, 96, "冇手窿！", PURPLE, 44)}
    <g id="${p}-a1" opacity="0">${turnArrow(`${p}-a1i`, 560, 320, 140, 200, 160, "#d8453a", 12)}</g><g id="${p}-a2" opacity="0">${turnArrow(`${p}-a2i`, 560, 320, 140, -20, 20, "#d8453a", 12)}</g>
    ${b(p, "ask", 190, 110, 330, 200, "跑步用腳㗎喎？", 34)}`);
  drawOn(L, p, t);
  ["ryan", "chris"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.12));
  // 1. over it goes
  to(L, `#${p}-go`, `rotation: 84, x: 40, y: -84, svgOrigin: "400 486", duration: 0.55, ease: "power2.in"`, g - 0.1);
  open(L, p, "r", g + 0.42, 5, 0.7); fling(L, p, "pf", g + 0.42, 9, 170, 0.9); fling(L, p, "sp", g + 0.45, 14, 200);
  to(L, `#${p}-go`, `y: -130, duration: 0.2, yoyo: true, repeat: 1, ease: "power2.out"`, g + 0.47);
  // Once the suit hits the mat the legs stop pedalling.
  set(L, `#${p}-pa *`, "animationPlayState: 'paused'", g + 0.47);
  pillIn(L, `#${p}-oh`, g + 0.5);
  pose(L, p, "ryan", g + 0.4, "oops"); pose(L, p, "chris", g + 0.4, "worry");
  to(L, `#${p}-go`, "opacity: 0, duration: 0.2", T[1] + 0.4);
  from(L, `#${p}-sit`, "opacity: 0, rotation: 60, svgOrigin: '560 480'", `opacity: 1, rotation: 0, duration: 0.6, ease: "back.out(1.5)"`, T[1] + 0.4);
  // 2. Ryan comes over
  from(L, q(p, "ryan"), "x: 0", `x: 130, duration: 0.8, ease: "power1.inOut"`, T[1]);
  emote(L, q(p, "ryan"), "q", T[1] + 1, T[2]);
  to(L, `#${p}-oh`, "opacity: 0, duration: 0.2", T[2]);
  // Jessica listens, beams with relief, then looks down at her stuck arms.
  set(L, `#${p}-pb-face`, "attr: {viewBox: '5 0 1 1'}", T[1] + 0.4);
  set(L, `#${p}-pb-face`, "attr: {viewBox: '6 0 1 1'}", T[2]);
  hop(L, `#${p}-sit`, T[2], 14, 1);
  set(L, `#${p}-pb-face`, "attr: {viewBox: '4 0 1 1'}", T[2] + 1.5);
  pose(L, p, "ryan", T[2] + 0.35, "think");
  pillIn(L, `#${p}-no`, T[2] + 1.6);
  // 4. Chris looks at the suit; 5. she wriggles
  from(L, q(p, "chris"), "x: 0", `x: -130, duration: 0.8, ease: "power1.inOut"`, T[3]);
  pose(L, p, "chris", T[3], "point");
  from(L, `#${p}-sit`, "rotation: -5, svgOrigin: '560 480'", `rotation: 5, duration: 0.14, yoyo: true, repeat: 13, ease: "sine.inOut"`, T[4]);
  to(L, `#${p}-sit`, "rotation: 0, duration: 0.15", T[4] + 2);
  fade(L, `#${p}-a1, #${p}-a2`, T[4] + 0.2); fade(L, `#${p}-a1, #${p}-a2`, T[5], 0);
  // 6. and Ryan's question stays
  to(L, `#${p}-no`, "opacity: 0, duration: 0.2", T[5]);
  pose(L, p, "ryan", T[5], "think");
  pop(L, `#${p}-ask`, T[5] + 0.2);
  again(t, T[5] + 3, 3.4, (at, k) => { from(L, `#${p}-sit`, "rotation: 0, svgOrigin: '560 480'", `rotation: ${k % 2 ? 7 : -7}, duration: 0.35, yoyo: true, repeat: 3, ease: "sine.inOut"`, at); emote(L, q(p, k % 2 ? "ryan" : "chris"), "q", at, at + 2); pose(L, p, "chris", at, k % 2 ? "think" : "look"); }, 12);
  return { turnTimes: T, svg, lines: L.join("\n") };
}

// ---- Page 3: three ways to hold the arms ----------------------------------------------------------------------------------------
const WAYS = [["自然擺", "ryan", "", BLUE], ["放背後", "chris", "back", "#c07a12"], ["放頭頂", "dan", "head", PINK]];
function guessScene(p, t) {
  const { L, g } = start(t), X = (i) => 142 + i * 258;
  const svg = shell(p, `${plain(p)}${ground(p, 486)}${pill(p, `${p}-w`, 400, 66, "邊個最嘥力？", PURPLE, 44)}
    ${WAYS.map(([w, n, hold, c], i) => `<g id="${p}-o${i}">${runner(p, `r${i}`, n, X(i), 500, 1.0, { hold, dur: 0.72, at: i * 0.3 })}${pill(p, `${p}-l${i}`, X(i), 562, w, c, 36)}<g id="${p}-q${i}" opacity="0"><circle cx="${X(i) + 74}" cy="150" r="30" fill="#ffffff"/>${words(X(i) + 74, 164, 40, "?", c)}</g></g>`).join("")}`, 800, 600);
  drawOn(L, p, t);
  pillIn(L, `#${p}-w`, t.at + 0.2);
  [0, 1, 2].forEach((i) => pillIn(L, `#${p}-l${i}`, t.at + 0.3 + i * 0.12));
  again(t, g, 4.2, (at) => [0, 1, 2].forEach((i) => { pop(L, `#${p}-q${i}`, at + i * 1.2); to(L, `#${p}-q${i}`, "opacity: 0, duration: 0.25", at + i * 1.2 + 1.1); }), 20);
  return { svg, lines: L.join("\n"), choices: Object.fromEntries(WAYS.map(([w], i) => [w, `${p}-o${i}`])) };
}

// ---- Page 4: the running machine ----------------------------------------------------------------------------------------------------
// The bars are drawn to one scale from nothing: 3.3 units of width for each bar of battery.
const COST = [["自然擺", 100, BLUE], ["放背後", 103, "#c07a12"], ["放頭頂", 113, PINK]];
function testScene(p, t) {
  const { L, g } = start(t);
  const T = beats([17, 16, 14, 17, 17, 15]).map((s) => s + g), U = 3.3, BX = 640, BY = (i) => 72 + i * 62;
  const svg = shell(p, `${room(p, "classroom")}
    ${paper(p, `<rect x="480" y="14" width="596" height="254" rx="20" fill="#ffffff"/>`)}${words(778, 52, 28, "用咗幾多格電？")}
    ${COST.map(([w, n, c], i) => `${words(560, BY(i) + 34, 32, w, c)}<rect x="${BX}" y="${BY(i)}" width="${113 * U}" height="46" rx="8" fill="#eee6dc"/><g id="${p}-bar${i}"><rect x="${BX}" y="${BY(i)}" width="${100 * U}" height="46" rx="8" fill="${c}"/></g>${n > 100 ? `<g id="${p}-more${i}" opacity="0"><rect x="${BX + 100 * U}" y="${BY(i)}" width="${r2((n - 100) * U)}" height="46" fill="#d8453a"/></g>` : ""}<g id="${p}-n${i}" opacity="0">${words(BX + 52, BY(i) + 35, 34, String(n), "#ffffff")}</g>`).join("")}
    ${paper(p, `<path d="M96 474 H430 L452 506 H76Z" fill="#3a3f58"/><path d="M392 474 L430 236" stroke="#59607f" stroke-width="15" stroke-linecap="round"/><path d="M400 240 H466" stroke="#3a3f58" stroke-width="20" stroke-linecap="round"/>`)}
    <clipPath id="${p}-belt"><path d="M104 478 H418 L424 488 H96Z"/></clipPath><g clip-path="url(#${p}-belt)"><g id="${p}-bm">${Array.from({ length: 12 }, (_, i) => `<path d="M${60 + i * 60} 476 l-10 16" stroke="#8f97b8" stroke-width="7"/>`).join("")}</g></g>${css(p, "bm", "from{transform:translate(0px,0px)}to{transform:translate(-60px,0px)}", 0.22)}
    ${talks(p, "ryan", `<g id="${p}-k0">${runner(p, "r0", "ryan", 246, 478, 1.02, { dur: 0.72 })}</g><g id="${p}-k1" opacity="0">${runner(p, "r1", "ryan", 246, 478, 1.02, { dur: 0.72, hold: "back", wobble: 3.5 })}</g><g id="${p}-k2" opacity="0">${runner(p, "r2", "ryan", 246, 478, 1.02, { dur: 0.68, hold: "head", wobble: 5 })}</g>`)}
    ${bits(p, "sw", 250, 270, 10, { water: true, size: 11 })}${bits(p, "sp", 1012, 274, 12, { size: 12 })}
    ${who(p, "chris", 660, 512, 206)}<g id="${p}-pad">${tablet(`${p}-tab`, 684, 424, 0.62)}</g>${who(p, "jessica", 880, 510, 206)}
    <g id="${p}-idea" opacity="0"><circle cx="1012" cy="376" r="66" fill="#ffffff"/><circle cx="944" cy="424" r="10" fill="#ffffff"/><g transform="translate(1010 426) scale(0.29)">${pine(p, "mini", 0, 0, 1, { arms: true, gait: "walk", dur: 1.1, shadow: false })}</g></g>`);
  drawOn(L, p, t);
  ["chris", "jessica"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.12));
  [0, 1, 2].forEach((i) => set(L, `#${p}-bar${i}`, `scaleX: 0, svgOrigin: "${BX} 0"`, t.at));
  const fill = (i, at) => { to(L, `#${p}-bar${i}`, `scaleX: 1, svgOrigin: "${BX} 0", duration: 1, ease: "power1.out"`, at); if (i) { from(L, `#${p}-more${i}`, `opacity: 1, scaleX: 0, svgOrigin: "${BX + 100 * U} 0"`, `scaleX: 1, duration: 0.7, ease: "back.out(2)"`, at + 1); } pop(L, `#${p}-n${i}`, at + (i ? 1.5 : 0.9)); };
  const style = (i, at) => [0, 1, 2].forEach((k) => to(L, `#${p}-k${k}`, `opacity: ${k === i ? 1 : 0}, duration: 0.15`, at));
  fill(0, g + 0.6);
  pose(L, p, "chris", T[1], "point"); style(1, T[1] + 0.3); fill(1, T[1] + 1);
  from(L, `#${p}-k1`, "rotation: 0, svgOrigin: '246 478'", `rotation: 4, duration: 0.3, yoyo: true, repeat: 7, ease: "sine.inOut"`, T[2]);
  pose(L, p, "jessica", T[2], "think");
  pose(L, p, "chris", T[3], "look"); style(2, T[3] + 0.3); fill(2, T[3] + 1);
  fling(L, p, "sp", T[3] + 2.1, 12, 120);
  [0, 1.1, 2.2].forEach((d) => fling(L, p, "sw", T[4] + d, 10, 130, 0.8));
  hop(L, `${q(p, "chris")}, #${p}-pad`, T[4], 20, 2);
  pose(L, p, "jessica", T[5], "show"); hop(L, q(p, "jessica"), T[5], 36, 3); pop(L, `#${p}-idea`, T[5] + 0.8);
  again(t, T[5] + 4, 6, (at) => [0, 1, 2].forEach((i) => { style(i, at + i * 2); from(L, `#${p}-n${i}`, "scale: 1, transformOrigin: '50% 50%'", "scale: 1.3, duration: 0.25, yoyo: true, repeat: 3", at + i * 2); }), 10);
  return { turnTimes: T, svg, lines: L.join("\n") };
}

// ---- Page 5: try it ------------------------------------------------------------------------------------------------------------------
function tryScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${room(p, "classroom")}${panel(p, 24, 28, 400, 464, "#e4f3ff")}${panel(p, 676, 28, 400, 464, "#ffe9ee")}
    ${[224, 876].map((x, i) => `<path d="M${x - 118} 414 H${x + 118} L${x + 146} 446 H${x - 146}Z" fill="${i ? "#f3b4c4" : "#9fd0f2"}"/>`).join("")}
    ${runner(p, "a", "dan", 218, 430, 0.97, { gait: "walk", dur: 1.3 })}${runner(p, "c", "chris", 872, 430, 0.97, { gait: "walk", dur: 1.3, hold: "side", wobble: 3 })}
    ${pill(p, `${p}-l1`, 224, 72, "先擺手", BLUE, 40)}${pill(p, `${p}-l2`, 876, 72, "手唔准郁", PINK, 40)}
    ${words(224, 479, 27, "右腳配左手", BLUE)}${words(876, 479, 27, "手貼實大髀", "#b8335f")}
    ${who(p, "tommy", 550, 512, 330)}<g id="${p}-beat" opacity="0">${words(550, 132, 64, "踏！", GOLD)}</g>`);
  drawOn(L, p, t);
  breathe(L, q(p, "tommy"), t.at, t);
  pillIn(L, `#${p}-l1`, t.at + 0.2); pillIn(L, `#${p}-l2`, t.at + 0.35);
  again(t, g, 1.3, (at, k) => { if (k % 2 === 0) pose(L, p, "tommy", at, k % 4 ? "teach" : "present"); hop(L, q(p, "tommy"), at, 10, 1); pop(L, `#${p}-beat`, at, 0.6); to(L, `#${p}-beat`, "opacity: 0, duration: 0.3", at + 0.6); }, 60);
  return { svg, lines: L.join("\n") };
}

// ---- Page 6: seen from above ----------------------------------------------------------------------------------------------------------
// The child from straight above, running up the picture: the right foot is forward. `hips` and `chest` turn on their own.
const shoeTop = (x, y) => `<path d="M${x - 15} ${y + 30} Q${x - 19} ${y - 24} ${x} ${y - 34} Q${x + 19} ${y - 24} ${x + 15} ${y + 30} Q${x} ${y + 40} ${x - 15} ${y + 30}Z" fill="#8a4a2b" stroke="${CREAM}" stroke-width="6"/>`;
const hipsTop = (id) => `<g id="${id}"><path d="M36 0 V-76 M-36 0 V66" stroke="${CREAM}" stroke-width="44" stroke-linecap="round"/><path d="M36 0 V-76 M-36 0 V66" stroke="#25262c" stroke-width="34" stroke-linecap="round"/>${shoeTop(36, -92)}${shoeTop(-36, 92)}<ellipse rx="74" ry="38" fill="#25262c" stroke="${CREAM}" stroke-width="6"/></g>`;
const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="17" fill="#f0a05f" stroke="${CREAM}" stroke-width="6"/>`;
// l and r: where each hand is, -1 forward, 1 back.
const chestTop = (id, l = -1, r = 1) => { const a = (x, d) => `M${x} 0 Q${x * 1.28} ${d * 30} ${x * 1.08} ${d * 78}`, d = `${a(-88, l)} ${a(88, r)}`; return `<g id="${id}"><path d="${d}" stroke="${CREAM}" stroke-width="42" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#d23a2c" stroke-width="32" fill="none" stroke-linecap="round"/>${hand(-95, l * 88)}${hand(95, r * 88)}<ellipse rx="104" ry="42" fill="#d23a2c" stroke="${CREAM}" stroke-width="6"/></g>`; };
const headTop = `<g><path d="M-9 -50 L0 -66 L9 -50Z" fill="#f0a05f" stroke="${CREAM}" stroke-width="5"/><circle r="50" fill="#1e1b22" stroke="${CREAM}" stroke-width="6"/><path d="M-46 -16 Q0 -44 46 -16" stroke="#2f7fc4" stroke-width="14" fill="none"/><path d="M-22 14 l12 14 l10 -18 l12 18 l10 -16" stroke="#3a3644" stroke-width="6" fill="none" stroke-linecap="round"/></g>`;
const above = (p, id, x, y, s, { l, r, chest = 1, hips = 1 } = {}) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="10" cy="14" rx="100" ry="96" fill="#3C2814" opacity="0.14"/><g opacity="${hips}">${hipsTop(`${p}-${id}h`)}</g><g opacity="${chest}">${chestTop(`${p}-${id}c`, l, r)}</g>${headTop}</g>`;
const lane = (p, x = 400, w = 400) => `<rect x="${x - w / 2}" y="-60" width="${w}" height="720" fill="${RED}"/><path d="M${x - w / 2} -60 V660 M${x + w / 2} -60 V660" stroke="#ffffff" stroke-width="8"/><g id="${p}-lm">${Array.from({ length: 9 }, (_, i) => `<path d="M${x - w / 2 + 34} ${i * 120 - 160} v52 M${x + w / 2 - 34} ${i * 120 - 110} v52" stroke="#f3a48f" stroke-width="9" stroke-linecap="round"/>`).join("")}</g>${css(p, "lm", "from{transform:translate(0px,0px)}to{transform:translate(0px,120px)}", 0.7)}`;
const topCard = (word, color, { chest, hips, extra, act }) => (p, t) => {
  const { L, g } = start(t), CX = 330;
  const svg = shell(p, `${plain(p)}${lane(p, CX, 430)}${words(CX - 178, 562, 32, "左", "#ffffff")}${words(CX + 178, 562, 32, "右", "#ffffff")}
    ${above(p, "t", CX, 318, 1.5, { chest, hips })}${extra(p, CX)}${bits(p, "sp", CX, 318, 14, { size: 14 })}${pill(p, `${p}-w`, 672, 110, word, color, 64)}`, 800, 600);
  drawOn(L, p, t);
  pillIn(L, `#${p}-w`, g);
  act(L, p, t, g);
  return { svg, lines: L.join("\n") };
};
const spin = (L, p, k, deg, at, dur = 0.5) => to(L, `#${p}-t${k}`, `rotation: ${deg}, svgOrigin: "0 0", duration: ${dur}, ease: "power2.out"`, at);
const legsCard = topCard("腳", "#c07a12", {
  chest: 0.25, hips: 1,
  extra: (p, x) => `<g id="${p}-ar" opacity="0">${turnArrow(`${p}-ari`, x, 318, 226, -20, -72, "#F9B545", 17)}${turnArrow(`${p}-arj`, x, 318, 226, 160, 108, "#F9B545", 17)}</g>`,
  act: (L, p, t, g) => again(t, g, 2.4, (at) => { spin(L, p, "h", -24, at, 0.55); fade(L, `#${p}-ar`, at, 1, 0.2); from(L, `#${p}-ar`, "rotation: 12, svgOrigin: '330 318'", `rotation: -8, duration: 0.7, ease: "power2.out"`, at); fade(L, `#${p}-ar`, at + 1.4, 0, 0.3); spin(L, p, "h", 0, at + 1.5, 0.6); }, 30),
});
const armsCard = topCard("手", BLUE, {
  chest: 1, hips: 0.35,
  extra: (p, x) => `<g id="${p}-ar" opacity="0">${turnArrow(`${p}-ari`, x, 318, 236, 200, 252, BLUE, 17)}${turnArrow(`${p}-arj`, x, 318, 236, 20, 72, BLUE, 17)}</g>`,
  act: (L, p, t, g) => again(t, g, 2.4, (at) => { spin(L, p, "c", 22, at, 0.55); fade(L, `#${p}-ar`, at, 1, 0.2); from(L, `#${p}-ar`, "rotation: -12, svgOrigin: '330 318'", `rotation: 8, duration: 0.7, ease: "power2.out"`, at); fade(L, `#${p}-ar`, at + 1.4, 0, 0.3); spin(L, p, "c", 0, at + 1.5, 0.6); }, 30),
});
const straightCard = topCard("直", GREEN, {
  chest: 1, hips: 1,
  extra: (p, x) => `<g id="${p}-l" opacity="0">${turnArrow(`${p}-ari`, x, 318, 236, -18, -58, "#F9B545", 15)}</g><g id="${p}-r" opacity="0">${turnArrow(`${p}-arj`, x, 318, 236, 198, 238, BLUE, 15)}</g><g id="${p}-up" opacity="0"><path d="M${x - 15} 150 V84 H${x - 44} L${x} 24 L${x + 44} 84 H${x + 15} V150Z" fill="${GOLD}" stroke="#ffffff" stroke-width="7" stroke-linejoin="round"/></g>${tickMark(`${p}-ok`, 672, 330, 1.9)}`,
  act: (L, p, t, g) => again(t, g, 4, (at, k) => { spin(L, p, "h", -11, at); spin(L, p, "c", 11, at); fade(L, `#${p}-l, #${p}-r`, at, 1, 0.2); fade(L, `#${p}-l, #${p}-r`, at + 1.2, 0, 0.3); spin(L, p, "h", 0, at + 1.3); spin(L, p, "c", 0, at + 1.3); pop(L, `#${p}-up`, at + 1.5); from(L, `#${p}-up`, "y: 30", `y: -6, duration: 0.5, ease: "back.out(2)"`, at + 1.5); if (!k) pop(L, `#${p}-ok`, at + 1.7); fling(L, p, "sp", at + 1.6, 14, 240); fade(L, `#${p}-up`, at + 3.4, 0, 0.3); }, 18),
});

// ---- Page 7: which hand? --------------------------------------------------------------------------------------------------------------
function pickScene(p, t) {
  const { L, g } = start(t), W = 232, X = (i) => 30 + i * 254, OPT = [["左手", -1, 1], ["右手", 1, -1], ["兩隻手", -1, -1]];
  const svg = shell(p, `${plain(p)}${pill(p, `${p}-w`, 400, 66, "右腳踏咗前面", "#c07a12", 42)}
    ${OPT.map(([w, l, r], i) => `<g id="${p}-o${i}">${paper(p, `<rect x="${X(i)}" y="124" width="${W}" height="424" rx="22" fill="#ffffff"/>`)}<rect x="${X(i) + 12}" y="136" width="${W - 24}" height="316" rx="14" fill="${RED}"/><path d="M${X(i) + 26} 136 V452 M${X(i) + W - 26} 136 V452" stroke="#ffffff" stroke-width="4" opacity="0.8"/>${above(p, `u${i}`, X(i) + W / 2, 296, 0.84, { l, r })}${words(X(i) + 34, 442, 22, "左", "#ffffff")}${words(X(i) + W - 34, 442, 22, "右", "#ffffff")}${words(X(i) + W / 2, 510, 42, w, INK)}</g>`).join("")}
    <circle id="${p}-foot" cx="${X(0) + W / 2 + 30}" cy="218" r="34" fill="none" stroke="${GOLD}" stroke-width="8" opacity="0"/>`, 800, 600);
  drawOn(L, p, t);
  pillIn(L, `#${p}-w`, t.at + 0.3);
  [0, 1, 2].forEach((i) => from(L, `#${p}-o${i}`, `y: 40, transformOrigin: "50% 50%"`, `y: 0, duration: 0.5, ease: "back.out(1.6)"`, t.at + 0.1 + i * 0.1));
  fade(L, `#${p}-foot`, g);
  again(t, g + 0.2, 4.8, (at) => [0, 1, 2].forEach((i) => { to(L, `#${p}-foot`, `x: ${X(i) - X(0)}, duration: 0.5, ease: "power2.inOut"`, at + i * 1.6); from(L, `#${p}-u${i}c`, `rotation: -6, svgOrigin: "0 0"`, `rotation: 6, duration: 0.35, yoyo: true, repeat: 3, ease: "sine.inOut"`, at + i * 1.6 + 0.4); }), 18);
  return { svg, lines: L.join("\n"), choices: Object.fromEntries(OPT.map(([w], i) => [w, `${p}-o${i}`])) };
}

// ---- Page 8: the parade ------------------------------------------------------------------------------------------------------------------
const scissors = (id, x, y) => `<g id="${id}"><g transform="translate(${x} ${y}) rotate(-30)"><path d="M0 0 L54 -9 M0 0 L54 9" stroke="#c9d6e8" stroke-width="9" stroke-linecap="round"/><circle cx="-14" cy="-12" r="11" fill="none" stroke="#e0577f" stroke-width="7"/><circle cx="-14" cy="12" r="11" fill="none" stroke="#e0577f" stroke-width="7"/></g></g>`;
function paradeScene(p, t) {
  const { L, g } = start(t);
  const T = beats([15, 12, 9, 14, 16, 12]).map((s) => s + g);
  const svg = shell(p, `${track(p, { run: true, dur: 1.5 })}
    <g id="${p}-tape" opacity="0"><path d="M980 300 V500 M1080 290 V470" stroke="#8a5a34" stroke-width="10" stroke-linecap="round"/><path d="M980 372 Q1030 384 1080 360" stroke="${GOLD}" stroke-width="12" fill="none"/></g>
    ${who(p, "ryan", 1010, 446, 190)}${who(p, "chris", 856, 450, 196)}${scissors(`${p}-sc`, 804, 372)}
    ${TOTS.map((o, i) => `<g id="${p}-w${i}" opacity="0">${tot(p, `k${i}`, 420 - i * 104, 500 + (i % 2) * 8, 0.98, { ...o, at: i * 0.13, flag: ["#ffd54a", "#ffffff", "#8a6bd1", "#54ADF4"][i] })}</g>`).join("")}
    ${talks(p, "jessica", `<g id="${p}-p0">${pine(p, "pa", 570, 504, 1.1, { arms: true, gait: "walk", dur: 1.5 })}</g><g id="${p}-p1" opacity="0">${pine(p, "pb", 570, 504, 1.1, { arms: true, dur: 0.72 })}</g>`)}
    ${["卜！", "卜！"].map((w, i) => `<g id="${p}-pk${i}" opacity="0">${words(i ? 716 : 436, i ? 300 : 330, 60, w, PINK)}</g>`).join("")}${ring(p, "r", 576, 380, GOLD, 10)}${bits(p, "sp", 576, 340, 20, { size: 15 })}
    ${pill(p, `${p}-st`, 250, 84, "跑得好直！", GREEN, 48)}<g id="${p}-line" opacity="0"><path d="M60 512 H1040" stroke="${GOLD}" stroke-width="7" stroke-dasharray="20 14" stroke-linecap="round"/></g><!--rain-->${wash(p)}`);
  drawOn(L, p, t);
  ["ryan", "chris"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  // 1. two holes, two arms, and off she goes
  [0, 1].forEach((i) => { pop(L, `#${p}-pk${i}`, g + i * 0.35); to(L, `#${p}-pk${i}`, "opacity: 0, y: -40, duration: 0.4", g + 1.1 + i * 0.35); });
  open(L, p, "r", g, 4); fling(L, p, "sp", g + 0.1, 20, 260);
  pose(L, p, "chris", g, "cheer");
  to(L, `#${p}-sc`, "opacity: 0, duration: 0.2", g + 0.6);
  to(L, `#${p}-p0`, "opacity: 0, duration: 0.15", g + 2); to(L, `#${p}-p1`, "opacity: 1, duration: 0.15", g + 2);
  // 2. straight as a line; 3. no tipping
  pose(L, p, "ryan", T[1], "approve"); hop(L, q(p, "ryan"), T[1], 30, 3);
  pillIn(L, `#${p}-st`, T[1] + 1); fade(L, `#${p}-line`, T[1] + 0.8);
  pose(L, p, "chris", T[2], "point"); hop(L, q(p, "chris"), T[2], 24, 2);
  // 4. the first years follow
  fade(L, `#${p}-line`, T[3], 0);
  TOTS.forEach((_, i) => { from(L, `#${p}-w${i}`, "opacity: 1, x: -520", `x: 0, duration: ${1.6 + i * 0.2}, ease: "power1.out"`, T[3]); });
  // 5. a lap done, everyone claps
  fade(L, `#${p}-tape`, T[4] - 0.4);
  to(L, `#${p}-tape`, `x: -330, duration: 1, ease: "none"`, T[4]); to(L, `#${p}-tape`, "opacity: 0, x: -520, duration: 0.5", T[4] + 1);
  const rainbow = confetti(p, L, T[4] + 0.9, 40);
  pose(L, p, "ryan", T[4] + 0.4, "boast"); pose(L, p, "chris", T[4] + 0.4, "cheer");
  ["ryan", "chris"].forEach((w) => hop(L, q(p, w), T[4] + 0.9, 34, 4));
  set(L, `#${p}-pb-face`, "attr: {viewBox: '6 0 1 1'}", T[4] + 0.55);
  // 6. thank you
  ["ryan", "chris"].forEach((w, i) => emote(L, q(p, w), "love", T[5] + 0.3 + i * 0.5));
  again(t, T[5] + 4, 3.6, (at, k) => { hop(L, q(p, k % 2 ? "ryan" : "chris"), at, 26, 2); fling(L, p, "sp", at, 20, 300); pose(L, p, "chris", at, k % 2 ? "cheer" : "point"); }, 14);
  return { turnTimes: T, svg: svg.replace("<!--rain-->", rainbow), lines: L.join("\n") };
}

// ---- Icons -------------------------------------------------------------------------------------------------------------------------------
const swingIcon = iconOf((p) => `${tileFloor(RED)}${runner(p, "r", "ryan", 118, 158, 0.44, { dur: 0.74 })}`, nod);
const upIcon = iconOf((p) => `${tileFloor(RED)}${runner(p, "r", "dan", 118, 158, 0.44, { dur: 0.74, hold: "head", wobble: 3 })}`, nod);
const twistIcon = iconOf((p) => `<rect x="30" y="8" width="180" height="164" rx="14" fill="${RED}"/>${above(p, "t", 120, 92, 0.62)}`, (L, p, at, _, t) => { loop(L, `#${p}-th`, "rotation: -14, svgOrigin: '0 0'", "rotation: 14", at, t, 0.6); loop(L, `#${p}-tc`, "rotation: 14, svgOrigin: '0 0'", "rotation: -14", at, t, 0.6); });
const pineIcon = iconOf((p) => `${tileFloor("#7ecf9d")}${pine(p, "r", 118, 158, 0.37, { arms: true, dur: 0.8 })}`, nod);

export const RUN_TRIVIA_2_SCENES = {
  "run2-hello": helloScene, "run2-wobble": wobbleScene, "run2-guess": guessScene, "run2-test": testScene, "run2-try": tryScene,
  "run2-legs": legsCard, "run2-arms": armsCard, "run2-straight": straightCard, "run2-pick": pickScene, "run2-parade": paradeScene,
  "icon-run2-swing": swingIcon, "icon-run2-up": upIcon, "icon-run2-twist": twistIcon, "icon-run2-pine": pineIcon,
};
