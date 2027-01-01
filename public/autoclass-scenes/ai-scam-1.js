import { pose } from "./story-poses.js";
import { KIT, who, iconOf } from "./hanzi-kai.js";
import { loop, words, beats, again, bits, fling, ring, open, wash, light, frame } from "./hanzi-p1-props.js";
import { runner } from "./runner.js";
import { PURPLE, BLUE, PINK, GREEN, GOLD, to, from, set, b, css, swap, puff, plain, nod, talks, panel, tickMark } from "./run-trivia-props.js";
// AI 呃人偵探隊, lesson 1: 「Jessica 打嚟借錢？」 (lessons/ai-scam-story-1-voice.json) as an animated story. Dan is the lead. The caller
// speaks in Jessica's own voice and the parrot 波波 in Dan's, so the class hears that the same voice is not the same person.
//   scam1-hello    the squad's roll call                     scam1-try     cross your arms, or thumbs up
//   scam1-call     the phone rings; Dan runs off with his piggy bank   scam1-q-rec   how long a recording?
//   scam1-p-card, scam1-p-call, scam1-p-ask   the three votes  scam1-back    hang up, call her own number: cake at Grandma's
//   scam1-bobo     the parrot has Dan's voice; then how AI does it      scam1-s-stop, scam1-s-check, scam1-s-ask   the three steps
//   scam1-t-rush, scam1-t-money, scam1-t-secret   the danger signs      scam1-q-do    what is best?
//   scam1-end      the fake calls again, next to the real Jessica       scam1-a-code  a secret word
// A story scene's acts start when its turns do (`beats`: how many characters each turn has).
const { INK, CREAM, SKIN, r2, drawOn, room, paper, q, breathe, hop, shake, emote, pop, fade, pill, pillIn, confetti, shell, start, parrot, flap, phone, screen, face, wave, pulseWave, magnifier, lockIcon, tick, redX, page } = KIT;
const RED = "#e0393e", LILAC = "#7a5cd6", DANVOICE = "#e08a1e", CALLER = "電話把聲";

// ---- Props ---------------------------------------------------------------------------------------------------------------------------
// The trickster: a small hooded figure with an eye mask, about 180 tall at scale 1, feet at (x, y). `-oh` is the face when found out.
const trickster = (p, key, x, y, s = 1, hidden = false) => { const id = `${p}-${key}`; return `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}"${hidden ? ' opacity="0"' : ""}>${paper(p, `<path d="M-72 0 Q-80 -66 -42 -88 Q-62 -172 0 -180 Q62 -172 42 -88 Q80 -66 72 0Z" fill="#54468c"/><path d="M-66 -24 H66 M-62 -48 H62" stroke="#8d7fc4" stroke-width="9"/><ellipse cx="0" cy="-122" rx="36" ry="37" fill="#f0cda8"/><path d="M-40 -138 Q0 -152 40 -138 L37 -112 Q17 -104 5 -118 H-5 Q-17 -104 -37 -112Z" fill="#241d3d"/>`)}
  <circle cx="-17" cy="-125" r="8" fill="#fff"/><circle cx="17" cy="-125" r="8" fill="#fff"/><circle id="${id}-pl" cx="-15" cy="-124" r="4" fill="#241d3d"/><circle id="${id}-pr" cx="19" cy="-124" r="4" fill="#241d3d"/>
  <path id="${id}-grin" d="M-13 -102 Q0 -91 14 -104" stroke="#7a3b2a" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse id="${id}-oh" cx="0" cy="-99" rx="7" ry="9" fill="#7a3b2a" opacity="0"/></g></g>`; };
const caught = (L, p, key, at) => { to(L, `#${p}-${key}-grin`, "opacity: 0, duration: 0.05", at); to(L, `#${p}-${key}-oh`, "opacity: 1, duration: 0.05", at); };
const piggy = (p, key, x, y, s = 1, flip = false) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})"><g id="${p}-${key}">${paper(p, `<path d="M-30 -8 V4 M-12 -6 V4 M16 -6 V4 M32 -8 V4" stroke="#e77f9d" stroke-width="13" stroke-linecap="round"/><path d="M-50 -44 Q-64 -50 -60 -60" stroke="#e77f9d" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="-36" rx="52" ry="36" fill="#ff9fb8"/><path d="M18 -66 L30 -90 L44 -62Z" fill="#e77f9d"/><ellipse cx="52" cy="-34" rx="12" ry="15" fill="#e77f9d"/>`)}<path d="M-16 -66 H8" stroke="#a84a68" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="-46" r="5" fill="${INK}"/><circle cx="50" cy="-38" r="2.6" fill="#a84a68"/><circle cx="55" cy="-31" r="2.6" fill="#a84a68"/></g></g>`;
const gift = (p, key, x, y, s = 1, hidden = true) => `<g id="${p}-${key}"${hidden ? ' opacity="0"' : ""}><g transform="translate(${x} ${y}) scale(${s})">${paper(p, `<rect x="-84" y="-54" width="168" height="108" rx="14" fill="${PINK}"/><path d="M-84 -8 H84" stroke="${GOLD}" stroke-width="12"/><path d="M52 -8 Q18 -42 22 -10 Q32 4 52 -8 Q86 -42 82 -10 Q72 4 52 -8Z" fill="${GOLD}"/>`)}<rect x="-70" y="14" width="140" height="28" rx="6" fill="#fff"/>${words(0, 36, 22, "5 8 2 1 9", INK)}${words(-36, -24, 24, "禮品卡", "#fff")}</g></g>`;
// An open hand, five fingers, about 110 tall round (0, 0).
const openHand = (() => { const lines = (c, e) => `<path d="M-27 2 L-31 -34 M-9 0 L-10 -48 M9 0 L11 -46 M26 2 L32 -32" stroke="${c}" stroke-width="${16 + e}" stroke-linecap="round" fill="none"/><path d="M28 26 L48 4" stroke="${c}" stroke-width="${17 + e}" stroke-linecap="round" fill="none"/><path d="M-35 0 Q-37 48 0 50 Q36 48 35 6 Q34 -6 26 -6 H-27 Q-35 -6 -35 0Z" fill="${c}" stroke="${c}" stroke-width="${e}" stroke-linejoin="round"/>`; return lines("#c98f6c", 8) + lines("#f7cdb4", 0); })();
const halt = (p, key, x, y, s = 1, hidden = true) => `<g id="${p}-${key}"${hidden ? ' opacity="0"' : ""}><g transform="translate(${x} ${y}) scale(${s})">${paper(p, `<circle r="66" fill="${RED}"/>`)}<g transform="translate(-4 2) scale(0.88)">${openHand}</g></g></g>`;
const coin = (id, x, y, r = 20, hidden = true) => `<g id="${id}"${hidden ? ' opacity="0"' : ""}><circle cx="${x}" cy="${y}" r="${r}" fill="${GOLD}" stroke="#fff" stroke-width="4"/>${words(x, r2(y + r * 0.42), r2(r * 1.15), "$", "#b77a12")}</g>`;
const clock = (p, key, x, y, r) => `<g id="${p}-${key}">${paper(p, `<circle cx="${x}" cy="${y}" r="${r}" fill="${RED}"/><path d="M${x - r * 0.72} ${y - r * 0.9} l${r2(-r * 0.3)} ${r2(-r * 0.22)} M${x + r * 0.72} ${y - r * 0.9} l${r2(r * 0.3)} ${r2(-r * 0.22)}" stroke="${RED}" stroke-width="${r2(r * 0.28)}" stroke-linecap="round"/>`)}<circle cx="${x}" cy="${y}" r="${r2(r * 0.8)}" fill="#fff"/>${Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `<circle cx="${r2(x + Math.sin(a) * r * 0.66)}" cy="${r2(y - Math.cos(a) * r * 0.66)}" r="${i % 3 ? 2.5 : 5}" fill="${INK}"/>`; }).join("")}<g id="${p}-${key}-h"><path d="M${x} ${r2(y + r * 0.14)} V${r2(y - r * 0.56)}" stroke="${RED}" stroke-width="${r2(Math.max(5, r * 0.08))}" stroke-linecap="round"/></g><circle cx="${x}" cy="${y}" r="${r2(r * 0.08)}" fill="${INK}"/></g>`;
const spin = (L, p, key, x, y, at, t, per = 1.1) => L.push(`      tl.to("#${p}-${key}-h", { rotation: ${360 * Math.ceil((t.leave - at) / per)}, svgOrigin: "${x} ${y}", duration: ${r2(Math.ceil((t.leave - at) / per) * per)}, ease: "none" }, ${r2(at)});`);
// Mum and Grandma in cut paper, the chin at (x, y); `full` adds the rest of her, 200 from chin to floor.
const lady = (p, id, x, y, s = 1, { hair = "#5b3a24", top = "#3FBFA5", hidden = false, glasses = false, full = false } = {}) => `<g id="${id}"${hidden ? ' opacity="0"' : ""}><g transform="translate(${x} ${y}) scale(${s})">${full ? paper(p, `<path d="M-17 146 V186 M17 146 V186" stroke="${SKIN}" stroke-width="17" stroke-linecap="round"/><path d="M-36 200 Q-38 182 -18 182 H-8 V200Z M36 200 Q38 182 18 182 H8 V200Z" fill="#8a5a34"/><path d="M-30 20 Q-62 56 -40 92 M30 20 Q62 56 40 92" stroke="${top}" stroke-width="24" fill="none" stroke-linecap="round"/><circle cx="-34" cy="98" r="12" fill="${SKIN}"/><circle cx="34" cy="98" r="12" fill="${SKIN}"/><path d="M-32 4 Q0 -6 32 4 L60 150 Q0 168 -60 150Z" fill="${top}"/><path d="M-22 30 Q0 40 22 30 L34 128 Q0 140 -34 128Z" fill="#fff6e6"/>`) : ""}${paper(p, `<circle cx="0" cy="-98" r="22" fill="${hair}"/><path d="M-46 -30 Q-56 -92 0 -94 Q56 -92 46 -30 Q40 -6 0 -4 Q-40 -6 -46 -30Z" fill="${hair}"/>${full ? "" : `<path d="M-50 44 Q-46 2 0 2 Q46 2 50 44Z" fill="${top}"/>`}<ellipse cx="0" cy="-36" rx="36" ry="38" fill="${SKIN}"/><path d="M-36 -46 Q-20 -72 6 -66 Q30 -62 36 -44 Q20 -58 0 -56 Q-20 -56 -36 -46Z" fill="${hair}"/>`)}<circle cx="-13" cy="-36" r="4.5" fill="${INK}"/><circle cx="13" cy="-36" r="4.5" fill="${INK}"/>${glasses ? `<path d="M-24 -36 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0 M2 -36 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0 M-2 -36 H2" stroke="#8a5a34" stroke-width="3" fill="none"/>` : ""}<path d="M-11 -19 Q0 -9 11 -19" stroke="#b96f48" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="-23" cy="-24" r="6" fill="#f7a8a0" opacity="0.6"/><circle cx="23" cy="-24" r="6" fill="#f7a8a0" opacity="0.6"/></g></g>`;
const cake = (p, id, x, y, s = 1) => `<g id="${id}"><g transform="translate(${x} ${y}) scale(${s})">${paper(p, `<ellipse cx="0" cy="2" rx="74" ry="13" fill="#ffffff"/><path d="M-52 -4 V-44 Q0 -56 52 -44 V-4 Q0 8 -52 -4Z" fill="#fff1d0"/><path d="M-52 -26 Q0 -14 52 -26" stroke="${PINK}" stroke-width="8" fill="none"/><path d="M-54 -44 Q0 -62 54 -44 Q56 -30 44 -32 Q36 -18 26 -32 Q14 -16 4 -32 Q-8 -16 -18 -32 Q-30 -18 -38 -32 Q-56 -28 -54 -44Z" fill="#ffb3c8"/><circle cx="0" cy="-62" r="12" fill="${RED}"/>`)}</g></g>`;
const wallet = (p, id, x, y, s = 1, hidden = true) => `<g id="${id}"${hidden ? ' opacity="0"' : ""}><g transform="translate(${x} ${y}) scale(${s})">${paper(p, `<path d="M-30 -34 L8 -46 L22 -30Z" fill="#9bd18a"/><rect x="-46" y="-32" width="92" height="64" rx="12" fill="#8a5a34"/><rect x="18" y="-12" width="36" height="24" rx="10" fill="#b98049"/>`)}<circle cx="34" cy="0" r="5" fill="${GOLD}"/></g></g>`;
// The caller's phone, 180 x 320 around (x, y): `who` the face on it says it is. `-m` is the masked face behind it, out of sight at first.
const callPhone = (p, key, x, y, { mask = false, s = 1, hidden = false } = {}) => `<g id="${p}-${key}-o"${hidden ? ' opacity="0"' : ""}><g transform="translate(${x} ${y}) scale(${s})"><g id="${p}-${key}">${paper(p, phone(`${p}-${key}-f`, 0, 0, 180, 320, `<rect x="0" y="0" width="180" height="320" fill="#EFE4FF"/><g id="${p}-${key}-j">${face("jessica", 90, 62, 330)}</g>${mask ? `<g id="${p}-${key}-m" opacity="0"><rect x="0" y="0" width="180" height="320" fill="#3b3163"/><g transform="translate(90 268) scale(1.02)"><path d="M-72 0 Q-80 -66 -42 -88 Q-62 -172 0 -180 Q62 -172 42 -88 Q80 -66 72 0Z" fill="#54468c"/><ellipse cx="0" cy="-122" rx="36" ry="37" fill="#f0cda8"/><path d="M-40 -138 Q0 -152 40 -138 L37 -112 Q17 -104 5 -118 H-5 Q-17 -104 -37 -112Z" fill="#241d3d"/><circle cx="-17" cy="-125" r="8" fill="#fff"/><circle cx="17" cy="-125" r="8" fill="#fff"/><circle cx="-17" cy="-125" r="4" fill="#241d3d"/><circle cx="17" cy="-125" r="4" fill="#241d3d"/><ellipse cx="0" cy="-99" rx="7" ry="9" fill="#7a3b2a"/></g></g>` : ""}<rect x="14" y="30" width="152" height="36" fill="#ffffff" opacity="0.92"/>${words(90, 57, 26, "Jessica", "#6E3A9E")}<rect x="14" y="222" width="152" height="70" fill="#ffffff" opacity="0.92"/>${wave(`${p}-${key}-w`, 90, 257, 9, 14, LILAC, 46)}`))}</g></g></g>`;
// Lines of ringing round a phone, in CSS so it rings while the narrator talks.
const ringing = (p, key, x, y, w = 130, h = 175) => `<g id="${p}-${key}"><style>@keyframes ${p}-${key}-k{0%,55%,100%{opacity:0}12%,40%{opacity:1}}#${p}-${key} path{animation:${p}-${key}-k 1.3s ease-in-out infinite}#${p}-${key} .far{animation-delay:.16s}@media (prefers-reduced-motion:reduce){#${p}-${key} path{animation:none}}</style>${[-1, 1].map((d) => `<path d="M${x + d * w} ${y - h * 0.5} q${d * 26} ${r2(h * 0.24)} 0 ${r2(h * 0.48)}" stroke="${GOLD}" stroke-width="11" fill="none" stroke-linecap="round"/><path class="far" d="M${x + d * (w + 30)} ${y - h * 0.66} q${d * 36} ${r2(h * 0.4)} 0 ${r2(h * 0.8)}" stroke="${PINK}" stroke-width="11" fill="none" stroke-linecap="round"/>`).join("")}</g>`;
const say = (L, p, key, at, dur, t) => { pulseWave(L, `${p}-${key}-w`, 9, at, dur, t); from(L, `#${p}-${key}`, "rotation: -2.5, transformOrigin: '50% 50%'", `rotation: 2.5, duration: 0.12, yoyo: true, repeat: ${2 * Math.round(dur / 0.24) - 1}, ease: "sine.inOut"`, at); to(L, `#${p}-${key}`, "rotation: 0, duration: 0.1", at + dur + 0.05); };
const aiBox = (p, key, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${p}-${key}">${paper(p, `<path d="M0 -70 V-98" stroke="#8f9bb8" stroke-width="8"/><rect x="-92" y="-72" width="184" height="146" rx="34" fill="#cdbdf3"/><rect x="-70" y="-50" width="140" height="62" rx="24" fill="#3b3163"/>`)}<circle id="${p}-${key}-b" cx="0" cy="-104" r="12" fill="${PINK}" stroke="#fff" stroke-width="4"/><circle cx="-30" cy="-19" r="13" fill="#7ff0e0"/><circle cx="30" cy="-19" r="13" fill="#7ff0e0"/>${words(0, 54, 40, "AI", "#6E3A9E")}</g></g>`;
const book = (p, key, x, y, s = 1, hidden = false) => `<g id="${p}-${key}"${hidden ? ' opacity="0"' : ""}><g transform="translate(${x} ${y}) scale(${s})">${paper(p, `<rect x="-112" y="-130" width="224" height="260" rx="16" fill="${GREEN}"/><rect x="-94" y="-114" width="190" height="228" rx="8" fill="#fffaf1"/>`)}${words(2, -78, 30, "我嘅電話簿", GREEN)}<path d="M-80 -60 H84" stroke="#d9cdb8" stroke-width="4"/>${["媽咪", "Jessica", "Chris"].map((n, i) => `${i === 1 ? `<rect id="${p}-${key}-hl" x="-88" y="-8" width="178" height="48" rx="12" fill="${GOLD}" opacity="0"/>` : ""}<circle cx="-62" cy="${-34 + i * 50}" r="15" fill="${["#3FBFA5", PINK, BLUE][i]}"/><text x="-36" y="${-25 + i * 50}" font-size="27" font-family="Nunito, 'Noto Sans TC', sans-serif" font-weight="900" fill="${INK}">${n}</text>`).join("")}</g></g>`;
const cry = (p, key, x, y, text, color, size = 40) => pill(p, `${p}-${key}`, x, y, text, color, size);
const people = (L, p, list, t) => list.forEach((w, i) => breathe(L, q(p, w), t.at + i * 0.2, t, 1.5 + i * 0.1));
// 波波 stands at (x, y), `s` 1 is about 110 tall.
const bobo = (p, x, y, s = 1, flip = false) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${talks(p, "波波", parrot(p))}</g>`;
const flaps = (L, p, at, n = 7) => { flap(L, p, at, n, -48); from(L, `#${p}-bobo`, "y: 0", `y: -16, duration: 0.16, yoyo: true, repeat: ${n}, ease: "sine.out"`, at); };

// ---- Page 1: roll call -----------------------------------------------------------------------------------------------------------------
function helloScene(p, t) {
  const { L, g } = start(t);
  const team = [["chris", 210, 220, "cheer", "look"], ["dan", 430, 262, "stretch", "clap"], ["jessica", 680, 224, "show", "ready"], ["ryan", 900, 224, "approve", "boast"]];
  const svg = shell(p, `${room(p, "classroom")}
    <g id="${p}-sign">${paper(p, `<path d="M330 -10 V44 M770 -10 V44" stroke="#8a5a34" stroke-width="7"/><path d="M262 36 L838 28 L850 74 L836 122 L264 126 L250 80Z" fill="${PURPLE}"/>`)}${words(550, 98, 52, "AI 呃人偵探隊", "#ffffff")}</g>
    ${team.map(([n, x, h]) => who(p, n, x, 508, h, false, n === "dan" ? 3 : 0)).join("")}${bobo(p, 1015, 330, 0.95)}
    ${b(p, "say", 300, 168, 262, 420, "你好！我叫 Dan！", 32)}${b(p, "say2", 872, 120, 160, 1000, "到！到！", 30, "#E3F7F1")}
    ${magnifier(`${p}-mag`, 210, 250, 1.25)}${bits(p, "sp", 550, 80, 16, { size: 13 })}`);
  drawOn(L, p, t); people(L, p, team.map((a) => a[0]), t);
  loop(L, `#${p}-sign`, "rotation: -1, svgOrigin: '550 -20'", "rotation: 1", t.at, t, 1.3);
  again(t, g, 12, (at, k) => {
    fling(L, p, "sp", at, 16, 300, 1.1); from(L, `#${p}-mag`, "opacity: 0, x: -200", "opacity: 1, x: 0, duration: 0.5", at);
    team.forEach(([n, x, , a], i) => { const s = at + 0.5 + i * 0.9; to(L, `#${p}-mag`, `x: ${x - 210}, duration: 0.55, ease: "power2.inOut"`, s); pose(L, p, n, s + 0.5, a); hop(L, q(p, n), s + 0.5, 26, 2); });
    to(L, `#${p}-mag`, `x: 800, y: 30, duration: 0.55, ease: "power2.inOut"`, at + 4.1); flaps(L, p, at + 4.6); pop(L, `#${p}-say2`, at + 4.7); to(L, `#${p}-mag`, "opacity: 0, duration: 0.3", at + 5.6);
    pop(L, `#${p}-say`, at + 1.9); to(L, `#${p}-say, #${p}-say2`, "opacity: 0, duration: 0.3", at + 9.4);
    team.forEach(([n, , , , a]) => pose(L, p, n, at + 9.6, a)); set(L, `#${p}-mag`, "y: 0", at + 11);
  }, 7);
  return { svg, lines: L.join("\n") };
}

// ---- Page 2: the call --------------------------------------------------------------------------------------------------------------------
function callScene(p, t) {
  const { L, g } = start(t);
  const T = beats([22, 15, 26, 13, 12, 10]).map((s) => s + g), PX = 800, PY = 262, END = T[5] + 2.6;
  const clip = `<rect x="14" y="14" width="232" height="152" fill="#dff1ff"/>${face("jessica", 92, 26, 268)}<path d="M206 40 L228 53 L206 66Z" fill="${RED}"/>`;
  const svg = shell(p, `${room(p, "home")}
    <g id="${p}-vid">${paper(p, screen(`${p}-tab`, 42, 196, 260, 180, clip))}${[0, 1, 2, 3, 4].map((i) => `<rect id="${p}-v${i}" x="${206 + i * 13}" y="306" width="8" height="34" rx="4" fill="${LILAC}"/>${css(p, `v${i}`, "from{transform:scaleY(.3)}to{transform:scaleY(1)}", 0.4 + (i % 3) * 0.11, { dir: "alternate", ease: "ease-in-out", origin: "50% 50%" })}`).join("")}${b(p, "hi", 60, 112, 224, 150, "大家好！我係 Jessica", 20)}</g>
    ${who(p, "dan", 430, 508, 276, false, 3)}${runner(p, "dr", "dan", 430, 506, 1.05, { dur: 0.58, hidden: true })}<g id="${p}-hug" opacity="0">${piggy(p, "pig", 480, 396, 0.82)}</g>${piggy(p, "pig0", 590, 502, 0.9)}${puff(p, "pf", 420, 496)}
    ${ringing(p, "ri", PX, PY)}${talks(p, CALLER, callPhone(p, "ph", PX, PY, { s: 1.1 }))}
    ${cry(p, "c1", 950, 92, "快啲幫我！", PINK, 34)}${gift(p, "gift", 606, 206, 0.95)}
    <g id="${p}-mum" opacity="0"><circle cx="512" cy="200" r="9" fill="#fff"/><circle cx="534" cy="178" r="14" fill="#fff"/><ellipse cx="596" cy="112" rx="92" ry="84" fill="#fff"/>${lady(p, `${p}-mu`, 596, 146, 0.92)}</g>
    <g id="${p}-no" opacity="0"><path d="M534 50 L658 174 M658 50 L534 174" stroke="${RED}" stroke-width="18" stroke-linecap="round"/></g>
    ${cry(p, "c2", 912, 448, "唔好話俾人知！", RED, 32)}<g id="${p}-clo" opacity="0">${clock(p, "ck", 990, 250, 58)}</g>
    <g id="${p}-qm" opacity="0">${words(PX, PY + 62, 190, "？", PURPLE)}</g>`);
  drawOn(L, p, t); people(L, p, ["dan"], t); set(L, `#${p}-hi`, "opacity: 1", t.at);
  // 1. help! the video stops, the phone talks
  to(L, `#${p}-ri`, "opacity: 0, duration: 0.2", g); to(L, `#${p}-hi, ${[0, 1, 2, 3, 4].map((i) => `#${p}-v${i}`).join(", ")}`, "opacity: 0, duration: 0.3", g); say(L, p, "ph", g, 4.2, t); pillIn(L, `#${p}-c1`, g + 2.6);
  emote(L, q(p, "dan"), "wow", g + 0.3, T[1] + 1.4); hop(L, q(p, "dan"), g + 0.4, 30, 2);
  // 2. Dan is worried; 3. the purse, the card
  emote(L, q(p, "dan"), "sad", T[1] + 1.6, T[3]); to(L, q(p, "dan"), `x: 30, duration: 0.5`, T[1] + 0.4);
  say(L, p, "ph", T[2], 5.4, t); to(L, `#${p}-c1`, "opacity: 0, duration: 0.3", T[2] + 1);
  from(L, `#${p}-gift`, "opacity: 0, x: 190, y: 60, scale: 0.2, rotation: 30, transformOrigin: '50% 50%'", `opacity: 1, x: 0, y: 0, scale: 1, rotation: -6, duration: 0.7, ease: "back.out(1.6)"`, T[2] + 2.4);
  loop(L, `#${p}-gift`, "y: 0", "y: -12", T[2] + 3.3, { leave: T[3] + 1 }, 0.5);
  // 4. ask Mum?
  to(L, `#${p}-gift`, `x: 30, y: 180, scale: 0.72, duration: 0.5, ease: "power2.inOut"`, T[3] + 0.3); emote(L, q(p, "dan"), "q", T[3] + 0.1, T[4]); pop(L, `#${p}-mum`, T[3] + 0.9);
  // 5. no! hurry!
  say(L, p, "ph", T[4], 2.8, t); pop(L, `#${p}-no`, T[4] + 0.3, 1.8); shake(L, `#${p}-mum`, T[4] + 0.3, 9); pillIn(L, `#${p}-c2`, T[4] + 0.5);
  pop(L, `#${p}-clo`, T[4] + 1.6); spin(L, p, "ck", 990, 250, T[4] + 1.6, t, 0.8); to(L, `#${p}-mum, #${p}-no`, "opacity: 0, duration: 0.3", T[5] - 0.2);
  // 6. off he goes, the piggy bank in his arms
  hop(L, q(p, "dan"), T[5], 24, 2); to(L, `#${p}-pig0`, `x: -130, y: -110, duration: 0.5, ease: "back.out(1.4)"`, T[5] + 0.4);
  swap(L, `${q(p, "dan")}, #${p}-pig0`, `#${p}-dr, #${p}-hug`, T[5] + 1.3); fling(L, p, "pf", T[5] + 1.5, 9, 150, 0.9); to(L, `#${p}-gift`, "opacity: 0, duration: 0.3", T[5] + 1.2);
  from(L, `#${p}-dr, #${p}-hug`, "x: 0", `x: 860, duration: 1.5, ease: "power1.in"`, T[5] + 1.5); loop(L, `#${p}-pig`, "y: 0", "y: -9", T[5] + 1.4, { leave: T[5] + 3.4 }, 0.15);
  // The room is empty. Who was it?
  to(L, `#${p}-c2, #${p}-clo`, "opacity: 0, duration: 0.4", END + 0.8); to(L, `#${p}-ph-j`, "opacity: 0.18, duration: 0.6", END + 1); pop(L, `#${p}-qm`, END + 1.2, 0.2);
  loop(L, `#${p}-qm`, "rotation: -7, transformOrigin: '50% 50%'", "rotation: 8", END + 1.7, t, 0.9); again(t, END + 2.5, 3, (at) => pulseWave(L, `${p}-ph-w`, 9, at, 1.4, t), 14);
  return { svg, lines: L.join("\n") };
}

// ---- Page 3: the vote: a drawing for each answer ------------------------------------------------------------------------------------------
function pCard(p, t) {
  const { L, g } = start(t), D = ["5", "8", "2", "1", "9"];
  const svg = shell(p, `${page(p)}${who(p, "dan", 190, 500, 270, false, 3)}${gift(p, "card", 430, 250, 1.35, false)}
    ${trickster(p, "tr", 880, 500, 1.75)}${paper(p, `<path d="M640 410 Q620 330 690 322 Q760 330 744 410 Q738 470 692 470 Q646 470 640 410Z" fill="#8a5a34"/>`)}<path d="M662 330 Q692 346 722 330" stroke="${GOLD}" stroke-width="9" fill="none" stroke-linecap="round"/>${words(692, 424, 56, "$", GOLD)}
    ${D.map((d, i) => `<g id="${p}-d${i}" opacity="0"><circle cx="${362 + i * 34}" cy="286" r="24" fill="#fff" stroke="${PINK}" stroke-width="5"/>${words(362 + i * 34, 297, 30, d, PINK)}</g>`).join("")}${cry(p, "gone", 430, 420, "錢冇晒！", RED, 40)}`);
  drawOn(L, p, t); people(L, p, ["dan"], t); loop(L, `#${p}-tr`, "rotation: -3, transformOrigin: '50% 100%'", "rotation: 3", t.at, t, 0.7);
  again(t, g, 6.5, (at, k) => { D.forEach((_, i) => { const s = at + 0.3 + i * 0.45; from(L, `#${p}-d${i}`, "opacity: 1, x: 0, y: 0, scale: 1, transformOrigin: '50% 50%'", `x: ${330 - i * 34}, duration: 1, ease: "power1.inOut"`, s); to(L, `#${p}-d${i}`, `y: -130, duration: 0.5, ease: "power2.out"`, s); to(L, `#${p}-d${i}`, `y: 70, duration: 0.5, ease: "power2.in"`, s + 0.5); to(L, `#${p}-d${i}`, "opacity: 0, duration: 0.1", s + 1); });
    to(L, `#${p}-card`, "opacity: 0.35, duration: 0.6", at + 2.8); if (!k) pillIn(L, `#${p}-gone`, at + 3.2); emote(L, q(p, "dan"), "sad", at + 3.2, at + 6); hop(L, `#${p}-tr`, at + 3, 22, 3); to(L, `#${p}-card`, "opacity: 1, duration: 0.3", at + 6.1); }, 13);
  return { svg, lines: L.join("\n") };
}
function pCall(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${page(p)}${who(p, "dan", 180, 500, 270, false, 3)}${book(p, "bk", 440, 256, 1.28)}${callPhone(p, "ph", 830, 258, { s: 1.25 })}${ringing(p, "ri", 830, 258, 150, 200)}
    <g id="${p}-fin" opacity="0"><path d="M590 300 L640 300" stroke="${GOLD}" stroke-width="16" stroke-linecap="round"/><path d="M634 270 L676 300 L634 330Z" fill="${GOLD}"/></g>${paper(p, tick(`${p}-ok`, 950, 92, 1.4))}${bits(p, "sp", 830, 250, 14, { size: 14 })}`);
  drawOn(L, p, t); people(L, p, ["dan"], t); set(L, `#${p}-ph-o, #${p}-ri`, "opacity: 0", t.at);
  again(t, g, 7, (at) => { from(L, `#${p}-bk-hl`, "opacity: 0", "opacity: 1, duration: 0.3, yoyo: true, repeat: 2", at); pop(L, `#${p}-fin`, at + 1.1); from(L, `#${p}-ph-o`, "opacity: 0, x: 220", `opacity: 1, x: 0, duration: 0.6, ease: "back.out(1.4)"`, at + 1.4); to(L, `#${p}-ri`, "opacity: 1, duration: 0.1", at + 2); to(L, `#${p}-ri`, "opacity: 0, duration: 0.2", at + 3.6); say(L, p, "ph", at + 3.6, 2.2, t); pop(L, `#${p}-ok`, at + 3.8); fling(L, p, "sp", at + 3.8, 14, 220); pose(L, p, "dan", at + 3.9, "stretch"); hop(L, q(p, "dan"), at + 3.9, 26, 2); to(L, `#${p}-ph-o, #${p}-ok, #${p}-fin, #${p}-bk-hl`, "opacity: 0, duration: 0.3", at + 6.5); pose(L, p, "dan", at + 6.5, "clap"); }, 12);
  return { svg, lines: L.join("\n") };
}
function pAsk(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${page(p)}${who(p, "dan", 200, 500, 280, false, 3)}${callPhone(p, "ph", 860, 262, { s: 1.25, mask: true })}
    ${b(p, "ask", 120, 60, 420, 250, "上次我哋一齊食咗咩？", 34)}${cake(p, `${p}-ck`, 470, 320, 1.1)}<g id="${p}-qm">${words(470, 250, 90, "？", PURPLE)}</g>${b(p, "er", 560, 96, 170, 716, "呃……", 40, "#FFE6F0")}${cry(p, "bad", 560, 440, "答唔到，好可疑！", RED, 38)}`);
  drawOn(L, p, t); people(L, p, ["dan"], t); loop(L, `#${p}-qm`, "rotation: -8, transformOrigin: '50% 50%'", "rotation: 8", t.at, t, 0.8);
  again(t, g, 7, (at, k) => { pop(L, `#${p}-ask`, at); hop(L, q(p, "dan"), at, 16, 2); pop(L, `#${p}-er`, at + 2.4); say(L, p, "ph", at + 2.4, 1.4, t); to(L, `#${p}-ph-m`, "opacity: 1, duration: 0.25", at + 3.8); shake(L, `#${p}-ph`, at + 3.8, 9); if (!k) pillIn(L, `#${p}-bad`, at + 4.1); to(L, `#${p}-ph-m, #${p}-ask, #${p}-er`, "opacity: 0, duration: 0.3", at + 6.5); }, 12);
  return { svg, lines: L.join("\n") };
}

// ---- Page 4: the parrot has Dan's voice ----------------------------------------------------------------------------------------------------
const bars = (p, key, x, y, color, n = 7, h = 56) => `<g id="${p}-${key}-g" opacity="0">${paper(p, `<rect x="${x - n * 8 - 16}" y="${y - 40}" width="${n * 16 + 32}" height="80" rx="26" fill="#ffffff"/>`)}${wave(`${p}-${key}`, x, y, n, 15, color, h)}</g>`;
function boboScene(p, t) {
  const { L, g } = start(t);
  const T = beats([16, 21, 20, 12, 12, 16]).map((s) => s + g), END = T[5] + 16 * 0.22 + 1.4;
  const clip = `<rect x="14" y="14" width="192" height="142" fill="#dff1ff"/>${face("jessica", 110, 22, 262)}<path d="M178 30 L196 41 L178 52Z" fill="${RED}"/>`;
  const svg = shell(p, `${room(p, "park")}
    ${paper(p, `<path d="M566 512 V318 M566 326 H636" stroke="#8a5a34" stroke-width="17" stroke-linecap="round"/>`)}${bobo(p, 604, 312, 1.25, false)}
    ${who(p, "chris", 752, 510, 244)}${who(p, "ryan", 940, 512, 250)}${who(p, "dan", 330, 512, 262, false, 3)}<g id="${p}-hug">${piggy(p, "pig", 384, 412, 0.78)}</g>${runner(p, "dr", "dan", 330, 510, 1, { dur: 0.58, hidden: true })}${puff(p, "pf", 330, 500)}
    ${gift(p, "gift", 190, 196, 0.86)}${halt(p, "stop", 752, 172, 1)}${cry(p, "where", 890, 200, "去邊呀？", BLUE, 34)}
    ${bars(p, "w1", 330, 176, DANVOICE)}${bars(p, "w2", 604, 128, DANVOICE)}${cry(p, "same", 467, 66, "一模一樣！", DANVOICE, 42)}<path id="${p}-eq" d="M434 166 H500 M434 188 H500" stroke="${DANVOICE}" stroke-width="12" stroke-linecap="round" opacity="0"/>
    <g id="${p}-board" opacity="0">${paper(p, `<rect x="60" y="14" width="980" height="284" rx="26" fill="#fffaf1"/>`)}
      <g>${screen(`${p}-vid`, 96, 62, 220, 170, clip)}</g>${wave(`${p}-in`, 384, 150, 5, 15, LILAC, 54)}${aiBox(p, "ai", 540, 166, 1.02)}${wave(`${p}-out`, 704, 150, 5, 15, LILAC, 54)}${trickster(p, "tr", 880, 280, 1.3)}
      ${words(206, 274, 28, "Jessica 條片")}${words(540, 282, 28, "學把聲", "#6E3A9E")}</g>
    ${cry(p, "fake", 740, 60, "假聲！", RED, 40)}`);
  drawOn(L, p, t); people(L, p, ["ryan", "chris", "dan"], t); loop(L, `#${p}-bobo`, "rotation: -2, transformOrigin: '50% 100%'", "rotation: 3", t.at, { leave: T[4] - 0.3 }, 0.8);
  // 1. Dan runs up with the bank; Ryan asks
  swap(L, `${q(p, "dan")}`, `#${p}-dr`, t.at); from(L, `#${p}-dr, #${p}-hug`, "x: -420", `x: 0, duration: 1.3, ease: "power1.out"`, g - 0.3); swap(L, `#${p}-dr`, q(p, "dan"), g + 1); fling(L, p, "pf", g + 1, 9, 90, 0.7);
  pose(L, p, "ryan", g, "oops"); hop(L, q(p, "ryan"), g + 0.2, 18, 2); pillIn(L, `#${p}-where`, g + 1.9);
  // 2. the card
  to(L, `#${p}-where`, "opacity: 0, duration: 0.2", T[1]); hop(L, `${q(p, "dan")}, #${p}-hug`, T[1], 20, 3); emote(L, q(p, "dan"), "sad", T[1] + 0.3, T[2]); pop(L, `#${p}-gift`, T[1] + 2.6);
  // 3. stop!
  pose(L, p, "chris", T[2], "point"); pop(L, `#${p}-stop`, T[2] + 0.1); from(L, `#${p}-stop`, "rotation: -8, transformOrigin: '50% 100%'", "rotation: 8, duration: 0.2, yoyo: true, repeat: 5", T[2] + 0.5); to(L, `#${p}-gift`, "opacity: 0, duration: 0.3", T[2] + 1); flaps(L, p, T[2] + 0.3, 3);
  // 4. Dan: the very same voice; 5. and the parrot says it in Dan's
  to(L, `#${p}-stop`, "opacity: 0, duration: 0.3", T[3]); fade(L, `#${p}-w1-g`, T[3], 1, 0.15); pulseWave(L, `${p}-w1`, 7, T[3], 2.8, t); hop(L, `${q(p, "dan")}, #${p}-hug`, T[3] + 0.2, 14, 3); pose(L, p, "chris", T[3], "think");
  fade(L, `#${p}-w2-g`, T[4], 1, 0.15); pulseWave(L, `${p}-w2`, 7, T[4], 2.8, t); flaps(L, p, T[4], 15);
  // 6. just the same!
  fade(L, `#${p}-eq`, T[5]); pillIn(L, `#${p}-same`, T[5] + 0.3); pose(L, p, "ryan", T[5], "approve"); hop(L, q(p, "ryan"), T[5] + 0.1, 32, 3); pose(L, p, "chris", T[5] + 0.3, "cheer"); hop(L, q(p, "chris"), T[5] + 0.4, 24, 2); [1, 2].forEach((i) => pulseWave(L, `${p}-w${i}`, 7, T[5] + 0.3, 3.4, t));
  // Then how the trick is done: her video, the AI, a voice for the trickster.
  to(L, `#${p}-same, #${p}-eq, #${p}-w1-g, #${p}-w2-g`, "opacity: 0, duration: 0.3", END); from(L, `#${p}-board`, "opacity: 1, y: -330", `y: 0, duration: 0.7, ease: "back.out(1.1)"`, END + 2.2); pose(L, p, "chris", END + 2.2, "point"); pose(L, p, "ryan", END + 4, "oops"); pose(L, p, "dan", END + 2.2, "clap");
  ["in", "out"].forEach((w) => set(L, `#${p}-${w}`, "opacity: 0", t.at));
  again(t, END + 3.2, 6.5, (at, k) => { to(L, `#${p}-in`, "opacity: 1, duration: 0.2", at); pulseWave(L, `${p}-in`, 5, at, 1.6, t); from(L, `#${p}-in`, "x: -28", `x: 32, duration: 1.5, ease: "none"`, at); to(L, `#${p}-in`, "opacity: 0, duration: 0.15", at + 1.5);
    from(L, `#${p}-ai`, "rotation: -4, transformOrigin: '50% 100%'", `rotation: 4, duration: 0.11, yoyo: true, repeat: 11`, at + 1.6); to(L, `#${p}-ai`, "rotation: 0, duration: 0.1", at + 3); from(L, `#${p}-ai-b`, `attr: { fill: "${PINK}" }`, `attr: { fill: "${GOLD}" }, duration: 0.15, yoyo: true, repeat: 7`, at + 1.6);
    to(L, `#${p}-out`, "opacity: 1, duration: 0.2", at + 3); pulseWave(L, `${p}-out`, 5, at + 3, 1.6, t); from(L, `#${p}-out`, "x: -28", `x: 40, duration: 1.5, ease: "none"`, at + 3); to(L, `#${p}-out`, "opacity: 0, duration: 0.15", at + 4.6); hop(L, `#${p}-tr`, at + 4.5, 16, 2); if (!k) pillIn(L, `#${p}-fake`, at + 4.6); }, 11);
  return { svg, lines: L.join("\n") };
}

// ---- Page 5: the three danger signs ---------------------------------------------------------------------------------------------------------
const head = (p, text, color, size = 62) => pill(p, `${p}-w`, 400, 74, text, color, size);
function rushCard(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${plain(p)}${clock(p, "ck", 530, 320, 150)}${runner(p, "dr", "dan", 190, 556, 1.16, { dur: 0.5 })}<path d="M36 560 H344" stroke="#d9cdb8" stroke-width="10" stroke-linecap="round"/>${cry(p, "a", 560, 530, "快啲！", PINK, 48)}${cry(p, "b", 560, 530, "冇時間喇！", RED, 44)}${ring(p, "r", 530, 320, RED, 9)}${head(p, "好急", RED)}`, 800, 600);
  drawOn(L, p, t); pillIn(L, `#${p}-w`, g); spin(L, p, "ck", 530, 320, t.at + 0.3, t, 1);
  loop(L, `#${p}-ck`, "scale: 1, transformOrigin: '50% 50%'", "scale: 1.05", g, t, 0.25);
  again(t, g + 0.5, 3, (at) => { pop(L, `#${p}-a`, at); to(L, `#${p}-a`, "opacity: 0, duration: 0.15", at + 1.35); pop(L, `#${p}-b`, at + 1.5); to(L, `#${p}-b`, "opacity: 0, duration: 0.15", at + 2.85); open(L, p, "r", at, 4); open(L, p, "r", at + 1.5, 4); }, 28);
  return { svg, lines: L.join("\n") };
}
function moneyCard(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${plain(p)}${callPhone(p, "ph", 590, 340, { s: 1.24, mask: true })}${piggy(p, "pig", 190, 530, 1.5)}${gift(p, "card", 210, 250, 1.15, false)}
    ${[0, 1, 2, 3].map((i) => coin(`${p}-c${i}`, 190, 420, 25)).join("")}${ring(p, "r", 590, 340, GOLD, 10)}${head(p, "要錢", "#c07a12")}`, 800, 600);
  drawOn(L, p, t); pillIn(L, `#${p}-w`, g); set(L, `#${p}-ph-m`, "opacity: 1", t.at);
  again(t, g + 0.3, 5, (at) => { say(L, p, "ph", at, 1.2, t); [0, 1, 2, 3].forEach((i) => { const s = at + 0.9 + i * 0.35; from(L, `#${p}-c${i}`, "opacity: 1, x: 0, y: 0, scale: 1, transformOrigin: '50% 50%'", `x: 400, duration: 0.9, ease: "none"`, s); to(L, `#${p}-c${i}`, `y: -190, duration: 0.45, ease: "power2.out"`, s); to(L, `#${p}-c${i}`, `y: -70, scale: 0.5, duration: 0.45, ease: "power2.in"`, s + 0.45); to(L, `#${p}-c${i}`, "opacity: 0, duration: 0.05", s + 0.9); open(L, p, "r", s + 0.85, 2.4, 0.4); from(L, `#${p}-pig`, "scaleX: 1, scaleY: 1, transformOrigin: '50% 100%'", "scaleX: 0.92, scaleY: 1.06, duration: 0.12, yoyo: true, repeat: 1", s); });
    from(L, `#${p}-card`, "x: 0, y: 0, scale: 1, opacity: 1, rotation: 0, transformOrigin: '50% 50%'", `x: 380, y: 80, scale: 0.1, rotation: 200, duration: 0.9, ease: "power2.in"`, at + 2.7); from(L, `#${p}-card`, "x: 0, y: -40, scale: 1, rotation: 0, opacity: 0", "opacity: 1, y: 0, duration: 0.4", at + 4.4); }, 17);
  return { svg, lines: L.join("\n") };
}
// The caller wants Dan alone behind a wall. The wall comes down: Mum and Uncle Tommy are there.
function secretCard(p, t) {
  const { L, g } = start(t);
  const wall = Array.from({ length: 7 }, (_, r) => Array.from({ length: 3 }, (_, c) => `<rect x="${388 + c * 56 - (r % 2) * 22}" y="${170 + r * 56}" width="52" height="52" rx="6" fill="${["#8d7fc4", "#7668b0", "#9f93d0"][(r + c) % 3]}"/>`).join("")).join("");
  const svg = shell(p, `${plain(p)}<path d="M20 562 H780" stroke="#d9cdb8" stroke-width="10" stroke-linecap="round"/>${who(p, "dan", 190, 560, 280, false, 3)}${lady(p, `${p}-mum`, 568, 366, 0.96, { full: true })}${who(p, "tommy", 690, 560, 300)}
    <g id="${p}-wall">${paper(p, wall)}</g>${cry(p, "sh", 190, 200, "唔好話俾人知！", "#54468c", 34)}${cry(p, "tell", 236, 200, "即刻話俾大人知！", GREEN, 34)}${bits(p, "ds", 440, 400, 14, { dust: true, size: 16, colors: ["#b9aee0", "#ffffff"] })}${head(p, "要保密", "#54468c")}`, 800, 600);
  drawOn(L, p, t); people(L, p, ["dan", "tommy"], t); pillIn(L, `#${p}-w`, g); set(L, `#${p}-mum, ${q(p, "tommy")}`, "opacity: 0.18", t.at);
  again(t, g + 0.4, 8, (at, k) => { if (k) { from(L, `#${p}-wall`, "opacity: 1, rotation: 0, y: -520", `y: 0, duration: 0.5, ease: "bounce.out"`, at - 0.5); to(L, `#${p}-tell`, "opacity: 0, duration: 0.2", at - 0.6); to(L, `#${p}-mum, ${q(p, "tommy")}`, "opacity: 0.18, duration: 0.3", at - 0.4); pose(L, p, "dan", at, "clap"); }
    pop(L, `#${p}-sh`, at); emote(L, q(p, "dan"), "sad", at + 0.5, at + 3); to(L, `#${p}-sh`, "opacity: 0, duration: 0.2", at + 3.2); shake(L, `#${p}-wall`, at + 2.8, 9); from(L, `#${p}-wall`, "rotation: 0, svgOrigin: '388 562'", `rotation: 88, opacity: 0, duration: 0.8, ease: "power2.in"`, at + 3.4); fling(L, p, "ds", at + 4, 14, 190, 1);
    to(L, `#${p}-mum, ${q(p, "tommy")}`, "opacity: 1, duration: 0.3", at + 3.6); pop(L, `#${p}-tell`, at + 4.2); pose(L, p, "dan", at + 4.2, "stretch"); hop(L, q(p, "dan"), at + 4.2, 30, 3); pose(L, p, "tommy", at + 4.2, "present"); emote(L, q(p, "dan"), "love", at + 4.5, at + 7); }, 10);
  return { svg, lines: L.join("\n") };
}

// ---- Page 6: stop, or all right? -------------------------------------------------------------------------------------------------------------
const forearm = (c) => `<path d="M0 30 V190" stroke="#ffffff" stroke-width="62" stroke-linecap="round"/><path d="M0 34 V190" stroke="${c}" stroke-width="50" stroke-linecap="round"/><path d="M0 26 V46" stroke="#1d4f52" stroke-width="52"/>${openHand}`;
function tryScene(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${room(p, "classroom")}${panel(p, 24, 28, 400, 464, "#ffe3e0")}${panel(p, 676, 28, 400, 464, "#e1f6e9")}
    <g transform="translate(224 268)"><g id="${p}-al"><g transform="translate(60 -62) rotate(40) scale(0.98)">${forearm("#c9c653")}</g></g><g id="${p}-ar"><g transform="translate(-60 -62) rotate(-40) scale(0.98)">${forearm("#c9c653")}</g></g></g>
    <style>@keyframes ${p}-l{0%,38%,100%{transform:translate(0px,0px)}60%,82%{transform:translate(64px,24px)}}@keyframes ${p}-r{0%,38%,100%{transform:translate(0px,0px)}60%,82%{transform:translate(-64px,24px)}}#${p}-al{animation:${p}-l 2.6s ease-in-out infinite}#${p}-ar{animation:${p}-r 2.6s ease-in-out infinite}@media (prefers-reduced-motion:reduce){#${p}-al,#${p}-ar{animation:none}}</style>
    ${who(p, "ryan", 876, 426, 292, false, 3)}
    ${pill(p, `${p}-l1`, 224, 84, "有危險", RED, 46)}${pill(p, `${p}-l2`, 876, 84, "冇問題", GREEN, 46)}${words(224, 474, 44, "嗌「停！」", RED)}${words(876, 474, 44, "舉手指公", GREEN)}
    ${who(p, "tommy", 550, 512, 330)}${ring(p, "r", 224, 250, RED, 9)}${tickMark(`${p}-y`, 1010, 160, 1.1)}${tickMark(`${p}-n`, 372, 150, 1.1, false)}`);
  drawOn(L, p, t); people(L, p, ["tommy", "ryan"], t); pillIn(L, `#${p}-l1`, t.at + 0.2); pillIn(L, `#${p}-l2`, t.at + 0.35); pop(L, `#${p}-n`, g); pop(L, `#${p}-y`, g + 0.2);
  again(t, g + 0.8, 2.6, (at, k) => { pose(L, p, "tommy", at, k % 2 ? "teach" : "present"); hop(L, q(p, "tommy"), at, 12, 1); open(L, p, "r", at + 0.1, 3.4); hop(L, q(p, "ryan"), at + 1.2, 14, 1); }, 32);
  return { svg, lines: L.join("\n") };
}

// ---- Page 7: how long a recording? -------------------------------------------------------------------------------------------------------------
// The three answers take turns on the tape; the right one stays when the player says so.
const options = (L, p, ids, t, g, step = 1.9) => { ids.forEach((id, i) => { if (i) set(L, `#${id}`, "opacity: 0", t.at); }); again(t, g + 1.4, step, (at, k) => { to(L, `#${ids[k % 3]}`, "opacity: 0, duration: 0.2", at - 0.2); from(L, `#${ids[(k + 1) % 3]}`, "opacity: 0, scale: 0.6, transformOrigin: '50% 50%'", `opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2)"`, at); }, 44); };
function recQuiz(p, t) {
  const { L, g } = start(t), ids = [0, 1, 2].map((i) => `${p}-o${i}`);
  const svg = shell(p, `${plain(p)}${aiBox(p, "ai", 560, 300, 1.55)}${paper(p, `<rect x="34" y="150" width="320" height="300" rx="28" fill="#ffffff"/>`)}
    <g id="${ids[0]}">${clock(p, "ck", 194, 270, 88)}${words(194, 424, 42, "成個鐘", INK)}</g>
    <g id="${ids[1]}">${paper(p, `<rect x="176" y="164" width="36" height="28" rx="6" fill="#8f9bb8"/><circle cx="194" cy="272" r="88" fill="#26306e"/>`)}<circle cx="194" cy="272" r="72" fill="#fff"/><path d="M194 272 V200 A72 72 0 0 1 216 203Z" fill="${GOLD}"/><path d="M194 284 L214 214" stroke="${RED}" stroke-width="7" stroke-linecap="round"/>${words(194, 424, 42, "幾秒", INK)}</g>
    <g id="${ids[2]}"><clipPath id="${p}-jc"><rect x="74" y="160" width="240" height="214" rx="14"/></clipPath><g clip-path="url(#${p}-jc)"><rect x="74" y="160" width="240" height="214" fill="#dff1ff"/>${face("jessica", 170, 178, 340)}</g><rect x="262" y="250" width="30" height="58" rx="15" fill="${INK}"/><path d="M252 290 Q277 334 302 290 M277 322 V350" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/>${words(194, 424, 42, "本人幫手", INK)}</g>
    ${wave(`${p}-in`, 404, 300, 4, 15, LILAC, 60)}${pill(p, `${p}-w`, 400, 74, "要幾多錄音？", PURPLE, 46)}<g id="${p}-qm">${words(560, 560, 110, "？", PINK)}</g>`, 800, 600);
  drawOn(L, p, t); pillIn(L, `#${p}-w`, t.at + 0.3); options(L, p, ids, t, g); spin(L, p, "ck", 194, 270, t.at, t, 3);
  loop(L, `#${p}-qm`, "rotation: -8, transformOrigin: '50% 50%'", "rotation: 8", g, t, 0.8); pulseWave(L, `${p}-in`, 4, g, t.leave, t);
  again(t, g + 1.5, 1.9, (at) => from(L, `#${p}-ai`, "rotation: -3, transformOrigin: '50% 100%'", "rotation: 3, duration: 0.12, yoyo: true, repeat: 5", at), 44);
  return { svg, lines: L.join("\n"), choices: { 要錄成個鐘: ids[0], 幾秒都可能夠: ids[1], 一定要本人幫手錄: ids[2] } };
}

// ---- Page 8: hang up, and call her own number ----------------------------------------------------------------------------------------------------
function backScene(p, t) {
  const { L, g } = start(t);
  const T = beats([16, 9, 10, 26, 19, 10]).map((s) => s + g), END = T[5] + 10 * 0.22 + 1.6, FX = 620, FY = 232;
  const svg = shell(p, `${room(p, "park")}
    ${who(p, "chris", 130, 510, 240)}${who(p, "dan", 350, 512, 262, false, 3)}${piggy(p, "pig", 486, 504, 0.84)}${bobo(p, 238, 486, 0.72)}
    ${ringing(p, "ri", FX, FY, 122, 160)}${talks(p, CALLER, callPhone(p, "ph", FX, FY, { mask: true }))}
    ${halt(p, "stop", 140, 172, 1)}<g id="${p}-x" opacity="0"><circle cx="${FX}" cy="${FY}" r="92" fill="${RED}" stroke="#fff" stroke-width="10"/><g transform="translate(${FX} ${FY + 8}) rotate(135) scale(1.5)"><path d="M-38 -12 Q-38 -30 -24 -26 L-14 -20 Q-8 -16 -14 -8 Q-10 6 4 12 Q12 6 16 12 L22 22 Q26 36 8 36 Q-34 24 -38 -12Z" fill="#fff"/></g></g>
    ${cry(p, "cut", FX, 410, "收線！", RED, 46)}${book(p, "bk", 572, 184, 1.1, true)}
    <g id="${p}-win" opacity="0">${frame(p, "wf", 716, 48, 350, 384, "#ffeccb", `<rect x="716" y="48" width="350" height="384" fill="#ffe2b8"/><rect x="748" y="74" width="120" height="96" rx="8" fill="#9fdcff"/><path d="M748 146 Q790 118 868 150 V170 H748Z" fill="#9bd18a"/><path d="M808 74 V170 M748 122 H868" stroke="#fff" stroke-width="7"/>${lady(p, `${p}-gran`, 980, 246, 1.1, { hair: "#d7d3dd", top: "#8a6bd1", glasses: true })}${who(p, "jessica", 832, 470, 300)}<rect x="716" y="366" width="350" height="80" fill="#b98049"/>${cake(p, `${p}-ck`, 962, 376, 0.95)}`)}${wallet(p, `${p}-wal`, 870, 330, 1.05)}</g>
    ${cry(p, "gr", 891, 466, "外婆屋企", "#c07a12", 30)}${cry(p, "safe", 486, 372, "一蚊都冇少！", GREEN, 32)}${paper(p, tick(`${p}-ok`, 1050, 62, 1.3))}${bits(p, "sp", 890, 230, 18, { size: 14 })}${bits(p, "cn", 486, 450, 12, { size: 12 })}
    <g id="${p}-sad" opacity="0">${paper(p, `<rect x="524" y="42" width="170" height="220" rx="22" fill="#3b3163"/>`)}${trickster(p, "tr", 609, 250, 0.98)}<path d="M536 54 L682 250 M682 54 L536 250" stroke="${RED}" stroke-width="13" stroke-linecap="round" opacity="0.9"/></g>`);
  drawOn(L, p, t); people(L, p, ["chris", "dan", "jessica"], t);
  // 1. the fake again; 2. Chris: hang up!
  to(L, `#${p}-ri`, "opacity: 0, duration: 0.2", g); say(L, p, "ph", g, 3, t); emote(L, q(p, "dan"), "sad", g + 0.4, T[1] + 0.5);
  pose(L, p, "chris", T[1], "point"); hop(L, q(p, "chris"), T[1], 26, 2); pop(L, `#${p}-stop`, T[1] + 0.1); from(L, `#${p}-stop`, "rotation: -8, transformOrigin: '50% 100%'", "rotation: 8, duration: 0.18, yoyo: true, repeat: 5", T[1] + 0.5); flaps(L, p, T[1] + 0.2, 7);
  // 3. click
  pop(L, `#${p}-x`, T[2] - 0.1, 1.7); pillIn(L, `#${p}-cut`, T[2] + 0.2); shake(L, `#${p}-ph`, T[2], 9); to(L, `#${p}-stop`, "opacity: 0, duration: 0.3", T[2] + 0.5);
  to(L, `#${p}-ph-o, #${p}-x`, `y: 520, rotation: 24, transformOrigin: "50% 50%", duration: 0.8, ease: "power2.in"`, T[2] + 1.5); to(L, `#${p}-ph-o, #${p}-x`, "opacity: 0, duration: 0.05", T[2] + 2.25); to(L, `#${p}-cut`, "opacity: 0, duration: 0.2", T[3]);
  // 4. the address book
  from(L, `#${p}-bk`, "opacity: 0, y: 260, rotation: 12, transformOrigin: '50% 50%'", `opacity: 1, y: 0, rotation: 0, duration: 0.7, ease: "back.out(1.4)"`, T[3] + 0.5); from(L, `#${p}-bk-hl`, "opacity: 0", "opacity: 1, duration: 0.25, yoyo: true, repeat: 4", T[3] + 2.4); pose(L, p, "dan", T[3] + 2, "clap"); hop(L, q(p, "dan"), T[3] + 2.4, 14, 2);
  // 5. Grandma's: cake
  from(L, `#${p}-win`, "opacity: 0, scale: 0.2, transformOrigin: '0% 50%'", `opacity: 1, scale: 1, duration: 0.6, ease: "back.out(1.3)"`, T[4] - 0.5); pillIn(L, `#${p}-gr`, T[4] + 0.6); pose(L, p, "jessica", T[4], "show"); hop(L, q(p, "jessica"), T[4] + 0.2, 16, 4); loop(L, `#${p}-ck`, "rotation: -3, transformOrigin: '50% 100%'", "rotation: 3", T[4], t, 0.5);
  // 6. and the purse?
  pose(L, p, "dan", T[5], "clap"); emote(L, q(p, "dan"), "wow", T[5], T[5] + 2.2); hop(L, q(p, "dan"), T[5], 34, 2); pose(L, p, "chris", T[5], "cheer"); hop(L, q(p, "chris"), T[5] + 0.4, 26, 2);
  // It is in her bag. The trickster has nothing; the bank is full.
  pop(L, `#${p}-wal`, END, 0.2); pop(L, `#${p}-ok`, END + 0.5); fling(L, p, "sp", END + 0.4, 18, 250, 1.1);
  to(L, `#${p}-bk`, "opacity: 0, duration: 0.3", END + 4); pop(L, `#${p}-sad`, END + 4.4, 0.4); caught(L, p, "tr", END + 5.4); shake(L, `#${p}-tr`, END + 5.4, 11);
  pillIn(L, `#${p}-safe`, END + 9); hop(L, `#${p}-pig`, END + 9, 40, 3); fling(L, p, "cn", END + 9.1, 12, 130); pose(L, p, "dan", END + 9, "stretch"); hop(L, q(p, "dan"), END + 9.1, 34, 3); flaps(L, p, END + 9.2, 11);
  again(t, END + 12.5, 4, (at, k) => { hop(L, `#${p}-pig`, at, 22, 2); hop(L, q(p, k % 2 ? "jessica" : "chris"), at + 0.6, 18, 2); flaps(L, p, at + 1.2, 5); loop(L, `#${p}-wal`, "rotation: -6, transformOrigin: '50% 50%'", "rotation: 6", at, { leave: at + 2 }, 0.3); }, 14);
  return { svg, lines: L.join("\n") };
}

// ---- Page 9: stop, check, ask --------------------------------------------------------------------------------------------------------------------
function stopCard(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${plain(p)}${callPhone(p, "ph", 250, 350, { s: 1.3, mask: true })}<g id="${p}-btn">${paper(p, `<circle cx="250" cy="486" r="40" fill="${RED}"/>`)}<g transform="translate(250 490) rotate(135) scale(0.72)"><path d="M-38 -12 Q-38 -30 -24 -26 L-14 -20 Q-8 -16 -14 -8 Q-10 6 4 12 Q12 6 16 12 L22 22 Q26 36 8 36 Q-34 24 -38 -12Z" fill="#fff"/></g></g>${ring(p, "r", 250, 486, RED, 9)}
    ${halt(p, "hand", 590, 350, 2.1, false)}${cry(p, "off", 250, 200, "收線！", RED, 46)}${bits(p, "sp", 590, 350, 14, { size: 15 })}${head(p, "停", RED, 72)}`, 800, 600);
  drawOn(L, p, t); pillIn(L, `#${p}-w`, g);
  again(t, g + 0.3, 4.5, (at) => { from(L, `#${p}-hand`, "x: 130, scale: 0.8, transformOrigin: '50% 50%'", `x: 0, scale: 1, duration: 0.45, ease: "back.out(2)"`, at); fling(L, p, "sp", at + 0.3, 14, 190); say(L, p, "ph", at, 1, t); from(L, `#${p}-btn`, "scale: 1, transformOrigin: '50% 50%'", "scale: 0.78, duration: 0.15, yoyo: true, repeat: 1", at + 1.4); open(L, p, "r", at + 1.5, 3); to(L, `#${p}-ph-o`, "opacity: 0.35, duration: 0.2", at + 1.6); pop(L, `#${p}-off`, at + 1.7); to(L, `#${p}-off`, "opacity: 0, duration: 0.2", at + 4.1); to(L, `#${p}-ph-o`, "opacity: 1, duration: 0.2", at + 4.2); }, 19);
  return { svg, lines: L.join("\n") };
}
function checkCard(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${plain(p)}${book(p, "bk", 200, 350, 1.42)}<path id="${p}-ln" d="M376 350 Q430 300 470 350" stroke="${GREEN}" stroke-width="12" fill="none" stroke-dasharray="3 22" stroke-linecap="round" opacity="0"/>
    ${paper(p, `<rect x="486" y="146" width="280" height="420" rx="36" fill="#3a3f58"/><rect x="506" y="170" width="240" height="368" rx="18" fill="#ffeccb"/>`)}<clipPath id="${p}-gl"><rect x="506" y="170" width="240" height="368" rx="18"/></clipPath><g clip-path="url(#${p}-gl)"><g id="${p}-in" opacity="0">${who(p, "jessica", 626, 590, 370)}</g></g><g id="${p}-dot">${[0, 1, 2].map((i) => `<circle id="${p}-d${i}" cx="${576 + i * 50}" cy="356" r="17" fill="${GREEN}"/>${css(p, `d${i}`, "from{transform:translateY(0px)}to{transform:translateY(-22px)}", 0.45, { dir: "alternate", ease: "ease-in-out", delay: i * 0.15 })}`).join("")}</g>${tickMark(`${p}-ok`, 744, 176, 1.35)}${bits(p, "sp", 626, 340, 14, { size: 14 })}${head(p, "查", GREEN, 72)}`, 800, 600);
  drawOn(L, p, t); people(L, p, ["jessica"], t); pillIn(L, `#${p}-w`, g);
  again(t, g + 0.3, 6, (at) => { from(L, `#${p}-bk-hl`, "opacity: 0", "opacity: 1, duration: 0.25, yoyo: true, repeat: 2", at); fade(L, `#${p}-ln`, at + 1); to(L, `#${p}-dot`, "opacity: 0, duration: 0.2", at + 2.3); to(L, `#${p}-in`, "opacity: 1, duration: 0.3", at + 2.3); pose(L, p, "jessica", at + 2.3, "show"); hop(L, q(p, "jessica"), at + 2.4, 20, 3); pop(L, `#${p}-ok`, at + 2.7); fling(L, p, "sp", at + 2.7, 14, 210); to(L, `#${p}-in, #${p}-ok, #${p}-ln, #${p}-bk-hl`, "opacity: 0, duration: 0.25", at + 5.5); to(L, `#${p}-dot`, "opacity: 1, duration: 0.2", at + 5.7); }, 14);
  return { svg, lines: L.join("\n") };
}
function askCard(p, t) {
  const { L, g } = start(t);
  const svg = shell(p, `${plain(p)}<path d="M20 562 H780" stroke="#d9cdb8" stroke-width="10" stroke-linecap="round"/>${who(p, "dan", 170, 560, 290, false, 3)}${lady(p, `${p}-mum`, 430, 366, 0.96, { full: true })}${who(p, "tommy", 660, 560, 340)}
    ${b(p, "a", 70, 150, 290, 190, "有個古怪電話！", 32)}${b(p, "c", 410, 130, 300, 620, "等我同你睇下！", 32, "#E3F7F1")}${bits(p, "sp", 400, 300, 14, { size: 14 })}${head(p, "問", BLUE, 72)}`, 800, 600);
  drawOn(L, p, t); people(L, p, ["dan", "tommy"], t); pillIn(L, `#${p}-w`, g);
  again(t, g + 0.3, 7, (at) => { pop(L, `#${p}-a`, at); hop(L, q(p, "dan"), at, 16, 2); loop(L, `#${p}-mum`, "rotation: -3, transformOrigin: '50% 100%'", "rotation: 3", at, { leave: at + 3 }, 0.4); pop(L, `#${p}-c`, at + 1.9); pose(L, p, "tommy", at + 1.9, "teach"); hop(L, q(p, "tommy"), at + 1.9, 16, 1); pose(L, p, "dan", at + 3.2, "stretch"); emote(L, q(p, "dan"), "love", at + 3.2, at + 6.2); hop(L, q(p, "dan"), at + 3.2, 30, 2); fling(L, p, "sp", at + 3.2, 14, 230); to(L, `#${p}-a, #${p}-c`, "opacity: 0, duration: 0.3", at + 6.3); pose(L, p, "dan", at + 6.3, "clap"); pose(L, p, "tommy", at + 6.3, "present"); }, 12);
  return { svg, lines: L.join("\n") };
}

// ---- Page 10: what is best? ------------------------------------------------------------------------------------------------------------------------
function doQuiz(p, t) {
  const { L, g } = start(t), ids = [0, 1, 2].map((i) => `${p}-o${i}`);
  const handset = (x, y, s, turn, c) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"><path d="M-38 -12 Q-38 -30 -24 -26 L-14 -20 Q-8 -16 -14 -8 Q-10 6 4 12 Q12 6 16 12 L22 22 Q26 36 8 36 Q-34 24 -38 -12Z" fill="${c}"/></g>`;
  const svg = shell(p, `${plain(p)}${callPhone(p, "ph", 190, 350, { s: 1.16 })}${ringing(p, "ri", 190, 350, 140, 190)}${paper(p, `<rect x="410" y="160" width="350" height="370" rx="28" fill="#ffffff"/>`)}
    <g id="${ids[0]}"><g transform="translate(585 290)">${gift(p, "g0", 0, 0, 1.15, false)}</g>${paper(p, `<path d="M470 410 H700 M660 376 L704 410 L660 444" stroke="${BLUE}" stroke-width="16" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)}${words(585, 504, 40, "即刻買", INK)}</g>
    <g id="${ids[1]}"><circle cx="510" cy="310" r="56" fill="#8f9bb8"/>${handset(512, 318, 1, 135, "#fff")}<path d="M578 310 H612 M600 296 L616 310 L600 324" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="674" cy="310" r="56" fill="${BLUE}"/>${handset(676, 312, 1, 0, "#fff")}${words(585, 436, 38, "收線，", INK)}${words(585, 492, 38, "打返去", INK)}</g>
    <g id="${ids[2]}">${paper(p, `<path d="M450 200 H720 Q736 200 736 216 V300 Q736 316 720 316 H560 L520 350 V316 H450 Q434 316 434 300 V216 Q434 200 450 200Z" fill="#FFF0C9"/>`)}${words(585, 274, 46, "係咪真㗎？", INK)}<g transform="translate(600 410)">${gift(p, "g2", 0, 0, 0.72, false)}</g>${words(585, 504, 40, "先讀號碼", INK)}</g>
    ${pill(p, `${p}-w`, 400, 74, "最好點做？", PURPLE, 46)}`, 800, 600);
  drawOn(L, p, t); pillIn(L, `#${p}-w`, t.at + 0.3); options(L, p, ids, t, g, 2); again(t, g, 3, (at) => say(L, p, "ph", at, 1.4, t), 28);
  return { svg, lines: L.join("\n"), choices: { "即刻買，幫朋友要快": ids[0], "收線，打返朋友本人": ids[1], "問佢係咪真，先讀號碼": ids[2] } };
}

// ---- Page 11: the fake calls again, next to the real one ----------------------------------------------------------------------------------------------
function endScene(p, t) {
  const { L, g } = start(t);
  const T = beats([22, 7, 13, 14, 11, 11]).map((s) => s + g), END = T[5] + 11 * 0.22 + 1.6, PX = 550, PY = 208, TEAM = ["chris", "dan", "jessica", "ryan"];
  const svg = shell(p, `${room(p, "classroom")}
    ${ringing(p, "ri", PX, PY, 128, 170)}${talks(p, CALLER, callPhone(p, "ph", PX, PY, { s: 1.04, mask: true }))}
    ${who(p, "chris", 140, 512, 230)}${who(p, "dan", 345, 514, 258, false, 3)}${who(p, "jessica", 770, 512, 244)}${who(p, "ryan", 965, 514, 238)}
    ${paper(p, `<path d="M424 424 H676 L692 446 H408Z" fill="#b98049"/><path d="M440 446 V520 M660 446 V520" stroke="#9a6a38" stroke-width="18"/>`)}${cake(p, `${p}-ck`, 550, 424, 0.92)}
    ${b(p, "here", 640, 130, 240, 780, "我喺度喎！", 36, "#FFE6F0")}<g id="${p}-code" opacity="0">${paper(p, `<path d="M230 96 H430 Q452 96 452 118 V190 Q452 212 430 212 H372 L350 240 L342 212 H230 Q208 212 208 190 V118 Q208 96 230 96Z" fill="#fffaf1"/>`)}${words(372, 172, 42, "暗號？", PURPLE)}</g><g id="${p}-lk" opacity="0">${paper(p, lockIcon(`${p}-lock`, 262, 156, 0.9))}</g>
    ${cry(p, "bye", PX, 372, "嘟！嘟！嘟！", "#54468c", 34)}${bits(p, "ds", PX, PY, 16, { size: 15 })}${ring(p, "r", PX, PY, GOLD, 11)}
    <g id="${p}-med" opacity="0"><g transform="translate(345 396)">${paper(p, `<path d="M-18 -60 L0 -22 L18 -60Z" fill="${BLUE}"/><circle r="36" fill="${GOLD}"/><circle r="26" fill="#fff6cf"/>`)}${magnifierMini()}</g></g>
    ${[["停", RED, 330], ["查", GREEN, 550], ["問", BLUE, 770]].map(([c, col, x], i) => `<g id="${p}-k${i}" opacity="0">${paper(p, `<circle cx="${x}" cy="148" r="86" fill="${col}"/>`)}${words(x, 188, 112, c, "#ffffff")}</g>`).join("")}<g id="${p}-bird">${bobo(p, 1036, 226, 1)}</g><!--rain-->`);
  drawOn(L, p, t); people(L, p, TEAM, t); set(L, `#${p}-lock`, "opacity: 1", t.at); loop(L, `#${p}-ck`, "rotation: -2, transformOrigin: '50% 100%'", "rotation: 2", t.at, t, 0.9); loop(L, `#${p}-bird`, "y: 0", "y: -14", t.at, t, 0.5);
  // 1. "I'm Jessica!"  2. But she is here.
  to(L, `#${p}-ri`, "opacity: 0, duration: 0.2", g); say(L, p, "ph", g, 4.2, t); TEAM.forEach((w, i) => hop(L, q(p, w), g + 0.3 + i * 0.1, 14, 1)); pose(L, p, "ryan", g + 0.4, "oops"); pose(L, p, "chris", g + 0.4, "look");
  pose(L, p, "jessica", T[1], "think"); emote(L, q(p, "jessica"), "wow", T[1], T[3]); hop(L, q(p, "jessica"), T[1], 42, 2); pop(L, `#${p}-here`, T[1] + 0.3); flaps(L, p, T[1], 9);
  // 3. Dan keeps calm: the secret word?
  to(L, `#${p}-here`, "opacity: 0, duration: 0.3", T[2] + 0.2); hop(L, q(p, "dan"), T[2], 18, 2); pop(L, `#${p}-code`, T[2] + 0.8); pop(L, `#${p}-lk`, T[2] + 1.1); pose(L, p, "chris", T[2], "point");
  // 4. er... and the mask shows
  say(L, p, "ph", T[3], 1.6, t); to(L, `#${p}-ph-m`, "opacity: 1, duration: 0.25", T[3] + 1); shake(L, `#${p}-ph`, T[3] + 1, 19); pillIn(L, `#${p}-bye`, T[3] + 1.5);
  to(L, `#${p}-ph-o`, `scale: 0.02, rotation: 300, transformOrigin: "50% 50%", duration: 0.7, ease: "power2.in"`, T[4] - 0.5); to(L, `#${p}-ph-o`, "opacity: 0, duration: 0.05", T[4] + 0.2); open(L, p, "r", T[4] + 0.15, 4); fling(L, p, "ds", T[4] + 0.15, 16, 240, 1.1);
  // 5. Ryan laughs; 6. well done, Dan
  to(L, `#${p}-bye, #${p}-code, #${p}-lk`, "opacity: 0, duration: 0.3", T[4] + 0.6); pose(L, p, "ryan", T[4], "approve"); hop(L, q(p, "ryan"), T[4], 30, 4); pose(L, p, "jessica", T[4] + 0.2, "show"); hop(L, q(p, "jessica"), T[4] + 0.4, 24, 2);
  pose(L, p, "chris", T[5], "cheer"); hop(L, q(p, "chris"), T[5], 30, 3); from(L, `#${p}-med`, "opacity: 0, y: -300", `opacity: 1, y: 0, duration: 0.7, ease: "bounce.out"`, T[5] + 0.4); pose(L, p, "dan", T[5] + 0.6, "stretch"); hop(L, `${q(p, "dan")}, #${p}-med`, T[5] + 1.1, 36, 3); emote(L, q(p, "dan"), "love", T[5] + 1);
  const rain = confetti(p, L, T[5] + 0.8, 34);
  // Then the three steps, and 波波 says them too.
  [0, 1, 2].forEach((i) => pop(L, `#${p}-k${i}`, END + i * 0.6, 0.2)); to(L, `#${p}-bird`, `x: -60, duration: 0.6`, END);
  again(t, END + 2.6, 3.4, (at, k) => { [0, 1, 2].forEach((i) => from(L, `#${p}-k${i}`, "scale: 1, transformOrigin: '50% 50%'", "scale: 1.22, duration: 0.22, yoyo: true, repeat: 1", at + i * 0.6)); flaps(L, p, at, 11); hop(L, q(p, TEAM[k % 4]), at + 0.6, 22, 2); }, 18);
  return { svg: svg.replace("<!--rain-->", rain), lines: L.join("\n") };
}
function magnifierMini() { return `<circle cx="-4" cy="-4" r="11" fill="#9fdcff" stroke="${INK}" stroke-width="4"/><path d="M5 5 L15 15" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`; }

// ---- Page 12: a secret word ------------------------------------------------------------------------------------------------------------------------------
function codeScene(p, t) {
  const { L, g } = start(t), I = [[190, 130, "🍉"], [330, 76, "🦖"], [770, 76, "🎸"], [910, 130, "🌙"]];
  const svg = shell(p, `${room(p, "home")}${lady(p, `${p}-mum`, 300, 312, 1, { full: true })}${who(p, "dan", 800, 512, 270, false, 3)}
    <g id="${p}-box">${paper(p, `<path d="M500 250 V190 Q500 132 550 132 Q600 132 600 190 V250" stroke="#8f9bb8" stroke-width="22" fill="none"/><rect x="448" y="238" width="204" height="176" rx="28" fill="${GOLD}"/>`)}<circle cx="550" cy="310" r="22" fill="${INK}"/><path d="M550 316 V360" stroke="${INK}" stroke-width="16" stroke-linecap="round"/></g>
    ${I.map(([x, y], i) => `<g id="${p}-q${i}">${paper(p, `<circle cx="${x}" cy="${y}" r="50" fill="${[PINK, BLUE, GREEN, PURPLE][i]}"/>`)}${words(x, y + 24, 66, "？", "#ffffff")}</g>`).join("")}${b(p, "sh", 660, 176, 130, 770, "殊！", 38)}${bits(p, "sp", 550, 300, 16, { size: 14 })}${ring(p, "r", 550, 310, "#ffffff", 9)}`);
  drawOn(L, p, t); people(L, p, ["dan"], t); I.forEach((_, i) => loop(L, `#${p}-q${i}`, "y: 0, rotation: -6, transformOrigin: '50% 50%'", "y: -16, rotation: 8", t.at + i * 0.25, t, 0.9 + i * 0.1)); loop(L, `#${p}-mum`, "rotation: -2, transformOrigin: '50% 100%'", "rotation: 2", t.at, t, 1);
  again(t, g, 7, (at) => { I.forEach(([x, y], i) => { const s = at + 0.5 + i * 0.5; from(L, `#${p}-q${i}`, "x: 0, scale: 1, opacity: 1", `x: ${550 - x}, scale: 0.2, opacity: 0, duration: 0.6, ease: "power2.in"`, s); from(L, `#${p}-q${i}`, "x: 0, scale: 0.2, opacity: 0", `scale: 1, opacity: 1, duration: 0.4, ease: "back.out(2)"`, at + 5.4 + i * 0.15); }); shake(L, `#${p}-box`, at + 2.8, 9); open(L, p, "r", at + 2.9, 4); fling(L, p, "sp", at + 2.9, 16, 230); pop(L, `#${p}-sh`, at + 3.2); to(L, `#${p}-sh`, "opacity: 0, duration: 0.2", at + 5.2); hop(L, q(p, "dan"), at + 3.2, 20, 2); }, 12);
  return { svg, lines: L.join("\n") };
}

// ---- Icons for the opening tiles and the closing rows ---------------------------------------------------------------------------------------------------------
const ringIcon = iconOf((p) => `<rect x="84" y="20" width="72" height="140" rx="15" fill="#3a3f58" stroke="#fff" stroke-width="5"/><rect x="92" y="34" width="56" height="106" rx="6" fill="#EFE4FF"/><g id="${p}-r"><path d="M62 62 q-14 28 0 56 M178 62 q14 28 0 56" stroke="${GOLD}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M40 48 q-20 42 0 84 M200 48 q20 42 0 84" stroke="${PINK}" stroke-width="9" fill="none" stroke-linecap="round"/></g>${wave(`${p}-w`, 120, 86, 4, 12, LILAC, 44)}`, (L, p, at, _, t) => { loop(L, `#${p}-r`, "opacity: 1", "opacity: 0.15", at, t, 0.35); pulseWave(L, `${p}-w`, 4, at, t.leave, t); });
const boboIcon = iconOf((p) => `<path d="M40 158 H200" stroke="#8a5a34" stroke-width="11" stroke-linecap="round"/><g transform="translate(112 150) scale(1.12)">${parrot(p)}</g>`, (L, p, at, _, t) => again(t, at, 2, (s) => flaps(L, p, s, 5), 44));
const handIcon = iconOf((p) => `<circle cx="120" cy="92" r="78" fill="${RED}"/><g id="${p}-r"><g transform="translate(114 92) scale(1.08)">${openHand}</g></g>`, (L, p, at, _, t) => loop(L, `#${p}-r`, "rotation: -9, transformOrigin: '50% 100%'", "rotation: 9", at, t, 0.5));
const lockIc = iconOf((p) => `<g id="${p}-r"><path d="M88 84 V58 Q88 22 120 22 Q152 22 152 58 V84" stroke="#8f9bb8" stroke-width="15" fill="none"/><rect x="62" y="78" width="116" height="86" rx="18" fill="${GOLD}" stroke="#fff" stroke-width="5"/><circle cx="120" cy="112" r="12" fill="${INK}"/><path d="M120 114 V138" stroke="${INK}" stroke-width="9" stroke-linecap="round"/></g>`, (L, p, at, _, t) => loop(L, `#${p}-r`, "rotation: -6, transformOrigin: '50% 50%'", "rotation: 6", at, t, 0.7));

export const AI_SCAM_1_SCENES = {
  "scam1-hello": helloScene, "scam1-call": callScene, "scam1-p-card": pCard, "scam1-p-call": pCall, "scam1-p-ask": pAsk, "scam1-bobo": boboScene,
  "scam1-t-rush": rushCard, "scam1-t-money": moneyCard, "scam1-t-secret": secretCard, "scam1-try": tryScene, "scam1-q-rec": recQuiz, "scam1-back": backScene,
  "scam1-s-stop": stopCard, "scam1-s-check": checkCard, "scam1-s-ask": askCard, "scam1-q-do": doQuiz, "scam1-end": endScene, "scam1-a-code": codeScene,
  "icon-scam1-ring": ringIcon, "icon-scam1-bobo": boboIcon, "icon-scam1-hand": handIcon, "icon-scam1-lock": lockIc,
};
