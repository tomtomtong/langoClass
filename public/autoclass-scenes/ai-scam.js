// The animated paper-craft scenes of 「AI 呃人偵探隊」, the AI scam storytelling course
// (autoclass-video/lessons/ai-scam-story-*.json), for the live player (public/autoclass-scene-frame.html).
// Same contract as the other scenes: make(p, { at, go, leave }) gives { svg, lines }, where `lines` are GSAP
// timeline calls on `tl`; every motion is finite.
//
// The look follows the Lango Book A story videos: painted paper-craft rooms (public/assets/autoclass/ai-scam/bg-*.webp,
// the Book A backgrounds) with a slow push-in, the real Lango cast (kid-*.webp, tommy-*.webp, cut from
// public/assets/characters and Uncle Tommy's stills) as paper cut-outs with a cream border, grain and a cast shadow
// (the Book A "paperF" filter), cream speech bubbles and colour pills, Book A sparkles and confetti. Props are cut
// paper too. Everything is laid by 0.6 s (the still picture a held or reduced-motion frame shows).
//
// Story cards (fact, viewBox 1100 x 520, the action kept between x 150 and 950):
//   Lesson 1, a cloned voice
//   scam-dan-call        Dan at home: the phone rings, "Jessica" is calling, her voice wave pulses; Dan is worried
//   scam-voice-clone     three seconds of Jessica's real video go into an AI box, and the same wave comes out of a phone
//   scam-call-back       Chris holds up a stop hand, Dan hangs up and calls Jessica's own number: the real Jessica smiles
//   Lesson 2, a deepfake video
//   scam-tommy-video     Ryan's tablet: "Uncle Tommy" gives away money; coins fly, a LOGIN button pulses, Ryan cheers
//   scam-deepfake-clues  a magnifier rings the clues on the fake Tommy: mouth, eyes, six fingers, a warped edge
//   scam-real-tommy      the real Tommy turns out his empty pockets; Ryan blushes, Chris laughs
//   Lesson 3, a fake website
//   scam-cheap-ticket    Chris at his desk: a ticket ad, $6800 struck out, $380 and a racing clock; Bobo flaps
//   scam-fake-url        two address bars, the real one and the long fake one: the magnifier finds the extra bit
//   scam-official-app    Tommy checks on the airline's own app: the real price, a tick; Chris and Bobo cheer
//   Lesson 4, an "AI master" bot
//   scam-game-rank       Ryan's game ranking: Jessica's bar beats his, he steams
//   scam-ai-master       a grinning robot in a phone promises x10 coins for $100 and his password key
//   scam-team-help       Jessica, Chris and Dan come in; a lock snaps shut on the key; Ryan smiles
//   Lesson 5, a fake video call to Uncle Tommy
//   scam-principal-call  Tommy at a laptop: "the principal" wants money now; a racing clock, Tommy steams
//   scam-kids-rescue     the four run in: a stop hand, a ring on the glitchy face, Dan phones the real office
//   scam-stop-check-ask  the three steps pop up, a hand, a magnifier, a phone; everyone hops, confetti, Bobo flies
const INK = "#344356";
const CREAM = "#FFFBF2";
const ART = "/assets/autoclass/ai-scam";
const FONT = `font-family="Nunito, 'Noto Sans TC', sans-serif" font-weight="900"`;
const COLS = ["#F9B545", "#F57FA8", "#54ADF4", "#C294FF", "#A1268E", "#3FBFA5"];

const r2 = (n) => Math.round(n * 100) / 100;
// An odd repeat count for a yoyo, so the motion ends where it began; at least 1.
const yoyos = (life, period) => 2 * Math.max(1, Math.floor(life / period)) - 1;

// A paper piece whose colour is laid as the scene comes in (see drawOn).
const ink = (fill, w = 4, stroke = INK) => (fill === "none"
  ? `fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`
  : `class="ink" fill="${fill}" fill-opacity="0" stroke="none"`);
const tint = (fill, op = 1) => `class="ink" fill="${fill}" fill-opacity="0" data-op="${op}" stroke="none"`;

function defs(p) {
  return `<defs>
    <filter id="${p}-paperF" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="4" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="3.5" xChannelSelector="R" yChannelSelector="G" result="rough"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="9" result="grain"/>
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0.86  0 0 0 0 0.83  0 0 0 0 0.78  0 0 0 -1.8 1.25" result="grainA"/>
      <feComposite in="grainA" in2="rough" operator="in" result="grainIn"/>
      <feBlend in="grainIn" in2="rough" mode="multiply" result="tex0"/>
      <feComposite in="tex0" in2="rough" operator="in" result="tex"/>
      <feMorphology in="rough" operator="dilate" radius="3" result="fat"/>
      <feFlood flood-color="${CREAM}" result="white"/>
      <feComposite in="white" in2="fat" operator="in" result="border"/>
      <feGaussianBlur in="fat" stdDeviation="3" result="blur"/>
      <feOffset in="blur" dx="3" dy="5" result="off"/>
      <feFlood flood-color="#3C2814" flood-opacity="0.33"/>
      <feComposite in2="off" operator="in" result="shadow"/>
      <feMerge><feMergeNode in="shadow"/><feMergeNode in="border"/><feMergeNode in="tex"/></feMerge>
    </filter>
    <filter id="${p}-soft" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="4" dy="6" stdDeviation="0.5" flood-color="#46301a" flood-opacity=".2"/></filter>
    <filter id="${p}-pageGrain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.35  0 0 0 0.09 0"/></filter>
  </defs>`;
}

// The scene comes in; its paper pieces are laid in a short stagger; the room pushes in slowly until it leaves.
function drawOn(L, p, t) {
  L.push(`      tl.fromTo("#${p}-scene", { opacity: 0 }, { opacity: 1, duration: 0.24, ease: "power1.out" }, ${t.at});`);
  L.push(`      tl.to("#${p}-scene .ink", { attr: { "fill-opacity": (i, el) => el.getAttribute("data-op") || 1 }, duration: 0.18, stagger: { amount: 0.22 } }, ${r2(t.at + 0.08)});`);
  L.push(`      tl.fromTo("#${p}-bg", { scale: 1, transformOrigin: "50% 80%" }, { scale: 1.06, duration: ${r2(Math.max(1, t.leave - t.at))}, ease: "none" }, ${t.at});`);
}

// A Book A paper-craft room, filling the card (the bottom of the picture, where the floor is, is kept).
const room = (p, name) =>
  `<g id="${p}-bg"><image href="${ART}/bg-${name}.webp" x="-20" y="-96" width="1140" height="641" preserveAspectRatio="xMidYMid slice"/></g>`;
// The plain story page: warm paper with grain and three torn paper blobs at the edges.
const page = (p) =>
  `<g id="${p}-bg"><rect x="-40" y="-40" width="1180" height="600" fill="#F3EBDD"/><rect x="-40" y="-40" width="1180" height="600" filter="url(#${p}-pageGrain)"/></g>
  <g filter="url(#${p}-paperF)"><path d="M-30 430 Q20 380 80 420 Q120 470 70 540 L-30 540Z" fill="#F57FA8"/><path d="M1130 120 Q1060 90 1040 150 Q1030 220 1130 230Z" fill="#C294FF"/><path d="M1130 380 Q1070 370 1060 430 Q1060 490 1130 500Z" fill="#54ADF4"/></g>`;
// Paper cut-out wrapper.
const paper = (p, inner, id = "") => `<g${id ? ` id="${id}"` : ""} filter="url(#${p}-paperF)">${inner}</g>`;

// The cast: the real Lango characters, as cut-outs standing with the middle of their feet at (x, y), h tall.
const CASTS = {
  chris: { img: "kid-chris.webp", ar: 319 / 620, id: "chris" },
  dan: { img: "kid-dan.webp", ar: 527 / 620, id: "dan" },
  jessica: { img: "kid-jessica.webp", ar: 315 / 620, id: "jess" },
  ryan: { img: "kid-ryan.webp", ar: 345 / 620, id: "ryan" },
  tommy: { img: "tommy-point.webp", ar: 468 / 700, id: "tommy" },
  tommyWave: { img: "tommy-wave.webp", ar: 434 / 700, id: "tommy" },
  tommyFinger: { img: "tommy-finger.webp", ar: 317 / 459, id: "tommy" },
};
// An emote that pops above a head: wow (!), sad (a sweat drop), love (a heart), q (?).
function emotes(q, h) {
  const y = -h - 26;
  const tag = (k, fill, txt) => `<g id="${q}-e-${k}" opacity="0"><circle cx="34" cy="${y}" r="26" fill="${fill}" stroke="#fff" stroke-width="4"/><text x="34" y="${y + 12}" text-anchor="middle" font-size="34" ${FONT} fill="#fff">${txt}</text></g>`;
  return tag("wow", "#F9B545", "!") + tag("q", "#54ADF4", "?") + tag("love", "#F57FA8", "♥") +
    `<g id="${q}-e-sad" opacity="0"><path d="M40 ${y - 26} Q22 ${y} 40 ${y + 12} Q58 ${y} 40 ${y - 26}Z" fill="#8fd0f0" stroke="#fff" stroke-width="4"/></g>`;
}
function who(p, name, x, y, h, flip = false) {
  const c = CASTS[name], w = r2(h * c.ar), q = `${p}-${c.id}`;
  return `<g transform="translate(${x} ${y})"><g id="${q}"><g filter="url(#${p}-paperF)"><image href="${ART}/${c.img}" x="${r2(-w / 2)}" y="${-h}" width="${w}" height="${h}"${flip ? ` transform="scale(-1 1)"` : ""}/></g>${emotes(q, h)}</g></g>`;
}
const q = (p, name) => `#${p}-${CASTS[name].id}`;

// Motions for the cut-outs (whole-body, as Book A moves its picture characters).
const breathe = (L, sel, from, t, per = 1.7) =>
  L.push(`      tl.fromTo("${sel}", { scaleY: 1 }, { scaleY: 1.018, transformOrigin: "50% 100%", duration: ${r2(per)}, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - from), per * 2)}, immediateRender: false }, ${r2(from)});`);
const hop = (L, sel, at, h = 30, times = 1) => {
  for (let k = 0; k < times; k++) {
    L.push(`      tl.to("${sel}", { y: ${-h}, duration: 0.22, ease: "power2.out", yoyo: true, repeat: 1 }, ${r2(at + k * 0.48)});`);
    L.push(`      tl.fromTo("${sel}", { scaleY: 0.92 }, { scaleY: 1, transformOrigin: "50% 100%", duration: 0.14, immediateRender: false }, ${r2(at + k * 0.48)});`);
  }
};
const tilt = (L, sel, at, deg = 6, reps = 3) =>
  L.push(`      tl.fromTo("${sel}", { rotation: ${-deg} }, { rotation: ${deg}, transformOrigin: "50% 100%", duration: 0.25, ease: "sine.inOut", yoyo: true, repeat: ${reps}, immediateRender: false }, ${r2(at)});`, `      tl.to("${sel}", { rotation: 0, duration: 0.15 }, ${r2(at + 0.25 * (reps + 1))});`);
const lean = (L, sel, at, deg) => L.push(`      tl.to("${sel}", { rotation: ${deg}, transformOrigin: "50% 100%", duration: 0.35, ease: "back.out(1.6)" }, ${r2(at)});`);
const talk = (L, sel, at, dur = 2) =>
  L.push(`      tl.fromTo("${sel}", { scaleY: 1, y: 0 }, { scaleY: 1.035, y: -4, transformOrigin: "50% 100%", duration: 0.16, ease: "sine.out", yoyo: true, repeat: ${2 * Math.max(1, Math.round(dur / 0.32)) - 1}, immediateRender: false }, ${r2(at)});`);
const shake = (L, sel, at, n = 9) => L.push(`      tl.to("${sel}", { x: "+=6", duration: 0.06, yoyo: true, repeat: ${n} }, ${r2(at)});`);
// Walk in from `dx` (a bouncy slide), as Book A's picture characters walk.
function walkIn(L, sel, dx, at, dur = 1.2) {
  const n = Math.max(1, Math.floor(dur / 0.24));
  L.push(`      tl.fromTo("${sel}", { x: ${dx} }, { x: 0, duration: ${dur}, ease: "power1.inOut", immediateRender: false }, ${r2(at)});`);
  L.push(`      tl.fromTo("${sel}", { y: 0 }, { y: -12, duration: 0.12, ease: "sine.out", yoyo: true, repeat: ${2 * n - 1}, immediateRender: false }, ${r2(at)});`);
}
const emote = (L, qid, kind, at, out) => {
  L.push(`      tl.fromTo("${qid}-e-${kind}", { opacity: 0, scale: 0.2, transformOrigin: "50% 100%" }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2.4)" }, ${r2(at)});`);
  if (out) L.push(`      tl.to("${qid}-e-${kind}", { opacity: 0, scale: 0.5, duration: 0.25 }, ${r2(out)});`);
};
const pop = (L, sel, at, s0 = 0.2) => L.push(`      tl.fromTo("${sel}", { opacity: 0, scale: ${s0}, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2.2)" }, ${r2(at)});`);
const fade = (L, sel, at, to = 1, d = 0.3) => L.push(`      tl.to("${sel}", { opacity: ${to}, duration: ${d} }, ${r2(at)});`);
const bob = (L, sel, from, t, dy = -6, period = 1.4) =>
  L.push(`      tl.to("${sel}", { y: ${dy}, duration: ${r2(period / 2)}, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - from), period)} }, ${r2(from)});`);

// A cream Book A speech bubble at (x, y) top left, w x h, its tail pointing down to (tx, y + h + 22).
const bubble = (p, id, x, y, w, h, tx, inner, fill = CREAM) =>
  `<g id="${id}" opacity="0" filter="url(#${p}-soft)"><path d="M${x + 24} ${y} H${x + w - 24} Q${x + w} ${y} ${x + w} ${y + 24} V${y + h - 24} Q${x + w} ${y + h} ${x + w - 24} ${y + h} H${tx + 14} L${tx - 6} ${y + h + 24} L${tx - 4} ${y + h} H${x + 24} Q${x} ${y + h} ${x} ${y + h - 24} V${y + 24} Q${x} ${y} ${x + 24} ${y}Z" fill="${fill}" stroke="#fff" stroke-width="3"/>${inner}</g>`;
// Rough text width: CJK glyphs are a full em, Latin about 0.6 em.
const textW = (t, size) => [...t].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e80 ? 1.02 : 0.62), 0) * size;
// A Book A colour pill with a white border, centred at (cx, cy).
const pill = (p, id, cx, cy, text, bg, size = 36, color = "#fff") => {
  const w = r2(textW(text, size) + 52), h = size + 20;
  return `<g id="${id}" opacity="0" filter="url(#${p}-soft)"><rect x="${r2(cx - w / 2)}" y="${r2(cy - h / 2)}" width="${w}" height="${h}" rx="${r2(h / 2)}" fill="${bg}" stroke="#fff" stroke-width="4"/><text x="${cx}" y="${r2(cy + size * 0.36)}" text-anchor="middle" font-size="${size}" ${FONT} fill="${color}">${text}</text></g>`;
};
const pillIn = (L, sel, at) => {
  L.push(`      tl.fromTo("${sel}", { opacity: 0, scale: 0.2, rotation: -12, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, rotation: -3, duration: 0.45, ease: "back.out(2.4)" }, ${r2(at)});`);
  L.push(`      tl.fromTo("${sel}", { rotation: -3 }, { rotation: 3, duration: 0.7, yoyo: true, repeat: 3, ease: "sine.inOut", immediateRender: false }, ${r2(at + 0.5)});`);
};
// Book A sparkles: n little stars burst from (cx, cy).
function burst(p, L, key, cx, cy, at, n = 6, rad = 90) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.3, id = `${p}-${key}${i}`, r = 13;
    s += `<path id="${id}" d="M${cx} ${cy - r} L${cx + r * 0.3} ${cy - r * 0.3} L${cx + r} ${cy} L${cx + r * 0.3} ${cy + r * 0.3} L${cx} ${cy + r} L${cx - r * 0.3} ${cy + r * 0.3} L${cx - r} ${cy} L${cx - r * 0.3} ${cy - r * 0.3}Z" fill="${COLS[i % 4]}" stroke="#fff" stroke-width="2" opacity="0"/>`;
    L.push(`      tl.fromTo("#${id}", { x: 0, y: 0, scale: 0.2, opacity: 1, rotation: 0, transformOrigin: "50% 50%" }, { x: ${r2(Math.cos(a) * rad)}, y: ${r2(Math.sin(a) * rad)}, scale: 1, rotation: 160, duration: 0.6, ease: "power2.out", immediateRender: false }, ${r2(at)});`);
    L.push(`      tl.to("#${id}", { opacity: 0, scale: 0.4, duration: 0.3 }, ${r2(at + 0.75)});`);
  }
  return s;
}
// Book A confetti falling over the card.
function confetti(p, L, at, n = 30) {
  let s = "", seed = 7;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  for (let i = 0; i < n; i++) {
    const x = r2(60 + rnd() * 980), w = r2(10 + rnd() * 10), h = r2(14 + rnd() * 12), id = `${p}-cf${i}`, dl = r2(rnd() * 0.7);
    s += `<rect id="${id}" x="${x}" y="-40" width="${w}" height="${h}" rx="2" fill="${COLS[i % COLS.length]}" opacity="0"/>`;
    L.push(`      tl.set("#${id}", { opacity: 1 }, ${r2(at + dl)});`);
    L.push(`      tl.fromTo("#${id}", { y: 0, rotation: ${Math.round(rnd() * 90)} }, { y: 600, rotation: ${Math.round(360 + rnd() * 360)}, duration: ${r2(2.4 + rnd() * 1.6)}, ease: "power1.in", immediateRender: false }, ${r2(at + dl)});`);
  }
  return s;
}

// A phone, w x h, centred at (x, y); `inner` is drawn in the phone's own box (0,0 top left), clipped to the glass.
const phone = (id, x, y, w, h, inner, attrs = "") =>
  `<g transform="translate(${r2(x - w / 2)} ${r2(y - h / 2)})"><g id="${id}"${attrs}><clipPath id="${id}-glass"><rect x="${r2(w * 0.08)}" y="${r2(h * 0.07)}" width="${r2(w * 0.84)}" height="${r2(h * 0.84)}" rx="${r2(w * 0.08)}"/></clipPath><rect width="${w}" height="${h}" rx="${r2(w * 0.16)}" ${ink("#3a3f58")}/><rect x="${r2(w * 0.08)}" y="${r2(h * 0.07)}" width="${r2(w * 0.84)}" height="${r2(h * 0.84)}" rx="${r2(w * 0.08)}" ${tint("#f4f8ff")}/><g clip-path="url(#${id}-glass)">${inner}</g></g></g>`;
// A screen (tablet / laptop) w x h with a bezel; laptop adds a keyboard base.
const screen = (id, x, y, w, h, inner, laptop = false) =>
  `<g transform="translate(${x} ${y})"><g id="${id}"><clipPath id="${id}-glass"><rect x="14" y="14" width="${w - 28}" height="${h - 28}" rx="6"/></clipPath><rect width="${w}" height="${h}" rx="16" ${ink("#3a3f58")}/><rect x="14" y="14" width="${w - 28}" height="${h - 28}" rx="6" ${tint("#f4f8ff")}/><g clip-path="url(#${id}-glass)">${inner}</g>${laptop ? `<path d="M-30 ${h} L${w + 30} ${h} L${w + 10} ${h + 22} L-10 ${h + 22}Z" ${ink("#9aa0b4")}/>` : ""}</g></g>`;
// A cast picture inside a screen: a head-and-shoulders crop of `name` at (x, y), h tall.
const face = (name, x, y, h) => { const c = CASTS[name], w = r2(h * c.ar); return `<image href="${ART}/${c.img}" x="${r2(x - w / 2)}" y="${y}" width="${w}" height="${h}"/>`; };
// A sound wave of n bars centred at (x, y); each bar has an id <id><i> so it can pulse.
function wave(id, x, y, n = 9, gap = 14, color = "#7a5cd6", hmax = 60) {
  let s = `<g id="${id}">`;
  for (let i = 0; i < n; i++) {
    const h = r2(hmax * (0.35 + 0.65 * Math.abs(Math.sin((i + 1) * 1.3))));
    s += `<rect id="${id}${i}" x="${r2(x + (i - (n - 1) / 2) * gap - 4)}" y="${r2(y - h / 2)}" width="8" height="${h}" rx="4" fill="${color}"/>`;
  }
  return s + "</g>";
}
const pulseWave = (L, id, n, from, d, t) => {
  for (let i = 0; i < n; i++) L.push(`      tl.to("#${id}${i}", { scaleY: ${0.3 + (i % 3) * 0.25}, transformOrigin: "50% 50%", duration: ${r2(0.22 + (i % 4) * 0.05)}, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, Math.min(d, t.leave - from)), 0.5)} }, ${r2(from + i * 0.03)});`);
};

// Small props.
const coin = (id, x, y, r = 22) => `<g id="${id}" opacity="0"><circle cx="${x}" cy="${y}" r="${r}" fill="#ffd54a" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r2(r * 0.62)}" fill="none" stroke="#e0a030" stroke-width="3"/><text x="${x}" y="${y + r * 0.36}" text-anchor="middle" font-size="${r2(r)}" ${FONT} fill="#b77a12">$</text></g>`;
const redX = (id, x, y, s = 1) => `<g id="${id}" opacity="0"><circle cx="${x}" cy="${y}" r="${30 * s}" fill="#ffffff" stroke="#e0393e" stroke-width="6"/><path d="M${x - 14 * s} ${y - 14 * s} L${x + 14 * s} ${y + 14 * s} M${x + 14 * s} ${y - 14 * s} L${x - 14 * s} ${y + 14 * s}" stroke="#e0393e" stroke-width="${7 * s}" stroke-linecap="round"/></g>`;
const tick = (id, x, y, s = 1) => `<g id="${id}" opacity="0"><circle cx="${x}" cy="${y}" r="${30 * s}" fill="#ffffff" stroke="#2e9e5b" stroke-width="6"/><path d="M${x - 15 * s} ${y} L${x - 4 * s} ${y + 12 * s} L${x + 16 * s} ${y - 12 * s}" fill="none" stroke="#2e9e5b" stroke-width="${7 * s}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const ring = (id, x, y, r) => `<circle id="${id}" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#e0393e" stroke-width="6" stroke-dasharray="10 7" opacity="0"/>`;
const alarm = (id, x, y, s = 1) => `<g id="${id}" opacity="0"><path d="M${x} ${y - 34 * s} L${x + 32 * s} ${y + 24 * s} L${x - 32 * s} ${y + 24 * s}Z" fill="#ffd54a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><text x="${x}" y="${y + 16 * s}" text-anchor="middle" font-size="${r2(40 * s)}" ${FONT} fill="${INK}">!</text></g>`;
const magnifier = (id, x, y, s = 1) => `<g id="${id}" opacity="0"><circle cx="${x}" cy="${y}" r="${44 * s}" fill="#e8f6ff" fill-opacity="0.45" stroke="${INK}" stroke-width="7"/><path d="M${x + 31 * s} ${y + 31 * s} L${x + 74 * s} ${y + 74 * s}" stroke="#8a5a34" stroke-width="${16 * s}" stroke-linecap="round"/></g>`;
const steam = (id, x, y) => `<g id="${id}" opacity="0"><path d="M${x} ${y} Q${x - 14} ${y - 18} ${x} ${y - 34} Q${x + 14} ${y - 50} ${x} ${y - 66}" fill="none" stroke="#c0c4d0" stroke-width="7" stroke-linecap="round"/><path d="M${x + 30} ${y + 6} Q${x + 18} ${y - 12} ${x + 30} ${y - 28} Q${x + 42} ${y - 44} ${x + 30} ${y - 58}" fill="none" stroke="#c0c4d0" stroke-width="7" stroke-linecap="round"/></g>`;
const sweat = (id, x, y) => `<path id="${id}" d="M${x} ${y} Q${x - 10} ${y + 16} ${x} ${y + 22} Q${x + 10} ${y + 16} ${x} ${y}Z" fill="#8fd0f0" stroke="${INK}" stroke-width="2.5" opacity="0"/>`;
const sparkle = (id, x, y, r = 14, fill = "#ffd54a") => `<path id="${id}" d="M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3}Z" fill="${fill}" stroke="${INK}" stroke-width="2.5" opacity="0"/>`;
const heart = (id, x, y, s = 1) => `<path id="${id}" d="M${x} ${y + 18 * s} C${x - 34 * s} ${y - 6 * s} ${x - 20 * s} ${y - 34 * s} ${x} ${y - 16 * s} C${x + 20 * s} ${y - 34 * s} ${x + 34 * s} ${y - 6 * s} ${x} ${y + 18 * s}Z" fill="#ff6b8b" stroke="${INK}" stroke-width="3" stroke-linejoin="round" opacity="0"/>`;
const clock = (id, x, y, r = 36) => `<g id="${id}"><circle cx="${x}" cy="${y}" r="${r}" ${ink("#ffffff", 5)}/><path id="${id}-hand" d="M${x} ${y} L${x} ${y - r * 0.72}" stroke="#e0393e" stroke-width="5" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="5" fill="${INK}"/></g>`;
const stopHand = (id, x, y, s = 1) => `<g id="${id}" opacity="0"><path d="M${x - 28 * s} ${y + 40 * s} L${x - 30 * s} ${y - 20 * s} Q${x - 30 * s} ${y - 32 * s} ${x - 20 * s} ${y - 32 * s} L${x - 20 * s} ${y - 54 * s} Q${x - 20 * s} ${y - 64 * s} ${x - 10 * s} ${y - 64 * s} Q${x} ${y - 64 * s} ${x} ${y - 54 * s} L${x} ${y - 60 * s} Q${x} ${y - 70 * s} ${x + 10 * s} ${y - 70 * s} Q${x + 20 * s} ${y - 70 * s} ${x + 20 * s} ${y - 58 * s} L${x + 20 * s} ${y - 50 * s} Q${x + 22 * s} ${y - 60 * s} ${x + 30 * s} ${y - 58 * s} Q${x + 38 * s} ${y - 56 * s} ${x + 38 * s} ${y - 46 * s} L${x + 36 * s} ${y + 4 * s} Q${x + 34 * s} ${y + 40 * s} ${x + 10 * s} ${y + 40 * s}Z" fill="${SKIN}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></g>`;
const keyIcon = (id, x, y, s = 1) => `<g id="${id}"><circle cx="${x}" cy="${y}" r="${18 * s}" fill="#ffd54a" stroke="${INK}" stroke-width="4"/><circle cx="${x}" cy="${y}" r="${6 * s}" fill="#fff7ea" stroke="${INK}" stroke-width="3"/><path d="M${x + 18 * s} ${y} L${x + 56 * s} ${y} M${x + 44 * s} ${y} L${x + 44 * s} ${y + 12 * s} M${x + 54 * s} ${y} L${x + 54 * s} ${y + 10 * s}" stroke="${INK}" stroke-width="${6 * s}" stroke-linecap="round"/></g>`;
const lockIcon = (id, x, y, s = 1) => `<g id="${id}" opacity="0"><path id="${id}-arc" d="M${x - 22 * s} ${y - 6 * s} L${x - 22 * s} ${y - 26 * s} Q${x - 22 * s} ${y - 50 * s} ${x} ${y - 50 * s} Q${x + 22 * s} ${y - 50 * s} ${x + 22 * s} ${y - 26 * s} L${x + 22 * s} ${y - 6 * s}" fill="none" stroke="${INK}" stroke-width="${8 * s}" stroke-linecap="round"/><rect x="${x - 34 * s}" y="${y - 8 * s}" width="${68 * s}" height="${56 * s}" rx="${10 * s}" fill="#4f8fe0" stroke="${INK}" stroke-width="4"/><circle cx="${x}" cy="${y + 18 * s}" r="${7 * s}" fill="${INK}"/></g>`;
const robot = (id, x, y, s = 1) => `<g id="${id}"><path d="M${x} ${y - 70 * s} L${x} ${y - 90 * s}" stroke="${INK}" stroke-width="4"/><circle id="${id}-bulb" cx="${x}" cy="${y - 96 * s}" r="${9 * s}" fill="#ee5a7a" stroke="${INK}" stroke-width="3"/><rect x="${x - 56 * s}" y="${y - 72 * s}" width="${112 * s}" height="${86 * s}" rx="${20 * s}" fill="#c9d6e8" stroke="${INK}" stroke-width="4"/><circle cx="${x - 22 * s}" cy="${y - 34 * s}" r="${11 * s}" fill="#4fd6e6" stroke="${INK}" stroke-width="3"/><circle cx="${x + 22 * s}" cy="${y - 34 * s}" r="${11 * s}" fill="#4fd6e6" stroke="${INK}" stroke-width="3"/><path d="M${x - 24 * s} ${y - 6 * s} Q${x} ${y + 10 * s} ${x + 24 * s} ${y - 6 * s}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g>`;
const plane = (id, x, y, s = 1) => `<g id="${id}"><path d="M${x - 60 * s} ${y} Q${x - 60 * s} ${y - 12 * s} ${x - 40 * s} ${y - 12 * s} L${x + 50 * s} ${y - 12 * s} Q${x + 70 * s} ${y - 6 * s} ${x + 70 * s} ${y} Q${x + 70 * s} ${y + 6 * s} ${x + 50 * s} ${y + 10 * s} L${x - 40 * s} ${y + 10 * s} Q${x - 60 * s} ${y + 10 * s} ${x - 60 * s} ${y}Z" fill="#ffffff" stroke="${INK}" stroke-width="4"/><path d="M${x - 6 * s} ${y - 8 * s} L${x - 30 * s} ${y - 44 * s} L${x - 14 * s} ${y - 44 * s} L${x + 22 * s} ${y - 8 * s}Z M${x - 6 * s} ${y + 8 * s} L${x - 30 * s} ${y + 40 * s} L${x - 14 * s} ${y + 40 * s} L${x + 22 * s} ${y + 8 * s}Z M${x - 56 * s} ${y - 6 * s} L${x - 66 * s} ${y - 30 * s} L${x - 52 * s} ${y - 30 * s} L${x - 40 * s} ${y - 8 * s}Z" fill="#4f8fe0" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>`;

// A scene shell: the svg wrapper with the room inside the boiling filter, and extras (not boiled) after it.

const SKIN = "#f7d3b5";
// Bobo, Chris's parrot, cut from paper, perched, about 90 tall, feet at (0, 0); -wing flaps.
function parrot(p) {
  const b = `${p}-bobo`;
  return `<g id="${b}"><g filter="url(#${p}-paperF)">
    <path d="M-6 -6 L-10 4 M6 -6 L10 4" stroke="#e0a030" stroke-width="5" stroke-linecap="round"/>
    <path d="M-10 -40 L-26 20 L-8 14 L0 30 L8 14 L18 20 L10 -40Z" fill="#e0393e"/>
    <ellipse cx="0" cy="-44" rx="26" ry="36" fill="#4cb84c"/>
    <g id="${b}-wing"><path d="M8 -64 Q44 -56 34 -14 Q20 -26 6 -30Z" fill="#2f8f3a"/><path d="M14 -30 Q24 -24 32 -16" fill="none" stroke="#ffd54a" stroke-width="4"/></g>
    <circle cx="-2" cy="-82" r="22" fill="#4cb84c"/>
    <circle cx="-8" cy="-86" r="5" fill="${INK}"/><circle cx="-6" cy="-88" r="1.6" fill="#fff"/>
    <path d="M-22 -84 Q-42 -76 -26 -66 Q-20 -72 -16 -76Z" fill="#ffd54a"/></g></g>`;
}
const flap = (L, p, at, n = 7, deg = -35) => L.push(`      tl.to("#${p}-bobo-wing", { rotation: ${deg}, transformOrigin: "20% 20%", duration: 0.15, yoyo: true, repeat: ${n} }, ${r2(at)});`);
// A paper hand with six fingers (the deepfake clue), centred at (x, y).
const sixHand = (id, x, y, s = 1) => `<g id="${id}"><g transform="translate(${x} ${y}) scale(${s})">${[-30, -18, -6, 6, 18, 30].map((dx, i) => `<rect x="${dx - 5}" y="${-34 - (i % 2) * 6}" width="10" height="36" rx="5" fill="${SKIN}" stroke="#c98f6c" stroke-width="2"/>`).join("")}<rect x="-38" y="-4" width="76" height="40" rx="16" fill="${SKIN}" stroke="#c98f6c" stroke-width="2"/></g></g>`;

function shell(p, inside, W = 1100, H = 520) {
  return `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p)}
  ${inside}
</svg>`;
}
const start = (t) => ({ L: [], g: t.go });

// ---------------------------------------------------------------------------------------------------------------
// Lesson 1: a cloned voice.

function danCallScene(p, t) {
  const { L, g } = start(t);
  const call = `<rect x="8" y="14" width="104" height="96" fill="#EFE4FF"/>${face("jessica", 60, 22, 200)}
    <rect x="16" y="150" width="88" height="22" rx="11" fill="#2e9e5b"/><rect x="16" y="180" width="88" height="22" rx="11" fill="#e0393e"/>` + wave(`${p}-cw`, 60, 128, 7, 12, "#7a5cd6", 22);

  const svg = shell(p, `${room(p, "home")}
    ${who(p, "dan", 440, 500, 270)}
    <g id="${p}-ring" opacity="0"><path d="M690 170 Q715 190 690 210 M710 156 Q750 190 710 224" fill="none" stroke="#A1268E" stroke-width="7" stroke-linecap="round"/></g>
    ${paper(p, phone(`${p}-ph`, 640, 240, 120, 220, call))}
    ${bubble(p, `${p}-say`, 700, 70, 250, 74, 720, `<text x="825" y="119" text-anchor="middle" font-size="34" ${FONT} fill="#A1268E">Dan，救我呀！</text>`, "#FFE6F0")}
    ${pill(p, `${p}-pill`, 300, 120, "好急！", "#F57FA8")}`);
  drawOn(L, p, t);
  breathe(L, q(p, "dan"), t.at, t);
  L.push(`      tl.to("#${p}-ph", { rotation: 4, transformOrigin: "50% 50%", duration: 0.06, yoyo: true, repeat: 5 }, ${r2(t.at + 0.3)});`);
  // go: it rings; Dan answers; "Jessica" says help me; her voice wave pulses; Dan worries
  L.push(`      tl.to("#${p}-ph", { rotation: 5, transformOrigin: "50% 50%", duration: 0.06, yoyo: true, repeat: 11 }, ${g});`);
  L.push(`      tl.fromTo("#${p}-ring", { opacity: 0 }, { opacity: 1, duration: 0.2, yoyo: true, repeat: 5 }, ${g});`);
  L.push(`      tl.to("#${p}-ph", { x: -60, y: -20, rotation: -8, duration: 0.5, ease: "power2.out" }, ${r2(g + 1)});`);
  emote(L, q(p, "dan"), "wow", g + 1.1, g + 3);
  hop(L, q(p, "dan"), g + 1.1, 24);
  pulseWave(L, `${p}-cw`, 7, g + 1.5, t.leave, t);
  pop(L, `#${p}-say`, g + 1.6);
  pillIn(L, `#${p}-pill`, g + 2.6);
  emote(L, q(p, "dan"), "sad", g + 3.1);
  lean(L, q(p, "dan"), g + 3.1, -4);
  L.push(`      tl.to("${q(p, "dan")}-e-sad", { y: 10, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 3.6), 1.2)} }, ${r2(g + 3.6)});`);
  return { svg, lines: L.join("\n") };
}

function voiceCloneScene(p, t) {
  const { L, g } = start(t);
  const vid = `<rect x="14" y="14" width="192" height="162" fill="#EFE4FF"/>${face("jessica", 110, 22, 300)}<path d="M176 30 L196 42 L176 54Z" fill="#e0393e"/>`;
  const svg = shell(p, `${page(p)}
    ${paper(p, screen(`${p}-vid`, 110, 150, 220, 190, vid))}
    ${paper(p, `<g id="${p}-box"><rect x="430" y="160" width="230" height="170" rx="30" fill="#D8CCF5"/>
      <circle cx="500" cy="225" r="18" fill="#4fd6e6"/><circle cx="590" cy="225" r="18" fill="#4fd6e6"/><circle cx="500" cy="225" r="7" fill="${INK}"/><circle cx="590" cy="225" r="7" fill="${INK}"/>
      <text x="545" y="306" text-anchor="middle" font-size="48" ${FONT} fill="#6E3A9E">AI</text>
      <path d="M545 160 L545 128" stroke="${INK}" stroke-width="5"/><circle id="${p}-bulb" cx="545" cy="120" r="12" fill="#F57FA8"/></g>`)}
    ${paper(p, phone(`${p}-ph`, 880, 250, 140, 260, wave(`${p}-out`, 70, 130, 7, 14, "#7a5cd6", 60)))}
    ${wave(`${p}-in`, 380, 245, 5, 12, "#7a5cd6", 40)}${wave(`${p}-mid`, 715, 245, 5, 12, "#7a5cd6", 40)}
    ${pill(p, `${p}-sec`, 220, 392, "3 秒", "#54ADF4", 30, INK)}
    ${pill(p, `${p}-same`, 880, 440, "一模一樣！", "#A1268E", 30)}
    ${burst(p, L, "sp", 545, 150, g + 3, 7, 110)}`);
  drawOn(L, p, t);
  [`${p}-in`, `${p}-mid`, `${p}-out`].forEach((w) => L.push(`      tl.set("#${w}", { opacity: 0 }, 0);`));
  // go: a few seconds of her real video are taken...
  pillIn(L, `#${p}-sec`, g);
  L.push(`      tl.to("#${p}-in", { opacity: 1, duration: 0.2 }, ${r2(g + 0.4)});`);
  L.push(`      tl.fromTo("#${p}-in", { x: -40 }, { x: 30, duration: 1.4, ease: "none", repeat: 2 }, ${r2(g + 0.4)});`);
  pulseWave(L, `${p}-in`, 5, g + 0.4, 4.2, t);
  // ...the AI box chews on it...
  L.push(`      tl.to("#${p}-box", { rotation: 3, transformOrigin: "50% 100%", duration: 0.1, yoyo: true, repeat: 15 }, ${r2(g + 2.4)});`);
  L.push(`      tl.to("#${p}-bulb", { attr: { fill: "#F9B545" }, duration: 0.15, yoyo: true, repeat: 9 }, ${r2(g + 2.4)});`);
  // ...and the same voice comes out of the phone
  L.push(`      tl.to("#${p}-mid", { opacity: 1, duration: 0.2 }, ${r2(g + 4.2)});`);
  L.push(`      tl.fromTo("#${p}-mid", { x: -20 }, { x: 60, duration: 1.2, ease: "none", repeat: 1 }, ${r2(g + 4.2)});`);
  L.push(`      tl.to("#${p}-out", { opacity: 1, duration: 0.3 }, ${r2(g + 5)});`);
  pulseWave(L, `${p}-out`, 7, g + 5, t.leave, t);
  pillIn(L, `#${p}-same`, g + 5.8);
  L.push(`      tl.to("#${p}-ph", { y: -8, duration: 0.7, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 6), 1.4)} }, ${r2(g + 6)});`);
  return { svg, lines: L.join("\n") };
}

function callBackScene(p, t) {
  const { L, g } = start(t);
  const scr = (ok) => `<rect x="8" y="12" width="84" height="80" fill="#EFE4FF"/>${face("jessica", 50, 18, 170)}<rect x="14" y="130" width="72" height="24" rx="12" fill="${ok ? "#2e9e5b" : "#e0393e"}"/>`;
  const svg = shell(p, `${room(p, "home")}
    <g transform="translate(150 500)">${parrot(p)}</g>
    ${who(p, "chris", 320, 500, 270)}${who(p, "dan", 620, 500, 260)}
    ${paper(p, phone(`${p}-fake`, 770, 240, 100, 180, scr(false)))}
    ${paper(p, phone(`${p}-real`, 770, 240, 100, 180, scr(true), ' opacity="0"'))}
    ${paper(p, stopHand(`${p}-stop`, 330, 140, 1.1))}
    ${paper(p, redX(`${p}-x`, 830, 150) + tick(`${p}-ok`, 830, 150))}
    ${pill(p, `${p}-pill`, 620, 90, "打返本人", "#3FBFA5")}
    ${burst(p, L, "sp", 700, 200, g + 3.6, 7, 100)}`);
  drawOn(L, p, t);
  breathe(L, q(p, "chris"), t.at, t, 1.8);
  breathe(L, q(p, "dan"), t.at + 0.4, t, 1.6);
  emote(L, q(p, "dan"), "sad", t.at + 0.3, g + 3.6);
  flap(L, p, t.at + 0.4);
  // go: Chris: stop! (a hop, the stop hand, Bobo flaps)
  hop(L, q(p, "chris"), g, 26);
  pop(L, `#${p}-stop`, g + 0.2);
  L.push(`      tl.to("#${p}-stop", { rotation: 8, transformOrigin: "50% 100%", duration: 0.2, yoyo: true, repeat: 5 }, ${r2(g + 0.6)});`);
  flap(L, p, g + 0.3, 9, -45);
  // Dan hangs up the fake call...
  pop(L, `#${p}-x`, g + 1.4);
  L.push(`      tl.to("#${p}-fake", { opacity: 0, scale: 0.8, transformOrigin: "50% 50%", duration: 0.4 }, ${r2(g + 2.4)});`);
  fade(L, `#${p}-x`, g + 2.4, 0, 0.3);
  fade(L, `#${p}-stop`, g + 2.6, 0, 0.3);
  // ...and calls Jessica's own number: the real Jessica answers, all smiles
  L.push(`      tl.fromTo("#${p}-real", { opacity: 0, scale: 0.8, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2)" }, ${r2(g + 3)});`);
  pop(L, `#${p}-ok`, g + 3.4);
  pillIn(L, `#${p}-pill`, g + 3.6);
  emote(L, q(p, "dan"), "love", g + 3.8);
  hop(L, q(p, "dan"), g + 3.8, 30, 2);
  return { svg, lines: L.join("\n") };
}

// ---------------------------------------------------------------------------------------------------------------
// Lesson 2: a deepfake video.

function tommyVideoScene(p, t) {
  const { L, g } = start(t);
  const vid = `<rect x="14" y="14" width="292" height="222" fill="#EFE4FF"/>${face("tommyWave", 130, 24, 330)}
    <g transform="translate(250 150)"><rect x="-34" y="-30" width="68" height="56" rx="6" fill="#F57FA8"/><path d="M0 -30 L0 26 M-34 -4 L34 -4" stroke="#F9B545" stroke-width="8"/></g>
    <rect id="${p}-gl" x="14" y="110" width="292" height="12" fill="#4fd6e6" opacity="0"/>
    <rect x="24" y="214" width="272" height="10" rx="5" fill="#d0d6e2"/><rect x="24" y="214" width="120" height="10" rx="5" fill="#e0393e"/>`;
  const coins = [0, 1, 2, 3].map((i) => coin(`${p}-c${i}`, [650, 710, 770, 610][i], [200, 180, 210, 240][i], [22, 18, 20, 16][i])).join("");
  const svg = shell(p, `${room(p, "classroom")}
    ${who(p, "ryan", 300, 505, 290)}
    ${paper(p, screen(`${p}-tab`, 520, 130, 320, 250, vid))}
    ${paper(p, coins)}
    ${pill(p, `${p}-btn`, 680, 430, "LOGIN 領獎", "#3FBFA5", 32)}
    ${burst(p, L, "sp", 680, 140, g + 0.8, 7, 110)}`);
  drawOn(L, p, t);
  breathe(L, q(p, "ryan"), t.at, t, 1.6);
  // the video's "Tommy" bobs; a glitch bar flickers now and then
  L.push(`      tl.to("#${p}-gl", { opacity: 0.8, duration: 0.05, yoyo: true, repeat: 1, repeatDelay: 0.05 }, ${r2(t.at + 1.2)});`);
  for (let k = 0; k < 12; k++) L.push(`      tl.to("#${p}-gl", { opacity: 0.7, y: ${(k * 37) % 90 - 40}, duration: 0.05, yoyo: true, repeat: 1 }, ${r2(g + 1 + k * 1.7)});`);
  // go: coins burst out of the screen
  [0, 1, 2, 3].forEach((i) => L.push(`      tl.fromTo("#${p}-c${i}", { opacity: 1, x: 0, y: 0 }, { opacity: 0, x: ${[-120, 60, 160, -60][i]}, y: ${[-150, -190, -120, -90][i]}, rotation: 200, duration: 1.4, ease: "power1.out", repeat: 3, repeatDelay: 0.5, immediateRender: false }, ${r2(g + 0.6 + i * 0.25)});`));
  // Ryan is thrilled: wow, jumps
  emote(L, q(p, "ryan"), "wow", g + 1.2, g + 4);
  hop(L, q(p, "ryan"), g + 1.4, 34, 3);
  // the video's button: log in to get the prize
  pillIn(L, `#${p}-btn`, g + 3);
  L.push(`      tl.to("#${p}-btn", { scale: 1.08, transformOrigin: "50% 50%", duration: 0.4, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 6), 0.8)} }, ${r2(g + 6)});`);
  emote(L, q(p, "ryan"), "love", g + 4.2);
  return { svg, lines: L.join("\n") };
}

// The fake Tommy close-up: the picture sits in a 600 x 460 frame at (250, 30); the clue points are in scene units.
const FAKE = { x: 250, y: 30, imgX: 103, imgY: 20, h: 760 };
const CLUES = { mouth: [560, 335], eyes: [560, 275], hand: [740, 290], edge: [800, 130] };
function deepfakeCluesScene(p, t) {
  const { L, g } = start(t);
  const inner = `<rect x="14" y="14" width="572" height="432" fill="#E6DEF7"/>${face("tommyWave", FAKE.imgX + FAKE.h * CASTS.tommyWave.ar / 2, FAKE.imgY, FAKE.h)}
    <g id="${p}-warp"><path d="M540 40 Q560 140 530 240 Q560 340 540 430" fill="none" stroke="#b9c6dc" stroke-width="12" stroke-linecap="round"/></g>`;
  const ring = (id, [x, y], r) => `<circle id="${id}" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#e0393e" stroke-width="6" stroke-dasharray="10 7" opacity="0"/>`;
  const num = (i, [x, y]) => `<g id="${p}-n${i}" opacity="0"><circle cx="${x}" cy="${y}" r="26" fill="#e0393e" stroke="#fff" stroke-width="4"/><text x="${x}" y="${y + 11}" text-anchor="middle" font-size="30" ${FONT} fill="#fff">${i + 1}</text></g>`;
  const order = [CLUES.mouth, CLUES.eyes, CLUES.hand, CLUES.edge];
  const svg = shell(p, `${page(p)}
    ${paper(p, screen(`${p}-frame`, FAKE.x, FAKE.y, 600, 460, inner))}
    ${paper(p, sixHand(`${p}-hand`, CLUES.hand[0], CLUES.hand[1], 0.9))}
    ${magnifier(`${p}-mag`, 520, 260, 1.1)}
    ${ring(`${p}-r0`, CLUES.mouth, 40)}${ring(`${p}-r1`, CLUES.eyes, 62)}${ring(`${p}-r2`, CLUES.hand, 56)}${ring(`${p}-r3`, CLUES.edge, 50)}
    ${num(0, [CLUES.mouth[0] - 90, CLUES.mouth[1] + 20])}${num(1, [CLUES.eyes[0] - 100, CLUES.eyes[1] - 30])}${num(2, [CLUES.hand[0] + 60, CLUES.hand[1] + 60])}${num(3, [CLUES.edge[0] + 50, CLUES.edge[1] - 40])}`);
  drawOn(L, p, t);
  // the fake keeps talking: its face flaps out of step, the edge wobbles, the hand waves
  L.push(`      tl.to("#${p}-frame", { scaleY: 1.006, transformOrigin: "50% 100%", duration: 0.09, yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - t.at), 0.18)} }, ${r2(t.at + 0.6)});`);
  L.push(`      tl.to("#${p}-warp", { x: 14, duration: 0.3, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - t.at), 0.6)} }, ${r2(t.at + 0.6)});`);
  L.push(`      tl.to("#${p}-hand", { y: -8, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - t.at), 1)} }, ${r2(t.at + 0.6)});`);
  // go: the magnifier visits each clue in turn and rings it
  L.push(`      tl.to("#${p}-mag", { opacity: 1, duration: 0.3 }, ${g});`);
  order.forEach(([x, y], i) => {
    const at = g + 0.3 + i * 1.8;
    L.push(`      tl.to("#${p}-mag", { x: ${x - 520}, y: ${y - 260}, duration: 0.8, ease: "power2.inOut" }, ${r2(at)});`);
    L.push(`      tl.fromTo("#${p}-r${i}", { opacity: 0, scale: 0.4, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, rotation: 30, duration: 0.4, ease: "back.out(2)" }, ${r2(at + 0.8)});`);
    pop(L, `#${p}-n${i}`, at + 0.9);
  });
  L.push(`      tl.to("#${p}-mag", { opacity: 0, duration: 0.4 }, ${r2(g + 7.8)});`);
  return { svg, lines: L.join("\n") };
}

function realTommyScene(p, t) {
  const { L, g } = start(t);
  const pocket = (id, x) => `<g id="${id}" opacity="0"><path d="M${x - 26} 0 L${x + 26} 0 L${x + 20} 44 Q${x} 58 ${x - 20} 44Z" fill="#ffffff"/><path d="M${x - 12} 18 Q${x} 26 ${x + 12} 18" fill="none" stroke="#c9c0b4" stroke-width="3"/></g>`;
  const svg = shell(p, `${room(p, "corridor")}
    ${who(p, "ryan", 240, 505, 280)}${who(p, "tommyFinger", 560, 505, 330)}${who(p, "chris", 870, 505, 270)}
    ${paper(p, `<g transform="translate(560 360)">${pocket(`${p}-pk0`, -104)}${pocket(`${p}-pk1`, 104)}</g>`)}
    ${paper(p, redX(`${p}-x`, 720, 150))}
    ${pill(p, `${p}-zero`, 560, 120, "$0", "#F57FA8", 40)}
    ${bubble(p, `${p}-ha`, 880, 100, 150, 70, 900, `<text x="955" y="147" text-anchor="middle" font-size="34" ${FONT} fill="${INK}">哈哈！</text>`)}`);
  drawOn(L, p, t);
  breathe(L, q(p, "chris"), t.at, t, 1.8);
  breathe(L, q(p, "ryan"), t.at + 0.3, t, 1.6);
  emote(L, q(p, "ryan"), "q", t.at + 0.5, g + 2.2);
  lean(L, q(p, "ryan"), t.at + 0.5, 4);
  // go: Tommy, shocked, turns out his empty pockets: I'd never give money away!
  emote(L, q(p, "tommy"), "wow", g + 0.2, g + 2.4);
  talk(L, q(p, "tommy"), g + 0.2, 2.4);
  [0, 1].forEach((i) => pop(L, `#${p}-pk${i}`, g + 1.1 + i * 0.1, 0.5));
  pillIn(L, `#${p}-zero`, g + 1.4);
  pop(L, `#${p}-x`, g + 1.8);
  tilt(L, q(p, "tommy"), g + 1.8, 4, 3);
  // Ryan blushes and shrinks; Chris laughs
  lean(L, q(p, "ryan"), g + 2.4, 0);
  emote(L, q(p, "ryan"), "sad", g + 2.6);
  L.push(`      tl.to("${q(p, "ryan")}", { scale: 0.96, transformOrigin: "50% 100%", duration: 0.4 }, ${r2(g + 2.6)});`);
  pop(L, `#${p}-ha`, g + 3);
  hop(L, q(p, "chris"), g + 3, 18, 4);
  return { svg, lines: L.join("\n") };
}

// ---------------------------------------------------------------------------------------------------------------
// Lesson 3: a fake website.

function cheapTicketScene(p, t) {
  const { L, g } = start(t);
  const ad = `<rect x="14" y="14" width="292" height="182" fill="#FFF4C9"/>
    ${plane(`${p}-pl`, 120, 80, 0.8)}
    <g id="${p}-old"><text x="235" y="76" text-anchor="middle" font-size="30" ${FONT} fill="#7a7a8a">$6800</text><path d="M184 66 L286 66" stroke="#e0393e" stroke-width="5"/></g>
    <text id="${p}-new" x="160" y="172" text-anchor="middle" font-size="64" ${FONT} fill="#e0393e" opacity="0">$380</text>`;
  const svg = shell(p, `${room(p, "bedroom")}
    ${who(p, "chris", 260, 505, 280)}
    <g transform="translate(990 495)">${parrot(p)}</g>
    ${paper(p, screen(`${p}-lap`, 420, 150, 320, 210, ad, true))}
    ${paper(p, clock(`${p}-clk`, 820, 180, 42))}
    ${pill(p, `${p}-left`, 820, 260, "10:00", "#e0393e", 28)}
    ${burst(p, L, "sp", 580, 150, g + 0.6, 7, 120)}`);
  drawOn(L, p, t);
  breathe(L, q(p, "chris"), t.at, t, 1.8);
  bob(L, `#${p}-bobo`, t.at, t, -4, 1.1);
  // go: the price tumbles: $6800 struck out, $380 pops; the countdown spins; Chris is amazed, Bobo flaps
  L.push(`      tl.to("#${p}-old", { y: 10, rotation: -6, duration: 0.3 }, ${g});`);
  L.push(`      tl.fromTo("#${p}-new", { opacity: 0, scale: 2.4, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.5, ease: "back.out(2)" }, ${r2(g + 0.4)});`);
  L.push(`      tl.to("#${p}-new", { scale: 1.12, transformOrigin: "50% 50%", duration: 0.35, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 1), 0.7)} }, ${r2(g + 1)});`);
  L.push(`      tl.to("#${p}-pl", { x: 30, y: -8, duration: 0.8, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g), 1.6)} }, ${g});`);
  L.push(`      tl.to("#${p}-clk-hand", { rotation: 360, svgOrigin: "820 180", duration: 1.2, ease: "none", repeat: ${Math.min(60, Math.floor((t.leave - g) / 1.2))} }, ${r2(g + 0.6)});`);
  L.push(`      tl.to("#${p}-clk", { scale: 1.1, transformOrigin: "50% 50%", duration: 0.3, yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 0.6), 0.6)} }, ${r2(g + 0.6)});`);
  pillIn(L, `#${p}-left`, g + 1);
  emote(L, q(p, "chris"), "wow", g + 0.8);
  hop(L, q(p, "chris"), g + 0.9, 30, 2);
  flap(L, p, g + 1, 15, -40);
  return { svg, lines: L.join("\n") };
}

function fakeUrlScene(p, t) {
  const { L, g } = start(t);
  const bar = (id, y, text, w) => `<g id="${id}"><rect x="140" y="${y}" width="${w}" height="76" rx="38" ${ink("#ffffff")}/>
    <g transform="translate(184 ${y + 38})"><rect x="-14" y="-6" width="28" height="22" rx="4" fill="#9aa4b8"/><path d="M-9 -6 L-9 -14 Q-9 -22 0 -22 Q9 -22 9 -14 L9 -6" fill="none" stroke="#9aa4b8" stroke-width="5"/></g>
    <text x="220" y="${y + 50}" font-size="34" ${FONT} fill="${INK}" textLength="230" lengthAdjust="spacingAndGlyphs">lango-air.com</text>${text}</g>`;
  const svg = shell(p, `${page(p)}
    ${paper(p, bar(`${p}-real`, 100, "", 560))}
    ${paper(p, bar(`${p}-fake`, 290, `<text x="456" y="340" font-size="34" ${FONT} fill="#e0393e" textLength="320" lengthAdjust="spacingAndGlyphs">.cheap-deal88.top</text>`, 680))}
    <rect id="${p}-hl" x="446" y="300" width="342" height="56" rx="12" fill="#F9B545" fill-opacity="0.35" stroke="#F9B545" stroke-width="4" opacity="0"/>
    ${paper(p, tick(`${p}-ok`, 760, 138) + redX(`${p}-x`, 880, 328))}
    ${pill(p, `${p}-p1`, 420, 230, "真", "#3FBFA5", 34)}${pill(p, `${p}-p2`, 700, 420, "假：多咗一截", "#e0393e", 30)}
    ${magnifier(`${p}-mag`, 300, 330, 1)}`);
  drawOn(L, p, t);
  // go: the magnifier slides along the long address, finds the extra bit at the end
  L.push(`      tl.to("#${p}-mag", { opacity: 1, duration: 0.3 }, ${g});`);
  L.push(`      tl.to("#${p}-mag", { x: 400, duration: 2.4, ease: "power1.inOut" }, ${r2(g + 0.3)});`);
  L.push(`      tl.fromTo("#${p}-hl", { opacity: 0, scaleX: 0.1, transformOrigin: "0% 50%" }, { opacity: 1, scaleX: 1, duration: 0.8 }, ${r2(g + 1.6)});`);
  pop(L, `#${p}-x`, g + 2.8);
  pillIn(L, `#${p}-p2`, g + 3);
  L.push(`      tl.to("#${p}-fake", { x: 8, duration: 0.07, yoyo: true, repeat: 7 }, ${r2(g + 2.9)});`);
  // the short, plain one is the real address
  L.push(`      tl.to("#${p}-mag", { x: 150, y: -190, duration: 1, ease: "power2.inOut" }, ${r2(g + 3.6)});`);
  pop(L, `#${p}-ok`, g + 4.6);
  pillIn(L, `#${p}-p1`, g + 4.8);
  L.push(`      tl.to("#${p}-real", { scale: 1.04, transformOrigin: "0% 50%", duration: 0.4, ease: "sine.inOut", yoyo: true, repeat: 3 }, ${r2(g + 4.8)});`);
  L.push(`      tl.to("#${p}-mag", { opacity: 0, duration: 0.4 }, ${r2(g + 5.6)});`);
  return { svg, lines: L.join("\n") };
}

function officialAppScene(p, t) {
  const { L, g } = start(t);
  const app = `<rect x="10" y="14" width="120" height="44" fill="#4f8fe0"/>${plane(`${p}-apl`, 70, 36, 0.42)}
    <text x="70" y="112" text-anchor="middle" font-size="28" ${FONT} fill="${INK}">$4980</text>
    <rect x="26" y="134" width="88" height="30" rx="15" fill="#2e9e5b"/>`;
  const svg = shell(p, `${room(p, "classroom")}
    <g transform="translate(160 500)">${parrot(p)}</g>
    ${who(p, "chris", 330, 505, 270)}${who(p, "tommy", 620, 505, 330)}
    ${paper(p, phone(`${p}-ph`, 860, 260, 140, 210, app))}
    ${paper(p, tick(`${p}-ok`, 950, 150))}
    ${pill(p, `${p}-pill`, 860, 410, "官方 app", "#54ADF4", 30, INK)}
    ${burst(p, L, "sp", 860, 250, g + 1.4, 7, 120)}`);
  drawOn(L, p, t);
  breathe(L, q(p, "chris"), t.at, t, 1.8);
  breathe(L, q(p, "tommy"), t.at + 0.3, t, 1.7);
  emote(L, q(p, "chris"), "q", t.at + 0.4, g + 2.2);
  L.push(`      tl.set("#${p}-ph", { opacity: 0 }, 0);`);
  // go: Tommy points at his phone: the airline's own app
  talk(L, q(p, "tommy"), g, 2);
  L.push(`      tl.fromTo("#${p}-ph", { opacity: 0, x: -120, y: 40, scale: 0.6, transformOrigin: "50% 50%" }, { opacity: 1, x: 0, y: 0, scale: 1, duration: 0.6, ease: "back.out(1.4)" }, ${r2(g + 0.3)});`);
  pillIn(L, `#${p}-pill`, g + 1);
  pop(L, `#${p}-ok`, g + 2);
  // Chris is relieved; Bobo flaps and hops
  emote(L, q(p, "chris"), "love", g + 2.4);
  hop(L, q(p, "chris"), g + 2.4, 24, 2);
  flap(L, p, g + 2.6, 15, -40);
  L.push(`      tl.to("#${p}-bobo", { y: -30, duration: 0.3, ease: "power2.out", yoyo: true, repeat: 3 }, ${r2(g + 2.6)});`);
  return { svg, lines: L.join("\n") };
}

// ---------------------------------------------------------------------------------------------------------------
// Lesson 4: an "AI master" bot.

function gameRankScene(p, t) {
  const { L, g } = start(t);
  const board = `<rect x="14" y="14" width="332" height="222" fill="#2B2F55"/>
    <text x="40" y="58" font-size="24" ${FONT} fill="#F9B545">TOP</text>
    <circle cx="58" cy="102" r="24" fill="#FFE6F0"/>${face("jessica", 58, 78, 110)}<rect id="${p}-bj" x="96" y="88" width="20" height="28" rx="10" fill="#F57FA8"/>
    <circle cx="58" cy="172" r="24" fill="#FFE1D6"/>${face("ryan", 58, 148, 100)}<rect id="${p}-br" x="96" y="158" width="20" height="28" rx="10" fill="#e0393e"/>`;
  const svg = shell(p, `${room(p, "playroom")}
    ${who(p, "ryan", 330, 505, 290)}
    ${paper(p, screen(`${p}-game`, 560, 110, 360, 250, board))}
    ${steam(`${p}-steam`, 300, 170)}
    ${pill(p, `${p}-one`, 870, 128, "No.1", "#F9B545", 30, INK)}
    ${burst(p, L, "sp", 820, 200, g + 2.3, 6, 80)}`);
  drawOn(L, p, t);
  breathe(L, q(p, "ryan"), t.at, t, 1.5);
  talk(L, q(p, "ryan"), t.at + 0.4, 0.6);
  // go: the bars race: Ryan's grows, but Jessica's shoots past it to number 1
  L.push(`      tl.to("#${p}-br", { attr: { width: 150 }, duration: 1.6, ease: "power1.out" }, ${g});`);
  L.push(`      tl.to("#${p}-bj", { attr: { width: 230 }, duration: 2.2, ease: "power2.inOut" }, ${g});`);
  pillIn(L, `#${p}-one`, g + 2.3);
  // Ryan steams and stamps
  emote(L, q(p, "ryan"), "wow", g + 2.4, g + 3.2);
  L.push(`      tl.fromTo("#${p}-steam", { opacity: 0 }, { opacity: 1, duration: 0.3 }, ${r2(g + 2.8)});`);
  L.push(`      tl.to("#${p}-steam", { y: -14, duration: 0.45, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 3), 0.9)} }, ${r2(g + 3)});`);
  shake(L, q(p, "ryan"), g + 2.8, 11);
  hop(L, q(p, "ryan"), g + 3.6, 14, 3);
  return { svg, lines: L.join("\n") };
}

function aiMasterScene(p, t) {
  const { L, g } = start(t);
  const coins = [0, 1, 2, 3].map((i) => coin(`${p}-c${i}`, [300, 260, 830, 860][i], [200, 280, 200, 300][i], [24, 18, 22, 16][i])).join("");
  const svg = shell(p, `${page(p)}
    ${paper(p, phone(`${p}-ph`, 550, 260, 290, 440, ""))}
    ${paper(p, robot(`${p}-bot`, 550, 230, 1.3))}
    ${bubble(p, `${p}-say`, 420, 300, 260, 84, 470, `<text x="550" y="356" text-anchor="middle" font-size="46" ${FONT} fill="#e0393e">x10 !</text>`, "#FFF4C9")}
    ${paper(p, coins)}
    ${pill(p, `${p}-pay`, 220, 420, "$100", "#e0393e", 38)}
    ${pill(p, `${p}-pw`, 880, 470, "密碼？", "#A1268E", 30)}
    <g transform="translate(860 400)"><g id="${p}-key" opacity="0">${keyIcon(`${p}-k`, 0, 0, 1.3)}</g></g>`);
  drawOn(L, p, t);
  L.push(`      tl.to("#${p}-bot", { y: -8, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - t.at), 1.2)} }, ${r2(t.at + 0.5)});`);
  L.push(`      tl.to("#${p}-bot-bulb", { attr: { fill: "#F9B545" }, duration: 0.3, yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - t.at), 0.6)} }, ${r2(t.at + 0.5)});`);
  // go: "x10!": coins multiply around it
  pop(L, `#${p}-say`, g);
  [0, 1, 2, 3].forEach((i) => L.push(`      tl.fromTo("#${p}-c${i}", { opacity: 0, scale: 0.2, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2)" }, ${r2(g + 0.6 + i * 0.2)});`));
  [0, 1, 2, 3].forEach((i) => L.push(`      tl.to("#${p}-c${i}", { y: -12, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 1.5), 1)} }, ${r2(g + 1.5 + i * 0.1)});`));
  // but first: pay $100, and hand over your password key
  pillIn(L, `#${p}-pay`, g + 2.6);
  pillIn(L, `#${p}-pw`, g + 3.2);
  L.push(`      tl.fromTo("#${p}-key", { opacity: 1, x: 0, y: 0 }, { x: -180, y: -130, duration: 1.6, ease: "power1.inOut", immediateRender: false }, ${r2(g + 3.6)});`);
  L.push(`      tl.to("#${p}-key", { rotation: 15, transformOrigin: "50% 50%", duration: 0.2, yoyo: true, repeat: 7 }, ${r2(g + 3.6)});`);
  return { svg, lines: L.join("\n") };
}

function teamHelpScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${room(p, "park")}
    ${who(p, "jessica", 280, 505, 260)}${who(p, "ryan", 520, 505, 285)}${who(p, "chris", 750, 505, 260)}${who(p, "dan", 930, 505, 250)}
    <g transform="translate(500 140)"><g id="${p}-key">${keyIcon(`${p}-k`, 0, 0, 1)}</g></g>
    ${paper(p, lockIcon(`${p}-lock`, 528, 140, 1.15))}
    ${pill(p, `${p}-pill`, 520, 60, "一齊睇！", "#3FBFA5")}
    ${burst(p, L, "sp", 528, 130, g + 2.1, 7, 100)}`);
  drawOn(L, p, t);
  emote(L, q(p, "ryan"), "sad", t.at + 0.3, g + 2.4);
  breathe(L, q(p, "ryan"), t.at, t, 1.6);
  bob(L, `#${p}-key`, t.at, t, -6, 1.2);
  // go: the friends come in from both sides
  walkIn(L, q(p, "jessica"), -400, g, 1.1);
  walkIn(L, q(p, "chris"), 400, g + 0.1, 1.1);
  walkIn(L, q(p, "dan"), 400, g + 0.2, 1.2);
  pillIn(L, `#${p}-pill`, g + 1.2);
  // a lock snaps shut over the key
  L.push(`      tl.to("#${p}-key", { opacity: 0.25, duration: 0.3 }, ${r2(g + 1.6)});`);
  L.push(`      tl.fromTo("#${p}-lock", { opacity: 0, y: -60 }, { opacity: 1, y: 0, duration: 0.4, ease: "bounce.out" }, ${r2(g + 1.4)});`);
  L.push(`      tl.fromTo("#${p}-lock-arc", { y: -16 }, { y: 0, duration: 0.2, ease: "power3.in" }, ${r2(g + 2)});`);
  // Ryan cheers up; everyone hops
  emote(L, q(p, "ryan"), "love", g + 2.6);
  ["ryan", "jessica", "chris", "dan"].forEach((w, i) => hop(L, q(p, w), g + 2.8 + i * 0.12, 26, 2));
  return { svg, lines: L.join("\n") };
}

// ---------------------------------------------------------------------------------------------------------------
// Lesson 5: a fake video call to Uncle Tommy.

function principal(p, x, y, s) {
  const r = `${p}-pr`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><g id="${r}">
    <path d="M-70 120 L-60 40 Q0 20 60 40 L70 120Z" fill="#4a4a5a"/>
    <path d="M-12 30 L0 70 L12 30Z" fill="#e0393e"/>
    <circle cx="0" cy="-10" r="50" fill="${SKIN}"/>
    <path d="M-50 -20 Q-50 -66 0 -64 Q50 -66 50 -20 Q30 -44 0 -42 Q-30 -44 -50 -20Z" fill="#5a4a3a"/>
    <circle cx="-18" cy="-8" r="5" fill="${INK}"/><circle cx="18" cy="-8" r="5" fill="${INK}"/>
    <ellipse id="${r}-mouth" cx="0" cy="20" rx="12" ry="8" fill="#c9545f"/></g></g>`;
}
function principalCallScene(p, t) {
  const { L, g } = start(t);
  const call = `<rect x="14" y="14" width="352" height="232" fill="#DFE8F5"/>${principal(p, 190, 150, 1)}<rect id="${p}-gl" x="14" y="100" width="352" height="10" fill="#4fd6e6" opacity="0"/>`;
  const svg = shell(p, `${room(p, "classroom")}
    ${who(p, "tommyFinger", 330, 505, 330)}
    ${paper(p, screen(`${p}-lap`, 560, 120, 380, 260, call, true))}
    ${paper(p, clock(`${p}-clk`, 1010, 80, 34))}
    ${steam(`${p}-steam`, 300, 150)}
    ${pill(p, `${p}-money`, 750, 440, "即刻過數！", "#e0393e", 32)}
    ${pill(p, `${p}-ten`, 1010, 150, "10 分鐘", "#F9B545", 24, INK)}`);
  drawOn(L, p, t);
  breathe(L, q(p, "tommy"), t.at, t, 1.7);
  bob(L, `#${p}-pr`, t.at, t, -4, 1.4);
  // go: "the principal" talks fast; he wants money now; the clock races
  L.push(`      tl.to("#${p}-pr-mouth", { scaleY: 0.2, transformOrigin: "50% 50%", duration: 0.1, yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g), 0.2)} }, ${g});`);
  for (let k = 0; k < 8; k++) L.push(`      tl.to("#${p}-gl", { opacity: 0.7, y: ${(k * 41) % 110 - 50}, duration: 0.05, yoyo: true, repeat: 1 }, ${r2(g + 1.4 + k * 2.1)});`);
  pillIn(L, `#${p}-money`, g + 1);
  L.push(`      tl.to("#${p}-clk-hand", { rotation: 360, svgOrigin: "1010 80", duration: 0.8, ease: "none", repeat: ${Math.min(90, Math.floor((t.leave - g) / 0.8))} }, ${r2(g + 0.6)});`);
  pillIn(L, `#${p}-ten`, g + 1.6);
  // Tommy gets hot under the collar: wow, steam, sweat, a shake
  emote(L, q(p, "tommy"), "wow", g + 1.6, g + 3);
  L.push(`      tl.fromTo("#${p}-steam", { opacity: 0 }, { opacity: 1, duration: 0.3 }, ${r2(g + 2.4)});`);
  L.push(`      tl.to("#${p}-steam", { y: -16, duration: 0.45, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 2.8), 0.9)} }, ${r2(g + 2.8)});`);
  emote(L, q(p, "tommy"), "sad", g + 3.1);
  shake(L, q(p, "tommy"), g + 3.2, 9);
  return { svg, lines: L.join("\n") };
}

function kidsRescueScene(p, t) {
  const { L, g } = start(t);
  const call = `<rect x="14" y="14" width="232" height="152" fill="#DFE8F5"/>${principal(p, 130, 104, 0.62)}
    <path id="${p}-glitch" d="M70 70 L190 70 M80 100 L180 100" stroke="#4fd6e6" stroke-width="7" opacity="0"/>`;
  const svg = shell(p, `${room(p, "classroom")}
    ${who(p, "tommyFinger", 700, 505, 310)}
    ${paper(p, screen(`${p}-lap`, 820, 200, 260, 180, call, true))}
    <g id="${p}-team">${who(p, "ryan", 110, 505, 250)}${who(p, "chris", 250, 505, 240)}${who(p, "jessica", 390, 505, 235)}${who(p, "dan", 540, 505, 230)}</g>
    ${paper(p, stopHand(`${p}-stop`, 260, 150, 1))}
    <circle id="${p}-ring" cx="950" cy="296" r="62" fill="none" stroke="#e0393e" stroke-width="6" stroke-dasharray="10 7" opacity="0"/>
    ${paper(p, phone(`${p}-ph`, 560, 230, 70, 124, `<rect x="9" y="18" width="52" height="28" rx="6" fill="#2e9e5b"/>`, ' opacity="0"'))}
    ${paper(p, tick(`${p}-ok`, 840, 130))}
    ${pill(p, `${p}-pill`, 540, 80, "打返辦公室", "#3FBFA5", 30)}
    ${burst(p, L, "sp", 760, 160, g + 4.8, 7, 110)}`);
  drawOn(L, p, t);
  breathe(L, q(p, "tommy"), t.at, t, 1.7);
  emote(L, q(p, "tommy"), "sad", t.at + 0.3, g + 4.4);
  L.push(`      tl.set("#${p}-team", { x: -700 }, 0);`);
  // go: the four run in from the left
  walkIn(L, `#${p}-team`, -700, g, 1.2);
  // Chris: stop!
  hop(L, q(p, "chris"), g + 1.2, 26);
  pop(L, `#${p}-stop`, g + 1.3);
  // Jessica points out the glitchy face
  lean(L, q(p, "jessica"), g + 2, 8);
  L.push(`      tl.to("#${p}-glitch", { opacity: 1, duration: 0.05, yoyo: true, repeat: 15, repeatDelay: 0.1 }, ${r2(g + 2.1)});`);
  L.push(`      tl.fromTo("#${p}-ring", { opacity: 0, scale: 0.4, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, rotation: 30, duration: 0.4, ease: "back.out(2)" }, ${r2(g + 2.3)});`);
  // Dan holds up a phone: he calls the school office's own number
  L.push(`      tl.fromTo("#${p}-ph", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.4, ease: "back.out(2)" }, ${r2(g + 3.2)});`);
  pillIn(L, `#${p}-pill`, g + 3.6);
  // Tommy breathes out: a heart, a tick
  fade(L, `#${p}-stop`, g + 4.4, 0, 0.3);
  emote(L, q(p, "tommy"), "love", g + 4.6);
  hop(L, q(p, "tommy"), g + 4.6, 20, 2);
  pop(L, `#${p}-ok`, g + 4.8);
  return { svg, lines: L.join("\n") };
}

function stopCheckAskScene(p, t) {
  const { L, g } = start(t);
  const card = (id, x, color, inner, label, lc) => `<g id="${id}" opacity="0"><g filter="url(#${p}-paperF)"><rect x="${x - 85}" y="24" width="170" height="170" rx="34" fill="${color}"/>${inner}</g>
    <g filter="url(#${p}-soft)"><rect x="${x - 40}" y="176" width="80" height="54" rx="27" fill="${lc}" stroke="#fff" stroke-width="4"/><text x="${x}" y="215" text-anchor="middle" font-size="34" ${FONT} fill="#fff">${label}</text></g></g>`;
  const svg = shell(p, `${page(p)}
    ${who(p, "ryan", 170, 510, 210)}${who(p, "jessica", 330, 510, 200)}${who(p, "tommyWave", 550, 510, 250)}${who(p, "chris", 770, 510, 200)}${who(p, "dan", 930, 510, 195)}
    ${card(`${p}-s0`, 330, "#FFD9D9", stopHand(`${p}-hand`, 330, 116, 1.05).replace(' opacity="0"', ""), "停", "#e0393e")}
    ${card(`${p}-s1`, 550, "#DFF1FF", magnifier(`${p}-mag`, 536, 96, 0.85).replace(' opacity="0"', ""), "查", "#54ADF4")}
    ${card(`${p}-s2`, 770, "#DFF5E4", phone(`${p}-ph`, 770, 110, 64, 118, `<rect x="9" y="18" width="46" height="24" rx="6" fill="#2e9e5b"/>`), "問", "#3FBFA5")}
    <g transform="translate(1030 300)">${parrot(p)}</g>
    ${confetti(p, L, g + 5.2)}`);
  drawOn(L, p, t);
  bob(L, `#${p}-bobo`, t.at, t, -5, 1);
  ["ryan", "jessica", "tommyWave", "chris", "dan"].forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
  // go: the three steps pop up one by one: stop, check, ask
  [0, 1, 2].forEach((i) => {
    const at = g + i * 1.6;
    L.push(`      tl.fromTo("#${p}-s${i}", { opacity: 0, y: 40, scale: 0.5, transformOrigin: "50% 50%" }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.8)" }, ${r2(at)});`);
    L.push(`      tl.to("#${p}-s${i}", { scale: 1.08, transformOrigin: "50% 50%", duration: 0.25, yoyo: true, repeat: 1 }, ${r2(at + 0.6)});`);
    flap(L, p, at + 0.3, 5, -40);
  });
  // then everyone hops, confetti falls, Bobo flies up
  ["ryan", "jessica", "tommyWave", "chris", "dan"].forEach((w, i) => { hop(L, q(p, w), g + 5 + i * 0.1, 30, 3); emote(L, q(p, w), "love", g + 5.2 + i * 0.1); });
  L.push(`      tl.to("#${p}-bobo", { x: -140, y: -210, duration: 2.4, ease: "sine.inOut" }, ${r2(g + 5.4)});`);
  flap(L, p, g + 5.4, 19, -45);
  return { svg, lines: L.join("\n") };
}

export const AI_SCAM_SCENES = {
  "scam-dan-call": danCallScene,
  "scam-voice-clone": voiceCloneScene,
  "scam-call-back": callBackScene,
  "scam-tommy-video": tommyVideoScene,
  "scam-deepfake-clues": deepfakeCluesScene,
  "scam-real-tommy": realTommyScene,
  "scam-cheap-ticket": cheapTicketScene,
  "scam-fake-url": fakeUrlScene,
  "scam-official-app": officialAppScene,
  "scam-game-rank": gameRankScene,
  "scam-ai-master": aiMasterScene,
  "scam-team-help": teamHelpScene,
  "scam-principal-call": principalCallScene,
  "scam-kids-rescue": kidsRescueScene,
  "scam-stop-check-ask": stopCheckAskScene,
};

// The Book A drawing kit, shared with the other storytelling courses that use the same cast (hanzi-story.js).
export const BOOK_A = {
  INK, CREAM, FONT, COLS, SKIN, r2, yoyos, ink, tint, drawOn, emotes, room, page, paper, who, q, breathe, hop, tilt, lean, talk, shake,
  walkIn, emote, pop, fade, bob, bubble, pill, pillIn, burst, confetti, tick, redX, sparkle, heart, parrot, flap, shell, start,
  phone, screen, face, wave, pulseWave, magnifier, stopHand, lockIcon, keyIcon,
};
