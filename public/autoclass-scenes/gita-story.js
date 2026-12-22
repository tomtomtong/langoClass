import { sprite, pose } from "./story-poses.js";
// The story cards of Little Gita, Episode 1, The Courage to Try (lessons/little-gita-1-courage-to-try.json), animated
// the way the AI scam course is (ai-scam.js): the course's own cast (Ari, Ira and VIVANA, cut out of its Poster Vector
// art) as paper cut-outs on the course's own poster backgrounds, in its saffron, ivory, teal and navy. Live player only.
//   gita-race-news     Ari walks in with his little robot: he wants to race, then worries he will lose; Ira has an idea
//   gita-bridge        plank by plank the bridge falls, twice; the third try stands
//   gita-gate          the last gate is locked; Ari pauses and breathes; VIVANA's key, a different way, opens it
//   gita-verse-light   golden light; a scroll unrolls with Bhagavad Gita 2.47
//   gita-effort        two cards: my effort (I control it) and the result (I can't); Ari chooses effort
//   gita-lamp          Ari and Ira reach the lamp: it lights up, the Lamp of Effort
import { BOOK_A } from "./ai-scam.js";

const { r2, yoyos, drawOn, paper, emotes, breathe, hop, tilt, lean, talk, shake, walkIn, emote, pop, fade, bob, bubble, pill,
  pillIn, burst, confetti, tick, shell, start } = BOOK_A;

const ART = "/assets/autoclass/little-gita";
const NAVY = "#14304A", TEAL = "#0F6E6E", SAFFRON = "#F4A51C", IVORY = "#FFF6E3", MAROON = "#8E2F3C";
const FONT = `font-family="Nunito, sans-serif" font-weight="900"`;
const DEVA = `font-family="'Noto Sans Devanagari', 'Kohinoor Devanagari', 'Mangal', sans-serif" font-weight="700"`;

function who(p, name, x, y, h, flip = false, initial = 0) {
  const id = `${p}-${name}`;
  return `<g transform="translate(${x} ${y})"><g id="${id}">${paper(p, sprite(p, name, h, flip, initial))}${emotes(id, h)}</g></g>`;
}
const q = (p, name) => `#${p}-${name}`;
// VIVANA, the flying guide, centred at (x, y), s wide; -glow is the light around her.
const vivana = (p, x, y, s = 150) => `<g transform="translate(${x} ${y})"><g id="${p}-viv"><circle id="${p}-viv-glow" r="${r2(s * 0.62)}" fill="#ffe7a0" opacity="0"/>${sprite(p, "vivana", s)}</g></g>`;
// The course's own poster, filling the card.
const poster = (p, name) => `<g id="${p}-bg"><image href="${ART}/bg-${name}.webp" x="-20" y="-96" width="1140" height="641" preserveAspectRatio="xMidYMid slice"/></g>`;
// The ivory story page with saffron and teal paper shapes at the edges.
const ivory = (p) => `<g id="${p}-bg"><rect x="-40" y="-40" width="1180" height="600" fill="${IVORY}"/><rect x="-40" y="-40" width="1180" height="600" filter="url(#${p}-pageGrain)"/></g>
  <g filter="url(#${p}-paperF)"><path d="M-30 420 Q30 370 90 420 Q120 470 80 540 L-30 540Z" fill="${SAFFRON}"/><path d="M1130 110 Q1060 90 1040 150 Q1030 220 1130 230Z" fill="${TEAL}"/><path d="M1130 380 Q1070 370 1060 430 Q1060 490 1130 500Z" fill="${MAROON}"/></g>`;
const say = (p, id, x, y, w, tx, text, size = 30) =>
  bubble(p, id, x, y, w, 70, tx, `<text x="${x + w / 2}" y="${y + 46}" text-anchor="middle" font-size="${size}" ${FONT} fill="${NAVY}">${text}</text>`, IVORY);
// Ari's little racing robot, wheels on the ground at (x, y).
const robot = (id, x, y, s = 1) => `<g id="${id}"><g transform="translate(${x} ${y}) scale(${s})">
  <circle cx="-26" cy="-14" r="14" fill="${NAVY}"/><circle cx="26" cy="-14" r="14" fill="${NAVY}"/><circle cx="-26" cy="-14" r="5" fill="${SAFFRON}"/><circle cx="26" cy="-14" r="5" fill="${SAFFRON}"/>
  <rect x="-46" y="-70" width="92" height="52" rx="14" fill="${TEAL}"/><rect x="-30" y="-110" width="60" height="42" rx="12" fill="${IVORY}"/>
  <circle cx="-12" cy="-90" r="6" fill="${NAVY}"/><circle cx="12" cy="-90" r="6" fill="${NAVY}"/><path d="M0 -110 L0 -124" stroke="${NAVY}" stroke-width="4"/><circle id="${id}-bulb" cx="0" cy="-128" r="7" fill="${SAFFRON}"/>
  <text x="0" y="-36" text-anchor="middle" font-size="22" ${FONT} fill="${IVORY}">1</text></g></g>`;
const splash = (id, x, y) => `<g id="${id}" opacity="0">${[-30, 0, 30].map((dx, i) => `<path d="M${x + dx} ${y} Q${x + dx * 1.6} ${y - 40 - i % 2 * 14} ${x + dx * 2} ${y - 6}" fill="none" stroke="#bfe8f5" stroke-width="7" stroke-linecap="round"/>`).join("")}</g>`;
const rays = (id, x, y, r = 260, n = 12) => `<g id="${id}" opacity="0">${[...Array(n).keys()].map((i) =>
  `<path d="M${x} ${y} L${r2(x + Math.cos((i / n) * Math.PI * 2) * r - Math.sin((i / n) * Math.PI * 2) * 22)} ${r2(y + Math.sin((i / n) * Math.PI * 2) * r + Math.cos((i / n) * Math.PI * 2) * 22)} L${r2(x + Math.cos((i / n) * Math.PI * 2) * r + Math.sin((i / n) * Math.PI * 2) * 22)} ${r2(y + Math.sin((i / n) * Math.PI * 2) * r - Math.cos((i / n) * Math.PI * 2) * 22)}Z" fill="#ffe7a0" opacity="0.55"/>`).join("")}</g>`;
const key = (id, x, y) => `<g id="${id}" opacity="0"><g transform="translate(${x} ${y})"><circle r="20" fill="${SAFFRON}" stroke="${NAVY}" stroke-width="4"/><circle r="7" fill="${IVORY}"/><path d="M20 0 L62 0 M48 0 L48 14 M58 0 L58 11" stroke="${NAVY}" stroke-width="7" stroke-linecap="round"/></g></g>`;
const padlock = (id, x, y) => `<g id="${id}"><path id="${id}-arc" d="M${x - 20} ${y - 4} L${x - 20} ${y - 22} Q${x - 20} ${y - 44} ${x} ${y - 44} Q${x + 20} ${y - 44} ${x + 20} ${y - 22} L${x + 20} ${y - 4}" fill="none" stroke="${NAVY}" stroke-width="8" stroke-linecap="round"/><rect x="${x - 30}" y="${y - 6}" width="60" height="48" rx="9" fill="${SAFFRON}" stroke="${NAVY}" stroke-width="4"/><circle cx="${x}" cy="${y + 16}" r="6" fill="${NAVY}"/></g>`;

// ---------------------------------------------------------------------------------------------------------------
function raceNewsScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${poster(p, "valley")}
    ${who(p, "ari", 360, 510, 320)}
    ${paper(p, robot(`${p}-bot`, 520, 505, 0.95))}
    ${who(p, "ira", 820, 510, 320, true, 1)}
    ${vivana(p, 1010, 215, 132)}
    ${say(p, `${p}-s1`, 120, 30, 400, 330, "I want to join the race!")}
    ${say(p, `${p}-s2`, 150, 30, 330, 330, "What if I lose?")}
    ${say(p, `${p}-s3`, 560, 60, 390, 800, "Let's go on an adventure!")}
    ${pill(p, `${p}-pill`, 600, 160, "3 challenges ahead!", TEAL, 30)}`);
  pose(L, p, "vivana", g + 0.2, "curious");
  pose(L, p, "ari", g + 2.2, "worry");
  pose(L, p, "vivana", g + 2.4, "worry");
  pose(L, p, "ira", g + 5, "idea");
  pose(L, p, "vivana", g + 5.15, "wink");
  pose(L, p, "ari", g + 5.55, "ready");
  pose(L, p, "ira", g + 6.1, "encourage");
  pose(L, p, "vivana", g + 6.25, "smile");
  drawOn(L, p, t);
  bob(L, `#${p}-viv`, t.at, t, -10, 1.3);
  walkIn(L, q(p, "ari"), -500, t.at, 1.4);
  walkIn(L, `#${p}-bot`, -500, t.at, 1.4);
  breathe(L, q(p, "ari"), t.at + 1.5, t);
  L.push(`      tl.fromTo("#${p}-bot-bulb", { opacity: 1 }, { opacity: 0.3, duration: 0.4, yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - t.at), 0.8)}, immediateRender: false }, ${t.at});`);
  L.push(`      tl.set("${q(p, "ira")}", { opacity: 0 }, ${t.at});`);
  // go: Ari says he wants to race and hops; then the wobble: what if I lose?; Ira walks in with her idea
  pop(L, `#${p}-s1`, g + 0.2);
  hop(L, q(p, "ari"), g + 0.3, 30, 2);
  hop(L, `#${p}-bot`, g + 0.45, 18, 2);
  L.push(`tl.set("${q(p, "ari")}", { y: 0 }, ${r2(g + 1.35)});`);
  fade(L, `#${p}-s1`, g + 2, 0, 0.2);
  pop(L, `#${p}-s2`, g + 2.2);
  emote(L, q(p, "ari"), "sad", g + 2.3, g + 5.35);
  fade(L, `#${p}-s2`, g + 4.9, 0, 0.25);
  lean(L, q(p, "ari"), g + 2.3, -4);
  L.push(`      tl.set("${q(p, "ira")}", { opacity: 1 }, ${r2(g + 3.6)});`);
  walkIn(L, q(p, "ira"), 500, g + 3.6, 1.3);
  pop(L, `#${p}-s3`, g + 5);
  emote(L, q(p, "ira"), "wow", g + 5);
  L.push(`      tl.to("${q(p, "ari")}", { rotation: 0, duration: 0.3 }, ${r2(g + 5.4)});`);
  emote(L, q(p, "ari"), "love", g + 5.6);
  pillIn(L, `#${p}-pill`, g + 5.9);
  return { svg, lines: L.join("\n") };
}

function bridgeScene(p, t) {
  const { L, g } = start(t);
  const planks = (k) => `<g id="${p}-b${k}" opacity="0">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${560 + i * 58}" y="332" width="52" height="26" rx="6" fill="#b07a45" stroke="${NAVY}" stroke-width="3" transform="rotate(${(i % 2 ? 3 : -3) * (k === 2 ? 0 : 1)} ${586 + i * 58} 345)"/>`).join("")}
    <rect x="552" y="318" width="360" height="12" rx="6" fill="#8a5a34"/></g>`;
  const svg = shell(p, `${poster(p, "bridge")}
    ${paper(p, planks(0) + planks(1) + planks(2))}
    ${splash(`${p}-sp0`, 720, 420)}${splash(`${p}-sp1`, 760, 420)}
    ${[1, 2, 3].map((n, i) => `<g id="${p}-n${i}" opacity="0" filter="url(#${p}-soft)"><circle cx="${600 + i * 100}" cy="90" r="34" fill="${i === 2 ? TEAL : MAROON}" stroke="#fff" stroke-width="4"/><text x="${600 + i * 100}" y="103" text-anchor="middle" font-size="36" ${FONT} fill="#fff">${n}</text></g>`).join("")}
    ${tick(`${p}-ok`, 940, 290)}
    ${who(p, "ira", 1010, 515, 260, true)}
    ${pill(p, `${p}-pill`, 640, 470, "Try again with a new idea!", SAFFRON, 30, NAVY)}`);
  pose(L, p, "ira", g + 2, "worry");
  pose(L, p, "ira", g + 2.7, "read");
  pose(L, p, "ira", g + 4.25, "worry");
  pose(L, p, "ira", g + 4.72, "idea");
  pose(L, p, "ira", g + 5.45, "encourage");
  drawOn(L, p, t);
  breathe(L, q(p, "ira"), t.at, t);
  // go: try 1 drops in, wobbles, falls with a splash; try 2 the same; try 3 stands
  const tryOnce = (k, at, falls) => {
    pop(L, `#${p}-n${k}`, at);
    L.push(`      tl.fromTo("#${p}-b${k}", { opacity: 0, y: -60 }, { opacity: 1, y: 0, duration: 0.45, ease: "bounce.out" }, ${r2(at + 0.1)});`);
    if (falls) {
      L.push(`      tl.to("#${p}-b${k}", { rotation: 4, transformOrigin: "50% 50%", duration: 0.12, yoyo: true, repeat: 5 }, ${r2(at + 0.7)});`);
      L.push(`      tl.to("#${p}-b${k}", { y: 120, rotation: 14, opacity: 0, duration: 0.5, ease: "power2.in" }, ${r2(at + 1.45)});`);
      L.push(`      tl.fromTo("#${p}-sp${k}", { opacity: 0, scale: 0.4, transformOrigin: "50% 100%" }, { opacity: 1, scale: 1, duration: 0.3, yoyo: true, repeat: 1 }, ${r2(at + 1.8)});`);
      emote(L, q(p, "ira"), "sad", at + 1.9, at + 2.5);
    }
  };
  tryOnce(0, g + 0.1, true);
  tryOnce(1, g + 2.4, true);
  tryOnce(2, g + 4.7, false);
  L.push(`      tl.to("#${p}-b2", { scale: 1.03, transformOrigin: "50% 50%", duration: 0.3, yoyo: true, repeat: 1 }, ${r2(g + 5.4)});`);
  pop(L, `#${p}-ok`, g + 5.4);
  emote(L, q(p, "ira"), "love", g + 5.5);
  hop(L, q(p, "ira"), g + 5.5, 28, 3);
  pillIn(L, `#${p}-pill`, g + 5.9);
  return { svg, lines: L.join("\n") };
}

function gateScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${poster(p, "gate")}
    ${rays(`${p}-rays`, 550, 300, 420)}
    <circle id="${p}-ring" cx="550" cy="340" r="62" fill="none" stroke="#e0393e" stroke-width="6" stroke-dasharray="10 7" opacity="0"/>
    ${paper(p, padlock(`${p}-lock`, 550, 336))}
    ${who(p, "ari", 250, 510, 300)}
    ${vivana(p, 900, 130, 140)}
    ${key(`${p}-key`, 880, 150)}
    ${pill(p, `${p}-p1`, 250, 140, "Pause. Breathe.", TEAL, 30)}
    ${pill(p, `${p}-p2`, 550, 470, "Try a different way", SAFFRON, 32, NAVY)}`);
  pose(L, p, "ari", g + 1.2, "worry");
  pose(L, p, "vivana", g + 1.3, "worry");
  pose(L, p, "ari", g + 2.25, "breathe");
  pose(L, p, "vivana", g + 2.4, "calm");
  pose(L, p, "vivana", g + 3.6, "wink");
  pose(L, p, "ari", g + 4.15, "ready");
  pose(L, p, "vivana", g + 4.45, "curious");
  pose(L, p, "ari", g + 5.55, "cheer");
  pose(L, p, "vivana", g + 5.65, "stars");
  drawOn(L, p, t);
  bob(L, `#${p}-viv`, t.at, t, -10, 1.3);
  breathe(L, q(p, "ari"), t.at, t);
  // go: Ari pushes the gate: locked; he pauses and breathes; VIVANA's key, a different way, opens it and light pours out
  lean(L, q(p, "ari"), g + 0.2, 8);
  shake(L, q(p, "ari"), g + 0.5, 9);
  shake(L, `#${p}-lock`, g + 0.5, 9);
  L.push(`      tl.fromTo("#${p}-ring", { opacity: 0 }, { opacity: 1, duration: 0.2, yoyo: true, repeat: 5 }, ${r2(g + 0.6)});`);
  emote(L, q(p, "ari"), "sad", g + 1.4, g + 2.6);
  L.push(`      tl.to("${q(p, "ari")}", { rotation: 0, duration: 0.3 }, ${r2(g + 2)});`);
  pillIn(L, `#${p}-p1`, g + 2.3);
  L.push(`      tl.to("${q(p, "ari")}", { scale: 1.05, transformOrigin: "50% 100%", duration: 0.9, ease: "sine.inOut", yoyo: true, repeat: 1 }, ${r2(g + 2.4)});`);
  L.push(`      tl.to("#${p}-viv-glow", { opacity: 0.8, duration: 0.4, yoyo: true, repeat: 3 }, ${r2(g + 3.6)});`);
  L.push(`      tl.to("#${p}-key", { opacity: 1, duration: 0.2 }, ${r2(g + 3.9)});`);
  L.push(`      tl.to("#${p}-key", { x: -350, y: 200, rotation: 360, duration: 1.1, ease: "power2.inOut" }, ${r2(g + 4)});`);
  L.push(`      tl.to("#${p}-lock-arc", { y: -16, duration: 0.3, ease: "back.out(3)" }, ${r2(g + 5.1)});`);
  L.push(`      tl.to("#${p}-lock, #${p}-key", { y: "+=150", rotation: 25, opacity: 0, duration: 0.6, ease: "power2.in" }, ${r2(g + 5.45)});`);
  L.push(`      tl.fromTo("#${p}-rays", { opacity: 0, scale: 0.3, rotation: 0, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, rotation: 20, duration: 1.2, ease: "power2.out" }, ${r2(g + 5.5)});`);
  emote(L, q(p, "ari"), "wow", g + 5.6);
  hop(L, q(p, "ari"), g + 5.6, 28, 2);
  pillIn(L, `#${p}-p2`, g + 6);
  return { svg, lines: L.join("\n") };
}

function verseLightScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${poster(p, "valley")}
    <rect id="${p}-dim" x="-40" y="-40" width="1180" height="600" fill="${NAVY}" opacity="0"/>
    ${rays(`${p}-rays`, 550, 140, 520, 14)}
    ${vivana(p, 550, 120, 130)}
    <g id="${p}-scroll" opacity="0">${paper(p, `<rect x="250" y="210" width="600" height="190" rx="18" fill="${IVORY}"/><rect x="232" y="196" width="36" height="218" rx="16" fill="#c98b3a"/><rect x="832" y="196" width="36" height="218" rx="16" fill="#c98b3a"/>`)}
      <text x="550" y="290" text-anchor="middle" font-size="48" ${DEVA} fill="${MAROON}">कर्मण्येवाधिकारस्ते</text>
      <text x="550" y="352" text-anchor="middle" font-size="30" ${FONT} fill="${NAVY}">You have a right to action alone</text></g>
    ${who(p, "ari", 120, 515, 250)}${who(p, "ira", 985, 515, 250, true)}
    ${pill(p, `${p}-pill`, 550, 460, "Bhagavad Gita 2.47", TEAL, 32)}
    ${burst(p, L, "sp", 550, 120, g + 0.6, 8, 160)}`);
  pose(L, p, "vivana", g, "blink");
  pose(L, p, "ira", g + 0.4, "read");
  pose(L, p, "ari", g + 0.65, "breathe");
  pose(L, p, "vivana", g + 1.2, "stars");
  pose(L, p, "ari", g + 2.35, "ready");
  pose(L, p, "ira", g + 2.6, "idea");
  pose(L, p, "vivana", g + 3.5, "smile");
  drawOn(L, p, t);
  bob(L, `#${p}-viv`, t.at, t, -8, 1.3);
  breathe(L, q(p, "ari"), t.at, t);
  breathe(L, q(p, "ira"), t.at + 0.3, t);
  // go: the valley dims, VIVANA glows, golden light spreads; an old scroll unrolls with the verse
  L.push(`      tl.to("#${p}-dim", { opacity: 0.35, duration: 0.6 }, ${r2(g)});`);
  L.push(`      tl.to("#${p}-viv-glow", { opacity: 0.9, duration: 0.5 }, ${r2(g + 0.3)});`);
  L.push(`      tl.fromTo("#${p}-rays", { opacity: 0, scale: 0.2, rotation: 0, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, rotation: 25, duration: 1.4, ease: "power2.out" }, ${r2(g + 0.5)});`);
  L.push(`      tl.fromTo("#${p}-scroll", { opacity: 0, scaleX: 0.08, transformOrigin: "50% 50%" }, { opacity: 1, scaleX: 1, duration: 1, ease: "power2.out" }, ${r2(g + 1.6)});`);
  emote(L, q(p, "ari"), "wow", g + 2.4);
  emote(L, q(p, "ira"), "wow", g + 2.6);
  pillIn(L, `#${p}-pill`, g + 3);
  return { svg, lines: L.join("\n") };
}

function effortScene(p, t) {
  const { L, g } = start(t);
  const card = (id, x, bg, title, inner, sub) => `<g id="${id}" opacity="0">${paper(p, `<rect x="${x - 170}" y="70" width="340" height="300" rx="28" fill="${bg}"/>`)}
    <text x="${x}" y="130" text-anchor="middle" font-size="40" ${FONT} fill="#fff">${title}</text>${inner}
    <text x="${x}" y="345" text-anchor="middle" font-size="28" ${FONT} fill="#fff">${sub}</text></g>`;
  const heartHands = `<path d="M330 290 C250 240 270 175 330 205 C390 175 410 240 330 290Z" fill="${SAFFRON}" stroke="#fff" stroke-width="5"/>`;
  const svg = shell(p, `${ivory(p)}
    ${card(`${p}-c0`, 330, TEAL, "My effort", heartHands, "I can control it")}
    ${card(`${p}-c1`, 770, NAVY, "The result", `<text x="770" y="290" text-anchor="middle" font-size="130" ${FONT} fill="${SAFFRON}">?</text>`, "I can't always control it")}
    ${tick(`${p}-ok`, 470, 90)}
    ${who(p, "ari", 120, 515, 260)}
    ${pill(p, `${p}-pill`, 550, 460, "Do your best. Never stop trying.", MAROON, 30)}`);
  pose(L, p, "ari", g + 1.9, "worry");
  pose(L, p, "ari", g + 3, "breathe");
  pose(L, p, "ari", g + 3.92, "cheer");
  pose(L, p, "ari", g + 5.35, "ready");
  drawOn(L, p, t);
  breathe(L, q(p, "ari"), t.at, t);
  // go: the two cards come in; the result card wobbles (it might go either way); Ari picks his effort
  L.push(`      tl.fromTo("#${p}-c0", { opacity: 0, y: 40, scale: 0.6, transformOrigin: "50% 50%" }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.8)" }, ${r2(g + 0.2)});`);
  L.push(`      tl.fromTo("#${p}-c1", { opacity: 0, y: 40, scale: 0.6, transformOrigin: "50% 50%" }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.8)" }, ${r2(g + 1.2)});`);
  tilt(L, `#${p}-c1`, g + 2, 4, 5);
  emote(L, q(p, "ari"), "q", g + 2, g + 3.4);
  L.push(`      tl.to("#${p}-c0", { scale: 1.08, transformOrigin: "50% 50%", duration: 0.3, yoyo: true, repeat: 1 }, ${r2(g + 3.6)});`);
  pop(L, `#${p}-ok`, g + 3.7);
  L.push(`      tl.to("#${p}-c1", { opacity: 0.55, duration: 0.4 }, ${r2(g + 3.8)});`);
  emote(L, q(p, "ari"), "love", g + 4);
  hop(L, q(p, "ari"), g + 4, 28, 2);
  pillIn(L, `#${p}-pill`, g + 4.4);
  return { svg, lines: L.join("\n") };
}

function lampScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${poster(p, "lamp")}
    <circle id="${p}-glow" cx="556" cy="185" r="80" fill="#ffd77a" opacity="0"/>
    ${who(p, "ari", 300, 520, 290)}${who(p, "ira", 880, 520, 290, true)}
    ${vivana(p, 950, 110, 120)}
    ${pill(p, `${p}-pill`, 556, 50, "Lamp of Effort", SAFFRON, 36, NAVY)}
    ${burst(p, L, "sp", 556, 185, g + 2.4, 8, 150)}
    ${confetti(p, L, g + 2.8)}`);
  pose(L, p, "vivana", g + 0.4, "curious");
  pose(L, p, "ira", g + 1.65, "read");
  pose(L, p, "vivana", g + 2.35, "stars");
  pose(L, p, "ari", g + 2.75, "cheer");
  pose(L, p, "ira", g + 2.9, "encourage");
  pose(L, p, "vivana", g + 3.85, "love");
  drawOn(L, p, t);
  bob(L, `#${p}-viv`, t.at, t, -10, 1.3);
  // go: Ari and Ira walk up to the lamp; it glows bright; sparkles, confetti, the Lamp of Effort
  walkIn(L, q(p, "ari"), -420, g + 0.1, 1.4);
  walkIn(L, q(p, "ira"), 420, g + 0.3, 1.4);
  L.push(`      tl.fromTo("#${p}-glow", { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" }, { opacity: 0.85, scale: 1, duration: 0.8, ease: "power2.out" }, ${r2(g + 1.8)});`);
  L.push(`      tl.to("#${p}-glow", { scale: 1.18, opacity: 0.6, transformOrigin: "50% 50%", duration: 0.7, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 2.6), 1.4)} }, ${r2(g + 2.6)});`);
  pillIn(L, `#${p}-pill`, g + 2.5);
  ["ari", "ira"].forEach((w, i) => { emote(L, q(p, w), "love", g + 2.7 + i * 0.15); hop(L, q(p, w), g + 2.8 + i * 0.15, 30, 3); });
  return { svg, lines: L.join("\n") };
}

export const GITA_STORY_SCENES = {
  "gita-race-news": raceNewsScene,
  "gita-bridge": bridgeScene,
  "gita-gate": gateScene,
  "gita-verse-light": verseLightScene,
  "gita-effort": effortScene,
  "gita-lamp": lampScene,
};
