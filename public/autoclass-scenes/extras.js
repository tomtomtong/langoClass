// Two more drawn scenes for the live player only (lessons no longer render, so they have no video copy), same contract
// as octopus-hearts.js: (prefix, { at, go, leave }) -> { svg, lines } for viewBox 0 0 1100 520, every motion finite.
//  - butterfly-flutter: a lesson may name it (a fact card, a poll's teaching card); STAGE_SCENES in lib/autoclass-script.mjs.
//  - fx-confetti: a see-through overlay the live pages put over a quiz when the answer is shown; a lesson cannot name it.
const r2 = (n) => Math.round(n * 100) / 100;

// the same little random numbers every time, so a scene always looks the same
const seeded = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

function butterflyFlutter(p, t) {
  const life = Math.max(1, t.leave - t.at);
  const reps = (d) => Math.max(1, Math.ceil(life / d));
  const flowers = [[110, 470, "#ff8fa3"], [230, 495, "#ffd166"], [360, 480, "#b39ddb"], [740, 490, "#ff8fa3"], [870, 470, "#ffd166"], [990, 495, "#b39ddb"]]
    .map(([x, y, c], i) => `<g id="${p}-fl${i}"><path d="M${x} ${y} Q${x - 8} ${y - 60} ${x} ${y - 120}" stroke="#4fa886" stroke-width="10" fill="none" stroke-linecap="round"/><g transform="translate(${x} ${y - 128})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-17" rx="12" ry="18" fill="${c}" transform="rotate(${a})"/>`).join("")}<circle r="11" fill="#fff4c2"/></g></g>`)
    .join("");
  const spot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity=".9"/>`;
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 1100 520" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd8f2"/><stop offset="1" stop-color="#e4f5df"/></linearGradient></defs>
  <rect width="1100" height="520" fill="url(#${p}-sky)"/>
  <circle id="${p}-sun" cx="930" cy="90" r="52" fill="#ffe27a"/><ellipse cx="220" cy="90" rx="90" ry="28" fill="#fff" opacity=".85"/><ellipse cx="290" cy="76" rx="56" ry="24" fill="#fff" opacity=".85"/>
  <path d="M0 430 Q300 380 600 420 T1100 400 V520 H0Z" fill="#9bd67f"/><path d="M0 480 Q350 450 700 475 T1100 465 V520 H0Z" fill="#7cc46a"/>
  ${flowers}
  <g id="${p}-bf">
    <g id="${p}-wings">
      <path d="M550 235 C455 120 330 105 345 205 C355 270 470 270 550 245Z" fill="#ff9a3c"/><path d="M550 235 C645 120 770 105 755 205 C745 270 630 270 550 245Z" fill="#ff9a3c"/>
      <path d="M550 248 C470 262 395 300 425 350 C455 385 535 330 550 268Z" fill="#ffc15e"/><path d="M550 248 C630 262 705 300 675 350 C645 385 565 330 550 268Z" fill="#ffc15e"/>
      ${spot(420, 195, 26, "#fff4d6")}${spot(680, 195, 26, "#fff4d6")}${spot(450, 325, 15, "#7a3b1e")}${spot(650, 325, 15, "#7a3b1e")}
      <path d="M550 235 C455 120 330 105 345 205" stroke="#7a3b1e" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M550 235 C645 120 770 105 755 205" stroke="#7a3b1e" stroke-width="7" fill="none" stroke-linecap="round"/>
    </g>
    <ellipse cx="550" cy="265" rx="13" ry="62" fill="#4a2a1a"/><circle cx="550" cy="196" r="20" fill="#4a2a1a"/>
    <circle cx="543" cy="192" r="5" fill="#fff"/><circle cx="558" cy="192" r="5" fill="#fff"/>
    <g id="${p}-antL"><path d="M543 182 Q515 145 498 138" stroke="#4a2a1a" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="497" cy="137" r="7" fill="#4a2a1a"/></g>
    <g id="${p}-antR"><path d="M557 182 Q585 145 602 138" stroke="#4a2a1a" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="603" cy="137" r="7" fill="#4a2a1a"/></g>
  </g>
</svg>`;
  const L = [];
  L.push(`      tl.fromTo("#${p}-scene", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power2.out" }, ${t.at});`);
  // the wings beat quickly (scaled about the body), the butterfly drifts in a lazy figure of eight
  L.push(`      tl.to("#${p}-wings", { scaleX: 0.28, svgOrigin: "550 235", duration: 0.2, ease: "sine.inOut", yoyo: true, repeat: ${2 * reps(0.4)} }, ${t.at + 0.2});`);
  L.push(`      tl.to("#${p}-bf", { x: 90, duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: ${reps(2.4)} }, ${t.at + 0.2});`);
  L.push(`      tl.to("#${p}-bf", { y: -26, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: ${reps(1.2)} }, ${t.at + 0.2});`);
  L.push(`      tl.to("#${p}-antL", { rotation: -9, svgOrigin: "543 182", duration: 0.7, ease: "sine.inOut", yoyo: true, repeat: ${reps(0.7)} }, ${t.at + 0.3});`);
  L.push(`      tl.to("#${p}-antR", { rotation: 9, svgOrigin: "557 182", duration: 0.7, ease: "sine.inOut", yoyo: true, repeat: ${reps(0.7)} }, ${t.at + 0.3});`);
  L.push(`      tl.to("#${p}-sun", { scale: 1.06, svgOrigin: "930 90", duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: ${reps(1.6)} }, ${t.at});`);
  [0, 1, 2, 3, 4, 5].forEach((i) => {
    const x = [110, 230, 360, 740, 870, 990][i];
    const y = [470, 495, 480, 490, 470, 495][i];
    L.push(`      tl.to("#${p}-fl${i}", { rotation: ${i % 2 ? 4 : -4}, svgOrigin: "${x} ${y}", duration: ${r2(1.1 + (i % 3) * 0.25)}, ease: "sine.inOut", yoyo: true, repeat: ${reps(1.1 + (i % 3) * 0.25)} }, ${t.at + i * 0.1});`);
  });
  return { svg, lines: L.join("\n") };
}

function fxConfetti(p, t) {
  const rnd = seeded(20261210);
  const colors = ["#ff6b81", "#ffd166", "#4ecdc4", "#7c5cff", "#ff9a3c", "#5aa9ff"];
  const pieces = Array.from({ length: 30 }, (_, i) => ({
    x: Math.round(40 + rnd() * 1020),
    w: Math.round(14 + rnd() * 12),
    h: Math.round(8 + rnd() * 10),
    c: colors[i % colors.length],
    drift: Math.round((rnd() - 0.5) * 220),
    spin: Math.round((rnd() - 0.5) * 900),
    delay: r2(rnd() * 0.9),
    dur: r2(2.8 + rnd() * 1.6),
    round: i % 4 === 0,
  }));
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 1100 520" xmlns="http://www.w3.org/2000/svg">${pieces
    .map((c, i) => `<g id="${p}-c${i}" opacity="0"><${c.round ? "circle" : "rect"} ${c.round ? `r="${c.w / 2}"` : `x="${-c.w / 2}" y="${-c.h / 2}" width="${c.w}" height="${c.h}" rx="2"`} fill="${c.c}"/></g>`)
    .join("")}</svg>`;
  const L = pieces.map((c, i) => `      tl.fromTo("#${p}-c${i}", { x: ${c.x}, y: -30, rotation: 0, opacity: 1 }, { x: ${c.x + c.drift}, y: 560, rotation: ${c.spin}, duration: ${c.dur}, ease: "power1.in" }, ${r2(t.at + c.delay)});`);
  return { svg, lines: L.join("\n") };
}

export const EXTRA_SCENES = { "butterfly-flutter": butterflyFlutter };
export const FX_SCENES = { "fx-confetti": fxConfetti };
