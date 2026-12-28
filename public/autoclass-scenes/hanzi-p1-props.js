import { KIT } from "./hanzi-kai.js";
// Paper scenery shared by the lessons of the primary Chinese character course that leave the classroom
// (hanzi-p1-2.js, hanzi-p1-3.js): skies, hills, weather and trees, cut from paper like the Book A rooms. Live player only.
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
