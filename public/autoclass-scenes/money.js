// The animated paper collage scenes of the money lesson (autoclass-video/lessons/pocket-money-smart-spending.json,
// "從零用錢到精明消費"), for the live player (public/autoclass-scene-frame.html). Same contract as the other
// scenes: make(p, { at, go, leave }) gives { svg, lines }, where `lines` are GSAP timeline calls on `tl`. Every
// motion is finite.
//
// Flat cut paper and torn backing sheets, with a fixed grain and small cast shadows.
// Symbols and amounts stay readable so translations can reuse the art.
//
// Story cards (fact, viewBox 1100 x 520, the action kept between x 150 and 950):
//   money-piggy        coins drop one by one into a piggy bank: pocket money is income too
//   money-report-b     a stamp comes down on a report card: B! then a notebook and a piggy bank ask "?"
//   money-shop-window  a student stops at a shop window, eyes turn to hearts, then a thinking bubble and a scale
// Teaching cards (teach pair `stage.scene`, viewBox 800 x 600, the card's 4:3 box):
//   money-income   coins fly into a wallet, which opens with notes peeking out
//   money-3s       three jars marked S, S, S fill with coins in turn: spend, save, share
//   money-bank     a bank, and a phone that taps a card reader: a ripple and a tick
//   money-ethics   a balance settles level; a hook with a coin drops in and a shield sends it away
//   money-survey   a pencil ticks three boxes on a clipboard; a note with 1,337 pops up
//   money-bars     two bars grow, $51.8 and $273.9, each with a small "up 3%" arrow
//   money-need     a rice bowl, a home and a T-shirt pop onto a table, each with a green tick
//   money-want     limited sneakers, a game pad and a coffee float up in a dream bubble, sparkling
const INK = "#362e2a";
const GOLD = "#dcad59";
const GOLD_D = "#78501c";
const PINK = "#d78782";
const PINK_D = "#a95b58";
const GREEN = "#417364";
const BLUE = "#48677d";
const RED = "#b85748";
const BROWN = "#a26b4c";
const BROWN_D = "#784a35";
const PAPER = "#fff6e8";
const FONT = `font-family="Comic Sans MS, Chalkboard, sans-serif" font-weight="700"`;

const r2 = (n) => Math.round(n * 100) / 100;
// An odd repeat count for a yoyo, so the motion ends where it began; at least 1.
const yoyos = (life, period) => 2 * Math.max(1, Math.floor(life / period)) - 1;

// Filled pieces have a thin cut edge. Open strokes keep their ink colour.
const ink = (fill, width = 5, stroke = INK) => {
  const face = fill === "none" ? stroke : "#f9e8cf";
  const edge = fill === "none" ? width : Math.min(width, 2.5);
  return `class="ink" fill="${fill}" fill-opacity="0" stroke="${face}" stroke-width="${edge}" stroke-linejoin="round" stroke-linecap="round"`;
};
const tint = (fill, op = 1) => `class="ink" fill="${fill}" fill-opacity="0" data-op="${op}" stroke="none"`;

function defs(p) {
  return `<defs>
    <filter id="${p}-shadow" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
      <feDropShadow dx="2" dy="5" stdDeviation="3" flood-color="#4d3425" flood-opacity=".24"/>
    </filter>
    <pattern id="${p}-grain" width="67" height="43" patternUnits="userSpaceOnUse">
      <path d="M3 9h2m13 20h2m37-15h3M6 36h1m29-31h2m6 26h2m17 9h1" stroke="#403025" stroke-width=".7" opacity=".32"/>
      <path d="M10 17h3m11 23h2m38-18h3m-30-7h1m15-10h2" stroke="#fffdf2" opacity=".82"/>
      <circle cx="28" cy="22" r=".8" fill="#50372b" opacity=".24"/>
    </pattern>
  </defs>`;
}

function backing(W, H) {
  return `<rect width="${W}" height="${H}" fill="#eee0cd"/>
    <path d="M0 50L${r2(W*.79)} 0H${W}V${H}H0Z" fill="#f8eddc"/>
    <path d="M0 0H${r2(W*.19)}L${r2(W*.16)} 29l-23 5-15 21-25-1-20 17-18 2-14 19L0 ${r2(H*.23)}Z" fill="#d9aa91"/>
    <path d="M${W} 0V${r2(H*.24)}l-34-22-8-16-21-2-15-20-22-5-20-20-25-4-16-25Z" fill="#bbc5aa"/>
    <path d="M25 35l89-13 5 24-90 12z" fill="#e8c287" opacity=".86"/>`;
}

function grain(p, W, H) {
  return `<rect width="${W}" height="${H}" fill="url(#${p}-grain)" opacity=".6" pointer-events="none"/>`;
}

// The scene settles as a single sheet; its pictures appear in a short stagger before narration's reveal.
function layPaper(L, p, t) {
  L.push(`      tl.fromTo("#${p}-scene", { opacity: 0 }, { opacity: 1, duration: 0.24, ease: "power1.out" }, ${t.at});`);
  L.push(`      tl.to("#${p}-scene .ink", { attr: { "fill-opacity": (i, el) => el.getAttribute("data-op") || 1 }, duration: 0.18, stagger: { amount: 0.22 } }, ${r2(t.at + 0.08)});`);
}

function room(W, H, y) {
  return `<path d="M0 ${y + 6} L${r2(W*.31)} ${y - 12} l25 4 19 -3 14 6 22 -4 L${W} ${y + 12}V${H}H0Z" fill="#dac6aa"/>
    <path d="M0 ${y + 20} L${r2(W*.55)} ${y - 2} l43 6 23 -5 L${W} ${y + 35}V${H}H0Z" fill="#e6d3b7"/>`;
}

const star = (id, x, y, r, fill = "#ffd54a") => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(`${r2(x + Math.cos(a) * rr)} ${r2(y + Math.sin(a) * rr)}`);
  }
  return `<path id="${id}" d="M${pts.join(" L")}Z" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round" opacity="0"/>`;
};

// A sparkle that twinkles: pops in at `s`, then pulses until the scene leaves.
function twinkle(L, id, s, leave, i = 0) {
  const life = Math.max(1, leave - s - 0.6);
  L.push(`      tl.fromTo("#${id}", { opacity: 0, scale: 0, rotation: 0, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, rotation: 90, duration: 0.5, ease: "back.out(3)" }, ${r2(s)});`);
  L.push(`      tl.to("#${id}", { scale: 0.6, opacity: 0.5, duration: ${r2(0.7 + i * 0.15)}, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life, 1.4 + i * 0.3)} }, ${r2(s + 0.6)});`);
}

// A gold coin with a $ on it, drawn around (x, y). Coins that move are plain (no draw-on) so they show at once.
const coin = (id, x, y, r = 30, hidden = false) =>
  `<g id="${id}"${hidden ? ` opacity="0"` : ""}>
  <path d="M${x - r} ${y}l${r*.22} ${-r*.68} ${r*.75} ${-r*.34} ${r*.7} ${r*.25} ${r*.32} ${r*.75} ${-r*.22} ${r*.72} ${-r*.77} ${r*.32} ${-r*.67} ${-r*.24}Z" fill="${GOLD}" stroke="#f9db99" stroke-width="2"/>
  <circle cx="${x}" cy="${y}" r="${r2(r * 0.72)}" fill="none" stroke="${GOLD_D}" stroke-width="1.7"/>
  <text x="${x}" y="${y + r2(r * 0.36)}" text-anchor="middle" ${FONT} font-size="${r2(r * 1.05)}" fill="${GOLD_D}">$</text>
</g>`;

// The piggy bank, facing left, drawn around (0, 0): its middle; feet at y 92. `id` is the group that squashes.
function piggy(id) {
  return `<g id="${id}">
    <path d="M118 6 Q150 -6 142 22 Q136 40 156 34" ${ink("none", 6, PINK_D)}/>
    <rect x="-80" y="50" width="34" height="44" rx="12" ${ink(PINK_D)}/><rect x="44" y="50" width="34" height="44" rx="12" ${ink(PINK_D)}/>
    <path d="M-129 15Q-139-56-85-79Q-30-102 41-89Q109-81 129-30Q144 27 100 62Q70 88-14 94Q-107 90-129 15Z" ${ink(PINK)}/><path d="M-105 18Q-52 61 62 49L100 62Q63 85-9 88Q-77 82-105 18Z" ${ink("#c46f6a")}/>
    <path d="M-60 -78 L-44 -128 L-18 -84Z" ${ink(PINK_D)}/><path d="M10 -90 L34 -132 L48 -84Z" ${ink(PINK_D)}/>
    <ellipse cx="-128" cy="10" rx="30" ry="36" ${ink("#f590aa")}/><ellipse cx="-136" cy="0" rx="6" ry="9" fill="${INK}"/><ellipse cx="-122" cy="20" rx="6" ry="9" fill="${INK}"/>
    <circle cx="-70" cy="-30" r="9" fill="${INK}"/><circle cx="-67" cy="-33" r="3" fill="#fff"/>
    <circle cx="-88" cy="12" r="12" fill="#ff7f9c" opacity=".6"/>
    <rect x="-34" y="-96" width="70" height="14" rx="7" ${ink(INK, 3)}/>
  </g>`;
}

// ---------------------------------------------------------------------------------------------------------------
// Story cards (1100 x 520). Before `go` they idle; the action starts at `go`.

function piggyScene(p, t) {
  const W = 1100, H = 520;
  const L = [];
  const g = t.go;
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p)}
  ${backing(W, H)}
  <g filter="url(#${p}-shadow)">
    <g transform="translate(170 90)"><rect x="0" y="0" width="150" height="170" rx="12" ${ink("#fff")}/><rect x="0" y="0" width="150" height="40" rx="12" ${ink(RED)}/>
      ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="${22 + (i % 4) * 36}" cy="${72 + Math.floor(i / 4) * 44}" r="11" ${ink(i === 6 ? GOLD : "#f1e6d6", 3)}/>`).join("")}</g>
    ${room(W, H, 420)}
    <ellipse cx="600" cy="470" rx="170" ry="18" ${tint("#c99b62", 0.5)}/>
    <g transform="translate(600 370)">${piggy(`${p}-pig`)}</g>
    ${coin(`${p}-c0`, 604, 60, 30, true)}${coin(`${p}-c1`, 604, 60, 30, true)}${coin(`${p}-c2`, 604, 60, 30, true)}
    ${[0, 1, 2].map((i) => `<text id="${p}-plus${i}" x="${700 + i * 40}" y="${250 - i * 30}" ${FONT} font-size="40" fill="${GREEN}" opacity="0">+$</text>`).join("")}
    ${star(`${p}-st0`, 830, 150, 22)}${star(`${p}-st1`, 410, 180, 18)}${star(`${p}-st2`, 900, 300, 15)}
  </g>
  ${grain(p, W, H)}
</svg>`;
  layPaper(L, p, t);
  // waiting: the piggy bank breathes
  L.push(`      tl.to("#${p}-pig", { scaleY: 1.03, transformOrigin: "50% 100%", duration: 0.7, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, g - t.at), 1.4)} }, ${t.at});`);
  // go: three coins drop into the slot, one after another; the piggy squashes and a "+$" floats up each time
  [0, 1, 2].forEach((i) => {
    const s = r2(g + i * 0.95);
    L.push(`      tl.fromTo("#${p}-c${i}", { opacity: 1, y: -80, rotation: 0, transformOrigin: "50% 50%" }, { y: 202, rotation: 360, duration: 0.6, ease: "power2.in" }, ${s});`);
    L.push(`      tl.to("#${p}-c${i}", { opacity: 0, scaleX: 0.2, duration: 0.12 }, ${r2(+s + 0.6)});`);
    L.push(`      tl.to("#${p}-pig", { scaleY: 0.9, scaleX: 1.06, transformOrigin: "50% 100%", duration: 0.12, yoyo: true, repeat: 1 }, ${r2(+s + 0.62)});`);
    L.push(`      tl.fromTo("#${p}-plus${i}", { opacity: 1, y: 0 }, { opacity: 0, y: -60, duration: 1, ease: "power1.out" }, ${r2(+s + 0.65)});`);
  });
  const done = g + 3.1;
  const life2 = Math.max(1, t.leave - done);
  [0, 1, 2].forEach((i) => twinkle(L, `${p}-st${i}`, done + i * 0.15, t.leave, i));
  // a happy piggy: little hops
  L.push(`      tl.to("#${p}-pig", { y: -18, duration: 0.3, ease: "power1.out", yoyo: true, repeat: ${yoyos(life2, 1.4)}, repeatDelay: 0.8 }, ${r2(done)});`);
  return { svg, lines: L.join("\n"), stillAt: g + 4.2 };
}

function reportScene(p, t) {
  const W = 1100, H = 520;
  const L = [];
  const g = t.go;
  const life = Math.max(1, t.leave - g);
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p)}
  ${backing(W, H)}
  <g filter="url(#${p}-shadow)">
    ${room(W, H, 440)}
    <g id="${p}-card"><path d="M380 70 L700 62 L712 440 L372 446Z" ${ink(PAPER)}/>
      <rect x="410" y="96" width="140" height="22" rx="8" ${ink("#bfe0f5", 3)}/>
      ${[0, 1, 2, 3, 4].map((i) => `<path d="M412 ${160 + i * 46} L${560 - (i % 2) * 40} ${158 + i * 46}" ${ink("none", 5, "#c9c3d6")}/><circle cx="${640}" cy="${158 + i * 46}" r="10" ${ink(i < 3 ? GREEN : "#f1e6d6", 3)}/>`).join("")}</g>
    <g id="${p}-mark" opacity="0"><circle cx="600" cy="170" r="66" fill="none" stroke="${RED}" stroke-width="9"/><text x="600" y="203" text-anchor="middle" ${FONT} font-size="96" fill="${RED}">B</text></g>
    <g transform="translate(600 170)"><g id="${p}-stamp"><rect x="-26" y="-230" width="52" height="110" rx="20" ${ink(BROWN)}/><rect x="-80" y="-124" width="160" height="44" rx="10" ${ink(BROWN_D)}/><rect x="-74" y="-82" width="148" height="14" rx="4" ${ink(RED, 3)}/></g></g>
    <g id="${p}-arrow" opacity="0"><path d="M790 400 L790 210" fill="none" stroke="${GREEN}" stroke-width="16" stroke-linecap="round"/><path d="M752 246 L790 196 L828 246" fill="none" stroke="${GREEN}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></g>
    <g id="${p}-book" opacity="0"><rect x="160" y="280" width="140" height="170" rx="10" fill="${BLUE}" stroke="${INK}" stroke-width="5"/><rect x="176" y="296" width="108" height="138" rx="6" fill="#fff" stroke="${INK}" stroke-width="3"/>${[0, 1, 2].map((i) => `<path d="M190 ${330 + i * 30} L270 ${330 + i * 30}" stroke="#c9c3d6" stroke-width="5" stroke-linecap="round"/>`).join("")}</g>
    <g id="${p}-q0" opacity="0"><circle cx="270" cy="230" r="34" fill="#fff" stroke="${INK}" stroke-width="4"/><text x="270" y="246" text-anchor="middle" ${FONT} font-size="44" fill="${INK}">?</text></g>
    <g id="${p}-coins" opacity="0">${coin(`${p}-k0`, 900, 420, 26)}${coin(`${p}-k1`, 950, 430, 26)}${coin(`${p}-k2`, 925, 395, 26)}</g>
    <g id="${p}-q1" opacity="0"><circle cx="985" cy="330" r="34" fill="#fff" stroke="${INK}" stroke-width="4"/><text x="985" y="346" text-anchor="middle" ${FONT} font-size="44" fill="${INK}">?</text></g>
  </g>
  ${grain(p, W, H)}
</svg>`;
  layPaper(L, p, t);
  // waiting: the stamp hovers, ready
  L.push(`      tl.to("#${p}-stamp", { y: -10, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, g - t.at), 1.2)} }, ${t.at});`);
  // go: the stamp lifts, comes down hard, and leaves a red B behind
  L.push(`      tl.to("#${p}-stamp", { y: -40, duration: 0.3, ease: "power1.out" }, ${g});`);
  L.push(`      tl.to("#${p}-stamp", { y: 70, duration: 0.18, ease: "power3.in" }, ${r2(g + 0.35)});`);
  L.push(`      tl.to("#${p}-card", { y: 6, duration: 0.08, yoyo: true, repeat: 1 }, ${r2(g + 0.53)});`);
  L.push(`      tl.set("#${p}-mark", { opacity: 1 }, ${r2(g + 0.53)});`);
  L.push(`      tl.to("#${p}-stamp", { y: -120, opacity: 0, duration: 0.5, ease: "power2.out" }, ${r2(g + 0.75)});`);
  L.push(`      tl.fromTo("#${p}-mark", { scale: 1.3, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.4, ease: "back.out(3)" }, ${r2(g + 0.53)});`);
  // good, and room to grow: an arrow up, and the notebook and the coins each ask "?"
  L.push(`      tl.fromTo("#${p}-arrow", { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.6, ease: "back.out(2)" }, ${r2(g + 1.4)});`);
  L.push(`      tl.fromTo("#${p}-book", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.5, ease: "back.out(2)" }, ${r2(g + 2)});`);
  L.push(`      tl.fromTo("#${p}-q0", { opacity: 0, scale: 0, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(3)" }, ${r2(g + 2.4)});`);
  L.push(`      tl.fromTo("#${p}-coins", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.5, ease: "back.out(2)" }, ${r2(g + 2.6)});`);
  L.push(`      tl.fromTo("#${p}-q1", { opacity: 0, scale: 0, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(3)" }, ${r2(g + 3)});`);
  const idle = g + 3.5;
  const life2 = Math.max(1, t.leave - idle);
  L.push(`      tl.to("#${p}-arrow", { y: -14, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 1.2)} }, ${r2(idle)});`);
  L.push(`      tl.to("#${p}-q0, #${p}-q1", { rotation: 12, transformOrigin: "50% 100%", duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 1)} }, ${r2(idle)});`);
  L.push(`      tl.to("#${p}-mark", { scale: 1.06, transformOrigin: "50% 50%", duration: 0.8, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.min(life, life2), 1.6)} }, ${r2(idle)});`);
  return { svg, lines: L.join("\n"), stillAt: g + 4.2 };
}

// A student, side-ish view facing right, drawn around (0, 0): feet at y 0.
function student(p) {
  return `<g id="${p}-kid">
    <rect x="-34" y="-120" width="22" height="120" rx="10" ${ink("#40507a")}/><rect x="6" y="-120" width="22" height="120" rx="10" ${ink("#40507a")}/>
    <rect x="-80" y="-250" width="54" height="110" rx="16" ${ink("#f28a2e")}/>
    <path d="M-44 -258 L46 -258 Q56 -258 56 -248 L56 -116 L-44 -116Z" ${ink("#ffffff")}/>
    <path d="M40 -230 Q80 -200 86 -164" ${ink("none", 14, "#f6c9a8")}/>
    <circle cx="6" cy="-318" r="58" ${ink("#f6c9a8")}/>
    <path d="M-52 -326 Q-50 -390 10 -384 Q62 -380 64 -330 Q30 -352 -10 -344 Q-36 -340 -52 -326Z" ${ink("#3b2a24")}/>
    <g id="${p}-eyes"><circle cx="20" cy="-318" r="7" fill="${INK}"/><circle cx="46" cy="-318" r="7" fill="${INK}"/></g>
    <g id="${p}-hearts" opacity="0"><path d="M20 -310 Q8 -320 12 -328 Q18 -334 20 -326 Q22 -334 28 -328 Q32 -320 20 -310Z" fill="${RED}"/><path d="M46 -310 Q34 -320 38 -328 Q44 -334 46 -326 Q48 -334 54 -328 Q58 -320 46 -310Z" fill="${RED}"/></g>
    <path id="${p}-mouth" d="M24 -292 Q36 -284 48 -292" ${ink("none", 4)}/>
    <circle cx="8" cy="-298" r="9" fill="#f2a08c" opacity=".6"/>
  </g>`;
}

function shopScene(p, t) {
  const W = 1100, H = 520;
  const L = [];
  const g = t.go;
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p)}
  ${backing(W, H)}
  <g filter="url(#${p}-shadow)">
    ${room(W, H, 450)}
    <rect x="540" y="60" width="440" height="390" ${ink("#fff3e0")}/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${530 + i * 76} 40 L${606 + i * 76} 40 L${606 + i * 76} 92 Q${568 + i * 76} 116 ${530 + i * 76} 92Z" ${ink(i % 2 ? "#ffffff" : RED, 4)}/>`).join("")}
    <path d="M570 130L949 133L945 420L568 417Z" ${ink("#b9ced0")}/><path d="M580 152L916 140L942 175L594 204Z" ${tint("#e8f0e6", .56)}/>
    <path d="M600 160 L650 140 M880 380 L920 360" ${ink("none", 6, "#ffffff")}/>
    <rect x="620" y="330" width="280" height="40" ${ink("#c99b62", 4)}/>
    <g id="${p}-shoe"><path d="M640 330 L650 268 Q690 262 708 286 Q740 296 790 300 Q812 304 812 330Z" ${ink("#ffffff")}/><path d="M650 312 L812 312" ${ink("none", 8, RED)}/><path d="M668 280 L688 300 M690 276 L708 294" ${ink("none", 4)}/><path d="M720 302 Q750 288 770 306" ${ink("none", 5, BLUE)}/></g>
    <g id="${p}-pad"><path d="M828 300 Q826 266 860 266 L900 266 Q930 266 928 300 Q926 326 904 322 L878 308 L852 322 Q830 326 828 300Z" ${ink("#7d6bd1")}/><circle cx="902" cy="286" r="6" ${ink(RED, 3)}/><path d="M846 286 L866 286 M856 276 L856 296" ${ink("none", 5)}/></g>
    ${star(`${p}-st0`, 640, 220, 20)}${star(`${p}-st1`, 800, 200, 16)}${star(`${p}-st2`, 900, 230, 22)}
    <g transform="translate(310 450)">${student(p)}</g>
    <g id="${p}-think" opacity="0">
      <circle cx="370" cy="110" r="10" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="345" cy="140" r="7" fill="#fff" stroke="${INK}" stroke-width="3"/>
      <path d="M230 100 Q200 40 260 30 Q290 -10 350 10 Q420 0 420 60 Q450 100 400 120 Q340 140 290 126 Q230 136 230 100Z" fill="#fff" stroke="${INK}" stroke-width="5"/>
      <g transform="translate(325 72)"><path d="M0 -36 L0 34 M-30 34 L30 34" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><g id="${p}-beam"><path d="M-62 -30 L62 -30" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M-80 -30 L-62 -30 L-44 -30 M-78 -28 Q-62 6 -46 -28 M46 -28 Q62 6 78 -28" fill="none" stroke="${INK}" stroke-width="4"/><circle cx="-62" cy="-14" r="9" fill="${GREEN}"/><path d="M54 -20 Q62 -6 70 -20" fill="none" stroke="${RED}" stroke-width="6" stroke-linecap="round"/></g></g>
    </g>
  </g>
  ${grain(p, W, H)}
</svg>`;
  layPaper(L, p, t);
  // waiting: the student strolls in from the left
  L.push(`      tl.fromTo("#${p}-kid", { x: -160 }, { x: 0, duration: 1.2, ease: "power1.out" }, ${r2(t.at + 0.2)});`);
  L.push(`      tl.to("#${p}-kid", { y: -8, duration: 0.15, ease: "sine.inOut", yoyo: true, repeat: 7 }, ${r2(t.at + 0.2)});`);
  // go: the sneakers and the game pad sparkle, the student's eyes turn to hearts
  [0, 1, 2].forEach((i) => twinkle(L, `${p}-st${i}`, g + i * 0.15, t.leave, i));
  L.push(`      tl.to("#${p}-shoe, #${p}-pad", { y: -14, duration: 0.4, ease: "sine.inOut", yoyo: true, repeat: 3 }, ${g});`);
  L.push(`      tl.set("#${p}-eyes", { opacity: 0 }, ${r2(g + 0.5)});`);
  L.push(`      tl.fromTo("#${p}-hearts", { opacity: 1, scale: 0.4, transformOrigin: "50% 50%" }, { scale: 1.2, duration: 0.3, ease: "back.out(3)", yoyo: true, repeat: 3 }, ${r2(g + 0.5)});`);
  L.push(`      tl.to("#${p}-kid", { x: 30, duration: 0.5, ease: "power1.out" }, ${r2(g + 0.5)});`);
  // then: stop and think. The hearts go, a thinking bubble with a balance: need or want?
  L.push(`      tl.set("#${p}-hearts", { opacity: 0 }, ${r2(g + 2.4)});`);
  L.push(`      tl.set("#${p}-eyes", { opacity: 1 }, ${r2(g + 2.4)});`);
  L.push(`      tl.to("#${p}-kid", { x: 0, duration: 0.4, ease: "power1.inOut" }, ${r2(g + 2.4)});`);
  L.push(`      tl.to("#${p}-mouth", { attr: { d: "M26 -290 L46 -290" }, duration: 0.2 }, ${r2(g + 2.4)});`);
  L.push(`      tl.fromTo("#${p}-think", { opacity: 0, scale: 0.3, transformOrigin: "30% 100%" }, { opacity: 1, scale: 1, duration: 0.5, ease: "back.out(2)" }, ${r2(g + 2.6)});`);
  const idle = g + 3.2;
  const life2 = Math.max(1, t.leave - idle);
  L.push(`      tl.fromTo("#${p}-beam", { rotation: -12, transformOrigin: "50% 50%" }, { rotation: 12, duration: 0.8, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 1.6)} }, ${r2(idle)});`);
  return { svg, lines: L.join("\n"), stillAt: g + 4.2 };
}

// ---------------------------------------------------------------------------------------------------------------
// Teaching cards (800 x 600).

function frame(p, W, H, inner, floor = 470) {
  return `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p)}
  ${backing(W, H)}
  <g filter="url(#${p}-shadow)">
    ${room(W, H, floor)}
    ${inner}
  </g>
  ${grain(p, W, H)}
</svg>`;
}

function incomeScene(p, t) {
  const W = 800, H = 600;
  const L = [];
  const g = t.go;
  const from = [[-260, -260], [260, -280], [-200, -330], [220, -340]];
  const svg = frame(p, W, H, `
    <ellipse cx="400" cy="520" rx="190" ry="18" ${tint("#c99b62", 0.5)}/>
    <g id="${p}-wallet">
      <g id="${p}-notes" opacity="0"><rect x="300" y="300" width="160" height="80" rx="6" fill="#8fd19e" stroke="${INK}" stroke-width="4" transform="rotate(-8 380 340)"/><rect x="330" y="292" width="160" height="80" rx="6" fill="#a7dcb3" stroke="${INK}" stroke-width="4" transform="rotate(6 410 332)"/><text x="410" y="348" text-anchor="middle" ${FONT} font-size="38" fill="#2f7a46">$</text></g>
      <rect x="230" y="340" width="340" height="180" rx="22" ${ink(BROWN)}/>
      <path d="M250 372 L550 372" ${ink("none", 4, BROWN_D)}/>
      <g id="${p}-flap"><path d="M230 362 Q230 340 252 340 L548 340 Q570 340 570 362 L570 420 Q500 440 400 440 Q300 440 230 420Z" ${ink(BROWN_D)}/><circle cx="400" cy="420" r="16" ${ink(GOLD, 4)}/></g>
    </g>
    ${from.map((_, i) => coin(`${p}-c${i}`, 400, 380, 28, true)).join("")}
    ${star(`${p}-st0`, 190, 200, 20)}${star(`${p}-st1`, 620, 170, 16)}${star(`${p}-st2`, 640, 330, 14)}
  `, 500);
  layPaper(L, p, t);
  // go: coins arc in from both sides, one after another
  from.forEach(([x, y], i) => {
    const s = r2(g + i * 0.45);
    L.push(`      tl.fromTo("#${p}-c${i}", { opacity: 1, x: ${x}, y: ${y}, rotation: 0, transformOrigin: "50% 50%" }, { x: 0, y: 0, rotation: ${i % 2 ? -360 : 360}, duration: 0.7, ease: "power1.in" }, ${s});`);
    L.push(`      tl.to("#${p}-c${i}", { opacity: 0, scale: 0.3, duration: 0.12 }, ${r2(+s + 0.7)});`);
    L.push(`      tl.to("#${p}-wallet", { scaleY: 0.94, transformOrigin: "50% 100%", duration: 0.1, yoyo: true, repeat: 1 }, ${r2(+s + 0.7)});`);
  });
  // the wallet opens and notes peek out: it is fuller now
  const open = g + 2.3;
  L.push(`      tl.to("#${p}-flap", { scaleY: -0.4, transformOrigin: "50% 0%", duration: 0.4, ease: "back.out(2)" }, ${r2(open)});`);
  L.push(`      tl.fromTo("#${p}-notes", { opacity: 1, y: 60 }, { y: 0, duration: 0.5, ease: "back.out(2)" }, ${r2(open + 0.1)});`);
  [0, 1, 2].forEach((i) => twinkle(L, `${p}-st${i}`, open + 0.3 + i * 0.15, t.leave, i));
  const life2 = Math.max(1, t.leave - open - 1);
  L.push(`      tl.to("#${p}-notes", { y: -10, duration: 0.7, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 1.4)} }, ${r2(open + 1)});`);
  return { svg, lines: L.join("\n"), stillAt: g + 4.2 };
}

function threeSScene(p, t) {
  const W = 800, H = 600;
  const L = [];
  const g = t.go;
  const xs = [170, 400, 630];
  const colours = [BLUE, GREEN, RED];
  const icon = [
    (x) => `<path d="M${x - 26} 400 L${x + 26} 400 L${x + 32} 452 L${x - 32} 452Z" ${ink("#fff", 4)}/><path d="M${x - 14} 400 Q${x - 14} 380 ${x} 380 Q${x + 14} 380 ${x + 14} 400" ${ink("none", 4)}/>`,
    (x) => `<rect x="${x - 26}" y="398" width="52" height="46" rx="8" ${ink("#fff", 4)}/><path d="M${x - 16} 398 L${x - 16} 384 Q${x - 16} 366 ${x} 366 Q${x + 16} 366 ${x + 16} 384 L${x + 16} 398" ${ink("none", 5)}/><circle cx="${x}" cy="420" r="6" fill="${INK}"/>`,
    (x) => `<path d="M${x} 452 Q${x - 40} 422 ${x - 34} 396 Q${x - 26} 374 ${x} 392 Q${x + 26} 374 ${x + 34} 396 Q${x + 40} 422 ${x} 452Z" ${ink("#fff", 4)}/>`,
  ];
  const jars = xs.map((x, i) => `<g id="${p}-jar${i}">
      <rect id="${p}-fill${i}" x="${x - 76}" y="380" width="152" height="120" fill="${GOLD}" opacity=".85"/>
      <path d="M${x - 80} 250 L${x - 84} 490 Q${x - 84} 510 ${x - 64} 510 L${x + 64} 510 Q${x + 84} 510 ${x + 84} 490 L${x + 80} 250" ${ink("#fcf0de").replace('fill-opacity="0"', 'fill-opacity="0" data-op=".42"')}/>
      <path d="M${x - 92} 229l51 -5 46 3 38 -4 49 5v35h-184z" ${ink(colours[i])}/>
      <text x="${x}" y="256" text-anchor="middle" ${FONT} font-size="32" fill="#fff">S</text>
      ${icon[i](x)}
    </g>`).join("");
  const svg = frame(p, W, H, `
    ${jars}
    ${xs.map((x, i) => coin(`${p}-c${i}`, x, 120, 26, true)).join("")}
    ${xs.map((x, i) => `<g id="${p}-n${i}" opacity="0"><circle cx="${x}" cy="168" r="26" fill="#fff" stroke="${INK}" stroke-width="4"/><text x="${x}" y="181" text-anchor="middle" ${FONT} font-size="34" fill="${INK}">${i + 1}</text></g>`).join("")}
  `, 520);
  layPaper(L, p, t);
  // the coin piles start low
  xs.forEach((_, i) => L.push(`      tl.set("#${p}-fill${i}", { scaleY: 0.2, transformOrigin: "50% 100%" }, ${t.at});`));
  // go: a coin drops into each jar in turn, and its pile grows; its number pops
  xs.forEach((_, i) => {
    const s = r2(g + i * 1);
    L.push(`      tl.fromTo("#${p}-c${i}", { opacity: 1, y: -100, rotation: 0, transformOrigin: "50% 50%" }, { y: 260, rotation: 270, duration: 0.6, ease: "power2.in" }, ${s});`);
    L.push(`      tl.to("#${p}-c${i}", { opacity: 0, duration: 0.1 }, ${r2(+s + 0.6)});`);
    L.push(`      tl.to("#${p}-fill${i}", { scaleY: 0.75, transformOrigin: "50% 100%", duration: 0.5, ease: "back.out(2)" }, ${r2(+s + 0.6)});`);
    L.push(`      tl.to("#${p}-jar${i}", { y: -16, duration: 0.15, yoyo: true, repeat: 1 }, ${r2(+s + 0.6)});`);
    L.push(`      tl.fromTo("#${p}-n${i}", { opacity: 0, scale: 0, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2.6)" }, ${r2(+s + 0.7)});`);
  });
  const done = g + 3.4;
  const life2 = Math.max(1, t.leave - done);
  xs.forEach((_, i) => {
    L.push(`      tl.to("#${p}-jar${i}", { rotation: ${i === 1 ? 0 : i ? 3 : -3}, y: -8, transformOrigin: "50% 100%", duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 1.2)}, repeatDelay: 0.6 }, ${r2(done + i * 0.3)});`);
  });
  return { svg, lines: L.join("\n"), stillAt: g + 4.2 };
}

function bankScene(p, t) {
  const W = 800, H = 600;
  const L = [];
  const g = t.go;
  const svg = frame(p, W, H, `
    <g id="${p}-bank">
      <path d="M60 210 L240 120 L420 210Z" ${ink("#f1e6d6")}/>
      <circle cx="240" cy="178" r="22" ${ink(GOLD, 4)}/><text x="240" y="190" text-anchor="middle" ${FONT} font-size="30" fill="${GOLD_D}">$</text>
      <rect x="70" y="210" width="340" height="24" ${ink("#e3d3bd")}/>
      ${[100, 170, 280, 350].map((x) => `<rect x="${x}" y="234" width="30" height="196" ${ink("#ffffff", 4)}/>`).join("")}
      <path d="M210 430 L210 330 Q240 300 270 330 L270 430Z" ${ink(BROWN)}/>
      <rect x="50" y="430" width="380" height="30" ${ink("#e3d3bd")}/>
    </g>
    <path id="${p}-link" d="M420 190 Q520 120 590 200" fill="none" stroke="${GOLD_D}" stroke-width="6" stroke-linecap="round" stroke-dasharray="14 14" opacity="0"/>
    <g id="${p}-reader"><rect x="560" y="380" width="150" height="110" rx="14" ${ink("#4a4f63")}/><rect id="${p}-screen" x="580" y="396" width="110" height="46" rx="6" ${ink("#bfe0f5", 3)}/><circle cx="604" cy="466" r="7" fill="#ccc"/><circle cx="634" cy="466" r="7" fill="#ccc"/><circle cx="664" cy="466" r="7" fill="#ccc"/></g>
    <g id="${p}-ok" opacity="0"><rect x="580" y="396" width="110" height="46" rx="6" fill="${GREEN}"/><path d="M612 420 L628 434 L660 404" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>
    ${[0, 1, 2].map((i) => `<path id="${p}-w${i}" d="M${600 - i * 22} ${356 - i * 18} Q635 ${336 - i * 26} ${670 + i * 22} ${356 - i * 18}" fill="none" stroke="${BLUE}" stroke-width="6" stroke-linecap="round" opacity="0"/>`).join("")}
    <g id="${p}-phone"><rect x="560" y="170" width="100" height="170" rx="18" ${ink("#2d2a35")}/><rect x="572" y="188" width="76" height="126" rx="8" ${ink("#d8ecfa", 3)}/><circle cx="610" cy="250" r="20" ${ink(GOLD, 3)}/><text x="610" y="260" text-anchor="middle" ${FONT} font-size="26" fill="${GOLD_D}">$</text></g>
  `, 470);
  layPaper(L, p, t);
  const life = Math.max(1, t.leave - g);
  // go: money flows from the bank to the phone (an app), then the phone taps the reader
  L.push(`      tl.to("#${p}-link", { opacity: 1, duration: 0.3 }, ${g});`);
  L.push(`      tl.fromTo("#${p}-link", { attr: { "stroke-dashoffset": 0 } }, { attr: { "stroke-dashoffset": -112 }, duration: 1.4, ease: "none" }, ${g});`);
  L.push(`      tl.to("#${p}-link", { opacity: 0.35, duration: 0.4 }, ${r2(g + 1.4)});`);
  L.push(`      tl.to("#${p}-phone", { x: 25, y: 110, rotation: 12, transformOrigin: "50% 50%", duration: 0.6, ease: "power2.inOut" }, ${r2(g + 1.4)});`);
  [0, 1, 2].forEach((i) => {
    L.push(`      tl.fromTo("#${p}-w${i}", { opacity: 0 }, { opacity: 1, duration: 0.15, yoyo: true, repeat: 3 }, ${r2(g + 2 + i * 0.12)});`);
  });
  L.push(`      tl.set("#${p}-ok", { opacity: 1 }, ${r2(g + 2.4)});`);
  L.push(`      tl.fromTo("#${p}-ok", { scale: 0.6, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.4, ease: "back.out(3)" }, ${r2(g + 2.4)});`);
  L.push(`      tl.to("#${p}-phone", { x: 0, y: 0, rotation: 0, duration: 0.6, ease: "power2.inOut" }, ${r2(g + 2.9)});`);
  const idle = g + 3.6;
  const life2 = Math.max(1, t.leave - idle);
  L.push(`      tl.to("#${p}-phone", { y: -10, duration: 0.8, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 1.6)} }, ${r2(idle)});`);
  L.push(`      tl.to("#${p}-bank", { scale: 1.02, transformOrigin: "50% 100%", duration: 1, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.min(life, life2), 2)} }, ${r2(idle)});`);
  return { svg, lines: L.join("\n"), stillAt: g + 4.2 };
}

function ethicsScene(p, t) {
  const W = 800, H = 600;
  const L = [];
  const g = t.go;
  const svg = frame(p, W, H, `
    <path d="M270 490 L270 210" ${ink("none", 12, BROWN_D)}/><path d="M200 500 L340 500 L320 470 L220 470Z" ${ink(BROWN)}/>
    <circle cx="270" cy="200" r="14" ${ink(GOLD, 4)}/>
    <g transform="translate(270 210)"><g id="${p}-beam">
      <path d="M-170 0 L170 0" ${ink("none", 10, BROWN_D)}/>
      <g id="${p}-panL"><path d="M-170 0 L-210 100 M-170 0 L-130 100" ${ink("none", 3)}/><path d="M-230 100 Q-170 140 -110 100Z" ${ink("#e3d3bd")}/>${coin(`${p}-cL`, -170, 76, 24)}</g>
      <g id="${p}-panR"><path d="M170 0 L130 100 M170 0 L210 100" ${ink("none", 3)}/><path d="M110 100 Q170 140 230 100Z" ${ink("#e3d3bd")}/><path d="M170 96 Q140 74 146 56 Q154 42 170 58 Q186 42 194 56 Q200 74 170 96Z" ${ink(RED, 4)}/></g>
    </g></g>
    <g id="${p}-hook"><path d="M640 -10 L640 250" fill="none" stroke="${INK}" stroke-width="4"/><path d="M640 250 L640 290 Q640 318 616 318 Q596 318 596 298" fill="none" stroke="#7a7f93" stroke-width="8" stroke-linecap="round"/>${coin(`${p}-bait`, 606, 262, 20)}</g>
    <g id="${p}-shield" opacity="0"><path d="M640 330 L720 360 Q720 450 640 490 Q560 450 560 360Z" fill="${BLUE}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M640 352 L700 374 Q700 440 640 472Z" fill="#6fa3ea"/><path d="M612 410 L632 432 L670 390" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g>
  `, 490);
  layPaper(L, p, t);
  // waiting: the hook hangs out of sight above
  L.push(`      tl.set("#${p}-hook", { y: -320 }, ${t.at});`);
  // go: the balance swings, less and less, and settles level
  L.push(`      tl.fromTo("#${p}-beam", { rotation: -16, transformOrigin: "50% 0%" }, { rotation: 12, duration: 0.5, ease: "sine.inOut" }, ${g});`);
  L.push(`      tl.to("#${p}-beam", { rotation: -7, duration: 0.45, ease: "sine.inOut" }, ${r2(g + 0.5)});`);
  L.push(`      tl.to("#${p}-beam", { rotation: 3, duration: 0.4, ease: "sine.inOut" }, ${r2(g + 0.95)});`);
  L.push(`      tl.to("#${p}-beam", { rotation: 0, duration: 0.4, ease: "sine.out" }, ${r2(g + 1.35)});`);
  // a hook with a coin on it drops in (too good to be true), a shield pops up, and the hook goes away
  L.push(`      tl.to("#${p}-hook", { y: 0, duration: 0.7, ease: "power2.out" }, ${r2(g + 1.6)});`);
  L.push(`      tl.to("#${p}-hook", { x: -8, duration: 0.2, ease: "sine.inOut", yoyo: true, repeat: 3 }, ${r2(g + 2.3)});`);
  L.push(`      tl.fromTo("#${p}-shield", { opacity: 1, scale: 0, transformOrigin: "50% 100%" }, { scale: 1, duration: 0.45, ease: "back.out(2.6)" }, ${r2(g + 2.9)});`);
  L.push(`      tl.to("#${p}-hook", { y: -340, duration: 0.6, ease: "power2.in" }, ${r2(g + 3.3)});`);
  const idle = g + 4;
  const life2 = Math.max(1, t.leave - idle);
  L.push(`      tl.to("#${p}-shield", { scale: 1.06, transformOrigin: "50% 100%", duration: 0.7, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 1.4)} }, ${r2(idle)});`);
  L.push(`      tl.to("#${p}-beam", { rotation: 2, transformOrigin: "50% 0%", duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 2.4)} }, ${r2(idle)});`);
  return { svg, lines: L.join("\n"), stillAt: g + 4.2 };
}

function surveyScene(p, t) {
  const W = 800, H = 600;
  const L = [];
  const g = t.go;
  const rows = [210, 300, 390];
  const svg = frame(p, W, H, `
    <g id="${p}-board"><rect x="190" y="90" width="360" height="460" rx="20" ${ink(BROWN)}/><rect x="216" y="130" width="308" height="400" rx="6" ${ink(PAPER)}/><rect x="300" y="72" width="140" height="44" rx="12" ${ink("#b9bdc9")}/>
      ${rows.map((y) => `<rect x="244" y="${y - 24}" width="48" height="48" rx="8" ${ink("#fff", 4)}/><path d="M318 ${y - 6} L${490} ${y - 6} M318 ${y + 14} L${440} ${y + 14}" ${ink("none", 6, "#c9c3d6")}/>`).join("")}
      ${rows.map((y, i) => `<path id="${p}-tick${i}" d="M250 ${y} L264 ${y + 16} L292 ${y - 22}" fill="none" stroke="${GREEN}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`).join("")}
    </g>
    <g id="${p}-pencil"><g transform="rotate(35 0 0)"><rect x="-10" y="-150" width="20" height="130" rx="4" fill="#f5c932" stroke="${INK}" stroke-width="4"/><path d="M-10 -20 L0 6 L10 -20Z" fill="#f6c9a8" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><rect x="-10" y="-162" width="20" height="16" rx="4" fill="${PINK}" stroke="${INK}" stroke-width="4"/></g></g>
    <g id="${p}-note" opacity="0"><path d="M560 120 L720 110 L728 220 L566 232Z" fill="#fff59d" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><text x="645" y="186" text-anchor="middle" ${FONT} font-size="44" fill="${INK}">1,337</text></g>
  `, 520);
  layPaper(L, p, t);
  L.push(`      tl.set("#${p}-pencil", { x: 640, y: 420 }, ${t.at});`);
  // go: the pencil goes down the list and ticks every box
  rows.forEach((y, i) => {
    const s = r2(g + i * 0.9);
    L.push(`      tl.to("#${p}-pencil", { x: 292, y: ${y - 22}, duration: 0.35, ease: "power2.inOut" }, ${s});`);
    L.push(`      tl.to("#${p}-pencil", { x: 264, y: ${y + 16}, duration: 0.15, ease: "none" }, ${r2(+s + 0.35)});`);
    L.push(`      tl.to("#${p}-pencil", { x: 296, y: ${y - 24}, duration: 0.2, ease: "none" }, ${r2(+s + 0.5)});`);
    L.push(`      tl.to("#${p}-tick${i}", { attr: { "stroke-dashoffset": 0 }, duration: 0.35, ease: "none" }, ${r2(+s + 0.35)});`);
  });
  const done = g + 2.8;
  L.push(`      tl.to("#${p}-pencil", { x: 640, y: 420, duration: 0.5, ease: "power2.inOut" }, ${r2(done)});`);
  // and the count of answers pops up on a sticky note
  L.push(`      tl.fromTo("#${p}-note", { opacity: 0, scale: 0, rotation: -20, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, rotation: 0, duration: 0.5, ease: "back.out(2.4)" }, ${r2(done + 0.3)});`);
  const life2 = Math.max(1, t.leave - done - 1);
  L.push(`      tl.to("#${p}-note", { rotation: 4, transformOrigin: "50% 0%", duration: 0.9, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 1.8)} }, ${r2(done + 1)});`);
  return { svg, lines: L.join("\n"), stillAt: g + 4.2 };
}

function barsScene(p, t) {
  const W = 800, H = 600;
  const L = [];
  const g = t.go;
  const base = 470;
  const bars = [
    { x: 200, h: 66, label: "$51.8", fill: "#8fc3ef", kid: 0.75 },
    { x: 460, h: 340, label: "$273.9", fill: "#7ccf95", kid: 1 },
  ];
  const kid = (x, s) => `<g transform="translate(${x} ${base + 110}) scale(${s})"><circle cx="0" cy="-84" r="22" ${ink("#f6c9a8", 4)}/><path d="M-22 -92 Q-20 -114 0 -112 Q22 -112 22 -90 Q8 -100 -22 -92Z" ${ink("#3b2a24", 3)}/><path d="M-26 -58 Q0 -66 26 -58 L22 0 L-22 0Z" ${ink("#f28a2e", 4)}/></g>`;
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p)}
  ${backing(W, H)}
  <g filter="url(#${p}-shadow)">
    <path d="M110 70 L110 ${base} L720 ${base}" ${ink("none", 6)}/>
    ${[1, 2, 3].map((i) => `<path d="M110 ${base - i * 100} L720 ${base - i * 100}" ${ink("none", 2, "#e3d3bd")}/>`).join("")}
    ${bars.map((b, i) => `<rect id="${p}-bar${i}" x="${b.x}" y="${base - b.h}" width="140" height="${b.h}" rx="8" ${ink(b.fill)}/>`).join("")}
    ${bars.map((b) => kid(b.x + 70, b.kid)).join("")}
  </g>
  ${bars.map((b, i) => `<text id="${p}-lab${i}" x="${b.x + 70}" y="${base - b.h - 22}" text-anchor="middle" ${FONT} font-size="44" fill="${INK}" opacity="0">${b.label}</text>`).join("")}
  ${bars.map((b, i) => `<g id="${p}-up${i}" opacity="0"><path d="M${b.x + 168} ${base - b.h / 2 + 30} L${b.x + 168} ${base - b.h / 2 - 20} M${b.x + 152} ${base - b.h / 2 - 4} L${b.x + 168} ${base - b.h / 2 - 22} L${b.x + 184} ${base - b.h / 2 - 4}" fill="none" stroke="${GREEN}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><text x="${b.x + 168}" y="${base - b.h / 2 + 62}" text-anchor="middle" ${FONT} font-size="26" fill="${GREEN}">3%</text></g>`).join("")}
  ${grain(p, W, H)}
</svg>`;
  layPaper(L, p, t);
  bars.forEach((_, i) => L.push(`      tl.set("#${p}-bar${i}", { scaleY: 0.02, transformOrigin: "50% 100%" }, ${t.at});`));
  // go: the bars grow one after the other, each number pops on top, then a small "up 3%" arrow beside it
  bars.forEach((b, i) => {
    const s = r2(g + i * 1.2);
    L.push(`      tl.to("#${p}-bar${i}", { scaleY: 1, transformOrigin: "50% 100%", duration: ${i ? 1.1 : 0.6}, ease: "back.out(1.4)" }, ${s});`);
    L.push(`      tl.fromTo("#${p}-lab${i}", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.4, ease: "back.out(2.4)" }, ${r2(+s + (i ? 1 : 0.5))});`);
  });
  const done = g + 2.8;
  bars.forEach((_, i) => L.push(`      tl.fromTo("#${p}-up${i}", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4, ease: "back.out(2)" }, ${r2(done + i * 0.3)});`));
  const life2 = Math.max(1, t.leave - done - 1);
  bars.forEach((_, i) => L.push(`      tl.to("#${p}-up${i}", { y: -8, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 1.2)} }, ${r2(done + 1 + i * 0.3)});`));
  return { svg, lines: L.join("\n"), stillAt: g + 4.2 };
}

// Need: things you cannot do without. Each pops onto the table with a green tick.
const NEEDS = [
  (x, y) => `<path d="M${x - 70} ${y - 50} Q${x - 70} ${y + 20} ${x} ${y + 26} Q${x + 70} ${y + 20} ${x + 70} ${y - 50}Z" ${ink("#ffffff")}/><path d="M${x - 70} ${y - 50} L${x + 70} ${y - 50}" ${ink("none", 4, BLUE)}/><path d="M${x - 62} ${y - 52} Q${x - 40} ${y - 104} ${x} ${y - 98} Q${x + 44} ${y - 104} ${x + 62} ${y - 52}Z" ${ink("#ffffff", 4)}/><path d="M${x - 20} ${y - 70} L${x - 12} ${y - 76} M${x + 14} ${y - 80} L${x + 22} ${y - 74} M${x - 2} ${y - 86} L${x + 4} ${y - 92}" ${ink("none", 3, "#d9cfc0")}/><path d="M${x + 40} ${y - 130} L${x + 10} ${y - 60} M${x + 56} ${y - 124} L${x + 22} ${y - 58}" ${ink("none", 5, BROWN_D)}/>`,
  (x, y) => `<path d="M${x - 80} ${y - 70} L${x} ${y - 150} L${x + 80} ${y - 70}Z" ${ink(RED)}/><rect x="${x - 64}" y="${y - 72}" width="128" height="98" ${ink("#fff3e0")}/><rect x="${x - 18}" y="${y - 30}" width="36" height="56" rx="4" ${ink(BROWN)}/><rect x="${x - 54}" y="${y - 58}" width="28" height="26" ${ink("#bfe0f5", 3)}/><rect x="${x + 26}" y="${y - 58}" width="28" height="26" ${ink("#bfe0f5", 3)}/>`,
  (x, y) => `<path d="M${x - 30} ${y - 120} Q${x} ${y - 104} ${x + 30} ${y - 120} L${x + 84} ${y - 92} L${x + 62} ${y - 52} L${x + 46} ${y - 62} L${x + 46} ${y + 26} L${x - 46} ${y + 26} L${x - 46} ${y - 62} L${x - 62} ${y - 52} L${x - 84} ${y - 92}Z" ${ink("#7ec2e8")}/><path d="M${x - 30} ${y - 120} Q${x} ${y - 94} ${x + 30} ${y - 120}" ${ink("none", 4)}/>`,
];

function needScene(p, t) {
  const W = 800, H = 600;
  const L = [];
  const g = t.go;
  const xs = [150, 400, 650];
  const y = 400;
  const svg = frame(p, W, H, `
    ${xs.map((x, i) => `<g transform="translate(${x} ${y})"><g id="${p}-it${i}" opacity="0">${NEEDS[i](0, 0)}</g></g>`).join("")}
    ${xs.map((x, i) => `<g id="${p}-ok${i}" opacity="0"><circle cx="${x + 62}" cy="${y - 150}" r="28" fill="${GREEN}" stroke="${INK}" stroke-width="4"/><path d="M${x + 48} ${y - 150} L${x + 58} ${y - 139} L${x + 76} ${y - 162}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>`).join("")}
  `, 430);
  layPaper(L, p, t);
  // go: each need pops onto the table, and gets its tick
  xs.forEach((_, i) => {
    const s = r2(g + i * 0.9);
    L.push(`      tl.fromTo("#${p}-it${i}", { opacity: 0, scale: 0, y: -60, transformOrigin: "50% 100%" }, { opacity: 1, scale: 1, y: 0, duration: 0.55, ease: "back.out(2)" }, ${s});`);
    L.push(`      tl.fromTo("#${p}-ok${i}", { opacity: 0, scale: 0, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(3)" }, ${r2(+s + 0.45)});`);
  });
  const done = g + 3;
  const life2 = Math.max(1, t.leave - done);
  xs.forEach((_, i) => {
    L.push(`      tl.to("#${p}-it${i}", { scaleY: 1.05, transformOrigin: "50% 100%", duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 2)}, repeatDelay: 1 }, ${r2(done + i * 0.4)});`);
  });
  return { svg, lines: L.join("\n"), stillAt: g + 4.2 };
}

// Want: nice to have. They float up in a dream bubble and sparkle.
const WANTS = [
  (x, y) => `<path d="M${x - 80} ${y + 20} L${x - 70} ${y - 46} Q${x - 30} ${y - 52} ${x - 12} ${y - 26} Q${x + 30} ${y - 14} ${x + 70} ${y - 10} Q${x + 92} ${y - 4} ${x + 92} ${y + 20}Z" ${ink("#ffffff")}/><path d="M${x - 72} ${y + 2} L${x + 92} ${y + 2}" ${ink("none", 9, "#7d6bd1")}/><path d="M${x - 20} ${y - 12} Q${x + 20} ${y - 30} ${x + 50} ${y - 6}" ${ink("none", 6, GOLD)}/>`,
  (x, y) => `<path d="M${x - 70} ${y} Q${x - 72} ${y - 50} ${x - 30} ${y - 50} L${x + 30} ${y - 50} Q${x + 72} ${y - 50} ${x + 70} ${y} Q${x + 68} ${y + 40} ${x + 36} ${y + 34} L${x} ${y + 14} L${x - 36} ${y + 34} Q${x - 68} ${y + 40} ${x - 70} ${y}Z" ${ink("#7d6bd1")}/><path d="M${x - 46} ${y - 16} L${x - 18} ${y - 16} M${x - 32} ${y - 30} L${x - 32} ${y - 2}" ${ink("none", 6)}/><circle cx="${x + 30}" cy="${y - 24}" r="8" ${ink(RED, 3)}/><circle cx="${x + 46}" cy="${y - 6}" r="8" ${ink(GOLD, 3)}/>`,
  (x, y) => `<path d="M${x - 40} ${y - 50} L${x + 40} ${y - 50} L${x + 30} ${y + 34} L${x - 30} ${y + 34}Z" ${ink("#ffffff")}/><rect x="${x - 46}" y="${y - 64}" width="92" height="18" rx="6" ${ink(BROWN_D)}/><path d="M${x - 36} ${y - 20} L${x + 36} ${y - 20} L${x + 32} ${y + 10} L${x - 32} ${y + 10}Z" ${ink("#b57b4c", 3)}/><path d="M${x - 10} ${y - 80} Q${x - 22} ${y - 100} ${x - 6} ${y - 118} M${x + 12} ${y - 80} Q${x} ${y - 102} ${x + 16} ${y - 120}" fill="none" stroke="#c9b9a6" stroke-width="5" stroke-linecap="round"/>`,
];

function wantScene(p, t) {
  const W = 800, H = 600;
  const L = [];
  const g = t.go;
  const spots = [[220, 270], [430, 200], [600, 300]];
  const svg = frame(p, W, H, `
    <g id="${p}-bubble"><path d="M100 330 Q50 240 130 190 Q150 90 280 100 Q360 40 480 80 Q620 60 660 160 Q760 200 720 300 Q740 400 620 410 Q520 450 400 420 Q260 450 190 410 Q100 410 100 330Z" ${ink("#fdf3ff")}/>
      <circle cx="140" cy="450" r="16" ${ink("#fdf3ff", 4)}/><circle cx="110" cy="500" r="10" ${ink("#fdf3ff", 4)}/></g>
    ${spots.map(([x, y], i) => `<g transform="translate(${x} ${y})"><g id="${p}-it${i}" opacity="0">${WANTS[i](0, 0)}</g></g>`).join("")}
    ${star(`${p}-st0`, 300, 160, 20, "#ff9ad5")}${star(`${p}-st1`, 540, 140, 16)}${star(`${p}-st2`, 680, 230, 18, "#ff9ad5")}${star(`${p}-st3`, 160, 280, 14)}
    <path id="${p}-heart" d="M400 560 Q370 538 376 520 Q384 506 400 522 Q416 506 424 520 Q430 538 400 560Z" fill="${RED}" stroke="${INK}" stroke-width="3" opacity="0"/>
  `, 520);
  layPaper(L, p, t);
  // go: each want floats up into the bubble with a twist
  spots.forEach((_, i) => {
    const s = r2(g + i * 0.7);
    L.push(`      tl.fromTo("#${p}-it${i}", { opacity: 0, y: 160, scale: 0.4, rotation: ${i % 2 ? 30 : -30}, transformOrigin: "50% 50%" }, { opacity: 1, y: 0, scale: 1, rotation: 0, duration: 0.8, ease: "back.out(1.6)" }, ${s});`);
  });
  [0, 1, 2, 3].forEach((i) => twinkle(L, `${p}-st${i}`, g + 1.6 + i * 0.15, t.leave, i));
  // a little heart floats up now and then
  const done = g + 2.4;
  const life2 = Math.max(1, t.leave - done);
  L.push(`      tl.fromTo("#${p}-heart", { opacity: 1, y: 0, scale: 0.6, transformOrigin: "50% 50%" }, { opacity: 0, y: -200, scale: 1.2, duration: 1.8, ease: "power1.out", repeat: ${Math.max(0, Math.min(40, Math.floor(life2 / 3) - 1))}, repeatDelay: 1.2 }, ${r2(done)});`);
  spots.forEach((_, i) => {
    L.push(`      tl.to("#${p}-it${i}", { y: -14, rotation: ${i % 2 ? -4 : 4}, duration: ${r2(1 + i * 0.2)}, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 2 + i * 0.4)} }, ${r2(done)});`);
  });
  return { svg, lines: L.join("\n"), stillAt: g + 4.2 };
}

export const MONEY_SCENES = {
  "money-piggy": piggyScene,
  "money-report-b": reportScene,
  "money-shop-window": shopScene,
  "money-income": incomeScene,
  "money-3s": threeSScene,
  "money-bank": bankScene,
  "money-ethics": ethicsScene,
  "money-survey": surveyScene,
  "money-bars": barsScene,
  "money-need": needScene,
  "money-want": wantScene,
};
