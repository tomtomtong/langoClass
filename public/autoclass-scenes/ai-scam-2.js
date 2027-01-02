import { KIT, iconOf } from "./hanzi-kai.js";
import { words, beats, bits, ring, frame } from "./hanzi-p1-props.js";
import { runner } from "./runner.js";
import { who, PURPLE, BLUE, PINK, GREEN, GOLD, b, css, track, puff, panel, talks, tickMark } from "./run-trivia-props.js";
import { RED, stage, card, ask, g, at, txt, X, line2, medal, discs, handOf, fakeTommy, jabber, melt, film, pointer, trickster, caught, halt, coin, lady, bobo, cry, openHand, clock } from "./ai-scam-props.js";
// AI 呃人偵探隊, lesson 2: 「Uncle Tommy 派錢？」 (lessons/ai-scam-story-2-deepfake.json) as an animated story. Ryan is the lead, on the
// sports ground. The man in the film speaks in Uncle Tommy's own voice.
//   scam2-hello   the squad warms up                     scam2-q-flaw   which is not a slip?
//   scam2-video   the tablet: Uncle Tommy gives away money?    scam2-real   the real one has two empty pockets
//   scam2-p-login, scam2-p-ask, scam2-p-look   the votes   scam2-s-stop, scam2-s-check, scam2-s-ask   the three steps
//   scam2-clues   four slips under the magnifying glass   scam2-q-do    what is best?
//   scam2-t-mouth, scam2-t-eye, scam2-t-hand, scam2-t-edge   the slips, close up   scam2-end   the relay cup, and chocolate coins
//   scam2-try     play the film: mouth, eyes, hand       scam2-a-flaws  name two
const { INK, r2, room, paper, page, magnifier, face, confetti, pill } = KIT;
const FILM = "片中人", UT = "Uncle Tommy";
const loupe = (p, key, x, y, s = 1, hidden = true) => g(p, key, at(x, y, s, `<path d="M44 44 L96 96" stroke="#8a5a34" stroke-width="24" stroke-linecap="round"/><circle r="62" fill="#e8f6ff" fill-opacity="0.28" stroke="${GOLD}" stroke-width="13"/><path d="M-36 -22 Q-26 -42 -6 -44" stroke="#ffffff" stroke-width="7" fill="none" stroke-linecap="round"/>`), hidden);
const cup = (p, key, x, y, s = 1, hidden = true) => g(p, key, at(x, y, s, paper(p, `<path d="M-44 -96 H44 Q46 -36 8 -26 V-10 H26 V2 H-26 V-10 H-8 V-26 Q-46 -36 -44 -96Z" fill="${GOLD}"/><path d="M-44 -84 Q-74 -82 -66 -56 Q-58 -40 -34 -46 M44 -84 Q74 -82 66 -56 Q58 -40 34 -46" stroke="${GOLD}" stroke-width="9" fill="none"/>`) + words(0, -52, 34, "1", "#b77a12")), hidden);
const shoe = (p, key, x, y, s = 1) => g(p, key, at(x, y, s, `${paper(p, `<path d="M-70 -46 Q-44 -34 -30 -52 L-8 -40 Q14 -18 62 -14 Q76 -8 74 10 H-72 Q-78 -20 -70 -46Z" fill="#8a4a2b"/><path d="M-74 8 H76 V22 H-74Z" fill="#f4efe6"/>`)}<circle cx="50" cy="-2" r="12" fill="#f0a05f" stroke="${INK}" stroke-width="3" stroke-dasharray="5 4"/><path d="M-24 -42 L-10 -52 M-10 -34 L4 -44" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>`));
const badge = (p, key, x, y, n, c = RED) => g(p, key, `<circle cx="${x}" cy="${y}" r="24" fill="${c}" stroke="#fff" stroke-width="5"/>${words(x, y + 11, 30, n, "#ffffff")}`, true);
const phoneForm = (p, x, y, s) => at(x, y, s, `${paper(p, `<rect x="-90" y="-160" width="180" height="320" rx="26" fill="#3a3f58"/><rect x="-76" y="-138" width="152" height="270" rx="12" fill="#ffffff"/>`)}${words(0, -92, 30, "登入", INK)}<rect x="-62" y="-66" width="124" height="44" rx="10" fill="#eef1f8"/>${words(0, -36, 22, "我個名", "#8f9bb8")}<rect x="-62" y="-6" width="124" height="44" rx="10" fill="#eef1f8"/><rect x="-50" y="68" width="100" height="42" rx="21" fill="${RED}"/>${words(0, 97, 24, "登入", "#ffffff")}`);

const hello = stage((p) => `${track(p)}<g id="${p}-sign">${paper(p, `<path d="M330 -10 V44 M770 -10 V44" stroke="#8a5a34" stroke-width="7"/><path d="M262 36 L838 28 L850 74 L836 122 L264 126 L250 80Z" fill="${PURPLE}"/>`)}${words(550, 98, 52, "AI 呃人偵探隊", "#ffffff")}</g>
  ${runner(p, "rr", "ryan", 210, 478, 0.98, { dur: 0.52 })}${who(p, "dan", 430, 505, 236, false, 2)}${who(p, "jessica", 660, 505, 218)}${who(p, "chris", 880, 505, 214)}
  <g id="${p}-ball">${paper(p, `<circle cx="770" cy="300" r="34" fill="#f5923e"/>`)}<path d="M770 266 V334 M736 300 H804 M748 274 Q770 300 748 326 M792 274 Q770 300 792 326" stroke="#8a4a1c" stroke-width="4" fill="none"/></g>${bobo(p, 1028, 330, 0.9)}${b(p, "say", 90, 156, 290, 210, "我最鍾意跑步！", 32)}${puff(p, "pf", 180, 486)}${bits(p, "sp", 550, 80, 16, { size: 13 })}`,
(m) => {
  m.sway("sign", m.t.at, 1, 1.3); m.every(m.t.at, 1, (a) => m.stars("pf", a, 5, 80, 0.7), 40);
  m.every(m.g, 8, (a) => { m.stars("sp", a, 16, 300, 1.1); m.pop("say", a + 0.6); m.off("say", a + 5);
    [0, 1, 2].forEach((k) => { m.to("ball", `y: -120, duration: 0.45, ease: "power2.out"`, a + 1 + k * 1.8); m.to("ball", `y: 60, duration: 0.45, ease: "power2.in"`, a + 1.45 + k * 1.8); m.to("ball", `y: 0, duration: 0.3, ease: "power2.out"`, a + 1.9 + k * 1.8); m.hop(k % 2 ? "chris" : "jessica", a + 0.9 + k * 1.8, 26, 1); });
    m.pose("chris", a + 1, "cheer"); m.pose("jessica", a + 2.6, "show"); m.hop("dan", a + 2, 30, 3); m.flaps(a + 3, 9); m.pose("chris", a + 7, "look"); m.pose("jessica", a + 7, "ready"); }, 10);
});

// ---- Page 2 ----
const video = stage((p) => `${track(p)}${talks(p, FILM, film(p, "tb", 610, 66, 430, 300, fakeTommy(p, "ft", 82, 6, 400)))}
  <g id="${p}-rn">${runner(p, "rr", "ryan", 240, 490, 1.02, { dur: 0.5 })}</g>${g(p, "rs", who(p, "ryan", 400, 508, 262, false, 2), true)}${g(p, "dd", who(p, "dan", 190, 508, 250, false, 3), true)}
  ${g(p, "hole", `${shoe(p, "sh", 330, 110, 1.05)}<path d="M378 108 m-26 0 a26 26 0 1 0 52 0 a26 26 0 1 0 -52 0" fill="none" stroke="${RED}" stroke-width="6" stroke-dasharray="9 7"/>`)}
  ${Array.from({ length: 9 }, (_, i) => coin(`${p}-co${i}`, 824, 180, 21)).join("")}${cry(p, "ten", 824, 410, "頭十個，$1000！", PINK, 36)}${b(p, "ask", 70, 122, 250, 180, "問下本人先？", 32)}
  ${g(p, "pw", `${paper(p, `<rect x="660" y="390" width="330" height="86" rx="20" fill="#ffffff"/>`)}${words(736, 444, 32, "密碼", INK)}${[0, 1, 2, 3].map((i) => `<circle id="${p}-d${i}" cx="${806 + i * 42}" cy="433" r="12" fill="${INK}"/>`).join("")}`, true)}
  ${g(p, "fin", at(640, 392, 1, pointer()), true)}${ring(p, "r", 825, 322, GOLD, 9)}`,
(m) => {
  const T = m.turnTimes = beats([25, 17, 17, 14, 18, 14]).map((s) => s + m.g), { L, p } = m;
  m.set("tb", "opacity: 0", m.t.at); m.sway("hole", m.t.at + 0.5, 2, 0.7);
  // ding: the tablet drops in; Ryan stops running
  m.from("tb", "opacity: 1, y: -380, rotation: 4, transformOrigin: '50% 50%'", `y: 0, rotation: 0, duration: 0.7, ease: "back.out(1.2)"`, m.g - 0.6); m.off("hole", m.g - 0.6); m.loop("tb-b", "scale: 1, transformOrigin: '50% 50%'", "scale: 1.1", m.g, 0.4);
  m.off("rn", m.g, 0.15); m.on("rs", m.g, 0.15); jabber(L, p, "ft", m.g, 5.4); m.feel("ryan", "wow", m.g + 0.5, T[1] + 1);
  // the coins fly
  Array.from({ length: 9 }, (_, i) => { const a = T[0] + 3.6 + i * 0.22; m.from(`co${i}`, "opacity: 1, x: 0, y: 0, scale: 0.4", `x: ${-420 + i * 92}, y: ${-90 - (i % 3) * 40}, scale: 1, duration: 0.7, ease: "power2.out"`, a); m.to(`co${i}`, `y: 420, duration: 0.9, ease: "power2.in"`, a + 0.7); m.off(`co${i}`, a + 1.5, 0.1); });
  m.pose("ryan", T[1], "approve"); m.hop("rs", T[1], 46, 3);
  jabber(L, p, "ft", T[2], 3.8); m.pill("ten", T[2] + 0.3);
  m.from("dd", "opacity: 1, x: -260", `x: 0, duration: 0.5, ease: "back.out(1.4)"`, T[3] - 0.3); m.pop("ask", T[3] + 0.5);
  m.off("ask", T[4]); m.pose("ryan", T[4], "rush"); m.hop("rs", T[4], 30, 2); m.to("rs", `x: 90, duration: 0.5, ease: "power2.out"`, T[4] + 1); m.feel("dan", "sad", T[4] + 0.6);
  // name and password; the finger creeps to the button
  jabber(L, p, "ft", T[5], 3.2); m.off("ten", T[5] - 0.2); m.pop("pw", T[5] + 0.3); [0, 1, 2, 3].forEach((i) => m.pop(`d${i}`, T[5] + 1 + i * 0.4)); m.pose("ryan", T[5] + 0.5, "rush");
  const E = T[5] + 3.8; m.from("fin", "opacity: 1, x: 0, y: 0", `x: 190, y: -62, duration: 3, ease: "power1.inOut"`, E); m.ring("r", E + 2.8, 3); m.to("fin", `x: 158, y: -46, duration: 0.3`, E + 3.1); m.loop("fin", "rotation: -4, transformOrigin: '0% 100%'", "rotation: 4", E + 3.5, 0.18);
  m.every(E + 4, 2.4, (a) => { m.ring("r", a, 3); m.jolt("d0", a, 5, 20); }, 12);
});

// ---- Page 3: the votes ----
const pLogin = stage((p) => `${page(p)}${phoneForm(p, 300, 262, 1.25)}<g>${[0, 1, 2, 3, 4].map((i) => `<circle id="${p}-d${i}" cx="${246 + i * 27}" cy="284" r="10" fill="${INK}"/>`).join("")}</g>${trickster(p, "tr", 830, 500, 1.9)}${paper(p, `<path d="M604 372 H720 V468 H604Z" fill="#8a5a34"/>`)}${words(662, 434, 44, "帳戶", GOLD)}${cry(p, "gone", 620, 96, "密碼俾人攞走！", RED, 42)}`,
(m) => { m.sway("tr", m.t.at, 3, 0.7); m.every(m.g, 6.4, (a, k) => { [0, 1, 2, 3, 4].forEach((i) => { const s = a + 0.4 + i * 0.4; m.to(`d${i}`, `x: ${390 - i * 27}, duration: 1, ease: "power1.inOut"`, s); m.to(`d${i}`, `y: -150, duration: 0.5, ease: "power2.out"`, s); m.to(`d${i}`, `y: 110, duration: 0.5, ease: "power2.in"`, s + 0.5); m.off(`d${i}`, s + 1, 0.08); m.set(`d${i}`, "x: 0, y: 0", a + 5.8); m.on(`d${i}`, a + 5.9 + i * 0.05); }); m.hop("tr", a + 3, 24, 3); if (!k) m.pill("gone", a + 3); }, 14); });
const pAsk = stage((p) => `${room(p, "corridor")}<g id="${p}-rn">${runner(p, "rr", "ryan", 250, 500, 1.05, { dur: 0.5 })}</g>${g(p, "rs", who(p, "ryan", 430, 508, 262, false, 3), true)}${who(p, "tommy", 820, 512, 330, false, 1)}${b(p, "q", 300, 96, 330, 430, "係咪你派錢呀？", 36)}${b(p, "n", 640, 60, 250, 820, "梗係唔係！", 38, "#E3F7F1")}${bits(p, "sp", 820, 260, 14, { size: 14 })}${puff(p, "pf", 200, 500)}`,
(m) => m.every(m.g, 7.5, (a, k) => { if (k) { m.off("rs q n", a - 0.4); m.on("rn", a - 0.2); } m.from("rn", "x: -380", `x: 190, duration: 1.3, ease: "power1.out"`, a - 0.2); m.stars("pf", a, 6, 90); m.off("rn", a + 1.1, 0.1); m.on("rs", a + 1.1, 0.1); m.pop("q", a + 1.4); m.hop("rs", a + 1.4, 20, 2); m.pose("tommy", a + 2.8, "teach"); m.pop("n", a + 2.9); m.hop("tommy", a + 2.9, 20, 2); m.stars("sp", a + 3); m.pose("tommy", a + 5.5, "present"); }, 12));
const pLook = stage((p) => `${page(p)}${film(p, "tb", 300, 50, 560, 390, fakeTommy(p, "ft", 96, 4, 560), "")}${loupe(p, "lp", 430, 260, 1.25, false)}${[["a", 572, 268, "1"], ["b", 700, 130, "2"], ["c", 800, 150, "3"]].map(([k, x, y, n]) => badge(p, k, x, y, n)).join("")}${who(p, "chris", 140, 505, 236, false, 1)}${cry(p, "but", 580, 480, "搵唔到，都要問本人！", GREEN, 38)}`,
(m) => m.every(m.g, 7, (a, k) => { jabber(m.L, m.p, "ft", a, 5); m.to("lp", "x: 190, y: 6, duration: 0.7", a + 0.3); m.pop("a", a + 1); m.to("lp", "x: 200, y: -50, duration: 0.6", a + 1.8); m.pop("b", a + 2.4); m.to("lp", "x: 330, y: -60, duration: 0.6", a + 3.1); m.pop("c", a + 3.7); m.pose("chris", a + 3.8, "cheer"); m.hop("chris", a + 3.8, 20, 2); if (!k) m.pill("but", a + 4.6); m.to("lp", "x: 0, y: 0, duration: 0.6", a + 5.6); m.off("a b c", a + 6.3); m.pose("chris", a + 6.3, "look"); }, 12));

// ---- Page 4 ----
const clues = stage((p, m) => `${track(p)}${film(p, "tb", 330, 22, 480, 340, fakeTommy(p, "ft", 84, 4, 480), "")}<g id="${p}-big" opacity="0">${paper(p, `<rect x="330" y="26" width="480" height="336" rx="30" fill="#fffaf1"/>`)}${[1, 2, 3, 4, 5, 6].map((n, i) => badge(p, `n${i}`, 392 + i * 71, 104, String(n), i === 5 ? RED : BLUE)).join("")}${at(570, 258, 1.75, handOf(6))}</g>
  ${who(p, "ryan", 210, 508, 250, false, 0)}${who(p, "chris", 880, 508, 240, false, 2)}${who(p, "jessica", 1010, 508, 232, false, 2)}${who(p, "dan", 90, 508, 232, false, 3)}${loupe(p, "lp", 860, 300, 1.05, false)}${halt(p, "stop", 880, 190, 0.9)}
  ${badge(p, "cl1", 556, 236, "1")}${badge(p, "cl2", 536, 156, "2")}${badge(p, "cl4", 680, 112, "4")}${cry(p, "fake", 570, 196, "假片！", RED, 76)}${ring(p, "r", 570, 196, RED, 11)}${bits(p, "sp", 570, 196, 18, { size: 15 })}
  <g id="${p}-board" opacity="0">${paper(p, `<rect x="60" y="12" width="980" height="292" rx="26" fill="#fffaf1"/>`)}${frame(p, "f1", 100, 52, 90, 116, "#dff1ff", face("tommy", 145, 56, 300))}${frame(p, "f2", 212, 52, 90, 116, "#ffe6d6", face("tommyWave", 248, 52, 290))}${frame(p, "f3", 156, 176, 90, 100, "#e4f6e0", face("tommyFinger", 196, 180, 280))}
    <g id="${p}-ai">${at(540, 176, 1.05, `${paper(p, `<path d="M0 -70 V-98" stroke="#8f9bb8" stroke-width="8"/><rect x="-92" y="-72" width="184" height="146" rx="34" fill="#cdbdf3"/><rect x="-70" y="-50" width="140" height="62" rx="24" fill="#3b3163"/>`)}<circle cx="0" cy="-104" r="12" fill="${PINK}" stroke="#fff" stroke-width="4"/><circle cx="-30" cy="-19" r="13" fill="#7ff0e0"/><circle cx="30" cy="-19" r="13" fill="#7ff0e0"/>${words(0, 54, 40, "AI", "#6E3A9E")}`)}</g>
    <path d="M330 170 H398 M384 152 L404 170 L384 188 M680 170 H748 M734 152 L754 170 L734 188" stroke="${BLUE}" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${g(p, "out", film(p, "ta", 790, 46, 226, 190, fakeTommy(p, "f9", 38, 8, 250), ""))}${words(902, 282, 32, "假嘅我", RED)}</g>`,
(m) => {
  const T = m.turnTimes = beats([15, 24, 14, 11, 19, 11]).map((s) => s + m.g), { L, p } = m; jabber(L, p, "ft", m.t.at, T[2] - m.t.at);
  m.pose("chris", m.g, "point"); m.pop("stop", m.g + 0.1); m.jolt("stop", m.g + 0.5, 5, 9); m.pose("ryan", m.g + 0.3, "oops"); m.hop("ryan", m.g + 0.2, 34, 1); m.hop("chris", m.g, 22, 2);
  m.off("stop", T[1]); m.pose("ryan", T[1] + 0.3, "think"); m.hop("ryan", T[1] + 0.3, 14, 3);
  // the mouth goes on though the voice has stopped
  m.to("lp", "x: -250, y: -100, duration: 0.7", T[2]); jabber(L, p, "ft", T[2], 3.4); m.pop("cl1", T[2] + 1.4); m.ring("r", T[2] + 1.4, 2); m.pose("dan", T[2] + 1, "listen"); m.feel("dan", "wow", T[2] + 1.2, T[3] + 1);
  m.to("lp", "x: -252, y: -146, duration: 0.6", T[3]); m.loop("ft-ey", "scale: 1, transformOrigin: '50% 50%'", "scale: 1.18", T[3] + 0.3, 0.3, T[3] + 2.6); m.pop("cl2", T[3] + 0.8); m.pose("jessica", T[3], "listen"); m.hop("jessica", T[3], 20, 2);
  // one, two, three, four, five, six
  m.to("lp", "x: -150, y: -140, duration: 0.5", T[4] - 0.4); m.pop("big", T[4] + 0.1, 0.3); m.off("lp cl1 cl2", T[4]); [0, 1, 2, 3, 4, 5].forEach((i) => m.pop(`n${i}`, T[4] + 0.3 + i * 0.44)); m.pose("ryan", T[4] + 2.9, "oops"); m.hop("ryan", T[4] + 2.9, 50, 2); m.feel("ryan", "wow", T[4] + 2.9, T[5] + 2); m.jolt("n5", T[4] + 3, 7, 16);
  m.off("big", T[5]); m.on("cl1 cl2", T[5] + 0.3); m.pop("cl4", T[5] + 0.8); melt(L, p, "ft", T[5] + 0.2, 9); m.pose("jessica", T[5], "think"); m.hop("jessica", T[5], 18, 2);
  const E = T[5] + 3; m.pop("fake", E, 1.8); m.stars("sp", E + 0.1, 18, 300, 1.1); m.shake("tb", E, 11); m.pose("chris", E, "cheer"); m.hop("chris dan", E, 26, 2);
  // how the trick is made: pictures, the AI, a false me
  m.off("fake cl1 cl2 cl4 tb", E + 3.2); m.from("board", "opacity: 1, y: -340", `y: 0, duration: 0.7, ease: "back.out(1.1)"`, E + 3.3); m.pose("chris", E + 3.5, "point"); m.pose("ryan", E + 3.5, "oops");
  m.every(E + 4.2, 5, (a) => { m.jolt("ai", a + 0.6, 15, 4); m.still("ai", a + 1.9); m.from("out", "opacity: 0, x: -200, scale: 0.3, transformOrigin: '50% 50%'", `opacity: 1, x: 0, scale: 1, duration: 0.5, ease: "back.out(1.5)"`, a + 2); jabber(L, p, "f9", a + 2.5, 2); m.hop("jessica", a + 2, 16, 1); }, 14);
});

// ---- Page 5: the slips, close up ----
const mouth = card("嘴形", RED, (p) => `${film(p, "tb", 150, 130, 500, 400, fakeTommy(p, "ft", -263, -190, 1260, { fingers: 0 }), "")}<g id="${p}-v">${[0, 1, 2, 3, 4].map((i) => `<rect id="${p}-v${i}" x="${60 + i * 16}" y="300" width="9" height="60" rx="4" fill="${PURPLE}"/>`).join("")}</g>${g(p, "mute", `<circle cx="96" cy="330" r="48" fill="#ffffff"/>${X(96, 330, 22, 12)}`, true)}${cry(p, "a", 400, 556, "把聲停咗，個嘴仲郁！", RED, 40)}`,
(m) => m.every(m.g, 5, (a) => { m.off("mute", a); m.on("v", a); jabber(m.L, m.p, "ft", a, 4.6); m.wave("v", 5, a, 1.8); m.off("v", a + 2); m.pop("mute", a + 2); m.pill("a", a + 2.3); m.off("a", a + 4.6); }, 20));
const eye = card("眼", BLUE, (p) => `${panel(p, 40, 130, 346, 340, "#ffe3e0")}${panel(p, 414, 130, 346, 340, "#e1f6e9")}${words(213, 522, 36, "AI：唔眨眼", RED)}${words(587, 522, 36, "真人：會眨眼", GREEN)}
  ${[[213, "a"], [587, "b"]].map(([x, k]) => `<g id="${p}-${k}">${[-78, 78].map((dx) => `<ellipse cx="${x + dx}" cy="300" rx="64" ry="70" fill="#fff" stroke="${INK}" stroke-width="7"/><circle cx="${x + dx}" cy="304" r="32" fill="${k === "a" ? "#4d6b34" : "#5b3a24"}"/><circle cx="${x + dx}" cy="304" r="15" fill="${INK}"/><circle cx="${x + dx - 10}" cy="292" r="8" fill="#fff"/>`).join("")}</g>`).join("")}
  ${g(p, "sh", [-78, 78].map((dx) => `<ellipse cx="${587 + dx}" cy="300" rx="68" ry="74" fill="#f7d3b5"/><path d="M${587 + dx - 58} 312 Q${587 + dx} 356 ${587 + dx + 58} 312" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round"/>`).join(""), true)}${clock(p, "ck", 400, 180, 48)}`,
(m) => { m.spin("ck", 400, 180, m.t.at, 3); m.loop("a", "scale: 1, transformOrigin: '50% 50%'", "scale: 1.05", m.t.at, 0.9); m.every(m.g, 2.4, (a, k) => { m.set("sh", "opacity: 1", a); m.set("sh", "opacity: 0", a + 0.18); if (k % 2) { m.set("sh", "opacity: 1", a + 0.34); m.set("sh", "opacity: 0", a + 0.5); } }, 36); });
const hand = card("手指", PINK, (p) => `${panel(p, 40, 130, 346, 380, "#ffe3e0")}${panel(p, 414, 130, 346, 380, "#e1f6e9")}<g id="${p}-h6">${at(213, 340, 2.3, handOf(6))}</g><g id="${p}-h5">${at(587, 340, 2.3, handOf(5))}</g>${[6, 5].map((n, j) => Array.from({ length: n }, (_, i) => { const a = ((-66 + (132 * i) / (n - 1)) * Math.PI) / 180, d = (i === 0 || i === n - 1 ? 78 : 92) * 2.15; return badge(p, `${j ? "b" : "a"}${i}`, r2((j ? 587 : 213) + Math.sin(a) * d * 0.72), r2(380 - Math.cos(a) * d), String(i + 1), j ? GREEN : i === 5 ? RED : BLUE); }).join("")).join("")}${tickMark(`${p}-y`, 724, 480, 1.2)}${tickMark(`${p}-n`, 350, 480, 1.2, false)}`,
(m) => m.every(m.g, 6.5, (a) => { m.sway("h6 h5", a, 3, 0.6); [0, 1, 2, 3, 4, 5].forEach((i) => { m.pop(`a${i}`, a + 0.3 + i * 0.35); if (i < 5) m.pop(`b${i}`, a + 0.3 + i * 0.35); }); m.pop("y", a + 2.1); m.jolt("a5", a + 2.5, 7, 16); m.pop("n", a + 2.6); m.off("a0 a1 a2 a3 a4 a5 b0 b1 b2 b3 b4 y n", a + 6); }, 14));
const edge = card("邊位", PURPLE, (p) => `${film(p, "tb", 120, 130, 560, 400, fakeTommy(p, "ft", -125, -128, 1190, { fingers: 0 }), "")}${g(p, "wv", `<path d="M590 200 Q630 230 590 260 T590 320 T590 380" stroke="#7ff0e0" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M620 210 Q660 240 620 270 T620 330 T620 390" stroke="${PINK}" stroke-width="9" fill="none" stroke-linecap="round"/>`, true)}${loupe(p, "lp", 622, 330, 1.3, false)}${cry(p, "a", 400, 556, "耳仔郁下就變形！", RED, 40)}`,
(m) => m.every(m.g, 4.5, (a, k) => { m.from("lp", "x: -210, y: 30", "x: 0, y: 0, duration: 0.7", a); melt(m.L, m.p, "ft", a + 0.8, 9); m.loop("wv", "opacity: 0", "opacity: 1", a + 0.8, 0.16, a + 3.2); if (!k) m.pill("a", a + 1.2); m.to("lp", "x: -210, y: 30, duration: 0.6", a + 3.8); }, 20));

// ---- Page 6: play the false film ----
const tryIt = stage((p) => `${track(p)}${[["1", "郁嘴", 150, "#ffe3e0"], ["2", "瞪眼", 416, "#dff1ff"], ["3", "郁耳仔", 682, "#fff0c9"], ["4", "手掃面", 948, "#e1f6e9"]].map(([n, w, x, c], i) => `<g id="${p}-co${i}">${panel(p, x - 118, 24, 236, 232, c)}<circle cx="${x - 88}" cy="54" r="23" fill="${PURPLE}"/>${words(x - 88, 65, 30, n, "#ffffff")}${words(x + 14, 240, 36, w, INK)}</g>`).join("")}
  <g fill="#f7d3b5" stroke="#c9805f" stroke-width="4">${[150, 416, 682, 948].map((x) => `<circle cx="${x + 6}" cy="130" r="62"/>`).join("")}</g><g fill="${INK}">${[150, 682, 948].map((x) => `<circle cx="${x - 16}" cy="118" r="7"/><circle cx="${x + 28}" cy="118" r="7"/>`).join("")}</g>
  <ellipse id="${p}-mo" cx="156" cy="156" rx="20" ry="15" fill="#8a2030"/><g id="${p}-ey"><circle cx="400" cy="120" r="22" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="444" cy="120" r="22" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="400" cy="120" r="8" fill="${INK}"/><circle cx="444" cy="120" r="8" fill="${INK}"/></g><path d="M410 160 H434 M672 156 Q688 170 704 156 M938 156 Q954 170 970 156" stroke="#8a2030" stroke-width="6" stroke-linecap="round" fill="none"/>
  <g id="${p}-e1"><ellipse cx="624" cy="130" rx="14" ry="22" fill="#f7d3b5" stroke="#c9805f" stroke-width="4"/></g><g id="${p}-e2"><ellipse cx="752" cy="130" rx="14" ry="22" fill="#f7d3b5" stroke="#c9805f" stroke-width="4"/></g><g id="${p}-hd">${at(954, 130, 0.9, openHand)}</g>${css(p, "mo", "from{transform:scaleY(1)}to{transform:scaleY(.2)}", 0.16, { dir: "alternate", origin: "50% 50%" })}${css(p, "ey", "from{transform:scale(1)}to{transform:scale(1.14)}", 0.7, { dir: "alternate", ease: "ease-in-out", origin: "50% 50%" })}${css(p, "e1", "from{transform:rotate(-9deg)}to{transform:rotate(9deg)}", 0.3, { dir: "alternate", origin: "100% 50%" })}${css(p, "e2", "from{transform:rotate(9deg)}to{transform:rotate(-9deg)}", 0.3, { dir: "alternate", origin: "0% 50%" })}${css(p, "hd", "from{transform:translate(-62px,0px)}to{transform:translate(62px,0px)}", 1.1, { dir: "alternate", ease: "ease-in-out" })}
  ${who(p, "tommy", 550, 514, 250)}${who(p, "ryan", 320, 510, 212, false, 3)}${who(p, "jessica", 770, 510, 206, false, 3)}${bobo(p, 940, 480, 0.9)}${cry(p, "me", 550, 284, "我係真人！", GREEN, 46)}`,
(m) => { m.every(m.g, 3, (a, k) => { m.pose("tommy", a, k % 2 ? "teach" : "present"); m.hop("tommy", a, 14, 1); m.hop(k % 2 ? "ryan" : "jessica", a + 0.8, 18, 2); m.flaps(a + 1.4, 5); }, 30); m.pill("me", m.g + 8); });

// ---- Page 7 ----
const qFlaw = ask("邊樣唔係破綻？", ["嘴形同把聲對唔上", "隻手有六隻手指", "片入面嘅人着咗外套"], (p) => `${film(p, "tb", 24, 180, 360, 300, fakeTommy(p, "ft", 34, 2, 440), "")}${g(p, "qm", words(204, 560, 90, "？", PINK))}`, [
  (p) => `<ellipse cx="587" cy="290" rx="74" ry="46" fill="#8a2030"/><path d="M530 306 Q587 350 644 306 Q587 292 530 306Z" fill="#f08a90"/><path d="M470 210 Q528 190 587 232 Q646 190 704 210 Q690 262 587 256 Q484 262 470 210Z" fill="#c9c5bd"/>${line2("嘴形對唔上")}`,
  (p) => `${at(587, 300, 1.9, handOf(6))}${line2("六隻手指")}`,
  (p) => `${at(587, 292, 1.05, paper(p, `<path d="M-50 -104 L-116 -64 L-92 20 L-70 8 V112 H70 V8 L92 20 L116 -64 L50 -104 Q0 -74 -50 -104Z" fill="#26306e"/><path d="M-22 -88 L0 20 L22 -88Z" fill="#ffffff"/><path d="M-40 -98 L-10 30 L0 112 M40 -98 L10 30 L0 112" stroke="${PINK}" stroke-width="13" fill="none"/>`))}${line2("着咗外套")}`],
(m) => { m.sway("qm", m.g, 9, 0.8); m.every(m.g, 3, (a) => jabber(m.L, m.p, "ft", a, 2), 28); });

// ---- Page 8: the real one ----
const real = stage((p) => `${room(p, "classroom")}${talks(p, UT, who(p, "tommy", 560, 514, 350, false, 1))}
  ${[[-1, 520], [1, 594]].map(([d, x], i) => g(p, `pk${i}`, `${paper(p, `<path d="M${x} 398 Q${x + d * 54} 396 ${x + d * 56} 436 Q${x + d * 40} 462 ${x + d * 10} 438Z" fill="#fff6e6"/>`)}<circle cx="${x + d * 36}" cy="432" r="10" fill="#8a7a66"/>`, true)).join("")}${Array.from({ length: 4 }, (_, i) => coin(`${p}-c${i}`, 790 + i * 34, 300 - (i % 2) * 8, 16, false)).join("")}
  ${paper(p, `<path d="M762 340 V500 M932 340 V500" stroke="#70461f" stroke-width="16"/><path d="M748 322 H946 L956 342 H738Z" fill="#8a5a34"/>`)}${who(p, "ryan", 130, 510, 250, false, 2)}${who(p, "dan", 285, 512, 240, false, 3)}${who(p, "jessica", 838, 512, 234, false, 2)}${who(p, "chris", 995, 512, 234, false, 0)}
  ${g(p, "tab", film(p, "tb", 150, 60, 210, 170, fakeTommy(p, "ft", 32, 4, 236), ""))}${g(p, "web", `${paper(p, `<rect x="690" y="36" width="300" height="196" rx="20" fill="#ffffff"/><path d="M690 36 H990 V86 H690Z" fill="${GREEN}"/>`)}${words(840, 72, 28, "學校網頁", "#ffffff")}${words(840, 138, 32, "旅行日、試卷", INK)}${words(840, 194, 32, "冇話派錢！", RED)}`, true)}
  ${cry(p, "no", 560, 130, "一個銀都冇！", "#c07a12", 42)}${g(p, "x", X(255, 145, 76, 24), true)}${cry(p, "rep", 255, 264, "舉報！", RED, 44)}${b(p, "pine", 640, 60, 240, 690, "我個菠蘿包……", 28)}${bits(p, "sp", 255, 150, 18, { size: 14 })}${bits(p, "ds", 560, 430, 9, { dust: true, size: 12, colors: ["#d9cdb8", "#ffffff"] })}
  ${g(p, "all", `${paper(p, `<rect x="70" y="10" width="960" height="166" rx="26" fill="#fffaf1"/>`)}${[0, 1, 2, 3, 4, 5].map((i) => `<g id="${p}-m${i}">${at(160 + i * 156, 96, 0.58, `${paper(p, `<rect x="-90" y="-112" width="180" height="224" rx="22" fill="#3a3f58"/><rect x="-78" y="-98" width="156" height="196" rx="10" fill="${["#ffe3e0", "#dff1ff", "#fff0c9", "#e1f6e9", "#efe4ff", "#ffe6f0"][i]}"/>`)}${words(0, -10, 62, "唔好", RED)}${words(0, 62, 62, "撳！", RED)}`)}</g>`).join("")}`, true)}`,
(m) => {
  const T = m.turnTimes = beats([22, 15, 11, 17, 13, 11]).map((s) => s + m.g), { L, p } = m;
  m.every(m.t.at + 0.3, 1.6, (a) => [0, 1, 2, 3].forEach((i) => m.hop(`c${i}`, a + i * 0.25, 16, 1)), 5); m.pop("pine", m.t.at + 0.5); m.off("pine", m.g);
  m.hop("ryan", m.g, 24, 2); jabber(L, p, "ft", m.g, 4); m.feel("tommy", "q", m.g + 1, T[1]);
  m.pose("tommy", T[1], "teach"); m.pop("pk0", T[1] + 1.4); m.pop("pk1", T[1] + 1.8); m.stars("ds", T[1] + 1.8, 9, 110); m.pill("no", T[1] + 2); m.hop("tommy", T[1] + 1.4, 20, 2); m.pose("jessica", T[1] + 2, "show"); m.sway("pk0 pk1", T[1] + 2.3, 6, 0.5);
  m.off("no", T[2]); m.pose("dan", T[2], "shrug"); m.feel("dan", "q", T[2] + 0.2, T[3]); m.to("tab", `x: 30, y: 14, scale: 1.2, transformOrigin: "50% 50%", duration: 0.5, ease: "back.out(1.4)"`, T[2] + 0.5);
  m.pose("tommy", T[3], "present"); m.feel("tommy", "wow", T[3], T[3] + 2.2); m.hop("tommy", T[3], 30, 2); melt(L, p, "ft", T[3] + 1, 9); m.to("tab", `x: 0, y: 0, scale: 1, duration: 0.5`, T[3] + 3.4); m.pose("ryan", T[3] + 2.6, "oops");
  m.pose("jessica", T[4], "ready"); m.pop("web", T[4] + 0.3); m.hop("jessica", T[4], 18, 2);
  m.pose("chris", T[5], "point"); m.hop("chris", T[5], 24, 2); m.pop("x", T[5] + 1, 1.8); m.shake("tab", T[5] + 1, 9); m.pill("rep", T[5] + 1.4); m.stars("sp", T[5] + 1.1, 18, 190);
  const E = T[5] + 4; m.off("web x rep tab", E); m.from("all", "opacity: 1, y: -290", `y: 0, duration: 0.7, ease: "back.out(1.1)"`, E + 0.4); [0, 1, 2, 3, 4, 5].forEach((i) => m.pop(`m${i}`, E + 1 + i * 0.3)); m.feel("ryan", "sad", E + 3); m.pose("dan", E + 5, "stretch"); m.pose("ryan", E + 7, "approve"); m.hop("dan ryan chris", E + 7, 28, 2);
  m.every(E + 9, 3.2, (a, k) => { m.jolt(`m${k % 6}`, a, 7, 6); m.hop(["jessica", "dan", "chris"][k % 3], a + 0.5, 18, 2); m.hop("tommy", a + 1.5, 12, 1); }, 14);
});

// ---- Page 9: the steps ----
const sStop = card("停", RED, (p) => `${film(p, "tb", 60, 150, 380, 380, fakeTommy(p, "ft", 40, 2, 470))}${halt(p, "hand", 600, 350, 2, false)}${g(p, "x", X(250, 478, 52, 18), true)}${bits(p, "sp", 600, 350, 14, { size: 15 })}`,
(m) => { m.loop("tb-b", "scale: 1, transformOrigin: '50% 50%'", "scale: 1.08", m.t.at, 0.4); m.every(m.g + 0.3, 4.2, (a) => { m.from("hand", "x: 130, scale: 0.8, transformOrigin: '50% 50%'", `x: 0, scale: 1, duration: 0.45, ease: "back.out(2)"`, a); m.stars("sp", a + 0.3, 14, 190); m.pop("x", a + 1.2, 1.8); m.shake("tb", a + 1.2, 7); m.off("x", a + 3.7); }, 20); }, 72);
const sCheck = card("查", GREEN, (p) => `${film(p, "tb", 40, 170, 330, 300, fakeTommy(p, "ft", 32, 2, 420), "")}${loupe(p, "lp", 150, 320, 1.2, false)}${paper(p, `<rect x="424" y="150" width="336" height="380" rx="24" fill="#ffffff"/><path d="M424 150 H760 V220 H424Z" fill="${GREEN}"/>`)}${words(592, 198, 34, "官方網頁", "#ffffff")}${[0, 1, 2].map((i) => `<rect x="456" y="${252 + i * 58}" width="${[270, 220, 250][i]}" height="26" rx="13" fill="#dfe6ee"/>`).join("")}${g(p, "no", `${words(592, 480, 44, "冇派錢！", RED)}`, true)}${tickMark(`${p}-ok`, 746, 160, 1.3)}`,
(m) => m.every(m.g + 0.3, 5.6, (a) => { jabber(m.L, m.p, "ft", a, 2.4); m.to("lp", "x: 30, y: 30, duration: 0.5", a); m.to("lp", "x: 130, y: -70, duration: 0.5", a + 1.1); m.to("lp", "x: 410, y: 0, duration: 0.7", a + 2.1); m.pop("no", a + 2.9); m.pop("ok", a + 3.3); m.off("no ok", a + 5); m.to("lp", "x: 0, y: 0, duration: 0.5", a + 5); }, 15), 72);
const sAsk = card("問", BLUE, (p) => `<path d="M20 562 H780" stroke="#d9cdb8" stroke-width="10" stroke-linecap="round"/>${who(p, "ryan", 170, 560, 290, false, 0)}${lady(p, `${p}-mum`, 420, 366, 0.96, { full: true })}${who(p, "tommy", 650, 560, 340)}${b(p, "a", 60, 150, 300, 190, "係咪你派錢？", 34)}${b(p, "c", 440, 130, 300, 640, "唔係我呀！", 36, "#E3F7F1")}${bits(p, "sp", 400, 300, 14, { size: 14 })}`,
(m) => m.every(m.g + 0.3, 6.5, (a) => { m.pop("a", a); m.hop("ryan", a, 16, 2); m.sway("mum", a, 2, 0.5); m.pop("c", a + 1.9); m.pose("tommy", a + 1.9, "teach"); m.hop("tommy", a + 1.9, 16, 1); m.pose("ryan", a + 3.2, "approve"); m.hop("ryan", a + 3.2, 28, 2); m.stars("sp", a + 3.2, 14, 230); m.off("a c", a + 5.8); m.pose("ryan", a + 5.8, "boast"); m.pose("tommy", a + 5.8, "present"); }, 13), 72);

// ---- Page 10 ----
const qDo = ask("最好點做？", ["即刻登入，搶頭十名", "唔撳，去問本人", "轉發俾全班一齊攞"], (p) => `${film(p, "tb", 24, 170, 360, 340, fakeTommy(p, "ft", 30, 2, 440), "撳掣攞獎")}`, [
  (p) => `${at(587, 300, 0.78, phoneForm(p, 0, 0, 1))}${line2("即刻登入")}`,
  (p) => `<clipPath id="${p}-tc"><rect x="440" y="170" width="294" height="262" rx="18"/></clipPath><g clip-path="url(#${p}-tc)"><rect x="440" y="170" width="294" height="262" fill="#ffeccb"/>${face("tommyWave", 598, 186, 460)}</g>${line2("問本人")}`,
  (p) => `${[[587, 220], [500, 350], [674, 350]].map(([x, y]) => `<path d="M587 285 L${x} ${y}" stroke="${BLUE}" stroke-width="10"/>`).join("")}${[[587, 212], [500, 362], [674, 362], [587, 292]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="38" fill="${[PINK, GOLD, GREEN, BLUE][i]}" stroke="#fff" stroke-width="6"/>${words(x, y + 13, 36, i === 3 ? "▶" : "☺", "#ffffff")}`).join("")}${line2("轉發俾全班")}`],
(m) => { m.loop("tb-b", "scale: 1, transformOrigin: '50% 50%'", "scale: 1.08", m.t.at, 0.4); m.every(m.g, 3, (a) => jabber(m.L, m.p, "ft", a, 2), 28); });

// ---- Page 11: the cup, the false one in dark glasses, and chocolate coins ----
const TEAM = ["chris", "dan", "jessica", "ryan"];
const end = stage((p, m) => `${track(p)}${cup(p, "cup", 430, 300, 1.15, false)}${talks(p, FILM, g(p, "tab", film(p, "tb", 640, 34, 360, 270, fakeTommy(p, "ft", 70, 6, 350, { fingers: 4, shades: true })), true))}
  ${who(p, "chris", 120, 510, 226, false, 3)}${who(p, "dan", 280, 512, 238, false, 2)}${who(p, "jessica", 560, 512, 226, false, 3)}${who(p, "ryan", 420, 514, 250, false, 3)}${g(p, "ut", talks(p, UT, who(p, "tommy", 820, 514, 330, false, 1)), true)}
  ${halt(p, "stop", 560, 150, 0.95)}${g(p, "four", `${paper(p, `<rect x="250" y="20" width="330" height="230" rx="26" fill="#fffaf1"/>`)}${at(415, 128, 1.45, handOf(4))}${[1, 2, 3, 4].map((n, i) => badge(p, `n${i}`, 300 + i * 76, 222, String(n), RED)).join("")}`, true)}${b(p, "look", 430, 158, 250, 560, "喺你後面呀！", 32, "#FFE6F0")}
  ${g(p, "x", X(820, 168, 88, 26), true)}${Array.from({ length: 12 }, (_, i) => `<g id="${p}-g${i}" opacity="0"><circle cx="820" cy="330" r="23" fill="#e9b53c" stroke="#fff" stroke-width="4"/><circle cx="820" cy="330" r="15" fill="#7b4a2b"/>${words(820, 338, 22, "★", GOLD)}</g>`).join("")}${bobo(p, 1030, 330, 0.95)}${discsTwo(p)}${medal(p, "md", 420, 400, 0.9)}${bits(p, "sp", 820, 180, 18, { size: 15 })}${g(p, "new", at(560, 170, 1, `${paper(p, `<rect x="-170" y="-128" width="340" height="226" rx="26" fill="#fffaf1"/>`)}${at(0, 20, 1.25, `<path d="M-70 -46 Q-44 -34 -30 -52 L-8 -40 Q14 -18 62 -14 Q76 -8 74 10 H-72 Q-78 -20 -70 -46Z" fill="${BLUE}"/><path d="M-74 8 H76 V22 H-74Z" fill="${GOLD}"/><path d="M-20 -24 L24 -2" stroke="#fff" stroke-width="8"/>`)}${words(0, -84, 30, "一齊儲錢買！", GREEN)}`), true)}${confetti(p, m.L, m.t.at + 0.4, 26)}`,
(m) => {
  const T = m.turnTimes = beats([15, 19, 12, 16, 25, 23]).map((s) => s + m.g), { L, p } = m;
  m.every(m.t.at + 0.3, 1.5, (a) => m.hop("chris dan jessica ryan cup", a, 30, 2), 5); m.sway("cup", m.t.at, 4, 0.5);
  m.from("tab", "opacity: 1, y: -330", `y: 0, duration: 0.6, ease: "back.out(1.3)"`, m.g - 0.5); jabber(L, p, "ft", m.g, 3.4); m.pose("dan", m.g, "clap"); m.pose("chris", m.g, "look");
  m.off("cup", T[1]); m.pop("stop", T[1]); m.jolt("stop", T[1] + 0.4, 5, 9); m.pose("ryan", T[1], "think"); m.hop("ryan", T[1], 24, 2); m.off("stop", T[1] + 1.6); m.pop("four", T[1] + 1.8, 0.4); [0, 1, 2, 3].forEach((i) => m.pop(`n${i}`, T[1] + 2.2 + i * 0.3));
  m.pose("jessica", T[2], "think"); m.off("four", T[2] + 0.2); m.pop("look", T[2] + 0.4); m.pop("x", T[2] + 1.6, 1.8); m.shake("tab", T[2] + 1.6, 9);
  m.to("tab", `y: -420, rotation: -14, duration: 0.6, ease: "power2.in"`, T[3] - 0.5); m.off("x look", T[3] - 0.5); m.from("ut", "opacity: 1, x: 420", `x: 0, duration: 0.6, ease: "back.out(1.3)"`, T[3] - 0.3); m.pose("tommy", T[3], "teach");
  const rainAt = (a) => Array.from({ length: 12 }, (_, i) => { const s = a + i * 0.09; m.from(`g${i}`, "opacity: 1, x: 0, y: 0", `x: ${-690 + i * 66}, duration: 1.1, ease: "none"`, s); m.to(`g${i}`, `y: ${-230 - (i % 3) * 30}, duration: 0.5, ease: "power2.out"`, s); m.to(`g${i}`, `y: 130, duration: 0.6, ease: "power2.in"`, s + 0.5); });
  rainAt(T[3] + 1.8); m.hop("tommy", T[3] + 1.8, 20, 2); m.pose("dan", T[4], "stretch"); m.feel("dan", "wow", T[4], T[4] + 2.4); m.hop("dan", T[4], 40, 3); m.pose("jessica", T[4], "show"); m.hop("jessica chris", T[4] + 1, 24, 2); m.feel("tommy", "sad", T[4] + 2.6, T[5] + 1);
  m.pose("ryan", T[5], "idea"); m.hop("ryan", T[5], 34, 3); m.feel("ryan", "love", T[5] + 0.5, T[5] + 4); m.pose("chris", T[5] + 0.4, "cheer"); m.flaps(T[5], 11); m.off(Array.from({ length: 12 }, (_, i) => `g${i}`).join(" "), T[5] + 3);
  const E = T[5] + 6; m.pop("new", E + 2.6); m.from("md", "opacity: 0, y: -260", `opacity: 1, y: 0, duration: 0.7, ease: "bounce.out"`, E + 6); m.hop("ryan md", E + 7, 30, 2); m.off("new", E + 12);
  [0, 1, 2].forEach((i) => m.pop(`w${i}`, E + 12.4 + i * 0.5)); m.every(E + 14.5, 3.6, (a, k) => { [0, 1, 2].forEach((i) => m.from(`w${i}`, "scale: 1, transformOrigin: '50% 50%'", "scale: 1.14, duration: 0.22, yoyo: true, repeat: 1", a + i * 0.7)); m.flaps(a, 11); m.hop(TEAM[k % 4], a + 0.6, 24, 2); }, 14);
});
function discsTwo(p) { return [["唔撳！", RED, 210], ["唔登入！", "#c07a12", 480], ["問本人！", GREEN, 760]].map(([c, col, x], i) => pill(p, `${p}-w${i}`, x, 110, c, col, 50)).join(""); }

// ---- Page 12 ----
const aFlaws = stage((p) => `${page(p)}${[[190, 130, RED], [910, 130, BLUE], [190, 390, PINK], [910, 390, PURPLE]].map(([x, y, c], i) => `<g id="${p}-q${i}">${paper(p, `<circle cx="${x}" cy="${y}" r="84" fill="${c}"/>`)}${words(x, y + 40, 110, "？", "#ffffff")}</g>`).join("")}${film(p, "tb", 340, 70, 420, 330, fakeTommy(p, "ft", 70, 4, 450), "")}${loupe(p, "lp", 560, 260, 1.2, false)}`,
(m) => { m.every(m.t.at, 3, (a) => { jabber(m.L, m.p, "ft", a, 2.2); melt(m.L, m.p, "ft", a + 0.6, 5); }, 28); m.bob("q0 q1 q2 q3", m.t.at, 14, 0.9); m.every(m.g, 6, (a) => { [[-20, -10], [20, -100], [140, -110], [90, -40]].forEach(([x, y], i) => { m.to("lp", `x: ${x}, y: ${y}, duration: 0.6`, a + i * 1.3); m.from(`q${i}`, "scale: 1, transformOrigin: '50% 50%'", "scale: 1.25, duration: 0.25, yoyo: true, repeat: 1", a + 0.6 + i * 1.3); }); }, 15); });

// ---- Icons ----
const icon = (draw, act) => iconOf(draw, (L, p, at0, _, t) => act(p, { L, at: at0, t, loop: (id, a, z, d) => L.push(`      tl.fromTo("#${p}-${id}", { ${a} }, { ${z}, duration: ${d}, ease: "sine.inOut", yoyo: true, repeat: ${2 * Math.max(1, Math.floor((t.leave - at0) / (d * 2))) - 1}, immediateRender: false }, ${r2(at0)});`) }));
const filmIcon = icon((p) => `<rect x="22" y="20" width="196" height="146" rx="14" fill="#3a3f58" stroke="#fff" stroke-width="5"/><clipPath id="${p}-c"><rect x="34" y="32" width="172" height="122" rx="6"/></clipPath><g clip-path="url(#${p}-c)"><rect x="34" y="32" width="172" height="122" fill="#dcd6f5"/>${fakeTommy(p, "ft", 62, 26, 200)}</g>`, (p, m) => m.loop("ft-m", "scaleY: 1, transformOrigin: '50% 50%'", "scaleY: 0.2", 0.14));
const sixIcon = icon((p) => `<circle cx="120" cy="92" r="78" fill="#ffe3e0" stroke="#fff" stroke-width="5"/><g id="${p}-r">${at(120, 100, 1.12, handOf(6))}</g>`, (p, m) => m.loop("r", "rotation: -10, transformOrigin: '50% 100%'", "rotation: 10", 0.5));
const loupeIcon = icon((p) => `<rect x="30" y="34" width="150" height="110" rx="14" fill="#dff1ff" stroke="#fff" stroke-width="5"/>${words(104, 122, 88, "？", PURPLE)}<g id="${p}-r">${loupe(p, "l", 120, 84, 0.72, false)}</g>`, (p, m) => m.loop("r", "x: -26, y: -8", "x: 30, y: 12", 1));
const pocketIcon = icon((p) => `<clipPath id="${p}-c"><rect x="24" y="14" width="192" height="156" rx="18"/></clipPath><g clip-path="url(#${p}-c)"><rect x="24" y="14" width="192" height="156" fill="#ffeccb"/><g id="${p}-r">${face("tommyWave", 124, 18, 300)}</g></g>`, (p, m) => m.loop("r", "rotation: -3, transformOrigin: '50% 100%'", "rotation: 3", 0.7));

export const AI_SCAM_2_SCENES = {
  "scam2-hello": hello, "scam2-video": video, "scam2-p-login": pLogin, "scam2-p-ask": pAsk, "scam2-p-look": pLook, "scam2-clues": clues,
  "scam2-t-mouth": mouth, "scam2-t-eye": eye, "scam2-t-hand": hand, "scam2-t-edge": edge, "scam2-try": tryIt, "scam2-q-flaw": qFlaw, "scam2-real": real,
  "scam2-s-stop": sStop, "scam2-s-check": sCheck, "scam2-s-ask": sAsk, "scam2-q-do": qDo, "scam2-end": end, "scam2-a-flaws": aFlaws,
  "icon-scam2-film": filmIcon, "icon-scam2-six": sixIcon, "icon-scam2-loupe": loupeIcon, "icon-scam2-pocket": pocketIcon,
};
