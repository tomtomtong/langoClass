import { KIT } from "./hanzi-kai.js";
// Paper scenery shared by the lessons of the primary Chinese character course that leave the classroom
// (hanzi-p1-2.js to hanzi-p1-4.js): skies, hills, weather and trees, cut from paper like the Book A rooms. Live player only.
const { FONT, INK, r2, paper, yoyos } = KIT;

// An outdoor backdrop (1100 x 520) in the group that drawOn pushes in slowly; `inner` is the scenery behind the cast.
export const outdoor = (p, [top, low], inner = "") => `<defs><linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs>
  <g id="${p}-bg"><rect x="-60" y="-60" width="1220" height="660" fill="url(#${p}-sky)"/>${inner}<rect x="-60" y="-60" width="1220" height="660" filter="url(#${p}-pageGrain)"/></g>`;
export const land = (p, d, fill) => `<g filter="url(#${p}-paperF)"><path d="${d}" fill="${fill}"/></g>`;
export const cloud = (id, x, y, s = 1, fill = "#ffffff") => `<g id="${id}"><g transform="translate(${x} ${y}) scale(${s})"><path d="M-80 24 Q-112 20 -104 -8 Q-96 -32 -66 -26 Q-54 -62 -14 -56 Q14 -82 46 -52 Q84 -58 88 -22 Q116 -14 104 10 Q98 26 76 24Z" fill="${fill}"/></g></g>`;
export const sun = (id, x, y, r = 50) => `<g id="${id}">${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} ${x} ${y})" d="M${x - 9} ${y - r - 8} L${x} ${y - r - 30} L${x + 9} ${y - r - 8}Z" fill="#ffb03a"/>`).join("")}<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd54a"/></g>`;
export const moon = (id, x, y, r = 46) => `<g id="${id}"><circle cx="${x}" cy="${y}" r="${r2(r * 1.34)}" fill="#fff3b0" opacity="0.22"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ffe99a"/><circle cx="${r2(x - r * 0.3)}" cy="${r2(y - r * 0.25)}" r="${r2(r * 0.17)}" fill="#f0cf6a"/><circle cx="${r2(x + r * 0.34)}" cy="${r2(y + r * 0.12)}" r="${r2(r * 0.22)}" fill="#f0cf6a"/><circle cx="${r2(x - r * 0.12)}" cy="${r2(y + r * 0.48)}" r="${r2(r * 0.12)}" fill="#f0cf6a"/></g>`;
export const star = (id, x, y, r = 16, fill = "#ffe27a") => `<path id="${id}" d="M${Array.from({ length: 10 }, (_, i) => { const a = (Math.PI * i) / 5 - Math.PI / 2, d = i % 2 ? r * 0.45 : r; return `${r2(x + Math.cos(a) * d)} ${r2(y + Math.sin(a) * d)}`; }).join(" L")}Z" fill="${fill}"/>`;
// A tree with its foot at (x, y): bare, green or in blossom.
export const tree = (id, x, y, s = 1, kind = "green") => `<g id="${id}"><g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-14 0 Q-8 -60 -10 -104 L-54 -150 L-46 -158 L-6 -124 L-12 -196 L-2 -198 L6 -128 L48 -168 L56 -160 L12 -100 Q8 -56 16 0Z" fill="#8a5a34"/><path d="M-54 -150 L-76 -186 M-46 -154 L-44 -190 M-8 -196 L-26 -228 M-4 -196 L14 -226 M52 -164 L78 -190 M48 -166 L46 -204" stroke="#8a5a34" stroke-width="7" stroke-linecap="round" fill="none"/>
  ${kind === "bare" ? "" : [[-64, -168, 44], [-20, -214, 50], [34, -208, 46], [66, -160, 40], [0, -160, 46]].map(([a, b, c], i) => `<circle cx="${a}" cy="${b}" r="${c}" fill="${kind === "pink" ? ["#ffb7cf", "#ffc9db", "#ff9fc0", "#ffb7cf", "#ffd6e4"][i] : ["#6cc06a", "#7fce78", "#5bb05a", "#6cc06a", "#8bd584"][i]}"/>`).join("")}
  ${kind === "pink" ? [[-78, -176], [-42, -206], [-6, -232], [30, -196], [70, -168], [4, -158], [-30, -168], [48, -228]].map(([a, b]) => `<g transform="translate(${a} ${b})">${[0, 72, 144, 216, 288].map((r) => `<ellipse transform="rotate(${r})" cx="0" cy="-7" rx="5" ry="7" fill="#ffffff"/>`).join("")}<circle r="4" fill="#e0577f"/></g>`).join("") : ""}</g></g>`;
// Rain over the whole card: `n` strokes that fall again and again until the scene leaves.
export function rain(p, L, t, from, { n = 36, color = "#d6ecff", op = 0.8, w = 1100, h = 520 } = {}) {
  let s = "", seed = 11;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  for (let i = 0; i < n; i++) {
    const x = r2(rnd() * (w + 80)), len = r2(16 + rnd() * 14), d = r2(0.7 + rnd() * 0.4), at = r2(from + rnd() * 0.9);
    s += `<path id="${p}-rn${i}" d="M${x} -40 l-5 ${len}" stroke="${color}" stroke-width="4" stroke-linecap="round" opacity="0"/>`;
    L.push(`      tl.fromTo("#${p}-rn${i}", { opacity: ${op}, y: 0, x: 0 }, { opacity: ${op}, y: ${h + 60}, x: -60, duration: ${d}, ease: "none", repeat: ${Math.max(1, Math.floor((t.leave - at) / d) - 1)}, immediateRender: false }, ${at});`);
  }
  return s;
}
// Leave a thing twinkling, rocking or drifting until the scene leaves.
export const loop = (L, sel, from, to, at, t, dur = 0.8, extra = "") => L.push(`      tl.fromTo("${sel}", { ${from} }, { ${to}, duration: ${dur}, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - at), dur * 2)}, immediateRender: false${extra} }, ${r2(at)});`);
// A framed picture on a card: `inner` is clipped to the w x h window at (x, y).
export const frame = (p, id, x, y, w, h, sky, inner) => paper(p, `<rect x="${x - 10}" y="${y - 10}" width="${w + 20}" height="${h + 20}" rx="22" fill="#ffffff"/>`) +
  `<defs><clipPath id="${p}-${id}-c"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14"/></clipPath></defs><g clip-path="url(#${p}-${id}-c)"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${sky}"/>${inner}</g>`;
export const words = (x, y, size, text, fill = INK) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" ${FONT} fill="${fill}">${text}</text>`;

// ---- Effects ----------------------------------------------------------------------------------------------------------
// Each is a drawing that starts out of sight and a motion that plays it at a time, so a card can play one again and again.
// When a story's turns start, in seconds after the scene's action does: `lens` is how many characters each turn has.
export const beats = (lens) => { let at = 0; return lens.map((n) => { const s = r2(at); at += n * 0.22 + 0.55; return s; }); };
// Call fn(at, k) every `step` seconds until the scene leaves.
export const again = (t, from, step, fn, most = 16) => { for (let s = from, k = 0; s < t.leave - step * 0.6 && k < most; s += step, k++) fn(r2(s), k); };

const SPARK = ["#ffd54a", "#ff8fb3", "#7cc8ff", "#ffffff", "#b79bff"], WATER = ["#54ADF4", "#9fdcff", "#ffffff"];
// Little stars (or drops, or `dust`) in a heap at (x, y); `fling` throws them out in a circle, `spray` up and down again.
export const bits = (p, key, x, y, n = 12, { water = false, dust = false, size = 9, colors = water ? WATER : SPARK } = {}) => `<g id="${p}-${key}">${Array.from({ length: n }, (_, i) => (water
  ? `<g id="${p}-${key}${i}" opacity="0"><path transform="translate(${x} ${y}) scale(${r2((size / 13) * (0.7 + (i % 3) * 0.25))})" d="M0 -16 Q13 2 11 10 A11 11 0 0 1 -11 10 Q-13 2 0 -16Z" fill="${colors[i % colors.length]}"/></g>`
  : `<g id="${p}-${key}${i}" opacity="0">${dust ? `<circle cx="${x}" cy="${y}" r="${r2(size * (0.7 + (i % 3) * 0.35))}" fill="${colors[i % colors.length]}"/>` : star(`${p}-${key}s${i}`, x, y, r2(size * (0.8 + (i % 3) * 0.35)), colors[i % colors.length])}</g>`)).join("")}</g>`;
export const fling = (L, p, key, at, n = 12, rad = 120, dur = 0.9) => { for (let i = 0; i < n; i++) {
  const a = (i / n) * Math.PI * 2 + 0.2, d = rad * (0.72 + (i % 3) * 0.2);
  L.push(`      tl.fromTo("#${p}-${key}${i}", { x: 0, y: 0, opacity: 1, scale: 0.3, rotation: 0, transformOrigin: "50% 50%" }, { x: ${r2(Math.cos(a) * d)}, y: ${r2(Math.sin(a) * d)}, opacity: 0, scale: 1.2, rotation: ${i % 2 ? 140 : -140}, duration: ${dur}, ease: "power2.out", immediateRender: false }, ${r2(at)});`);
} };
export const spray = (L, p, key, at, n = 10, wide = 90, high = 90) => { for (let i = 0; i < n; i++) {
  const dx = r2(((i + 0.5) / n - 0.5) * 2 * wide), up = r2(high * (0.6 + ((i * 7) % 5) * 0.1)), s = r2(at + (i % 3) * 0.05), id = `#${p}-${key}${i}`;
  L.push(`      tl.fromTo("${id}", { x: 0, y: 0, opacity: 1 }, { x: ${dx}, duration: 0.8, ease: "none", immediateRender: false }, ${s});`, `      tl.to("${id}", { y: ${-up}, duration: 0.34, ease: "power2.out" }, ${s});`, `      tl.to("${id}", { y: ${r2(high * 0.35)}, opacity: 0, duration: 0.46, ease: "power2.in" }, ${r2(s + 0.34)});`);
} };
// A ring that opens and fades.
export const ring = (p, key, x, y, color = "#ffffff", w = 10, flat = 1) => `<ellipse id="${p}-${key}" cx="${x}" cy="${y}" rx="60" ry="${r2(60 * flat)}" fill="none" stroke="${color}" stroke-width="${w}" opacity="0"/>`;
export const open = (L, p, key, at, to = 3, dur = 0.8) => L.push(`      tl.fromTo("#${p}-${key}", { opacity: 0.95, scale: 0.3, transformOrigin: "50% 50%" }, { opacity: 0, scale: ${to}, duration: ${dur}, ease: "power2.out", immediateRender: false }, ${r2(at)});`);
// One soft wash of light over the whole picture (never a flicker).
export const wash = (p, key = "wash", color = "#ffffff") => `<rect id="${p}-${key}" x="-60" y="-60" width="1220" height="660" fill="${color}" opacity="0"/>`;
export const light = (L, p, at, key = "wash", op = 0.7) => L.push(`      tl.fromTo("#${p}-${key}", { opacity: 0 }, { opacity: ${op}, duration: 0.25, ease: "power1.out", immediateRender: false }, ${r2(at)});`, `      tl.to("#${p}-${key}", { opacity: 0, duration: 0.7, ease: "power1.in" }, ${r2(at + 0.3)});`);
// Bring up something that is drawn out of sight.
export const appear = (L, sel, at, dur = 0.3, op = 1) => L.push(`      tl.fromTo("${sel}", { opacity: 0 }, { opacity: ${op}, duration: ${dur}, ease: "sine.inOut", immediateRender: false }, ${r2(at)});`);
// Shake everything inside `sel`, as when something heavy lands.
export const quake = (L, sel, at, by = 7) => L.push(`      tl.fromTo("${sel}", { y: 0 }, { y: ${by}, duration: 0.06, yoyo: true, repeat: 7, ease: "sine.inOut", immediateRender: false }, ${r2(at)});`, `      tl.set("${sel}", { y: 0 }, ${r2(at + 0.5)});`);
// A shooting star with its head at (x, y); it flies in from the upper right.
export const meteor = (p, key, x, y, s = 1) => `<defs><linearGradient id="${p}-${key}-g" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fffbe0"/><stop offset="0.45" stop-color="#ffeaa0" stop-opacity="0.8"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></linearGradient></defs><g id="${p}-${key}" opacity="0"><g transform="translate(${x} ${y}) scale(${s})"><path d="M-11 -9 L230 -140 L9 12Z" fill="url(#${p}-${key}-g)" opacity="0.55"/><path d="M-6 -5 L190 -116 L5 7Z" fill="url(#${p}-${key}-g)"/><circle r="26" fill="#fff3a6" opacity="0.35"/>${star(`${p}-${key}-h`, 0, 0, 22, "#ffe27a")}</g></g>`;
export const shoot = (L, p, key, at, dur = 1.1) => L.push(`      tl.fromTo("#${p}-${key}", { x: 330, y: -190, opacity: 0 }, { x: 0, y: 0, duration: ${dur}, ease: "power1.in", immediateRender: false }, ${r2(at)});`, `      tl.to("#${p}-${key}", { opacity: 1, duration: 0.2 }, ${r2(at + 0.05)});`, `      tl.to("#${p}-${key}", { x: -90, y: 52, opacity: 0, duration: 0.35, ease: "none" }, ${r2(at + dur)});`);
// Small lights that glint in turn: on water, on ice, in the grass.
export const glints = (p, key, spots, color = "#ffffff", r = 8) => spots.map(([x, y], i) => `<path id="${p}-${key}${i}" d="M${x} ${y - r} L${x + r * 0.25} ${y - r * 0.25} L${x + r} ${y} L${x + r * 0.25} ${y + r * 0.25} L${x} ${y + r} L${x - r * 0.25} ${y + r * 0.25} L${x - r} ${y} L${x - r * 0.25} ${y - r * 0.25}Z" fill="${color}" opacity="0"/>`).join("");
export const glint = (L, p, key, n, from, t, dur = 0.55) => { for (let i = 0; i < n; i++) L.push(`      tl.fromTo("#${p}-${key}${i}", { opacity: 0, scale: 0.2, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1.3, duration: ${dur}, ease: "sine.inOut", yoyo: true, repeat: ${2 * Math.max(1, Math.floor((t.leave - from - 2) / (dur * 2 + 0.9))) - 1}, repeatDelay: 0.45, immediateRender: false }, ${r2(from + ((i * 0.37) % 1.9))});`); };
// Things that fall slowly across the picture and sway: petals, leaves.
export const drifts = (p, key, n, colors, [w, h] = [1100, 520]) => Array.from({ length: n }, (_, i) => `<g id="${p}-${key}${i}" opacity="0"><ellipse cx="${r2(((i * 137) % 100) / 100 * w)}" cy="-20" rx="7" ry="11" transform="rotate(${(i * 47) % 180} ${r2(((i * 137) % 100) / 100 * w)} -20)" fill="${colors[i % colors.length]}"/></g>`).join("");
export const drift = (L, p, key, n, from, t, h = 520) => { for (let i = 0; i < n; i++) { const d = r2(4.2 + (i % 4) * 0.7), s = r2(from + (i * 0.61) % 4.5); L.push(`      tl.fromTo("#${p}-${key}${i}", { x: 0, y: 0, opacity: 0.95 }, { x: ${i % 2 ? 150 : -130}, y: ${h + 60}, duration: ${d}, ease: "none", repeat: ${Math.max(0, Math.floor((t.leave - s) / d) - 1)}, immediateRender: false }, ${s});`); } };
// Birds a long way off, flapping across.
export const birds = (p, key, x, y, n = 3, color = "#ffffff") => `<g id="${p}-${key}">${Array.from({ length: n }, (_, i) => `<path id="${p}-${key}${i}" d="M${x - i * 46 - 18} ${y + (i % 2) * 24} q9 -14 18 0 q9 -14 18 0" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`).join("")}</g>`;
export const flock = (L, p, key, n, from, t, dx = 1300, dur = 13) => {
  L.push(`      tl.fromTo("#${p}-${key}", { x: 0 }, { x: ${dx}, duration: ${dur}, ease: "none", repeat: ${Math.max(0, Math.floor((t.leave - from) / dur))}, immediateRender: false }, ${r2(from)});`);
  for (let i = 0; i < n; i++) loop(L, `#${p}-${key}${i}`, `scaleY: 1, transformOrigin: "50% 100%"`, "scaleY: 0.35", from + i * 0.12, t, 0.28);
};
// A tunnel of turning rings, for a time machine on its way.
export const tunnel = (p, key, x, y) => `<g id="${p}-${key}" opacity="0">${[90, 150, 215, 285].map((r, i) => `<circle id="${p}-${key}${i}" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${["#ffb03a", "#F57FA8", "#54ADF4", "#8a6bd1"][i]}" stroke-width="${15 - i * 2}" stroke-dasharray="${r * 0.7} ${r2(r * 0.35)}" stroke-linecap="round" opacity="${r2(0.95 - i * 0.12)}"/>`).join("")}</g>`;
export const whirl = (L, p, key, x, y, at, t) => {
  L.push(`      tl.fromTo("#${p}-${key}", { opacity: 0, scale: 0.4, svgOrigin: "${x} ${y}" }, { opacity: 0.9, scale: 1, duration: 1.2, ease: "power2.out", immediateRender: false }, ${r2(at)});`);
  [0, 1, 2, 3].forEach((i) => L.push(`      tl.to("#${p}-${key}${i}", { rotation: ${(i % 2 ? -1 : 1) * Math.round((t.leave - at) * (150 - i * 22))}, svgOrigin: "${x} ${y}", duration: ${r2(Math.max(2, t.leave - at))}, ease: "none" }, ${r2(at)});`));
};
// Streaks that rush past something fast, right to left.
export const streaks = (p, key, spots) => spots.map(([x, y, w], i) => `<path id="${p}-${key}${i}" d="M${x} ${y} h${w}" stroke="#ffffff" stroke-width="${6 - (i % 3)}" stroke-linecap="round" opacity="0"/>`).join("");
export const rush = (L, p, key, n, at, times = 6) => { for (let i = 0; i < n; i++) L.push(`      tl.fromTo("#${p}-${key}${i}", { x: 160, opacity: 0.95 }, { x: -260, opacity: 0, duration: 0.36, ease: "none", repeat: ${times}, immediateRender: false }, ${r2(at + (i % 4) * 0.09)});`); };
// Give a teach card its finish: sparks (or drops) and a ring round the character when it is whole. `opts` are the card's own.
const finish = (slot, water) => (opts) => ({
  ...opts,
  [slot]: (p) => `${ring(p, "fr", 245, 277, water ? "#7cc8ff" : "#ffd54a", 9)}${bits(p, "fs", 245, 277, 14, { water, size: 12 })}${opts[slot] ? opts[slot](p) : ""}`,
  act: (L, p, at) => { open(L, p, "fr", at, 4, 0.9); fling(L, p, "fs", at, 14, 250, 1.1); if (opts.act) opts.act(L, p, at); },
});
export const strokeFx = finish("props", false), joinFx = finish("picture", false), strokeWet = finish("props", true), joinWet = finish("picture", true);
// The same for a word: a glint on each of its squares, then the picture's own movement.
export const wordFx = (water = false) => (opts) => ({
  ...opts,
  picture: (p) => `${opts.picture(p)}${bits(p, "wl", 296, 125, 9, { water, size: 10 })}${bits(p, "wr", 502, 125, 9, { water, size: 10 })}`,
  act: (L, p, at) => { fling(L, p, "wl", at + 0.1, 9, 140); fling(L, p, "wr", at + 0.45, 9, 140); if (opts.act) opts.act(L, p, at); },
});
// Lay more drawing and movement over a finished scene.
export const layer = (scene, draw) => (p, t) => { const d = scene(p, t), L = [], s = draw(p, L, t); return { ...d, svg: d.svg.replace(/<\/svg>\s*$/, `${s}</svg>`), lines: `${d.lines}\n${L.join("\n")}` }; };
