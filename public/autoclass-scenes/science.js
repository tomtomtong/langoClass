// The hand-drawn animated scenes of the science trivia lessons for Japanese students
// (autoclass-video/lessons/science-trivia-*.json), for the live player (public/autoclass-scene-frame.html).
// Same contract and look as christmas.js: make(p, { at, go, leave }) gives { svg, lines }, where `lines` are
// GSAP timeline calls on `tl`; every motion is finite; a rough-pencil filter "boils" the lines and every outline
// draws itself on, then fills, all by 0.6 s (the still picture a held or reduced-motion frame shows).
// No words are drawn, so the Japanese, English and Japanese-teaching-English lessons share every scene.
//
// Story cards (fact, viewBox 1100 x 520, the action kept between x 150 and 950):
//   sci-otter-hands   two sea otters float asleep, drift apart, then hold paws and float together
//   sci-banana-berry  a banana opens to show its seeds inside (a berry: tick); the strawberry's seeds are outside (?)
//   sci-lightning-hot a storm cloud strikes; the lightning's thermometer climbs past five suns
//   sci-venus-day     Venus goes once round the Sun while it turns, backwards, not even once
//   sci-morning-tall  morning, tall; the day squashes the soft discs in the back; a night in bed and tall again
const INK = "#33283f";
const SKY_TOP = "#bfe0f5";
const SKY_BOT = "#f3f9ff";

const r2 = (n) => Math.round(n * 100) / 100;
// An odd repeat count for a yoyo, so the motion ends where it began; at least 1.
const yoyos = (life, period) => 2 * Math.max(1, Math.floor(life / period)) - 1;

// An outline that draws itself on, then fills (see drawOn). `fill="none"` shapes only draw.
const ink = (fill, w = 5, stroke = INK) => `class="ink" fill="${fill}" fill-opacity="0" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"`;
// A colour patch with no outline that fades in with the fills.
const tint = (fill, op = 1) => `class="ink" fill="${fill}" fill-opacity="0" data-op="${op}" stroke="none"`;

function defs(p, top = SKY_TOP, bottom = SKY_BOT) {
  return `<defs>
    <filter id="${p}-rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence id="${p}-turb" type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="1" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter>
    <linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
  </defs>`;
}

// The scene fades in, every outline draws on and fills, and the pencil lines boil until it leaves.
function drawOn(L, p, t) {
  const life = Math.max(1, t.leave - t.at);
  const boils = Math.max(1, Math.round(life * 5));
  L.push(`      tl.fromTo("#${p}-scene", { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power1.out" }, ${t.at});`);
  L.push(`      tl.to("#${p}-scene .ink[stroke-dasharray]", { attr: { "stroke-dashoffset": 0 }, duration: 0.28, ease: "power1.inOut", stagger: { amount: 0.24 } }, ${t.at});`);
  L.push(`      tl.to("#${p}-scene .ink", { attr: { "fill-opacity": (i, el) => el.getAttribute("data-op") || 1 }, duration: 0.18, stagger: { amount: 0.2 } }, ${r2(t.at + 0.16)});`);
  L.push(`      tl.set("#${p}-scene .ink[stroke-dasharray]", { attr: { "stroke-dasharray": "none" } }, ${r2(t.at + 0.58)});`);
  L.push(`      tl.to("#${p}-turb", { attr: { seed: ${boils + 1} }, duration: ${r2(life)}, ease: "steps(${boils})" }, ${t.at});`);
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

const heart = (id, x, y, s, fill = "#ff6b8b") =>
  `<path id="${id}" d="M${x} ${y + 18 * s} C${x - 34 * s} ${y - 6 * s} ${x - 20 * s} ${y - 34 * s} ${x} ${y - 16 * s} C${x + 20 * s} ${y - 34 * s} ${x + 34 * s} ${y - 6 * s} ${x} ${y + 18 * s}Z" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round" opacity="0"/>`;

const zz = (id, x, y, size) => `<text id="${id}" x="${x}" y="${y}" font-family="Comic Sans MS, Chalkboard, sans-serif" font-weight="700" font-size="${size}" fill="#6a7fa8" opacity="0">z</text>`;

// A little sun with a face, drawn around (x, y).
const sun = (id, x, y, r) =>
  `<g id="${id}"><g id="${id}-rays">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (Math.PI / 4) * i; return `<path d="M${r2(x + Math.cos(a) * (r + 8))} ${r2(y + Math.sin(a) * (r + 8))} L${r2(x + Math.cos(a) * (r + 26))} ${r2(y + Math.sin(a) * (r + 26))}" ${ink("none", 6, "#f2a23a")}/>`; }).join("")}</g>
    <circle cx="${x}" cy="${y}" r="${r}" ${ink("#ffd54a")}/>
    <circle cx="${x - r * 0.32}" cy="${y - r * 0.1}" r="${r2(r * 0.08)}" fill="${INK}"/><circle cx="${x + r * 0.32}" cy="${y - r * 0.1}" r="${r2(r * 0.08)}" fill="${INK}"/>
    <path d="M${x - r * 0.3} ${y + r * 0.25} Q${x} ${y + r * 0.5} ${x + r * 0.3} ${y + r * 0.25}" ${ink("none", 4)}/></g>`;

// ---------------------------------------------------------------------------------------------------------------
// Sea otters (fact): two otters asleep on their backs, side on, heads towards the middle.

function otter(p, k, flip) {
  // drawn floating on its back, head at the right (towards the middle); the right-hand otter is mirrored
  const body = `
    <path d="M-150 6 Q-195 0 -212 -14 Q-186 -10 -152 -4" ${ink("#7a5234", 5)}/>
    <path d="M-132 -22 Q-150 -62 -132 -70 Q-118 -60 -116 -28" ${ink("#6b4529", 4)}/>
    <ellipse cx="-30" cy="0" rx="125" ry="38" ${ink("#8a5d3b")}/>
    <path d="M-120 -18 Q-30 -52 64 -24 Q-30 -30 -120 -18Z" ${tint("#e8cfa8", 0.95)}/>
    <g id="${p}-o${k}-head"><circle cx="100" cy="-16" r="44" ${ink("#c9a27a")}/>
      <circle cx="80" cy="-56" r="11" ${ink("#8a5d3b", 4)}/>
      <g id="${p}-o${k}-open"><circle cx="104" cy="-30" r="6" fill="${INK}"/><circle cx="106" cy="-32" r="2" fill="#fff"/></g>
      <path id="${p}-o${k}-shut" d="M96 -30 Q104 -22 112 -30" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity="0"/>
      <ellipse cx="134" cy="-14" rx="10" ry="7" fill="${INK}"/>
      <path d="M126 0 Q134 8 142 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M140 -8 L162 -14 M140 -2 L164 0" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/></g>
    <path id="${p}-o${k}-arm" d="${ARM_REST}" ${ink("none", 15, "#7a5234")}/>
    <circle id="${p}-o${k}-paw" cx="30" cy="-66" r="12" ${ink("#6b4529", 4)}/>`;
  return `<g transform="${flip ? "scale(-1 1)" : ""}">${body}</g>`;
}
// the arm rests on the chest, then reaches up and over the head to the other otter's paw
const ARM_REST = "M10 -30 Q14 -52 30 -66";
const ARM_REACH = "M10 -30 Q110 -150 204 -66";

function otterScene(p, t) {
  const W = 1100, H = 520;
  const L = [];
  const g = t.go;
  const life = Math.max(1, t.leave - t.go);
  const waves = [0, 1, 2].map((i) => `<path id="${p}-wave${i}" d="M-60 ${330 + i * 60} q45 -22 90 0 t90 0 t90 0 t90 0 t90 0 t90 0 t90 0 t90 0 t90 0 t90 0 t90 0 t90 0 t90 0 t90 0" ${ink("none", 5, i ? "#5f9fd4" : "#86bde6")}/>`).join("");
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p, "#ffd9b8", "#fff4e6")}
  <rect width="${W}" height="${H}" fill="url(#${p}-sky)"/>
  <g filter="url(#${p}-rough)">
    <circle cx="930" cy="110" r="52" ${ink("#ffb35c", 5, "#e8873a")}/>
    <path d="M0 290 H${W} V${H} H0Z" ${ink("#9fd0f0", 5, "#5f9fd4")}/>
    <path d="M0 360 H${W} V${H} H0Z" ${tint("#7db8e3", 0.7)}/>
    <g id="${p}-kelp"><path d="M70 520 Q50 440 80 380 Q100 330 75 290" ${ink("none", 10, "#4e9a5e")}/><path d="M1030 520 Q1050 450 1025 390 Q1005 340 1030 300" ${ink("none", 10, "#4e9a5e")}/></g>
    <g transform="translate(342 296)"><g id="${p}-o0">${otter(p, 0, false)}</g></g>
    <g transform="translate(758 296)"><g id="${p}-o1">${otter(p, 1, true)}</g></g>
    ${waves}
    ${heart(`${p}-heart`, 550, 140, 1.6)}
    ${zz(`${p}-z0`, 470, 190, 34)}${zz(`${p}-z1`, 600, 160, 42)}${zz(`${p}-z2`, 680, 120, 52)}
    ${star(`${p}-st0`, 520, 210, 16)}${star(`${p}-st1`, 590, 200, 13)}
  </g>
</svg>`;
  drawOn(L, p, t);
  // the sea rocks the whole time
  L.push(`      tl.to("#${p}-wave0, #${p}-wave2", { x: -90, duration: 3, ease: "none", repeat: ${Math.min(40, Math.floor((t.leave - t.at) / 3))} }, ${t.at});`);
  L.push(`      tl.to("#${p}-wave1", { x: 90, duration: 3.4, ease: "none", repeat: ${Math.min(40, Math.floor((t.leave - t.at) / 3.4))} }, ${t.at});`);
  L.push(`      tl.to("#${p}-o0, #${p}-o1", { y: -10, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(t.leave - t.at, 2.4)} }, ${t.at});`);
  L.push(`      tl.to("#${p}-kelp", { skewX: 6, transformOrigin: "50% 100%", duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(t.leave - t.at, 3.2)} }, ${t.at});`);
  // go: they doze off... and the waves pull them apart
  L.push(`      tl.to("#${p}-o0-open, #${p}-o1-open", { opacity: 0, duration: 0.15 }, ${r2(g + 0.2)});`);
  L.push(`      tl.to("#${p}-o0-shut, #${p}-o1-shut", { opacity: 1, duration: 0.15 }, ${r2(g + 0.2)});`);
  L.push(`      tl.to("#${p}-o0", { x: -110, rotation: -4, duration: 1.6, ease: "sine.inOut" }, ${r2(g + 0.4)});`);
  L.push(`      tl.to("#${p}-o1", { x: 110, rotation: 4, duration: 1.6, ease: "sine.inOut" }, ${r2(g + 0.4)});`);
  // oh! one wakes: eyes open, a little shake
  L.push(`      tl.to("#${p}-o0-shut, #${p}-o1-shut", { opacity: 0, duration: 0.1 }, ${r2(g + 2.1)});`);
  L.push(`      tl.to("#${p}-o0-open, #${p}-o1-open", { opacity: 1, duration: 0.1 }, ${r2(g + 2.1)});`);
  L.push(`      tl.to("#${p}-o0-head, #${p}-o1-head", { y: -8, duration: 0.12, yoyo: true, repeat: 3 }, ${r2(g + 2.15)});`);
  // they paddle back together and reach out their paws: hold hands!
  L.push(`      tl.to("#${p}-o0, #${p}-o1", { x: 0, rotation: 0, duration: 1.3, ease: "power2.inOut" }, ${r2(g + 2.6)});`);
  L.push(`      tl.to("#${p}-o0-arm, #${p}-o1-arm", { attr: { d: "${ARM_REACH}" }, duration: 0.7, ease: "back.out(1.6)" }, ${r2(g + 3.4)});`);
  L.push(`      tl.to("#${p}-o0-paw, #${p}-o1-paw", { x: 174, duration: 0.7, ease: "back.out(1.6)" }, ${r2(g + 3.4)});`);
  L.push(`      tl.fromTo("#${p}-heart", { opacity: 0, scale: 0.2, transformOrigin: "50% 50%" }, { immediateRender: false, opacity: 1, scale: 1, duration: 0.6, ease: "back.out(3)" }, ${r2(g + 4)});`);
  [0, 1].forEach((i) => L.push(`      tl.fromTo("#${p}-st${i}", { opacity: 1, scale: 0.3, transformOrigin: "50% 50%" }, { immediateRender: false, opacity: 0, scale: 1.5, rotation: 90, duration: 0.8 }, ${r2(g + 4 + i * 0.15)});`));
  // and sleep again, safe, the heart beating and the z's drifting up
  L.push(`      tl.to("#${p}-o0-open, #${p}-o1-open", { opacity: 0, duration: 0.15 }, ${r2(g + 4.8)});`);
  L.push(`      tl.to("#${p}-o0-shut, #${p}-o1-shut", { opacity: 1, duration: 0.15 }, ${r2(g + 4.8)});`);
  const idle = g + 5;
  const rest = Math.max(1, t.leave - idle);
  L.push(`      tl.to("#${p}-heart", { scale: 1.15, transformOrigin: "50% 50%", duration: 0.45, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(rest, 0.9)} }, ${r2(idle)});`);
  [0, 1, 2].forEach((i) => {
    L.push(`      tl.fromTo("#${p}-z${i}", { opacity: 0, y: 20 }, { immediateRender: false, opacity: 1, y: -30, duration: 1.4, ease: "sine.out", repeat: ${Math.min(30, Math.floor(rest / 2.4))}, repeatDelay: 1 }, ${r2(idle + i * 0.45)});`);
  });
  void life;
  return { svg, lines: L.join("\n") };
}

// ---------------------------------------------------------------------------------------------------------------
// Banana and strawberry (fact): which one is a berry?

function bananaScene(p, t) {
  const W = 1100, H = 520;
  const L = [];
  const g = t.go;
  const seedsIn = [-75, -45, -15, 15, 45, 75].map((x) => `<ellipse cx="${x}" cy="${r2(24 - (x / 80) * (x / 80) * 12)}" rx="5" ry="3" fill="${INK}"/>`).join("");
  const seedsOut = [[-28, -20], [0, -32], [28, -20], [-36, 6], [-10, -6], [16, 0], [38, 10], [-18, 26], [10, 30], [0, 52], [-28, 34]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="6" fill="#ffe27a" stroke="${INK}" stroke-width="2"/>`).join("");
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p, "#fde7c8", "#fff8ee")}
  <rect width="${W}" height="${H}" fill="url(#${p}-sky)"/>
  <g filter="url(#${p}-rough)">
    <path d="M60 420 H1040 L1000 470 H100Z" ${ink("#c98b58")}/><path d="M100 470 H1000 V500 H100Z" ${ink("#a86b3c")}/>
    <path d="M120 408 Q550 395 980 408" ${ink("none", 4, "#e0b088")}/>
    <g transform="translate(300 330)"><g id="${p}-banana">
      <path d="M-170 -30 Q0 45 175 -40 Q0 150 -170 -30Z" ${ink("#ffd84a")}/><circle cx="-170" cy="-30" r="7" fill="#5a4020"/>
      <g id="${p}-inside" opacity="0"><path d="M-150 -18 Q0 40 155 -28 Q0 110 -150 -18Z" ${ink("#fff3c4", 4)}/>${seedsIn}</g>
      <g id="${p}-peelT"><path d="M-170 -30 Q0 -10 175 -40 Q0 45 -170 -30Z" ${ink("#ffe066")}/><path d="M175 -40 L196 -58" ${ink("none", 10, "#7a5a2a")}/><path d="M-110 -18 Q0 2 110 -24" ${ink("none", 4, "#e2b63a")}/></g>
    </g></g>
    <g transform="translate(220 200)"><g id="${p}-lens" opacity="0"><circle cx="0" cy="0" r="58" fill="#e6f6ff" fill-opacity=".5" stroke="${INK}" stroke-width="8"/><path d="M40 42 L96 98" stroke="#8a5d3b" stroke-width="18" stroke-linecap="round"/></g></g>
    <g transform="translate(830 310)"><g id="${p}-straw">
      <path d="M0 -60 Q60 -64 66 -6 Q64 50 0 92 Q-64 50 -66 -6 Q-60 -64 0 -60Z" ${ink("#ec3f4f")}/>
      <g id="${p}-seedsOut">${seedsOut}</g>
      <path d="M0 -60 L-34 -86 L-12 -66 L-4 -96 L6 -66 L30 -88 L14 -60Z" ${ink("#4e9a5e", 4)}/>
      <circle cx="-22" cy="-30" r="6" fill="${INK}"/><circle cx="22" cy="-30" r="6" fill="${INK}"/>
    </g></g>
    <g transform="translate(570 390)"><g id="${p}-blue" opacity="0"><circle cx="0" cy="0" r="28" ${ink("#4a5fc1", 4)}/><path d="M-8 -24 L0 -32 L8 -24" stroke="${INK}" stroke-width="3" fill="none"/></g></g>
    <g id="${p}-tick" opacity="0"><circle cx="300" cy="190" r="42" fill="#5cc27a" stroke="${INK}" stroke-width="5"/><path d="M280 190 L295 206 L322 176" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g>
    <g id="${p}-tick2" opacity="0"><circle cx="570" cy="320" r="24" fill="#5cc27a" stroke="${INK}" stroke-width="4"/><path d="M559 320 L567 329 L582 312" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>
    <g id="${p}-what" opacity="0"><circle cx="830" cy="160" r="40" fill="#ffd54a" stroke="${INK}" stroke-width="5"/><text x="830" y="178" text-anchor="middle" font-family="Comic Sans MS, Chalkboard, sans-serif" font-weight="700" font-size="52" fill="${INK}">?</text></g>
    ${star(`${p}-st0`, 230, 140, 18)}${star(`${p}-st1`, 380, 130, 14)}${star(`${p}-st2`, 370, 230, 12)}
  </g>
</svg>`;
  drawOn(L, p, t);
  // waiting: both bounce a little, like contestants
  L.push(`      tl.to("#${p}-banana", { y: -8, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, g - t.at), 1)} }, ${t.at});`);
  L.push(`      tl.to("#${p}-straw", { y: -8, duration: 0.55, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, g - t.at), 1.1)} }, ${t.at});`);
  // go: the magnifying glass looks at the banana, which opens up: seeds inside!
  L.push(`      tl.fromTo("#${p}-lens", { opacity: 0, x: -60, y: -40 }, { immediateRender: false, opacity: 1, x: 20, y: 135, duration: 0.9, ease: "power2.out" }, ${g});`);
  L.push(`      tl.to("#${p}-lens", { x: 170, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: 1 }, ${r2(g + 0.9)});`);
  L.push(`      tl.to("#${p}-peelT", { y: -80, rotation: -10, transformOrigin: "100% 50%", duration: 0.6, ease: "back.out(2)" }, ${r2(g + 1.6)});`);
  L.push(`      tl.to("#${p}-inside", { opacity: 1, duration: 0.3 }, ${r2(g + 1.7)});`);
  L.push(`      tl.fromTo("#${p}-tick", { opacity: 0, scale: 0.2, transformOrigin: "50% 50%" }, { immediateRender: false, opacity: 1, scale: 1, duration: 0.55, ease: "back.out(3)" }, ${r2(g + 2.2)});`);
  [0, 1, 2].forEach((i) => L.push(`      tl.fromTo("#${p}-st${i}", { opacity: 1, scale: 0.3, transformOrigin: "50% 50%" }, { immediateRender: false, opacity: 0, scale: 1.5, rotation: 90, duration: 0.8 }, ${r2(g + 2.2 + i * 0.12)});`));
  // the glass moves on to the strawberry: its seeds are on the outside, so it is not a berry
  L.push(`      tl.to("#${p}-lens", { x: 600, y: 105, duration: 0.9, ease: "power2.inOut" }, ${r2(g + 3)});`);
  L.push(`      tl.to("#${p}-seedsOut", { scale: 1.15, transformOrigin: "50% 50%", duration: 0.25, yoyo: true, repeat: 3 }, ${r2(g + 3.9)});`);
  L.push(`      tl.fromTo("#${p}-what", { opacity: 0, scale: 0.2, transformOrigin: "50% 50%" }, { immediateRender: false, opacity: 1, scale: 1, duration: 0.5, ease: "back.out(3)" }, ${r2(g + 4.3)});`);
  L.push(`      tl.to("#${p}-straw", { rotation: 8, transformOrigin: "50% 100%", duration: 0.2, yoyo: true, repeat: 3 }, ${r2(g + 4.3)});`);
  L.push(`      tl.to("#${p}-lens", { opacity: 0, duration: 0.4 }, ${r2(g + 5)});`);
  // a blueberry, a real berry, rolls in to stand with the banana
  L.push(`      tl.fromTo("#${p}-blue", { opacity: 1, y: -320 }, { immediateRender: false, y: 0, duration: 0.9, ease: "bounce.out" }, ${r2(g + 5.2)});`);
  L.push(`      tl.fromTo("#${p}-tick2", { opacity: 0, scale: 0.2, transformOrigin: "50% 50%" }, { immediateRender: false, opacity: 1, scale: 1, duration: 0.5, ease: "back.out(3)" }, ${r2(g + 6.1)});`);
  const idle = g + 6.7;
  const rest = Math.max(1, t.leave - idle);
  L.push(`      tl.to("#${p}-banana", { rotation: 4, transformOrigin: "50% 100%", duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(rest, 1.2)} }, ${r2(idle)});`);
  L.push(`      tl.to("#${p}-tick, #${p}-tick2", { scale: 1.1, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(rest, 1)} }, ${r2(idle)});`);
  return { svg, lines: L.join("\n") };
}

// ---------------------------------------------------------------------------------------------------------------
// Lightning (fact): about five times hotter than the surface of the Sun.

function lightningScene(p, t) {
  const W = 1100, H = 520;
  const L = [];
  const g = t.go;
  // a thermometer: bulb at (x, 440), tube up to y 90; the red fill is scaled from its foot
  const thermo = (id, x, fillTo) => `<g><rect x="${x - 16}" y="90" width="32" height="340" rx="16" ${ink("#ffffff")}/>
      <rect id="${id}" x="${x - 8}" y="${fillTo}" width="16" height="${430 - fillTo}" rx="8" fill="#e63b3b" transform="scale(1 0)"/>
      <circle cx="${x}" cy="446" r="30" ${ink("#e63b3b")}/>
      ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${x + 16} ${400 - i * 56} h14" ${ink("none", 3)}/>`).join("")}</g>`;
  const suns = [0, 1, 2, 3, 4].map((i) => `<g id="${p}-sun${i}" opacity="0">${sun(`${p}-ms${i}`, 960, 400 - i * 64, 22).replace(/<g id="[^"]+-rays">/, "<g>")}</g>`).join("");
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p, "#5d6b8c", "#a9b6cf")}
  <rect width="${W}" height="${H}" fill="url(#${p}-sky)"/>
  <rect id="${p}-flash" width="${W}" height="${H}" fill="#fffbe0" opacity="0"/>
  <g filter="url(#${p}-rough)">
    <path d="M0 470 Q300 450 550 470 T1100 462 V520 H0Z" ${ink("#6fa36a")}/>
    <g id="${p}-sunL">${sun(`${p}-bigsun`, 230, 160, 62)}</g>
    ${thermo(`${p}-t0`, 360, 370)}
    <g id="${p}-cloud"><path d="M520 140 Q500 80 560 70 Q580 20 650 34 Q700 0 750 40 Q810 40 806 96 Q840 130 790 150 Z" ${ink("#7d8799")}/><path d="M560 120 Q620 134 700 122" ${ink("none", 4, "#5f687a")}/></g>
    <path id="${p}-bolt" d="M660 150 L610 280 L656 276 L612 420 L720 250 L670 254 L712 150Z" fill="#ffe14a" stroke="${INK}" stroke-width="5" stroke-linejoin="round" opacity="0"/>
    ${thermo(`${p}-t1`, 860, 92)}
    ${suns}
    <g id="${p}-rain">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path id="${p}-drop${i}" d="M${540 + i * 34} 170 l-8 22" stroke="#cfe2ff" stroke-width="4" stroke-linecap="round" opacity="0"/>`).join("")}</g>
  </g>
</svg>`;
  drawOn(L, p, t);
  // the storm cloud grumbles; rain starts
  L.push(`      tl.to("#${p}-cloud", { x: 6, duration: 0.1, yoyo: true, repeat: 7 }, ${r2(t.at + 0.6)});`);
  L.push(`      tl.to("#${p}-bigsun-rays", { rotation: 360, svgOrigin: "230 160", duration: 12, ease: "none", repeat: ${Math.min(10, Math.floor((t.leave - t.at) / 12))} }, ${t.at});`);
  [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => L.push(`      tl.fromTo("#${p}-drop${i}", { opacity: 0.9, y: 0 }, { immediateRender: false, opacity: 0, y: 220, duration: 0.9, ease: "power1.in", repeat: ${Math.min(60, Math.floor((t.leave - t.at) / 1.3))}, repeatDelay: 0.4 }, ${r2(t.at + (i * 0.37) % 1.2)});`));
  // first the Sun's thermometer climbs a little way
  L.push(`      tl.to("#${p}-t0", { scaleY: 1, transformOrigin: "50% 100%", duration: 1.2, ease: "power2.out" }, ${g});`);
  // CRASH: the bolt strikes, the sky flashes twice
  L.push(`      tl.to("#${p}-bolt", { opacity: 1, duration: 0.05 }, ${r2(g + 1.5)});`);
  L.push(`      tl.fromTo("#${p}-flash", { opacity: 0.85 }, { immediateRender: false, opacity: 0, duration: 0.35 }, ${r2(g + 1.5)});`);
  L.push(`      tl.fromTo("#${p}-flash", { opacity: 0.6 }, { immediateRender: false, opacity: 0, duration: 0.3 }, ${r2(g + 1.95)});`);
  L.push(`      tl.to("#${p}-cloud", { scale: 1.06, transformOrigin: "50% 50%", duration: 0.1, yoyo: true, repeat: 3 }, ${r2(g + 1.5)});`);
  // the lightning's thermometer shoots up, one sun, two suns... five suns
  L.push(`      tl.to("#${p}-t1", { scaleY: 1, transformOrigin: "50% 100%", duration: 2.5, ease: "power1.inOut" }, ${r2(g + 1.7)});`);
  [0, 1, 2, 3, 4].forEach((i) => L.push(`      tl.fromTo("#${p}-sun${i}", { opacity: 0, scale: 0.2, transformOrigin: "50% 50%" }, { immediateRender: false, opacity: 1, scale: 1, duration: 0.4, ease: "back.out(3)" }, ${r2(g + 1.9 + i * 0.5)});`));
  // the bolt flickers on and off now and then; the five suns glow
  const idle = g + 4.6;
  const rest = Math.max(1, t.leave - idle);
  L.push(`      tl.to("#${p}-bolt", { opacity: 0.25, duration: 0.12, yoyo: true, repeat: ${yoyos(rest, 2)}, repeatDelay: 1.8 }, ${r2(idle)});`);
  L.push(`      tl.to("#${p}-sun0, #${p}-sun1, #${p}-sun2, #${p}-sun3, #${p}-sun4", { scale: 1.12, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(rest, 1)}, stagger: 0.1 }, ${r2(idle)});`);
  return { svg, lines: L.join("\n") };
}

// ---------------------------------------------------------------------------------------------------------------
// Venus (fact): its day (one turn, 243 Earth days) is longer than its year (once round the Sun, 225).

function venusScene(p, t) {
  const W = 1100, H = 520;
  const L = [];
  const g = t.go;
  const cx = 550, cy = 270, rx = 330, ry = 150;
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p, "#1d2350", "#3a3f78")}
  <rect width="${W}" height="${H}" fill="url(#${p}-sky)"/>
  ${[[90, 60], [200, 420], [320, 90], [760, 60], [980, 130], [1030, 430], [140, 260], [880, 470], [600, 40], [460, 470]].map(([x, y], i) => `<circle id="${p}-tw${i}" cx="${x}" cy="${y}" r="${2 + (i % 3)}" fill="#fff"/>`).join("")}
  <g filter="url(#${p}-rough)">
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${ink("none", 4, "#8f96d6")}/>
    <path id="${p}-trail" d="M${cx + rx} ${cy} A${rx} ${ry} 0 0 0 ${cx - rx} ${cy} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy}" fill="none" stroke="#ffd54a" stroke-width="7" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
    ${sun(`${p}-sun`, cx, cy, 70)}
    <g id="${p}-venus"><g transform="translate(${cx + rx} ${cy})"><g id="${p}-spin">
      <circle cx="0" cy="0" r="46" ${ink("#f0c27a")}/>
      <path d="M-40 -14 Q0 -24 40 -14 M-44 8 Q0 -2 44 8 M-36 28 Q0 20 36 28" ${ink("none", 4, "#d99a52")}/>
      <path d="M0 -46 L0 -86" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M0 -86 L30 -76 L0 -66Z" fill="#e63b3b" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    </g></g></g>
    <g id="${p}-turn" opacity="0" transform="translate(${cx + rx} ${cy})"><path d="M66 30 A70 70 0 1 1 66 -30" fill="none" stroke="#ff9fb8" stroke-width="6" stroke-linecap="round"/><path d="M66 -30 L47 -39 L63 -51Z" fill="#ff9fb8"/></g>
  </g>
</svg>`;
  drawOn(L, p, t);
  [0, 2, 4, 6, 8].forEach((i) => L.push(`      tl.to("#${p}-tw${i}, #${p}-tw${i + 1}", { opacity: 0.2, duration: ${r2(0.6 + i * 0.07)}, yoyo: true, repeat: ${yoyos(t.leave - t.at, 1.4 + i * 0.1)} }, ${r2(t.at + i * 0.1)});`));
  L.push(`      tl.to("#${p}-sun-rays", { rotation: 360, svgOrigin: "${cx} ${cy}", duration: 14, ease: "none", repeat: ${Math.min(10, Math.floor((t.leave - t.at) / 14))} }, ${t.at});`);
  // the little spinning arrow: Venus turns the other way from Earth
  L.push(`      tl.fromTo("#${p}-turn", { opacity: 0 }, { immediateRender: false, opacity: 1, duration: 0.3, yoyo: true, repeat: 1, repeatDelay: 0.6 }, ${r2(g)});`);
  // go: once round the Sun (its year), a yellow trail behind it...
  const orbit = 8;
  const steps = 48;
  for (let k = 1; k <= steps; k++) {
    const a = (2 * Math.PI * k) / steps; // anticlockwise on screen
    const x = r2(Math.cos(a) * rx - rx);
    const y = r2(-Math.sin(a) * ry);
    L.push(`      tl.to("#${p}-venus", { x: ${x}, y: ${y}, duration: ${r2(orbit / steps)}, ease: "none" }, ${r2(g + 1.2 + ((k - 1) * orbit) / steps)});`);
  }
  L.push(`      tl.to("#${p}-trail", { attr: { "stroke-dashoffset": 0 }, duration: ${orbit}, ease: "none" }, ${r2(g + 1.2)});`);
  // ...while it turns clockwise (backwards) only 225/243 of a turn: its flag has not come back round yet
  L.push(`      tl.to("#${p}-spin", { rotation: ${r2(360 * 225 / 243)}, transformOrigin: "50% 65.2%", duration: ${orbit}, ease: "none" }, ${r2(g + 1.2)});`);
  // year done, day not done: Venus bounces, and then finishes its turn
  L.push(`      tl.to("#${p}-venus", { scale: 1.2, transformOrigin: "50% 50%", duration: 0.25, yoyo: true, repeat: 3 }, ${r2(g + 1.2 + orbit)});`);
  L.push(`      tl.to("#${p}-spin", { rotation: 360, duration: 1.2, ease: "power1.inOut" }, ${r2(g + 2.4 + orbit)});`);
  const idle = g + 3.8 + orbit;
  L.push(`      tl.to("#${p}-trail", { opacity: 0.5, duration: 0.8, yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - idle), 1.6)} }, ${r2(idle)});`);
  return { svg, lines: L.join("\n"), revealStillAt: g + 1.2 + orbit };
}

// ---------------------------------------------------------------------------------------------------------------
// Taller in the morning (fact): a person by a height chart, a day and a night, and the soft discs in the back.

function tallScene(p, t) {
  const W = 1100, H = 520;
  const L = [];
  const g = t.go;
  // the spine: five bones with soft blue discs between them, drawn at (900, 140..420)
  const bones = [0, 1, 2, 3, 4].map((i) => `<rect x="860" y="${150 + i * 56}" width="80" height="34" rx="10" ${ink("#f4ead8", 4)}/>`).join("");
  const discs = [0, 1, 2, 3].map((i) => `<rect id="${p}-disc${i}" x="866" y="${186 + i * 56}" width="68" height="18" rx="9" fill="#7fc4ef" stroke="${INK}" stroke-width="3"/>`).join("");
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p)}
  <rect width="${W}" height="${H}" fill="url(#${p}-sky)"/>
  <rect id="${p}-night" width="${W}" height="${H}" fill="#24295a" opacity="0"/>
  <g filter="url(#${p}-rough)">
    <path d="M0 450 H${W} V${H} H0Z" ${ink("#e7d3b5")}/>
    <g id="${p}-sunG">${sun(`${p}-sun`, 120, 110, 40)}</g>
    <g id="${p}-moon" opacity="0"><path d="M640 60 A50 50 0 1 0 690 130 A40 40 0 1 1 640 60Z" fill="#fff3b0" stroke="${INK}" stroke-width="4"/></g>
    <rect x="470" y="110" width="60" height="340" rx="6" ${ink("#fff8e8")}/>
    ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => `<path d="M470 ${130 + i * 26} h${i % 2 ? 16 : 30}" ${ink("none", 3)}/>`).join("")}
    <g id="${p}-mark"><path d="M455 148 H545" stroke="#e63b3b" stroke-width="6" stroke-linecap="round"/><path d="M548 148 L566 138 L566 158Z" fill="#e63b3b"/></g>
    <g id="${p}-bed" opacity="0"><rect x="180" y="380" width="300" height="50" rx="10" fill="#8fb3d9" stroke="${INK}" stroke-width="4"/><rect x="170" y="340" width="24" height="100" rx="6" fill="#a86b3c" stroke="${INK}" stroke-width="4"/><path d="M200 430 v24 M460 430 v24" stroke="${INK}" stroke-width="6"/></g>
    <g id="${p}-person"><g id="${p}-body">
      <path d="M380 450 L384 330 M412 450 L408 330" ${ink("none", 16, "#3f5fa8")}/>
      <rect x="362" y="222" width="66" height="118" rx="26" ${ink("#f2a23a")}/>
      <path d="M368 240 Q340 290 346 330 M422 240 Q450 290 444 330" ${ink("none", 13, "#f6c9a0")}/>
      <circle cx="395" cy="188" r="36" ${ink("#f6c9a0")}/>
      <path d="M360 178 Q366 144 396 148 Q428 146 432 178 Q414 162 396 166 Q376 162 360 178Z" ${ink("#4a3428", 4)}/>
      <g id="${p}-eyes"><circle cx="383" cy="190" r="4.5" fill="${INK}"/><circle cx="407" cy="190" r="4.5" fill="${INK}"/></g>
      <path id="${p}-mouth" d="M384 206 Q395 214 406 206" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
    </g></g>
    <g id="${p}-spine"><path d="M840 130 Q900 120 960 130 V440 Q900 450 840 440Z" ${tint("#ffffff", 0.7)}/>${bones}${discs}</g>
    ${zz(`${p}-z0`, 360, 300, 34)}${zz(`${p}-z1`, 390, 270, 44)}
    ${star(`${p}-st0`, 420, 120, 18)}${star(`${p}-st1`, 340, 130, 14)}
  </g>
</svg>`;
  drawOn(L, p, t);
  // morning: tall. The day goes by: the sun crosses the sky, the discs squash, the person sinks a little
  L.push(`      tl.to("#${p}-sunG", { x: 560, y: -30, duration: 3, ease: "sine.inOut" }, ${r2(g + 0.3)});`);
  L.push(`      tl.to("#${p}-disc0, #${p}-disc1, #${p}-disc2, #${p}-disc3", { scaleY: 0.45, transformOrigin: "50% 50%", duration: 3, ease: "sine.inOut" }, ${r2(g + 0.3)});`);
  L.push(`      tl.to("#${p}-body", { scaleY: 0.955, svgOrigin: "395 450", duration: 3, ease: "sine.inOut" }, ${r2(g + 0.3)});`);
  L.push(`      tl.to("#${p}-mark", { y: 14, duration: 3, ease: "sine.inOut" }, ${r2(g + 0.3)});`);
  L.push(`      tl.to("#${p}-mouth", { attr: { d: "M384 210 Q395 204 406 210" }, duration: 0.4 }, ${r2(g + 2.6)});`);
  // night: dark, moon, into bed, lying down: the discs soak up water and swell again
  L.push(`      tl.to("#${p}-night", { opacity: 0.55, duration: 0.8 }, ${r2(g + 3.5)});`);
  L.push(`      tl.to("#${p}-sunG", { opacity: 0, duration: 0.6 }, ${r2(g + 3.5)});`);
  L.push(`      tl.to("#${p}-moon", { opacity: 1, duration: 0.6 }, ${r2(g + 3.7)});`);
  L.push(`      tl.to("#${p}-bed", { opacity: 1, duration: 0.4 }, ${r2(g + 3.9)});`);
  L.push(`      tl.to("#${p}-person", { rotation: -90, x: 80, y: -88, svgOrigin: "395 450", duration: 0.9, ease: "power2.inOut" }, ${r2(g + 4.1)});`);
  L.push(`      tl.to("#${p}-eyes", { scaleY: 0.15, svgOrigin: "395 190", duration: 0.2 }, ${r2(g + 5)});`);
  [0, 1].forEach((i) => L.push(`      tl.fromTo("#${p}-z${i}", { opacity: 0, y: 10 }, { immediateRender: false, opacity: 1, y: -30, duration: 1, ease: "sine.out", yoyo: true, repeat: 1 }, ${r2(g + 5 + i * 0.4)});`));
  L.push(`      tl.to("#${p}-disc0, #${p}-disc1, #${p}-disc2, #${p}-disc3", { scaleY: 1.15, duration: 2.2, ease: "sine.inOut" }, ${r2(g + 5)});`);
  // morning again: up, standing, and the red mark climbs back to the top
  L.push(`      tl.to("#${p}-night", { opacity: 0, duration: 0.8 }, ${r2(g + 7.4)});`);
  L.push(`      tl.to("#${p}-moon", { opacity: 0, duration: 0.5 }, ${r2(g + 7.4)});`);
  L.push(`      tl.set("#${p}-sunG", { x: 0, y: 0 }, ${r2(g + 7.4)});`);
  L.push(`      tl.to("#${p}-sunG", { opacity: 1, duration: 0.6 }, ${r2(g + 7.5)});`);
  L.push(`      tl.to("#${p}-person", { rotation: 0, x: 0, y: 0, duration: 0.8, ease: "back.out(1.6)" }, ${r2(g + 7.6)});`);
  L.push(`      tl.to("#${p}-bed", { opacity: 0, duration: 0.4 }, ${r2(g + 8)});`);
  L.push(`      tl.to("#${p}-eyes", { scaleY: 1, duration: 0.2 }, ${r2(g + 8.2)});`);
  L.push(`      tl.to("#${p}-mouth", { attr: { d: "M384 206 Q395 216 406 206" }, duration: 0.3 }, ${r2(g + 8.2)});`);
  L.push(`      tl.to("#${p}-body", { scaleY: 1, duration: 0.6, ease: "back.out(2)" }, ${r2(g + 8.4)});`);
  L.push(`      tl.to("#${p}-disc0, #${p}-disc1, #${p}-disc2, #${p}-disc3", { scaleY: 1, duration: 0.6 }, ${r2(g + 8.4)});`);
  L.push(`      tl.to("#${p}-mark", { y: 0, duration: 0.6, ease: "back.out(2)" }, ${r2(g + 8.4)});`);
  [0, 1].forEach((i) => L.push(`      tl.fromTo("#${p}-st${i}", { opacity: 1, scale: 0.3, transformOrigin: "50% 50%" }, { immediateRender: false, opacity: 0, scale: 1.5, rotation: 90, duration: 0.8 }, ${r2(g + 8.9 + i * 0.15)});`));
  const idle = g + 9.6;
  L.push(`      tl.to("#${p}-mark", { x: 6, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - idle), 1)} }, ${r2(idle)});`);
  return { svg, lines: L.join("\n"), revealStillAt: g + 7.2 };
}

export const SCIENCE_SCENES = {
  "sci-otter-hands": otterScene,
  "sci-banana-berry": bananaScene,
  "sci-lightning-hot": lightningScene,
  "sci-venus-day": venusScene,
  "sci-morning-tall": tallScene,
};
