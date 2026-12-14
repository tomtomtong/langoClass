// The hand-drawn animated scenes of the Christmas lessons (autoclass-video/lessons/christmas-*.json), for the live
// player (public/autoclass-scene-frame.html). Same contract as the other scenes: make(p, { at, go, leave }) gives
// { svg, lines }, where `lines` are GSAP timeline calls on `tl`. Every motion is finite.
//
// The look is "drawn by hand": a rough-pencil filter whose noise is re-seeded a few times a second (the lines
// "boil", like a hand-drawn cartoon), and every outline draws itself on before its colour fills in. All of it is
// drawn by 0.6 s, which is the still picture a held or reduced-motion frame shows.
//
// Story cards (fact, viewBox 1100 x 520, the action kept between x 150 and 950):
//   xmas-sleigh        Santa's sleigh bumps a cloud and his suitcase drops into the snow
//   xmas-rudolph-cold  Rudolph, in a scarf, with a dim nose, sneezes: ah... ah... achoo!
//   xmas-snowman-melt  the sun comes out, a warm wind blows and Frosty melts into a puddle
// Teaching cards (teach pair `stage.scene`, viewBox 800 x 600, the card's 4:3 box):
//   xmas-bag-hat | -scarf | -boots | -mittens | -bells   the suitcase shakes, pops open and the thing flies out
//   xmas-deer-jump | -fly | -tiptoe | -freeze | -stomp   the reindeer does the action (fast, slowly, quietly...)
//   xmas-snow-eyes | -nose | -arms | -buttons            Frosty is rebuilt part by part, counted 1, 2, 3...
const INK = "#33283f";
const RED = "#e0393e";
const BROWN = "#a86b3c";
const BROWN_D = "#7d4b27";
const SNOW = "#ffffff";
const SNOW_SH = "#d9e8f5";

const r2 = (n) => Math.round(n * 100) / 100;
// An odd repeat count for a yoyo, so the motion ends where it began; at least 1.
const yoyos = (life, period) => 2 * Math.max(1, Math.floor(life / period)) - 1;
const reps = (life, period, cap = 200) => Math.max(0, Math.min(cap, Math.floor(life / period) - 1));

// An outline that draws itself on, then fills (see drawOn). `fill="none"` shapes only draw.
const ink = (fill, w = 5, stroke = INK) => `class="ink" fill="${fill}" fill-opacity="0" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"`;
// A colour patch with no outline that fades in with the fills.
const tint = (fill, op = 1) => `class="ink" fill="${fill}" fill-opacity="0" data-op="${op}" stroke="none"`;

function defs(p) {
  return `<defs>
    <filter id="${p}-rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence id="${p}-turb" type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="1" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter>
    <linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe0f5"/><stop offset="1" stop-color="#f3f9ff"/></linearGradient>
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

function snowfall(L, p, t, W, H, n = 8) {
  const life = Math.max(1, t.leave - t.at);
  let s = "";
  for (let i = 0; i < n; i++) {
    const x = Math.round(((i + 0.5) / n) * W + ((i * 37) % 50) - 25);
    s += `<circle id="${p}-fl${i}" cx="${x}" cy="-12" r="${5 + (i % 3) * 2}" fill="${SNOW}" stroke="#b9d4ea" stroke-width="2"/>`;
    const dur = 4.5 + (i % 4) * 0.9;
    L.push(`      tl.fromTo("#${p}-fl${i}", { y: 0 }, { y: ${H + 30}, duration: ${r2(dur)}, ease: "none", repeat: ${reps(life, dur, 40)} }, ${r2(t.at + (i * 0.71) % 3)});`);
    L.push(`      tl.to("#${p}-fl${i}", { x: ${i % 2 ? 22 : -22}, duration: 1.3, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life, 2.6)} }, ${t.at});`);
  }
  return s;
}

const tree = (x, y, s) =>
  `<g><path d="M${x} ${y - 150 * s} L${x - 55 * s} ${y - 60 * s} L${x - 30 * s} ${y - 62 * s} L${x - 70 * s} ${y} L${x + 70 * s} ${y} L${x + 30 * s} ${y - 62 * s} L${x + 55 * s} ${y - 60 * s}Z" ${ink("#3f9a6a")}/><rect x="${x - 10 * s}" y="${y}" width="${20 * s}" height="${22 * s}" ${ink(BROWN_D)}/></g>`;

const ground = (W, H, y) => `<path d="M0 ${y} Q${W * 0.25} ${y - 18} ${W * 0.5} ${y} T${W} ${y - 6} V${H} H0Z" ${ink(SNOW)}/><path d="M0 ${y + 30} Q${W * 0.3} ${y + 18} ${W * 0.6} ${y + 34} T${W} ${y + 28} V${H} H0Z" ${tint(SNOW_SH, 0.6)}/>`;

const star = (id, x, y, r, fill = "#ffd54a") => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(`${r2(x + Math.cos(a) * rr)} ${r2(y + Math.sin(a) * rr)}`);
  }
  return `<path id="${id}" d="M${pts.join(" L")}Z" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round" opacity="0"/>`;
};

// ---------------------------------------------------------------------------------------------------------------
// The suitcase and what is in it (teaching cards, 800 x 600).

function suitcase(p, x, y, w = 300, h = 130) {
  return `<g id="${p}-case">
    <path d="M${x + w * 0.38} ${y} V${y - 26} Q${x + w * 0.38} ${y - 40} ${x + w * 0.5} ${y - 40} Q${x + w * 0.62} ${y - 40} ${x + w * 0.62} ${y - 26} V${y}" ${ink("none", 9)}/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" ${ink("#c47a3f")}/>
    <rect x="${x + w * 0.18}" y="${y}" width="22" height="${h}" ${ink("#8a5530", 4)}/><rect x="${x + w * 0.76}" y="${y}" width="22" height="${h}" ${ink("#8a5530", 4)}/>
    <g transform="rotate(-12 ${x + w - 40} ${y + 30})"><rect x="${x + w - 70}" y="${y + 18}" width="60" height="38" rx="6" ${ink("#fff3c4", 4)}/><circle cx="${x + w - 40}" cy="${y + 37}" r="9" ${ink(RED, 3)}/></g>
  </g>`;
}

const lid = (p, x, y, w = 300) => `<g id="${p}-lid"><rect x="${x - 6}" y="${y - 30}" width="${w + 12}" height="38" rx="14" ${ink("#d9894a")}/><rect x="${x + w * 0.45}" y="${y - 12}" width="${w * 0.1}" height="22" rx="4" ${ink("#ffd54a", 4)}/></g>`;

// Each thing is drawn around (0, 0), about 240 wide.
const ITEMS = {
  hat: () => `<g id="IT-a">
      <path d="M-110 40 Q-100 -70 0 -95 Q70 -105 95 -40 Q110 -10 112 40Z" ${ink(RED)}/>
      <path d="M95 -40 Q140 -60 150 -10" ${ink("none", 18, RED)}/><circle id="IT-pom" cx="150" cy="-8" r="26" ${ink(SNOW)}/>
      <rect x="-130" y="30" width="260" height="46" rx="22" ${ink(SNOW)}/>
      <path d="M-60 -50 Q-40 -70 -10 -76" ${ink("none", 6, "#ff8f8f")}/></g>`,
  scarf: () => `<g id="IT-a">
      <path d="M-140 -40 Q0 -80 140 -40 L140 10 Q0 -30 -140 10Z" ${ink("#3fa365")}/>
      <path d="M-80 -55 L-80 -5 M-20 -64 L-20 -16 M40 -62 L40 -14 M100 -50 L100 -2" ${ink("none", 10, "#e9f7ee")}/>
      <g id="IT-b"><path d="M80 -5 L120 120 L70 132 L40 0Z" ${ink("#3fa365")}/><path d="M66 128 L60 160 M84 124 L82 158 M102 120 L104 152" ${ink("none", 5)}/><path d="M60 40 L105 28 M74 82 L116 70" ${ink("none", 9, "#e9f7ee")}/></g>
      <g id="IT-c"><path d="M20 0 L10 125 L-38 122 L-20 -6Z" ${ink("#349157")}/><path d="M-34 120 L-38 154 M-16 122 L-16 156 M4 124 L8 156" ${ink("none", 5)}/></g></g>`,
  boots: () => `<g id="IT-a">
      <g id="IT-b"><path d="M-120 -90 L-50 -90 L-50 40 L10 50 Q30 60 25 90 L-125 90 Q-130 0 -120 -90Z" ${ink("#8b5a32")}/><rect x="-130" y="-110" width="88" height="34" rx="14" ${ink(SNOW)}/><path d="M-125 75 L25 75" ${ink("none", 6)}/></g>
      <g id="IT-c"><path d="M40 -90 L110 -90 L110 40 L170 50 Q190 60 185 90 L35 90 Q30 0 40 -90Z" ${ink("#7a4c28")}/><rect x="30" y="-110" width="88" height="34" rx="14" ${ink(SNOW)}/><path d="M35 75 L185 75" ${ink("none", 6)}/></g></g>`,
  mittens: () => `<g id="IT-a">
      <path d="M-60 60 Q0 120 60 60" ${ink("none", 5, "#f7f7f7")}/>
      <g id="IT-b"><path d="M-130 60 L-130 -40 Q-130 -110 -80 -110 Q-30 -110 -30 -40 L-30 -20 Q0 -40 0 -10 Q0 15 -30 25 L-30 60Z" ${ink("#3f7fd6")}/><rect x="-140" y="50" width="120" height="36" rx="12" ${ink(SNOW)}/><circle cx="-92" cy="-30" r="10" ${tint(SNOW, 0.8)}/></g>
      <g id="IT-c"><path d="M130 60 L130 -40 Q130 -110 80 -110 Q30 -110 30 -40 L30 -20 Q0 -40 0 -10 Q0 15 30 25 L30 60Z" ${ink("#3f7fd6")}/><rect x="20" y="50" width="120" height="36" rx="12" ${ink(SNOW)}/><circle cx="92" cy="-30" r="10" ${tint(SNOW, 0.8)}/></g></g>`,
  bells: () => `<g id="IT-a">
      <g id="IT-b"><path d="M-110 70 Q-110 -40 -55 -50 Q0 -40 0 70Z" ${ink("#f2c230")}/><rect x="-118" y="62" width="126" height="18" rx="9" ${ink("#d9a81e")}/><circle cx="-55" cy="92" r="14" ${ink("#d9a81e")}/></g>
      <g id="IT-c"><path d="M0 70 Q0 -40 55 -50 Q110 -40 110 70Z" ${ink("#f2c230")}/><rect x="-8" y="62" width="126" height="18" rx="9" ${ink("#d9a81e")}/><circle cx="55" cy="92" r="14" ${ink("#d9a81e")}/></g>
      <path d="M-30 -70 Q-70 -110 -40 -120 Q-10 -110 0 -80 Q10 -110 40 -120 Q70 -110 30 -70Z" ${ink(RED)}/><circle cx="0" cy="-78" r="12" ${ink("#b72a30")}/>
      <g id="IT-ring" opacity="0"><path d="M-160 -10 Q-175 20 -160 50 M-185 -25 Q-205 20 -185 65 M160 -10 Q175 20 160 50 M185 -25 Q205 20 185 65" ${ink("none", 6)}/></g></g>`,
};

function bagScene(item) {
  return (p, t) => {
    const W = 800, H = 600;
    const life = Math.max(1, t.leave - t.go);
    const L = [];
    const art = ITEMS[item]().replace(/IT-/g, `${p}-`);
    const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p)}
  <rect width="${W}" height="${H}" fill="url(#${p}-sky)"/>
  <g filter="url(#${p}-rough)">
    ${tree(90, 470, 1)}${tree(720, 480, 0.85)}
    ${ground(W, H, 470)}
    <ellipse cx="400" cy="560" rx="190" ry="20" ${tint("#9fb9d1", 0.5)}/>
    ${suitcase(p, 250, 420)}
    ${lid(p, 250, 420)}
    <g id="${p}-burst" opacity="0">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (Math.PI / 4) * i; return `<path d="M${r2(400 + Math.cos(a) * 60)} ${r2(400 + Math.sin(a) * 40)} L${r2(400 + Math.cos(a) * 120)} ${r2(400 + Math.sin(a) * 80)}" stroke="#ffb22e" stroke-width="8" stroke-linecap="round"/>`; }).join("")}</g>
    <g transform="translate(400 230)"><g id="${p}-item" opacity="0">${art}</g></g>
    ${star(`${p}-st0`, 210, 160, 22)}${star(`${p}-st1`, 600, 130, 18)}${star(`${p}-st2`, 640, 300, 14)}${star(`${p}-st3`, 170, 320, 16)}
  </g>
  ${snowfall(L, p, t, W, H)}
</svg>`;
    drawOn(L, p, t);
    const g = t.go;
    // something wriggles inside: the case shakes, three times, harder each time
    [0, 1, 2].forEach((k) => {
      L.push(`      tl.to("#${p}-case, #${p}-lid", { rotation: ${k % 2 ? 3 : -3} * ${k + 1}, transformOrigin: "50% 100%", duration: 0.07, yoyo: true, repeat: 5, ease: "sine.inOut" }, ${r2(g + k * 0.45)});`);
    });
    // pop! the lid flies open, a burst, and the thing flies up out of it
    L.push(`      tl.to("#${p}-lid", { scaleY: 2.4, transformOrigin: "50% 100%", duration: 0.35, ease: "back.out(2.5)" }, ${r2(g + 1.45)});`);
    L.push(`      tl.fromTo("#${p}-burst", { opacity: 1, scale: 0.4, transformOrigin: "50% 50%" }, { opacity: 0, scale: 1.4, duration: 0.6, ease: "power2.out" }, ${r2(g + 1.45)});`);
    L.push(`      tl.fromTo("#${p}-item", { opacity: 0, y: 190, scale: 0.15, rotation: -200, transformOrigin: "50% 50%" }, { opacity: 1, y: 0, scale: 1, rotation: 0, duration: 0.95, ease: "back.out(1.4)" }, ${r2(g + 1.5)});`);
    [0, 1, 2, 3].forEach((i) => {
      L.push(`      tl.fromTo("#${p}-st${i}", { opacity: 0, scale: 0, rotation: 0, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, rotation: 90, duration: 0.5, ease: "back.out(3)" }, ${r2(g + 1.9 + i * 0.12)});`);
      L.push(`      tl.to("#${p}-st${i}", { scale: 0.6, opacity: 0.5, duration: ${r2(0.7 + i * 0.15)}, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life, 1.6 + i * 0.3)} }, ${r2(g + 2.5 + i * 0.12)});`);
    });
    // then it shows itself off
    const idle = g + 2.6;
    const life2 = Math.max(1, t.leave - idle);
    L.push(`      tl.to("#${p}-item", { y: -12, duration: 1.1, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 2.2)} }, ${r2(idle)});`);
    if (item === "hat") {
      L.push(`      tl.to("#${p}-a", { rotation: 7, transformOrigin: "50% 100%", duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 1.2)} }, ${r2(idle)});`);
      L.push(`      tl.to("#${p}-pom", { y: -14, duration: 0.3, ease: "power1.out", yoyo: true, repeat: ${yoyos(life2, 0.6)} }, ${r2(idle)});`);
    } else if (item === "scarf") {
      L.push(`      tl.to("#${p}-b", { rotation: -12, transformOrigin: "50% 0%", duration: 0.4, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 0.8)} }, ${r2(idle)});`);
      L.push(`      tl.to("#${p}-c", { rotation: 10, transformOrigin: "50% 0%", duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 1)} }, ${r2(idle + 0.2)});`);
    } else if (item === "boots") {
      L.push(`      tl.to("#${p}-b", { rotation: -10, transformOrigin: "100% 100%", duration: 0.25, ease: "power1.out", yoyo: true, repeat: ${yoyos(life2, 1)} , repeatDelay: 0.25 }, ${r2(idle)});`);
      L.push(`      tl.to("#${p}-c", { rotation: -10, transformOrigin: "100% 100%", duration: 0.25, ease: "power1.out", yoyo: true, repeat: ${yoyos(life2, 1)}, repeatDelay: 0.25 }, ${r2(idle + 0.5)});`);
    } else if (item === "mittens") {
      L.push(`      tl.to("#${p}-b", { rotation: -14, transformOrigin: "50% 100%", duration: 0.35, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 0.7)} }, ${r2(idle)});`);
      L.push(`      tl.to("#${p}-c", { rotation: 14, transformOrigin: "50% 100%", duration: 0.35, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 0.7)} }, ${r2(idle)});`);
    } else if (item === "bells") {
      L.push(`      tl.to("#${p}-b", { rotation: 16, transformOrigin: "50% 0%", duration: 0.3, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 0.6)} }, ${r2(idle)});`);
      L.push(`      tl.to("#${p}-c", { rotation: -16, transformOrigin: "50% 0%", duration: 0.3, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 0.6)} }, ${r2(idle)});`);
      L.push(`      tl.to("#${p}-ring", { opacity: 1, duration: 0.15, yoyo: true, repeat: ${yoyos(life2, 0.3)} }, ${r2(idle)});`);
    }
    return { svg, lines: L.join("\n") };
  };
}

// ---------------------------------------------------------------------------------------------------------------
// The reindeer, side on, facing right; hooves on y 468 (before any wrapper). Legs pivot at the hip.

function reindeer(p, { scarf = false, glow = true } = {}) {
  const leg = (i, x, far) =>
    `<g id="${p}-leg${i}"><path d="M${x - 11} 345 L${x - 11} 452 Q${x - 11} 466 ${x} 466 Q${x + 11} 466 ${x + 11} 452 L${x + 11} 345Z" ${ink(far ? "#7a4a28" : "#8a5530")}/><rect x="${x - 13}" y="450" width="26" height="18" rx="6" ${ink("#3b2a24", 4)}/></g>`;
  return `<g id="${p}-deer">
    ${leg(1, 495, true)}${leg(3, 345, true)}
    <path d="M292 300 Q262 284 270 268 Q290 272 300 292Z" ${ink("#f4ead8", 4)}/>
    <ellipse cx="400" cy="330" rx="118" ry="64" ${ink(BROWN)}/>
    <ellipse cx="410" cy="356" rx="72" ry="28" ${tint("#d9a873", 0.9)}/>
    ${leg(0, 470, false)}${leg(2, 320, false)}
    <path d="M452 310 Q470 255 500 222 L548 236 Q520 270 506 330Z" ${ink(BROWN)}/>
    <g id="${p}-head">
      <path d="M532 188 Q520 140 500 108 M514 142 Q494 136 480 120 M522 162 Q540 140 544 118" ${ink("none", 9, BROWN_D)}/>
      <path d="M556 186 Q568 140 592 110 M572 146 Q594 140 604 124 M564 162 Q550 140 550 120" ${ink("none", 9, BROWN_D)}/>
      <path d="M512 196 Q486 178 494 166 Q514 172 524 192Z" ${ink(BROWN)}/>
      <ellipse cx="548" cy="214" rx="50" ry="36" ${ink(BROWN)}/>
      <ellipse cx="590" cy="228" rx="30" ry="22" ${ink("#d9a873")}/>
      <g id="${p}-eye"><circle cx="548" cy="204" r="8" fill="${INK}"/><circle cx="551" cy="201" r="2.6" fill="#fff"/></g>
      <circle cx="532" cy="226" r="9" fill="#f2a08c" opacity=".7"/>
      <path d="M572 246 Q586 254 600 246" ${ink("none", 4)}/>
      ${glow ? `<circle id="${p}-glow" cx="616" cy="224" r="26" fill="#ff6b6b" opacity=".3"/>` : ""}
      <circle id="${p}-nose" cx="616" cy="224" r="15" ${ink("#e8323c", 4)}/>
    </g>
    ${scarf ? `<path d="M455 262 Q500 290 545 262 L548 290 Q500 318 452 292Z" ${ink("#3fa365")}/><path d="M470 290 L456 360 L482 364 L492 296Z" ${ink("#349157")}/>` : ""}
  </g>`;
}

function deerScene(action) {
  return (p, t) => {
    const W = 800, H = 600;
    const life = Math.max(1, t.leave - t.go);
    const L = [];
    const g = t.go;
    let extra = "";
    let place = "translate(-60 40)"; // the deer's hooves at y 508, its middle near x 340
    if (action === "tiptoe") {
      place = "translate(-110 120) scale(.8)";
      extra = `<g id="${p}-dog">
        <path d="M720 520 Q770 470 740 440" ${ink("none", 10, "#d9b07a")}/>
        <ellipse cx="660" cy="505" rx="90" ry="40" ${ink("#e8c79a")}/>
        <circle cx="590" cy="498" r="34" ${ink("#e8c79a")}/>
        <path d="M570 476 Q548 470 552 510 Q566 512 574 490Z" ${ink("#b5875a", 4)}/>
        <path d="M584 494 Q594 500 604 494" ${ink("none", 4)}/><circle cx="566" cy="510" r="7" fill="${INK}"/>
      </g>
      <text id="${p}-z0" x="610" y="440" font-family="Comic Sans MS, Chalkboard, sans-serif" font-weight="700" font-size="34" fill="#6a7fa8" opacity="0">z</text>
      <text id="${p}-z1" x="630" y="420" font-family="Comic Sans MS, Chalkboard, sans-serif" font-weight="700" font-size="44" fill="#6a7fa8" opacity="0">z</text>
      <text id="${p}-z2" x="655" y="395" font-family="Comic Sans MS, Chalkboard, sans-serif" font-weight="700" font-size="54" fill="#6a7fa8" opacity="0">Z</text>`;
    }
    if (action === "fly") {
      extra = [0, 1, 2, 3, 4].map((i) => star(`${p}-tr${i}`, 140 + i * 40, 330 - i * 30, 12 + (i % 2) * 6)).join("") +
        `<g id="${p}-cl"><path d="M520 140 Q530 100 575 110 Q600 80 640 105 Q690 100 685 140Z" ${ink(SNOW)}/></g>`;
    }
    if (action === "jump") {
      extra = `<g id="${p}-speed" opacity="0"><path d="M150 300 L230 300 M130 340 L220 340 M160 380 L235 380" ${ink("none", 7, "#8fb3d9")}/></g>`;
    }
    if (action === "freeze") {
      extra = `<g id="${p}-ice" opacity="0"><rect x="150" y="110" width="520" height="420" rx="40" fill="#bfe6ff" fill-opacity=".55" stroke="#ffffff" stroke-width="8"/>
        <path d="M190 150 L240 200 M620 160 L585 215 M200 480 L250 440 M630 470 L590 430" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
        <path d="M600 130 V190 M570 160 H630 M579 139 L621 181 M621 139 L579 181" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
        <rect id="${p}-shine" x="150" y="110" width="60" height="420" fill="#fff" opacity=".5" transform="skewX(-15)"/></g>`;
    }
    if (action === "stomp") {
      extra = `<g id="${p}-puffA" opacity="0"><circle cx="440" cy="505" r="22" fill="#fff" stroke="#b9d4ea" stroke-width="3"/><circle cx="470" cy="495" r="16" fill="#fff" stroke="#b9d4ea" stroke-width="3"/><circle cx="410" cy="498" r="14" fill="#fff" stroke="#b9d4ea" stroke-width="3"/></g>
        <g id="${p}-wave" opacity="0"><path d="M360 470 Q330 500 360 530 M520 470 Q550 500 520 530 M335 455 Q290 500 335 545 M545 455 Q590 500 545 545" fill="none" stroke="#f2a23a" stroke-width="7" stroke-linecap="round"/></g>`;
    }
    const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p)}
  <rect width="${W}" height="${H}" fill="url(#${p}-sky)"/>
  <g id="${p}-world" filter="url(#${p}-rough)">
    ${tree(80, 500, 0.9)}${action === "tiptoe" ? "" : tree(730, 505, 0.8)}
    ${ground(W, H, 500)}
    <ellipse id="${p}-shadow" cx="340" cy="512" rx="130" ry="14" ${tint("#9fb9d1", 0.6)}/>
    ${action === "fly" || action === "jump" ? extra : ""}
    <g transform="${place}">${reindeer(p)}</g>
    ${action === "fly" || action === "jump" ? "" : extra}
  </g>
  ${snowfall(L, p, t, W, H, 6)}
</svg>`;
    drawOn(L, p, t);
    const legs = (ids) => ids.map((i) => `#${p}-leg${i}`).join(", ");
    const blinks = Math.min(20, Math.floor(life / 3.5));
    for (let k = 0; k < blinks; k++) L.push(`      tl.to("#${p}-eye", { scaleY: 0.1, transformOrigin: "50% 50%", duration: 0.08, yoyo: true, repeat: 1 }, ${r2(g + 1.2 + k * 3.5)});`);
    L.push(`      tl.to("#${p}-glow", { scale: 1.3, opacity: 0.55, transformOrigin: "50% 50%", duration: 0.7, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life, 1.4)} }, ${g});`);

    if (action === "jump") {
      // fast: quick, high hops, legs tucked in the air, speed lines behind
      const n = yoyos(life, 0.56);
      L.push(`      tl.to("#${p}-deer", { y: -105, duration: 0.28, ease: "power2.out", yoyo: true, repeat: ${n} }, ${g});`);
      L.push(`      tl.to("${legs([0, 1])}", { rotation: -40, transformOrigin: "50% 0%", duration: 0.28, ease: "power2.out", yoyo: true, repeat: ${n} }, ${g});`);
      L.push(`      tl.to("${legs([2, 3])}", { rotation: 40, transformOrigin: "50% 0%", duration: 0.28, ease: "power2.out", yoyo: true, repeat: ${n} }, ${g});`);
      L.push(`      tl.to("#${p}-shadow", { scale: 0.55, opacity: 0.4, transformOrigin: "50% 50%", duration: 0.28, ease: "power2.out", yoyo: true, repeat: ${n} }, ${g});`);
      L.push(`      tl.to("#${p}-speed", { opacity: 1, x: -30, duration: 0.14, yoyo: true, repeat: ${yoyos(life, 0.28)} }, ${g});`);
    } else if (action === "fly") {
      // slowly: a long, gentle rise, legs folded, a trail of stars, then a lazy float
      L.push(`      tl.to("${legs([0, 1])}", { rotation: -55, transformOrigin: "50% 0%", duration: 1.2, ease: "sine.inOut" }, ${g});`);
      L.push(`      tl.to("${legs([2, 3])}", { rotation: 55, transformOrigin: "50% 0%", duration: 1.2, ease: "sine.inOut" }, ${g});`);
      L.push(`      tl.to("#${p}-deer", { y: -115, rotation: -6, transformOrigin: "50% 50%", duration: 3, ease: "sine.inOut" }, ${g});`);
      L.push(`      tl.to("#${p}-shadow", { scale: 0.4, opacity: 0.3, transformOrigin: "50% 50%", duration: 3, ease: "sine.inOut" }, ${g});`);
      const fl = Math.max(1, life - 3);
      L.push(`      tl.to("#${p}-deer", { y: -95, duration: 1.8, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(fl, 3.6)} }, ${r2(g + 3)});`);
      L.push(`      tl.to("#${p}-deer", { x: 70, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(fl, 6.4)} }, ${r2(g + 3)});`);
      L.push(`      tl.to("#${p}-cl", { x: -60, duration: 4, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life, 8)} }, ${g});`);
      [0, 1, 2, 3, 4].forEach((i) => {
        L.push(`      tl.fromTo("#${p}-tr${i}", { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, rotation: 120, duration: 1, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life - 1, 2)} }, ${r2(g + 1 + i * 0.35)});`);
      });
    } else if (action === "tiptoe") {
      // quietly: slow, high, careful steps past the sleeping dog, who just keeps snoring
      L.push(`      tl.to("#${p}-deer", { x: 110, duration: 9, ease: "none", yoyo: true, repeat: ${yoyos(life, 18)} }, ${g});`);
      [0, 2, 1, 3].forEach((i, k) => {
        L.push(`      tl.to("#${p}-leg${i}", { rotation: ${i < 2 ? -28 : 28}, y: -16, transformOrigin: "50% 0%", duration: 0.45, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life, 1.8)}, repeatDelay: 0.45 }, ${r2(g + k * 0.45)});`);
      });
      L.push(`      tl.to("#${p}-deer", { y: -8, duration: 0.45, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life, 0.9)} }, ${g});`);
      L.push(`      tl.to("#${p}-head", { rotation: 6, transformOrigin: "10% 90%", duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life, 2.4)} }, ${g});`);
      L.push(`      tl.to("#${p}-dog", { scaleY: 1.04, transformOrigin: "50% 100%", duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life, 2.4)} }, ${t.at});`);
      [0, 1, 2].forEach((i) => {
        L.push(`      tl.fromTo("#${p}-z${i}", { opacity: 0, y: 0 }, { opacity: 1, y: -50, duration: 1.2, ease: "sine.out", yoyo: true, repeat: ${yoyos(life, 2.4)} }, ${r2(t.at + 0.6 + i * 0.6)});`);
      });
    } else if (action === "freeze") {
      // dance, dance... freeze! the ice comes down, a shine runs over it, then it thaws and the dance starts again
      const cycles = Math.min(12, Math.floor(life / 3.6));
      for (let k = 0; k < cycles; k++) {
        const s = r2(g + k * 3.6);
        L.push(`      tl.to("#${p}-deer", { rotation: 7, transformOrigin: "50% 100%", duration: 0.2, ease: "sine.inOut", yoyo: true, repeat: 5 }, ${s});`);
        L.push(`      tl.to("${legs([0, 2])}", { rotation: -30, transformOrigin: "50% 0%", duration: 0.2, yoyo: true, repeat: 5 }, ${s});`);
        L.push(`      tl.to("#${p}-head", { rotation: -10, transformOrigin: "10% 90%", duration: 0.3, yoyo: true, repeat: 3 }, ${s});`);
        L.push(`      tl.fromTo("#${p}-ice", { opacity: 0, scale: 1.08, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.15, ease: "power3.out" }, ${r2(s + 1.3)});`);
        L.push(`      tl.fromTo("#${p}-shine", { x: 0 }, { x: 520, duration: 0.7, ease: "power1.inOut" }, ${r2(s + 1.55)});`);
        L.push(`      tl.to("#${p}-ice", { opacity: 0, duration: 0.35 }, ${r2(s + 3.1)});`);
      }
    } else if (action === "stomp") {
      // loudly: big stomps, the ground shakes, snow puffs up and sound rings out
      const n = Math.min(30, Math.floor(life / 1.2));
      for (let k = 0; k < n; k++) {
        const s = r2(g + k * 1.2);
        const leg = k % 2 ? 1 : 0;
        L.push(`      tl.to("#${p}-leg${leg}", { rotation: -50, y: -20, transformOrigin: "50% 0%", duration: 0.35, ease: "power2.out" }, ${s});`);
        L.push(`      tl.to("#${p}-leg${leg}", { rotation: 0, y: 0, duration: 0.12, ease: "power4.in" }, ${r2(s + 0.4)});`);
        L.push(`      tl.fromTo("#${p}-world", { y: 0 }, { y: 7, duration: 0.05, yoyo: true, repeat: 5 }, ${r2(s + 0.52)});`);
        L.push(`      tl.fromTo("#${p}-puffA", { opacity: 1, scale: 0.3, transformOrigin: "50% 100%" }, { opacity: 0, scale: 1.6, duration: 0.6, ease: "power2.out" }, ${r2(s + 0.52)});`);
        L.push(`      tl.fromTo("#${p}-wave", { opacity: 1, scale: 0.5, transformOrigin: "50% 50%" }, { opacity: 0, scale: 1.5, duration: 0.7, ease: "power2.out" }, ${r2(s + 0.52)});`);
      }
    }
    return { svg, lines: L.join("\n") };
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Frosty, rebuilt part by part (teaching cards, 800 x 600). The parts come in this order; each card shows the
// earlier parts already on him and counts the new ones in: 1, 2, 3...

const SNOW_PARTS = ["eyes", "nose", "arms", "buttons"];
const PART_ITEMS = {
  eyes: [[352, 238], [400, 214], [448, 238]].map(([x, y]) => ({ svg: `<circle cx="${x}" cy="${y}" r="19" ${ink("#3f7fd6", 4)}/><circle cx="${x + 6}" cy="${y - 6}" r="6" fill="#fff"/>`, num: [x, y - 40] })),
  nose: [{ svg: `<path d="M392 260 L488 274 L392 290Z" ${ink("#f28a2e", 4)}/><path d="M420 268 L428 280 M446 272 L452 282" ${ink("none", 3)}/>`, num: [510, 250] }],
  arms: [
    { svg: `<path d="M308 392 L200 318" ${ink("none", 12, BROWN_D)}/><path d="M196 288 Q160 280 168 316 Q164 344 198 342 Q228 340 222 312 L240 296 L226 288 L214 300 L214 270 L200 270 L200 296 L192 268 L180 272Z" ${ink("#f5c932", 4)}/>`, num: [180, 240] },
    { svg: `<path d="M492 392 L600 318" ${ink("none", 12, BROWN_D)}/><path d="M604 288 Q640 280 632 316 Q636 344 602 342 Q572 340 578 312 L560 296 L574 288 L586 300 L586 270 L600 270 L600 296 L608 268 L620 272Z" ${ink("#f5c932", 4)}/>`, num: [620, 240] },
  ],
  buttons: [352, 388, 424, 460, 496].map((y) => ({ svg: `<circle cx="400" cy="${y}" r="13" ${ink(RED, 4)}/><circle cx="396" cy="${y - 3}" r="2.5" fill="${INK}"/><circle cx="404" cy="${y + 3}" r="2.5" fill="${INK}"/>`, num: [460, y + 12] })),
};

function snowBody() {
  return `<ellipse cx="400" cy="560" rx="170" ry="18" ${tint("#9fb9d1", 0.5)}/>
    <circle cx="400" cy="432" r="122" ${ink(SNOW)}/><path d="M300 470 Q340 530 420 548" ${ink("none", 5, SNOW_SH)}/>
    <circle cx="400" cy="250" r="88" ${ink(SNOW)}/><path d="M330 280 Q350 320 400 330" ${ink("none", 5, SNOW_SH)}/>
    <path d="M362 296 Q400 316 438 296" ${ink("none", 5)}/>`;
}

function snowScene(part) {
  return (p, t) => {
    const W = 800, H = 600;
    const life = Math.max(1, t.leave - t.go);
    const L = [];
    const upto = SNOW_PARTS.indexOf(part);
    const before = SNOW_PARTS.slice(0, upto).flatMap((name) => PART_ITEMS[name].map((it) => it.svg)).join("");
    const items = PART_ITEMS[part];
    const fresh = items.map((it, i) => `<g id="${p}-it${i}" opacity="0">${it.svg}</g>`).join("");
    const nums = items
      .map((it, i) => `<g id="${p}-n${i}" opacity="0"><circle cx="${it.num[0]}" cy="${it.num[1] - 12}" r="24" fill="#fff" stroke="${INK}" stroke-width="4"/><text x="${it.num[0]}" y="${it.num[1]}" text-anchor="middle" font-family="Comic Sans MS, Chalkboard, sans-serif" font-weight="700" font-size="34" fill="${INK}">${i + 1}</text></g>`)
      .join("");
    const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p)}
  <rect width="${W}" height="${H}" fill="url(#${p}-sky)"/>
  <g filter="url(#${p}-rough)">
    ${tree(90, 470, 1)}${tree(720, 480, 0.85)}
    ${ground(W, H, 480)}
    <g id="${p}-man">${snowBody()}${before}${fresh}</g>
    ${nums}
  </g>
  ${snowfall(L, p, t, W, H, 7)}
</svg>`;
    drawOn(L, p, t);
    const g = t.go;
    // count them on: each new part pops onto Frosty with its number
    items.forEach((_, i) => {
      const s = r2(g + i * 0.85);
      L.push(`      tl.fromTo("#${p}-it${i}", { opacity: 0, scale: 0, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.5, ease: "back.out(2.6)" }, ${s});`);
      L.push(`      tl.fromTo("#${p}-n${i}", { opacity: 0, scale: 0, y: 20, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, y: 0, duration: 0.4, ease: "back.out(2)" }, ${s});`);
      L.push(`      tl.to("#${p}-man", { scaleX: 1.04, scaleY: 0.96, transformOrigin: "50% 100%", duration: 0.1, yoyo: true, repeat: 1 }, ${s});`);
    });
    const done = g + items.length * 0.85 + 0.4;
    const life2 = Math.max(1, t.leave - done);
    // all together now: the numbers bounce once more, then Frosty sways happily and his new parts wiggle
    L.push(`      tl.to("#${p}-scene [id^='${p}-n']", { scale: 1.25, transformOrigin: "50% 50%", duration: 0.2, yoyo: true, repeat: 1, stagger: 0.15 }, ${r2(done)});`);
    L.push(`      tl.to("#${p}-man", { rotation: 3, transformOrigin: "50% 100%", duration: 0.9, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 1.8)} }, ${r2(done + 0.6)});`);
    items.forEach((_, i) => {
      L.push(`      tl.to("#${p}-it${i}", { scale: 1.12, transformOrigin: "50% 50%", duration: 0.4, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life2, 2.4)}, repeatDelay: 0.8 }, ${r2(done + 0.6 + i * 0.2)});`);
    });
    return { svg, lines: L.join("\n") };
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Story cards (1100 x 520). Before `go` they idle; the action starts at `go`.

function santaSleigh() {
  // drawn around (0, 0): the sleigh's middle; the reindeer pulls from the right
  return `<g>
    <path d="M150 -20 Q200 -40 230 -10" ${ink("none", 4)}/>
    <g transform="translate(120 -150) scale(.42)">${reindeer("SL", { glow: false })}</g>
    <path d="M-30 -70 Q-20 -120 15 -112 Q40 -140 60 -110 L60 -60Z" ${ink(RED)}/>
    <circle cx="20" cy="-82" r="20" ${ink("#f6c9a8", 4)}/><path d="M2 -74 Q20 -40 38 -74Z" ${ink(SNOW, 4)}/>
    <path d="M0 -98 Q20 -130 44 -100Z" ${ink(RED, 4)}/><circle cx="44" cy="-100" r="7" ${ink(SNOW, 3)}/>
    <path d="M-120 -60 Q-130 10 -60 20 L90 20 Q120 10 110 -30 L60 -30 L60 -60 Z" ${ink(RED)}/>
    <path d="M-110 -20 L100 -20" ${ink("none", 6, "#ffd54a")}/>
    <path d="M-110 40 L120 40 Q150 40 150 15" ${ink("none", 8, "#d9a81e")}/>
    <path d="M-70 20 L-70 40 M60 20 L60 40" ${ink("none", 6, "#d9a81e")}/>
  </g>`;
}

function sleighScene(p, t) {
  const W = 1100, H = 520;
  const L = [];
  const life = Math.max(1, t.leave - t.go);
  const g = t.go;
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p)}
  <rect width="${W}" height="${H}" fill="url(#${p}-sky)"/>
  <g filter="url(#${p}-rough)">
    ${tree(140, 450, 1)}${tree(980, 455, 0.9)}${tree(880, 460, 0.6)}
    ${ground(W, H, 445)}
    <g transform="translate(820 110)"><g id="${p}-cloud"><path d="M-130 50 Q-150 0 -100 -10 Q-90 -60 -30 -50 Q0 -90 50 -60 Q110 -70 115 -15 Q160 0 140 50Z" ${ink(SNOW)}/><path d="M-90 30 Q-40 44 10 32" ${ink("none", 4, SNOW_SH)}/></g></g>
    <g transform="translate(250 175)"><g id="${p}-sleigh">${santaSleigh().replace(/SL-/g, `${p}-sl-`)}</g></g>
    <g transform="translate(185 125)"><g id="${p}-bag">${suitcase(`${p}-b`, -40, -26, 80, 44).replace(/stroke-width="5"/g, 'stroke-width="3"')}</g></g>
    <ellipse id="${p}-dent" cx="${560}" cy="470" rx="70" ry="10" ${tint("#9fb9d1", 0.6)} opacity="0"/>
    <g id="${p}-puff" opacity="0"><circle cx="530" cy="462" r="26" fill="#fff" stroke="#b9d4ea" stroke-width="3"/><circle cx="592" cy="458" r="20" fill="#fff" stroke="#b9d4ea" stroke-width="3"/><circle cx="560" cy="448" r="18" fill="#fff" stroke="#b9d4ea" stroke-width="3"/></g>
    ${star(`${p}-st0`, 520, 380, 18)}${star(`${p}-st1`, 600, 370, 14)}${star(`${p}-st2`, 700, 160, 22)}
  </g>
  ${snowfall(L, p, t, W, H, 9)}
</svg>`;
  drawOn(L, p, t);
  // waiting: the sleigh and its bag bob along in the sky
  L.push(`      tl.to("#${p}-sleigh, #${p}-bag", { y: -10, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, g - t.at), 1.2)} }, ${t.at});`);
  // go: it speeds into the cloud, bump!
  L.push(`      tl.to("#${p}-sleigh, #${p}-bag", { x: 210, y: 0, duration: 0.8, ease: "power2.in" }, ${g});`);
  L.push(`      tl.to("#${p}-cloud", { scaleX: 1.15, scaleY: 0.85, transformOrigin: "50% 50%", duration: 0.12, yoyo: true, repeat: 3 }, ${r2(g + 0.8)});`);
  L.push(`      tl.fromTo("#${p}-st2", { opacity: 1, scale: 0.3, transformOrigin: "50% 50%" }, { opacity: 0, scale: 1.6, rotation: 90, duration: 0.6 }, ${r2(g + 0.8)});`);
  L.push(`      tl.to("#${p}-sleigh", { rotation: -16, transformOrigin: "50% 50%", duration: 0.12, yoyo: true, repeat: 3 }, ${r2(g + 0.8)});`);
  // the bag tumbles out and down into the snow, bounces once
  L.push(`      tl.to("#${p}-bag", { x: 360, y: 318, rotation: 400, duration: 1, ease: "power2.in" }, ${r2(g + 0.85)});`);
  L.push(`      tl.to("#${p}-bag", { y: 286, rotation: 380, duration: 0.22, ease: "power2.out", yoyo: true, repeat: 1 }, ${r2(g + 1.85)});`);
  L.push(`      tl.fromTo("#${p}-puff", { opacity: 1, scale: 0.3, transformOrigin: "50% 100%" }, { opacity: 0, scale: 1.7, duration: 0.7, ease: "power2.out" }, ${r2(g + 1.85)});`);
  L.push(`      tl.to("#${p}-dent", { opacity: 1, duration: 0.3 }, ${r2(g + 1.85)});`);
  [0, 1].forEach((i) => L.push(`      tl.fromTo("#${p}-st${i}", { opacity: 1, scale: 0.3, transformOrigin: "50% 50%" }, { opacity: 0, scale: 1.4, rotation: 120, duration: 0.7 }, ${r2(g + 1.9 + i * 0.1)});`));
  // and Santa, not noticing, flies off
  L.push(`      tl.to("#${p}-sleigh", { x: 1000, y: -90, duration: 1.8, ease: "power1.in" }, ${r2(g + 1.4)});`);
  // the bag sits in the snow, wriggling: something is in it
  const wig = Math.min(25, Math.floor((life - 2.6) / 2.2));
  for (let k = 0; k < wig; k++) L.push(`      tl.to("#${p}-bag", { rotation: ${k % 2 ? 372 : 388}, duration: 0.08, yoyo: true, repeat: 5 }, ${r2(g + 2.6 + k * 2.2)});`);
  return { svg, lines: L.join("\n") };
}

function rudolphScene(p, t) {
  const W = 1100, H = 520;
  const L = [];
  const life = Math.max(1, t.leave - t.go);
  const g = t.go;
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p)}
  <rect width="${W}" height="${H}" fill="url(#${p}-sky)"/>
  <g filter="url(#${p}-rough)">
    ${tree(150, 455, 1)}${tree(960, 460, 0.95)}
    ${ground(W, H, 450)}
    <g transform="translate(250 430)"><rect x="-50" y="-60" width="100" height="62" rx="8" ${ink("#8ec5ff")}/><path d="M-10 -60 Q-30 -110 0 -110 Q20 -100 10 -60" ${ink(SNOW, 4)}/></g>
    <g transform="translate(110 -20)">${reindeer(p, { scarf: true })}</g>
    <g id="${p}-spray" opacity="0">${[0, 1, 2, 3, 4, 5].map((i) => { const a = -0.6 + i * 0.24; return `<path d="M${r2(760 + Math.cos(a) * 40)} ${r2(205 + Math.sin(a) * 40)} L${r2(760 + Math.cos(a) * 110)} ${r2(205 + Math.sin(a) * 110)}" stroke="#7fb6e8" stroke-width="8" stroke-linecap="round"/>`; }).join("")}<circle cx="880" cy="190" r="10" fill="#bfe0f5"/><circle cx="860" cy="250" r="7" fill="#bfe0f5"/></g>
  </g>
  ${snowfall(L, p, t, W, H, 9)}
</svg>`;
  drawOn(L, p, t);
  // poor Rudolph: his nose barely glows and he shivers
  L.push(`      tl.to("#${p}-glow", { opacity: 0.06, duration: 0.9, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - t.at), 1.8)} }, ${t.at});`);
  L.push(`      tl.to("#${p}-deer", { x: 3, duration: 0.06, yoyo: true, repeat: 15 }, ${r2(t.at + 0.4)});`);
  // ah... ah... ACHOO! (again every few seconds)
  const n = Math.min(14, Math.floor(life / 3.6));
  for (let k = 0; k < n; k++) {
    const s = r2(g + k * 3.6);
    L.push(`      tl.to("#${p}-head", { rotation: -10, transformOrigin: "10% 90%", duration: 0.45, ease: "sine.out" }, ${s});`);
    L.push(`      tl.to("#${p}-head", { rotation: -20, duration: 0.45, ease: "sine.out" }, ${r2(s + 0.6)});`);
    L.push(`      tl.to("#${p}-head", { rotation: 16, duration: 0.12, ease: "power4.in" }, ${r2(s + 1.2)});`);
    L.push(`      tl.fromTo("#${p}-nose", { scale: 1, transformOrigin: "50% 50%" }, { scale: 1.6, duration: 0.1, yoyo: true, repeat: 1 }, ${r2(s + 1.3)});`);
    L.push(`      tl.fromTo("#${p}-spray", { opacity: 1, scale: 0.4, transformOrigin: "0% 50%" }, { opacity: 0, scale: 1.3, duration: 0.5, ease: "power2.out" }, ${r2(s + 1.3)});`);
    L.push(`      tl.to("#${p}-deer", { x: -14, duration: 0.1, yoyo: true, repeat: 1 }, ${r2(s + 1.3)});`);
    L.push(`      tl.to("#${p}-head", { rotation: 4, duration: 0.6, ease: "sine.inOut" }, ${r2(s + 1.6)});`);
  }
  return { svg, lines: L.join("\n") };
}

function meltScene(p, t) {
  const W = 1100, H = 520;
  const L = [];
  const life = Math.max(1, t.leave - t.go);
  const g = t.go;
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p)}
  <rect width="${W}" height="${H}" fill="url(#${p}-sky)"/>
  <rect id="${p}-warm" width="${W}" height="${H}" fill="#ffd9a0" opacity="0"/>
  <g filter="url(#${p}-rough)">
    <g transform="translate(250 110)"><g id="${p}-sun" opacity=".35"><g id="${p}-rays">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (Math.PI / 4) * i; return `<path d="M${r2(Math.cos(a) * 62)} ${r2(Math.sin(a) * 62)} L${r2(Math.cos(a) * 92)} ${r2(Math.sin(a) * 92)}" stroke="#f5a623" stroke-width="9" stroke-linecap="round"/>`; }).join("")}</g><circle r="48" ${ink("#ffd54a")}/><path d="M-16 6 Q0 20 16 6" ${ink("none", 4)}/></g></g>
    ${tree(130, 450, 0.9)}${tree(975, 455, 0.95)}
    ${ground(W, H, 450)}
    <ellipse id="${p}-pool" cx="550" cy="468" rx="200" ry="26" fill="#9fd0f0" stroke="${INK}" stroke-width="4" opacity="0"/>
    <g id="${p}-man">
      <circle cx="550" cy="372" r="100" ${ink(SNOW)}/>
      <circle cx="550" cy="226" r="70" ${ink(SNOW)}/>
      <circle cx="526" cy="214" r="8" fill="${INK}"/><circle cx="574" cy="214" r="8" fill="${INK}"/>
      <path id="${p}-mouth" d="M524 250 Q550 266 576 250" ${ink("none", 5)}/>
      <path d="M546 228 L610 238 L546 246Z" ${ink("#f28a2e", 4)}/>
      <circle cx="550" cy="330" r="9" fill="${INK}"/><circle cx="550" cy="366" r="9" fill="${INK}"/><circle cx="550" cy="402" r="9" fill="${INK}"/>
      <path d="M460 330 L370 270 M640 330 L730 270" ${ink("none", 10, BROWN_D)}/>
      <path d="M486 280 Q550 306 614 280 L616 302 Q550 328 484 302Z" ${ink(RED)}/>
    </g>
    <g transform="translate(550 156)"><g id="${p}-hat"><rect x="-56" y="-6" width="112" height="16" rx="6" ${ink("#2d2a35")}/><rect x="-38" y="-70" width="76" height="68" rx="6" ${ink("#2d2a35")}/><rect x="-38" y="-24" width="76" height="12" ${ink(RED, 3)}/></g></g>
    ${[0, 1, 2, 3, 4].map((i) => `<path id="${p}-wind${i}" d="M${120 + (i % 2) * 40} ${200 + i * 50} Q${300} ${170 + i * 50} ${420} ${205 + i * 50} T${640} ${200 + i * 50}" fill="none" stroke="#f59a3c" stroke-width="7" stroke-linecap="round" stroke-dasharray="40 26" opacity="0"/>`).join("")}
    ${[0, 1, 2, 3].map((i) => `<path id="${p}-drop${i}" d="M${470 + i * 52} ${330} Q${462 + i * 52} ${346} ${470 + i * 52} ${352} Q${478 + i * 52} ${346} ${470 + i * 52} ${330}Z" fill="#7fc3ee" stroke="${INK}" stroke-width="2" opacity="0"/>`).join("")}
  </g>
  ${snowfall(L, p, t, W, H, 6)}
</svg>`;
  drawOn(L, p, t);
  // waiting: a happy snowman sways
  L.push(`      tl.to("#${p}-man", { rotation: 2, transformOrigin: "50% 100%", duration: 0.8, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, g - t.at), 1.6)} }, ${t.at});`);
  // go: the sun comes out and the air turns warm
  L.push(`      tl.to("#${p}-sun", { opacity: 1, scale: 1.35, transformOrigin: "50% 50%", duration: 1, ease: "back.out(2)" }, ${g});`);
  L.push(`      tl.to("#${p}-rays", { rotation: 360, transformOrigin: "50% 50%", duration: ${r2(life)}, ease: "none" }, ${g});`);
  L.push(`      tl.to("#${p}-warm", { opacity: 0.35, duration: 2 }, ${g});`);
  // the warm wind blows across him, gust after gust
  const gusts = Math.min(20, Math.floor(life / 1.6));
  for (let k = 0; k < gusts; k++) {
    const i = k % 5;
    L.push(`      tl.fromTo("#${p}-wind${i}", { opacity: 0, x: -120, attr: { "stroke-dashoffset": 0 } }, { opacity: 1, x: 260, attr: { "stroke-dashoffset": -140 }, duration: 1.1, ease: "power1.inOut" }, ${r2(g + 0.6 + k * 0.8)});`);
    L.push(`      tl.to("#${p}-wind${i}", { opacity: 0, duration: 0.3 }, ${r2(g + 1.45 + k * 0.8)});`);
  }
  // and he melts: squashing down into a puddle, dripping, his smile turning to an "oh no"
  L.push(`      tl.to("#${p}-mouth", { attr: { d: "M530 258 Q550 244 570 258" }, duration: 0.4 }, ${r2(g + 1)});`);
  L.push(`      tl.to("#${p}-man", { rotation: 0, scaleY: 0.3, scaleX: 1.3, transformOrigin: "50% 100%", duration: 5, ease: "power1.in" }, ${r2(g + 1.2)});`);
  L.push(`      tl.to("#${p}-hat", { y: 218, duration: 5, ease: "power1.in" }, ${r2(g + 1.2)});`);
  L.push(`      tl.to("#${p}-hat", { x: 170, y: 300, rotation: 85, duration: 0.8, ease: "power2.in" }, ${r2(g + 6.3)});`);
  L.push(`      tl.fromTo("#${p}-pool", { opacity: 1, scale: 0.2, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 5.5, ease: "power1.in" }, ${r2(g + 1.4)});`);
  [0, 1, 2, 3].forEach((i) => {
    L.push(`      tl.fromTo("#${p}-drop${i}", { opacity: 1, y: 0 }, { opacity: 0, y: 110, duration: 0.8, ease: "power2.in", repeat: 5, repeatDelay: 0.2 }, ${r2(g + 1.4 + i * 0.3)});`);
  });
  // a little ripple on the puddle now and then
  L.push(`      tl.to("#${p}-pool", { scaleX: 1.06, transformOrigin: "50% 50%", duration: 0.8, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, life - 7), 1.6)} }, ${r2(g + 7)});`);
  return { svg, lines: L.join("\n") };
}

export const XMAS_SCENES = {
  "xmas-sleigh": sleighScene,
  "xmas-rudolph-cold": rudolphScene,
  "xmas-snowman-melt": meltScene,
  ...Object.fromEntries(Object.keys(ITEMS).map((k) => [`xmas-bag-${k}`, bagScene(k)])),
  ...Object.fromEntries(["jump", "fly", "tiptoe", "freeze", "stomp"].map((k) => [`xmas-deer-${k}`, deerScene(k)])),
  ...Object.fromEntries(SNOW_PARTS.map((k) => [`xmas-snow-${k}`, snowScene(k)])),
};
