import { KIT, iconOf } from "./hanzi-kai.js";
import { cloud, loop, words, beats, again, bits, fling, ring, open, wash, light } from "./hanzi-p1-props.js";
import { runner, jointsAt } from "./runner.js";
import { pose, who, RED, PURPLE, BLUE, PINK, GREEN, GOLD, to, from, set, b, css, track, camera, tablet, snap, lens, print, prints, swap, puff, gapMark, plain, ground, horse, coil, arrow, nod, tileFloor } from "./run-trivia-props.js";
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
const { INK, r2, drawOn, room, paper, q, breathe, hop, shake, emote, pop, fade, pill, pillIn, confetti, shell, start } = KIT;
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
    pose(L, p, "ryan", at + 2.1, "wave");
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
  // Dan points to himself, then opens both hands. Ryan puts down his camera to think.
  pose(L, p, "dan", T[3], "self");
  pose(L, p, "dan", T[3] + 1, "shrug");
  to(L, `#${p}-camera`, "opacity: 0, y: 22, duration: 0.3", T[3] + 0.4);
  pose(L, p, "ryan", T[3] + 0.8, "think");
  // 5. Jessica is firm; 6. Ryan will find proof
  pose(L, p, "jessica", T[4], "shrug");
  emote(L, q(p, "jessica"), "wow", T[4] + 0.1, T[5]);
  to(L, `#${p}-real`, "opacity: 0, duration: 0.2", T[5]);
  pose(L, p, "ryan", T[5], "idea");
  hop(L, q(p, "ryan"), T[5] + 0.05, 20, 1);
  to(L, q(p, "ryan"), "x: -36, duration: 0.34, ease: 'power2.out'", T[5] + 0.68);
  pose(L, p, "jessica", T[5] + 0.7, "listen");
  pose(L, p, "ryan", T[5] + 1.2, "point");
  pillIn(L, `#${p}-find`, T[5] + 0.3);
  again(t, T[5] + 3, 3.2, (at, k) => { from(L, `#${p}-ph`, "rotation: -2", `rotation: ${k % 2 ? -5 : 3}, duration: 0.5, yoyo: true, repeat: 1, ease: "sine.inOut"`, at); pose(L, p, "jessica", at, k % 2 ? "ready" : "think"); from(L, `#${p}-gap`, "opacity: 1", "opacity: 0.3, duration: 0.4, yoyo: true, repeat: 3", at + 0.4); }, 12);
  return { turnTimes: T, svg, lines: L.join("\n") };
}

// ---- Page 3: the first question --------------------------------------------------------------------------------------------------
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
  pose(L, p, "ryan", T[3], "proof");
  hop(L, q(p, "ryan"), T[3] + 0.3, 36, 3);
  // 5. Jessica is sorry; 6. it is all right
  pose(L, p, "jessica", T[4], "think");
  emote(L, q(p, "jessica"), "wow", T[4] + 0.1, T[4] + 1.6);
  to(L, q(p, "jessica"), `x: -190, duration: 1.1, ease: "power1.inOut"`, T[4] + 2);
  hop(L, q(p, "jessica"), T[4] + 2, 10, 2);
  pose(L, p, "jessica", T[5] - 0.6, "listen");
  emote(L, q(p, "ryan"), "love", T[5] + 0.2);
  emote(L, q(p, "jessica"), "love", T[5] + 0.8);
  hop(L, q(p, "ryan"), T[5] + 0.2, 22, 2);
  to(L, `#${p}-down`, "opacity: 0, duration: 0.3", T[5]);
  pose(L, p, "chris", T[5] + 1, "cheer");
  pose(L, p, "dan", T[5] + 1, "stretch");
  hop(L, `${q(p, "chris")}, #${p}-pad, ${q(p, "dan")}`, T[5] + 1.1, 24, 3);
  // Then the box reads the frames in turn: a foot down, up, down, up, up.
  again(t, T[5] + 5, 5.5, (at) => [0, 1, 2, 3, 1].forEach((i, k) => to(L, `#${p}-box`, `x: ${X(i) - X(0)}, duration: 0.35, ease: "power2.inOut"`, at + k * 1)), 9);
  return { turnTimes: T, svg, lines: L.join("\n") };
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
  const svg = shell(p, `<g id="${p}-field">${track(p)}
    <path d="M1010 500 L1036 400 L1062 500 M1036 410 V500" stroke="#5b4630" stroke-width="8" stroke-linecap="round" fill="none"/>${tablet(`${p}-tab`, 1036, 384, 0.8)}
    ${TEAM.map((n, i) => runner(p, `go${i}`, n, 190 + i * 185, 502 - (i % 2) * 12, 0.72, { dur: 0.66 + i * 0.02, at: i * 0.21, hidden: true })).join("")}
    ${["三", "二", "一"].map((c, i) => `<g id="${p}-n${i}" opacity="0">${words(550, 250, 190, c, ["#ffffff", GOLD, PINK][i])}</g>`).join("")}
    ${snap(p, "A", X, Y, W, H, `${four(p, "a", ONE, W, base, s)}<g id="${p}-foot" opacity="0"><ellipse cx="${r2(W * 0.375 + 10)}" cy="${base - 4}" rx="60" ry="26" fill="none" stroke="${PINK}" stroke-width="7"/></g>`)}
    ${snap(p, "B", X, Y, W, H, `${four(p, "b", TWO, W, base, s)}<path id="${p}-line" d="M14 ${r2(base)} H${W - 14}" stroke="${GOLD}" stroke-width="6" stroke-dasharray="16 12" stroke-linecap="round" opacity="0"/>`)}
    <g id="${p}-head" opacity="0">${paper(p, `<path d="M${X + 90} ${Y - 56} L${X + W - 90} ${Y - 60} L${X + W - 80} ${Y + 4} L${X + 80} ${Y + 8}Z" fill="${PINK}"/>`)}${words(X + W / 2, Y - 10, 46, "我哋識飛！", "#ffffff")}</g>
    ${bits(p, "sp", X + W / 2, Y + H / 2, 22, { size: 15 })}${ring(p, "r", X + W / 2, Y + H / 2, GOLD, 10)}${puff(p, "pf", 470, 500)}</g>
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
  pose(L, p, "ryan", T[5], "proof");
  from(L, `#${p}-head`, `opacity: 0, y: -160, rotation: -7`, `opacity: 1, y: 0, rotation: 0, duration: 0.6, ease: "bounce.out"`, T[5] + 1.6);
  pose(L, p, "chris", T[5] + 1.8, "cheer");
  TEAM.forEach((w, i) => hop(L, q(p, w), T[5] + 2 + i * 0.1, 34, 3));
  const paperRain = confetti(p, L, T[5] + 1.9, 34);
  // Then it hangs in the corridor, and everyone who goes by stops to look.
  fade(L, `#${p}-hall`, END, 1, 0.5);
  set(L, `#${p}-field`, `visibility: "hidden"`, END + 0.6); // nothing of the field shows behind the corridor
  from(L, `#${p}-hung`, `y: -360`, `y: 0, duration: 0.8, ease: "back.out(1.1)"`, END + 0.2);
  TEAM.forEach((w, i) => { set(L, `${q(p, w)}-e-love`, "opacity: 0", END); pose(L, p, w, END, { chris: "look", jessica: "ready", dan: "clap", ryan: "boast" }[w]); });
  again(t, END + 3, 4, (at, k) => { const w = TEAM[(k * 2 + 1) % 4]; hop(L, q(p, w), at, 22, 2); pose(L, p, "jessica", at, k % 2 ? "ready" : "show"); pose(L, p, "dan", at + 1, k % 2 ? "clap" : "stretch"); }, 16);
  return { turnTimes: T, svg: svg.replace("<!--rain-->", paperRain), lines: L.join("\n") };
}

// ---- Icons for the opening tiles and the closing rows -----------------------------------------------------------------------------------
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
