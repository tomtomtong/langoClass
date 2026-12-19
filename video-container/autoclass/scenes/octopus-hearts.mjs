// A hand-drawn animated scene: an octopus with three hearts. Its three hearts beat one after another
// (lub, lub, lub), its arms sway, it blinks and bobs, bubbles rise and the seaweed waves. Every motion is
// finite (the render is seeked). Same contract as elephant-jump.mjs: { svg, lines } for viewBox 0 0 1100 520.
const INK = "#26457a";
const BODY = "#5b86c6";
const DARK = "#4a72ad";

const heart = (cx, cy, s) =>
  `M${cx} ${cy + 0.4 * s} C${cx - s} ${cy - 0.1 * s} ${cx - 0.6 * s} ${cy - 0.95 * s} ${cx} ${cy - 0.4 * s} C${cx + 0.6 * s} ${cy - 0.95 * s} ${cx + s} ${cy - 0.1 * s} ${cx} ${cy + 0.4 * s}Z`;

export function octopusHearts(p, t) {
  const life = Math.max(1, t.leave - t.at);
  const beats = 2 * Math.floor(Math.max(1, t.leave - t.go - 0.6) / 0.8) - 1; // odd: ends where it began
  // eight arms from the underside of the head, each curling out and down
  const roots = [[455, 318], [485, 335], [520, 345], [555, 350], [590, 348], [625, 342], [655, 330], [685, 312]];
  const curls = [[-190, 30], [-150, 70], [-100, 90], [-50, 100], [20, 100], [80, 90], [140, 70], [190, 30]];
  const arms = roots
    .map(([x, y], i) => {
      const [dx, dy] = curls[i];
      const tip = [x + dx, y + dy + 30];
      const mid = [x + dx * 0.35, y + dy * 0.9 + 20];
      return `<g id="${p}-arm${i}"><path d="M${x} ${y} Q${mid[0]} ${mid[1]} ${tip[0]} ${tip[1]}" stroke="${BODY}" stroke-width="44" fill="none" stroke-linecap="round"/><circle cx="${tip[0]}" cy="${tip[1]}" r="6" fill="#9db9e6" opacity=".7"/></g>`;
    })
    .join("");
  const bubbles = [[130, 440], [260, 470], [880, 450], [980, 430], [420, 480], [760, 480]]
    .map(([x, y], i) => `<circle id="${p}-bub${i}" cx="${x}" cy="${y}" r="${10 + (i % 3) * 5}" fill="none" stroke="#bfe6ee" stroke-width="4" opacity="0"/>`).join("");
  const weed = [[70, 520], [190, 520], [940, 520], [1030, 520]]
    .map(([x, y], i) => `<path id="${p}-weed${i}" d="M${x} ${y} Q${x - 34} ${y - 90} ${x} ${y - 170} Q${x + 30} ${y - 230} ${x - 6} ${y - 290}" stroke="#4fa886" stroke-width="22" fill="none" stroke-linecap="round"/>`).join("");
  const hearts = [[560, 135, 44], [425, 215, 30], [678, 205, 30]];
  const heartSvg = hearts
    .map(([x, y, s], i) => `<circle id="${p}-ring${i}" cx="${x}" cy="${y}" r="${s * 0.9}" fill="none" stroke="#ff8a8a" stroke-width="5" opacity="0"/><path id="${p}-heart${i}" d="${heart(x, y, s)}" fill="#e8454f"/>`).join("");
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 1100 520" xmlns="http://www.w3.org/2000/svg">
  <rect width="1100" height="520" fill="#7cc4cf"/><rect y="260" width="1100" height="260" fill="#5fb0bf"/><rect y="400" width="1100" height="120" fill="#4a9ba9"/>
  <g opacity=".14" fill="#fff"><path d="M300 0 L380 0 L240 520 L120 520Z"/><path d="M700 0 L760 0 L700 520 L580 520Z"/></g>
  <path d="M0 500 Q200 470 400 495 T800 490 T1100 485 V520 H0Z" fill="#f0dfb4"/>
  ${weed}${bubbles}
  <g id="${p}-oct">
    ${arms}
    <ellipse cx="550" cy="225" rx="170" ry="150" fill="${BODY}"/><ellipse cx="520" cy="170" rx="70" ry="38" fill="#7ea3dc" opacity=".55"/>
    <g id="${p}-eyeL"><circle cx="490" cy="262" r="32" fill="#fff"/><circle cx="498" cy="266" r="15" fill="${INK}"/><circle cx="503" cy="260" r="5" fill="#fff"/></g>
    <g id="${p}-eyeR"><circle cx="610" cy="262" r="32" fill="#fff"/><circle cx="618" cy="266" r="15" fill="${INK}"/><circle cx="623" cy="260" r="5" fill="#fff"/></g>
    <circle cx="452" cy="296" r="16" fill="#ef9a83" opacity=".75"/><circle cx="650" cy="296" r="16" fill="#ef9a83" opacity=".75"/>
    <path d="M528 300 Q550 322 572 300" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${heartSvg}
  </g>
</svg>`;
  const L = [];
  L.push(`      tl.fromTo("#${p}-scene", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power2.out" }, ${t.at});`);
  L.push(`      tl.to("#${p}-oct", { y: -12, duration: 1.4, ease: "sine.inOut", yoyo: true, repeat: ${2 * Math.floor(life / 2.8) + 1} }, ${t.at + 0.3});`);
  roots.forEach(([x, y], i) => {
    L.push(`      tl.to("#${p}-arm${i}", { rotation: ${i % 2 ? 7 : -7}, svgOrigin: "${x} ${y}", duration: ${r2(0.8 + (i % 3) * 0.15)}, ease: "sine.inOut", yoyo: true, repeat: ${2 * Math.floor(life / (1.6 + (i % 3) * 0.3)) + 1} }, ${r2(t.at + 0.2 + i * 0.08)});`);
  });
  for (const e of ["eyeL", "eyeR"]) L.push(`      tl.to("#${p}-${e}", { scaleY: 0.1, svgOrigin: "${e === "eyeL" ? 490 : 610} 264", duration: 0.09, yoyo: true, repeat: 1 }, ${t.at + 1.6});`);
  weedSway(L, p, t, life);
  [0, 1, 2, 3, 4, 5].forEach((i) => {
    L.push(`      tl.fromTo("#${p}-bub${i}", { y: 0, opacity: 0.9 }, { y: -430, opacity: 0, duration: 3.2, ease: "none" }, ${r2(t.at + 0.5 + i * 0.9)});`);
  });
  // lub, lub, lub: the three hearts beat in turn, each with a ring that spreads and fades
  hearts.forEach(([x, y, s], i) => {
    const t0 = t.go + i * 0.27;
    L.push(`      tl.fromTo("#${p}-heart${i}", { scale: 1, svgOrigin: "${x} ${y}" }, { scale: 1.4, svgOrigin: "${x} ${y}", duration: 0.18, ease: "power2.out", yoyo: true, repeat: ${beats} }, ${r2(t0)});`);
    L.push(`      tl.fromTo("#${p}-ring${i}", { scale: 0.7, opacity: 0.9, svgOrigin: "${x} ${y}" }, { scale: 1.9, opacity: 0, svgOrigin: "${x} ${y}", duration: 0.55, ease: "power1.out", repeat: ${Math.floor((beats - 1) / 2)}, repeatDelay: 0.25 }, ${r2(t0)});`);
  });
  return { svg, lines: L.join("\n"), revealStillAt: t.go + 1.2 };
}

function r2(n) {
  return Math.round(n * 100) / 100;
}

function weedSway(L, p, t, life) {
  [0, 1, 2, 3].forEach((i) => {
    L.push(`      tl.to("#${p}-weed${i}", { rotation: ${i % 2 ? 5 : -5}, svgOrigin: "${[70, 190, 940, 1030][i]} 520", duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: ${2 * Math.floor(life / 3.2) + 1} }, ${t.at});`);
  });
}
