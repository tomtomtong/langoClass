import { KIT, iconOf } from "./hanzi-kai.js";
import { outdoor, cloud, sun, tree, loop, words, beats, again, bits, fling, streaks, rush } from "./hanzi-p1-props.js";
import { runner } from "./runner.js";
import { pose, who, RED, PURPLE, BLUE, PINK, GREEN, GOLD, to, from, set, b, puff, plain, ground, nod, tileFloor, talks, panel, palm } from "./run-trivia-props.js";
// Running trivia, lesson 4: 「人同馬跑，邊個贏？」 (lessons/run-trivia-4-horse.json). Chris is the lead: he races the pony 棉花糖 up a
// hill, and stops for it when the heat is too much. Bobo the parrot has something to say at the start and at the end.
//   run4-hello    Bobo rides in on the pony            run4-hot, run4-sweaty, run4-pony   three cards: ten drops of sweat
//   run4-off      the pony is gone in a flash          run4-drops      where does the sweat go?
//   run4-guess    thirty-odd kilometres                run4-together   water, a towel, and over the line side by side
//   run4-years    the five years a runner won          run4-try        a wet hand and a dry one
const { INK, r2, drawOn, room, paper, q, breathe, hop, emote, pop, pill, pillIn, confetti, parrot, flap, shell, start } = KIT;
const WET = "#54ADF4", HOT = "#e0523a";

// ---- The hill ---------------------------------------------------------------------------------------------------------------------
// The path lies from y 400 down; `${p}-mv` and `${p}-far` are slid to the left when the runners move (see `scroll`).
const hill = (p, { late = false } = {}) => `${outdoor(p, ["#7fcbf0", "#fff1d2"], `${sun(`${p}-sun`, 960, 84, 44)}${cloud(`${p}-c1`, 210, 90, 0.7)}${cloud(`${p}-c2`, 640, 66, 0.55)}
  <path d="M-60 330 L120 150 L250 270 L420 110 L610 280 L760 170 L930 300 L1060 200 L1180 320 V420 H-60Z" fill="#a9c9d8"/><path d="M382 146 L420 110 L462 148 L436 140 L420 156 L402 140Z M92 178 L120 150 L150 178 L122 170Z M732 192 L760 170 L790 194 L760 186Z" fill="#ffffff"/>
  <path d="M-60 340 Q160 240 400 320 T860 300 T1180 330 V430 H-60Z" fill="#9fd48a"/>${late ? `<g id="${p}-dusk" opacity="0"><rect x="-60" y="-60" width="1220" height="470" fill="#ff9d5c" opacity="0.62"/><circle cx="700" cy="250" r="66" fill="#ffe08a"/><path d="M-60 330 L120 150 L250 270 L420 110 L610 280 L760 170 L930 300 L1060 200 L1180 320 V420 H-60Z" fill="#a8698a" opacity="0.72"/><path d="M-60 340 Q160 240 400 320 T860 300 T1180 330 V430 H-60Z" fill="#7d9a5a"/></g>` : ""}`)}
  <g id="${p}-far">${[40, 330, 620, 910, 1200, 1490, 1780, 2070].map((x, i) => tree(`${p}-tr${i}`, x, 386, i % 2 ? 0.52 : 0.68)).join("")}</g>
  <path d="M-60 372 Q540 352 1160 372 V600 H-60Z" fill="#7cc46a"/><path d="M-60 412 H1160 V600 H-60Z" fill="#e3bf8c"/><path d="M-60 412 H1160" stroke="#f4dcb4" stroke-width="8"/>
  <g id="${p}-mv">${Array.from({ length: 10 }, (_, i) => `<path d="M${i * 220 - 110} 446 h60 M${i * 220 + 6} 500 h86" stroke="#cfa56c" stroke-width="8" stroke-linecap="round"/><path d="M${i * 220 - 30} 404 q6 -20 12 0 q6 -24 12 0" stroke="#5aa64c" stroke-width="6" fill="none" stroke-linecap="round"/>`).join("")}</g><rect x="-60" y="372" width="1220" height="240" filter="url(#${p}-pageGrain)"/>`;
// The ground goes by from `at` until `end`; one step is 220 units, so it joins up with itself.
const scroll = (L, p, at, end, step = 0.55) => { const n = Math.max(1, Math.round((end - at) / step)); L.push(`      tl.fromTo("#${p}-mv", { x: 0 }, { x: -220, duration: ${step}, ease: "none", repeat: ${n - 1}, immediateRender: false }, ${r2(at)});`); const m = Math.max(1, Math.round((n * step) / (step * 6))); L.push(`      tl.fromTo("#${p}-far", { x: 0 }, { x: -580, duration: ${r2((n * step) / m)}, ease: "none", repeat: ${m - 1}, immediateRender: false }, ${r2(at)});`); };

// ---- 棉花糖, the pony ------------------------------------------------------------------------------------------------------------------
// Side view, feet at (x, y), about 250 tall at scale 1. `gait`: gallop, walk, stand, or tired (head low, panting).
const COAT = "#fff4e4", LINE = "#dcc09a", MANE = "#ff9fc2";
const GALLOP = [[0, 46], [30, -40], [60, -10], [100, 46]], STROLL = [[0, 22], [50, -22], [100, 22]];
const pony = (p, key, x, y, s = 1, { gait = "stand", dur, flip = false, rider = "" } = {}) => {
  const id = `${p}-${key}`, move = gait === "gallop" ? GALLOP : gait === "walk" ? STROLL : null, T = dur || (gait === "gallop" ? 0.56 : 1.3), low = gait === "tired" ? 26 : 0;
  const kf = (n, rows) => `@keyframes ${id}-${n}{${rows.map(([a, v]) => `${a}%{transform:${v}}`).join("")}}`;
  const run = (sel, n, d, delay = 0, ease = "ease-in-out") => `#${id} ${sel}{animation:${id}-${n} ${r2(d)}s ${ease} ${r2(-delay)}s infinite}`;
  const sheet = `<style>${move ? kf("u", move.map(([a, v]) => [a, `rotate(${v}deg)`])) + kf("l", gait === "gallop" ? [[0, "rotate(0deg)"], [30, "rotate(20deg)"], [65, "rotate(88deg)"], [100, "rotate(0deg)"]] : [[0, "rotate(0deg)"], [50, "rotate(6deg)"], [75, "rotate(46deg)"], [100, "rotate(0deg)"]]) + [0, 1, 2, 3].map((i) => { const d = T * (gait === "gallop" ? [0, 0.1, 0.5, 0.6] : [0, 0.5, 0.25, 0.75])[i]; return run(`.u${i}`, "u", T, d) + run(`.l${i}`, "l", T, d); }).join("") : ""}${kf("b", gait === "gallop" ? [[0, "translate(0px,0px) rotate(-3deg)"], [50, "translate(0px,-20px) rotate(3deg)"], [100, "translate(0px,0px) rotate(-3deg)"]] : gait === "tired" ? [[0, "scaleY(1)"], [50, "scaleY(1.045)"], [100, "scaleY(1)"]] : [[0, "translate(0px,0px)"], [50, "translate(0px,-4px)"], [100, "translate(0px,0px)"]])}${run(".bd", "b", gait === "tired" ? 0.7 : gait === "gallop" ? T : 1.3)}${kf("t", [[0, "rotate(-14deg)"], [50, "rotate(16deg)"], [100, "rotate(-14deg)"]])}${run(".tl", "t", gait === "gallop" ? 0.5 : gait === "tired" ? 5 : 1.1)}${kf("h", [[0, `rotate(${low}deg)`], [50, `rotate(${low + (gait === "tired" ? 5 : 4)}deg)`], [100, `rotate(${low}deg)`]])}${run(".hd", "h", gait === "tired" ? 0.7 : 1.3)}@media (prefers-reduced-motion:reduce){#${id} *{animation:none!important}}</style>`;
  const leg = (i, lx, far) => `<g transform="translate(${lx} -84)"><g class="u${i}" transform="rotate(${move ? [-20, 24, 28, -18][i] : 0})"><path d="M0 0 V42" stroke="${LINE}" stroke-width="30" stroke-linecap="round"/><path d="M0 0 V42" stroke="${far ? "#ecd9bd" : COAT}" stroke-width="23" stroke-linecap="round"/><g transform="translate(0 42)"><g class="l${i}"><path d="M0 0 V30" stroke="${LINE}" stroke-width="25" stroke-linecap="round"/><path d="M0 0 V30" stroke="${far ? "#ecd9bd" : COAT}" stroke-width="18" stroke-linecap="round"/><path d="M-13 28 H13 L16 43 H-16Z" fill="#a8744a"/></g></g></g></g>`;
  return `${sheet}<g id="${id}"><g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})"><ellipse cx="6" cy="1" rx="104" ry="10" fill="#3C2814" opacity="0.24"/><g class="bd">
    ${leg(1, -42, true)}${leg(3, 58, true)}
    <g transform="translate(-76 -128)"><g class="tl"><path d="M6 -6 Q-46 -22 -56 26 Q-62 62 -38 74 Q-44 48 -24 38 Q-2 26 10 12Z" fill="${MANE}" stroke="#ffffff" stroke-width="5" stroke-linejoin="round"/></g></g>
    <path d="M-88 -112 Q-90 -160 -38 -160 Q10 -152 42 -162 Q92 -160 90 -108 Q86 -62 40 -62 Q-10 -56 -50 -62 Q-86 -66 -88 -112Z" fill="${COAT}" stroke="${LINE}" stroke-width="5"/>
    ${leg(0, -60)}${leg(2, 42)}<path d="M-46 -161 Q-10 -150 18 -158 L24 -104 Q-10 -94 -52 -104Z" fill="${PURPLE}" stroke="#ffffff" stroke-width="5"/><path d="M-14 -122 C-30 -138 -24 -148 -14 -138 C-4 -148 2 -138 -14 -122Z" fill="#ffffff"/>
    ${rider}<g transform="translate(66 -138)"><g class="hd" transform="rotate(${low})"><path d="M-30 20 Q-18 -40 12 -66 L48 -40 Q36 0 24 30Z" fill="${COAT}" stroke="${LINE}" stroke-width="5"/><path d="M14 -92 L10 -124 L34 -102Z" fill="${COAT}" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/><path d="M6 -58 Q6 -102 46 -102 Q82 -98 88 -72 Q108 -64 108 -44 Q104 -24 82 -28 Q52 -26 34 -34 Q8 -36 6 -58Z" fill="${COAT}" stroke="${LINE}" stroke-width="5"/><path d="M84 -72 Q110 -66 109 -44 Q104 -24 82 -28 Q72 -48 84 -72Z" fill="#ffd9dc"/><circle cx="98" cy="-54" r="4" fill="#c98a8a"/><path d="M76 -38 q10 6 20 0" stroke="#b97a6a" stroke-width="4" fill="none" stroke-linecap="round"/>
      ${gait === "tired" ? `<path d="M44 -66 q10 8 20 0" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M82 -30 q8 16 16 0" fill="#f28a9a" stroke="#c9566a" stroke-width="3"/>` : `<ellipse cx="54" cy="-68" rx="9" ry="12" fill="${INK}"/><circle cx="57" cy="-73" r="3.6" fill="#ffffff"/>`}<ellipse cx="42" cy="-48" rx="10" ry="6" fill="#ffb3b8" opacity="0.8"/>
      <path d="M30 -108 Q6 -120 -6 -96 Q-26 -84 -20 -60 Q-40 -44 -30 -20 Q-42 -2 -28 14 Q-14 4 -12 -14 Q4 -28 0 -46 Q14 -58 14 -76 Q30 -74 46 -92 Q44 -106 30 -108Z" fill="${MANE}" stroke="#ffffff" stroke-width="5" stroke-linejoin="round"/></g></g></g></g></g>`;
};
const heat = (p, key, x, y, color = HOT) => `<style>@keyframes ${p}-${key}-k{0%{opacity:0;transform:translate(0px,14px)}40%{opacity:.9}100%{opacity:0;transform:translate(0px,-34px)}}${[0, 1, 2].map((i) => `#${p}-${key}${i}{animation:${p}-${key}-k 1.6s ease-out ${i * 0.4}s infinite}`).join("")}@media (prefers-reduced-motion:reduce){${[0, 1, 2].map((i) => `#${p}-${key}${i}`).join(",")}{animation:none;opacity:.7}}</style><g transform="translate(${x} ${y})">${[-34, 0, 34].map((a, i) => `<g id="${p}-${key}${i}" opacity="0.7"><path d="M${a} 20 q-12 -14 0 -28 q12 -14 0 -28" stroke="${color}" stroke-width="8" fill="none" stroke-linecap="round"/></g>`).join("")}</g>`;
const drop = (x, y, s = 1, fill = WET) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -22 Q17 2 15 13 A15 15 0 0 1 -15 13 Q-17 2 0 -22Z" fill="${fill}" stroke="#ffffff" stroke-width="3.5"/>`;
const bottle = (id, x, y, s = 1) => `<g id="${id}"><g transform="translate(${x} ${y}) scale(${s})"><rect x="-15" y="-78" width="30" height="14" rx="4" fill="${RED}"/><path d="M-20 -62 H20 Q28 -54 28 -44 V0 Q28 8 20 8 H-20 Q-28 8 -28 0 V-44 Q-28 -54 -20 -62Z" fill="#cdeeff" stroke="#ffffff" stroke-width="5"/><path d="M-24 -32 H24 V0 Q24 4 19 4 H-19 Q-24 4 -24 0Z" fill="${WET}"/></g></g>`;

// ---- Page 1: hello -----------------------------------------------------------------------------------------------------------------------
function helloScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${hill(p)}${who(p, "jessica", 90, 506, 200)}${who(p, "dan", 1010, 508, 196, false, 3)}${who(p, "ryan", 888, 508, 204)}
    ${pony(p, "po", 640, 500, 1.0, { rider: `<g transform="translate(-16 -156) scale(-0.9 0.9)">${parrot(p)}</g>` })}${who(p, "chris", 290, 512, 288)}
    ${b(p, "say", 350, 56, 312, 384, "你好！我叫 Chris！", 32)}${b(p, "say2", 720, 130, 150, 668, "你好！", 32, "#E3F7F1")}`);
  drawOn(L, p, t);
  ["jessica", "dan", "ryan", "chris"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  again(t, g, 11, (at, k) => {
    if (!k) from(L, `#${p}-po`, "x: 660", `x: 0, duration: 1.8, ease: "power2.out"`, at);
    hop(L, `#${p}-po`, at + 1.8, 24, 2); flap(L, p, at + 1.8, 9);
    pose(L, p, "chris", at + 2, "cheer"); hop(L, q(p, "chris"), at + 2, 26, 2); pop(L, `#${p}-say`, at + 2.2);
    pop(L, `#${p}-say2`, at + 3.8); flap(L, p, at + 3.8, 9);
    [["jessica", "show"], ["dan", "stretch"], ["ryan", "approve"]].forEach(([w, a], i) => { pose(L, p, w, at + 4.2 + i * 0.2, a); hop(L, q(p, w), at + 4.2 + i * 0.2, 20, 2); });
    [["jessica", "ready"], ["dan", "clap"], ["ryan", "boast"], ["chris", "think"]].forEach(([w, a]) => pose(L, p, w, at + 9, a));
    to(L, `#${p}-say, #${p}-say2`, "opacity: 0, duration: 0.3", at + 9.5);
  }, 6);
  return { svg, lines: L.join("\n") };
}

// ---- Page 2: gone in a flash --------------------------------------------------------------------------------------------------------------
function offScene(p, t) {
  const { L, g } = start(t);
  const T = beats([11, 11, 19, 16, 14, 13]).map((s) => s + g);
  const svg = shell(p, `${hill(p)}<g id="${p}-st"><path d="M470 286 V470 M610 300 V520" stroke="#8a5a34" stroke-width="12" stroke-linecap="round"/><path d="M460 280 L622 300 V356 L460 334Z" fill="#ffffff"/>${words(541, 332, 36, "起點", HOT)}</g>
    ${who(p, "jessica", 830, 440, 184)}${who(p, "dan", 980, 442, 180, false, 3)}
    <g id="${p}-pg">${pony(p, "po", 340, 448, 0.84)}</g><g id="${p}-ph" opacity="0">${pony(p, "pr", 340, 448, 0.84, { gait: "gallop" })}</g>${puff(p, "pf", 340, 440)}
    ${talks(p, "chris", `<g id="${p}-go0">${runner(p, "r0", "chris", 140, 508, 0.94, { gait: "walk", still: 0.06 })}</g><g id="${p}-go1" opacity="0">${runner(p, "r1", "chris", 140, 508, 0.94, { dur: 0.74 })}</g>`)}
    ${streaks(p, "sk", [[420, 330, 190], [520, 380, 240], [460, 420, 170], [640, 350, 210], [700, 404, 190]])}
    <g id="${p}-fly" opacity="0"><g transform="translate(560 250) scale(-1.05 1.05)">${parrot(p)}</g></g>${b(p, "home", 590, 60, 270, 604, "返屋企啦！", 42, "#E6F7D9")}
    <g id="${p}-l4" opacity="0">${panel(p, 30, 26, 330, 104, "#ffffff")}${words(118, 92, 42, "4 隻腳", "#b8335f")}${words(272, 92, 42, "2 隻腳", BLUE)}</g>${heat(p, "ht", 960, 190, "#f08a3a")}`);
  drawOn(L, p, t);
  ["jessica", "dan"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  // 1. off: the pony is a streak
  to(L, `#${p}-pg, #${p}-go0`, "opacity: 0, duration: 0.1", g); to(L, `#${p}-ph, #${p}-go1`, "opacity: 1, duration: 0.1", g);
  fling(L, p, "pf", g, 9, 190, 0.9); to(L, `#${p}-ph`, `x: 1100, duration: 1, ease: "power2.in"`, g + 0.1); rush(L, p, "sk", 5, g + 0.5, 4);
  to(L, `#${p}-go1`, `x: 150, duration: 3, ease: "sine.inOut"`, g + 0.4); to(L, `#${p}-st`, `x: -760, duration: 1.8, ease: "power1.in"`, g + 0.2); scroll(L, p, g + 0.2, Math.min(t.leave, g + 80));
  // 2. nothing to see
  pose(L, p, "jessica", T[1], "think"); hop(L, q(p, "jessica"), T[1], 26, 2); emote(L, q(p, "jessica"), "wow", T[1] + 0.3, T[2]);
  // 3. Bobo
  from(L, `#${p}-fly`, "opacity: 1, x: 560, y: -160", `x: 0, y: 0, duration: 1.1, ease: "power1.out"`, T[2] - 0.3); flap(L, p, T[2] - 0.3, 25);
  pop(L, `#${p}-home`, T[2] + 1); pose(L, p, "dan", T[2], "stretch");
  loop(L, `#${p}-fly`, "y: 0", "y: -14", T[2] + 1, t, 0.5);
  // 4. Chris keeps going; 5. four legs, two legs
  to(L, `#${p}-home`, "opacity: 0, duration: 0.3", T[3] + 1.5);
  pose(L, p, "dan", T[4], "clap"); pop(L, `#${p}-l4`, T[4] + 0.6); emote(L, q(p, "dan"), "q", T[4] + 0.4, T[5] + 1);
  // 6. slowly, without stopping
  from(L, `#${p}-go1`, "x: 150", `x: 240, duration: 1.6, ease: "sine.inOut"`, T[5]);
  pose(L, p, "jessica", T[5] + 1, "show"); hop(L, q(p, "jessica"), T[5] + 1, 24, 3);
  again(t, T[5] + 4, 3.6, (at, k) => { flap(L, p, at, 9); to(L, `#${p}-go1`, `x: ${k % 2 ? 240 : 170}, duration: 2.6, ease: "sine.inOut"`, at); if (k % 2) pop(L, `#${p}-home`, at); else to(L, `#${p}-home`, "opacity: 0, duration: 0.3", at); pose(L, p, "jessica", at, k % 2 ? "ready" : "show"); }, 14);
  return { turnTimes: T, svg, lines: L.join("\n") };
}

// ---- Page 3: thirty-odd kilometres ---------------------------------------------------------------------------------------------------------
function guessScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${plain(p)}<path d="M-60 470 Q150 330 330 420 T620 360 T900 420 V700 H-60Z" fill="#9fd48a"/>${ground(p, 510)}
    ${pony(p, "po", 560, 526, 0.98, { gait: "gallop" })}${runner(p, "r1", "chris", 220, 526, 1.04, { dur: 0.74 })}
    ${paper(p, `<path d="M222 40 H560 L604 92 L560 144 H222Z" fill="${GREEN}"/>`)}${words(402, 110, 50, "三十幾公里", "#ffffff")}<g id="${p}-qm">${words(424, 262, 110, "？", PURPLE)}</g>${bits(p, "sp", 400, 262, 12, { size: 13 })}`, 800, 600);
  drawOn(L, p, t);
  loop(L, `#${p}-qm`, "rotation: -9, transformOrigin: '50% 50%'", "rotation: 9", g, t, 0.8);
  again(t, g, 3.2, (at, k) => { to(L, `#${p}-r1`, `x: ${k % 2 ? 0 : 60}, duration: 1.6, ease: "sine.inOut"`, at); to(L, `#${p}-po`, `x: ${k % 2 ? 0 : -50}, duration: 1.6, ease: "sine.inOut"`, at); fling(L, p, "sp", at + 1.4, 12, 170); }, 24);
  return { svg, lines: L.join("\n") };
}

// ---- Page 4: five years --------------------------------------------------------------------------------------------------------------------------
const YEARS = [2004, 2007, 2022, 2023, 2025];
function yearsScene(p, t) {
  const { L, g } = start(t);
  const T = beats([15, 18, 16, 14, 16, 15]).map((s) => s + g), X = (i) => 168 + i * 191, END = T[5];
  const svg = shell(p, `${hill(p)}${paper(p, `<rect x="44" y="14" width="1012" height="252" rx="22" fill="#b07a48"/><rect x="60" y="30" width="980" height="220" rx="14" fill="#fff6e6"/>`)}
    ${words(300, 72, 32, "人同馬長跑賽", "#7a4a2a")}<g id="${p}-old">${words(762, 72, 30, "1980 年開始", "#7a4a2a")}</g><g id="${p}-rest" opacity="0">${words(762, 72, 30, "其他年份：馬贏", "#b8335f")}</g>
    ${YEARS.map((y, i) => `<g id="${p}-b${i}"><rect x="${X(i) - 84}" y="94" width="168" height="138" rx="14" fill="#8a5a34"/>${words(X(i), 184, 64, "？", "#fff3d6")}</g><g id="${p}-y${i}" opacity="0"><rect x="${X(i) - 84}" y="94" width="168" height="138" rx="14" fill="${GOLD}"/>${words(X(i), 150, 48, String(y), INK)}${words(X(i), 206, 38, "人贏！", "#b8335f")}</g>`).join("")}
    ${who(p, "jessica", 130, 512, 196)}${who(p, "dan", 290, 512, 190, false, 3)}
    ${talks(p, "chris", runner(p, "r1", "chris", 560, 506, 0.72, { dur: 0.78 }))}<g id="${p}-pg">${pony(p, "po", 850, 504, 0.72)}</g>
    ${bottle(`${p}-wb`, 206, 420, 0.7)}${YEARS.map((_, i) => `<g id="${p}-n${i}" opacity="0"><circle cx="${X(i) + 76}" cy="102" r="24" fill="${PINK}" stroke="#ffffff" stroke-width="5"/>${words(X(i) + 76, 113, 30, String(i + 1), "#ffffff")}</g>`).join("")}${bits(p, "sp", 550, 160, 20, { size: 15 })}`);
  drawOn(L, p, t);
  ["jessica", "dan"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  set(L, `#${p}-wb`, "opacity: 0", t.at);
  scroll(L, p, g, Math.min(t.leave, g + 80), 0.7);
  const turn = (i, at) => { to(L, `#${p}-b${i}`, `scaleX: 0, transformOrigin: "50% 50%", duration: 0.18, ease: "power1.in"`, at); to(L, `#${p}-b${i}`, "opacity: 0, duration: 0.01", at + 0.18); from(L, `#${p}-y${i}`, `opacity: 1, scaleX: 0, transformOrigin: "50% 50%"`, `scaleX: 1, duration: 0.3, ease: "back.out(2)"`, at + 0.18); };
  pose(L, p, "jessica", g, "show"); turn(0, g + 0.5); turn(1, g + 1.6);
  pose(L, p, "dan", T[1], "stretch"); hop(L, q(p, "dan"), T[1], 24, 2); turn(2, T[1] + 0.7); turn(3, T[1] + 1.9); turn(4, T[1] + 3.1);
  YEARS.forEach((_, i) => pop(L, `#${p}-n${i}`, T[2] + i * 0.42)); fling(L, p, "sp", T[2] + 2.3, 20, 360, 1.2);
  to(L, `#${p}-old`, "opacity: 0, duration: 0.2", T[3] + 0.8); pop(L, `#${p}-rest`, T[3] + 1); pose(L, p, "dan", T[3], "rest"); hop(L, `#${p}-pg`, T[3] + 1, 30, 3);
  to(L, `#${p}-r1`, `x: 60, duration: 1.4, ease: "sine.inOut"`, T[4]); emote(L, q(p, "jessica"), "love", T[4] + 1);
  pose(L, p, "jessica", END, "show"); pop(L, `#${p}-wb`, END + 0.6); hop(L, `${q(p, "jessica")}, #${p}-wb`, END + 1, 26, 3); pose(L, p, "dan", END, "stretch");
  again(t, END + 4, 4, (at) => YEARS.forEach((_, i) => hop(L, `#${p}-y${i}, #${p}-n${i}`, at + i * 0.18, 14, 1)), 14);
  return { turnTimes: T, svg, lines: L.join("\n") };
}

// ---- Page 5: a wet hand and a dry hand ---------------------------------------------------------------------------------------------------------------
function tryScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${room(p, "classroom")}${panel(p, 24, 28, 400, 464, "#dff1ff")}${panel(p, 676, 28, 400, 464, "#fff0dc")}
    ${pill(p, `${p}-l1`, 224, 76, "濕手背", BLUE, 42)}${pill(p, `${p}-l2`, 876, 76, "乾手背", "#c07a12", 42)}
    <g transform="translate(224 318) scale(2.1)">${palm(true)}</g><g transform="translate(876 318) scale(2.1)">${palm(false)}</g>
    ${[[196, 356], [240, 340], [214, 318], [256, 372], [184, 326]].map(([x, y]) => drop(x, y, 0.6)).join("")}${heat(p, "vp", 224, 196, "#7cc8ff")}
    ${words(224, 468, 38, "水氣飛走", BLUE)}${words(876, 468, 38, "冇水飛走", "#a8620a")}
    <g id="${p}-cool" opacity="0"><circle cx="352" cy="166" r="42" fill="${BLUE}" stroke="#ffffff" stroke-width="6"/>${words(352, 182, 44, "涼", "#ffffff")}</g>
    ${who(p, "tommy", 550, 512, 330)}`);
  drawOn(L, p, t);
  breathe(L, q(p, "tommy"), t.at, t);
  pillIn(L, `#${p}-l1`, t.at + 0.2); pillIn(L, `#${p}-l2`, t.at + 0.35);
  again(t, g, 3, (at, k) => { pose(L, p, "tommy", at, k % 2 ? "teach" : "present"); hop(L, q(p, "tommy"), at, 10, 1); }, 28);
  pop(L, `#${p}-cool`, g + 9); loop(L, `#${p}-cool`, "scale: 1, transformOrigin: '50% 50%'", "scale: 1.14", g + 9.6, t, 0.7);
  return { svg, lines: L.join("\n") };
}

// ---- Page 6: heat, sweat, horses ------------------------------------------------------------------------------------------------------------------------
const thermo = (p, x, y, level) => `<g transform="translate(${x} ${y})"><path d="M-26 -250 Q-26 -276 0 -276 Q26 -276 26 -250 V-54 A46 46 0 1 1 -26 -54Z" fill="#ffffff" stroke="#8f9bb8" stroke-width="8"/><circle cy="-22" r="31" fill="${HOT}"/><g id="${p}-merc"><rect x="-13" y="${-40 - level}" width="26" height="${level}" rx="12" fill="${HOT}"/></g>${[0, 1, 2, 3, 4].map((i) => `<path d="M34 ${-80 - i * 42} h22" stroke="#8f9bb8" stroke-width="6" stroke-linecap="round"/>`).join("")}</g>`;
function hotCard(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${plain(p)}${ground(p, 500)}<ellipse id="${p}-glow" cx="270" cy="350" rx="170" ry="190" fill="${HOT}" opacity="0.16"/>${runner(p, "r1", "chris", 262, 522, 1.34, { dur: 0.72 })}${heat(p, "h1", 120, 250)}${heat(p, "h2", 420, 250)}${thermo(p, 620, 476, 180)}${pill(p, `${p}-w`, 640, 100, "熱", HOT, 64)}`, 800, 600);
  drawOn(L, p, t); pillIn(L, `#${p}-w`, g);
  again(t, g, 5, (at) => { from(L, `#${p}-merc`, `scaleY: 0.25, svgOrigin: "620 436"`, `scaleY: 1, duration: 3.2, ease: "power1.inOut"`, at); from(L, `#${p}-glow`, "opacity: 0.04", `opacity: 0.34, duration: 3.2, ease: "sine.in"`, at); }, 16);
  return { svg, lines: L.join("\n") };
}
// Ten drops of sweat: `n` of them turn into steam and take heat away (a half counts as half a drop).
const sweatCard = (word, color, n, draw, line) => (p, t) => {
  const { L, g } = start(t), X = (i) => 92 + i * 68;
  const svg = shell(p, `${plain(p)}${ground(p, 400, { run: false })}${draw(p)}<rect x="40" y="452" width="720" height="118" rx="22" fill="#ffffff"/>
    ${Array.from({ length: 10 }, (_, i) => { const on = i < Math.ceil(n), half = on && i + 1 > n; return `${drop(X(i), 494, 1.05, "#cfdbe4")}${on ? `<g id="${p}-d${i}">${half ? `<clipPath id="${p}-hc"><rect x="${X(i) - 20}" y="462" width="20" height="60"/></clipPath><g clip-path="url(#${p}-hc)">${drop(X(i), 494, 1.05)}</g>` : drop(X(i), 494, 1.05)}</g><g id="${p}-v${i}" opacity="0"><path d="M${X(i)} 472 q-12 -13 0 -26 q12 -13 0 -26" stroke="${WET}" stroke-width="8" fill="none" stroke-linecap="round"/></g>` : ""}`; }).join("")}
    ${words(400, 558, 28, line, INK)}${pill(p, `${p}-w`, 660, 100, word, color, 64)}`, 800, 600);
  drawOn(L, p, t); pillIn(L, `#${p}-w`, g);
  again(t, g + 1, 5.4, (at) => { for (let i = 0; i < Math.ceil(n); i++) { const s = at + i * 0.3; to(L, `#${p}-d${i}`, "opacity: 0.25, duration: 0.4", s); from(L, `#${p}-v${i}`, "opacity: 0, y: 0", `opacity: 1, y: -34, duration: 0.5, ease: "power1.out"`, s); to(L, `#${p}-v${i}`, "opacity: 0, y: -96, duration: 0.9", s + 0.5); to(L, `#${p}-d${i}`, "opacity: 1, duration: 0.3", at + 4.4); } }, 15);
  return { svg, lines: L.join("\n") };
};
const sweatyCard = sweatCard("汗", BLUE, 5, (p) => `${runner(p, "r1", "chris", 300, 420, 1.12, { dur: 0.74 })}${heat(p, "h1", 300, 72, WET)}`, "人：十滴汗，最多五滴變水氣");
const ponyCard = sweatCard("馬", "#c07a12", 2.5, (p) => `${pony(p, "po", 280, 420, 1.14, { gait: "walk", dur: 1.1 })}${heat(p, "h1", 250, 120, HOT)}`, "馬：十滴汗，兩三滴變水氣");

// ---- Page 7: where does it go? ------------------------------------------------------------------------------------------------------------------------------
function dropsScene(p, t) {
  const { L, g } = start(t), W = 232, X = (i) => 30 + i * 254, C = (i) => X(i) + W / 2, OPT = ["滴落地下", "變水氣飛走", "留喺件衫"];
  const shirt = (x, y) => `<path d="M${x - 78} ${y - 58} L${x - 34} ${y - 84} Q${x} ${y - 62} ${x + 34} ${y - 84} L${x + 78} ${y - 58} L${x + 62} ${y - 14} L${x + 44} ${y - 24} V${y + 84} H${x - 44} V${y - 24} L${x - 62} ${y - 14}Z" fill="#f8cf6a" stroke="#d99a2a" stroke-width="5" stroke-linejoin="round"/>`;
  const pics = [`<path d="M${X(0) + 14} 400 H${X(0) + W - 14} V446 H${X(0) + 14}Z" fill="#c9a87a"/><ellipse cx="${C(0)}" cy="408" rx="62" ry="13" fill="${WET}"/><g id="${p}-f0">${drop(C(0), 210, 1.9)}</g>`,
    `${drop(C(1), 392, 1.9)}${heat(p, "vp", C(1), 300, WET)}<g id="${p}-f1">${words(C(1), 214, 34, "熱 走喇", HOT)}</g>`,
    `${shirt(C(2), 300)}<g id="${p}-f2">${[[-20, 250], [22, 284], [-14, 322], [20, 350]].map(([a, y]) => drop(C(2) + a, y, 0.9)).join("")}</g>`];
  const svg = shell(p, `${plain(p)}${pill(p, `${p}-w`, 400, 66, "邊個幫到你降溫？", PURPLE, 42)}
    ${OPT.map((w, i) => `<g id="${p}-o${i}">${paper(p, `<rect x="${X(i)}" y="124" width="${W}" height="424" rx="22" fill="#ffffff"/>`)}<rect x="${X(i) + 12}" y="136" width="${W - 24}" height="316" rx="14" fill="#eaf6fd"/>${pics[i]}${words(C(i), 510, i === 1 ? 36 : 40, w, INK)}</g>`).join("")}`, 800, 600);
  drawOn(L, p, t);
  pillIn(L, `#${p}-w`, t.at + 0.3);
  again(t, g, 1.9, (at) => { from(L, `#${p}-f0`, "y: 0, opacity: 1", `y: 170, duration: 0.8, ease: "power2.in"`, at); to(L, `#${p}-f0`, "opacity: 0, duration: 0.1", at + 0.8); }, 40);
  loop(L, `#${p}-f1`, "y: 0", "y: -14", g, t, 0.9);
  loop(L, `#${p}-f2`, "y: 0", "y: 4", g, t, 1.2);
  return { svg, lines: L.join("\n"), choices: Object.fromEntries(OPT.map((w, i) => [w, `${p}-o${i}`])) };
}

// ---- Page 8: side by side --------------------------------------------------------------------------------------------------------------------------------------
function togetherScene(p, t) {
  const { L, g } = start(t);
  const T = beats([17, 13, 12, 15, 13, 22]).map((s) => s + g), END = T[5] + 22 * 0.22 + 2;
  const basket = `<g transform="translate(830 500)">${paper(p, `<path d="M-64 -44 H64 L50 6 H-50Z" fill="#c48a4a"/>`)}${[[-38, -52], [0, -60], [38, -52], [-18, -74], [20, -78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="21" fill="${STOPRED}" stroke="#ffffff" stroke-width="3"/><path d="M${x} ${y - 19} q3 -9 10 -11" stroke="#5b3a24" stroke-width="4" fill="none" stroke-linecap="round"/>`).join("")}</g>`;
  const svg = shell(p, `${hill(p, { late: true })}
    <g id="${p}-bt">${tree(`${p}-big`, 300, 440, 1.5)}<ellipse cx="330" cy="470" rx="230" ry="26" fill="#3c6b2e" opacity="0.28"/></g>
    <g id="${p}-arch" opacity="0"><path d="M700 190 V470 M930 210 V520" stroke="#8a5a34" stroke-width="14" stroke-linecap="round"/><path d="M688 176 L944 200 V268 L688 240Z" fill="#ffffff"/>${words(816, 238, 52, "終點", HOT)}</g>
    <g id="${p}-pt">${pony(p, "pq", 360, 486, 0.98, { gait: "tired" })}${heat(p, "ht", 330, 240, HOT)}</g><g id="${p}-pk" opacity="0">${pony(p, "pw", 420, 486, 0.98, { gait: "walk" })}</g><g id="${p}-ps" opacity="0">${pony(p, "pz", 420, 486, 0.98)}</g>
    <g id="${p}-pail" opacity="0">${paper(p, `<path d="M521 451 H579 L574 502 H526Z" fill="#316399"/>`)}<ellipse cx="550" cy="451" rx="29" ry="7" fill="${WET}"/></g>
    <g id="${p}-wk" opacity="0">${runner(p, "w0", "jessica", 190, 500, 0.72, { gait: "walk", dur: 1.15 })}${runner(p, "w2", "dan", 790, 500, 0.72, { gait: "walk", dur: 1.15, at: 0.5 })}${runner(p, "w1", "chris", 620, 508, 0.78, { gait: "walk", dur: 1.15, at: 0.25 })}</g>
    ${who(p, "jessica", 110, 510, 206)}${who(p, "chris", 672, 512, 254, false, 4)}${who(p, "dan", 900, 510, 200, false, 3)}
    <g id="${p}-tw" opacity="0">${paper(p, `<path d="M236 300 Q290 286 350 302 L346 352 Q290 338 240 352Z" fill="#8fd0f0"/>`)}</g>${bits(p, "sw", 360, 330, 10, { water: true, size: 11 })}${bits(p, "sp", 560, 300, 22, { size: 15 })}<!--rain-->
    <g id="${p}-ap" opacity="0">${basket}</g><g id="${p}-fly" opacity="0"><g transform="translate(830 424) scale(1.1)">${parrot(p)}</g></g>${b(p, "say", 880, 226, 196, 866, "一齊啦！", 40, "#E6F7D9")}`);
  drawOn(L, p, t);
  ["jessica", "chris", "dan"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  // 1. water; 2. a wet towel
  from(L, q(p, "chris"), "scaleY: 0.96", "scaleY: 1, transformOrigin: '50% 100%', duration: 0.21, repeat: 3, yoyo: true", g - 0.35);
  pose(L, p, "chris", g + 0.55, "worry");
  pose(L, p, "chris", g + 1.9, "water");
  to(L, q(p, "chris"), "x: -48, duration: 0.55, ease: 'power2.out'", g + 1.75);
  // The bucket leaves his hands and lands under the pony's muzzle.
  pose(L, p, "chris", g + 3.15, "worry");
  from(L, `#${p}-pail`, "opacity: 1, y: -132, x: 16", "opacity: 1, y: 0, x: 0, duration: 0.36, ease: 'power1.inOut'", g + 3.15);
  to(L, q(p, "chris"), "x: 0, duration: 0.5", g + 3.5);
  pose(L, p, "chris", T[2] + 0.5, "clap");
  pose(L, p, "jessica", T[2] + 0.8, "wave");
  pose(L, p, "jessica", T[1], "invite"); from(L, q(p, "jessica"), "x: 0", `x: 70, duration: 0.8, ease: "power1.inOut"`, T[1]);
  from(L, `#${p}-tw`, "opacity: 0, y: -90", `opacity: 1, y: 0, duration: 0.5, ease: "power2.out"`, T[1] + 0.8); from(L, `#${p}-tw`, "x: -24", `x: 34, duration: 0.4, yoyo: true, repeat: 5, ease: "sine.inOut"`, T[1] + 1.3); fling(L, p, "sw", T[1] + 1.4, 10, 130); fling(L, p, "sw", T[1] + 2.4, 10, 130);
  // 3. better
  to(L, `#${p}-pt, #${p}-tw`, "opacity: 0, duration: 0.3", T[2] + 0.2); to(L, `#${p}-ps`, "opacity: 1, duration: 0.3", T[2] + 0.2); hop(L, `#${p}-ps`, T[2] + 0.6, 20, 2); to(L, `#${p}-ps`, "opacity: 0, duration: 0.15", T[3] + 0.6); to(L, `#${p}-pk`, "opacity: 1, duration: 0.15", T[3] + 0.6); to(L, `#${p}-pk`, "opacity: 0, duration: 0.15", END); to(L, `#${p}-ps`, "opacity: 1, duration: 0.15", END);
  pose(L, p, "dan", T[2], "stretch"); hop(L, q(p, "dan"), T[2] + 0.2, 34, 3); emote(L, q(p, "chris"), "love", T[2] + 0.8, T[3]);
  // 4. everybody walks on, and the evening comes
  ["jessica", "chris", "dan"].forEach((w) => to(L, q(p, w), "opacity: 0, duration: 0.25", T[3] + 0.6)); to(L, `#${p}-wk`, "opacity: 1, duration: 0.25", T[3] + 0.6);
  to(L, `#${p}-bt, #${p}-pail`, `x: -900, duration: 3.6, ease: "none"`, T[3] + 0.8); scroll(L, p, T[3] + 0.8, END - 0.4, 1.3);
  to(L, `#${p}-dusk`, `opacity: 1, duration: 3, ease: "sine.inOut"`, T[3] + 1); to(L, `#${p}-sun`, `opacity: 0, y: 120, duration: 2.4, ease: "sine.in"`, T[3] + 0.8);
  // 5. the line is near; 6. over it together
  from(L, `#${p}-arch`, "opacity: 1, x: 520", `x: -40, duration: ${r2(T[5] - T[4] + 1)}, ease: "none"`, T[4]); to(L, `#${p}-arch`, `x: -560, duration: 2.6, ease: "none"`, T[5] + 1); to(L, `#${p}-arch`, "opacity: 0, duration: 0.3", T[5] + 3.4);
  const rainbow = confetti(p, L, T[5] + 1.4, 40); fling(L, p, "sp", T[5] + 1.5, 22, 340, 1.2);
  // Then Bobo comes with apples
  to(L, `#${p}-wk`, "opacity: 0, duration: 0.2", END); set(L, q(p, "jessica"), "x: 40", END); ["jessica", "chris", "dan"].forEach((w, i) => { to(L, q(p, w), "opacity: 1, duration: 0.2", END); pose(L, p, w, END, ["show", "cheer", "stretch"][i]); });
  set(L, q(p, "dan"), "x: 110", END); set(L, `${q(p, "chris")}-e-love`, "opacity: 0", END);
  pop(L, `#${p}-ap`, END + 0.3); from(L, `#${p}-fly`, "opacity: 1, x: 300, y: -240", `x: 0, y: 0, duration: 1, ease: "power1.out"`, END + 0.4); flap(L, p, END + 0.4, 13); pop(L, `#${p}-say`, END + 1.4);
  again(t, END + 3.4, 3.4, (at, k) => { flap(L, p, at, 9); hop(L, q(p, ["chris", "jessica", "dan"][k % 3]), at, 24, 2); emote(L, q(p, ["jessica", "dan", "chris"][k % 3]), "love", at + 0.3, at + 2.4); }, 14);
  return { turnTimes: T, svg: svg.replace("<!--rain-->", rainbow), lines: L.join("\n") };
}
const STOPRED = "#e0393e";

// ---- Icons --------------------------------------------------------------------------------------------------------------------------------------------------------------
const horseIcon = iconOf((p) => `${tileFloor("#7ecf9d")}${pony(p, "r", 108, 158, 0.56, { gait: "gallop" })}`, nod);
const medalIcon = iconOf((p) => `<g id="${p}-r"><path d="M84 12 L112 74 M156 12 L128 74" stroke="${BLUE}" stroke-width="24"/><circle cx="120" cy="112" r="50" fill="${GOLD}" stroke="#ffffff" stroke-width="6"/><circle cx="120" cy="112" r="38" fill="#fff6cf"/>${words(120, 131, 54, "5", "#b8335f")}</g>`, (L, p, at, _, t) => loop(L, `#${p}-r`, "rotation: -6, svgOrigin: '120 12'", "rotation: 6", at, t, 0.8));
const sweatIcon = iconOf((p) => `<g id="${p}-r">${drop(120, 122, 1.7)}</g>${heat(p, "vp", 120, 62, WET)}`, (L, p, at, _, t) => loop(L, `#${p}-r`, "scaleY: 1, svgOrigin: '120 156'", "scaleY: 0.9", at, t, 0.7));
const waterIcon = iconOf((p) => `${tileFloor("#c9b48c")}${bottle(`${p}-r`, 120, 148, 1.5)}`, nod);

export const RUN_TRIVIA_4_SCENES = {
  "run4-hello": helloScene, "run4-off": offScene, "run4-guess": guessScene, "run4-years": yearsScene, "run4-try": tryScene,
  "run4-hot": hotCard, "run4-sweaty": sweatyCard, "run4-pony": ponyCard, "run4-drops": dropsScene, "run4-together": togetherScene,
  "icon-run4-horse": horseIcon, "icon-run4-medal": medalIcon, "icon-run4-sweat": sweatIcon, "icon-run4-water": waterIcon,
};
