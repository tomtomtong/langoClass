import { KIT, iconOf } from "./hanzi-kai.js";
import { loop, words, beats, again, bits, fling, ring, open, wash, light } from "./hanzi-p1-props.js";
import { runner } from "./runner.js";
import { pose, who, RED, PURPLE, PINK, GREEN, GOLD, to, from, set, b, track, swap, puff, plain, ground, nod, tileFloor, tot, TOTS, panel, tickMark, palm } from "./run-trivia-props.js";
// Running trivia, lesson 3: 「聽到聲先跑，都會犯規？」 (lessons/run-trivia-3-start.json). Dan is the lead: he guesses when the start
// will sound, and Chris's robot referee 嘟嘟 calls him back until he listens.
//   run3-hello      the robot rolls in and switches on      run3-far, run3-late, run3-same   three cards on sound
//   run3-false      Dan is off too soon and is fetched back run3-lanes   eight lanes, a loudspeaker behind each
//   run3-guess      a stopwatch: 0.05                       run3-final   the race, and the prize for the best start
//   run3-timeline   0 to 0.2 seconds, with the red line     run3-try     clap for the right sound only
const { INK, CREAM, r2, drawOn, room, paper, q, breathe, hop, shake, emote, pop, fade, pill, pillIn, confetti, shell, start } = KIT;
const AMBER = "#F9B545", STOP = "#e0393e";

// ---- The robot, a loudspeaker, and sound ------------------------------------------------------------------------------------------
// 嘟嘟 stands on its wheels at (x, y), about 250 tall at scale 1. Its lamp is amber; `-red` and `-green` are laid over it.
const robot = (p, key, x, y, s = 1) => { const id = `${p}-${key}`, lamp = (k, c) => `<g id="${id}-${k}"${k === "amber" ? "" : ' opacity="0"'}><circle cx="0" cy="-236" r="44" fill="${c}" opacity="0.28"/><path d="M-22 -222 V-236 Q-22 -258 0 -258 Q22 -258 22 -236 V-222Z" fill="${c}"/></g>`;
  return `<style>@keyframes ${id}-bl{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}#${id}-eyes{animation:${id}-bl 3.1s linear infinite;transform-box:fill-box;transform-origin:50% 50%}@media (prefers-reduced-motion:reduce){#${id}-eyes{animation:none}}</style>
  <g transform="translate(${x} ${y}) scale(${s})"><g id="${id}"><g filter="url(#${p}-paperF)"><circle cx="-34" cy="-18" r="18" fill="#3a3f58"/><circle cx="34" cy="-18" r="18" fill="#3a3f58"/><circle cx="-34" cy="-18" r="7" fill="#c9d6e8"/><circle cx="34" cy="-18" r="7" fill="#c9d6e8"/><path d="M-52 -116 H52 L58 -28 H-58Z" fill="#5aa6dc"/><rect x="-32" y="-98" width="64" height="40" rx="8" fill="#eaf5ff"/><rect x="-14" y="-130" width="28" height="18" fill="#8f9bb8"/><rect x="-70" y="-216" width="140" height="92" rx="26" fill="#c9d6e8"/><rect x="-56" y="-204" width="112" height="68" rx="18" fill="#26306e"/><circle cx="-76" cy="-170" r="11" fill="#8f9bb8"/><circle cx="76" cy="-170" r="11" fill="#8f9bb8"/><rect x="-27" y="-224" width="54" height="11" rx="4" fill="#8f9bb8"/></g>
  <g id="${id}-eyes"><circle cx="-24" cy="-176" r="11" fill="#7ff0e0"/><circle cx="24" cy="-176" r="11" fill="#7ff0e0"/></g><path d="M-16 -154 q16 12 32 0" stroke="#7ff0e0" stroke-width="5" fill="none" stroke-linecap="round"/>${words(0, -70, 24, "嘟嘟", "#26306e")}
  <g transform="translate(-56 -100)"><g id="${id}-armL"><path d="M0 0 L-26 34" stroke="#8f9bb8" stroke-width="13" stroke-linecap="round"/><circle cx="-28" cy="38" r="12" fill="#3a3f58"/></g></g><g transform="translate(56 -100)"><g id="${id}-armR"><path d="M0 0 L26 34" stroke="#8f9bb8" stroke-width="13" stroke-linecap="round"/><circle cx="28" cy="38" r="12" fill="#3a3f58"/></g></g>
  ${lamp("amber", AMBER)}${lamp("red", STOP)}${lamp("green", "#35b56a")}</g></g>`; };
const lampOn = (L, p, key, k, at) => ["red", "green"].forEach((c) => to(L, `#${p}-${key}-${c}`, `opacity: ${c === k ? 1 : 0}, duration: 0.12`, at));
const wave = (L, p, key, at, n = 3) => { from(L, `#${p}-${key}-armR`, "rotation: 0, svgOrigin: '0 0'", `rotation: -110, duration: 0.3, ease: "back.out(2)"`, at); from(L, `#${p}-${key}-armR`, "rotation: -110, svgOrigin: '0 0'", `rotation: -76, duration: 0.2, yoyo: true, repeat: ${n * 2 - 1}, ease: "sine.inOut"`, at + 0.3); to(L, `#${p}-${key}-armR`, "rotation: 0, duration: 0.3", at + 0.4 + n * 0.4); };
const speaker = (id, x, y, s = 1, color = "#3a3f58") => `<g id="${id}"><g transform="translate(${x} ${y}) scale(${s})"><rect x="-32" y="-88" width="64" height="88" rx="10" fill="${color}" stroke="${CREAM}" stroke-width="5"/><circle cy="-32" r="21" fill="#8f9bb8"/><circle cy="-32" r="10" fill="${color}"/><circle cy="-68" r="9" fill="#8f9bb8"/></g></g>`;
// Arcs that leave (x, y) towards the right, again and again.
const arcs = (p, key, x, y, color = GOLD, s = 1) => `<style>@keyframes ${p}-${key}-k{0%{opacity:0;transform:scale(.35)}25%{opacity:1}100%{opacity:0;transform:scale(1.25)}}${[0, 1, 2].map((i) => `#${p}-${key}${i}{animation:${p}-${key}-k 1.5s ease-out ${i * 0.5}s infinite}`).join("")}@media (prefers-reduced-motion:reduce){${[0, 1, 2].map((i) => `#${p}-${key}${i}`).join(",")}{animation:none;opacity:.8}}</style><g transform="translate(${x} ${y}) scale(${s})">${[0, 1, 2].map((i) => `<g id="${p}-${key}${i}" opacity="${0.3 + i * 0.25}"><path d="M34 -44 Q66 0 34 44" stroke="${color}" stroke-width="11" fill="none" stroke-linecap="round"/></g>`).join("")}</g>`;
const startLine = (x) => `<path d="M${x} 372 L${x - 60} 530" stroke="#ffffff" stroke-width="12"/>`;

// ---- Page 1: hello -----------------------------------------------------------------------------------------------------------------
function helloScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${track(p)}${who(p, "dan", 330, 510, 290, false, 3)}${who(p, "jessica", 560, 506, 214)}${who(p, "ryan", 980, 508, 220)}${who(p, "chris", 700, 508, 220)}
    ${robot(p, "bot", 850, 506, 0.92)}${b(p, "say", 390, 70, 280, 430, "你好！我叫 Dan！", 32)}${b(p, "say2", 760, 120, 170, 842, "嘟嘟！", 36, "#E3F7F1")}${ring(p, "r", 850, 290, AMBER, 9)}`);
  drawOn(L, p, t);
  ["dan", "jessica", "ryan", "chris"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  again(t, g, 11, (at, k) => {
    if (!k) from(L, `#${p}-bot`, "x: 420", `x: 0, duration: 1.6, ease: "power2.out"`, at);
    lampOn(L, p, "bot", "green", at + 1.6); open(L, p, "r", at + 1.6, 3);
    pop(L, `#${p}-say2`, at + 1.9); wave(L, p, "bot", at + 1.9);
    pose(L, p, "dan", at + 2.8, "stretch"); hop(L, q(p, "dan"), at + 2.8, 26, 2); pop(L, `#${p}-say`, at + 3);
    [["jessica", "show"], ["ryan", "approve"], ["chris", "cheer"]].forEach(([w, a], i) => { pose(L, p, w, at + 4.2 + i * 0.2, a); hop(L, q(p, w), at + 4.2 + i * 0.2, 20, 2); });
    [["jessica", "ready"], ["ryan", "boast"], ["chris", "look"], ["dan", "clap"]].forEach(([w, a]) => pose(L, p, w, at + 9, a));
    lampOn(L, p, "bot", "", at + 9); to(L, `#${p}-say, #${p}-say2`, "opacity: 0, duration: 0.3", at + 9.5);
  }, 6);
  return { svg, lines: L.join("\n") };
}

// ---- Page 2: off too soon -------------------------------------------------------------------------------------------------------------
function falseScene(p, t) {
  const { L, g } = start(t);
  const T = beats([18, 17, 12, 12, 18, 15]).map((s) => s + g);
  const svg = shell(p, `${track(p)}${startLine(360)}
    ${robot(p, "bot", 640, 436, 0.84)}${who(p, "ryan", 90, 500, 200)}${who(p, "chris", 850, 510, 224)}${who(p, "jessica", 1010, 508, 216)}
    <path id="${p}-rope" d="M610 372 L700 430" stroke="#8f9bb8" stroke-width="12" stroke-linecap="round" opacity="0"/>
    ${runner(p, "dr", "dan", 250, 500, 0.94, { dur: 0.62 })}${who(p, "dan", 250, 508, 226, false, 3)}${puff(p, "pf", 260, 494)}
    ${ring(p, "r", 640, 240, STOP, 11)}${b(p, "stop", 690, 120, 200, 682, "偷步！", 46, "#FFE0DA")}
    <g id="${p}-clock" opacity="0">${paper(p, `<rect x="392" y="40" width="210" height="104" rx="18" fill="#26306e"/>`)}${words(497, 82, 24, "遲咗嘟聲", "#bfe7ff")}${words(497, 126, 40, "0.05 秒", GOLD)}</g>
    ${b(p, "hm", 60, 190, 220, 105, "都算偷步？", 32)}${wash(p, "wash", STOP)}`);
  drawOn(L, p, t);
  ["ryan", "chris", "jessica", "dan"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  set(L, q(p, "dan"), "opacity: 0", t.at);
  // 1. away he goes; the lamp is red; the robot fetches him back
  from(L, `#${p}-dr`, "x: 0", `x: 420, duration: 0.9, ease: "power1.in"`, g - 0.35); fling(L, p, "pf", g - 0.3, 9, 110, 0.7);
  lampOn(L, p, "bot", "red", g + 0.1); open(L, p, "r", g + 0.1, 5); light(L, p, g + 0.1, "wash", 0.25); pop(L, `#${p}-stop`, g + 0.2); shake(L, `#${p}-bot`, g + 0.2, 7);
  pose(L, p, "chris", g, "worry");
  pose(L, p, "dan", g + 2.4, "shrug");
  to(L, `#${p}-rope`, "opacity: 1, duration: 0.1", g + 1); to(L, `#${p}-rope`, `attr: { d: "M610 372 L290 420" }, duration: 1.1, ease: "power1.inOut"`, g + 1.2);
  to(L, `#${p}-dr`, `x: 0, duration: 1.1, ease: "power1.inOut"`, g + 1.2);
  to(L, `#${p}-rope`, "opacity: 0, duration: 0.2", g + 2.5); swap(L, `#${p}-dr`, q(p, "dan"), g + 2.5);
  // 2. Dan is cross; 3. Jessica asks; 4. he owns up
  pose(L, p, "dan", T[1], "protest");
  from(L, q(p, "dan"), "rotation: -6, transformOrigin: '50% 100%'", "rotation: 0, duration: 0.42, ease: 'back.out(1.8)'", T[1]);
  to(L, `#${p}-stop`, "opacity: 0, duration: 0.3", T[1] + 1);
  pose(L, p, "jessica", T[2], "listen");
  pose(L, p, "dan", T[2] + 0.35, "listen"); emote(L, q(p, "jessica"), "q", T[2] + 0.1, T[3] + 0.4);
  pose(L, p, "dan", T[3], "admit");
  // Shoulders sink as Dan owns up, with his feet planted.
  from(L, q(p, "dan"), "scaleY: 1", "scaleY: 0.94, duration: 0.42, transformOrigin: '50% 100%', ease: 'sine.inOut', repeat: 1, yoyo: true", T[3] + 0.25);
  pose(L, p, "jessica", T[3] + 0.5, "think");
  pose(L, p, "dan", T[5], "listen");
  // 5. Ryan wonders; 6. the clock
  pose(L, p, "ryan", T[4], "oops"); pop(L, `#${p}-hm`, T[4] + 1.2);
  pose(L, p, "chris", T[5], "look"); from(L, `#${p}-clock`, "opacity: 0, y: -160", `opacity: 1, y: 0, duration: 0.6, ease: "bounce.out"`, T[5] + 0.6);
  lampOn(L, p, "bot", "", T[2]); 
  again(t, T[5] + 4, 3.4, (at, k) => { lampOn(L, p, "bot", k % 2 ? "" : "red", at); from(L, `#${p}-clock`, "scale: 1, transformOrigin: '50% 50%'", "scale: 1.1, duration: 0.25, yoyo: true, repeat: 3", at); pose(L, p, "jessica", at, k % 2 ? "think" : "ready"); wave(L, p, "bot", at + 0.8, 1); }, 14);
  return { turnTimes: T, svg, lines: L.join("\n") };
}

// ---- Page 3: 0.05 ------------------------------------------------------------------------------------------------------------------------
function guessScene(p, t) {
  const { L, g } = start(t);
  const ticks = Array.from({ length: 60 }, (_, i) => { const a = (i * 6 * Math.PI) / 180, r = i % 5 ? 150 : 138; return `M${r2(330 + r * Math.sin(a))} ${r2(300 - r * Math.cos(a))} L${r2(330 + 162 * Math.sin(a))} ${r2(300 - 162 * Math.cos(a))}`; }).join(" ");
  const svg = shell(p, `${plain(p)}${ground(p, 510, { run: false })}
    ${paper(p, `<rect x="306" y="66" width="48" height="46" rx="8" fill="#8f9bb8"/><circle cx="330" cy="300" r="206" fill="#26306e"/>`)}<circle cx="330" cy="300" r="176" fill="#ffffff"/><path d="${ticks}" stroke="${INK}" stroke-width="4"/>
    <g id="${p}-hand"><path d="M330 318 V158" stroke="${STOP}" stroke-width="9" stroke-linecap="round"/></g><circle cx="330" cy="300" r="13" fill="${STOP}"/>${words(330, 392, 52, "0.05 秒", STOP)}
    ${ring(p, "r", 330, 300, GOLD, 9)}<g id="${p}-qm">${words(664, 190, 130, "？", PURPLE)}</g>${runner(p, "dr", "dan", 664, 530, 0.95, { dur: 0.72 })}`, 800, 600);
  drawOn(L, p, t);
  loop(L, `#${p}-qm`, "rotation: -8, transformOrigin: '50% 50%'", "rotation: 9", g, t, 0.9);
  again(t, g, 3, (at) => { from(L, `#${p}-hand`, "rotation: 0, svgOrigin: '330 300'", `rotation: 18, duration: 0.1, ease: "none"`, at + 0.5); open(L, p, "r", at + 0.5, 3.6); to(L, `#${p}-hand`, `rotation: 0, duration: 0.5, ease: "power2.out"`, at + 2.2); }, 24);
  return { svg, lines: L.join("\n") };
}

// ---- Page 4: the time line, drawn to scale: 4000 units to a second --------------------------------------------------------------------------
const earShape = (c) => `<path d="M-6 34 Q-30 20 -28 -12 Q-24 -44 6 -44 Q34 -42 32 -10 Q30 8 16 16 Q8 22 8 32 Q4 46 -6 34Z" fill="${c}" stroke="${CREAM}" stroke-width="5"/><path d="M-12 -8 Q-10 -28 6 -28 Q18 -26 16 -10 Q12 2 2 4" stroke="#b96f48" stroke-width="5" fill="none" stroke-linecap="round"/>`;
const brainShape = `<path d="M-36 12 Q-50 -6 -36 -20 Q-32 -42 -8 -38 Q6 -50 22 -36 Q44 -32 42 -10 Q52 8 32 18 Q24 34 4 26 Q-20 38 -36 12Z" fill="#f59ab5" stroke="${CREAM}" stroke-width="5"/><path d="M-20 -18 q12 -8 16 4 M4 -28 q4 14 18 8 M-24 6 q14 -6 20 6 M8 8 q12 -10 22 2" stroke="#d96a8c" stroke-width="5" fill="none" stroke-linecap="round"/>`;
const legShape = `<path d="M-14 -42 L4 -4 L-8 30" stroke="${CREAM}" stroke-width="32" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M-14 -42 L4 -4 L-8 30" stroke="#1f5f5b" stroke-width="23" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M-20 26 H24 Q28 42 20 44 H-20Z" fill="#9a5a28" stroke="${CREAM}" stroke-width="4"/>`;
function timelineScene(p, t) {
  const { L, g } = start(t);
  const T = beats([19, 19, 23, 14, 14, 16]).map((s) => s + g), X0 = 130, K = 4000, X = (s) => X0 + s * K, Y = 220;
  const step = (i, x, art, w) => `<g transform="translate(${x} 64)"><circle r="46" fill="#ffffff" stroke="#e5d6c3" stroke-width="4"/><g id="${p}-st${i}" transform="scale(0.72)">${art}</g></g>${words(x + 78, 76, 28, w)}<style>@keyframes ${p}-stk{0%,24%{transform:scale(.72)}8%{transform:scale(.98)}100%{transform:scale(.72)}}#${p}-st${i}{animation:${p}-stk 2.4s ease-in-out ${i * 0.6}s infinite}@media (prefers-reduced-motion:reduce){#${p}-st${i}{animation:none}}</style>`;
  const mark = (id, x, c, w, name) => `<g id="${p}-${id}" opacity="0"><path d="M${x} ${Y - 4} L${x - 17} ${Y - 36} H${x + 17}Z" fill="${c}" stroke="#ffffff" stroke-width="4"/>${words(x, Y - 48, 30, w, c)}${name ? words(x, Y + 88, 25, name, c) : ""}</g>`;
  const svg = shell(p, `${room(p, "classroom")}${paper(p, `<rect x="34" y="10" width="1032" height="318" rx="24" fill="#fffaf1"/>`)}
    ${step(0, 210, earShape("#f7cdb4"), "聽到")}${step(1, 460, brainShape, "諗到")}${step(2, 710, legShape, "郁到")}<path d="M352 64 H396 M602 64 H646" stroke="#c9b48c" stroke-width="9" stroke-linecap="round"/>
    <rect x="${X0}" y="${Y}" width="${0.1 * K}" height="26" fill="#f6c6bd"/><rect x="${X(0.1)}" y="${Y}" width="${0.1 * K}" height="26" fill="#bfe6cc"/><path d="M${X0} ${Y + 26} H${X(0.2)}" stroke="${INK}" stroke-width="5"/>${[0, 0.05, 0.1, 0.15, 0.2].map((s) => `<path d="M${X(s)} ${Y} V${Y + 38}" stroke="${INK}" stroke-width="4"/>${words(X(s), Y + 62, 24, s ? String(s) : "嘟！")}`).join("")}${words(1000, Y + 62, 24, "秒")}
    <g id="${p}-rl"><path d="M${X(0.1)} ${Y - 30} V${Y + 42}" stroke="${STOP}" stroke-width="10" stroke-linecap="round"/></g>
    <g id="${p}-fast" opacity="0">${words(X(0.05) + 2, Y + 88, 26, "太快：偷步", STOP)}</g><g id="${p}-ok" opacity="0">${words(X(0.15), Y + 88, 26, "聽到先跑：得", GREEN)}</g>
    ${mark("m1", X(0.05), "#1f5f5b", "Dan")}
    <g id="${p}-zoom" opacity="0"><path d="M${X(0.1) - 4} ${Y + 10} L640 350 L772 350Z" fill="#ffffff" opacity="0.7"/><circle cx="706" cy="408" r="90" fill="#ffffff" stroke="${GOLD}" stroke-width="10"/><clipPath id="${p}-zc"><circle cx="706" cy="408" r="85"/></clipPath><g clip-path="url(#${p}-zc)"><rect x="600" y="396" width="136" height="44" fill="#f6c6bd"/><rect x="736" y="396" width="90" height="44" fill="#bfe6cc"/><path d="M736 350 V460" stroke="${STOP}" stroke-width="10"/><path id="${p}-zm" d="M680 392 l-15 -28 h30Z" fill="${PURPLE}"/></g>${words(676, 354, 24, "0.099", PURPLE)}${words(706, 470, 22, "差 0.001", STOP)}</g>
    ${who(p, "dan", 110, 514, 176, false, 3)}${who(p, "ryan", 268, 514, 178)}${who(p, "chris", 426, 514, 178)}${robot(p, "bot", 950, 512, 0.68)}${bits(p, "sp", 706, 408, 14, { size: 12 })}`);
  drawOn(L, p, t);
  ["dan", "ryan", "chris"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  // 1. the red line; 2. Dan's mark is before it
  pose(L, p, "chris", g, "point"); from(L, `#${p}-rl`, `scaleY: 1, svgOrigin: "${X(0.1)} ${Y + 12}"`, `scaleY: 1.5, duration: 0.28, yoyo: true, repeat: 7, ease: "sine.inOut"`, g + 1.8);
  from(L, `#${p}-m1`, "opacity: 0, y: -120", `opacity: 1, y: 0, duration: 0.6, ease: "bounce.out"`, T[1] + 0.3); pose(L, p, "dan", T[1], "admit"); fade(L, `#${p}-fast`, T[1] + 1.4); fade(L, `#${p}-ok`, T[1] + 2.2);
  lampOn(L, p, "bot", "red", T[1] + 2); lampOn(L, p, "bot", "", T[2]);
  // 3. so close that it takes a glass to see it
  pop(L, `#${p}-zoom`, T[2] + 2.4, 0.1); from(L, `#${p}-zm`, "x: -90", `x: 0, duration: 1, ease: "power2.out"`, T[2] + 2.8);
  pose(L, p, "ryan", T[3], "oops"); hop(L, q(p, "ryan"), T[3], 30, 2); emote(L, q(p, "ryan"), "wow", T[3] + 0.2, T[4]); fling(L, p, "sp", T[3] + 0.5, 14, 150);
  lampOn(L, p, "bot", "red", T[4]); shake(L, `#${p}-bot`, T[4], 9); pose(L, p, "chris", T[4], "look");
  pose(L, p, "dan", T[5], "listen"); lampOn(L, p, "bot", "green", T[5] + 1); wave(L, p, "bot", T[5] + 1);
  again(t, T[5] + 5, 4, (at, k) => { lampOn(L, p, "bot", k % 2 ? "green" : "red", at); from(L, k % 2 ? `#${p}-ok` : `#${p}-fast`, "scale: 1, transformOrigin: '50% 50%'", "scale: 1.15, duration: 0.3, yoyo: true, repeat: 3", at); }, 12);
  return { turnTimes: T, svg, lines: L.join("\n") };
}

// ---- Page 5: clap for the right sound --------------------------------------------------------------------------------------------------------
function tryScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${room(p, "classroom")}${panel(p, 24, 28, 380, 464, "#e3f7ea")}${panel(p, 696, 28, 380, 464, "#ffe9ee")}
    ${pill(p, `${p}-l1`, 214, 84, "嘟！", GREEN, 52)}${pill(p, `${p}-l2`, 886, 84, "汪汪！", STOP, 52)}
    <g transform="translate(214 276) scale(1.35)"><g id="${p}-hl">${palm(false)}</g><g id="${p}-hr">${palm(true)}</g></g>
    <style>@keyframes ${p}-cl{0%,45%,100%{transform:translate(-46px,0px) rotate(-14deg)}14%,24%{transform:translate(-13px,0px) rotate(2deg)}}@keyframes ${p}-cr{0%,45%,100%{transform:translate(46px,0px) rotate(14deg)}14%,24%{transform:translate(13px,0px) rotate(-2deg)}}#${p}-hl{animation:${p}-cl 1.5s ease-in-out infinite}#${p}-hr{animation:${p}-cr 1.5s ease-in-out infinite}@media (prefers-reduced-motion:reduce){#${p}-hl{animation:none;transform:translate(-40px,0px)}#${p}-hr{animation:none;transform:translate(40px,0px)}}</style>
    <path d="M736 352 H1036 L1056 384 H716Z" fill="#c99a62"/><g transform="translate(826 322) scale(1.1 0.72)">${palm(false)}</g><g transform="translate(946 322) scale(1.1 0.72)">${palm(true)}</g>
    ${words(214, 452, 40, "拍一下手", GREEN)}${words(886, 452, 40, "唔好拍", STOP)}${tickMark(`${p}-y`, 346, 160, 1.15)}${tickMark(`${p}-n`, 1018, 160, 1.15, false)}
    ${robot(p, "bot", 550, 500, 1.12)}${arcs(p, "aw", 640, 308, GOLD, 0.62)}<g transform="translate(1100 0) scale(-1 1)">${arcs(p, "ax", 640, 308, GOLD, 0.62)}</g>`);
  drawOn(L, p, t);
  pillIn(L, `#${p}-l1`, t.at + 0.2); pillIn(L, `#${p}-l2`, t.at + 0.35);
  pop(L, `#${p}-y`, g); pop(L, `#${p}-n`, g + 0.3);
  again(t, g + 1, 4, (at, k) => { lampOn(L, p, "bot", k % 2 ? "red" : "green", at); from(L, `#${p}-${k % 2 ? "n" : "y"}`, "scale: 1, transformOrigin: '50% 50%'", "scale: 1.3, duration: 0.25, yoyo: true, repeat: 3", at); hop(L, `#${p}-bot`, at, 12, 2); }, 22);
  return { svg, lines: L.join("\n") };
}

// ---- Page 6: sound takes time -------------------------------------------------------------------------------------------------------------------
const KIDS = ["ryan", "jessica", "dan", "chris"];
const heard = (id, x, y) => `<g id="${id}" opacity="0"><circle cx="${x}" cy="${y}" r="27" fill="${GREEN}" stroke="#ffffff" stroke-width="5"/>${words(x, y + 14, 38, "!", "#ffffff")}</g>`;
function farCard(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${plain(p)}${ground(p, 470, { run: false })}${speaker(`${p}-spk`, 110, 480, 1.3)}${runner(p, "k", "dan", 650, 482, 0.98, { gait: "walk", still: 0.3 })}
    ${[0, 1, 2].map((i) => `<g id="${p}-w${i}" opacity="0"><path d="M180 ${352 - i * 2} Q206 400 180 ${448 + i * 2}" stroke="${AMBER}" stroke-width="13" fill="none" stroke-linecap="round"/></g>`).join("")}${heard(`${p}-h`, 744, 196)}
    ${paper(p, `<rect x="120" y="512" width="500" height="50" rx="8" fill="${GOLD}"/>`)}${Array.from({ length: 11 }, (_, i) => `<path d="M${134 + i * 47} 512 v${i % 5 ? 14 : 24}" stroke="${INK}" stroke-width="4"/>`).join("")}${words(370, 554, 27, "三米幾")}
    <g id="${p}-time" opacity="0">${paper(p, `<rect x="250" y="190" width="270" height="86" rx="18" fill="#26306e"/>`)}${words(385, 247, 38, "約 0.01 秒", GOLD)}</g>${pill(p, `${p}-w`, 130, 100, "遠", "#c07a12", 64)}`, 800, 600);
  drawOn(L, p, t); pillIn(L, `#${p}-w`, g);
  again(t, g + 0.3, 3.2, (at, k) => { [0, 1, 2].forEach((i) => { from(L, `#${p}-w${i}`, "opacity: 1, x: 0", `x: 400, duration: 1.4, ease: "none"`, at + i * 0.16); to(L, `#${p}-w${i}`, "opacity: 0, duration: 0.15", at + 1.4 + i * 0.16); }); from(L, `#${p}-spk`, "scale: 1, transformOrigin: '50% 100%'", "scale: 1.08, duration: 0.12, yoyo: true, repeat: 3", at); pop(L, `#${p}-h`, at + 1.4); to(L, `#${p}-h`, "opacity: 0, duration: 0.25", at + 2.8); if (!k) pop(L, `#${p}-time`, at + 1.6); }, 24);
  return { svg, lines: L.join("\n") };
}
const X4 = (i) => 226 + i * 158;
function lateCard(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${plain(p)}${ground(p, 470, { run: false })}${speaker(`${p}-spk`, 76, 480, 1.15)}
    <clipPath id="${p}-wc"><rect x="116" y="150" width="700" height="330"/></clipPath><g clip-path="url(#${p}-wc)"><circle id="${p}-wv" cx="76" cy="400" r="40" fill="none" stroke="${AMBER}" stroke-width="13" opacity="0"/></g>
    ${KIDS.map((n, i) => `${runner(p, `k${i}`, n, X4(i), 482, 0.64, { gait: "walk", still: 0.3 })}${heard(`${p}-h${i}`, X4(i), 232)}${words(X4(i), 540, 34, String(i + 1), "#ffffff")}`).join("")}
    ${pill(p, `${p}-w`, 130, 100, "遲", STOP, 64)}<g id="${p}-no" opacity="0">${words(530, 122, 48, "最遠嗰個最遲！", STOP)}</g>`, 800, 600);
  drawOn(L, p, t); pillIn(L, `#${p}-w`, g);
  again(t, g + 0.3, 5, (at) => { from(L, `#${p}-wv`, `opacity: 1, attr: { r: 40 }`, `attr: { r: 690 }, duration: 3, ease: "none"`, at); to(L, `#${p}-wv`, "opacity: 0, duration: 0.2", at + 3); KIDS.forEach((_, i) => { const s = at + 3 * ((X4(i) - 76 - 40) / 650); pop(L, `#${p}-h${i}`, s); hop(L, `#${p}-k${i}`, s, 16, 1); to(L, `#${p}-h${i}`, "opacity: 0, duration: 0.2", at + 4.5); }); pop(L, `#${p}-no`, at + 3); to(L, `#${p}-no`, "opacity: 0, duration: 0.2", at + 4.6); }, 15);
  return { svg, lines: L.join("\n") };
}
function sameCard(p, t) {
  const { L, g } = start(t), X = (i) => 158 + i * 178;
  const svg = shell(p, `${plain(p)}${ground(p, 470, { run: false })}
    ${KIDS.map((n, i) => `${speaker(`${p}-s${i}`, X(i) - 62, 480, 0.72)}<circle id="${p}-v${i}" cx="${X(i) - 62}" cy="452" r="24" fill="none" stroke="${AMBER}" stroke-width="10" opacity="0"/>${runner(p, `k${i}`, n, X(i), 482, 0.62, { gait: "walk", still: 0.3 })}${heard(`${p}-h${i}`, X(i), 236)}${words(X(i) - 20, 540, 34, String(i + 1), "#ffffff")}`).join("")}
    ${pill(p, `${p}-w`, 130, 100, "齊", GREEN, 64)}<g id="${p}-yes" opacity="0">${words(500, 122, 48, "一齊聽到！", GREEN)}</g>${tickMark(`${p}-ok`, 690, 106, 1.1)}${bits(p, "sp", 400, 300, 14, { size: 13 })}`, 800, 600);
  drawOn(L, p, t); pillIn(L, `#${p}-w`, g);
  again(t, g + 0.4, 3, (at, k) => { KIDS.forEach((_, i) => { from(L, `#${p}-v${i}`, `opacity: 1, attr: { r: 24 }`, `opacity: 0, attr: { r: 120 }, duration: 0.7, ease: "power1.out"`, at); pop(L, `#${p}-h${i}`, at + 0.35); hop(L, `#${p}-k${i}`, at + 0.35, 22, 1); to(L, `#${p}-h${i}`, "opacity: 0, duration: 0.25", at + 2.5); }); if (!k) { pop(L, `#${p}-yes`, at + 0.8); pop(L, `#${p}-ok`, at + 1); fling(L, p, "sp", at + 1, 14, 260); } }, 26);
  return { svg, lines: L.join("\n") };
}

// ---- Page 7: eight lanes ---------------------------------------------------------------------------------------------------------------------------
function lanesScene(p, t) {
  const { L, g } = start(t), Y = (i) => 128 + i * 62;
  const svg = shell(p, `<g id="${p}-bg"><rect x="-40" y="-40" width="880" height="680" fill="#9bd18a"/></g><rect x="-60" y="70" width="920" height="504" fill="${RED}"/>${Array.from({ length: 9 }, (_, i) => `<path d="M-60 ${72 + i * 62.5} H860" stroke="#ffffff" stroke-width="5"/>`).join("")}<path d="M330 72 V572" stroke="#ffffff" stroke-width="10"/>
    ${Array.from({ length: 8 }, (_, i) => `${words(44, Y(i) - 14, 34, String(i + 1), "#ffffff")}<circle id="${p}-v${i}" cx="122" cy="${Y(i) - 26}" r="20" fill="none" stroke="${GOLD}" stroke-width="8" opacity="0"/>${speaker(`${p}-s${i}`, 122, Y(i) - 2, 0.54)}${tot(p, `k${i}`, 262, Y(i) + 4, 0.5, { ...TOTS[i % 4], at: i * 0.1 })}`).join("")}
    ${pill(p, `${p}-w`, 580, 34, "點解個個都有？", PURPLE, 38)}<g id="${p}-qm">${words(600, 380, 190, "？", "#ffffff")}</g>`, 800, 600);
  drawOn(L, p, t); pillIn(L, `#${p}-w`, t.at + 0.2);
  loop(L, `#${p}-qm`, "rotation: -7, transformOrigin: '50% 50%'", "rotation: 8", g, t, 0.9);
  again(t, g, 2.2, (at) => Array.from({ length: 8 }, (_, i) => from(L, `#${p}-v${i}`, `opacity: 1, attr: { r: 20 }`, `opacity: 0, attr: { r: 82 }, duration: 0.9, ease: "power1.out"`, at)), 34);
  return { svg, lines: L.join("\n") };
}

// ---- Page 8: the race ---------------------------------------------------------------------------------------------------------------------------------
function finalScene(p, t) {
  const { L, g } = start(t);
  const T = beats([15, 15, 16, 19, 18, 10]).map((s) => s + g), FIN = T[2];
  const marks = Array.from({ length: 9 }, (_, i) => `<path d="M${i * 220 - 100} 436 h74 M${i * 220 + 10} 494 h104" stroke="#f3a48f" stroke-width="7" stroke-linecap="round"/>`).join("");
  const svg = shell(p, `${track(p)}<g id="${p}-mk">${marks}</g><g id="${p}-sl">${startLine(420)}</g>
    <g id="${p}-fl" opacity="0"><path d="M900 296 V470 M1010 330 V520" stroke="#8a5a34" stroke-width="11" stroke-linecap="round"/><path d="M892 290 L1018 322 V372 L892 340Z" fill="#ffffff"/>${words(955, 346, 36, "終點", STOP)}</g>
    ${who(p, "chris", 620, 426, 170)}${who(p, "jessica", 760, 424, 166)}${robot(p, "bot", 470, 426, 0.66)}${arcs(p, "aw", 512, 300, "#bfeecf", 0.5)}
    <g id="${p}-rg">${runner(p, "r0", "ryan", 176, 456, 0.8, { still: 0.14 })}${runner(p, "r1", "ryan", 176, 456, 0.8, { dur: 0.62, at: 0.3, hidden: true })}</g><g id="${p}-dg">${runner(p, "d0", "dan", 320, 510, 0.88, { still: 0.14 })}${runner(p, "d1", "dan", 320, 510, 0.88, { dur: 0.64, hidden: true })}</g>
    ${who(p, "dan", 330, 512, 226, false, 3)}${who(p, "ryan", 140, 512, 214)}${puff(p, "pf", 320, 490)}
    <g id="${p}-beep" opacity="0">${words(470, 190, 90, "嘟！", GREEN)}</g>${pill(p, `${p}-ok`, 790, 80, "起步成功！", GREEN, 46)}
    <g id="${p}-gift" opacity="0"><g transform="translate(480 128)">${paper(p, `<path d="M-38 30 L-58 96 L-22 78 L0 104 L22 78 L58 96 L38 30Z" fill="${PINK}"/><circle r="68" fill="${GOLD}"/><circle r="53" fill="#fff6cf"/>`)}${words(0, -4, 30, "最靚", "#b8335f")}${words(0, 32, 30, "起步獎", "#b8335f")}</g></g>${ring(p, "r", 480, 128, GOLD, 11)}${bits(p, "sp", 480, 128, 20, { size: 15 })}<!--rain-->`);
  drawOn(L, p, t);
  ["chris", "jessica", "dan", "ryan"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  set(L, `${q(p, "dan")}, ${q(p, "ryan")}`, "opacity: 0", t.at);
  // 1. the sound, then both are off; the ground goes by
  pop(L, `#${p}-beep`, g - 0.3); lampOn(L, p, "bot", "green", g - 0.3); to(L, `#${p}-beep`, "opacity: 0, y: -60, duration: 0.4", g + 0.8);
  [["d", 0.05], ["r", 0.1]].forEach(([k, d]) => { to(L, `#${p}-${k}0`, "opacity: 0, duration: 0.08", g + d); to(L, `#${p}-${k}1`, "opacity: 1, duration: 0.08", g + d); });
  fling(L, p, "pf", g + 0.1, 9, 150, 0.8);
  to(L, `#${p}-sl`, `x: -700, duration: 1.3, ease: "power1.in"`, g + 0.1);
  L.push(`      tl.to("#${p}-mk", { x: -220, duration: 0.5, ease: "none", repeat: ${Math.round((FIN + 0.6 - g) / 0.5)} }, ${r2(g + 0.1)});`);
  pillIn(L, `#${p}-ok`, g + 1.2); pose(L, p, "chris", g, "cheer"); hop(L, q(p, "chris"), g + 1, 24, 2);
  to(L, `#${p}-dg`, `x: 150, duration: 2.6, ease: "sine.inOut"`, g + 0.5); to(L, `#${p}-rg`, `x: 170, duration: 2.6, ease: "sine.inOut"`, g + 0.5);
  // 2. cheering
  pose(L, p, "jessica", T[1], "show"); ["jessica", "chris"].forEach((w, i) => hop(L, q(p, w), T[1] + i * 0.2, 30, 5));
  to(L, `#${p}-rg`, `x: 420, duration: 2.4, ease: "sine.inOut"`, T[1] + 0.6); to(L, `#${p}-dg`, `x: 200, duration: 2.4, ease: "sine.inOut"`, T[1] + 0.6);
  // 3. the line: Ryan by a little
  from(L, `#${p}-fl`, "opacity: 1, x: 420", `x: 0, duration: 1, ease: "none"`, FIN - 0.5);
  to(L, `#${p}-rg`, `x: 1040, duration: 1.1, ease: "power1.in"`, FIN + 0.3); to(L, `#${p}-dg`, `x: 850, duration: 1.25, ease: "power1.in"`, FIN + 0.35);
  to(L, `#${p}-ok`, "opacity: 0, duration: 0.3", FIN);
  const rainbow = confetti(p, L, FIN + 1, 34);
  from(L, q(p, "ryan"), "opacity: 0, x: -300", "opacity: 1, x: 0, duration: 0.7", FIN + 1.8); from(L, q(p, "dan"), "opacity: 0, x: -500", "opacity: 1, x: 0, duration: 0.8", FIN + 1.9);
  pose(L, p, "ryan", FIN + 1.8, "approve");
  // 4. Dan is second, and glad
  pose(L, p, "dan", T[3], "self"); pose(L, p, "dan", T[3] + 1.3, "listen");
  // 5. the robot has something for him; 6. the prize
  pose(L, p, "chris", T[4], "point"); hop(L, `#${p}-bot`, T[4] + 0.6, 24, 3); wave(L, p, "bot", T[4] + 0.8);
  from(L, `#${p}-gift`, "opacity: 0, scale: 0.1, rotation: -200, transformOrigin: '50% 50%'", `opacity: 1, scale: 1, rotation: 0, duration: 0.9, ease: "back.out(1.5)"`, T[5] - 0.6);
  open(L, p, "r", T[5] + 0.2, 5); fling(L, p, "sp", T[5] + 0.2, 20, 300, 1.2);
  pose(L, p, "jessica", T[5], "show"); pose(L, p, "ryan", T[5] + 0.3, "approve"); ["ryan", "dan"].forEach((w) => hop(L, q(p, w), T[5] + 0.4, 34, 3)); emote(L, q(p, "ryan"), "love", T[5] + 0.6);
  // then it dances
  loop(L, `#${p}-bot`, "rotation: -9, transformOrigin: '50% 100%'", "rotation: 9", T[5] + 2, t, 0.34);
  again(t, T[5] + 3, 3, (at, k) => { lampOn(L, p, "bot", k % 2 ? "green" : "", at); hop(L, q(p, k % 2 ? "dan" : "ryan"), at, 26, 2); fling(L, p, "sp", at + 0.4, 20, 260); wave(L, p, "bot", at, 2); }, 16);
  return { turnTimes: T, svg: svg.replace("<!--rain-->", rainbow), lines: L.join("\n") };
}

// ---- Icons ------------------------------------------------------------------------------------------------------------------------------------------------
const lineIcon = iconOf((p) => `<rect x="20" y="86" width="100" height="26" fill="#f6c6bd"/><rect x="120" y="86" width="100" height="26" fill="#bfe6cc"/><path d="M120 54 V128" stroke="${STOP}" stroke-width="10" stroke-linecap="round"/>${words(120, 160, 27, "0.1 秒", STOP)}<path id="${p}-m" d="M60 82 l-13 -25 h26Z" fill="#1f5f5b"/>`, (L, p, at, _, t) => loop(L, `#${p}-m`, "x: 0", "x: 44", at, t, 0.9));
const earIcon = iconOf((p) => `<g transform="translate(140 96) scale(1.45)"><g id="${p}-r">${earShape("#f7cdb4")}</g></g>${arcs(p, "aw", 12, 92, AMBER, 0.95)}`, (L, p, at, _, t) => loop(L, `#${p}-r`, "scale: 1, svgOrigin: '0 0'", "scale: 1.1", at, t, 0.5));
const speakerIcon = iconOf((p) => `${tileFloor(RED)}${speaker(`${p}-r`, 84, 156, 1.3)}${arcs(p, "aw", 112, 96, AMBER, 1.05)}`, (L, p, at, _, t) => loop(L, `#${p}-r`, "scale: 1, transformOrigin: '50% 100%'", "scale: 1.05", at, t, 0.3));
const robotIcon = iconOf((p) => `${tileFloor("#7ecf9d")}${robot(p, "r", 120, 158, 0.56)}`, nod);

export const RUN_TRIVIA_3_SCENES = {
  "run3-hello": helloScene, "run3-false": falseScene, "run3-guess": guessScene, "run3-timeline": timelineScene, "run3-try": tryScene,
  "run3-far": farCard, "run3-late": lateCard, "run3-same": sameCard, "run3-lanes": lanesScene, "run3-final": finalScene,
  "icon-run3-line": lineIcon, "icon-run3-ear": earIcon, "icon-run3-speaker": speakerIcon, "icon-run3-robot": robotIcon,
};
