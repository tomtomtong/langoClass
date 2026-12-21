// The hand-drawn animated scenes of 「AI 呃人偵探隊」, the AI scam storytelling course
// (autoclass-video/lessons/ai-scam-story-*.json), for the live player (public/autoclass-scene-frame.html).
// Same contract as the other scenes: make(p, { at, go, leave }) gives { svg, lines }, where `lines` are GSAP
// timeline calls on `tl`; every motion is finite. The look is paper collage, like money.js: flat cut paper with a
// thin light cut edge, torn backing sheets, a fixed grain and small cast shadows. Every piece is laid by 0.6 s
// (the still picture a held or reduced-motion frame shows).
//
// The cast follows the Lango character sheet: Chris Wong (blue hair, round glasses, red vest; good with tech),
// Dan (orange curls, mustard top, navy overalls with a bear badge; Chris's cheerful old friend), Jessica (long pink
// hair, blue headphones, light blue dress, green eyes; the exchange student), Ryan (spiky black hair, blue headband,
// red jacket; sporty and competitive), Uncle Tommy (grey hair and moustache, starry navy wizard hat, navy coat with
// a pink star; their teacher) and Bobo, Chris's talking parrot. Cut from paper, simply.
//
// Story cards (fact, viewBox 1100 x 520, the action kept between x 150 and 950):
//   Lesson 1, a cloned voice
//   scam-dan-call        Dan at home: the phone rings, "Jessica" is calling, her voice wave pulses; Dan looks worried
//   scam-voice-clone     a few seconds of Jessica's real video go into an AI box, and the same wave comes out of the phone
//   scam-call-back       Chris holds up his hand, Dan hangs up, calls Jessica's own number back: the real Jessica smiles
//   Lesson 2, a deepfake video
//   scam-tommy-video     Ryan's tablet: "Uncle Tommy" gives away money and a prize; coins fly, Ryan cheers
//   scam-deepfake-clues  a magnifier passes over the fake Tommy: his mouth out of step, no blinks, six fingers, a warped edge
//   scam-real-tommy      the real Tommy turns out his empty pockets ("I never give money away!"); Ryan blushes, Chris laughs
//   Lesson 3, a fake website
//   scam-cheap-ticket    Chris at his laptop: a plane ticket ad, its price falling, a countdown ticking; Bobo flaps
//   scam-fake-url        two address bars, the real one and the long fake one: the magnifier finds the extra bit
//   scam-official-app    Tommy checks on the airline's own app on his phone: the real price, a tick; Chris and Bobo nod
//   Lesson 4, an "AI master" bot
//   scam-game-rank       Ryan's game ranking: Jessica's bar beats his, he steams
//   scam-ai-master       a smiling robot in the phone promises x10 coins, asks for $100 and his password key
//   scam-team-help       Jessica, Chris and Dan gather round; a lock snaps shut on the key; Ryan smiles, high five
//   Lesson 5, a fake video call to Tommy
//   scam-principal-call  Tommy at his laptop: "the principal" on a video call wants money now; a clock, Tommy steams
//   scam-kids-rescue     the four run in: Chris's stop hand, Jessica points at the glitch, Dan phones the real office
//   scam-stop-check-ask  the three steps light up one by one, a hand, a magnifier, a phone; all five cheer, Bobo flies
const INK = "#362e2a";
const EDGE = "#f9e8cf"; // the light cut edge of a paper piece
const SKIN = "#f7d3b5";
const SKIN_T = "#e9b48f"; // Ryan's warmer skin
const WALL = "#f6eedf";
const FLOOR = "#e3cfae";

const r2 = (n) => Math.round(n * 100) / 100;
// An odd repeat count for a yoyo, so the motion ends where it began; at least 1.
const yoyos = (life, period) => 2 * Math.max(1, Math.floor(life / period)) - 1;

// A cut paper piece: its colour fades in as it is laid (see drawOn), with a thin light cut edge.
// Open strokes (`fill="none"`) keep their ink colour.
const ink = (fill, w = 5, stroke = INK) => {
  const face = fill === "none" ? stroke : EDGE;
  const edge = fill === "none" ? w : Math.min(w, 2.5);
  return `class="ink" fill="${fill}" fill-opacity="0" stroke="${face}" stroke-width="${edge}" stroke-linejoin="round" stroke-linecap="round"`;
};
// A colour patch with no outline that fades in with the fills.
const tint = (fill, op = 1) => `class="ink" fill="${fill}" fill-opacity="0" data-op="${op}" stroke="none"`;
// A plain shape that is there from the start (small details, faces).
const solid = (fill, w = 3) => `fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const FONT = `font-family="Nunito, 'Noto Sans TC', 'Comic Sans MS', sans-serif" font-weight="800"`;

function defs(p) {
  return `<defs>
    <filter id="${p}-shadow" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
      <feDropShadow dx="2" dy="5" stdDeviation="3" flood-color="#4d3425" flood-opacity=".24"/>
    </filter>
    <pattern id="${p}-grain" width="67" height="43" patternUnits="userSpaceOnUse">
      <path d="M3 9h2m13 20h2m37-15h3M6 36h1m29-31h2m6 26h2m17 9h1" stroke="#403025" stroke-width=".7" opacity=".32"/>
      <path d="M10 17h3m11 23h2m38-18h3m-30-7h1m15-10h2" stroke="#fffdf2" opacity=".82"/>
      <circle cx="28" cy="22" r=".8" fill="#50372b" opacity=".24"/>
    </pattern>
  </defs>`;
}

// Torn backing sheets behind every scene.
function backing(W, H, a = "#d9aa91", b = "#bbc5aa") {
  return `<rect width="${W}" height="${H}" fill="#eee0cd"/>
    <path d="M0 50L${r2(W * 0.79)} 0H${W}V${H}H0Z" fill="#f8eddc"/>
    <path d="M0 0H${r2(W * 0.19)}L${r2(W * 0.16)} 29l-23 5-15 21-25-1-20 17-18 2-14 19L0 ${r2(H * 0.23)}Z" fill="${a}"/>
    <path d="M${W} 0V${r2(H * 0.24)}l-34-22-8-16-21-2-15-20-22-5-20-20-25-4-16-25Z" fill="${b}"/>`;
}
const grain = (p, W, H) => `<rect width="${W}" height="${H}" fill="url(#${p}-grain)" opacity=".6" pointer-events="none"/>`;

// The scene settles as one sheet; its paper pieces are laid in a short stagger.
function drawOn(L, p, t) {
  L.push(`      tl.fromTo("#${p}-scene", { opacity: 0 }, { opacity: 1, duration: 0.24, ease: "power1.out" }, ${t.at});`);
  L.push(`      tl.to("#${p}-scene .ink", { attr: { "fill-opacity": (i, el) => el.getAttribute("data-op") || 1 }, duration: 0.18, stagger: { amount: 0.22 } }, ${r2(t.at + 0.08)});`);
}

// A gentle idle bob for a character group, from `from` until the scene leaves.
const bob = (L, sel, from, t, dy = -5, period = 1.4) =>
  L.push(`      tl.to("${sel}", { y: ${dy}, duration: ${r2(period / 2)}, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - from), period)} }, ${r2(from)});`);
// The eyes close for a blink now and then (the eyes group squashes); a fixed number of blinks.
function blinks(L, sel, from, t, every = 3.2) {
  const n = Math.min(24, Math.floor((t.leave - from) / every));
  for (let k = 0; k < n; k++) L.push(`      tl.to("${sel}", { scaleY: 0.1, transformOrigin: "50% 50%", duration: 0.07, yoyo: true, repeat: 1 }, ${r2(from + 0.8 + k * every + (k % 3) * 0.4)});`);
}
// Swap one face (mouth) for another: everything matching `off` fades, `on` shows.
const face = (L, off, on, at) => {
  L.push(`      tl.to("${off}", { opacity: 0, duration: 0.12 }, ${r2(at)});`);
  L.push(`      tl.to("${on}", { opacity: 1, duration: 0.12 }, ${r2(at)});`);
};
const pop = (L, sel, at, s0 = 0.2) => L.push(`      tl.fromTo("${sel}", { opacity: 0, scale: ${s0}, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2.2)" }, ${r2(at)});`);
const fade = (L, sel, at, to = 1, d = 0.3) => L.push(`      tl.to("${sel}", { opacity: ${to}, duration: ${d} }, ${r2(at)});`);

// ---------------------------------------------------------------------------------------------------------------
// The cast. Each is drawn with the middle of its feet at (0, 0), facing the viewer, about 250 tall (Tommy 300).
// Ids: <p>-<who> (the whole body), -armL / -armR (shoulder at the top), -eyes, -m-smile / -m-o / -m-sad (mouths:
// only `mood` shows at first), -head.

const MOODS = ["smile", "o", "sad"];
function mouths(q, y, mood, w = 16) {
  const shapes = {
    smile: `<path d="M${-w} ${y} Q0 ${y + w * 1.1} ${w} ${y}" fill="#c9545f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
    o: `<ellipse cx="0" cy="${y + 4}" rx="${r2(w * 0.55)}" ry="${r2(w * 0.7)}" fill="#c9545f" stroke="${INK}" stroke-width="3"/>`,
    sad: `<path d="M${-w * 0.8} ${y + 8} Q0 ${y - 4} ${w * 0.8} ${y + 8}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  };
  return MOODS.map((m) => `<g id="${q}-m-${m}" opacity="${m === mood ? 1 : 0}">${shapes[m]}</g>`).join("");
}
function eyes(q, y, iris, gap = 26, r = 13, glasses = false) {
  const one = (x) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r2(r * 1.15)}" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="${y + 2}" r="${r2(r * 0.68)}" fill="${iris}"/><circle cx="${x}" cy="${y + 2}" r="${r2(r * 0.34)}" fill="${INK}"/><circle cx="${x + r * 0.3}" cy="${y - r * 0.3}" r="${r2(r * 0.25)}" fill="#fff"/>`;
  const specs = glasses ? `<circle cx="${-gap}" cy="${y}" r="${r + 8}" fill="none" stroke="#7fd0d6" stroke-width="4"/><circle cx="${gap}" cy="${y}" r="${r + 8}" fill="none" stroke="#7fd0d6" stroke-width="4"/><path d="M${-gap + r + 8} ${y} L${gap - r - 8} ${y}" stroke="#7fd0d6" stroke-width="4"/>` : "";
  return `<g id="${q}-eyes">${one(-gap)}${one(gap)}</g>${specs}`;
}
// Two arms hanging from the shoulders at (±sx, sy), length len; `sleeve` colour, hand skin.
function arms(q, sx, sy, len, sleeve, skin) {
  const arm = (side) => {
    const x = side * sx;
    return `<g id="${q}-arm${side < 0 ? "L" : "R"}"><path d="M${x - 11} ${sy} L${x - 12 + side * 6} ${sy + len} L${x + 12 + side * 6} ${sy + len} L${x + 11} ${sy}Z" ${ink(sleeve, 4)}/><circle cx="${x + side * 6}" cy="${sy + len + 10}" r="13" ${ink(skin, 4)}/></g>`;
  };
  return arm(-1) + arm(1);
}
const legs = (pants, shoe, top = -70, gap = 18) =>
  `<path d="M${-gap - 16} ${top} L${-gap - 14} -14 L${-gap + 14} -14 L${-gap + 12} ${top}Z" ${ink(pants, 4)}/><path d="M${gap - 12} ${top} L${gap - 14} -14 L${gap + 14} -14 L${gap + 16} ${top}Z" ${ink(pants, 4)}/>` +
  `<path d="M${-gap - 22} -2 Q${-gap - 22} -20 ${-gap} -20 Q${-gap + 18} -20 ${-gap + 18} -2Z" ${ink(shoe, 4)}/><path d="M${gap - 18} -2 Q${gap - 18} -20 ${gap} -20 Q${gap + 22} -20 ${gap + 22} -2Z" ${ink(shoe, 4)}/>`;

function chris(p, mood = "smile") {
  const q = `${p}-chris`;
  return `<g id="${q}">
    ${legs("#263452", "#3b4a6b")}
    ${arms(q, 46, -150, 58, "#ffffff", SKIN)}
    <path d="M-44 -152 Q0 -166 44 -152 L50 -70 L-50 -70Z" ${ink("#ffffff", 4)}/>
    <path d="M-42 -150 L-8 -150 L0 -110 L8 -150 L42 -150 L46 -86 L0 -74 L-46 -86Z" ${ink("#b8333a", 4)}/>
    <path d="M-8 -150 L0 -122 L8 -150" fill="#ffffff" stroke="${INK}" stroke-width="3"/>
    <g id="${q}-head"><circle cx="0" cy="-210" r="60" ${ink(SKIN)}/>
      <path d="M-64 -214 Q-70 -282 -4 -284 Q66 -284 64 -210 Q48 -246 18 -240 Q-6 -258 -24 -238 Q-50 -248 -64 -214Z" ${ink("#2f4fae")}/>
      <path d="M-62 -218 L-70 -176 L-52 -196Z M62 -218 L70 -176 L52 -196Z" ${ink("#2f4fae", 4)}/>
      ${eyes(q, -206, "#3d8fe0", 24, 12, true)}${mouths(q, -176, mood, 13)}</g>
  </g>`;
}
function dan(p, mood = "smile") {
  const q = `${p}-dan`;
  const curls = [-52, -30, -8, 14, 36, 54].map((x, i) => `<circle cx="${x}" cy="${-262 + (i % 2) * 8}" r="22" ${ink("#d9641e", 4)}/>`).join("") +
    `<circle cx="-62" cy="-228" r="18" ${ink("#d9641e", 4)}/><circle cx="62" cy="-228" r="18" ${ink("#d9641e", 4)}/>`;
  return `<g id="${q}">
    ${legs("#24365e", "#9a5a2a", -60, 22)}
    ${arms(q, 56, -146, 56, "#d8b23e", SKIN)}
    <path d="M-54 -150 Q0 -168 54 -150 Q66 -100 56 -64 L-56 -64 Q-66 -100 -54 -150Z" ${ink("#d8b23e", 4)}/>
    <path d="M-48 -126 L48 -126 L56 -60 L-56 -60Z" ${ink("#24365e", 4)}/>
    <path d="M-40 -126 L-34 -152 M40 -126 L34 -152" stroke="#24365e" stroke-width="8" stroke-linecap="round"/>
    <g transform="translate(0 -100)"><rect x="-22" y="-16" width="44" height="32" rx="8" fill="#3d5a8a" stroke="${INK}" stroke-width="3"/><circle cx="0" cy="0" r="10" fill="#a86b3c"/><circle cx="-8" cy="-8" r="4" fill="#a86b3c"/><circle cx="8" cy="-8" r="4" fill="#a86b3c"/></g>
    <g id="${q}-head"><circle cx="0" cy="-206" r="62" ${ink(SKIN)}/>${curls}
      <circle cx="-38" cy="-182" r="9" fill="#f4a9a0" opacity="0.7"/><circle cx="38" cy="-182" r="9" fill="#f4a9a0" opacity="0.7"/>
      ${eyes(q, -204, "#a8642e", 25, 13)}${mouths(q, -172, mood, 14)}</g>
  </g>`;
}
function jessica(p, mood = "smile") {
  const q = `${p}-jess`;
  return `<g id="${q}">
    <path d="M-70 -220 Q-96 -120 -64 -96 L-40 -150Z M70 -220 Q96 -120 64 -96 L40 -150Z" ${ink("#ef8fa3", 4)}/>
    <path d="M-12 -40 L-14 -12 M12 -40 L14 -12" stroke="${SKIN}" stroke-width="14" stroke-linecap="round"/>
    <path d="M-30 -6 Q-30 -18 -14 -18 Q-2 -18 -2 -6Z M2 -6 Q2 -18 14 -18 Q30 -18 30 -6Z" ${ink("#6b3f24", 4)}/>
    ${arms(q, 40, -148, 54, "#9cc8ee", SKIN)}
    <path d="M-36 -152 Q0 -164 36 -152 L44 -100 L-44 -100Z" ${ink("#9cc8ee", 4)}/>
    <path d="M-44 -104 L44 -104 L66 -38 L0 -48 L-66 -38Z" ${ink("#4a74b5", 4)}/>
    <path d="M-18 -104 L0 -60 L18 -104Z" ${tint("#9cc8ee")}/>
    <g id="${q}-head"><circle cx="0" cy="-210" r="58" ${ink(SKIN)}/>
      <path d="M-66 -206 Q-72 -282 0 -282 Q72 -282 66 -206 Q40 -250 0 -244 Q-40 -250 -66 -206Z" ${ink("#ef8fa3")}/>
      <path d="M-72 -228 Q-74 -276 0 -282 Q74 -276 72 -228" fill="none" stroke="#4f8fe0" stroke-width="9" stroke-linecap="round"/>
      <rect x="-82" y="-236" width="22" height="40" rx="10" ${ink("#4f8fe0", 4)}/><rect x="60" y="-236" width="22" height="40" rx="10" ${ink("#4f8fe0", 4)}/>
      <circle cx="-34" cy="-184" r="8" fill="#f4a9a0" opacity="0.7"/><circle cx="34" cy="-184" r="8" fill="#f4a9a0" opacity="0.7"/>
      ${eyes(q, -206, "#4fb06a", 24, 13)}${mouths(q, -176, mood, 12)}</g>
  </g>`;
}
function ryan(p, mood = "smile") {
  const q = `${p}-ryan`;
  const spikes = "M-62 -226 L-80 -250 L-54 -258 L-60 -290 L-28 -276 L-18 -306 L6 -280 L26 -304 L36 -274 L66 -288 L58 -256 L82 -248 L62 -224 Q40 -262 0 -258 Q-40 -262 -62 -226Z";
  return `<g id="${q}">
    ${legs("#1f1f28", "#9a5a2a", -72, 20)}
    <path d="M-26 -66 L-28 -22 M28 -66 L30 -22" stroke="#4fd6e6" stroke-width="3"/>
    ${arms(q, 50, -156, 62, "#c0392b", SKIN_T)}
    <rect x="${50 + 6 - 14}" y="${-156 + 50}" width="28" height="14" rx="4" fill="#4fd6e6" stroke="${INK}" stroke-width="3"/>
    <path d="M-48 -160 Q0 -174 48 -160 L52 -72 L-52 -72Z" ${ink("#c0392b", 4)}/>
    <path d="M-16 -160 L16 -160 L14 -74 L-14 -74Z" ${tint("#d9c7a8")}/>
    <path d="M-40 -130 L-22 -130 M22 -130 L40 -130" stroke="#2f6fd0" stroke-width="6" stroke-linecap="round"/>
    <g id="${q}-head"><circle cx="0" cy="-212" r="60" ${ink(SKIN_T)}/>
      <path d="${spikes}" ${ink("#22222a")}/>
      <path d="M-64 -232 Q0 -254 64 -232 L62 -214 Q0 -236 -62 -214Z" ${ink("#2f6fd0", 4)}/>
      <path d="M-40 -222 L-12 -214 M40 -222 L12 -214" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
      ${eyes(q, -200, "#5a3a22", 24, 12)}${mouths(q, -170, mood, 15)}</g>
  </g>`;
}
function tommy(p, mood = "smile") {
  const q = `${p}-tommy`;
  const stars = [[-62, -360], [-30, -400], [40, -372]].map(([x, y]) => `<path d="M${x} ${y - 9} L${x + 3} ${y - 3} L${x + 9} ${y} L${x + 3} ${y + 3} L${x} ${y + 9} L${x - 3} ${y + 3} L${x - 9} ${y} L${x - 3} ${y - 3}Z" fill="#fff"/>`).join("");
  return `<g id="${q}">
    <path d="M-62 -170 L-90 -14 L90 -14 L62 -170Z" ${ink("#2b2f6b", 4)}/>
    <path d="M-60 -40 L-80 -16 L80 -16 L60 -40Z" ${tint("#a35fb8", 0.8)}/>
    ${legs("#1c1c26", "#6b4224", -40, 22)}
    ${arms(q, 66, -172, 70, "#2b2f6b", SKIN)}
    <path d="M-60 -176 Q0 -190 60 -176 L66 -60 L-66 -60Z" ${ink("#2b2f6b", 4)}/>
    <path d="M-20 -178 L0 -110 L20 -178Z" ${tint("#f4f0ea")}/>
    <path d="M-22 -178 L-6 -90 M22 -178 L6 -90" stroke="#a35fb8" stroke-width="8" stroke-linecap="round"/>
    <path d="M0 -122 L5 -110 L18 -108 L8 -99 L11 -86 L0 -93 L-11 -86 L-8 -99 L-18 -108 L-5 -110Z" fill="#ee5a7a" stroke="${INK}" stroke-width="2"/>
    <g id="${q}-head"><circle cx="0" cy="-238" r="62" ${ink(SKIN)}/>
      <path d="M-66 -236 Q-76 -296 -20 -300 L-30 -262 Q-56 -268 -66 -236Z M66 -236 Q76 -296 20 -300 L30 -262 Q56 -268 66 -236Z" ${ink("#c9c9c9", 4)}/>
      ${eyes(q, -240, "#7fae52", 24, 12)}
      <path d="M-38 -262 L-12 -258 M38 -262 L12 -258" stroke="#8a6a52" stroke-width="7" stroke-linecap="round"/>
      ${mouths(q, -196, mood, 14)}
      <path d="M-4 -212 Q-30 -224 -50 -204 Q-28 -206 -4 -200Z M4 -212 Q30 -224 50 -204 Q28 -206 4 -200Z" ${solid("#bdbdbd", 3)}/>
      <g id="${q}-hat"><path d="M-112 -282 Q-40 -312 0 -306 Q60 -300 118 -270 Q60 -262 0 -272 Q-60 -276 -112 -282Z" ${ink("#2b2f6b", 4)}/>
        <path d="M-66 -294 Q-60 -380 -10 -420 Q30 -448 90 -420 Q50 -400 56 -296Z" ${ink("#2b2f6b", 4)}/>
        <path d="M-64 -310 Q0 -330 58 -312 L56 -294 Q0 -312 -66 -294Z" ${ink("#a35fb8", 4)}/>${stars}</g></g>
  </g>`;
}
// Bobo the parrot, perched, about 90 tall, feet at (0, 0); -wing flaps.
function parrot(p) {
  const q = `${p}-bobo`;
  return `<g id="${q}">
    <path d="M-6 -6 L-10 4 M6 -6 L10 4" stroke="#e0a030" stroke-width="5" stroke-linecap="round"/>
    <path d="M-10 -40 L-26 20 L-8 14 L0 30 L8 14 L18 20 L10 -40Z" ${ink("#e0393e", 3)}/>
    <ellipse cx="0" cy="-44" rx="26" ry="36" ${ink("#4cb84c", 4)}/>
    <g id="${q}-wing"><path d="M8 -64 Q44 -56 34 -14 Q20 -26 6 -30Z" ${ink("#2f8f3a", 3)}/><path d="M14 -30 Q24 -24 32 -16" fill="none" stroke="#ffd54a" stroke-width="4"/></g>
    <circle cx="-2" cy="-82" r="22" ${ink("#4cb84c", 4)}/>
    <circle cx="-8" cy="-86" r="5" fill="${INK}"/><circle cx="-6" cy="-88" r="1.6" fill="#fff"/>
    <path d="M-22 -84 Q-42 -76 -26 -66 Q-20 -72 -16 -76Z" ${solid("#ffd54a", 3)}/>
  </g>`;
}
const CAST = { chris, dan, jessica, ryan, tommy };
// Place a character: <g transform> outside, so GSAP moves the inner group in its own (scaled) units.
const place = (p, who, x, y, s = 1, mood = "smile", flip = false) =>
  `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${CAST[who](p, mood)}</g>`;
const ids = { chris: "chris", dan: "dan", jessica: "jess", ryan: "ryan", tommy: "tommy" };
const sel = (p, who, part = "") => `#${p}-${ids[who]}${part}`;

// ---------------------------------------------------------------------------------------------------------------
// Props and backgrounds.

function room(p, W, H, wall = WALL, floor = FLOOR, horizon = 420) {
  const y = horizon;
  return `${backing(W, H)}<rect x="0" y="0" width="${W}" height="${y}" fill="${wall}" opacity=".45"/>
    <path d="M0 ${y + 6} L${r2(W * 0.31)} ${y - 12} l25 4 19 -3 14 6 22 -4 L${W} ${y + 12}V${H}H0Z" fill="${floor}" opacity=".75"/>
    <path d="M0 ${y + 20} L${r2(W * 0.55)} ${y - 2} l43 6 23 -5 L${W} ${y + 35}V${H}H0Z" fill="${floor}"/>`;
}
const windowAt = (x, y, w = 170, h = 130) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" ${ink("#cde8f7", 4)}/><path d="M${x + w / 2} ${y} L${x + w / 2} ${y + h} M${x} ${y + h / 2} L${x + w} ${y + h / 2}" ${ink("none", 4)}/>`;
const plant = (x, y) => `<path d="M${x - 22} ${y} L${x - 16} ${y - 40} L${x + 16} ${y - 40} L${x + 22} ${y}Z" ${ink("#c96f43", 4)}/><path d="M${x} ${y - 40} Q${x - 40} ${y - 90} ${x - 10} ${y - 110} M${x} ${y - 40} Q${x + 36} ${y - 96} ${x + 8} ${y - 118} M${x} ${y - 40} Q${x} ${y - 90} ${x} ${y - 124}" ${ink("none", 6, "#4c9a4c")}/>`;
const board = (x, y, w = 300, h = 150) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" ${ink("#3f6b52", 5)}/><path d="M${x + 30} ${y + 50} Q${x + 90} ${y + 30} ${x + 140} ${y + 52} M${x + 40} ${y + 96} L${x + 200} ${y + 92}" ${ink("none", 4, "#eef3e6")}/>`;
const desk = (x, y, w = 280) => `<rect x="${x}" y="${y}" width="${w}" height="20" rx="4" ${ink("#b07a4a", 4)}/><path d="M${x + 16} ${y + 20} L${x + 16} ${y + 96} M${x + w - 16} ${y + 20} L${x + w - 16} ${y + 96}" ${ink("none", 6, "#8a5a34")}/>`;
const sofa = (x, y) => `<path d="M${x} ${y} L${x} ${y - 90} Q${x} ${y - 120} ${x + 30} ${y - 120} L${x + 290} ${y - 120} Q${x + 320} ${y - 120} ${x + 320} ${y - 90} L${x + 320} ${y}Z" ${ink("#8fb7a3", 4)}/><rect x="${x + 20}" y="${y - 60}" width="280" height="40" rx="12" ${ink("#a9cdb9", 4)}/>`;

// A phone, w x h, centred at (x, y); `inner` is drawn in the phone's own box (0,0 top left).
const phone = (id, x, y, w, h, inner, attrs = "") =>
  `<g transform="translate(${x - w / 2} ${y - h / 2})"><g id="${id}"${attrs}><rect width="${w}" height="${h}" rx="${r2(w * 0.16)}" ${ink("#3a3a48", 5)}/><rect x="${r2(w * 0.08)}" y="${r2(h * 0.07)}" width="${r2(w * 0.84)}" height="${r2(h * 0.84)}" rx="${r2(w * 0.08)}" ${tint("#f4f8ff")}/>${inner}</g></g>`;
// A screen (tablet / laptop / monitor) w x h with a bezel; laptop adds a keyboard base.
const screen = (id, x, y, w, h, inner, laptop = false) =>
  `<g transform="translate(${x} ${y})"><g id="${id}"><clipPath id="${id}-glass"><rect x="14" y="14" width="${w - 28}" height="${h - 28}" rx="6"/></clipPath><rect width="${w}" height="${h}" rx="14" ${ink("#3a3a48", 5)}/><rect x="14" y="14" width="${w - 28}" height="${h - 28}" rx="6" ${tint("#f4f8ff")}/><g clip-path="url(#${id}-glass)">${inner}</g>${laptop ? `<path d="M-30 ${h} L${w + 30} ${h} L${w + 10} ${h + 22} L-10 ${h + 22}Z" ${ink("#8a8a9a", 4)}/>` : ""}</g></g>`;
// A small head-and-shoulders portrait of a cast member for a call screen, centred at (x, y), radius r.
function portrait(p, who, x, y, s, mood = "smile") {
  return `<g transform="translate(${x} ${y + 150 * s}) scale(${s})">${CAST[who](p, mood)}</g>`;
}
function speech(id, x, y, w, h, tailX, tailY, fill = "#ffffff", inner = "") {
  return `<g id="${id}" opacity="0"><path d="M${x} ${y + 18} Q${x} ${y} ${x + 18} ${y} L${x + w - 18} ${y} Q${x + w} ${y} ${x + w} ${y + 18} L${x + w} ${y + h - 18} Q${x + w} ${y + h} ${x + w - 18} ${y + h} L${tailX + 16} ${y + h} L${tailX} ${tailY} L${tailX - 6} ${y + h} L${x + 18} ${y + h} Q${x} ${y + h} ${x} ${y + h - 18}Z" fill="${fill}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>${inner}</g>`;
}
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
function shell(p, inside, after = "", W = 1100, H = 520) {
  return `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${defs(p)}
  <g filter="url(#${p}-shadow)">${inside}${after}</g>
  ${grain(p, W, H)}
</svg>`;
}
const start = (t) => ({ L: [], g: t.go, life: Math.max(1, t.leave - t.go) });

// ---------------------------------------------------------------------------------------------------------------
// Lesson 1: a cloned voice.

function danCallScene(p, t) {
  const { L, g } = start(t);
  const callInner = `${portrait(p, "jessica", 60, 92, 0.34)}<rect x="10" y="150" width="100" height="30" rx="15" fill="#2e9e5b"/><rect x="10" y="190" width="100" height="30" rx="15" fill="#e0393e"/>` + wave(`${p}-cw`, 60, 120, 7, 12, "#7a5cd6", 26);
  const svg = shell(p, `${room(p, 1100, 520)}${windowAt(760, 70)}${sofa(90, 430)}${plant(990, 430)}
    ${place(p, "dan", 470, 470, 1, "smile")}
    <g id="${p}-ring" opacity="0"><path d="M560 210 Q585 230 560 250 M580 196 Q620 230 580 264" fill="none" stroke="#7a5cd6" stroke-width="6" stroke-linecap="round"/></g>
    ${phone(`${p}-ph`, 640, 260, 120, 230, callInner)}`,
    `${alarm(`${p}-alarm`, 380, 170, 1.1)}${sweat(`${p}-sw`, 520, 220)}`);
  drawOn(L, p, t);
  bob(L, sel(p, "dan"), t.at, t, -4, 1.6);
  blinks(L, sel(p, "dan", "-eyes"), t.at, t);
  // the phone buzzes before the go: a little shake now and then
  L.push(`      tl.to("#${p}-ph", { rotation: 4, transformOrigin: "50% 50%", duration: 0.06, yoyo: true, repeat: 5 }, ${r2(t.at + 0.3)});`);
  // go: it rings, Dan picks up; Jessica's voice wave pulses, she sounds upset; Dan's face falls
  L.push(`      tl.to("#${p}-ph", { rotation: 5, transformOrigin: "50% 50%", duration: 0.06, yoyo: true, repeat: 11 }, ${g});`);
  L.push(`      tl.fromTo("#${p}-ring", { opacity: 0 }, { opacity: 1, duration: 0.2, yoyo: true, repeat: 5 }, ${g});`);
  L.push(`      tl.to("${sel(p, "dan", "-armR")}", { rotation: -110, transformOrigin: "50% 6%", duration: 0.5, ease: "back.out(1.6)" }, ${r2(g + 1)});`);
  L.push(`      tl.to("#${p}-ph", { x: -70, y: -30, rotation: -8, duration: 0.5, ease: "power2.out" }, ${r2(g + 1)});`);
  pulseWave(L, `${p}-cw`, 7, g + 1.5, t.leave, t);
  face(L, sel(p, "dan", "-m-smile"), sel(p, "dan", "-m-o"), g + 2.2);
  pop(L, `#${p}-alarm`, g + 2.6);
  face(L, sel(p, "dan", "-m-o"), sel(p, "dan", "-m-sad"), g + 3.4);
  L.push(`      tl.fromTo("#${p}-sw", { opacity: 1, y: 0 }, { immediateRender: false, opacity: 0, y: 40, duration: 1, ease: "power1.in", repeat: ${Math.min(30, Math.floor(Math.max(1, t.leave - g - 3.6) / 2))}, repeatDelay: 1 }, ${r2(g + 3.6)});`);
  L.push(`      tl.to("#${p}-alarm", { rotation: 8, transformOrigin: "50% 100%", duration: 0.3, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 3), 0.6)} }, ${r2(g + 3)});`);
  return { svg, lines: L.join("\n") };
}

function voiceCloneScene(p, t) {
  const { L, g } = start(t);
  const vid = `${portrait(p, "jessica", 110, 70, 0.42)}<path d="M180 34 L200 46 L180 58Z" fill="#e0393e"/>`;
  const svg = shell(p, `${backing(1100, 520)}
    ${screen(`${p}-vid`, 110, 150, 220, 190, vid)}
    <g id="${p}-box"><rect x="430" y="160" width="230" height="170" rx="26" ${ink("#d8ccf5", 5)}/>
      <circle cx="500" cy="230" r="16" fill="#4fd6e6" stroke="${INK}" stroke-width="3"/><circle cx="590" cy="230" r="16" fill="#4fd6e6" stroke="${INK}" stroke-width="3"/>
      <text x="545" y="306" text-anchor="middle" font-size="44" ${FONT} fill="#5a3fb0">AI</text>
      <path d="M545 160 L545 128" stroke="${INK}" stroke-width="4"/><circle id="${p}-bulb" cx="545" cy="120" r="10" fill="#ee5a7a" stroke="${INK}" stroke-width="3"/></g>
    ${phone(`${p}-ph`, 880, 250, 140, 260, wave(`${p}-out`, 70, 130, 7, 14, "#7a5cd6", 60))}`,
    `${wave(`${p}-in`, 380, 245, 5, 12, "#7a5cd6", 40)}${wave(`${p}-mid`, 715, 245, 5, 12, "#7a5cd6", 40)}
    <g id="${p}-sec" opacity="0"><rect x="150" y="372" width="140" height="44" rx="22" fill="#ffffff" stroke="${INK}" stroke-width="3"/><text x="220" y="404" text-anchor="middle" font-size="28" ${FONT} fill="${INK}">3 秒</text></g>
    ${sparkle(`${p}-sp0`, 470, 140)}${sparkle(`${p}-sp1`, 640, 150, 12)}${sparkle(`${p}-sp2`, 930, 100, 16)}
    ${alarm(`${p}-alarm`, 880, 440, 0.9)}`);
  drawOn(L, p, t);
  [`${p}-in`, `${p}-mid`, `${p}-out`].forEach((w) => L.push(`      tl.set("#${w}", { opacity: 0 }, 0);`));
  // go: a few seconds of her real video are recorded...
  pop(L, `#${p}-sec`, g);
  L.push(`      tl.to("#${p}-in", { opacity: 1, duration: 0.2 }, ${r2(g + 0.4)});`);
  L.push(`      tl.fromTo("#${p}-in", { x: -40 }, { x: 30, duration: 1.4, ease: "none", repeat: 2 }, ${r2(g + 0.4)});`);
  pulseWave(L, `${p}-in`, 5, g + 0.4, 4.2, t);
  // ...the AI box chews on it (shakes, its light blinks)...
  L.push(`      tl.to("#${p}-box", { rotation: 3, transformOrigin: "50% 100%", duration: 0.1, yoyo: true, repeat: 15 }, ${r2(g + 2.4)});`);
  L.push(`      tl.to("#${p}-bulb", { attr: { fill: "#ffd54a" }, duration: 0.15, yoyo: true, repeat: 9 }, ${r2(g + 2.4)});`);
  [0, 1, 2].forEach((i) => pop(L, `#${p}-sp${i}`, g + 3 + i * 0.3));
  // ...and the same voice comes out of the phone
  L.push(`      tl.to("#${p}-mid", { opacity: 1, duration: 0.2 }, ${r2(g + 4.2)});`);
  L.push(`      tl.fromTo("#${p}-mid", { x: -20 }, { x: 60, duration: 1.2, ease: "none", repeat: 1 }, ${r2(g + 4.2)});`);
  L.push(`      tl.to("#${p}-out", { opacity: 1, duration: 0.3 }, ${r2(g + 5)});`);
  pulseWave(L, `${p}-out`, 7, g + 5, t.leave, t);
  pop(L, `#${p}-alarm`, g + 6);
  L.push(`      tl.to("#${p}-ph", { y: -8, duration: 0.7, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 6), 1.4)} }, ${r2(g + 6)});`);
  return { svg, lines: L.join("\n") };
}

function callBackScene(p, t) {
  const { L, g } = start(t);
  const fake = `${portrait(`${p}-f`, "jessica", 50, 70, 0.26)}<rect x="12" y="130" width="76" height="26" rx="13" fill="#e0393e"/>`;
  const real = `${portrait(`${p}-r`, "jessica", 50, 70, 0.26)}<rect x="12" y="130" width="76" height="26" rx="13" fill="#2e9e5b"/>`;
  const svg = shell(p, `${room(p, 1100, 520)}${windowAt(820, 70, 150, 120)}${sofa(780, 430)}
    ${place(p, "chris", 300, 470, 1, "smile")}${place(p, "dan", 590, 470, 1, "sad")}
    <g transform="translate(150 470)">${parrot(p)}</g>
    ${phone(`${p}-fake`, 700, 250, 100, 190, fake)}
    ${phone(`${p}-real`, 700, 250, 100, 190, real, ' opacity="0"')}`,
    `${stopHand(`${p}-stop`, 300, 150, 1)}${redX(`${p}-x`, 760, 160)}${tick(`${p}-ok`, 760, 160)}${heart(`${p}-h0`, 620, 150)}${heart(`${p}-h1`, 690, 110, 0.7)}`);
  drawOn(L, p, t);
  bob(L, sel(p, "chris"), t.at, t, -4, 1.5);
  blinks(L, sel(p, "chris", "-eyes"), t.at, t, 3.6);
  blinks(L, sel(p, "dan", "-eyes"), t.at + 1, t, 3.1);
  L.push(`      tl.to("#${p}-bobo-wing", { rotation: -30, transformOrigin: "20% 20%", duration: 0.18, yoyo: true, repeat: 7 }, ${r2(t.at + 0.4)});`);
  // go: Chris holds up his hand: stop! (Bobo flaps)
  L.push(`      tl.to("${sel(p, "chris", "-armR")}", { rotation: -150, transformOrigin: "50% 6%", duration: 0.45, ease: "back.out(1.6)" }, ${g});`);
  pop(L, `#${p}-stop`, g + 0.2);
  L.push(`      tl.to("#${p}-bobo-wing", { rotation: -40, transformOrigin: "20% 20%", duration: 0.15, yoyo: true, repeat: 9 }, ${r2(g + 0.3)});`);
  // Dan hangs up the fake call (red X)...
  pop(L, `#${p}-x`, g + 1.4);
  L.push(`      tl.to("#${p}-fake", { opacity: 0, scale: 0.8, transformOrigin: "50% 50%", duration: 0.4 }, ${r2(g + 2.4)});`);
  fade(L, `#${p}-x`, g + 2.4, 0, 0.3);
  fade(L, `#${p}-stop`, g + 2.6, 0, 0.3);
  // ...and calls Jessica's own number: the real Jessica answers, all smiles
  L.push(`      tl.fromTo("#${p}-real", { opacity: 0, scale: 0.8, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2)" }, ${r2(g + 3)});`);
  pop(L, `#${p}-ok`, g + 3.6);
  face(L, sel(p, "dan", "-m-sad"), sel(p, "dan", "-m-smile"), g + 3.8);
  [0, 1].forEach((i) => L.push(`      tl.fromTo("#${p}-h${i}", { opacity: 1, y: 0, scale: 0.4, transformOrigin: "50% 50%" }, { immediateRender: false, opacity: 0, y: -80, scale: 1.1, duration: 1.6, ease: "power1.out", repeat: 2, repeatDelay: 0.8 }, ${r2(g + 4 + i * 0.5)});`));
  L.push(`      tl.to("${sel(p, "chris", "-armR")}", { rotation: 0, duration: 0.4 }, ${r2(g + 4)});`);
  L.push(`      tl.to("${sel(p, "dan", "-armL")}", { rotation: 140, transformOrigin: "50% 6%", duration: 0.4, ease: "back.out(1.6)" }, ${r2(g + 4.2)});`);
  L.push(`      tl.to("${sel(p, "dan", "-armL")}", { rotation: 110, transformOrigin: "50% 6%", duration: 0.25, yoyo: true, repeat: 7 }, ${r2(g + 4.6)});`);
  return { svg, lines: L.join("\n") };
}

// ---------------------------------------------------------------------------------------------------------------
// Lesson 2: a deepfake video.

function fakeTommyInner(p, glitch = false) {
  // a video player with a fake Tommy giving money away; a gift box beside him
  return `<g transform="translate(150 206) scale(0.56)">${tommy(`${p}-v`, "smile")}</g>
    <g transform="translate(250 150)"><rect x="-34" y="-30" width="68" height="56" rx="6" fill="#ee5a7a" stroke="${INK}" stroke-width="3"/><path d="M0 -30 L0 26 M-34 -4 L34 -4" stroke="#ffd54a" stroke-width="7"/></g>
    <rect x="14" y="214" width="${glitch ? 272 : 272}" height="10" rx="5" fill="#d0d6e2"/><rect x="14" y="214" width="120" height="10" rx="5" fill="#e0393e"/>`;
}
function tommyVideoScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${room(p, 1100, 520, WALL, "#cfe0c8")}${board(120, 70)}
    ${place(p, "ryan", 330, 470, 1, "smile")}
    ${screen(`${p}-tab`, 520, 150, 300, 240, fakeTommyInner(p))}`,
    `${coin(`${p}-c0`, 640, 200)}${coin(`${p}-c1`, 700, 180, 18)}${coin(`${p}-c2`, 760, 210, 20)}${coin(`${p}-c3`, 600, 240, 16)}
    ${sparkle(`${p}-sp0`, 860, 140)}${sparkle(`${p}-sp1`, 500, 130, 12)}
    <g id="${p}-btn" opacity="0"><rect x="590" y="400" width="160" height="50" rx="25" fill="#2e9e5b" stroke="${INK}" stroke-width="4"/><text x="670" y="436" text-anchor="middle" font-size="28" ${FONT} fill="#fff">LOGIN</text></g>`);
  drawOn(L, p, t);
  blinks(L, sel(p, "ryan", "-eyes"), t.at, t, 3.4);
  bob(L, `#${p}-v-tommy`, t.at, t, -6, 1.2);
  // go: "Tommy" waves in the video, coins burst out of the screen
  L.push(`      tl.to("#${p}-v-tommy-armR", { rotation: -150, transformOrigin: "50% 6%", duration: 0.4 }, ${g});`);
  L.push(`      tl.to("#${p}-v-tommy-armR", { rotation: -120, transformOrigin: "50% 6%", duration: 0.25, yoyo: true, repeat: 9 }, ${r2(g + 0.4)});`);
  [0, 1, 2, 3].forEach((i) => L.push(`      tl.fromTo("#${p}-c${i}", { opacity: 1, x: 0, y: 0 }, { immediateRender: false, opacity: 0, x: ${[-120, 60, 160, -60][i]}, y: ${[-150, -190, -120, -90][i]}, rotation: 200, duration: 1.4, ease: "power1.out", repeat: 3, repeatDelay: 0.5 }, ${r2(g + 0.6 + i * 0.25)});`));
  [0, 1].forEach((i) => pop(L, `#${p}-sp${i}`, g + 1 + i * 0.3));
  // Ryan is thrilled: big grin, fist pump
  face(L, sel(p, "ryan", "-m-smile"), sel(p, "ryan", "-m-o"), g + 1.2);
  L.push(`      tl.to("${sel(p, "ryan", "-armR")}", { rotation: -160, transformOrigin: "50% 6%", duration: 0.35, ease: "back.out(2)" }, ${r2(g + 1.4)});`);
  L.push(`      tl.to("${sel(p, "ryan")}", { y: -24, duration: 0.25, ease: "power2.out", yoyo: true, repeat: 5 }, ${r2(g + 1.4)});`);
  // the video's button: log in to get your prize
  pop(L, `#${p}-btn`, g + 3);
  L.push(`      tl.to("#${p}-btn", { scale: 1.08, transformOrigin: "50% 50%", duration: 0.4, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 3.4), 0.8)} }, ${r2(g + 3.4)});`);
  return { svg, lines: L.join("\n") };
}

function deepfakeCluesScene(p, t) {
  const { L, g } = start(t);
  // a big close-up of the fake Tommy in a video frame
  const svg = shell(p, `${backing(1100, 520)}
    ${screen(`${p}-frame`, 250, 30, 600, 460, `<rect x="14" y="14" width="572" height="432" rx="6" fill="#dfe8f5"/>
      <g id="${p}-warp"><path d="M480 40 Q500 140 470 240 Q500 340 480 430" fill="none" stroke="#b9c6dc" stroke-width="10"/></g>
      <g transform="translate(300 520) scale(1.05)">${tommy(`${p}-v`, "o")}</g>
      <g id="${p}-hand"><g transform="translate(460 300)">${[-30, -18, -6, 6, 18, 30].map((dx, i) => `<rect x="${dx - 5}" y="${-34 - (i % 2) * 6}" width="10" height="36" rx="5" fill="${SKIN}" stroke="${INK}" stroke-width="2.5"/>`).join("")}<rect x="-38" y="-4" width="76" height="40" rx="16" fill="${SKIN}" stroke="${INK}" stroke-width="3"/></g></g>`)}`,
    `${magnifier(`${p}-mag`, 520, 260, 1.1)}
    ${ring(`${p}-r0`, 550, 346, 40)}${ring(`${p}-r1`, 550, 296, 62)}${ring(`${p}-r2`, 710, 320, 54)}${ring(`${p}-r3`, 730, 160, 50)}
    <g id="${p}-n0" opacity="0"><circle cx="460" cy="360" r="26" fill="#e0393e"/><text x="460" y="370" text-anchor="middle" font-size="30" ${FONT} fill="#fff">1</text></g>
    <g id="${p}-n1" opacity="0"><circle cx="450" cy="270" r="26" fill="#e0393e"/><text x="450" y="280" text-anchor="middle" font-size="30" ${FONT} fill="#fff">2</text></g>
    <g id="${p}-n2" opacity="0"><circle cx="790" cy="400" r="26" fill="#e0393e"/><text x="790" y="410" text-anchor="middle" font-size="30" ${FONT} fill="#fff">3</text></g>
    <g id="${p}-n3" opacity="0"><circle cx="810" cy="100" r="26" fill="#e0393e"/><text x="810" y="110" text-anchor="middle" font-size="30" ${FONT} fill="#fff">4</text></g>`);
  drawOn(L, p, t);
  // the fake keeps talking: its mouth flaps out of step (it opens and shuts too fast), it never blinks
  L.push(`      tl.to("#${p}-v-tommy-m-o", { scaleY: 0.2, transformOrigin: "50% 50%", duration: 0.09, yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - t.at), 0.18)} }, ${r2(t.at + 0.6)});`);
  L.push(`      tl.to("#${p}-warp", { x: 12, duration: 0.3, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - t.at), 0.6)} }, ${r2(t.at + 0.6)});`);
  L.push(`      tl.to("#${p}-hand", { y: -6, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - t.at), 1)} }, ${r2(t.at + 0.6)});`);
  // go: the magnifier visits each clue in turn and rings it: 1 the mouth, 2 the eyes, 3 six fingers, 4 the warped edge
  const stops = [[550, 346], [550, 296], [710, 320], [730, 160]];
  L.push(`      tl.to("#${p}-mag", { opacity: 1, duration: 0.3 }, ${g});`);
  stops.forEach(([x, y], i) => {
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
  const pocket = (id, x) => `<g id="${id}" opacity="0"><path d="M${x - 26} 0 L${x + 26} 0 L${x + 20} 44 Q${x} 58 ${x - 20} 44Z" fill="#ffffff" stroke="${INK}" stroke-width="4"/><path d="M${x - 12} 18 Q${x} 26 ${x + 12} 18" fill="none" stroke="#c9c0b4" stroke-width="3"/></g>`;
  const svg = shell(p, `${room(p, 1100, 520, WALL, "#cfe0c8")}${board(380, 60, 340, 150)}
    ${place(p, "ryan", 230, 470, 1, "smile")}${place(p, "tommy", 560, 470, 1, "o")}${place(p, "chris", 860, 470, 1, "smile")}
    <g transform="translate(560 356)">${pocket(`${p}-pk0`, -92)}${pocket(`${p}-pk1`, 92)}</g>`,
    `${steam(`${p}-steam`, 520, 120)}${redX(`${p}-x`, 700, 170)}
    <g id="${p}-blush" opacity="0"><ellipse cx="196" cy="290" rx="14" ry="8" fill="#ff8c8c"/><ellipse cx="264" cy="290" rx="14" ry="8" fill="#ff8c8c"/></g>
    <g id="${p}-ha" opacity="0"><text x="900" y="170" font-size="36" ${FONT} fill="#e0a030">ha ha</text></g>`);
  drawOn(L, p, t);
  [["ryan", 3.4], ["tommy", 2.9], ["chris", 3.7]].forEach(([w, e]) => blinks(L, sel(p, w, "-eyes"), t.at, t, e));
  bob(L, sel(p, "chris"), t.at, t, -4, 1.5);
  // Ryan shows him the video: arm out
  L.push(`      tl.to("${sel(p, "ryan", "-armR")}", { rotation: -80, transformOrigin: "50% 6%", duration: 0.4 }, ${r2(t.at + 0.5)});`);
  // go: Tommy, shocked, turns out his empty pockets ("I'd never give money away!"), a little steam
  pop(L, `#${p}-steam`, g + 0.2);
  L.push(`      tl.to("#${p}-steam", { y: -16, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: 5 }, ${r2(g + 0.4)});`);
  L.push(`      tl.to("#${p}-steam", { opacity: 0, duration: 0.4 }, ${r2(g + 3.4)});`);
  L.push(`      tl.to("${sel(p, "tommy", "-armL")}", { rotation: 40, transformOrigin: "50% 6%", duration: 0.4 }, ${r2(g + 0.8)});`);
  L.push(`      tl.to("${sel(p, "tommy", "-armR")}", { rotation: -40, transformOrigin: "50% 6%", duration: 0.4 }, ${r2(g + 0.8)});`);
  [0, 1].forEach((i) => pop(L, `#${p}-pk${i}`, g + 1.1 + i * 0.1, 0.5));
  pop(L, `#${p}-x`, g + 1.6);
  L.push(`      tl.to("${sel(p, "tommy", "-head")}", { rotation: 8, transformOrigin: "50% 90%", duration: 0.25, yoyo: true, repeat: 5 }, ${r2(g + 1.6)});`);
  // Ryan blushes; Chris laughs, ha ha
  L.push(`      tl.to("${sel(p, "ryan", "-armR")}", { rotation: 0, duration: 0.3 }, ${r2(g + 2.4)});`);
  face(L, sel(p, "ryan", "-m-smile"), sel(p, "ryan", "-m-sad"), g + 2.4);
  fade(L, `#${p}-blush`, g + 2.5, 1, 0.4);
  face(L, sel(p, "tommy", "-m-o"), sel(p, "tommy", "-m-smile"), g + 3.4);
  pop(L, `#${p}-ha`, g + 3);
  L.push(`      tl.to("${sel(p, "chris")}", { y: -12, duration: 0.18, ease: "sine.inOut", yoyo: true, repeat: 9 }, ${r2(g + 3)});`);
  return { svg, lines: L.join("\n") };
}

// ---------------------------------------------------------------------------------------------------------------
// Lesson 3: a fake website.

function cheapTicketScene(p, t) {
  const { L, g } = start(t);
  const ad = `<rect x="30" y="30" width="260" height="170" rx="12" fill="#fff4c9" stroke="#e0a030" stroke-width="4"/>
    ${plane(`${p}-pl`, 120, 90, 0.8)}
    <g id="${p}-old"><text x="230" y="80" text-anchor="middle" font-size="30" ${FONT} fill="#7a7a8a">$6800</text><path d="M180 70 L282 70" stroke="#e0393e" stroke-width="5"/></g>
    <text id="${p}-new" x="160" y="176" text-anchor="middle" font-size="60" ${FONT} fill="#e0393e" opacity="0">$380</text>`;
  const svg = shell(p, `${room(p, 1100, 520)}${windowAt(860, 70, 150, 120)}${desk(380, 380, 420)}
    ${place(p, "chris", 250, 470, 1, "smile")}
    <g transform="translate(980 380)">${parrot(p)}</g>
    ${screen(`${p}-lap`, 430, 140, 320, 230, ad, true)}`,
    `${clock(`${p}-clk`, 840, 180, 40)}${sparkle(`${p}-sp0`, 760, 130)}${sparkle(`${p}-sp1`, 420, 120, 12)}
    <g id="${p}-wow" opacity="0"><text x="330" y="150" font-size="40" ${FONT} fill="#e0393e">!!</text></g>`);
  drawOn(L, p, t);
  blinks(L, sel(p, "chris", "-eyes"), t.at, t, 3.2);
  bob(L, `#${p}-bobo`, t.at, t, -4, 1.1);
  // go: the price tumbles: $6800 struck out, $380 pops; the countdown spins; Chris is amazed, Bobo flaps
  L.push(`      tl.to("#${p}-old", { y: 10, rotation: -6, duration: 0.3 }, ${g});`);
  L.push(`      tl.fromTo("#${p}-new", { opacity: 0, scale: 2.4, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.5, ease: "back.out(2)" }, ${r2(g + 0.4)});`);
  L.push(`      tl.to("#${p}-new", { scale: 1.12, transformOrigin: "50% 50%", duration: 0.35, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 1), 0.7)} }, ${r2(g + 1)});`);
  L.push(`      tl.to("#${p}-pl", { x: 30, y: -8, duration: 0.8, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g), 1.6)} }, ${g});`);
  L.push(`      tl.to("#${p}-clk-hand", { rotation: 360, svgOrigin: "840 180", duration: 1.2, ease: "none", repeat: ${Math.min(60, Math.floor((t.leave - g) / 1.2))} }, ${r2(g + 0.6)});`);
  L.push(`      tl.to("#${p}-clk", { scale: 1.1, transformOrigin: "50% 50%", duration: 0.3, yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 0.6), 0.6)} }, ${r2(g + 0.6)});`);
  [0, 1].forEach((i) => pop(L, `#${p}-sp${i}`, g + 0.6 + i * 0.25));
  face(L, sel(p, "chris", "-m-smile"), sel(p, "chris", "-m-o"), g + 0.8);
  pop(L, `#${p}-wow`, g + 0.9);
  L.push(`      tl.to("${sel(p, "chris", "-armR")}", { rotation: -70, transformOrigin: "50% 6%", duration: 0.4 }, ${r2(g + 1.4)});`);
  L.push(`      tl.to("#${p}-bobo-wing", { rotation: -40, transformOrigin: "20% 20%", duration: 0.15, yoyo: true, repeat: 15 }, ${r2(g + 1)});`);
  return { svg, lines: L.join("\n") };
}

function fakeUrlScene(p, t) {
  const { L, g } = start(t);
  const bar = (id, y, text, w) => `<g id="${id}"><rect x="140" y="${y}" width="${w}" height="76" rx="38" ${ink("#ffffff", 5)}/>
    <g transform="translate(184 ${y + 38})"><rect x="-14" y="-6" width="28" height="22" rx="4" fill="#9aa4b8"/><path d="M-9 -6 L-9 -14 Q-9 -22 0 -22 Q9 -22 9 -14 L9 -6" fill="none" stroke="#9aa4b8" stroke-width="5"/></g>
    <text x="220" y="${y + 50}" font-size="34" ${FONT} fill="${INK}">${text}</text></g>`;
  const svg = shell(p, `${backing(1100, 520)}
    ${bar(`${p}-real`, 90, "lango-air.com", 560)}
    ${bar(`${p}-fake`, 290, "lango-air.com<tspan fill=\"#e0393e\">.cheap-deal88.top</tspan>", 820)}`,
    `${tick(`${p}-ok`, 760, 128)}${redX(`${p}-x`, 1010, 328)}
    <rect id="${p}-hl" x="436" y="300" width="524" height="56" rx="12" fill="#ffd54a" fill-opacity="0.35" stroke="#e0a030" stroke-width="4" opacity="0"/>
    ${magnifier(`${p}-mag`, 300, 330, 1)}`);
  drawOn(L, p, t);
  // go: the magnifier slides along the long address, finds the extra bit at the end: highlighted, X
  L.push(`      tl.to("#${p}-mag", { opacity: 1, duration: 0.3 }, ${g});`);
  L.push(`      tl.to("#${p}-mag", { x: 400, duration: 2.4, ease: "power1.inOut" }, ${r2(g + 0.3)});`);
  L.push(`      tl.fromTo("#${p}-hl", { opacity: 0, scaleX: 0.1, transformOrigin: "0% 50%" }, { opacity: 1, scaleX: 1, duration: 0.8 }, ${r2(g + 1.6)});`);
  pop(L, `#${p}-x`, g + 2.8);
  L.push(`      tl.to("#${p}-fake", { x: 8, duration: 0.07, yoyo: true, repeat: 7 }, ${r2(g + 2.9)});`);
  // the short, plain one is the real address: tick
  L.push(`      tl.to("#${p}-mag", { x: 150, y: -200, duration: 1, ease: "power2.inOut" }, ${r2(g + 3.6)});`);
  pop(L, `#${p}-ok`, g + 4.6);
  L.push(`      tl.to("#${p}-real", { scale: 1.04, transformOrigin: "0% 50%", duration: 0.4, ease: "sine.inOut", yoyo: true, repeat: 3 }, ${r2(g + 4.8)});`);
  L.push(`      tl.to("#${p}-mag", { opacity: 0, duration: 0.4 }, ${r2(g + 5.6)});`);
  return { svg, lines: L.join("\n") };
}

function officialAppScene(p, t) {
  const { L, g } = start(t);
  const app = `<rect x="14" y="20" width="102" height="40" rx="8" fill="#4f8fe0"/>${plane(`${p}-apl`, 65, 40, 0.42)}
    <text x="65" y="110" text-anchor="middle" font-size="24" ${FONT} fill="${INK}">$4980</text>
    <rect x="22" y="130" width="86" height="30" rx="15" fill="#2e9e5b"/>`;
  const svg = shell(p, `${room(p, 1100, 520, WALL, "#cfe0c8")}${board(120, 70, 260, 130)}
    ${place(p, "chris", 330, 470, 1, "o")}${place(p, "tommy", 640, 470, 1, "smile")}
    <g transform="translate(170 470)">${parrot(p)}</g>
    ${phone(`${p}-ph`, 830, 260, 130, 200, app)}`,
    `${tick(`${p}-ok`, 920, 150)}${sparkle(`${p}-sp0`, 760, 130)}${sparkle(`${p}-sp1`, 900, 360, 12)}
    <g id="${p}-note" opacity="0"><rect x="420" y="40" width="140" height="56" rx="16" fill="#ffffff" stroke="${INK}" stroke-width="3"/><text x="490" y="78" text-anchor="middle" font-size="30" ${FONT} fill="#2e9e5b">OK!</text></g>`);
  drawOn(L, p, t);
  [["chris", 3.3], ["tommy", 2.9]].forEach(([w, e]) => blinks(L, sel(p, w, "-eyes"), t.at, t, e));
  L.push(`      tl.to("#${p}-ph", { opacity: 0, duration: 0.01 }, 0);`);
  // go: Tommy takes out his phone and opens the airline's own app
  L.push(`      tl.to("${sel(p, "tommy", "-armR")}", { rotation: -95, transformOrigin: "50% 6%", duration: 0.5, ease: "back.out(1.4)" }, ${g});`);
  L.push(`      tl.fromTo("#${p}-ph", { opacity: 0, x: -120, y: 40, scale: 0.6, transformOrigin: "50% 50%" }, { opacity: 1, x: 0, y: 0, scale: 1, duration: 0.6, ease: "back.out(1.4)" }, ${r2(g + 0.3)});`);
  [0, 1].forEach((i) => pop(L, `#${p}-sp${i}`, g + 1 + i * 0.3));
  pop(L, `#${p}-ok`, g + 2);
  // Chris nods, relieved; Bobo flaps
  face(L, sel(p, "chris", "-m-o"), sel(p, "chris", "-m-smile"), g + 2.4);
  L.push(`      tl.to("${sel(p, "chris", "-head")}", { rotation: 6, transformOrigin: "50% 90%", duration: 0.25, yoyo: true, repeat: 5 }, ${r2(g + 2.4)});`);
  pop(L, `#${p}-note`, g + 2.6);
  L.push(`      tl.to("#${p}-bobo-wing", { rotation: -40, transformOrigin: "20% 20%", duration: 0.15, yoyo: true, repeat: 15 }, ${r2(g + 2.6)});`);
  L.push(`      tl.to("#${p}-bobo", { y: -30, duration: 0.3, ease: "power2.out", yoyo: true, repeat: 3 }, ${r2(g + 2.6)});`);
  bob(L, sel(p, "tommy"), g + 3, t, -4, 1.6);
  return { svg, lines: L.join("\n") };
}

// ---------------------------------------------------------------------------------------------------------------
// Lesson 4: an "AI master" bot.

function gameRankScene(p, t) {
  const { L, g } = start(t);
  const bars = `<text x="30" y="56" font-size="22" ${FONT} fill="${INK}">TOP</text>
    <rect x="30" y="76" width="40" height="40" rx="20" fill="#ef8fa3"/><rect id="${p}-bj" x="84" y="82" width="20" height="28" rx="8" fill="#ef8fa3"/>
    <rect x="30" y="136" width="40" height="40" rx="20" fill="#22222a"/><rect id="${p}-br" x="84" y="142" width="20" height="28" rx="8" fill="#c0392b"/>`;
  const svg = shell(p, `${room(p, 1100, 520, "#eef0fb", "#d8dcef")}${windowAt(120, 70, 160, 120)}
    ${place(p, "ryan", 380, 470, 1, "smile")}
    ${screen(`${p}-game`, 560, 120, 340, 250, bars)}`,
    `${steam(`${p}-steam`, 340, 140)}${sparkle(`${p}-sp0`, 880, 150, 16, "#ef8fa3")}
    <g id="${p}-one" opacity="0"><circle cx="870" cy="210" r="28" fill="#ffd54a" stroke="${INK}" stroke-width="3"/><text x="870" y="222" text-anchor="middle" font-size="32" ${FONT} fill="${INK}">1</text></g>`);
  drawOn(L, p, t);
  blinks(L, sel(p, "ryan", "-eyes"), t.at, t, 3.2);
  // Ryan taps away at his game
  L.push(`      tl.to("${sel(p, "ryan", "-armR")}", { rotation: -60, transformOrigin: "50% 6%", duration: 0.3 }, ${r2(t.at + 0.4)});`);
  L.push(`      tl.to("${sel(p, "ryan", "-armR")}", { rotation: -50, transformOrigin: "50% 6%", duration: 0.12, yoyo: true, repeat: 9 }, ${r2(t.at + 0.7)});`);
  // go: the bars race: Ryan's grows, but Jessica's shoots past it to number 1
  L.push(`      tl.to("#${p}-br", { attr: { width: 150 }, duration: 1.6, ease: "power1.out" }, ${g});`);
  L.push(`      tl.to("#${p}-bj", { attr: { width: 240 }, duration: 2.2, ease: "power2.inOut" }, ${g});`);
  pop(L, `#${p}-one`, g + 2.3);
  pop(L, `#${p}-sp0`, g + 2.4);
  // Ryan steams
  face(L, sel(p, "ryan", "-m-smile"), sel(p, "ryan", "-m-sad"), g + 2.6);
  pop(L, `#${p}-steam`, g + 2.8);
  L.push(`      tl.to("#${p}-steam", { y: -14, duration: 0.45, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 3), 0.9)} }, ${r2(g + 3)});`);
  L.push(`      tl.to("${sel(p, "ryan")}", { x: -6, duration: 0.06, yoyo: true, repeat: 9 }, ${r2(g + 2.8)});`);
  return { svg, lines: L.join("\n") };
}

function aiMasterScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${backing(1100, 520)}
    ${phone(`${p}-ph`, 550, 250, 290, 420, "")}
    ${robot(`${p}-bot`, 550, 220, 1.2)}`,
    `${speech(`${p}-say`, 410, 290, 280, 80, 470, 396, "#fff4c9", `<text x="550" y="346" text-anchor="middle" font-size="44" ${FONT} fill="#e0393e">x10 !</text>`)}
    ${coin(`${p}-c0`, 300, 200)}${coin(`${p}-c1`, 260, 280, 18)}${coin(`${p}-c2`, 830, 200, 20)}${coin(`${p}-c3`, 860, 300, 16)}
    <g id="${p}-pay" opacity="0"><rect x="160" y="380" width="150" height="70" rx="16" fill="#ffffff" stroke="${INK}" stroke-width="4"/><text x="235" y="428" text-anchor="middle" font-size="38" ${FONT} fill="${INK}">$100</text></g>
    <g transform="translate(850 420)"><g id="${p}-key" opacity="0">${keyIcon(`${p}-k`, 0, 0, 1.3)}</g></g>
    ${alarm(`${p}-alarm`, 960, 120, 1)}`);
  drawOn(L, p, t);
  // the robot grins and bobs, its light blinking
  L.push(`      tl.to("#${p}-bot", { y: -8, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - t.at), 1.2)} }, ${r2(t.at + 0.5)});`);
  L.push(`      tl.to("#${p}-bot-bulb", { attr: { fill: "#ffd54a" }, duration: 0.3, yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - t.at), 0.6)} }, ${r2(t.at + 0.5)});`);
  // go: "x10!": coins multiply around it
  pop(L, `#${p}-say`, g);
  [0, 1, 2, 3].forEach((i) => L.push(`      tl.fromTo("#${p}-c${i}", { opacity: 0, scale: 0.2, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2)" }, ${r2(g + 0.6 + i * 0.2)});`));
  [0, 1, 2, 3].forEach((i) => L.push(`      tl.to("#${p}-c${i}", { y: -12, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 1.5), 1)} }, ${r2(g + 1.5 + i * 0.1)});`));
  // but first: pay $100, and give it your password key
  pop(L, `#${p}-pay`, g + 2.6);
  L.push(`      tl.fromTo("#${p}-key", { opacity: 1, x: 0, y: 0 }, { immediateRender: false, x: -170, y: -150, duration: 1.6, ease: "power1.inOut" }, ${r2(g + 3.4)});`);
  L.push(`      tl.to("#${p}-key", { rotation: 15, transformOrigin: "50% 50%", duration: 0.2, yoyo: true, repeat: 7 }, ${r2(g + 3.4)});`);
  pop(L, `#${p}-alarm`, g + 4.4);
  L.push(`      tl.to("#${p}-alarm", { rotation: 8, transformOrigin: "50% 100%", duration: 0.3, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 4.8), 0.6)} }, ${r2(g + 4.8)});`);
  return { svg, lines: L.join("\n") };
}

function teamHelpScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${room(p, 1100, 520, "#eef0fb", "#d8dcef")}
    ${place(p, "jessica", 220, 470, 0.92)}${place(p, "ryan", 470, 470, 1, "sad")}${place(p, "chris", 700, 470, 0.92)}${place(p, "dan", 920, 470, 0.95)}`,
    `<g transform="translate(560 170)"><g id="${p}-key">${keyIcon(`${p}-k`, 0, 0, 1)}</g></g>
    ${lockIcon(`${p}-lock`, 590, 170, 1.1)}
    ${sparkle(`${p}-sp0`, 470, 80)}${sparkle(`${p}-sp1`, 690, 90, 12)}${sparkle(`${p}-sp2`, 580, 50, 16)}
    ${heart(`${p}-h0`, 470, 120)}`);
  drawOn(L, p, t);
  [["jessica", 3.1], ["ryan", 3.4], ["chris", 3.7], ["dan", 2.9]].forEach(([w, e]) => blinks(L, sel(p, w, "-eyes"), t.at, t, e));
  bob(L, `#${p}-key`, t.at, t, -6, 1.2);
  // go: the friends gather in, a lock snaps shut over the key
  L.push(`      tl.to("${sel(p, "jessica")}", { x: 60, duration: 0.6, ease: "power2.out" }, ${g});`);
  L.push(`      tl.to("${sel(p, "chris")}", { x: -40, duration: 0.6, ease: "power2.out" }, ${g});`);
  L.push(`      tl.to("${sel(p, "dan")}", { x: -60, duration: 0.7, ease: "power2.out" }, ${r2(g + 0.1)});`);
  L.push(`      tl.to("${sel(p, "jessica", "-armR")}", { rotation: -120, transformOrigin: "50% 6%", duration: 0.4 }, ${r2(g + 0.8)});`);
  L.push(`      tl.to("${sel(p, "chris", "-armL")}", { rotation: 120, transformOrigin: "50% 6%", duration: 0.4 }, ${r2(g + 0.9)});`);
  L.push(`      tl.to("#${p}-key", { opacity: 0.25, duration: 0.3 }, ${r2(g + 1.6)});`);
  L.push(`      tl.fromTo("#${p}-lock", { opacity: 0, y: -60 }, { opacity: 1, y: 0, duration: 0.4, ease: "bounce.out" }, ${r2(g + 1.4)});`);
  L.push(`      tl.fromTo("#${p}-lock-arc", { y: -16 }, { y: 0, duration: 0.2, ease: "power3.in" }, ${r2(g + 2)});`);
  [0, 1, 2].forEach((i) => pop(L, `#${p}-sp${i}`, g + 2.1 + i * 0.15));
  // Ryan cheers up: smile, high five with Chris
  face(L, sel(p, "ryan", "-m-sad"), sel(p, "ryan", "-m-smile"), g + 2.6);
  L.push(`      tl.to("${sel(p, "ryan", "-armR")}", { rotation: -150, transformOrigin: "50% 6%", duration: 0.35, ease: "back.out(2)" }, ${r2(g + 3)});`);
  L.push(`      tl.to("${sel(p, "chris", "-armL")}", { rotation: 150, transformOrigin: "50% 6%", duration: 0.35, ease: "back.out(2)" }, ${r2(g + 3)});`);
  L.push(`      tl.fromTo("#${p}-h0", { opacity: 1, y: 0, scale: 0.4, transformOrigin: "50% 50%" }, { immediateRender: false, opacity: 0, y: -70, scale: 1.1, duration: 1.4, repeat: 2, repeatDelay: 0.8 }, ${r2(g + 3.3)});`);
  bob(L, sel(p, "dan"), g + 3.4, t, -10, 0.8);
  return { svg, lines: L.join("\n") };
}

// ---------------------------------------------------------------------------------------------------------------
// Lesson 5: a fake video call to Uncle Tommy.

function principal(p, x, y, s, mood = "smile") {
  // the fake "principal": a grown-up in a suit, made from simple shapes (not a cast member)
  const q = `${p}-pr`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><g id="${q}">
    <path d="M-70 120 L-60 40 Q0 20 60 40 L70 120Z" fill="#4a4a5a" stroke="${INK}" stroke-width="4"/>
    <path d="M-12 30 L0 70 L12 30Z" fill="#e0393e" stroke="${INK}" stroke-width="3"/>
    <circle cx="0" cy="-10" r="50" fill="${SKIN}" stroke="${INK}" stroke-width="4"/>
    <path d="M-50 -20 Q-50 -66 0 -64 Q50 -66 50 -20 Q30 -44 0 -42 Q-30 -44 -50 -20Z" fill="#5a4a3a" stroke="${INK}" stroke-width="3"/>
    <circle cx="-18" cy="-8" r="5" fill="${INK}"/><circle cx="18" cy="-8" r="5" fill="${INK}"/>
    ${mouths(q, 16, mood, 12)}</g></g>`;
}
function principalCallScene(p, t) {
  const { L, g } = start(t);
  const call = `<rect x="14" y="14" width="352" height="232" rx="6" fill="#dfe8f5"/>${principal(p, 190, 150, 1)}
    <rect x="290" y="190" width="60" height="44" rx="6" fill="#ffffff" stroke="${INK}" stroke-width="2"/>`;
  const svg = shell(p, `${room(p, 1100, 520)}${windowAt(50, 60, 150, 120)}${desk(520, 380, 460)}${plant(1030, 430)}
    ${place(p, "tommy", 370, 470, 1, "smile")}
    ${screen(`${p}-lap`, 560, 110, 380, 260, call, true)}`,
    `${clock(`${p}-clk`, 1010, 80, 34)}${steam(`${p}-steam`, 330, 70)}${sweat(`${p}-sw`, 440, 200)}
    <g id="${p}-money" opacity="0"><rect x="680" y="400" width="140" height="70" rx="14" fill="#ffffff" stroke="${INK}" stroke-width="4"/><text x="750" y="448" text-anchor="middle" font-size="36" ${FONT} fill="#e0393e">$$$</text></g>
    ${alarm(`${p}-alarm`, 900, 60, 0.9)}`);
  drawOn(L, p, t);
  blinks(L, sel(p, "tommy", "-eyes"), t.at, t, 3);
  bob(L, `#${p}-pr`, t.at, t, -4, 1.4);
  // go: "the principal" talks fast; he wants money now; the clock races
  L.push(`      tl.to("#${p}-pr-m-smile", { scaleY: 0.2, transformOrigin: "50% 50%", duration: 0.1, yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g), 0.2)} }, ${g});`);
  pop(L, `#${p}-money`, g + 1);
  L.push(`      tl.to("#${p}-money", { x: -10, duration: 0.08, yoyo: true, repeat: 9 }, ${r2(g + 1.4)});`);
  L.push(`      tl.to("#${p}-clk-hand", { rotation: 360, svgOrigin: "1010 80", duration: 0.8, ease: "none", repeat: ${Math.min(90, Math.floor((t.leave - g) / 0.8))} }, ${r2(g + 0.6)});`);
  pop(L, `#${p}-alarm`, g + 2);
  // Tommy gets hot under the collar: o-mouth, steam, sweat, reaches for his wallet
  face(L, sel(p, "tommy", "-m-smile"), sel(p, "tommy", "-m-o"), g + 1.6);
  pop(L, `#${p}-steam`, g + 2.4);
  L.push(`      tl.to("#${p}-steam", { y: -16, duration: 0.45, ease: "sine.inOut", yoyo: true, repeat: ${yoyos(Math.max(1, t.leave - g - 2.8), 0.9)} }, ${r2(g + 2.8)});`);
  L.push(`      tl.fromTo("#${p}-sw", { opacity: 1, y: 0 }, { immediateRender: false, opacity: 0, y: 40, duration: 1, ease: "power1.in", repeat: 12, repeatDelay: 0.8 }, ${r2(g + 2.6)});`);
  L.push(`      tl.to("${sel(p, "tommy", "-armR")}", { rotation: -60, transformOrigin: "50% 6%", duration: 0.5 }, ${r2(g + 3)});`);
  return { svg, lines: L.join("\n") };
}

function kidsRescueScene(p, t) {
  const { L, g } = start(t);
  const call = `<rect x="14" y="14" width="232" height="152" rx="6" fill="#dfe8f5"/>${principal(p, 130, 104, 0.62, "o")}
    <path id="${p}-glitch" d="M80 60 L180 60 M90 90 L170 90" stroke="#4fd6e6" stroke-width="6" opacity="0"/>`;
  const officePh = `<rect x="12" y="20" width="56" height="30" rx="6" fill="#2e9e5b"/>`;
  const svg = shell(p, `${room(p, 1100, 520)}${desk(800, 380, 290)}
    ${place(p, "tommy", 700, 470, 0.95, "o")}
    ${screen(`${p}-lap`, 820, 200, 260, 180, call, true)}
    <g transform="translate(-640 0)"><g id="${p}-team">${place(p, "ryan", 110, 470, 0.86)}${place(p, "chris", 250, 470, 0.84)}${place(p, "jessica", 390, 470, 0.82)}${place(p, "dan", 530, 470, 0.84)}</g></g>`,
    `${stopHand(`${p}-stop`, 300, 120, 1)}${ring(`${p}-ring`, 950, 296, 62)}
    ${phone(`${p}-ph`, 560, 250, 70, 124, officePh, ' opacity="0"')}
    ${tick(`${p}-ok`, 840, 120)}${sparkle(`${p}-sp0`, 610, 60)}${sparkle(`${p}-sp1`, 430, 90, 12)}`);
  drawOn(L, p, t);
  blinks(L, sel(p, "tommy", "-eyes"), t.at, t, 3);
  // go: the four run in from the left
  L.push(`      tl.to("#${p}-team", { x: 640, duration: 1.1, ease: "power2.out" }, ${g});`);
  L.push(`      tl.to("#${p}-team", { y: -14, duration: 0.12, yoyo: true, repeat: 7 }, ${g});`);
  // Chris: stop!
  L.push(`      tl.to("${sel(p, "chris", "-armR")}", { rotation: -150, transformOrigin: "50% 6%", duration: 0.4, ease: "back.out(1.6)" }, ${r2(g + 1.1)});`);
  pop(L, `#${p}-stop`, g + 1.3);
  // Jessica points at the glitchy face: ringed
  L.push(`      tl.to("${sel(p, "jessica", "-armR")}", { rotation: -100, transformOrigin: "50% 6%", duration: 0.4 }, ${r2(g + 2)});`);
  L.push(`      tl.to("#${p}-glitch", { opacity: 1, duration: 0.05, yoyo: true, repeat: 15, repeatDelay: 0.1 }, ${r2(g + 2.1)});`);
  L.push(`      tl.fromTo("#${p}-ring", { opacity: 0, scale: 0.4, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, rotation: 30, duration: 0.4, ease: "back.out(2)" }, ${r2(g + 2.3)});`);
  // Dan holds up a phone: he calls the school office's own number
  L.push(`      tl.to("${sel(p, "dan", "-armL")}", { rotation: 120, transformOrigin: "50% 6%", duration: 0.4 }, ${r2(g + 3.2)});`);
  L.push(`      tl.fromTo("#${p}-ph", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.4, ease: "back.out(2)" }, ${r2(g + 3.4)});`);
  L.push(`      tl.to("#${p}-ph", { y: -20, duration: 1, ease: "power2.out" }, ${r2(g + 3.4)});`);
  // Tommy breathes out: a smile, a tick
  fade(L, `#${p}-stop`, g + 4.4, 0, 0.3);
  face(L, sel(p, "tommy", "-m-o"), sel(p, "tommy", "-m-smile"), g + 4.6);
  pop(L, `#${p}-ok`, g + 4.8);
  [0, 1].forEach((i) => pop(L, `#${p}-sp${i}`, g + 5 + i * 0.2));
  return { svg, lines: L.join("\n") };
}

function stopCheckAskScene(p, t) {
  const { L, g } = start(t);
  const card = (id, x, color, inner) => `<g id="${id}" opacity="0"><rect x="${x - 85}" y="24" width="170" height="170" rx="34" fill="${color}" stroke="${INK}" stroke-width="5"/>${inner}</g>`;
  const svg = shell(p, `${room(p, 1100, 520, "#f3eefb", "#e3d8f2", 450)}
    ${place(p, "ryan", 170, 505, 0.62)}${place(p, "jessica", 330, 505, 0.6)}${place(p, "tommy", 550, 505, 0.62)}${place(p, "chris", 770, 505, 0.6)}${place(p, "dan", 930, 505, 0.62)}`,
    `${card(`${p}-s0`, 330, "#ffd9d9", stopHand(`${p}-hand`, 330, 116, 1.05).replace(' opacity="0"', ""))}
    ${card(`${p}-s1`, 550, "#dff1ff", magnifier(`${p}-mag`, 536, 96, 0.85).replace(' opacity="0"', ""))}
    ${card(`${p}-s2`, 770, "#dff5e4", phone(`${p}-ph`, 770, 110, 64, 118, `<rect x="9" y="18" width="46" height="24" rx="6" fill="#2e9e5b"/>`))}
    <g transform="translate(1030 300)">${parrot(p)}</g>
    ${sparkle(`${p}-sp0`, 230, 60)}${sparkle(`${p}-sp1`, 660, 210, 12)}${sparkle(`${p}-sp2`, 880, 60, 16)}`);
  drawOn(L, p, t);
  bob(L, `#${p}-bobo`, t.at, t, -5, 1);
  // go: the three steps light up one by one: stop, check, ask
  [0, 1, 2].forEach((i) => {
    const at = g + i * 1.6;
    L.push(`      tl.fromTo("#${p}-s${i}", { opacity: 0, y: 40, scale: 0.5, transformOrigin: "50% 50%" }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.8)" }, ${r2(at)});`);
    L.push(`      tl.to("#${p}-s${i}", { scale: 1.08, transformOrigin: "50% 50%", duration: 0.25, yoyo: true, repeat: 1 }, ${r2(at + 0.6)});`);
    L.push(`      tl.to("#${p}-bobo-wing", { rotation: -40, transformOrigin: "20% 20%", duration: 0.12, yoyo: true, repeat: 5 }, ${r2(at + 0.3)});`);
  });
  // then everyone cheers, arms up, and jumps
  const cheerAt = g + 5;
  ["ryan", "jessica", "tommy", "chris", "dan"].forEach((w, i) => {
    L.push(`      tl.to("${sel(p, w, "-armL")}", { rotation: 150, transformOrigin: "50% 6%", duration: 0.35, ease: "back.out(2)" }, ${r2(cheerAt + i * 0.08)});`);
    L.push(`      tl.to("${sel(p, w, "-armR")}", { rotation: -150, transformOrigin: "50% 6%", duration: 0.35, ease: "back.out(2)" }, ${r2(cheerAt + i * 0.08)});`);
    L.push(`      tl.to("${sel(p, w)}", { y: -30, duration: 0.25, ease: "power2.out", yoyo: true, repeat: 5 }, ${r2(cheerAt + 0.3 + i * 0.1)});`);
  });
  [0, 1, 2].forEach((i) => pop(L, `#${p}-sp${i}`, cheerAt + 0.4 + i * 0.2));
  L.push(`      tl.to("#${p}-bobo", { x: -140, y: -210, duration: 2.4, ease: "sine.inOut" }, ${r2(cheerAt + 0.4)});`);
  L.push(`      tl.to("#${p}-bobo-wing", { rotation: -45, transformOrigin: "20% 20%", duration: 0.12, yoyo: true, repeat: 19 }, ${r2(cheerAt + 0.4)});`);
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
