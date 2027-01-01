import { BOOK_A } from "./ai-scam.js";
// A cast member who really runs: the head of the Book A cut-out on a jointed paper body seen from the side, for the running
// trivia course (run-trivia-1.js and the lessons after it). Live player only.
//
// The legs follow a gait worked out once from a few key angles: `run` keeps one foot on the ground for 42% of each step and
// both feet off it for the other 58% (an elite sprinter at top speed: contact 0.090 s, flight 0.124 s), `walk` always has a
// foot down. The height of the hips is worked out from the feet, so a standing foot never sinks or floats.
//
// The loops are CSS animations, not GSAP: they go on while a story page waits for the narrator (the scene frame holds its
// timeline then), and stop for readers who ask for less motion.
//   runner(p, key, "dan", x, y, s, { gait, dur, at })  a moving runner, feet on the line y, `s` 1 is about 300 tall
//   runner(..., { still: 0.36 })                       one moment of the gait, for photos and film frames
//   runner(..., { hold: "head" | "back" | "side" })    the arms kept still; `wobble` degrees of tipping from side to side
//   runner(..., { costume: ({ head, arm }) => svg })   a suit over the body, drawn round the head (and arms) it is given
const { CREAM, r2 } = BOOK_A;

const THIGH = 50, SHIN = 50, SOLE = 15, TOE = 30, HEEL = 12, TORSO = 84, N = 24;
const rad = (d) => (d * Math.PI) / 180;
// Key angles by phase (0 = this foot lands, 1 = it lands again): thigh forward, knee bent, foot tipped toe-down.
const GAITS = {
  run: {
    down: 0.21, lift: 26,
    thigh: [[0, 30], [0.1, 12], [0.21, -24], [0.35, -20], [0.5, 12], [0.65, 52], [0.8, 58], [0.92, 42]],
    knee: [[0, 18], [0.1, 36], [0.21, 10], [0.35, 70], [0.5, 112], [0.65, 100], [0.8, 55], [0.92, 22]],
    foot: [[0, -6], [0.1, 0], [0.21, 42], [0.35, 70], [0.5, 60], [0.65, 24], [0.8, -4], [0.92, -12]],
    arm: 46, elbow: 88, lean: 9,
  },
  walk: {
    down: 0.62, lift: 0,
    thigh: [[0, 24], [0.15, 12], [0.3, 0], [0.5, -20], [0.6, -18], [0.75, 12], [0.88, 27]],
    knee: [[0, 4], [0.15, 14], [0.3, 6], [0.5, 8], [0.6, 36], [0.75, 60], [0.88, 24]],
    foot: [[0, -16], [0.1, 0], [0.42, 0], [0.55, 26], [0.62, 38], [0.75, 18], [0.9, -14]],
    arm: 25, elbow: 18, lean: 2,
  },
};
function curve(keys, at) {
  const f = ((at % 1) + 1) % 1;
  let i = keys.length - 1;
  while (i > 0 && keys[i][0] > f) i--;
  const [a, va] = keys[i], [b, vb] = keys[i + 1] || [1 + keys[0][0], keys[0][1]];
  const u = (f - a) / (b - a);
  return va + (vb - va) * (0.5 - Math.cos(Math.PI * u) / 2);
}
// How far below the hip the lowest point of a leg is.
function reach(g, f) {
  const a = curve(g.thigh, f), k = curve(g.knee, f), t = rad(curve(g.foot, f));
  const y = THIGH * Math.cos(rad(a)) + SHIN * Math.cos(rad(a - k));
  return y + Math.max(SOLE * Math.cos(t) + TOE * Math.sin(t), SOLE * Math.cos(t) - HEEL * Math.sin(t));
}
// Every joint at phase f of the gait; `air` is how high the lowest foot is.
export function jointsAt(gait, f) {
  const g = GAITS[gait], leg = (q) => { const a = curve(g.thigh, q), k = curve(g.knee, q); return [-a, k, curve(g.foot, q) + a - k]; };
  const half = ((f % 0.5) + 0.5) % 0.5, low = Math.max(reach(g, f), reach(g, f + 0.5));
  let hip = low;
  if (g.lift && half > g.down) {
    const u = (half - g.down) / (0.5 - g.down), up = reach(g, g.down), land = reach(g, 0);
    hip = Math.max(low + 0.5, up + (land - up) * u + g.lift * 4 * u * (1 - u));
  }
  const swing = g.arm * Math.sin(2 * Math.PI * (f + 0.02)), bend = (v) => g.elbow + v * 0.28;
  return { hip, air: hip - low, l: leg(f), r: leg(f + 0.5), al: [-swing, -bend(swing)], ar: [swing, -bend(-swing)] };
}

// ---- The cast: the head is cut from the real picture (units: the picture is 680 tall), the body is drawn ------------------------
const ART = "/assets/autoclass/ai-scam";
const CAST = {
  ryan: { img: "kid-ryan", ar: 345 / 620, cx: 182, hw: 184, chin: 322, top: "#d23a2c", cuff: "#2c4f8f", skin: "#f0a05f", leg: "#25262c", shin: "#25262c", shoe: "#8a4a2b", trim: "#4fd6c4" },
  dan: { strip: "dan-run", cell: 3, img: "", ar: 1, cx: 342, hw: 150, chin: 288, top: "#c9c653", cuff: "#1d4f52", skin: "#f7cdb4", leg: "#1f5f5b", shin: "#1f5f5b", shoe: "#9a5a28", bib: "#1f5f5b" },
  jessica: { img: "kid-jessica", ar: 315 / 620, cx: 177, hw: 176, chin: 276, top: "#8fc4e8", cuff: "#f6c9bb", skin: "#f6c9bb", leg: "#f6c9bb", shin: "#f6c9bb", shoe: "#6f4a36", skirt: "#3f6f9f", hair: "#d4738c" },
  chris: { img: "kid-chris", ar: 319 / 620, cx: 175, hw: 176, chin: 280, top: "#a52634", cuff: "#ffffff", skin: "#f7cdb4", leg: "#39415f", shin: "#39415f", shoe: "#2c3250", tail: "#ffffff", sleeve: "#ffffff" },
  // Grown-up runners with a drawn head (chin at 0, 0): one from an old black and white film, the same man in colour, and one from today.
  old: { top: "#f1eee8", cuff: "#c9c5bd", skin: "#cfcac1", leg: "#cfcac1", shin: "#cfcac1", shoe: "#5b5852", shorts: "#77736c", num: "19",
    draw: `<path d="M-32 -60 Q-34 -6 2 0 Q36 -4 36 -50 Q36 -84 2 -86 Q-30 -86 -32 -60Z" fill="#cfcac1"/><path d="M-36 -46 Q-44 -98 4 -98 Q44 -96 38 -62 Q20 -72 2 -70 Q-18 -70 -24 -52Z" fill="#4a4741"/><circle cx="8" cy="-44" r="4.5" fill="#33302b"/><circle cx="26" cy="-44" r="4.5" fill="#33302b"/><path d="M0 -24 Q9 -33 17 -27 Q25 -33 33 -24 Q25 -20 17 -23 Q8 -19 0 -24Z" fill="#4a4741"/><path d="M12 -14 q6 4 12 0" stroke="#6b665d" stroke-width="3" fill="none" stroke-linecap="round"/>` },
  then: { top: "#ffffff", cuff: "#d9cdb8", skin: "#f0bf98", leg: "#f0bf98", shin: "#f0bf98", shoe: "#6b4a30", shorts: "#c0392f", num: "19",
    draw: `<path d="M-32 -60 Q-34 -6 2 0 Q36 -4 36 -50 Q36 -84 2 -86 Q-30 -86 -32 -60Z" fill="#f0bf98"/><path d="M-36 -46 Q-44 -98 4 -98 Q44 -96 38 -62 Q20 -72 2 -70 Q-18 -70 -24 -52Z" fill="#5b3a24"/><circle cx="8" cy="-44" r="4.5" fill="#33302b"/><circle cx="26" cy="-44" r="4.5" fill="#33302b"/><path d="M0 -24 Q9 -33 17 -27 Q25 -33 33 -24 Q25 -20 17 -23 Q8 -19 0 -24Z" fill="#5b3a24"/><path d="M12 -14 q6 4 12 0" stroke="#b96f48" stroke-width="3" fill="none" stroke-linecap="round"/>` },
  sawe: { top: "#2f9e6e", cuff: "#8a5a3c", skin: "#8a5a3c", leg: "#8a5a3c", shin: "#8a5a3c", shoe: "#ffffff", shorts: "#26306e",
    draw: `<path d="M-32 -60 Q-34 -6 2 0 Q36 -4 36 -50 Q36 -84 2 -86 Q-30 -86 -32 -60Z" fill="#8a5a3c"/><path d="M-34 -52 Q-38 -94 4 -94 Q42 -92 37 -64 Q18 -72 0 -70 Q-20 -68 -26 -50Z" fill="#241c1a"/><circle cx="8" cy="-44" r="4.5" fill="#1c1614"/><circle cx="26" cy="-44" r="4.5" fill="#1c1614"/><path d="M6 -22 q12 12 24 0Z" fill="#ffffff"/>` },
};
const HEAD = 128; // the head, chin to crown, at scale 1

// A colour a step darker, for the far side and the line round a limb.
const dark = (hex, by = 0.8) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * by).toString(16).padStart(2, "0")).join("")}`;
const bar = (len, w, fill, line = "") => `${line ? `<path d="M0 0 V${len}" stroke="${line}" stroke-width="${w + 3}" stroke-linecap="round" fill="none"/>` : ""}<path d="M0 0 V${len}" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
const shoe = (fill, sole) => `<path d="M-13 -6 Q-15 11 -12 ${SOLE - 3} H${TOE} Q${TOE + 3} 2 ${TOE - 10} 0 L9 -9Z" fill="${fill}"/><path d="M-13 ${SOLE - 4} H${TOE} V${SOLE} H-13Z" fill="${sole}"/>`;
// `edge`: the same body in cream and a little fatter, laid underneath as the paper's cut edge.
const limb = (edge, far) => ({ e: edge ? 9 : 0, col: (v) => (edge ? CREAM : far ? dark(v, 0.78) : v), line: (v) => (edge || far ? "" : dark(v, 0.82)) });
function leg(c, k, edge, far) {
  const { e, col, line } = limb(edge, far);
  return `<g class="${k}t">${bar(THIGH, 27 + e, col(c.leg), line(c.leg))}${c.shorts ? `<path d="M-16 -8 Q0 -18 16 -8 L20 27 H-20Z" fill="${col(c.shorts)}" stroke="${col(c.shorts)}" stroke-width="${3 + e}" stroke-linejoin="round"/>` : ""}<g transform="translate(0 ${THIGH})"><g class="${k}k">${bar(SHIN, 22 + e, col(c.shin), line(c.shin))}<path d="M0 0 V6" stroke="${col(c.leg)}" stroke-width="${24 + e}" stroke-linecap="round"/>${c.trim && !edge ? `<path d="M3 8 V28" stroke="${col(c.trim)}" stroke-width="4" stroke-linecap="round"/>` : ""}
    <g transform="translate(0 ${SHIN})"><g class="${k}f">${edge ? `<g stroke="${CREAM}" stroke-width="9" stroke-linejoin="round">${shoe(CREAM, CREAM)}</g>` : shoe(col(c.shoe), col("#f4efe6"))}</g></g></g></g></g>`;
}
// `held`: [shoulder, elbow, length] of an arm that is kept still, in place of the swing.
function arm(c, k, edge, far, held) {
  const { e, col, line } = limb(edge, far), sleeve = c.sleeve || c.top, fore = c.skirt || c.shorts ? c.skin : sleeve, n = held?.[2] || 1;
  const at = (cls, i) => (held ? `<g transform="rotate(${held[i]})">` : `<g class="${cls}">`);
  return `${at(`${k}a`, 0)}${bar(34 * n, 21 + e, col(sleeve), line(sleeve))}<g transform="translate(0 ${r2(34 * n)})">${at(`${k}e`, 1)}${bar(24 * n, 17 + e, col(fore), line(fore))}<g transform="translate(0 ${r2(24 * n - 24)})"><path d="M0 26 V31" stroke="${col(c.cuff)}" stroke-width="${18 + e}" fill="none"/><circle cx="0" cy="38" r="${9.5 + e / 2}" fill="${col(c.skin)}"/></g></g></g></g>`;
}
// Ways to hold the arms: hands behind the back, on top of the head, or flat against the thighs.
const HOLDS = { back: [[34, 30], [34, 30]], head: [[-130, -91, 2.8], [130, 91, 2.8]], side: [[5, -7, 1.1], [5, -7, 1.1]] };
const skirt = (c, edge) => `<path d="M-22 -28 H25 L46 22 Q4 34 -44 22Z" fill="${edge ? CREAM : c.skirt}"${edge ? ` stroke="${CREAM}" stroke-width="9" stroke-linejoin="round"` : ""}/>`;
const torso = (c, edge) => {
  const a = edge ? ` stroke="${CREAM}" stroke-width="9" stroke-linejoin="round"` : "", col = (v) => (edge ? CREAM : v);
  const body = `<path d="M-25 4 Q-32 -46 -21 -${TORSO} H20 Q33 -46 27 4Z" fill="${col(c.bib || c.top)}"${a}/>`;
  const more = c.bib ? `<path d="M-22 -${TORSO} H20 Q29 -62 29 -50 H-27 Q-27 -66 -22 -${TORSO}Z" fill="${col(c.top)}"/><path d="M6 -${TORSO} L12 -48" stroke="${col(c.bib)}" stroke-width="8"/>`
    : c.skirt ? skirt(c, edge)
    : c.shorts ? `<path d="M-28 -16 H29 V6 H-26Z" fill="${col(c.shorts)}"/>`
    : c.tail ? `<path d="M-26 -14 L-46 30 L-14 8Z" fill="${col(c.tail)}"${a}/><path d="M-27 -20 H29 V4 H-25Z" fill="${col(c.leg)}"/>`
    : `<path d="M-28 -12 H29 V5 H-26Z" fill="${col(c.cuff)}"/><path d="M-4 -${TORSO - 6} V-14" stroke="${col("#e9dcc0")}" stroke-width="5"/>`;
  const num = c.num && !edge ? `<rect x="-14" y="-66" width="36" height="30" rx="3" fill="#ffffff"/><text x="4" y="-43" text-anchor="middle" font-size="24" font-weight="700" fill="#33302b">${c.num}</text>` : "";
  return body + more + num;
};
// The head's cut edge and shadow: a lighter filter than the cast's, over the head alone, since it moves all the time.
export function head(p, id, c) {
  if (typeof c === "string") c = CAST[c];
  if (c.draw) return `<g transform="translate(3 6)"><g stroke="${CREAM}" stroke-width="10" stroke-linejoin="round">${c.draw}</g>${c.draw}</g>`;
  const k = HEAD / c.chin, w = 680 * c.ar, x = c.cx - c.hw;
  const pic = c.strip
    ? `<pattern id="${id}-hp" width="1" height="1" viewBox="${c.cell} 0 1 1"><image href="/assets/autoclass/story-poses/${c.strip}.webp" width="9" height="1"/></pattern><rect width="680" height="680" fill="url(#${id}-hp)"/>`
    : `<image href="${ART}/${c.img}.webp" width="${r2(w)}" height="680"/>`;
  return `<defs><clipPath id="${id}-hc"><path d="M${x} -6 H${c.cx + c.hw} V${c.chin - 96} Q${c.cx + c.hw * 0.8} ${c.chin + 2} ${c.cx} ${c.chin + 4} Q${c.cx - c.hw * 0.8} ${c.chin + 2} ${x} ${c.chin - 96}Z"/></clipPath>
    <filter id="${id}-hf" filterUnits="userSpaceOnUse" x="${x - 30}" y="-36" width="${2 * c.hw + 70}" height="${c.chin + 80}" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius="11" result="fat"/><feFlood flood-color="${CREAM}"/><feComposite in2="fat" operator="in" result="edge"/><feGaussianBlur in="fat" stdDeviation="6"/><feOffset dx="6" dy="11" result="off"/><feFlood flood-color="#3C2814" flood-opacity="0.3"/><feComposite in2="off" operator="in" result="shade"/><feMerge><feMergeNode in="shade"/><feMergeNode in="edge"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <g transform="translate(5 8) scale(${+k.toFixed(4)}) translate(${-c.cx} ${-c.chin})"><g filter="url(#${id}-hf)"><g clip-path="url(#${id}-hc)">${pic}</g></g></g>`;
}
const PARTS = (j) => ({ b: [0, -j.hip], lt: j.l[0], lk: j.l[1], lf: j.l[2], rt: j.r[0], rk: j.r[1], rf: j.r[2], la: j.al[0], le: j.al[1], ra: j.ar[0], re: j.ar[1] });

// The CSS of one gait, once for each drawing that uses it. Phases run over [from, to] of the gait and, for `sway`, back again.
const sheets = (p, name, gait, span, sway) => {
  const rows = Array.from({ length: N + 1 }, (_, i) => { const u = sway ? 0.5 - Math.cos((2 * Math.PI * i) / N) / 2 : i / N; return jointsAt(gait, span[0] + (span[1] - span[0]) * u); });
  const at = (fn) => rows.map((j, i) => `${r2((i / N) * 100)}%{${fn(j)}}`).join("");
  const turn = (k) => `@keyframes ${p}-${name}-${k}{${at((j) => `transform:rotate(${r2(PARTS(j)[k])}deg)`)}}`;
  return ["lt", "lk", "lf", "rt", "rk", "rf", "la", "le", "ra", "re"].map(turn).join("") +
    `@keyframes ${p}-${name}-b{${at((j) => `transform:translate(0px,${r2(-j.hip)}px)`)}}` +
    `@keyframes ${p}-${name}-sh{${at((j) => `transform:scale(${r2(1 - Math.min(0.42, j.air / 60))})`)}}`;
};
const KEYS = ["lt", "lk", "lf", "rt", "rk", "rf", "la", "le", "ra", "re", "b", "sh"];

export function runner(p, key, name, x, y, s = 1, { gait = "run", dur = 0.66, at = 0, still = null, span = [0, 1], sway = false, flip = false, shadow = true, hidden = false, hold = "", costume = null, wobble = 0 } = {}) {
  const c = CAST[name], H = HOLDS[hold], id = `${p}-${key}`, lean = GAITS[gait].lean, fixed = still != null;
  const j = jointsAt(gait, fixed ? still : span[0] + (span[1] - span[0]) * at), v = PARTS(j);
  const sheet = `${gait}${Math.round(span[0] * 100)}x${Math.round(span[1] * 100)}${sway ? "s" : ""}`;
  // The first picture is drawn into the attributes, so it stands without CSS too (a photo, less motion, a still render).
  const setPose = (svg) => svg.replace(/<g class="(lt|lk|lf|rt|rk|rf|la|le|ra|re)">/g, (_, k) => `<g class="${k}" transform="rotate(${r2(v[k])})">`);
  const upper = (inner) => `<g transform="rotate(${lean})">${inner}</g>`;
  const armAt = (k, edge, far) => `<g transform="translate(${far ? -2 : 2} -${TORSO - 14})">${arm(c, k, edge, far, H?.[far ? 1 : 0])}</g>`, over = hold === "head";
  const limbs = (edge) => setPose(costume ? `<g transform="translate(-3 0)">${leg(c, "r", edge, true)}</g><g transform="translate(3 0)">${leg(c, "l", edge)}</g>`
    : `${over ? "" : upper(armAt("r", edge, true))}<g transform="translate(-3 0)">${leg(c, "r", edge, true)}</g>${upper(torso(c, edge))}<g transform="translate(3 0)">${leg(c, "l", edge)}</g>${c.skirt ? upper(skirt(c, edge)) : ""}${over ? "" : upper(armAt("l", edge))}`);
  // A costume is drawn by the scene round the head and the arms it is given.
  const dressed = costume ? setPose(upper(costume({ head: head(p, id, c), arm: (k, far) => arm(c, k, true, far) + arm(c, k, false, far) }))) : "";
  const hair = c.hair && !costume ? upper(`<path d="M-30 -${TORSO + 96} Q-92 -${TORSO + 44} -84 -${TORSO - 44} Q-60 -${TORSO - 62} -40 -${TORSO - 40} Q-14 -${TORSO - 6} 10 -${TORSO + 8}Z" fill="${c.hair}" stroke="${CREAM}" stroke-width="5" stroke-linejoin="round"/>`) : "";
  const css = fixed ? "" : `<style>${sheets(p, `${key}${sheet}`, gait, span, sway)}${KEYS.map((k) => `#${id} .${k}{animation:${p}-${key}${sheet}-${k} ${dur}s linear ${r2(-at * dur)}s infinite}`).join("")}${wobble ? `@keyframes ${p}-${key}-ro{from{transform:rotate(${-wobble}deg)}to{transform:rotate(${wobble}deg)}}#${id} .ro{animation:${p}-${key}-ro ${r2(dur * 0.9)}s ease-in-out infinite alternate}` : ""}@media (prefers-reduced-motion:reduce){#${id} *{animation:none!important}}</style>`;
  return `${css}<g id="${id}"${hidden ? ' opacity="0"' : ""}><g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})"${fixed ? "" : ` data-gait="${gait},${dur},${at},${span.join(":")},${sway ? 1 : 0}"`}>
    ${shadow ? `<g class="sh" transform="scale(${r2(1 - Math.min(0.42, j.air / 60))})"><ellipse cx="6" cy="2" rx="50" ry="8" fill="#3C2814" opacity="0.26"/></g>` : ""}
    ${wobble ? '<g class="ro">' : ""}<g class="b" transform="translate(0 ${r2(-j.hip)})">${hair}${limbs(true)}${limbs(false)}${costume ? dressed : upper(`<g transform="translate(0 -${TORSO - 2})">${head(p, id, c)}</g>${over ? [["r", true], ["l", false]].map(([k, far]) => `<g transform="translate(${far ? -20 : 18} 0)">${armAt(k, true, far)}${armAt(k, false, far)}</g>`).join("") : ""}`)}</g>${wobble ? "</g>" : ""}</g></g>`;
}
// Where the soles are and how far off the ground, in the drawing, for a still runner at scale s.
export const gapOf = (gait, f, s = 1) => r2(jointsAt(gait, f).air * s);
export { PARTS };
