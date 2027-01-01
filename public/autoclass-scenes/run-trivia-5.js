import { KIT, iconOf } from "./hanzi-kai.js";
import { loop, words, beats, again, bits, fling, ring, open } from "./hanzi-p1-props.js";
import { runner } from "./runner.js";
import { pose, who, RED, PURPLE, BLUE, PINK, GOLD, to, from, set, b, css, track, plain, ground, nod, tot, TOTS, panel } from "./run-trivia-props.js";
// Running trivia, lesson 5: 「馬拉松點解要跑 42.195 公里？」 (lessons/run-trivia-5-marathon.json). Uncle Tommy is the lead: an old film
// (black and white, all greys) tells the story of the 1908 marathon, and at the end the children walk its last 195 metres with him.
//   run5-hello    the projector runs                  run5-start, run5-finish, run5-measure   three cards: the odd bit
//   run5-reel     a race on the screen                run5-places   where did it start?
//   run5-guess    three road signs                    run5-last     the cup; then 195 metres on the school track
//   run5-route    castle to stadium; the first man in falls five times
//   run5-try      17 seconds on the spot
const { INK, CREAM, r2, drawOn, room, paper, q, breathe, hop, shake, emote, pop, fade, pill, pillIn, confetti, shell, start } = KIT;
const G = { ink: "#3b3833", dark: "#6b675f", mid: "#a39e94", light: "#d6d2c8", pale: "#efece4" };

// ---- The cinema -------------------------------------------------------------------------------------------------------------------------
const reelWheel = (id, x, y, r, c = "#59607f", hole = "#26263e") => `<g transform="translate(${x} ${y})"><g id="${id}"><circle r="${r}" fill="${c}" stroke="${CREAM}" stroke-width="4"/>${[0, 72, 144, 216, 288].map((a) => `<circle transform="rotate(${a})" cx="0" cy="${r2(-r * 0.56)}" r="${r2(r * 0.22)}" fill="${hole}"/>`).join("")}<circle r="${r2(r * 0.15)}" fill="${GOLD}"/></g></g><style>@keyframes ${id}-k{to{transform:rotate(360deg)}}#${id}{animation:${id}-k 3.2s linear infinite}@media (prefers-reduced-motion:reduce){#${id}{animation:none}}</style>`;
// Facing left; its lens is at (x, y).
const projector = (p, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M26 44 L2 118 M104 44 L128 118" stroke="#3a3f58" stroke-width="10" stroke-linecap="round"/>${reelWheel(`${p}-w1`, 30, -62, 38)}${reelWheel(`${p}-w2`, 112, -62, 38)}${paper(p, `<rect x="6" y="-34" width="128" height="80" rx="14" fill="${RED}"/><rect x="-22" y="-18" width="32" height="38" rx="6" fill="#3a3f58"/>`)}<circle cx="-20" cy="1" r="12" fill="#fff6cf"/><circle cx="104" cy="22" r="8" fill="${GOLD}"/><rect x="34" y="-16" width="46" height="26" rx="5" fill="#ffffff" opacity="0.85"/></g>`;
const SX = 100, SY = 16, SW = 900, SH = 342;
// A dark room with a screen; `inner` is the film, drawn in its own box of SW x SH.
const cinema = (p, inner) => `<g id="${p}-bg"><rect x="-60" y="-60" width="1220" height="660" fill="#3a3358"/><path d="M-60 404 H1160 V600 H-60Z" fill="#5a4a6a"/><rect x="-60" y="-60" width="1220" height="660" filter="url(#${p}-pageGrain)"/><path d="M-60 -60 H40 Q72 180 26 404 H-60Z M1160 -60 H1060 Q1028 180 1074 404 H1160Z" fill="#a83a4c"/></g>
  <rect x="${SX - 14}" y="${SY - 12}" width="${SW + 28}" height="${SH + 24}" rx="10" fill="#1f1d1a"/>
  <clipPath id="${p}-sc"><rect x="${SX}" y="${SY}" width="${SW}" height="${SH}" rx="4"/></clipPath><g clip-path="url(#${p}-sc)"><g transform="translate(${SX} ${SY})"><g id="${p}-film">${inner}</g>${filmEdge(p)}</g></g>`;
// Holes running up both sides of the film, and one thin scratch that wanders.
const filmEdge = (p) => `<rect width="34" height="${SH}" fill="#1f1d1a"/><rect x="${SW - 34}" width="34" height="${SH}" fill="#1f1d1a"/><g id="${p}-holes">${Array.from({ length: 11 }, (_, i) => [9, SW - 25].map((x) => `<rect x="${x}" y="${i * 40 - 36}" width="16" height="22" rx="4" fill="${G.pale}"/>`).join("")).join("")}</g>${css(p, "holes", "from{transform:translate(0px,0px)}to{transform:translate(0px,40px)}", 0.5)}<path id="${p}-scr" d="M210 0 V${SH}" stroke="#ffffff" stroke-width="2" opacity="0.5"/>${css(p, "scr", "0%{transform:translate(0px,0px)}30%{transform:translate(16px,0px)}60%{transform:translate(430px,0px)}100%{transform:translate(440px,0px)}", 4, { dir: "alternate" })}`;
const beam = (p, x, y) => `<path id="${p}-beam" d="M${x} ${y} L${SX + SW - 120} ${SY + SH} L${SX + SW} ${SY + 60}Z" fill="#fff6cf" opacity="0.16"/>`;

// ---- Places: castle, stadium, school ---------------------------------------------------------------------------------------------------------
// Each stands on y 0, about 200 wide at scale 1; `c` gives its colours.
const STONE = { a: "#c9b48c", b: "#b39a6c", d: "#8a7448", roof: "#8a6bd1", lawn: "#8fcf78" }, OLDC = { a: G.light, b: G.mid, d: G.dark, roof: G.dark, lawn: G.mid };
const merlons = (x, y, w, n, c) => Array.from({ length: n }, (_, i) => `<rect x="${r2(x + (i * w) / (n - 0.5))}" y="${y - 10}" width="${r2(w / (n - 0.5) / 2)}" height="11" fill="${c}"/>`).join("");
const castle = (x, y, s, c = STONE) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-46" y="-152" width="92" height="152" fill="${c.a}"/>${merlons(-46, -152, 92, 5, c.a)}<path d="M0 -162 V-206" stroke="${c.d}" stroke-width="5"/><path d="M0 -206 L40 -194 L0 -180Z" fill="${c.roof}"/><rect x="-112" y="-82" width="224" height="82" fill="${c.b}"/>${merlons(-112, -82, 224, 11, c.b)}<rect x="-128" y="-112" width="42" height="112" fill="${c.a}"/>${merlons(-128, -112, 42, 3, c.a)}<rect x="86" y="-112" width="42" height="112" fill="${c.a}"/>${merlons(86, -112, 42, 3, c.a)}<path d="M-20 0 V-34 Q-20 -54 0 -54 Q20 -54 20 -34 V0Z" fill="${c.d}"/>${[[-22, -122], [14, -122], [-112, -84], [102, -84], [-62, -50], [54, -50]].map(([a, k]) => `<rect x="${a}" y="${k}" width="9" height="20" rx="4" fill="${c.d}"/>`).join("")}</g>`;
const SITE = { wall: "#f3e2c2", trim: "#d8664a", track: RED, seat: "#7cb8e0", box: PURPLE, line: "#ffffff" }, OLDS = { wall: G.pale, trim: G.dark, track: G.mid, seat: G.light, box: G.ink, line: "#ffffff" };
const stadium = (x, y, s, c = SITE) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-130 -40 Q-130 -112 0 -112 Q130 -112 130 -40 V0 H-130Z" fill="${c.wall}"/><path d="M-130 -44 Q-130 -116 0 -116 Q130 -116 130 -44 L112 -40 Q108 -94 0 -94 Q-108 -94 -112 -40Z" fill="${c.trim}"/><ellipse cx="0" cy="-46" rx="106" ry="42" fill="${c.seat}"/><ellipse cx="0" cy="-36" rx="84" ry="28" fill="${c.track}" stroke="${c.line}" stroke-width="4"/><ellipse cx="0" cy="-34" rx="50" ry="13" fill="${c === SITE ? "#8fcf78" : G.dark}"/>${[-110, -62, 0, 62, 110].map((a) => `<path d="M${a} ${-116 + Math.abs(a) * 0.24} v-26 l20 8 l-20 8" fill="${c.trim}" stroke="${c.trim}" stroke-width="3"/>`).join("")}</g>`;
const schoolHouse = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-118" y="-84" width="236" height="84" fill="#fff3dc"/><rect x="-128" y="-98" width="256" height="17" rx="4" fill="#e0876a"/><rect x="-32" y="-128" width="64" height="128" fill="#ffe7bd"/><path d="M-44 -124 L0 -158 L44 -124Z" fill="#e0876a"/><circle cy="-100" r="13" fill="#ffffff" stroke="#b9745a" stroke-width="4"/><rect x="-14" y="-38" width="28" height="38" rx="3" fill="#8fb6c9"/>${[-104, -72, 50, 84].map((a) => `<rect x="${a}" y="-66" width="20" height="24" rx="3" fill="#a9d6ea"/>`).join("")}</g>`;
const cupShape = (glow = GOLD) => `<path d="M-34 -74 Q-70 -76 -62 -44 Q-54 -20 -24 -22 M34 -74 Q70 -76 62 -44 Q54 -20 24 -22" fill="none" stroke="#d9a62a" stroke-width="10"/><path d="M-40 -88 H40 Q42 -18 8 -8 V12 H28 V30 H-28 V12 H-8 V-8 Q-42 -18 -40 -88Z" fill="${glow}" stroke="#ffffff" stroke-width="5" stroke-linejoin="round"/><path d="M-24 -76 Q-24 -40 -12 -26" stroke="#fff6cf" stroke-width="8" fill="none" stroke-linecap="round"/>`;
const crowd = (x0, x1, y, n, fills) => Array.from({ length: n }, (_, i) => { const x = r2(x0 + ((x1 - x0) * (i + 0.5)) / n), u = (i * 7) % 5; return `<circle cx="${x}" cy="${y - u * 3}" r="13" fill="${fills[i % fills.length]}"/><path d="M${x - 15} ${y + 32} Q${x - 15} ${y + 10 - u * 3} ${x} ${y + 10 - u * 3} Q${x + 15} ${y + 10 - u * 3} ${x + 15} ${y + 32}Z" fill="${fills[(i + 2) % fills.length]}"/>${i % 2 ? `<path d="M${x - 15} ${y - 6 - u * 3} H${x + 15} M${x - 8} ${y - 8 - u * 3} v-11 h16 v11" stroke="${fills[(i + 1) % fills.length]}" stroke-width="5" fill="${fills[(i + 1) % fills.length]}"/>` : ""}`; }).join("");
const GREYS = [G.dark, G.mid, G.ink, "#8a857b"];
const KIDS = [["ryan", 210, 3], ["jessica", 400, 0], ["dan", 590, 3], ["chris", 780, 0]];
const row = (p, h = 176) => KIDS.map(([n, x, k]) => who(p, n, x, 514, n === "dan" ? h - 6 : h, false, n === "dan" ? k : 0)).join("");
const rowIn = (L, p, t) => KIDS.forEach(([w], i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));

// ---- Page 1: hello ------------------------------------------------------------------------------------------------------------------------------
function helloScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${cinema(p, `<rect width="${SW}" height="${SH}" fill="${G.light}"/><circle cx="450" cy="171" r="128" fill="none" stroke="${G.dark}" stroke-width="7"/><path d="M450 20 V322 M120 171 H780" stroke="${G.mid}" stroke-width="4"/><g id="${p}-sw"><path d="M450 171 V43" stroke="${G.ink}" stroke-width="8"/></g><circle cx="450" cy="171" r="82" fill="${G.pale}"/>${words(450, 210, 110, "5", G.ink)}`)}
    <style>@keyframes ${p}-swk{to{transform:rotate(360deg)}}#${p}-sw{transform-origin:450px 171px;animation:${p}-swk 2s linear infinite}@media (prefers-reduced-motion:reduce){#${p}-sw{animation:none}}</style>
    ${beam(p, 900, 372)}${projector(p, 918, 372, 0.9)}${who(p, "ryan", 90, 512, 190)}${who(p, "jessica", 232, 512, 186)}${who(p, "tommy", 420, 514, 300)}${who(p, "dan", 616, 512, 182, false, 3)}${who(p, "chris", 756, 512, 190)}
    ${b(p, "say", 500, 196, 340, 474, "同學仔，你哋好！", 34)}${b(p, "say2", 660, 262, 150, 756, "你好！", 28, "#E3F7F1")}`);
  drawOn(L, p, t);
  ["ryan", "jessica", "tommy", "dan", "chris"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  again(t, g, 11, (at) => {
    pose(L, p, "tommy", at + 0.2, "present"); hop(L, q(p, "tommy"), at + 0.2, 18, 2); pop(L, `#${p}-say`, at + 0.5);
    pop(L, `#${p}-say2`, at + 2.6);
    [["ryan", "wave"], ["jessica", "invite"], ["dan", "clap"], ["chris", "clap"]].forEach(([w, a], i) => { pose(L, p, w, at + 2.5 + i * 0.2, a); hop(L, q(p, w), at + 2.5 + i * 0.2, 22, 2); });
    pose(L, p, "tommy", at + 5, "magic");
    [["ryan", "boast"], ["jessica", "ready"], ["dan", "clap"], ["chris", "look"], ["tommy", "teach"]].forEach(([w, a]) => pose(L, p, w, at + 9, a));
    to(L, `#${p}-say, #${p}-say2`, "opacity: 0, duration: 0.3", at + 9.5);
  }, 6);
  return { svg, lines: L.join("\n") };
}

// ---- Page 2: the old film --------------------------------------------------------------------------------------------------------------------------
const oldRoad = (p) => `<rect width="${SW}" height="${SH}" fill="${G.light}"/><path d="M0 150 Q220 90 450 140 T900 120 V240 H0Z" fill="${G.mid}" opacity="0.7"/>${crowd(30, 870, 196, 24, GREYS)}<path d="M0 232 H900" stroke="${G.dark}" stroke-width="6"/><rect y="236" width="${SW}" height="110" fill="#bdb8ad"/><g id="${p}-rd">${Array.from({ length: 8 }, (_, i) => `<path d="M${i * 220 - 60} 262 h70 M${i * 220 + 40} 322 h100" stroke="${G.mid}" stroke-width="6" stroke-linecap="round"/>`).join("")}</g>${css(p, "rd", "from{transform:translate(0px,0px)}to{transform:translate(-220px,0px)}", 0.8)}`;
function reelScene(p, t) {
  const { L, g } = start(t);
  const T = beats([15, 15, 12, 19, 11, 19]).map((s) => s + g);
  const svg = shell(p, `${cinema(p, `${oldRoad(p)}${[[690, 300, 0.1], [520, 306, 0.4], [350, 300, 0.7], [180, 308, 0.25]].map(([x, y, at], i) => `<g id="${p}-f${i}">${runner(p, `o${i}`, "old", x, y, 0.66, { dur: 0.72 + i * 0.02, at })}</g>`).join("")}
    <g id="${p}-sign" opacity="0"><rect x="250" y="14" width="400" height="74" rx="8" fill="${G.ink}"/>${words(450, 67, 46, "42.195 公里", "#ffffff")}</g><g id="${p}-q42" opacity="0"><rect x="116" y="14" width="210" height="74" rx="8" fill="#ffffff"/>${words(221, 67, 44, "42 公里", G.ink)}</g><g id="${p}-plus" opacity="0"><rect x="574" y="14" width="210" height="74" rx="8" fill="${GOLD}"/>${words(679, 67, 44, "195 米", "#b8335f")}</g>`)}
    ${beam(p, 938, 408)}${projector(p, 950, 408, 0.72)}${row(p)}${bits(p, "sp", 778, 66, 14, { size: 13 })}`);
  drawOn(L, p, t); rowIn(L, p, t);
  pose(L, p, "dan", g, "stretch"); hop(L, q(p, "dan"), g + 0.1, 26, 3); emote(L, q(p, "dan"), "wow", g + 0.3, T[1]);
  pose(L, p, "ryan", T[1], "oops"); pop(L, `#${p}-sign`, T[1] + 0.3); hop(L, q(p, "ryan"), T[1], 22, 2);
  pose(L, p, "dan", T[2], "clap"); to(L, `#${p}-sign`, `x: 30, duration: 0.3`, T[2]); emote(L, q(p, "dan"), "q", T[2] + 0.2, T[3] + 0.5);
  pose(L, p, "jessica", T[3], "think"); to(L, `#${p}-sign`, "opacity: 0, duration: 0.2", T[3]); pop(L, `#${p}-q42`, T[3] + 0.2); pop(L, `#${p}-plus`, T[3] + 0.8); fling(L, p, "sp", T[3] + 0.9, 14, 150);
  pose(L, p, "chris", T[4], "look"); hop(L, q(p, "chris"), T[4], 24, 2); emote(L, q(p, "chris"), "wow", T[4] + 0.2, T[5] + 1);
  pose(L, p, "dan", T[5], "stretch"); pose(L, p, "jessica", T[5], "show"); ["ryan", "jessica", "dan", "chris"].forEach((w, i) => hop(L, q(p, w), T[5] + 0.4 + i * 0.15, 24, 3));
  again(t, T[5] + 4, 3.2, (at, k) => { from(L, `#${p}-plus`, "scale: 1, transformOrigin: '50% 50%'", "scale: 1.14, duration: 0.25, yoyo: true, repeat: 3", at); pose(L, p, "chris", at, k % 2 ? "think" : "point"); }, 14);
  return { turnTimes: T, svg, lines: L.join("\n") };
}

// ---- Page 3: three signs -----------------------------------------------------------------------------------------------------------------------------------
function guessScene(p, t) {
  const { L, g } = start(t), OPT = [["大約 40 公里", "40", "大約", BLUE], ["42.195 公里", "42.195", "", PINK], ["大約 100 公里", "100", "大約", "#c07a12"]], X = (i) => 142 + i * 258;
  const svg = shell(p, `${plain(p)}<g transform="translate(400 470) scale(1.5)" opacity="0.5"><path d="M-130 -126 L0 -178 L130 -126Z" fill="#e5d3ae"/><rect x="-126" y="-126" width="252" height="16" fill="#d8c396"/>${[-108, -62, -16, 30, 76].map((a) => `<rect x="${a}" y="-110" width="26" height="98" fill="#e5d3ae"/>`).join("")}<rect x="-136" y="-12" width="272" height="14" fill="#d8c396"/></g>${ground(p, 500)}
    ${OPT.map(([w, n, pre, c], i) => `<g id="${p}-o${i}"><path d="M${X(i)} 300 V512" stroke="#8a5a34" stroke-width="16" stroke-linecap="round"/>${paper(p, `<rect x="${X(i) - 116}" y="196" width="232" height="156" rx="20" fill="${c}"/>`)}${pre ? words(X(i), 236, 30, pre, "#ffffff") : ""}${words(X(i), 292, n.length > 4 ? 54 : 68, n, "#ffffff")}${words(X(i), 334, 32, "公里", "#ffffff")}</g>`).join("")}
    ${pill(p, `${p}-w`, 400, 92, "第一屆奧運：1896 年", PURPLE, 42)}`, 800, 600);
  drawOn(L, p, t); pillIn(L, `#${p}-w`, t.at + 0.3);
  again(t, g, 3.6, (at) => [0, 1, 2].forEach((i) => hop(L, `#${p}-o${i}`, at + i * 1.1, 22, 1)), 22);
  return { svg, lines: L.join("\n"), choices: Object.fromEntries(OPT.map(([w], i) => [w, `${p}-o${i}`])) };
}

// ---- Page 4: castle to stadium -----------------------------------------------------------------------------------------------------------------------------------
const ROUTE = "M196 250 C300 330 360 180 470 240 S620 300 716 244";
const official = (x, y, s, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})"><path d="M-18 0 V-70 M14 0 V-70" stroke="${G.ink}" stroke-width="20" stroke-linecap="round"/><path d="M-32 -50 Q-36 -142 0 -146 Q34 -142 30 -50Z" fill="${G.dark}" stroke="${CREAM}" stroke-width="5"/><path d="M14 -124 L62 -96" stroke="${G.dark}" stroke-width="18" stroke-linecap="round"/><circle cx="68" cy="-93" r="10" fill="${G.light}"/><circle cx="2" cy="-172" r="28" fill="${G.light}" stroke="${CREAM}" stroke-width="5"/><path d="M-34 -184 H38 M-22 -186 V-214 H26 V-186Z" stroke="${G.ink}" stroke-width="7" fill="${G.ink}" stroke-linejoin="round"/><circle cx="12" cy="-172" r="3.6" fill="${G.ink}"/></g>`;
function routeScene(p, t) {
  const { L, g } = start(t);
  const T = beats([12, 9, 14, 17, 12, 9]).map((s) => s + g), YG = 306, FX = 640;
  const svg = shell(p, `${cinema(p, `<rect width="${SW}" height="${SH}" fill="${G.pale}"/>
      <path d="M0 160 Q200 110 450 160 T900 140 V342 H0Z" fill="${G.light}"/>${castle(186, 232, 0.94, OLDC)}${stadium(714, 240, 1.02, OLDS)}<path d="${ROUTE}" fill="none" stroke="${G.ink}" stroke-width="15" stroke-linecap="round"/><path id="${p}-dash" d="${ROUTE}" fill="none" stroke="#ffffff" stroke-width="5" stroke-dasharray="16 14" stroke-linecap="round"/>${css(p, "dash", "from{stroke-dashoffset:30}to{stroke-dashoffset:0}", 0.7)}
      ${words(186, 318, 32, "起點：城堡", G.ink)}${words(706, 318, 32, "終點：運動場", G.ink)}<rect x="330" y="24" width="250" height="62" rx="8" fill="${G.ink}"/>${words(455, 67, 38, "42.195 公里", "#ffffff")}
      <g id="${p}-in" opacity="0"><rect width="${SW}" height="${SH}" fill="${G.pale}"/>${[92, 140, 188].map((y, i) => `<rect y="${y - 10}" width="${SW}" height="48" fill="${i % 2 ? G.light : "#c4bfb4"}"/>${crowd(40 - i * 8, 870, y, 25, GREYS)}`).join("")}
        <rect x="${FX - 84}" y="34" width="210" height="150" fill="${G.ink}"/><path d="M${FX - 100} 36 H${FX + 142} L${FX + 116} 4 H${FX - 74}Z" fill="${G.dark}"/>${crowd(FX - 66, FX + 108, 112, 4, [G.light, G.mid])}<path d="M${FX - 4} 64 l10 14 l14 -18 l14 18 l10 -14 v26 h-48Z" fill="${G.pale}"/>
        <rect y="222" width="${SW}" height="130" fill="#bdb8ad"/><path d="M0 222 H900 M0 262 H900" stroke="#ffffff" stroke-width="5"/><path d="M${FX + 20} 222 L${FX - 20} 342" stroke="#ffffff" stroke-width="12"/>
        <g id="${p}-run">${runner(p, "pi", "old", 200, YG, 0.72, { dur: 0.9, wobble: 5 })}</g><g id="${p}-back" opacity="0">${runner(p, "pb", "old", 430, YG, 0.72, { dur: 1, wobble: 6, flip: true })}</g>
        <g id="${p}-down" opacity="0"><g id="${p}-dn">${runner(p, "pd", "old", 400, YG, 0.72, { still: 0.3, gait: "walk" })}</g></g>
        <g id="${p}-help" opacity="0">${official(-66, 0, 0.84, false)}${runner(p, "ph", "old", 0, 0, 0.72, { gait: "walk", dur: 1.5, wobble: 5 })}${official(70, 0, 0.84, true)}</g>
        <g id="${p}-way" opacity="0"><path d="M470 250 H350 V232 L306 262 L350 292 V274 H470Z" fill="#d8453a" stroke="#ffffff" stroke-width="5"/></g></g>`)}
    ${[1, 2, 3, 4, 5].map((n, i) => `<g id="${p}-n${i}" opacity="0"><circle cx="${228 + i * 70}" cy="62" r="29" fill="${GOLD}" stroke="#ffffff" stroke-width="5"/>${words(228 + i * 70, 75, 36, String(n), "#b8335f")}</g>`).join("")}
    ${beam(p, 938, 408)}${projector(p, 950, 408, 0.72)}${row(p)}<g id="${p}-qm" opacity="0"><circle cx="300" cy="96" r="58" fill="${PURPLE}" stroke="#ffffff" stroke-width="7"/>${words(300, 123, 76, "？", "#ffffff")}</g>`);
  drawOn(L, p, t); rowIn(L, p, t);
  // 1. the first man comes in
  to(L, `#${p}-in`, "opacity: 1, duration: 0.3", g - 0.2);
  from(L, `#${p}-run`, "x: -330", `x: 230, duration: 2.9, ease: "none"`, g); pose(L, p, "ryan", g, "approve"); hop(L, q(p, "ryan"), g, 30, 3);
  // 2. and turns the wrong way
  to(L, `#${p}-run`, "opacity: 0, duration: 0.1", T[1]); to(L, `#${p}-back`, "opacity: 1, duration: 0.1", T[1]); to(L, `#${p}-back`, `x: -30, duration: 2.2, ease: "none"`, T[1]);
  pop(L, `#${p}-way`, T[1] + 0.4); to(L, `#${p}-way`, "opacity: 0, duration: 0.2", T[2] - 0.1); pose(L, p, "jessica", T[1], "think"); emote(L, q(p, "jessica"), "wow", T[1] + 0.2, T[2]);
  // 3. down, up, and down again; 4. five times
  to(L, `#${p}-back`, "opacity: 0, duration: 0.1", T[2]); to(L, `#${p}-down`, "opacity: 1, duration: 0.1", T[2]);
  const fall = (at, up) => { from(L, `#${p}-dn`, `rotation: 0, svgOrigin: "400 ${YG}"`, `rotation: 82, duration: 0.4, ease: "power2.in"`, at); if (up) to(L, `#${p}-dn`, `rotation: 0, duration: 0.55, ease: "power1.out"`, at + 0.9); };
  fall(T[2], true); fall(T[2] + 1.8, true); pose(L, p, "dan", T[2], "shrug"); pose(L, p, "chris", T[2], "worry");
  pose(L, p, "chris", T[3], "point"); [0, 1, 2, 3, 4].forEach((i) => pop(L, `#${p}-n${i}`, T[3] + 0.1 + i * 0.42)); fall(T[3] + 0.6, false);
  // 5. helped over the line
  to(L, `#${p}-down`, "opacity: 0, duration: 0.15", T[4]); from(L, `#${p}-help`, `opacity: 1, x: 400, y: ${YG}`, `x: 760, duration: 3.6, ease: "none"`, T[4]);
  [0, 1, 2, 3, 4].forEach((i) => to(L, `#${p}-n${i}`, "opacity: 0, duration: 0.2", T[4] + 0.2)); pose(L, p, "jessica", T[4], "show");
  // 6. did he win?
  pose(L, p, "ryan", T[5], "think"); emote(L, q(p, "ryan"), "q", T[5] + 0.1); pop(L, `#${p}-qm`, T[5] + 0.4);
  loop(L, `#${p}-qm`, "rotation: -8, transformOrigin: '50% 50%'", "rotation: 8", T[5] + 1, t, 0.8);
  again(t, T[5] + 4, 6, (at, k) => { from(L, `#${p}-help`, `opacity: 1, x: 300, y: ${YG}`, `x: 760, duration: 4.6, ease: "none"`, at); pose(L, p, "chris", at, k % 2 ? "think" : "look"); }, 9);
  return { turnTimes: T, svg, lines: L.join("\n") };
}

// ---- Page 5: 17 seconds --------------------------------------------------------------------------------------------------------------------------------------------------
function tryScene(p, t) {
  const { L, g } = start(t), N = 17, CX = 216, CY = 226, X0 = 486, X1 = 1000;
  const svg = shell(p, `${room(p, "classroom")}${panel(p, 24, 20, 384, 476, "#e4f3ff")}${panel(p, 430, 20, 646, 250, "#fff0dc")}
    ${paper(p, `<rect x="${CX - 20}" y="34" width="40" height="36" rx="7" fill="#8f9bb8"/><circle cx="${CX}" cy="${CY}" r="158" fill="#26306e"/>`)}<circle cx="${CX}" cy="${CY}" r="132" fill="#ffffff"/>${Array.from({ length: N }, (_, i) => { const a = (i * 2 * Math.PI) / N; return `<path d="M${r2(CX + 114 * Math.sin(a))} ${r2(CY - 114 * Math.cos(a))} L${r2(CX + 127 * Math.sin(a))} ${r2(CY - 127 * Math.cos(a))}" stroke="${INK}" stroke-width="6"/>`; }).join("")}
    <g id="${p}-hand"><path d="M${CX} ${CY + 14} V${CY - 106}" stroke="#e0393e" stroke-width="8" stroke-linecap="round"/></g><circle cx="${CX}" cy="${CY}" r="50" fill="#ffffff" stroke="#e5d6c3" stroke-width="4"/>
    ${Array.from({ length: N + 1 }, (_, i) => `<g id="${p}-c${i}" opacity="${i ? 0 : 1}">${words(CX, CY + 21, 58, String(i), i === N ? "#b8335f" : INK)}</g>`).join("")}${words(CX, 444, 42, "原地踏步 17 秒", BLUE)}
    <rect x="452" y="196" width="602" height="46" fill="${RED}"/><path d="M452 198 H1054" stroke="#ffffff" stroke-width="5"/>${[0, 50, 100].map((m) => `<path d="M${X0 + ((X1 - X0) * m) / 100} 198 V240" stroke="#ffffff" stroke-width="5"/>`).join("")}${words(X0 + 34, 234, 24, "0 米", "#ffffff")}${words(X1 - 46, 234, 24, "100 米", "#ffffff")}
    <g id="${p}-sa">${runner(p, "sw", "sawe", X0, 214, 0.52, { dur: 0.62 })}</g>${words(560, 62, 30, "薩維", "#1f7a53")}
    ${[0, 1, 2, 3].map((i) => tot(p, `k${i}`, 500 + i * 168, 500, 1.3, { ...TOTS[i], at: i * 0.07 })).join("")}<g id="${p}-done" opacity="0">${paper(p, `<rect x="640" y="36" width="340" height="86" rx="18" fill="${PINK}"/>`)}${words(810, 94, 46, "100 米，到！", "#ffffff")}</g>${bits(p, "sp", X1, 130, 18, { size: 14 })}${ring(p, "r", CX, CY, GOLD, 10)}`);
  drawOn(L, p, t);
  const go = (at) => {
    from(L, `#${p}-hand`, `rotation: 0, svgOrigin: "${CX} ${CY}"`, `rotation: 360, duration: ${N}, ease: "none"`, at);
    from(L, `#${p}-sa`, "x: 0", `x: ${X1 - X0}, duration: ${N}, ease: "none"`, at);
    for (let i = 1; i <= N; i++) { set(L, `#${p}-c${i - 1}`, "opacity: 0", at + i); set(L, `#${p}-c${i}`, "opacity: 1", at + i); }
    pop(L, `#${p}-done`, at + N + 0.1); fling(L, p, "sp", at + N, 18, 190, 1.1); open(L, p, "r", at + N, 3.4);
  };
  go(g);
  loop(L, `#${p}-done`, "rotation: -2, transformOrigin: '50% 50%'", "rotation: 2", g + N + 1, t, 0.6);
  return { svg, lines: L.join("\n") };
}

// ---- Page 6: where the odd bit comes from --------------------------------------------------------------------------------------------------------------------------------
const flagPole = (id, x, y, w, color) => `<g id="${id}"><path d="M${x} ${y} V${y - 130}" stroke="#8a5a34" stroke-width="9" stroke-linecap="round"/><path d="M${x} ${y - 132} H${x + 116} L${x + 96} ${y - 104} L${x + 116} ${y - 76} H${x}Z" fill="${color}" stroke="#ffffff" stroke-width="5" stroke-linejoin="round"/>${words(x + 50, y - 92, 36, w, "#ffffff")}</g>`;
function startCard(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${plain(p)}<path d="M-60 420 Q200 350 430 400 T900 390 V700 H-60Z" fill="#8fcf78"/>${castle(300, 436, 1.72)}<path d="M-60 430 H900 V700 H-60Z" fill="#7cc46a"/><path d="M470 440 L900 470 V580 L400 560Z" fill="#e3bf8c"/>
    ${flagPole(`${p}-fl`, 612, 470, "起點", PINK)}${[0, 1, 2].map((i) => `<g id="${p}-r${i}">${runner(p, `a${i}`, "then", 250 + i * 130, 548 + (i % 2) * 14, 0.82, { dur: 0.72, at: i * 0.3 })}</g>`).join("")}${pill(p, `${p}-w`, 664, 100, "起", PINK, 64)}`, 800, 600);
  drawOn(L, p, t); pillIn(L, `#${p}-w`, g);
  from(L, `#${p}-fl`, `scaleY: 0, svgOrigin: "612 470"`, `scaleY: 1, duration: 0.6, ease: "back.out(1.8)"`, g + 0.3);
  again(t, g + 0.8, 4.6, (at) => [0, 1, 2].forEach((i) => { from(L, `#${p}-r${i}`, "x: -420", `x: 640, duration: ${3.6 + i * 0.2}, ease: "none"`, at); }), 18);
  let n = 0;
  return { svg: svg.replace(/>19<\/text>/g, () => `>${[7, 19, 24][n++]}</text>`), lines: L.join("\n") };
}
function finishCard(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${plain(p)}<rect x="-60" y="200" width="920" height="220" fill="#7cb8e0"/>${[232, 286, 340].map((y) => crowd(-20, 820, y, 20, ["#F57FA8", "#F9B545", "#8a6bd1", "#3FBFA5", "#e0876a"])).join("")}
    ${paper(p, `<rect x="300" y="196" width="220" height="206" fill="${PURPLE}"/><path d="M282 200 H538 L506 156 H314Z" fill="${GOLD}"/>`)}<path d="M362 300 V238 L388 262 L410 226 L432 262 L458 238 V300Z" fill="${GOLD}" stroke="#ffffff" stroke-width="5" stroke-linejoin="round"/>${words(410, 360, 38, "皇室包廂", "#ffffff")}
    ${ground(p, 418, { run: false })}<path d="M470 418 L396 640" stroke="#ffffff" stroke-width="20"/><g id="${p}-rr">${runner(p, "a", "then", 410, 560, 0.94, { dur: 0.74 })}</g>${flagPole(`${p}-fl`, 560, 540, "終點", "#e0393e")}${pill(p, `${p}-w`, 664, 100, "終", "#e0393e", 64)}${bits(p, "sp", 430, 420, 16, { size: 14 })}`, 800, 600);
  drawOn(L, p, t); pillIn(L, `#${p}-w`, g);
  from(L, `#${p}-fl`, `scaleY: 0, svgOrigin: "560 540"`, `scaleY: 1, duration: 0.6, ease: "back.out(1.8)"`, g + 0.3);
  again(t, g + 0.6, 4, (at) => { from(L, `#${p}-rr`, "x: -520", `x: 560, duration: 3.4, ease: "none"`, at); fling(L, p, "sp", at + 1.7, 16, 230); }, 20);
  return { svg, lines: L.join("\n") };
}
function measureCard(p, t) {
  const { L, g } = start(t), X0 = 90, X1 = 600, X2 = 706;
  const svg = shell(p, `${plain(p)}${ground(p, 360, { run: false })}${castle(140, 372, 0.9)}${stadium(660, 374, 0.86)}
    <g id="${p}-tape">${paper(p, `<rect x="${X0}" y="404" width="${X1 - X0}" height="62" fill="${GOLD}"/>`)}${Array.from({ length: 22 }, (_, i) => `<path d="M${r2(X0 + 8 + (i * (X1 - X0 - 16)) / 21)} 404 v${i % 5 ? 14 : 26}" stroke="${INK}" stroke-width="4"/>`).join("")}${words((X0 + X1) / 2, 456, 32, "42 公里")}</g>
    <g id="${p}-bit" opacity="0">${paper(p, `<rect x="${X1}" y="404" width="${X2 - X1}" height="62" fill="${PINK}"/>`)}${words((X1 + X2) / 2, 446, 29, "195 米", "#ffffff")}</g>${words(704, 500, 20, "唔跟比例", "#ffffff")}
    <g id="${p}-sum" opacity="0">${words(340, 128, 72, "42.195 公里", "#b8335f")}</g><g id="${p}-std" opacity="0">${words(400, 556, 38, "1921 年，定做標準", "#ffffff")}</g>${pill(p, `${p}-w`, 690, 92, "量", "#c07a12", 64)}${bits(p, "sp", 400, 170, 16, { size: 14 })}`, 800, 600);
  drawOn(L, p, t); pillIn(L, `#${p}-w`, g);
  const play = (at, first) => { from(L, `#${p}-tape`, `scaleX: 0, svgOrigin: "${X0} 0"`, `scaleX: 1, duration: 2, ease: "power1.inOut"`, at); from(L, `#${p}-bit`, `opacity: 1, scaleX: 0, svgOrigin: "${X1} 0"`, `scaleX: 1, duration: 0.6, ease: "back.out(2)"`, at + 2.1); if (first) { pop(L, `#${p}-sum`, at + 2.8); fade(L, `#${p}-std`, at + 6.4); } fling(L, p, "sp", at + 2.8, 16, 280); };
  play(g + 0.3, true); again(t, g + 12, 7, (at) => { to(L, `#${p}-bit`, "opacity: 0, duration: 0.2", at - 0.4); play(at, false); }, 9);
  return { svg, lines: L.join("\n") };
}

// ---- Page 7: where did it start? --------------------------------------------------------------------------------------------------------------------------------------------
function placesScene(p, t) {
  const { L, g } = start(t), W = 232, X = (i) => 30 + i * 254, C = (i) => X(i) + W / 2, OPT = ["城堡", "運動場", "學校"];
  const art = [castle(C(0), 400, 0.78), stadium(C(1), 400, 0.78), schoolHouse(C(2), 400, 0.8)];
  const svg = shell(p, `${plain(p)}${pill(p, `${p}-w`, 400, 66, "由邊度起跑？", PURPLE, 46)}
    ${OPT.map((w, i) => `<g id="${p}-o${i}">${paper(p, `<rect x="${X(i)}" y="124" width="${W}" height="424" rx="22" fill="#ffffff"/>`)}<rect x="${X(i) + 12}" y="136" width="${W - 24}" height="316" rx="14" fill="#c8ebfa"/><path d="M${X(i) + 12} 390 H${X(i) + W - 12} V438 Q${X(i) + W - 12} 452 ${X(i) + W - 26} 452 H${X(i) + 26} Q${X(i) + 12} 452 ${X(i) + 12} 438Z" fill="#8fcf78"/><g id="${p}-a${i}">${art[i]}</g>${words(C(i), 512, 44, w, INK)}</g>`).join("")}`, 800, 600);
  drawOn(L, p, t); pillIn(L, `#${p}-w`, t.at + 0.3);
  again(t, g, 3.9, (at) => [0, 1, 2].forEach((i) => hop(L, `#${p}-a${i}`, at + i * 1.3, 24, 1)), 20);
  return { svg, lines: L.join("\n"), choices: Object.fromEntries(OPT.map((w, i) => [w, `${p}-o${i}`])) };
}

// ---- Page 8: the cup, and the last 195 metres ---------------------------------------------------------------------------------------------------------------------------------
const lady = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-62 0 Q-40 -96 -22 -128 H24 Q40 -96 66 0Z" fill="${G.pale}" stroke="${CREAM}" stroke-width="6"/><path d="M-40 -10 Q0 -30 44 -10" stroke="${G.mid}" stroke-width="6" fill="none"/><path d="M-24 -126 Q-28 -176 0 -178 Q28 -176 26 -126Z" fill="${G.mid}" stroke="${CREAM}" stroke-width="5"/><path d="M18 -158 L66 -128" stroke="${G.mid}" stroke-width="16" stroke-linecap="round"/><circle cx="2" cy="-208" r="30" fill="${G.light}" stroke="${CREAM}" stroke-width="5"/><path d="M-30 -212 Q-34 -248 2 -248 Q36 -246 33 -216 Q12 -234 -30 -212Z" fill="${G.dark}"/><path d="M-24 -240 L-22 -272 L-8 -256 L4 -280 L16 -256 L30 -270 L28 -238Z" fill="${G.pale}" stroke="${G.dark}" stroke-width="3"/><circle cx="12" cy="-208" r="3.8" fill="${G.ink}"/><path d="M8 -194 q7 6 13 0" stroke="${G.ink}" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
function lastScene(p, t) {
  const { L, g } = start(t);
  const T = beats([15, 15, 25, 22, 12, 24]).map((s) => s + g), END = T[5] + 1.4;
  const marks = Array.from({ length: 9 }, (_, i) => `<path d="M${i * 220 - 100} 436 h74 M${i * 220 + 10} 494 h104" stroke="#f3a48f" stroke-width="7" stroke-linecap="round"/>`).join("");
  const svg = shell(p, `${track(p).replace(`id="${p}-bg"`, `id="${p}-bg2"`)}<g id="${p}-mk">${marks}</g>
    <g id="${p}-arch" opacity="0"><path d="M800 210 V480 M1030 232 V520" stroke="#8a5a34" stroke-width="14" stroke-linecap="round"/><path d="M788 196 L1044 220 V288 L788 260Z" fill="#ffffff"/>${words(916, 258, 52, "終點", "#e0393e")}</g>
    ${[195, 150, 100, 50].map((m, i) => `<g id="${p}-m${i}" opacity="0">${paper(p, `<rect x="40" y="24" width="270" height="82" rx="18" fill="${PINK}"/>`)}${words(175, 80, 44, `仲有 ${m} 米`, "#ffffff")}</g>`).join("")}
    <g id="${p}-wk" opacity="0">${runner(p, "k0", "jessica", 150, 496, 0.72, { gait: "walk", dur: 1.2 })}${runner(p, "k1", "dan", 920, 496, 0.72, { gait: "walk", dur: 1.2, at: 0.5 })}${runner(p, "k2", "chris", 330, 506, 0.76, { gait: "walk", dur: 1.2, at: 0.25 })}${runner(p, "k3", "ryan", 740, 506, 0.76, { gait: "walk", dur: 1.2, at: 0.7 })}</g>
    <g id="${p}-tg" opacity="0">${who(p, "tommy", 540, 512, 330)}</g>
    <g id="${p}-cine">${cinema(p, `<rect width="${SW}" height="${SH}" fill="${G.light}"/>${crowd(40, 870, 150, 24, GREYS)}<rect y="196" width="${SW}" height="160" fill="#bdb8ad"/><path d="M0 198 H900" stroke="#ffffff" stroke-width="5"/>${lady(330, 318, 1.02)}${runner(p, "pi", "old", 600, 322, 0.98, { gait: "walk", still: 0.3, flip: true })}<g transform="translate(446 190) scale(0.92)"><g id="${p}-c0">${cupShape()}</g></g>${css(p, "c0", "from{transform:scale(1) rotate(-4deg)}to{transform:scale(1.12) rotate(4deg)}", 0.9, { ease: "ease-in-out", dir: "alternate" })}`)}${beam(p, 938, 408)}${projector(p, 950, 408, 0.72)}</g>
    ${row(p)}<g id="${p}-cup" opacity="0"><g transform="translate(540 150) scale(1.3)">${cupShape()}</g></g>${ring(p, "r", 540, 140, GOLD, 11)}${bits(p, "sp", 540, 140, 22, { size: 16 })}<!--rain-->`);
  drawOn(L, p, t); rowIn(L, p, t); breathe(L, q(p, "tommy"), t.at, t);
  // 1. a cup, no medal; 2. Dan has an idea; 3. to the sports ground
  pose(L, p, "jessica", g, "show"); hop(L, q(p, "jessica"), g, 24, 2);
  pose(L, p, "dan", T[1], "stretch"); hop(L, q(p, "dan"), T[1], 30, 3);
  pose(L, p, "ryan", T[2], "approve"); ["ryan", "jessica", "dan", "chris"].forEach((w, i) => hop(L, q(p, w), T[2] + 0.3 + i * 0.12, 26, 2));
  to(L, `#${p}-cine`, `opacity: 0, duration: 0.7, ease: "sine.inOut"`, T[2] + 2);
  KIDS.forEach(([w]) => to(L, q(p, w), "opacity: 0, duration: 0.3", T[2] + 2.2)); to(L, `#${p}-wk, #${p}-tg`, "opacity: 1, duration: 0.3", T[2] + 2.3);
  // 4. they hold him up as they walk
  const from4 = T[2] + 2.6; L.push(`      tl.to("#${p}-mk", { x: -220, duration: 1.1, ease: "none", repeat: ${Math.max(1, Math.round((END - 0.6 - from4) / 1.1) - 1)} }, ${r2(from4)});`);
  from(L, `#${p}-tg`, `rotation: -2.5, svgOrigin: "540 512"`, `rotation: 2.5, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: ${Math.round((END - from4) / 0.6)}`, from4);
  from(L, `#${p}-k2`, "x: -20", "x: 50, duration: 1", T[3]); from(L, `#${p}-k3`, "x: 20", "x: -50, duration: 1", T[3]); emote(L, q(p, "tommy"), "love", T[3] + 2.4, T[4] + 1);
  const span = (END - from4) / 4; [0, 1, 2, 3].forEach((i) => { to(L, `#${p}-m${i}`, "opacity: 1, duration: 0.15", from4 + i * span); to(L, `#${p}-m${i}`, "opacity: 0, duration: 0.15", from4 + (i + 1) * span); });
  pose(L, p, "tommy", T[3], "present");
  // 5, 6. over the line: the cup is for him
  from(L, `#${p}-arch`, "opacity: 1, x: 520", `x: 0, duration: ${r2(END - T[4])}, ease: "none"`, T[4]);
  to(L, `#${p}-wk`, "opacity: 0, duration: 0.2", END); [["ryan", 800], ["jessica", 150], ["dan", 960], ["chris", 310]].forEach(([w, x]) => { const x0 = KIDS.find(([n]) => n === w)[1]; set(L, q(p, w), `x: ${x - x0}, scale: 1.18, transformOrigin: '50% 100%'`, END - 0.1); to(L, q(p, w), "opacity: 1, duration: 0.2", END); });
  [["ryan", "wave"], ["jessica", "invite"], ["dan", "clap"], ["chris", "clap"]].forEach(([w, a]) => pose(L, p, w, END, a));
  pose(L, p, "tommy", END + 0.4, "magic"); pose(L, p, "jessica", END + 1.1, "clap"); pose(L, p, "dan", END + 1.36, "stretch"); to(L, `#${p}-tg`, "rotation: 0, duration: 0.3", END + 0.3);
  from(L, `#${p}-cup`, "opacity: 0, y: 260, scale: 0.3, transformOrigin: '50% 50%'", `opacity: 1, y: 0, scale: 1, duration: 0.9, ease: "back.out(1.6)"`, END + 0.5);
  open(L, p, "r", END + 1, 6, 1); fling(L, p, "sp", END + 1, 22, 340, 1.3); const rainbow = confetti(p, L, END + 1, 44);
  loop(L, `#${p}-cup`, "rotation: -5, transformOrigin: '50% 90%'", "rotation: 5", END + 1.6, t, 0.8);
  again(t, END + 4, 3.2, (at, k) => { hop(L, q(p, ["dan", "jessica", "ryan", "chris"][k % 4]), at, 24, 2); fling(L, p, "sp", at, 22, 300); emote(L, q(p, ["jessica", "ryan", "chris", "dan"][k % 4]), "love", at + 0.3, at + 2.4); pose(L, p, "tommy", at, k % 2 ? "magic" : "present"); }, 14);
  return { turnTimes: T, svg: svg.replace("<!--rain-->", rainbow), lines: L.join("\n") };
}

// ---- Icons -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const filmIcon = iconOf((p) => `<g id="${p}-r">${reelWheel(`${p}-w`, 112, 88, 66, "#59607f", "#f3ebdd")}<path d="M112 156 H226" stroke="#33312c" stroke-width="22"/><path d="M128 156 H226" stroke="#ffffff" stroke-width="8" stroke-dasharray="9 9"/></g>`, (L, p, at, _, t) => loop(L, `#${p}-r`, "y: 0", "y: -4", at, t, 0.6));
const castleIcon = iconOf((p) => `<path d="M14 164 H226" stroke="#7ecf9d" stroke-width="10" stroke-linecap="round"/><g id="${p}-r">${castle(120, 160, 0.72)}</g>`, nod);
const rulerIcon = iconOf((p) => `<g id="${p}-r"><rect x="16" y="66" width="150" height="54" rx="6" fill="${GOLD}"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M${28 + i * 18} 66 v${i % 3 ? 13 : 22}" stroke="${INK}" stroke-width="4"/>`).join("")}</g><g id="${p}-b"><rect x="166" y="66" width="56" height="54" rx="6" fill="${PINK}"/></g>${words(120, 158, 30, "42.195", "#b8335f")}`, (L, p, at, _, t) => { loop(L, `#${p}-b`, "scaleX: 0.2, svgOrigin: '166 90'", "scaleX: 1", at, t, 0.9); });
const cupIcon = iconOf((p) => `<g id="${p}-r"><g transform="translate(120 120) scale(1.22)">${cupShape()}</g></g>`, (L, p, at, _, t) => loop(L, `#${p}-r`, "rotation: -6, svgOrigin: '120 156'", "rotation: 6", at, t, 0.8));

export const RUN_TRIVIA_5_SCENES = {
  "run5-hello": helloScene, "run5-reel": reelScene, "run5-guess": guessScene, "run5-route": routeScene, "run5-try": tryScene,
  "run5-start": startCard, "run5-finish": finishCard, "run5-measure": measureCard, "run5-places": placesScene, "run5-last": lastScene,
  "icon-run5-film": filmIcon, "icon-run5-castle": castleIcon, "icon-run5-ruler": rulerIcon, "icon-run5-cup": cupIcon,
};
