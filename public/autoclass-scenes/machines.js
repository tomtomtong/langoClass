// The hand-drawn animated scenes of 日常機械研究所 (autoclass-video/lessons/machine-lab-*.json), for the live player only
// (public/autoclass-scene-frame.html). Same contract as the other scenes: make(p, { at, go, leave }) gives { svg, lines },
// where `lines` are GSAP timeline calls on `tl`. Every motion is finite.
//
// The look is the Colorfigures one of the lesson's machines (public/figures/claw.html and the others): flat isometric
// bodies shaded in three bands (light top, mid front, dark side), a heavy ink outline, a flat blue cast shadow on warm
// paper, and a light hand-drawn wobble. Everything is drawn by 0.6 s, the still picture a held or reduced-motion frame shows.
//
// Story cards (fact, viewBox 1100 x 520):
//   ml-claw-slip      the claw grabs a plush off centre, lifts it, and it slips back onto the pile
//   ml-vend-one       the coil turns once: the front can drops, the next one stops at the edge
//   ml-fridge-warm    the back of the fridge: its coil is warm, heat rises off it
//   ml-micro-spots    a bowl of rice goes round on the plate through the waves
// Teaching cards (teach pair `stage.scene`, viewBox 800 x 600):
//   ml-claw-rails | -winch | -coil       the bridge and carriage run on rails / the winch lowers the claw / the coil closes it
//   ml-vend-coin | -coil | -sensor       a coin goes in and the credit shows / the coil pushes a can / the can breaks the beam
//   ml-fridge-comp | -cond | -evap       the compressor squeezes the gas / the coil gives heat away / the ice box takes heat in
//   ml-micro-mag | -water | -turn        the magnetron sends waves / the waves shake water / the plate turns the bowl
const INK = "#231e16";
const SHADOW = "#41538f";
const PAPER = "#f2eee4";
const PAL = {
  mustard: { l: "#f4b829", m: "#d49c1f", d: "#8a6a12" },
  tomato: { l: "#ef6a4c", m: "#cf5038", d: "#8a3020" },
  mint: { l: "#93d3b0", m: "#71b693", d: "#3f7a5e" },
  cobalt: { l: "#76a0e2", m: "#5a82c6", d: "#2f4d86" },
  blush: { l: "#f3a6bb", m: "#d8869c", d: "#9a5468" },
  metal: { l: "#eef0f0", m: "#c6ccce", d: "#8f989b" },
  dark: { l: "#6a645d", m: "#4a4540", d: "#2e2a26" },
  copper: { l: "#f0b07a", m: "#d08a52", d: "#9a5a2c" },
  glass: { l: "#e4f2f4", m: "#c4dfe4", d: "#97b9c0" },
  cream: { l: "#fbf7ea", m: "#e8e1cf", d: "#c4bba3" },
  wood: { l: "#d9a86c", m: "#bf8a4f", d: "#8e6236" },
  red: { l: "#e2483d", m: "#c23a30", d: "#86251d" },
  green: { l: "#43c25c", m: "#2f9a45", d: "#1f6a2f" },
  ice: { l: "#eef6fb", m: "#cfe3ef", d: "#9fbfd2" },
};
const HOT = "#e2483d";
const COLD = "#3e86d9";
const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;
const yoyos = (life, period) => 2 * Math.max(1, Math.floor(life / period)) - 1;
const reps = (life, period, cap = 200) => Math.max(0, Math.min(cap, Math.floor(life / period) - 1));
const CS = Math.cos(Math.PI / 6);
const SN = Math.sin(Math.PI / 6);

// An isometric view: x runs toward the lower right, y toward the lower left, z up (as in the figures), s px per unit.
function view(ox, oy, s) {
  const P = (x, y, z) => [ox + (x - y) * CS * s, oy + (x + y) * SN * s - z * s];
  const d = (pts) => "M" + pts.map((q) => { const [X, Y] = P(...q); return `${r1(X)} ${r1(Y)}`; }).join("L");
  const move = (dx, dy, dz) => ({ x: r1((dx - dy) * CS * s), y: r1((dx + dy) * SN * s - dz * s) });
  const ink = (w) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const poly = (pts, fill, w = 2) => `<path d="${d(pts)}Z" fill="${fill}" ${ink(w)}/>`;
  const line = (pts, w = 2, col = INK, extra = "") => `<path d="${d(pts)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  // a box: its top, its +x face (the front) and its +y face (the left side), the three this view sees
  const box = (x0, y0, z0, x1, y1, z1, pal, w = 2) =>
    poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], pal.d, w) +
    poly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], pal.m, w) +
    poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], pal.l, w);
  const ring = (x, y, z, r, a0 = 0, a1 = 360, n = 28) => Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return [x + r * Math.cos(a), y + r * Math.sin(a), z];
  });
  // an upright cylinder: the near half of its side (facing the viewer is between -45 and 135 degrees), and its top
  const cyl = (x, y, z0, z1, r, pal, w = 2) => {
    const lo = ring(x, y, z0, r, -45, 135), hi = ring(x, y, z1, r, 135, -45);
    return `<path d="${d([...lo, ...hi])}Z" fill="${pal.m}" ${ink(w)}/>` + `<path d="${d(ring(x, y, z1, r))}Z" fill="${pal.l}" ${ink(w)}/>`;
  };
  // a cylinder lying along x (a drum, a pipe end on): its side and the cap facing the viewer (+x)
  const cylX = (x0, x1, y, z, r, pal, w = 2) => {
    const at = (x, a) => [x, y + r * Math.cos((a * Math.PI) / 180), z + r * Math.sin((a * Math.PI) / 180)];
    const lo = Array.from({ length: 15 }, (_, i) => at(x0, 270 - i * 12.857)), hi = Array.from({ length: 15 }, (_, i) => at(x1, 90 + i * 12.857));
    const cap = Array.from({ length: 29 }, (_, i) => at(x1, i * 12.857));
    return `<path d="${d([...lo, ...hi])}Z" fill="${pal.d}" ${ink(w)}/>` + `<path d="${d(cap)}Z" fill="${pal.m}" ${ink(w)}/>`;
  };
  // a flat cast shadow: each point pushed along the light onto the floor (toward the lower left), then the outline round them
  const shadow = (pts, z0 = 0) => {
    const q = pts.map(([x, y, z]) => P(x, y + (z - z0) * 0.5, z0));
    return `<path d="M${hull(q).map(([X, Y]) => `${r1(X)} ${r1(Y)}`).join("L")}Z" fill="${SHADOW}" opacity=".9"/>`;
  };
  const boxPts = (x0, y0, z0, x1, y1, z1) => [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
  return { P, d, move, poly, line, box, cyl, cylX, ring, shadow, boxPts, s };
}
// a view fitted so the 3D points `pts` fill the screen box [l, t, r, b], centred in it
function fitView(pts, box) {
  const [l, t, r, b] = box, u = pts.map(([x, y, z]) => [(x - y) * CS, (x + y) * SN - z]);
  const xs = u.map((q) => q[0]), ys = u.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = Math.min((r - l) / (x1 - x0), (b - t) / (y1 - y0));
  return view((l + r) / 2 - ((x0 + x1) / 2) * s, (t + b) / 2 - ((y0 + y1) / 2) * s, s);
}
const cube = (x0, y0, z0, x1, y1, z1) => [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

// the paper, the wobble filter, and the frame of a scene
function frame(p, W, H, body) {
  return `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs><filter id="${p}-rough" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence id="${p}-turb" type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="1" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G"/></filter></defs>
  <rect width="${W}" height="${H}" fill="${PAPER}"/>
  <g filter="url(#${p}-rough)"><g id="${p}-all">${body}</g></g>
</svg>`;
}
// the scene fades and settles in, and its lines "boil" a little, like a hand-drawn cartoon
function intro(L, p, t) {
  const life = Math.max(1, t.leave - t.at), boils = Math.max(1, Math.round(life * 4));
  L.push(`      tl.fromTo("#${p}-all", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, ${t.at});`);
  L.push(`      tl.to("#${p}-turb", { attr: { seed: ${boils + 1} }, duration: ${r2(life)}, ease: "steps(${boils})" }, ${t.at});`);
}
// a plush ball with a face (the claw machine's prizes)
function plush(V, x, y, z, r, col, id) {
  const [X, Y] = V.P(x, y, z), R = r * V.s * 1.22;
  const ear = (sx) => `<circle cx="${r1(X + sx * R * 0.62)}" cy="${r1(Y - R * 0.7)}" r="${r1(R * 0.3)}" fill="${col}" stroke="${INK}" stroke-width="2"/>`;
  return `<g id="${id}">${ear(-1)}${ear(1)}<circle cx="${r1(X)}" cy="${r1(Y)}" r="${r1(R)}" fill="${col}" stroke="${INK}" stroke-width="2.4"/>` +
    `<circle cx="${r1(X - R * 0.3)}" cy="${r1(Y - R * 0.05)}" r="${r1(R * 0.09)}" fill="${INK}"/><circle cx="${r1(X + R * 0.34)}" cy="${r1(Y - R * 0.05)}" r="${r1(R * 0.09)}" fill="${INK}"/>` +
    `<ellipse cx="${r1(X + R * 0.03)}" cy="${r1(Y + R * 0.28)}" rx="${r1(R * 0.26)}" ry="${r1(R * 0.18)}" fill="#fbf2e4" stroke="${INK}" stroke-width="1.4"/>` +
    `<ellipse cx="${r1(X - R * 0.55)}" cy="${r1(Y + R * 0.16)}" rx="${r1(R * 0.13)}" ry="${r1(R * 0.08)}" fill="#f2849a" opacity=".6"/><ellipse cx="${r1(X + R * 0.6)}" cy="${r1(Y + R * 0.16)}" rx="${r1(R * 0.13)}" ry="${r1(R * 0.08)}" fill="#f2849a" opacity=".6"/></g>`;
}
// the claw: a hub and three fingers, drawn flat at screen point (X, Y); each finger turns about the hub
function claw(X, Y, k, id) {
  const finger = (sx, fid) => `<g id="${fid}"><path d="M${X + sx * 6} ${Y + 10} L${X + sx * 30} ${Y + 40} L${X + sx * 16} ${Y + 74}" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M${X + sx * 6} ${Y + 10} L${X + sx * 30} ${Y + 40} L${X + sx * 16} ${Y + 74}" fill="none" stroke="#b4bcbf" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  return `<g id="${id}">${finger(-1, `${id}-fl`)}${finger(1, `${id}-fr`)}<path d="M${X} ${Y + 10} L${X} ${Y + 70}" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M${X} ${Y + 10} L${X} ${Y + 70}" stroke="#d6dbdc" stroke-width="3.6" stroke-linecap="round"/>` +
    `<rect x="${X - 16}" y="${Y - 10}" width="32" height="24" rx="6" fill="#b4bcbf" stroke="${INK}" stroke-width="2.6"/>${k ? "" : ""}</g>`;
}
// wavy heat lines rising from (X, Y), fading as they go
function heatWaves(L, p, t, pts, col = "#ff7a4a", period = 1.6) {
  const life = Math.max(1, t.leave - t.go);
  return pts.map(([X, Y], i) => {
    const id = `${p}-hw${i}`;
    L.push(`      tl.fromTo("#${id}", { y: 0, opacity: 0.95 }, { y: -60, opacity: 0, duration: ${period}, ease: "sine.out", repeat: ${reps(life, period, 60)} }, ${r2(t.go + (i * period) / pts.length)});`);
    return `<path id="${id}" d="M${X} ${Y} q10 -12 0 -24 q-10 -12 0 -24" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" opacity="0"/>`;
  }).join("");
}
// a refrigerant pipe with moving dashes in it
function flowPipe(L, p, t, id, path, col, w = 10, speed = 60) {
  const life = Math.max(1, t.leave - t.go);
  L.push(`      tl.fromTo("#${id}", { attr: { "stroke-dashoffset": 0 } }, { attr: { "stroke-dashoffset": ${-Math.round(speed * life)} }, duration: ${r2(life)}, ease: "none" }, ${t.go});`);
  return `<path d="${path}" fill="none" stroke="${INK}" stroke-width="${w + 4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path id="${id}" d="${path}" fill="none" stroke="#ffffff" stroke-width="${r1(w * 0.4)}" stroke-dasharray="6 18" stroke-dashoffset="0" stroke-linecap="round" opacity=".9"/>`;
}
// a helix along x: a spiral coil (the vending machine's), split into its far and near halves
function helix(V, x0, x1, y, z, r, pitch) {
  const turns = (x1 - x0) / pitch, n = Math.ceil(turns * 24), far = [], near = [];
  let cur = null, curNear = null;
  for (let i = 0; i <= n; i++) {
    const k = i / n, a = k * turns * 2 * Math.PI, q = [x0 + k * (x1 - x0), y + r * Math.cos(a), z + r * Math.sin(a)];
    const isNear = Math.cos(a) + Math.sin(a) > 0;
    if (isNear !== curNear) { if (cur) (curNear ? near : far).push(cur.concat([q])); cur = [q]; curNear = isNear; } else cur.push(q);
  }
  if (cur) (curNear ? near : far).push(cur);
  const draw = (runs, w) => runs.filter((r) => r.length > 1).map((run) => `<path d="${V.d(run)}" fill="none" stroke="${INK}" stroke-width="${w + 3}" stroke-linecap="round"/><path d="${V.d(run)}" fill="none" stroke="#eef0f0" stroke-width="${w}" stroke-linecap="round"/>`).join("");
  return { far: draw(far, 3), near: draw(near, 3.4) };
}
// a can standing up
const can = (V, x, y, z, pal, r = 4, h = 13) => V.cyl(x, y, z, z + h, r, pal, 2) + V.cyl(x, y, z + h, z + h + 0.8, r * 0.8, PAL.metal, 1.6) +
  `<path d="${V.d(V.ring(x, y, z + h * 0.55, r + 0.05, -45, 135))}" fill="none" stroke="#fbf7ea" stroke-width="${r1(h * 0.16 * V.s)}" opacity=".45"/>`;

/* ======================= lesson 1: the claw machine ======================= */
function clawSlip(p, t) {
  const W = 1100, H = 520, V = fitView([...cube(0, 0, 0, 70, 80, 70), [0, 80 + 35, 0]], [420, 24, 1010, 500]), L = [];
  // the glass box's floor and back walls, a pile of plush, the gantry bar the claw hangs from
  const floor = V.poly([[0, 0, 0], [70, 0, 0], [70, 80, 0], [0, 80, 0]], "#f6d3dc", 2.4);
  const walls = V.poly([[0, 0, 0], [0, 80, 0], [0, 80, 70], [0, 0, 70]], "#fbe4ea", 2.4) + V.poly([[0, 0, 0], [70, 0, 0], [70, 0, 70], [0, 0, 70]], "#f3c6d3", 2.4);
  const chute = V.box(48, 4, 0, 68, 24, 16, PAL.glass, 2);
  const bar = V.box(28, 0, 62, 34, 80, 66, PAL.dark, 2);
  const pile = [[18, 22, 7, "#c98a52"], [18, 40, 7, "#f6f1e8"], [34, 30, 7, "#7cc46a"], [18, 58, 7, "#f6d04a"], [36, 50, 7, "#3e86d9"], [34, 66, 7, "#f3a6bb"]];
  const toy = plush(V, 26, 44, 14, 7, "#f08a2b", `${p}-toy`);
  const [hx, hy] = V.P(31, 46, 60);
  const string = `<line id="${p}-str" x1="${r1(hx)}" y1="${r1(hy)}" x2="${r1(hx)}" y2="${r1(hy + 40)}" stroke="${INK}" stroke-width="3"/>`;
  const cl = claw(hx, hy + 40, 0, `${p}-claw`);
  const body = V.shadow(V.boxPts(0, 0, 0, 70, 80, 2)) + walls + floor + chute + pile.map(([x, y, r, c], i) => plush(V, x, y, r, r, c, `${p}-pl${i}`)).join("") + toy + bar + string + cl;
  const svg = frame(p, W, H, body);
  intro(L, p, t);
  // drop, close, lift, wobble, slip, fall back, the claw comes up empty; twice
  const [, ty] = V.P(26, 44, 14), down = Math.round(ty - (hy + 40) - 70);
  const cyc = 6.2, n = Math.max(1, Math.min(3, Math.floor((t.leave - t.go) / cyc)));
  for (let i = 0; i < n; i++) {
    const g = t.go + i * cyc;
    L.push(`      tl.to("#${p}-claw", { y: ${down}, duration: 1.1, ease: "power1.inOut" }, ${r2(g)});`);
    L.push(`      tl.to("#${p}-str", { attr: { y2: ${r1(hy + 40 + down)} }, duration: 1.1, ease: "power1.inOut" }, ${r2(g)});`);
    L.push(`      tl.to("#${p}-claw-fl", { rotation: 14, svgOrigin: "${r1(hx)} ${r1(hy + 50)}", duration: 0.4 }, ${r2(g + 1.2)});`);
    L.push(`      tl.to("#${p}-claw-fr", { rotation: -14, svgOrigin: "${r1(hx)} ${r1(hy + 50)}", duration: 0.4 }, ${r2(g + 1.2)});`);
    L.push(`      tl.to(["#${p}-claw", "#${p}-toy"], { y: "-=90", duration: 1.2, ease: "power1.inOut" }, ${r2(g + 1.7)});`);
    L.push(`      tl.to("#${p}-str", { attr: { y2: ${r1(hy + 40 + down - 90)} }, duration: 1.2, ease: "power1.inOut" }, ${r2(g + 1.7)});`);
    L.push(`      tl.to("#${p}-toy", { x: 8, rotation: 12, svgOrigin: "${r1(V.P(26, 44, 14)[0])} ${r1(ty)}", duration: 0.15, yoyo: true, repeat: 5 }, ${r2(g + 2.9)});`);
    L.push(`      tl.to("#${p}-toy", { y: 0, x: 0, rotation: 0, duration: 0.55, ease: "bounce.out" }, ${r2(g + 3.8)});`);
    L.push(`      tl.to(["#${p}-claw-fl", "#${p}-claw-fr"], { rotation: 0, duration: 0.3 }, ${r2(g + 3.8)});`);
    L.push(`      tl.to("#${p}-claw", { y: 0, duration: 1, ease: "power1.inOut" }, ${r2(g + 4.6)});`);
    L.push(`      tl.to("#${p}-str", { attr: { y2: ${r1(hy + 40)} }, duration: 1, ease: "power1.inOut" }, ${r2(g + 4.6)});`);
  }
  return { svg, lines: L.join("\n") };
}
function clawRails(p, t) {
  const W = 800, H = 600, V = fitView([...cube(0, -2, 0, 104, 72, 48), [94, 40, 30]], [40, 60, 760, 560]), L = [];
  const posts = [[0, 0], [66, 0], [0, 66], [66, 66]].map(([x, y]) => V.box(x, y, 0, x + 4, y + 4, 40, PAL.metal, 1.6)).join("");
  const rails = V.box(0, 0, 40, 70, 5, 44, PAL.metal) + V.box(0, 65, 40, 70, 70, 44, PAL.metal);
  const bridge = `<g id="${p}-bridge">${V.box(24, -2, 44, 32, 72, 48, PAL.dark)}<g id="${p}-cart">${V.box(22, 28, 36, 34, 42, 44, PAL.blush)}${V.line([[28, 35, 36], [28, 35, 22]], 3)}${V.cyl(28, 35, 18, 22, 3, PAL.metal)}</g></g>`;
  // the joystick on the control ledge at the front
  const ledge = V.box(84, 20, 0, 104, 60, 8, PAL.blush);
  const [jx, jy] = V.P(94, 40, 8);
  const stick = `<g id="${p}-stick"><path d="M${r1(jx)} ${r1(jy)} L${r1(jx)} ${r1(jy - 52)}" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M${r1(jx)} ${r1(jy)} L${r1(jx)} ${r1(jy - 52)}" stroke="#c6ccce" stroke-width="4" stroke-linecap="round"/><circle cx="${r1(jx)}" cy="${r1(jy - 58)}" r="15" fill="#e2483d" stroke="${INK}" stroke-width="2.6"/><circle cx="${r1(jx + 5)}" cy="${r1(jy - 63)}" r="4.5" fill="#fff" opacity=".6"/></g>`;
  const arrowX = V.line([[10, 78, 40], [60, 78, 40]], 4, "#f08a2b", `marker-end="url(#${p}-ah)"`);
  const body = `<defs><marker id="${p}-ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#f08a2b"/></marker></defs>` +
    V.shadow(V.boxPts(0, 0, 0, 70, 70, 1)) + V.poly([[0, 0, 0], [70, 0, 0], [70, 70, 0], [0, 70, 0]], "#f6d3dc", 2.2) + posts + rails + bridge + `<g id="${p}-arw">${arrowX}</g>` + V.shadow(V.boxPts(84, 20, 0, 104, 60, 8)) + ledge + stick;
  const svg = frame(p, W, H, body);
  intro(L, p, t);
  const fx = V.move(26, 0, 0), fy = V.move(0, 22, 0), cyc = 6, n = Math.max(1, Math.min(4, Math.floor((t.leave - t.go) / cyc)));
  for (let i = 0; i < n; i++) {
    const g = t.go + i * cyc;
    // push forward: the bridge runs along the rails; push left: the carriage runs along the bridge
    L.push(`      tl.to("#${p}-stick", { rotation: 16, svgOrigin: "${r1(jx)} ${r1(jy)}", duration: 0.3 }, ${r2(g)});`);
    L.push(`      tl.to("#${p}-bridge", { x: ${fx.x}, y: ${fx.y}, duration: 1.4, ease: "power1.inOut" }, ${r2(g + 0.2)});`);
    L.push(`      tl.to("#${p}-stick", { rotation: -16, duration: 0.3 }, ${r2(g + 1.8)});`);
    L.push(`      tl.to("#${p}-cart", { x: ${fy.x}, y: ${fy.y}, duration: 1.2, ease: "power1.inOut" }, ${r2(g + 2)});`);
    L.push(`      tl.to("#${p}-stick", { rotation: 0, duration: 0.3 }, ${r2(g + 3.3)});`);
    L.push(`      tl.to(["#${p}-bridge", "#${p}-cart"], { x: 0, y: 0, duration: 1.4, ease: "power1.inOut" }, ${r2(g + 4)});`);
  }
  L.push(`      tl.fromTo("#${p}-arw", { opacity: 0.2 }, { opacity: 1, duration: 0.6, yoyo: true, repeat: ${yoyos(t.leave - t.go, 1.2)} }, ${t.go});`);
  return { svg, lines: L.join("\n") };
}
function clawWinch(p, t) {
  const W = 800, H = 600, V = fitView([...cube(-10, -10, 0, 70, 60, 80)], [80, 40, 720, 560]), L = [];
  const cart = V.box(0, 0, 70, 30, 30, 80, PAL.blush);
  const drum = V.cylX(30, 38, 15, 75, 6, PAL.copper, 2.4);
  const [dx, dy] = V.P(38, 15, 75);
  const spokes = `<g id="${p}-spk">${[0, 60, 120].map((a) => `<line x1="${r1(dx - 12 * Math.cos((a * Math.PI) / 180))}" y1="${r1(dy - 12 * Math.sin((a * Math.PI) / 180))}" x2="${r1(dx + 12 * Math.cos((a * Math.PI) / 180))}" y2="${r1(dy + 12 * Math.sin((a * Math.PI) / 180))}" stroke="${INK}" stroke-width="2.4"/>`).join("")}</g>`;
  const motor = V.cylX(38, 48, 15, 75, 5, PAL.dark, 2.2);
  const [sx, sy] = V.P(34, 15, 69);
  const string = `<line id="${p}-str" x1="${r1(sx)}" y1="${r1(sy)}" x2="${r1(sx)}" y2="${r1(sy + 70)}" stroke="${INK}" stroke-width="3"/>`;
  const cl = claw(sx, sy + 70, 0, `${p}-claw`);
  const toy = plush(V, 46, 30, 6, 6, "#7cc46a", `${p}-toy`);
  const body = V.shadow(V.boxPts(0, 0, 70, 30, 30, 80), 0) + V.poly([[-10, -10, 0], [70, -10, 0], [70, 60, 0], [-10, 60, 0]], "#f6d3dc", 2.2) + toy + cart + drum + spokes + motor + string + cl;
  const svg = frame(p, W, H, body);
  intro(L, p, t);
  const cyc = 4.4, n = Math.max(1, Math.min(5, Math.floor((t.leave - t.go) / cyc)));
  for (let i = 0; i < n; i++) {
    const g = t.go + i * cyc;
    // the drum unwinds: the claw goes down on its string; it winds back: up again
    L.push(`      tl.to("#${p}-spk", { rotation: 360, svgOrigin: "${r1(dx)} ${r1(dy)}", duration: 1.6, ease: "none" }, ${r2(g)});`);
    L.push(`      tl.to("#${p}-claw", { y: 150, duration: 1.6, ease: "power1.inOut" }, ${r2(g)});`);
    L.push(`      tl.to("#${p}-str", { attr: { y2: ${r1(sy + 220)} }, duration: 1.6, ease: "power1.inOut" }, ${r2(g)});`);
    L.push(`      tl.to("#${p}-spk", { rotation: 0, duration: 1.6, ease: "none" }, ${r2(g + 2.2)});`);
    L.push(`      tl.to("#${p}-claw", { y: 0, duration: 1.6, ease: "power1.inOut" }, ${r2(g + 2.2)});`);
    L.push(`      tl.to("#${p}-str", { attr: { y2: ${r1(sy + 70)} }, duration: 1.6, ease: "power1.inOut" }, ${r2(g + 2.2)});`);
  }
  return { svg, lines: L.join("\n") };
}
function clawCoil(p, t) {
  const W = 800, H = 600, L = [];
  const X = 400, Y = 150;
  // a big cutaway of the claw's hub: the copper coil, the plunger in it, the fingers hung on pins
  const fing = (sx, id) => `<g id="${id}"><path d="M${X + sx * 30} ${Y + 120} L${X + sx * 120} ${Y + 230} L${X + sx * 70} ${Y + 380}" fill="none" stroke="${INK}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/><path d="M${X + sx * 30} ${Y + 120} L${X + sx * 120} ${Y + 230} L${X + sx * 70} ${Y + 380}" fill="none" stroke="#b4bcbf" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${X + sx * 30}" cy="${Y + 120}" r="9" fill="#eef0f0" stroke="${INK}" stroke-width="3"/></g>`;
  const coil = Array.from({ length: 7 }, (_, i) => `<line x1="${X - 58}" y1="${Y + 20 + i * 11}" x2="${X + 58}" y2="${Y + 20 + i * 11}" stroke="#9a5a2c" stroke-width="4"/>`).join("");
  const body = `<rect x="${X - 80}" y="${Y - 10}" width="160" height="110" rx="16" fill="#c6ccce" stroke="${INK}" stroke-width="4"/>` +
    `<rect id="${p}-coil" x="${X - 62}" y="${Y + 10}" width="124" height="78" rx="8" fill="#d08a52" stroke="${INK}" stroke-width="3"/>${coil}` +
    `<g id="${p}-plg"><rect x="${X - 16}" y="${Y + 4}" width="32" height="110" rx="6" fill="#55504a" stroke="${INK}" stroke-width="3"/></g>` +
    fing(-1, `${p}-fl`) + fing(1, `${p}-fr`) +
    `<g id="${p}-zap" opacity="0"><path d="M${X - 130} ${Y + 10} l20 22 l-14 6 l22 26" fill="none" stroke="#f4b829" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M${X + 130} ${Y + 10} l-20 22 l14 6 l-22 26" fill="none" stroke="#f4b829" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>` +
    `<line x1="${X}" y1="${Y - 10}" x2="${X}" y2="${Y - 150}" stroke="${INK}" stroke-width="5"/>` +
    `<g id="${p}-ball"><circle cx="${X}" cy="${Y + 330}" r="58" fill="#f3a6bb" stroke="${INK}" stroke-width="4"/><circle cx="${X - 18}" cy="${Y + 322}" r="6" fill="${INK}"/><circle cx="${X + 20}" cy="${Y + 322}" r="6" fill="${INK}"/><ellipse cx="${X + 1}" cy="${Y + 345}" rx="14" ry="9" fill="#fbf2e4" stroke="${INK}" stroke-width="2"/></g>`;
  const svg = frame(p, W, H, body);
  intro(L, p, t);
  const cyc = 3.6, n = Math.max(1, Math.min(6, Math.floor((t.leave - t.go) / cyc)));
  for (let i = 0; i < n; i++) {
    const g = t.go + i * cyc;
    // current on: the coil glows, the plunger is pulled up, the fingers close round the ball; current off: they open
    L.push(`      tl.to("#${p}-coil", { attr: { fill: "#ff8a3a" }, duration: 0.25 }, ${r2(g)});`);
    L.push(`      tl.to("#${p}-zap", { opacity: 1, duration: 0.2 }, ${r2(g)});`);
    L.push(`      tl.to("#${p}-plg", { y: -26, duration: 0.35, ease: "power2.out" }, ${r2(g + 0.1)});`);
    L.push(`      tl.to("#${p}-fl", { rotation: 16, svgOrigin: "${X - 30} ${Y + 120}", duration: 0.45, ease: "power2.out" }, ${r2(g + 0.15)});`);
    L.push(`      tl.to("#${p}-fr", { rotation: -16, svgOrigin: "${X + 30} ${Y + 120}", duration: 0.45, ease: "power2.out" }, ${r2(g + 0.15)});`);
    L.push(`      tl.to(["#${p}-coil"], { attr: { fill: "#d08a52" }, duration: 0.3 }, ${r2(g + 2.2)});`);
    L.push(`      tl.to("#${p}-zap", { opacity: 0, duration: 0.2 }, ${r2(g + 2.2)});`);
    L.push(`      tl.to(["#${p}-plg", "#${p}-fl", "#${p}-fr"], { y: 0, rotation: 0, duration: 0.45 }, ${r2(g + 2.3)});`);
  }
  return { svg, lines: L.join("\n") };
}

/* ======================= lesson 2: the vending machine ======================= */
function vendOne(p, t) {
  const W = 1100, H = 520, V = fitView(cube(-12, -6, 0, 84, 30, 50), [420, 30, 1010, 490]), L = [], pitch = 12;
  const shelf = V.box(0, 0, 26, 62, 22, 28, PAL.metal);
  const motor = V.box(-10, 4, 28, 0, 18, 40, PAL.dark);
  const hx = helix(V, 2, 60, 11, 34, 6, pitch);
  const cans = [0, 1, 2, 3].map((i) => `<g id="${p}-c${i}">${can(V, 8 + i * pitch, 11, 28, [PAL.red, PAL.mustard, PAL.mint, PAL.cobalt][i])}</g>`).join("");
  const bin = V.box(58, -4, 0, 82, 28, 8, PAL.dark);
  const spin = `<path id="${p}-spin" d="${V.d(Array.from({ length: 121 }, (_, i) => { const k = i / 120, a = k * (58 / pitch) * 2 * Math.PI; return [2 + k * 58, 11 + 6 * Math.cos(a), 34 + 6 * Math.sin(a)]; }))}" fill="none" stroke="#f08a2b" stroke-width="3" stroke-dasharray="8 40" opacity=".9"/>`;
  const inside = V.poly([[-12, -6, 0], [84, -6, 0], [84, -6, 50], [-12, -6, 50]], "#9fbbe8", 2.4) + V.poly([[-12, -6, 0], [-12, 30, 0], [-12, 30, 50], [-12, -6, 50]], "#c2d4f2", 2.4) + V.poly([[-12, -6, 0], [84, -6, 0], [84, 30, 0], [-12, 30, 0]], "#e7eefb", 2.4);
  const body = inside + V.shadow(V.boxPts(56, -4, 0, 80, 26, 8)) + bin + motor + shelf + hx.far + cans + hx.near + spin;
  const svg = frame(p, W, H, body);
  intro(L, p, t);
  // one turn of the coil: every can moves one gap forward; the front can goes over the edge and drops into the bin
  const step = V.move(pitch, 0, 0), drop = V.move(pitch + 10, 0, -24), cyc = 4.5, n = Math.max(1, Math.min(2, Math.floor((t.leave - t.go) / cyc)));
  for (let i = 0; i < n; i++) {
    const g = t.go + i * cyc, front = 3 - i;
    L.push(`      tl.to("#${p}-spin", { attr: { "stroke-dashoffset": ${-200 * (i + 1)} }, duration: 1.6, ease: "none" }, ${r2(g)});`);
    for (let c = 0; c < front; c++) L.push(`      tl.to("#${p}-c${c}", { x: "+=${step.x}", y: "+=${step.y}", duration: 1.6, ease: "none" }, ${r2(g)});`);
    L.push(`      tl.to("#${p}-c${front}", { x: "+=${step.x}", y: "+=${step.y}", duration: 1, ease: "none" }, ${r2(g)});`);
    L.push(`      tl.to("#${p}-c${front}", { x: "+=${drop.x - step.x}", y: "+=${drop.y - step.y}", rotation: 25, duration: 0.6, ease: "power2.in" }, ${r2(g + 1)});`);
  }
  return { svg, lines: L.join("\n") };
}
function vendCoin(p, t) {
  const W = 800, H = 600, L = [];
  const panel = `<rect x="250" y="70" width="300" height="470" rx="22" fill="#5a82c6" stroke="${INK}" stroke-width="5"/>` +
    `<rect x="290" y="110" width="220" height="90" rx="12" fill="#1d2a26" stroke="${INK}" stroke-width="4"/>` +
    `<text id="${p}-d0" x="400" y="170" font-family="ui-monospace,Menlo,monospace" font-weight="800" font-size="40" fill="#8af0ae" text-anchor="middle">$0</text>` +
    `<text id="${p}-d1" x="400" y="170" font-family="ui-monospace,Menlo,monospace" font-weight="800" font-size="40" fill="#8af0ae" text-anchor="middle" opacity="0">$10</text>` +
    `<rect x="360" y="250" width="80" height="110" rx="12" fill="#eef0f0" stroke="${INK}" stroke-width="4"/><rect x="392" y="268" width="16" height="74" rx="4" fill="#26231f"/>` +
    `<rect id="${p}-acc" x="320" y="400" width="160" height="90" rx="12" fill="#b9b2a0" stroke="${INK}" stroke-width="4"/>` +
    `<g id="${p}-ok" opacity="0"><circle cx="400" cy="445" r="28" fill="#43c25c" stroke="${INK}" stroke-width="4"/><path d="M386 446 l10 10 l18 -22" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const coin = `<g id="${p}-coin"><ellipse cx="640" cy="305" rx="16" ry="44" fill="#d2ad4a" stroke="${INK}" stroke-width="4"/><ellipse cx="636" cy="305" rx="9" ry="30" fill="#f0d27a"/><text x="636" y="314" font-family="ui-monospace,Menlo,monospace" font-weight="800" font-size="22" fill="#9a7a2a" text-anchor="middle">10</text></g>`;
  const svg = frame(p, W, H, `<ellipse cx="400" cy="560" rx="200" ry="22" fill="${SHADOW}" opacity=".85"/>` + panel + coin);
  intro(L, p, t);
  const cyc = 4.4, n = Math.max(1, Math.min(4, Math.floor((t.leave - t.go) / cyc)));
  for (let i = 0; i < n; i++) {
    const g = t.go + i * cyc;
    // the coin slides into the slot; the acceptor checks it (it lights up, a tick); the credit shows $10
    L.push(`      tl.fromTo("#${p}-coin", { x: 0, opacity: 1 }, { x: -240, duration: 0.9, ease: "power2.in" }, ${r2(g)});`);
    L.push(`      tl.to("#${p}-coin", { opacity: 0, duration: 0.15 }, ${r2(g + 0.85)});`);
    L.push(`      tl.to("#${p}-acc", { attr: { fill: "#ffd46a" }, duration: 0.2, yoyo: true, repeat: 3 }, ${r2(g + 1)});`);
    L.push(`      tl.fromTo("#${p}-ok", { opacity: 0, scale: 0.4, svgOrigin: "400 445" }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2)" }, ${r2(g + 1.8)});`);
    L.push(`      tl.to("#${p}-d0", { opacity: 0, duration: 0.2 }, ${r2(g + 2)});`);
    L.push(`      tl.to("#${p}-d1", { opacity: 1, duration: 0.2 }, ${r2(g + 2)});`);
    L.push(`      tl.to(["#${p}-ok", "#${p}-d1"], { opacity: 0, duration: 0.3 }, ${r2(g + 3.8)});`);
    L.push(`      tl.to("#${p}-d0", { opacity: 1, duration: 0.3 }, ${r2(g + 3.8)});`);
  }
  return { svg, lines: L.join("\n") };
}
function vendCoil(p, t) {
  const W = 800, H = 600, V = fitView(cube(-14, 0, 30, 54, 22, 48), [50, 120, 750, 480]), L = [], pitch = 13;
  const shelf = V.box(0, 0, 30, 54, 22, 32, PAL.metal);
  const motor = `<g id="${p}-mot">${V.box(-14, 3, 32, 0, 19, 48, PAL.dark)}</g>`;
  const hx = helix(V, 1, 52, 11, 40, 7.2, pitch);
  const cans = [0, 1, 2].map((i) => `<g id="${p}-c${i}">${can(V, 8 + i * pitch, 11, 32, [PAL.mustard, PAL.red, PAL.mint][i], 5, 15)}</g>`).join("");
  const spin = `<path id="${p}-spin" d="${V.d(Array.from({ length: 121 }, (_, i) => { const k = i / 120, a = k * (51 / pitch) * 2 * Math.PI; return [1 + k * 51, 11 + 7.2 * Math.cos(a), 40 + 7.2 * Math.sin(a)]; }))}" fill="none" stroke="#f08a2b" stroke-width="4" stroke-dasharray="10 50" opacity=".95"/>`;
  const body = motor + shelf + hx.far + cans + hx.near + spin;
  const svg = frame(p, W, H, body);
  intro(L, p, t);
  const step = V.move(pitch, 0, 0), cyc = 3.4, n = Math.max(1, Math.min(6, Math.floor((t.leave - t.go) / cyc)));
  for (let i = 0; i < n; i++) {
    const g = t.go + i * cyc;
    // the motor turns the coil one turn: each can is pushed one gap forward, then they all go back (so it can repeat)
    L.push(`      tl.to("#${p}-mot", { x: 1.5, duration: 0.06, yoyo: true, repeat: 25 }, ${r2(g)});`);
    L.push(`      tl.to("#${p}-spin", { attr: { "stroke-dashoffset": ${-240 * (i + 1)} }, duration: 1.6, ease: "none" }, ${r2(g)});`);
    L.push(`      tl.to(["#${p}-c0", "#${p}-c1", "#${p}-c2"], { x: ${step.x}, y: ${step.y}, duration: 1.6, ease: "none" }, ${r2(g)});`);
    L.push(`      tl.to(["#${p}-c0", "#${p}-c1", "#${p}-c2"], { x: 0, y: 0, opacity: 1, duration: 0.01 }, ${r2(g + 3.2)});`);
    L.push(`      tl.fromTo(["#${p}-c0", "#${p}-c1", "#${p}-c2"], { opacity: 0.2 }, { opacity: 1, duration: 0.18, immediateRender: false }, ${r2(g + 3.21)});`);
  }
  return { svg, lines: L.join("\n") };
}
function vendSensor(p, t) {
  const W = 800, H = 600, L = [];
  const beam = `<line id="${p}-beam" x1="260" y1="330" x2="540" y2="330" stroke="#e2483d" stroke-width="5" stroke-dasharray="12 9"/>`;
  const eyes = `<rect x="200" y="300" width="60" height="60" rx="10" fill="#4a4540" stroke="${INK}" stroke-width="4"/><circle cx="252" cy="330" r="8" fill="#e2483d"/>` +
    `<rect x="540" y="300" width="60" height="60" rx="10" fill="#4a4540" stroke="${INK}" stroke-width="4"/><circle cx="548" cy="330" r="8" fill="#8a2a22"/>`;
  const walls = `<rect x="190" y="40" width="20" height="500" fill="#c6ccce" stroke="${INK}" stroke-width="3"/><rect x="590" y="40" width="20" height="500" fill="#c6ccce" stroke="${INK}" stroke-width="3"/>`;
  const canSvg = `<g id="${p}-can"><rect x="360" y="40" width="80" height="120" rx="10" fill="#e2483d" stroke="${INK}" stroke-width="4"/><rect x="360" y="85" width="80" height="34" fill="#fbf7ea" opacity=".6"/><ellipse cx="400" cy="42" rx="36" ry="8" fill="#eef0f0" stroke="${INK}" stroke-width="3"/></g>`;
  const led = `<circle id="${p}-led" cx="680" cy="120" r="26" fill="#2a5a36" stroke="${INK}" stroke-width="4"/><rect x="640" y="160" width="80" height="50" rx="8" fill="#2f8a4a" stroke="${INK}" stroke-width="3"/>`;
  const svg = frame(p, W, H, walls + eyes + led + `<rect x="210" y="500" width="380" height="40" fill="#4a4540" stroke="${INK}" stroke-width="3"/>` + canSvg + beam);
  intro(L, p, t);
  const cyc = 3, n = Math.max(1, Math.min(7, Math.floor((t.leave - t.go) / cyc)));
  for (let i = 0; i < n; i++) {
    const g = t.go + i * cyc;
    // the can drops through the beam; for a moment the receiver sees no light, so the board knows it came out
    L.push(`      tl.fromTo("#${p}-can", { y: -40, opacity: 1 }, { y: 340, duration: 1, ease: "power2.in" }, ${r2(g)});`);
    L.push(`      tl.to("#${p}-beam", { opacity: 0.15, duration: 0.08, yoyo: true, repeat: 5 }, ${r2(g + 0.6)});`);
    L.push(`      tl.to("#${p}-led", { attr: { fill: "#7dff9a" }, duration: 0.15 }, ${r2(g + 0.7)});`);
    L.push(`      tl.to("#${p}-led", { attr: { fill: "#2a5a36" }, duration: 0.3 }, ${r2(g + 2.3)});`);
    L.push(`      tl.to("#${p}-can", { opacity: 0, duration: 0.3 }, ${r2(g + 2.4)});`);
  }
  return { svg, lines: L.join("\n") };
}

/* ======================= lesson 3: the fridge ======================= */
// the back of a fridge as a box whose +y face (the side this view shows on the left) is the back, with the coil on it
function fridgeWarm(p, t) {
  const W = 1100, H = 520, V = fitView(cube(0, 0, 0, 46, 50 + 60, 120), [440, 24, 870, 496]), L = [];
  const D = 50, Hh = 120, Wd = 46;
  const body = V.box(0, 0, 0, Wd, D, Hh, PAL.mint, 2.6);
  const zig = [];
  for (let i = 0; i <= 9; i++) { const z = Hh - 14 - i * 10; zig.push(i % 2 ? [6, D, z] : [Wd - 6, D, z], i % 2 ? [Wd - 6, D, z] : [6, D, z]); }
  const coil = flowPipe(L, p, t, `${p}-flow`, V.d(zig.map(([x, y, z]) => [x, y + 0.6, z])), HOT, 6, 50);
  const [hx, hy] = V.P(Wd / 2, D, 70);
  const hand = `<g id="${p}-hand"><path d="M${r1(hx - 260)} ${r1(hy + 40)} q40 -40 90 -30 q30 -40 50 -10 q30 -20 40 10 q30 -10 30 20 q0 40 -50 60 q-80 20 -160 -10z" fill="#f4c7a0" stroke="${INK}" stroke-width="3"/></g>`;
  const waves = heatWaves(L, p, t, [[hx - 70, hy - 60], [hx - 30, hy - 90], [hx + 10, hy - 50], [hx - 110, hy - 20]]);
  const thermo = `<g id="${p}-th"><rect x="960" y="130" width="40" height="220" rx="20" fill="#fbf7ea" stroke="${INK}" stroke-width="4"/><circle cx="980" cy="360" r="34" fill="${HOT}" stroke="${INK}" stroke-width="4"/><rect id="${p}-merc" x="970" y="250" width="20" height="100" fill="${HOT}"/></g>`;
  void hand;
  const svg = frame(p, W, H, V.shadow(V.boxPts(0, 0, 0, Wd, D, Hh)) + body + coil + waves + thermo);
  intro(L, p, t);
  L.push(`      tl.fromTo("#${p}-merc", { attr: { y: 300, height: 50 } }, { attr: { y: 180, height: 170 }, duration: 3, ease: "power1.out" }, ${r2(t.go + 0.4)});`);
  return { svg, lines: L.join("\n") };
}
function fridgeComp(p, t) {
  const W = 800, H = 600, L = [];
  // a cutaway compressor: the shell, a cylinder with a piston; the gas dots get squeezed together and turn red
  const dots = Array.from({ length: 12 }, (_, i) => `<circle id="${p}-g${i}" cx="${330 + (i % 4) * 46}" cy="${150 + Math.floor(i / 4) * 50}" r="12" fill="${COLD}" stroke="${INK}" stroke-width="2.4"/>`).join("");
  const body = `<ellipse cx="400" cy="560" rx="210" ry="24" fill="${SHADOW}" opacity=".85"/>` +
    `<rect x="230" y="70" width="340" height="480" rx="70" fill="#2f3a44" stroke="${INK}" stroke-width="5"/>` +
    `<rect x="300" y="110" width="200" height="330" rx="8" fill="#eef0f0" stroke="${INK}" stroke-width="4"/>` + dots +
    `<g id="${p}-pst"><rect x="304" y="300" width="192" height="40" rx="6" fill="#8f989b" stroke="${INK}" stroke-width="4"/><rect x="386" y="340" width="28" height="170" fill="#c6ccce" stroke="${INK}" stroke-width="4"/></g>` +
    `<path d="M500 140 H660 V60" fill="none" stroke="${INK}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><path id="${p}-out" d="M500 140 H660 V60" fill="none" stroke="#8f989b" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M300 400 H140 V560" fill="none" stroke="${INK}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><path d="M300 400 H140 V560" fill="none" stroke="${COLD}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>`;
  const svg = frame(p, W, H, body);
  intro(L, p, t);
  const cyc = 3.2, n = Math.max(1, Math.min(6, Math.floor((t.leave - t.go) / cyc)));
  for (let i = 0; i < n; i++) {
    const g = t.go + i * cyc;
    // the piston comes up: the gas is squeezed into the top, gets hot (red) and goes out to the coil
    L.push(`      tl.to("#${p}-pst", { y: -150, duration: 1.2, ease: "power2.inOut" }, ${r2(g)});`);
    for (let k = 0; k < 12; k++) {
      const row = Math.floor(k / 4);
      L.push(`      tl.to("#${p}-g${k}", { y: ${-row * 38 + 4}, attr: { fill: "${HOT}" }, duration: 1.2, ease: "power2.inOut" }, ${r2(g)});`);
      L.push(`      tl.to("#${p}-g${k}", { y: 0, attr: { fill: "${COLD}" }, duration: 1.2, ease: "power2.inOut" }, ${r2(g + 1.7)});`);
    }
    L.push(`      tl.to("#${p}-out", { attr: { stroke: "${HOT}" }, duration: 0.4 }, ${r2(g + 0.9)});`);
    L.push(`      tl.to("#${p}-pst", { y: 0, duration: 1.2, ease: "power2.inOut" }, ${r2(g + 1.7)});`);
    L.push(`      tl.to("#${p}-out", { attr: { stroke: "#8f989b" }, duration: 0.6 }, ${r2(g + 2.4)});`);
  }
  return { svg, lines: L.join("\n") };
}
function fridgeCond(p, t) {
  const W = 800, H = 600, V = fitView(cube(0, 0, 0, 3, 60, 80), [140, 90, 600, 560]), L = [];
  const panel = V.poly([[0, 0, 0], [0, 60, 0], [0, 60, 80], [0, 0, 80]], "#3a3632", 2.6);
  const wires = Array.from({ length: 8 }, (_, i) => V.line([[0.5, 6 + i * 7, 4], [0.5, 6 + i * 7, 76]], 1.6, "#8f989b")).join("");
  const zig = [];
  for (let i = 0; i <= 7; i++) { const z = 72 - i * 9.5; zig.push(i % 2 ? [1, 4, z] : [1, 56, z], i % 2 ? [1, 56, z] : [1, 4, z]); }
  const coil = flowPipe(L, p, t, `${p}-flow`, V.d(zig), HOT, 8, 70);
  const pts = [[0, 10, 80], [0, 30, 80], [0, 50, 80], [0, 20, 60], [0, 42, 50]].map(([x, y, z]) => V.P(x + 4, y, z + 4));
  const waves = heatWaves(L, p, t, pts.map(([X, Y]) => [r1(X), r1(Y)]));
  const svg = frame(p, W, H, V.shadow([[0, 0, 0], [0, 60, 0], [0, 60, 80], [0, 0, 80], [3, 0, 0], [3, 60, 0]]) + panel + wires + coil + waves);
  intro(L, p, t);
  return { svg, lines: L.join("\n") };
}
function fridgeEvap(p, t) {
  const W = 800, H = 600, V = fitView(cube(0, 0, 0, 46, 60, 84), [90, 40, 600, 560]), L = [];
  const ice = V.box(0, 0, 60, 46, 60, 84, PAL.ice, 2.6);
  const zig = [];
  for (let i = 0; i < 4; i++) { const z = 64 + i * 5; zig.push(...(i % 2 ? [[46.4, 56, z], [46.4, 4, z]] : [[46.4, 4, z], [46.4, 56, z]])); }
  const coil = flowPipe(L, p, t, `${p}-flow`, V.d(zig), COLD, 5, 50);
  const pot = V.cyl(26, 30, 0, 16, 12, PAL.red, 2.6) + V.cyl(26, 30, 16, 17.5, 12.6, PAL.red, 2.2);
  const shelfS = V.poly([[0, 0, 0], [46, 0, 0], [46, 60, 0], [0, 60, 0]], "#cfe9f0", 2.2);
  // heat (red arrows) rises from the warm soup into the ice box
  const life = Math.max(1, t.leave - t.go);
  const arrows = [0, 1, 2].map((i) => {
    const [X, Y] = V.P(26, 22 + i * 8, 22), id = `${p}-ar${i}`;
    L.push(`      tl.fromTo("#${id}", { y: 0, opacity: 1 }, { y: -120, opacity: 0, duration: 1.8, ease: "sine.in", repeat: ${reps(life, 1.8, 40)} }, ${r2(t.go + i * 0.6)});`);
    return `<path id="${id}" d="M${r1(X)} ${r1(Y)} q12 -14 0 -28 q-12 -14 0 -28 l-8 6 m8 -6 l8 6" fill="none" stroke="${HOT}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity="0"/>`;
  }).join("");
  const thermo = `<rect x="660" y="150" width="34" height="200" rx="17" fill="#fbf7ea" stroke="${INK}" stroke-width="4"/><circle cx="677" cy="360" r="28" fill="${COLD}" stroke="${INK}" stroke-width="4"/><rect id="${p}-merc" x="669" y="190" width="16" height="160" fill="${HOT}"/>`;
  const svg = frame(p, W, H, V.shadow(V.boxPts(0, 0, 0, 46, 60, 2)) + shelfS + pot + arrows + ice + coil + thermo);
  intro(L, p, t);
  L.push(`      tl.to("#${p}-merc", { attr: { y: 300, height: 50, fill: "${COLD}" }, duration: ${r2(Math.min(8, life * 0.8))}, ease: "power1.inOut" }, ${t.go});`);
  return { svg, lines: L.join("\n") };
}

/* ======================= lesson 4: the microwave ======================= */
function microSpots(p, t) {
  const W = 1100, H = 520, V = fitView(cube(0, 0, 0, 50, 50, 26), [440, 30, 1010, 500]), L = [];
  const floor = V.poly([[0, 0, 0], [0, 50, 0], [0, 50, 26], [0, 0, 26]], "#f7e7b8", 2.4) + V.poly([[0, 0, 0], [50, 0, 0], [50, 0, 26], [0, 0, 26]], "#efd58e", 2.4) + V.poly([[0, 0, 0], [50, 0, 0], [50, 50, 0], [0, 50, 0]], "#f1e0ad", 2.4);
  const plate = `<path d="${V.d(V.ring(25, 25, 1, 20))}Z" fill="#e8f4f6" stroke="${INK}" stroke-width="2.4" opacity=".95"/>`;
  const [bx, by] = V.P(25, 25, 1);
  const bk = r2(V.s / 4.5), bowl = (id) => `<g id="${id}"><g transform="translate(${r1(bx)} ${r1(by)}) scale(${bk}) translate(${r1(-bx)} ${r1(-by)})"><ellipse cx="${r1(bx)}" cy="${r1(by - 6)}" rx="44" ry="24" fill="#fbfaf3" stroke="${INK}" stroke-width="3"/><path d="M${r1(bx - 44)} ${r1(by - 6)} q44 58 88 0" fill="#e3e0d2" stroke="${INK}" stroke-width="3"/><ellipse cx="${r1(bx)}" cy="${r1(by - 8)}" rx="36" ry="18" fill="#f6f1e2"/><path d="M${r1(bx - 40)} ${r1(by + 6)} q40 34 80 0" fill="none" stroke="#3e86d9" stroke-width="3"/></g></g>`;
  const waves = [0, 1, 2, 3].map((i) => `<path id="${p}-w${i}" d="M${420 + i * 20} ${120 + i * 70} q20 -18 40 0 t40 0 t40 0 t40 0" fill="none" stroke="#f08a2b" stroke-width="5" stroke-linecap="round" opacity="0"/>`).join("");
  const steam = [0, 1, 2].map((i) => `<path id="${p}-st${i}" d="M${r1(bx - 20 + i * 20)} ${r1(by - 40)} q10 -14 0 -28 q-10 -14 0 -28" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0"/>`).join("");
  const svg = frame(p, W, H, floor + plate + bowl(`${p}-bowl`) + steam + waves);
  intro(L, p, t);
  const life = Math.max(1, t.leave - t.go);
  // the bowl goes round on the plate (an ellipse on screen), the waves sweep across, the rice steams more and more
  const kf = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 2 * Math.PI; const [X, Y] = V.P(25 + 7 * Math.cos(a), 25 + 7 * Math.sin(a), 1); return `{ x: ${r1(X - bx)}, y: ${r1(Y - by)} }`; }).join(", ");
  L.push(`      tl.to("#${p}-bowl", { keyframes: [${kf}], duration: 4, ease: "none", repeat: ${reps(life, 4, 30)} }, ${t.go});`);
  for (let i = 0; i < 4; i++) L.push(`      tl.fromTo("#${p}-w${i}", { x: -120, opacity: 0.9 }, { x: 420, opacity: 0, duration: 2.2, ease: "none", repeat: ${reps(life, 2.2, 40)} }, ${r2(t.go + i * 0.5)});`);
  for (let i = 0; i < 3; i++) L.push(`      tl.fromTo("#${p}-st${i}", { y: 0, opacity: 0 }, { y: -50, opacity: 0.9, duration: 1.4, ease: "sine.out", repeat: ${reps(life - 2, 1.4, 40)} }, ${r2(t.go + 2 + i * 0.45)});`);
  return { svg, lines: L.join("\n") };
}
function microMag(p, t) {
  const W = 800, H = 600, L = [];
  const fins = Array.from({ length: 7 }, (_, i) => `<rect x="110" y="${150 + i * 26}" width="200" height="12" rx="3" fill="#c6ccce" stroke="${INK}" stroke-width="2.4"/>`).join("");
  const body = `<ellipse cx="400" cy="540" rx="320" ry="24" fill="${SHADOW}" opacity=".85"/>` +
    `<rect id="${p}-mag" x="140" y="130" width="140" height="200" rx="14" fill="#b9b2a0" stroke="${INK}" stroke-width="4"/>` + fins +
    `<rect x="190" y="90" width="40" height="44" rx="8" fill="#d08a52" stroke="${INK}" stroke-width="4"/>` +
    `<path d="M200 70 H600 V300" fill="none" stroke="${INK}" stroke-width="80" stroke-linejoin="round"/><path d="M200 70 H600 V300" fill="none" stroke="#e3e7e8" stroke-width="70" stroke-linejoin="round"/>` +
    `<rect x="480" y="300" width="260" height="220" rx="10" fill="#fff4cf" stroke="${INK}" stroke-width="4"/>` +
    `<ellipse cx="610" cy="470" rx="100" ry="24" fill="#e8f4f6" stroke="${INK}" stroke-width="3"/>` +
    `<path id="${p}-wv" d="M210 70 q12 -16 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 V300" fill="none" stroke="#f08a2b" stroke-width="7" stroke-dasharray="40 30" stroke-linecap="round"/>` +
    [0, 1, 2].map((i) => `<path id="${p}-in${i}" d="M520 ${350 + i * 40} q14 -14 28 0 t28 0 t28 0 t28 0 t28 0 t28 0" fill="none" stroke="#f08a2b" stroke-width="5" stroke-linecap="round" opacity="0"/>`).join("");
  const svg = frame(p, W, H, body);
  intro(L, p, t);
  const life = Math.max(1, t.leave - t.go);
  L.push(`      tl.to("#${p}-mag", { attr: { fill: "#ff9a3a" }, duration: 0.4 }, ${t.go});`);
  L.push(`      tl.fromTo("#${p}-wv", { attr: { "stroke-dashoffset": 0 } }, { attr: { "stroke-dashoffset": ${-Math.round(140 * life)} }, duration: ${r2(life)}, ease: "none" }, ${t.go});`);
  for (let i = 0; i < 3; i++) L.push(`      tl.fromTo("#${p}-in${i}", { x: -20, opacity: 0 }, { x: 60, opacity: 1, duration: 0.9, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life, 1.8)} }, ${r2(t.go + 0.6 + i * 0.3)});`);
  return { svg, lines: L.join("\n") };
}
function microWater(p, t) {
  const W = 800, H = 600, L = [];
  // water molecules (one red oxygen, two white hydrogens): the waves flip them back and forth, they jostle and warm up
  const mols = [[200, 180], [400, 140], [600, 200], [260, 380], [470, 340], [640, 420], [360, 500]].map(([x, y], i) =>
    `<g id="${p}-m${i}"><circle cx="${x - 30}" cy="${y + 22}" r="17" fill="#ffffff" stroke="${INK}" stroke-width="3"/><circle cx="${x + 30}" cy="${y + 22}" r="17" fill="#ffffff" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="30" fill="${HOT}" stroke="${INK}" stroke-width="3.4"/></g>`).join("");
  const glow = `<rect id="${p}-glow" width="800" height="600" fill="#ffb347" opacity="0"/>`;
  const wave = `<path id="${p}-wave" d="M-200 300 q50 -60 100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0" fill="none" stroke="#f08a2b" stroke-width="6" opacity=".55"/>`;
  const svg = frame(p, W, H, glow + wave + mols);
  intro(L, p, t);
  const life = Math.max(1, t.leave - t.go);
  L.push(`      tl.fromTo("#${p}-wave", { x: 0 }, { x: -200, duration: 1, ease: "none", repeat: ${reps(life, 1, 120)} }, ${t.go});`);
  [[200, 180], [400, 140], [600, 200], [260, 380], [470, 340], [640, 420], [360, 500]].forEach(([x, y], i) => {
    L.push(`      tl.to("#${p}-m${i}", { rotation: ${i % 2 ? 40 : -40}, svgOrigin: "${x} ${y + 8}", duration: 0.25, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life, 0.5)} }, ${r2(t.go + i * 0.05)});`);
    L.push(`      tl.to("#${p}-m${i}", { x: ${i % 3 ? 8 : -8}, y: ${i % 2 ? -6 : 6}, duration: 0.18, yoyo: true, repeat: ${yoyos(life, 0.36)} }, ${r2(t.go + 0.5)});`);
  });
  L.push(`      tl.to("#${p}-glow", { opacity: 0.28, duration: ${r2(Math.min(6, life))} }, ${t.go});`);
  return { svg, lines: L.join("\n") };
}
function microTurn(p, t) {
  const W = 800, H = 600, V = fitView(cube(1, 1, 0, 49, 49, 1), [60, 140, 740, 560]), L = [];
  const plate = `<path d="${V.d(V.ring(25, 25, 0, 24))}Z" fill="#e8f4f6" stroke="${INK}" stroke-width="3"/>`;
  // hot spots (orange) and cold spots (blue) stay where they are; the turning plate carries the rice through them
  const spots = [[13, 18, "#ff9a3a"], [35, 30, "#ff9a3a"], [25, 40, "#7fc6ee"], [30, 12, "#7fc6ee"]].map(([x, y, c], i) => `<path id="${p}-sp${i}" d="${V.d(V.ring(x, y, 0.1, 6))}Z" fill="${c}" opacity=".55"/>`).join("");
  const [cx, cy] = V.P(25, 25, 0), [rx] = V.P(39, 25, 0);
  const rk = r2(V.s / 3.6), rice = `<g id="${p}-rice"><g transform="translate(${r1(rx)} ${r1(V.P(39, 25, 0)[1])}) scale(${rk}) translate(${r1(-rx)} ${r1(-V.P(39, 25, 0)[1])})"><ellipse cx="${r1(rx)}" cy="${r1(V.P(39, 25, 0)[1] - 8)}" rx="34" ry="19" fill="#fbfaf3" stroke="${INK}" stroke-width="3"/><ellipse id="${p}-fill" cx="${r1(rx)}" cy="${r1(V.P(39, 25, 0)[1] - 10)}" rx="27" ry="13" fill="#bfe3f7"/></g></g>`;
  const rim = `<path d="${V.d(V.ring(25, 25, -1.6, 24, -45, 135))}L${V.d(V.ring(25, 25, 0, 24, 135, -45)).slice(1)}Z" fill="#b9d3d8" stroke="${INK}" stroke-width="3"/>`;
  const svg = frame(p, W, H, `<ellipse cx="${r1(cx - 40)}" cy="${r1(cy + 60)}" rx="${r1(24 * V.s * 0.95)}" ry="${r1(24 * V.s * 0.5)}" fill="${SHADOW}" opacity=".85"/>` + rim + plate + spots + rice);
  intro(L, p, t);
  const life = Math.max(1, t.leave - t.go);
  const kf = Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * 2 * Math.PI; const [X, Y] = V.P(25 + 14 * Math.cos(a), 25 + 14 * Math.sin(a), 0); return `{ x: ${r1(X - rx)}, y: ${r1(Y - V.P(39, 25, 0)[1])} }`; }).join(", ");
  L.push(`      tl.to("#${p}-rice", { keyframes: [${kf}], duration: 5, ease: "none", repeat: ${reps(life, 5, 30)} }, ${t.go});`);
  L.push(`      tl.to("#${p}-fill", { attr: { fill: "#ffcf8a" }, duration: ${r2(Math.min(9, life * 0.8))}, ease: "power1.in" }, ${t.go});`);
  for (let i = 0; i < 4; i++) L.push(`      tl.fromTo("#${p}-sp${i}", { opacity: 0.35 }, { opacity: 0.8, duration: 0.7, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(life, 1.4)} }, ${r2(t.go + i * 0.2)});`);
  void cx; void cy;
  return { svg, lines: L.join("\n") };
}

export const MACHINE_SCENES = {
  "ml-claw-slip": clawSlip,
  "ml-claw-rails": clawRails,
  "ml-claw-winch": clawWinch,
  "ml-claw-coil": clawCoil,
  "ml-vend-one": vendOne,
  "ml-vend-coin": vendCoin,
  "ml-vend-coil": vendCoil,
  "ml-vend-sensor": vendSensor,
  "ml-fridge-warm": fridgeWarm,
  "ml-fridge-comp": fridgeComp,
  "ml-fridge-cond": fridgeCond,
  "ml-fridge-evap": fridgeEvap,
  "ml-micro-spots": microSpots,
  "ml-micro-mag": microMag,
  "ml-micro-water": microWater,
  "ml-micro-turn": microTurn,
};
