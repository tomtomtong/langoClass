// A hand-drawn animated scene (drawn in code, flat illustration style): "an elephant cannot jump".
// A rabbit hops three times, the elephant bends its knees and tries (and stays on the ground), two
// children cheer and bounce. Every part that moves is its own shape (arms, ears, trunk, tail, legs), so it
// moves like a drawing, not like a picture sliding about. All motions are finite (the render is seeked).
// Returns { svg, lines }: the <svg> (viewBox 0 0 1100 520, absolute coordinates, no parent transforms) and
// the GSAP lines for the scene's timeline `tl`. `p` makes the ids unique; t = { at, go, leave } in seconds.

const INK = "#26457a";
const SKIN = "#f3b88f";
const CREAM = "#f7efd9";

function kid({ p, name, x, girl }) {
  const top = girl ? "#ef7b5b" : "#f2b134";
  const bottom = girl ? "#2f9d94" : "#26457a";
  const hair = "#3b2a22";
  const arm = (side) => {
    const sx = x + side * 40;
    return `<g id="${p}-${name}-arm${side < 0 ? "L" : "R"}"><rect x="${sx - 11}" y="168" width="22" height="104" rx="11" fill="${top}"/><circle cx="${sx}" cy="170" r="16" fill="${SKIN}"/></g>`;
  };
  return `<g id="${p}-${name}">
    <rect x="${x - 29}" y="372" width="22" height="86" rx="10" fill="${SKIN}"/><rect x="${x + 7}" y="372" width="22" height="86" rx="10" fill="${SKIN}"/>
    <ellipse cx="${x - 18}" cy="462" rx="24" ry="11" fill="${bottom}"/><ellipse cx="${x + 18}" cy="462" rx="24" ry="11" fill="${bottom}"/>
    ${girl ? `<path d="M${x - 44} 322 L${x + 44} 322 L${x + 64} 392 L${x - 64} 392 Z" fill="${bottom}"/>` : `<rect x="${x - 42}" y="322" width="84" height="66" rx="10" fill="${bottom}"/>`}
    ${arm(-1)}${arm(1)}
    <rect x="${x - 40}" y="248" width="80" height="92" rx="26" fill="${top}"/>
    <g id="${p}-${name}-head">
      <circle cx="${x}" cy="206" r="46" fill="${SKIN}"/>
      ${girl ? `<path d="M${x - 50} 206 Q${x - 54} 150 ${x} 152 Q${x + 54} 150 ${x + 50} 206 Q${x + 40} 176 ${x} 176 Q${x - 40} 176 ${x - 50} 206 Z" fill="${hair}"/><circle cx="${x - 52}" cy="222" r="16" fill="${hair}"/><circle cx="${x + 52}" cy="222" r="16" fill="${hair}"/>` : `<path d="M${x - 48} 200 Q${x - 50} 150 ${x} 152 Q${x + 50} 150 ${x + 48} 200 Q${x + 34} 172 ${x} 174 Q${x - 34} 172 ${x - 48} 200 Z" fill="${hair}"/>`}
      <circle id="${p}-${name}-eyeL" cx="${x - 16}" cy="208" r="5.5" fill="${INK}"/><circle id="${p}-${name}-eyeR" cx="${x + 16}" cy="208" r="5.5" fill="${INK}"/>
      <circle cx="${x - 30}" cy="224" r="8" fill="#ef9a83" opacity=".8"/><circle cx="${x + 30}" cy="224" r="8" fill="#ef9a83" opacity=".8"/>
      <path d="M${x - 14} 226 Q${x} 242 ${x + 14} 226" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>
    </g>
  </g>`;
}

export function elephantJump(p, t) {
  const EX = 560;
  const EY = 470;
  const RX = 860;
  const K1 = 170;
  const K2 = 990;
  const life = Math.max(1, t.leave - t.at);
  const body = "#6f93b8";
  const dark = "#4f7399";
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = (i * 30 * Math.PI) / 180;
    return `<line x1="${900 + Math.cos(a) * 62}" y1="${110 + Math.sin(a) * 62}" x2="${900 + Math.cos(a) * 82}" y2="${110 + Math.sin(a) * 82}" stroke="#f5b83d" stroke-width="8" stroke-linecap="round"/>`;
  }).join("");
  const flowers = [[90, 492, "#ef7b5b"], [250, 500, "#f2b134"], [420, 494, "#ffffff"], [700, 500, "#ef7b5b"], [780, 492, "#f2b134"], [1040, 498, "#ffffff"]]
    .map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="9" fill="${c}"/><circle cx="${x}" cy="${y}" r="3.5" fill="#f5b83d"/>`).join("");
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 1100 520" xmlns="http://www.w3.org/2000/svg">
  <rect width="1100" height="520" fill="#d6ebe5"/>
  <g id="${p}-sun"><circle cx="900" cy="110" r="48" fill="#f5b83d"/><g id="${p}-rays">${rays}</g></g>
  <g id="${p}-cloud1" fill="#fff"><ellipse cx="200" cy="96" rx="72" ry="28"/><ellipse cx="250" cy="80" rx="50" ry="30"/><ellipse cx="160" cy="84" rx="40" ry="24"/></g>
  <g id="${p}-cloud2" fill="#fff"><ellipse cx="600" cy="62" rx="60" ry="22"/><ellipse cx="640" cy="50" rx="40" ry="24"/></g>
  <path d="M0 360 Q200 290 420 350 T800 340 T1100 330 V520 H0Z" fill="#a9cd86"/>
  <path d="M0 410 Q300 350 560 405 T1100 395 V520 H0Z" fill="#8db96e"/>
  <rect y="458" width="1100" height="62" fill="#f0dfb4"/>
  ${flowers}
  ${kid({ p, name: "k1", x: K1, girl: true })}
  ${kid({ p, name: "k2", x: K2, girl: false })}
  <g id="${p}-rab">
    <ellipse cx="${RX - 50}" cy="448" rx="17" ry="15" fill="${CREAM}"/>
    <g id="${p}-rabEarB"><ellipse cx="${RX + 28}" cy="372" rx="12" ry="40" fill="#e9dcc0" transform="rotate(8 ${RX + 28} 372)"/></g>
    <ellipse cx="${RX}" cy="440" rx="58" ry="38" fill="${CREAM}"/>
    <ellipse cx="${RX + 26}" cy="466" rx="26" ry="10" fill="#efe3c6"/><ellipse cx="${RX - 26}" cy="468" rx="22" ry="9" fill="#efe3c6"/>
    <circle cx="${RX + 46}" cy="404" r="31" fill="${CREAM}"/>
    <g id="${p}-rabEarF"><ellipse cx="${RX + 52}" cy="358" rx="12" ry="42" fill="${CREAM}" transform="rotate(-8 ${RX + 52} 358)"/><ellipse cx="${RX + 52}" cy="360" rx="5" ry="28" fill="#f0b8a8" transform="rotate(-8 ${RX + 52} 360)"/></g>
    <circle cx="${RX + 56}" cy="400" r="5" fill="${INK}"/><circle cx="${RX + 74}" cy="410" r="4.5" fill="#d98a7a"/>
  </g>
  <g id="${p}-dust"><circle id="${p}-d1" cx="${EX - 150}" cy="${EY}" r="22" fill="#efe3c6" opacity="0"/><circle id="${p}-d2" cx="${EX + 120}" cy="${EY}" r="26" fill="#efe3c6" opacity="0"/><circle id="${p}-d3" cx="${EX - 20}" cy="${EY + 6}" r="20" fill="#efe3c6" opacity="0"/></g>
  <g id="${p}-ele">
    <g id="${p}-tail"><path d="M${EX + 188} ${EY - 262} Q${EX + 235} ${EY - 210} ${EX + 216} ${EY - 140}" stroke="${dark}" stroke-width="14" fill="none" stroke-linecap="round"/><ellipse cx="${EX + 214}" cy="${EY - 130}" rx="12" ry="20" fill="${dark}"/></g>
    <rect x="${EX + 150}" y="${EY - 150}" width="64" height="140" rx="26" fill="${dark}"/><rect x="${EX - 10}" y="${EY - 150}" width="64" height="140" rx="26" fill="${dark}"/>
    <ellipse cx="${EX + 182}" cy="${EY - 8}" rx="40" ry="14" fill="#3f6288"/><ellipse cx="${EX + 22}" cy="${EY - 8}" rx="40" ry="14" fill="#3f6288"/>
    <rect x="${EX - 90}" y="${EY - 330}" width="290" height="210" rx="105" fill="${body}"/>
    <rect x="${EX + 100}" y="${EY - 150}" width="70" height="142" rx="28" fill="${body}"/><rect x="${EX - 80}" y="${EY - 150}" width="70" height="142" rx="28" fill="${body}"/>
    <ellipse cx="${EX + 135}" cy="${EY - 6}" rx="42" ry="14" fill="#52789f"/><ellipse cx="${EX - 45}" cy="${EY - 6}" rx="42" ry="14" fill="#52789f"/>
    <g id="${p}-head">
      <circle cx="${EX - 200}" cy="${EY - 255}" r="92" fill="${body}"/>
      <g id="${p}-trunk"><path d="M${EX - 262} ${EY - 238} Q${EX - 330} ${EY - 170} ${EX - 292} ${EY - 60} Q${EX - 282} ${EY - 30} ${EX - 254} ${EY - 40}" stroke="${body}" stroke-width="52" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M${EX - 262} ${EY - 238} Q${EX - 330} ${EY - 170} ${EX - 292} ${EY - 60}" stroke="${dark}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".35"/></g>
      <g id="${p}-ear"><ellipse cx="${EX - 150}" cy="${EY - 250}" rx="66" ry="86" fill="#5b82a8"/><ellipse cx="${EX - 146}" cy="${EY - 248}" rx="42" ry="62" fill="#7da2c6"/></g>
      <circle id="${p}-eye" cx="${EX - 238}" cy="${EY - 280}" r="9" fill="${INK}"/><circle cx="${EX - 242}" cy="${EY - 284}" r="3" fill="#fff"/>
      <circle cx="${EX - 226}" cy="${EY - 246}" r="15" fill="#ef9a83" opacity=".8"/>
    </g>
  </g>
</svg>`;

  const L = [];
  const at = t.at;
  const go = t.go;
  L.push(`      tl.fromTo("#${p}-scene", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power2.out" }, ${at});`);
  L.push(`      tl.to("#${p}-cloud1", { x: 90, duration: ${life}, ease: "none" }, ${at});`);
  L.push(`      tl.to("#${p}-cloud2", { x: -70, duration: ${life}, ease: "none" }, ${at});`);
  L.push(`      tl.to("#${p}-rays", { rotation: 50, svgOrigin: "900 110", duration: ${life}, ease: "none" }, ${at});`);
  // idle life: the kids sway a little and blink, the elephant's ear and tail drift
  for (const k of ["k1", "k2"]) {
    const kx0 = k === "k1" ? K1 : K2;
    L.push(`      tl.set("#${p}-${k}-armL", { rotation: -30, svgOrigin: "${kx0 - 40} 270" }, 0);`);
    L.push(`      tl.set("#${p}-${k}-armR", { rotation: 30, svgOrigin: "${kx0 + 40} 270" }, 0);`);
    L.push(`      tl.to("#${p}-${k}-head", { rotation: 3, svgOrigin: "${k === "k1" ? K1 : K2} 250", duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: ${2 * Math.max(0, Math.floor(life / 2.4)) + 1} }, ${at + 0.4});`);
    for (const eye of ["eyeL", "eyeR"]) L.push(`      tl.to("#${p}-${k}-${eye}", { scaleY: 0.1, svgOrigin: "${(k === "k1" ? K1 : K2) + (eye === "eyeL" ? -16 : 16)} 208", duration: 0.08, yoyo: true, repeat: 1 }, ${at + 1.3});`);
  }
  L.push(`      tl.to("#${p}-ear", { rotation: 6, svgOrigin: "${EX - 150} ${EY - 250}", duration: 1.4, ease: "sine.inOut", yoyo: true, repeat: ${2 * Math.max(0, Math.floor(life / 2.8)) + 1} }, ${at + 0.3});`);
  L.push(`      tl.to("#${p}-tail", { rotation: 10, svgOrigin: "${EX + 188} ${EY - 262}", duration: 1.1, ease: "sine.inOut", yoyo: true, repeat: ${2 * Math.max(0, Math.floor(life / 2.2)) + 1} }, ${at + 0.3});`);
  // the rabbit hops three times, ears flapping; the kids cheer on each hop
  for (let h = 0; h < 3; h += 1) {
    const t0 = go + 0.3 + h * 0.95;
    L.push(`      tl.to("#${p}-rab", { scaleY: 0.86, scaleX: 1.1, svgOrigin: "${RX} ${EY}", duration: 0.12, ease: "power1.in" }, ${t0 - 0.12});`);
    L.push(`      tl.to("#${p}-rab", { scaleY: 1.08, scaleX: 0.95, y: -235, svgOrigin: "${RX} ${EY}", duration: 0.4, ease: "power2.out" }, ${t0});`);
    L.push(`      tl.to("#${p}-rab", { scaleY: 1, scaleX: 1, y: 0, svgOrigin: "${RX} ${EY}", duration: 0.4, ease: "power2.in" }, ${t0 + 0.4});`);
    L.push(`      tl.to("#${p}-rabEarF", { rotation: -22, svgOrigin: "${RX + 52} 385", duration: 0.2, yoyo: true, repeat: 3 }, ${t0});`);
    L.push(`      tl.to("#${p}-rabEarB", { rotation: 16, svgOrigin: "${RX + 28} 395", duration: 0.2, yoyo: true, repeat: 3 }, ${t0});`);
    for (const k of ["k1", "k2"]) {
      const kx = k === "k1" ? K1 : K2;
      L.push(`      tl.to("#${p}-${k}", { y: -34, duration: 0.2, ease: "power2.out", yoyo: true, repeat: 3 }, ${t0 + 0.05});`);
      L.push(`      tl.to("#${p}-${k}-armL", { rotation: -50, svgOrigin: "${kx - 40} 270", duration: 0.2, yoyo: true, repeat: 3 }, ${t0});`);
      L.push(`      tl.to("#${p}-${k}-armR", { rotation: 50, svgOrigin: "${kx + 40} 270", duration: 0.2, yoyo: true, repeat: 3 }, ${t0});`);
    }
  }
  // the elephant bends its knees, tries to jump, and stays on the ground; dust puffs, the trunk swings
  const e0 = go + 3.4;
  for (let n = 0; n < 3; n += 1) {
    const t0 = e0 + n * 0.85;
    L.push(`      tl.to("#${p}-ele", { scaleY: 0.9, scaleX: 1.03, svgOrigin: "${EX} ${EY}", duration: 0.3, ease: "sine.inOut" }, ${t0});`);
    L.push(`      tl.to("#${p}-ele", { scaleY: 1, scaleX: 1, y: ${-14 - n * 8}, svgOrigin: "${EX} ${EY}", duration: 0.2, ease: "power2.out" }, ${t0 + 0.3});`);
    L.push(`      tl.to("#${p}-ele", { y: 0, duration: 0.2, ease: "power2.in" }, ${t0 + 0.5});`);
    L.push(`      tl.to("#${p}-trunk", { rotation: -28, svgOrigin: "${EX - 262} ${EY - 238}", duration: 0.25, ease: "power2.out", yoyo: true, repeat: 1 }, ${t0 + 0.28});`);
    L.push(`      tl.fromTo("#${p}-d1", { opacity: 0.9, scale: 0.4, svgOrigin: "${EX - 150} ${EY}" }, { opacity: 0, scale: 1.8, duration: 0.5, ease: "power1.out" }, ${t0 + 0.7});`);
    L.push(`      tl.fromTo("#${p}-d2", { opacity: 0.9, scale: 0.4, svgOrigin: "${EX + 120} ${EY}" }, { opacity: 0, scale: 1.8, duration: 0.5, ease: "power1.out" }, ${t0 + 0.7});`);
  }
  // a shrug at the end: the ear droops, the trunk waves "no"
  const e1 = e0 + 3 * 0.85 + 0.1;
  L.push(`      tl.to("#${p}-trunk", { rotation: 14, svgOrigin: "${EX - 262} ${EY - 238}", duration: 0.3, ease: "sine.inOut", yoyo: true, repeat: 3 }, ${e1});`);
  L.push(`      tl.to("#${p}-head", { rotation: -4, svgOrigin: "${EX - 160} ${EY - 200}", duration: 0.3, ease: "sine.inOut", yoyo: true, repeat: 3 }, ${e1});`);
  return { svg, lines: L.join("\n"), revealStillAt: e1 + 1.2 };
}
