// A hand-drawn animated scene: a seahorse dad has the babies. The babies pop out of his belly pouch one
// by one and float away, bobbing; he nods, his fin flutters, bubbles rise. Finite motions only.
// Same contract as elephant-jump.mjs: { svg, lines } for viewBox 0 0 1100 520.
const INK = "#26457a";
const DAD = "#f2b134";
const FIN = "#ef7b5b";

function baby(p, i, x, y, color) {
  // tiny seahorse drawn around (x, y), centred on the pouch when hidden
  return `<g id="${p}-baby${i}"><path d="M${x} ${y + 8} Q${x + 18} ${y + 34} ${x + 2} ${y + 54} Q${x - 10} ${y + 66} ${x + 4} ${y + 74}" stroke="${color}" stroke-width="14" fill="none" stroke-linecap="round"/><ellipse cx="${x}" cy="${y + 20}" rx="15" ry="24" fill="${color}"/><circle cx="${x - 4}" cy="${y - 10}" r="15" fill="${color}"/><rect x="${x - 34}" y="${y - 14}" width="26" height="9" rx="4.5" fill="${color}"/><circle cx="${x - 2}" cy="${y - 13}" r="3.2" fill="${INK}"/></g>`;
}

export function seahorseDad(p, t) {
  const life = Math.max(1, t.leave - t.at);
  const POUCH = [610, 330];
  const spots = [[790, 150, "#ef7b5b"], [900, 270, "#2f9d94"], [800, 380, "#e77a9c"], [960, 130, "#8a6fcf"]];
  const bubbles = [[120, 450], [250, 480], [480, 470], [700, 490], [1040, 460]]
    .map(([x, y], i) => `<circle id="${p}-bub${i}" cx="${x}" cy="${y}" r="${10 + (i % 3) * 5}" fill="none" stroke="#d6f3f0" stroke-width="4" opacity="0"/>`).join("");
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 1100 520" xmlns="http://www.w3.org/2000/svg">
  <rect width="1100" height="520" fill="#9ad7d3"/><rect y="250" width="1100" height="270" fill="#7fc7c6"/><rect y="410" width="1100" height="110" fill="#66b3b6"/>
  <g opacity=".14" fill="#fff"><path d="M200 0 L290 0 L170 520 L40 520Z"/><path d="M820 0 L880 0 L800 520 L690 520Z"/></g>
  <path d="M0 495 Q220 468 430 492 T820 488 T1100 482 V520 H0Z" fill="#f0dfb4"/>
  <g fill="#ef7b5b"><path d="M80 520 Q60 470 90 440 Q70 420 100 392 Q112 440 130 460 Q128 495 118 520Z"/><path d="M1010 520 Q990 480 1016 452 Q1000 430 1030 405 Q1042 450 1060 470 Q1052 500 1046 520Z"/></g>
  ${bubbles}
  ${spots.map(([x, y, c], i) => baby(p, i, POUCH[0], POUCH[1] - 6, c)).join("")}
  <g id="${p}-dad">
    <path d="M610 400 Q640 470 592 488 Q556 502 574 472 Q584 452 612 460" stroke="${DAD}" stroke-width="30" fill="none" stroke-linecap="round" opacity="0"/>
    <path d="M540 200 Q640 230 650 320 Q656 400 590 440 Q548 466 574 492 Q598 510 628 488" stroke="${DAD}" stroke-width="74" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <circle id="${p}-pouch" cx="${POUCH[0]}" cy="${POUCH[1]}" r="66" fill="#f7d58a"/><circle cx="${POUCH[0]}" cy="${POUCH[1]}" r="66" fill="none" stroke="#e4a93c" stroke-width="6"/>
    <g id="${p}-fin"><ellipse cx="690" cy="300" rx="22" ry="56" fill="${FIN}" transform="rotate(14 690 300)"/><ellipse cx="702" cy="296" rx="12" ry="40" fill="#f7a58d" transform="rotate(14 702 296)"/></g>
    <g id="${p}-head">
      <circle cx="520" cy="170" r="62" fill="${DAD}"/>
      <rect x="400" y="168" width="110" height="34" rx="17" fill="${DAD}" transform="rotate(14 460 185)"/>
      <path d="M508 112 Q520 80 540 110 Q556 72 572 114 Q590 90 590 130Z" fill="${FIN}"/>
      <circle cx="515" cy="158" r="12" fill="#fff"/><circle cx="518" cy="160" r="6.5" fill="${INK}"/>
      <circle cx="540" cy="196" r="14" fill="#ef9a83" opacity=".75"/>
      <path d="M452 196 Q470 208 488 196" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round" transform="rotate(14 460 185)"/>
    </g>
  </g>
</svg>`;
  const L = [];
  L.push(`      tl.fromTo("#${p}-scene", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power2.out" }, ${t.at});`);
  L.push(`      tl.to("#${p}-dad", { y: -10, duration: 1.3, ease: "sine.inOut", yoyo: true, repeat: ${2 * Math.floor(life / 2.6) + 1} }, ${t.at + 0.3});`);
  L.push(`      tl.to("#${p}-fin", { scaleY: 0.82, rotation: 8, svgOrigin: "690 350", duration: 0.28, ease: "sine.inOut", yoyo: true, repeat: ${2 * Math.floor(life / 0.56) + 1} }, ${t.at + 0.2});`);
  L.push(`      tl.to("#${p}-head", { rotation: 5, svgOrigin: "560 230", duration: 0.7, ease: "sine.inOut", yoyo: true, repeat: ${2 * Math.floor(life / 1.4) + 1} }, ${t.at + 0.4});`);
  for (let i = 0; i < 5; i += 1) L.push(`      tl.fromTo("#${p}-bub${i}", { y: 0, opacity: 0.9 }, { y: -440, opacity: 0, duration: 3.4, ease: "none" }, ${Math.round((t.at + 0.4 + i * 0.85) * 100) / 100});`);
  // the babies start hidden in the pouch, then each one pops out and floats to its place, bobbing
  spots.forEach(([x, y], i) => {
    const t0 = Math.round((t.go + 0.2 + i * 0.75) * 100) / 100;
    L.push(`      tl.set("#${p}-baby${i}", { scale: 0, opacity: 0, svgOrigin: "${POUCH[0]} ${POUCH[1]}" }, 0);`);
    L.push(`      tl.to("#${p}-baby${i}", { opacity: 1, scale: 1, x: ${x - POUCH[0]}, y: ${y - POUCH[1]}, svgOrigin: "${POUCH[0]} ${POUCH[1]}", duration: 0.9, ease: "back.out(1.3)" }, ${t0});`);
    L.push(`      tl.to("#${p}-pouch", { scale: 1.1, svgOrigin: "${POUCH[0]} ${POUCH[1]}", duration: 0.15, yoyo: true, repeat: 1 }, ${t0});`);
    L.push(`      tl.to("#${p}-baby${i}", { rotation: ${i % 2 ? 8 : -8}, duration: 0.8, ease: "sine.inOut", yoyo: true, repeat: ${2 * Math.floor(Math.max(1, t.leave - t0 - 1) / 1.6) + 1} }, ${Math.round((t0 + 0.9) * 100) / 100});`);
  });
  return { svg, lines: L.join("\n"), revealStillAt: t.go + 3.4 };
}
