// Animal Homes: six hand-drawn animated scenes for a fact card (pair.stage.scene = "home-nest" ...). The
// animal moves into its home in a little drawn world, in the same flat picture-book style as the other
// scenes. Same contract as elephant-jump.mjs: (prefix, { at, go, leave }) -> { svg, lines }, with finite
// motions only (the render is seeked). The art is drawn in a 470 x 470 square and shown through a viewBox
// that crops it to the 1100 x 520 stage (zoomed, backgrounds run wide), so the animal is big.
export const HABITATS = ["nest", "hive", "river", "burrow", "cave", "pond"];


// The animals are drawn in the same flat picture-book style as the lesson pictures: simple round shapes,
// warm colours, big dark eyes with a shine, pink cheeks, a small smile. 200 x 200, drawn facing right
// (or to the front); ids with the card's prefix are the parts that move.
const EYE = (x, y, r = 8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#3a2a2a"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.36}" fill="#fff"/>`;
const CHEEK = (x, y, r = 8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ff9eb0" opacity=".75"/>`;

const CHAR = {
  nest: (p) => `<path d="M50 110 L6 88 Q2 122 44 138Z" fill="#4f86bd"/>
    <ellipse cx="100" cy="108" rx="62" ry="54" fill="#6fa8dc"/>
    <ellipse cx="114" cy="132" rx="38" ry="26" fill="#fdecd2"/>
    <path d="M118 56 Q124 32 142 40 Q132 46 136 58Z" fill="#4f86bd"/>
    <g id="${p}-wing"><ellipse cx="86" cy="108" rx="34" ry="22" fill="#4f86bd" transform="rotate(-18 86 108)"/></g>
    <path d="M160 88 L190 98 L160 108Z" fill="#f5a623"/>
    <g id="${p}-eyes">${EYE(138, 86)}</g>${CHEEK(136, 106)}
    <path d="M84 160 L84 176 M112 160 L112 176" stroke="#f5a623" stroke-width="5" stroke-linecap="round"/>`,

  hive: (p) => `<defs><clipPath id="${p}-bc"><ellipse cx="96" cy="112" rx="56" ry="44"/></clipPath></defs>
    <g id="${p}-wings"><ellipse cx="82" cy="62" rx="22" ry="38" fill="#dff1ff" opacity=".92" transform="rotate(-22 82 62)"/><ellipse cx="116" cy="58" rx="18" ry="32" fill="#eaf6ff" opacity=".92" transform="rotate(14 116 58)"/></g>
    <path d="M46 112 L10 106 L46 128Z" fill="#4a3320"/>
    <ellipse cx="96" cy="112" rx="56" ry="44" fill="#ffcf40"/>
    <g clip-path="url(#${p}-bc)"><rect x="60" y="60" width="16" height="100" fill="#4a3320"/><rect x="92" y="60" width="16" height="100" fill="#4a3320"/></g>
    <path d="M138 76 Q146 52 160 48 M156 82 Q170 64 184 64" stroke="#4a3320" stroke-width="5" stroke-linecap="round" fill="none"/>
    <circle cx="160" cy="48" r="6" fill="#4a3320"/><circle cx="184" cy="64" r="6" fill="#4a3320"/>
    <g id="${p}-eyes">${EYE(142, 106)}</g>${CHEEK(138, 126)}
    <path d="M146 124 Q156 133 166 122" stroke="#4a3320" stroke-width="4" stroke-linecap="round" fill="none"/>`,

  river: (p) => `<g id="${p}-tail"><path d="M56 102 L8 64 Q20 102 8 140Z" fill="#ff8040"/></g>
    <path d="M80 64 Q102 32 126 64Z" fill="#ff8040"/>
    <ellipse cx="102" cy="102" rx="64" ry="44" fill="#ff9f5a"/>
    <ellipse cx="108" cy="122" rx="44" ry="18" fill="#ffd9b8"/>
    <path d="M80 80 Q72 102 80 124" stroke="#e57a35" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M96 84 q8 -8 16 0 M112 98 q8 -8 16 0 M92 100 q8 -8 16 0" stroke="#e57a35" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse cx="104" cy="118" rx="16" ry="8" fill="#ff8040" transform="rotate(25 104 118)"/>
    <g id="${p}-eyes">${EYE(136, 90, 9)}</g>${CHEEK(134, 112)}
    <path d="M150 106 Q158 112 164 104" stroke="#b5521c" stroke-width="4" stroke-linecap="round" fill="none"/>`,

  burrow: (p) => `<g id="${p}-earL" ><ellipse cx="74" cy="50" rx="17" ry="42" fill="#f1dcc3"/><ellipse cx="74" cy="54" rx="8" ry="28" fill="#f6a6b8"/></g>
    <g id="${p}-earR"><ellipse cx="126" cy="50" rx="17" ry="42" fill="#f1dcc3"/><ellipse cx="126" cy="54" rx="8" ry="28" fill="#f6a6b8"/></g>
    <ellipse cx="100" cy="176" rx="46" ry="34" fill="#f1dcc3"/>
    <circle cx="100" cy="114" r="50" fill="#f1dcc3"/>
    <g id="${p}-eyes">${EYE(80, 110, 7)}${EYE(120, 110, 7)}</g>
    <ellipse cx="100" cy="126" rx="7" ry="5" fill="#f08aa0"/>
    <path d="M100 131 Q92 142 84 136 M100 131 Q108 142 116 136" stroke="#9a6b55" stroke-width="3.5" stroke-linecap="round" fill="none"/>
    ${CHEEK(66, 128, 9)}${CHEEK(134, 128, 9)}
    <ellipse cx="82" cy="170" rx="12" ry="9" fill="#e9cfae"/><ellipse cx="118" cy="170" rx="12" ry="9" fill="#e9cfae"/>`,

  cave: (p) => `<circle cx="60" cy="50" r="17" fill="#a8764a"/><circle cx="60" cy="52" r="9" fill="#d9a77a"/>
    <circle cx="140" cy="50" r="17" fill="#a8764a"/><circle cx="140" cy="52" r="9" fill="#d9a77a"/>
    <ellipse cx="100" cy="162" rx="54" ry="40" fill="#a8764a"/>
    <ellipse cx="100" cy="168" rx="32" ry="26" fill="#e8c7a0"/>
    <ellipse cx="50" cy="152" rx="15" ry="26" fill="#98683f" transform="rotate(20 50 152)"/>
    <g id="${p}-arm"><ellipse cx="150" cy="152" rx="15" ry="26" fill="#98683f" transform="rotate(-20 150 152)"/></g>
    <circle cx="100" cy="84" r="46" fill="#a8764a"/>
    <ellipse cx="100" cy="102" rx="23" ry="18" fill="#e8c7a0"/>
    <ellipse cx="100" cy="94" rx="9" ry="6.5" fill="#4a2f1d"/>
    <path d="M100 100 L100 106 M100 106 Q92 114 84 108 M100 106 Q108 114 116 108" stroke="#4a2f1d" stroke-width="3.5" stroke-linecap="round" fill="none"/>
    <g id="${p}-eyes">${EYE(80, 76, 6.5)}${EYE(120, 76, 6.5)}</g>${CHEEK(64, 96)}${CHEEK(136, 96)}`,

  pond: (p) => `<ellipse cx="100" cy="140" rx="60" ry="44" fill="#6cc04a"/>
    <g id="${p}-belly"><ellipse cx="100" cy="152" rx="36" ry="26" fill="#dff3ad"/></g>
    <ellipse cx="100" cy="104" rx="56" ry="40" fill="#6cc04a"/>
    <circle cx="62" cy="70" r="22" fill="#6cc04a"/><circle cx="138" cy="70" r="22" fill="#6cc04a"/>
    <g id="${p}-eyes"><circle cx="62" cy="68" r="15" fill="#fff"/><circle cx="138" cy="68" r="15" fill="#fff"/>${EYE(64, 70, 8)}${EYE(136, 70, 8)}</g>
    <path d="M56 112 Q100 146 144 112" stroke="#3a7d2a" stroke-width="5" stroke-linecap="round" fill="none"/>
    ${CHEEK(58, 118, 9)}${CHEEK(142, 118, 9)}
    <circle cx="92" cy="96" r="2.5" fill="#3a7d2a"/><circle cx="108" cy="96" r="2.5" fill="#3a7d2a"/>
    <ellipse cx="66" cy="180" rx="20" ry="9" fill="#5aaa3b"/><ellipse cx="134" cy="180" rx="20" ry="9" fill="#5aaa3b"/>`,
};

const blink = (pid, origin, times) => times
  .map((t) => `      tl.to("#${pid}-eyes", { scaleY: 0.08, svgOrigin: "${origin}", duration: 0.07, yoyo: true, repeat: 1 }, ${r3(t)});`)
  .join("\n");

// What the drawn animal does besides moving into its home: wings, tail, ears, arm, belly, blinking.
// Added after the habitat's own script.
const ANIMATE = {
  nest: (p, T, idle) => `
      tl.to("#${p}-wing", { rotation: -38, svgOrigin: "110 108", duration: 0.14, ease: "sine.inOut", yoyo: true, repeat: 11 }, ${r3(T)});
      tl.to("#${p}-wing", { rotation: -10, svgOrigin: "110 108", duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: ${idle(T + 1.8, 0.6)} }, ${r3(T + 1.8)});
${blink(p, "138 86", [T + 2.6, T + 4.6])}`,
  hive: (p, T, idle) => `
      tl.to("#${p}-wings", { rotation: 12, svgOrigin: "100 84", duration: 0.07, ease: "sine.inOut", yoyo: true, repeat: ${idle(T, 0.07)} }, ${r3(T)});
${blink(p, "142 106", [T + 3.8, T + 5.6])}`,
  river: (p, T, idle) => `
      tl.to("#${p}-tail", { rotation: 14, svgOrigin: "56 102", duration: 0.22, ease: "sine.inOut", yoyo: true, repeat: ${idle(T, 0.22)} }, ${r3(T)});
${blink(p, "136 90", [T + 2.4, T + 4.4])}`,
  burrow: (p, T, idle) => `
      tl.to("#${p}-earL", { rotation: -9, svgOrigin: "74 84", duration: 0.35, ease: "sine.inOut", yoyo: true, repeat: ${idle(T + 1.3, 0.35)} }, ${r3(T + 1.3)});
      tl.to("#${p}-earR", { rotation: 9, svgOrigin: "126 84", duration: 0.45, ease: "sine.inOut", yoyo: true, repeat: ${idle(T + 1.3, 0.45)} }, ${r3(T + 1.3)});
${blink(p, "100 110", [T + 2.2, T + 4.2])}`,
  cave: (p, T, idle) => `
      tl.to("#${p}-arm", { rotation: -32, svgOrigin: "146 134", duration: 0.35, ease: "sine.inOut", yoyo: true, repeat: ${idle(T + 2.6, 0.35)} }, ${r3(T + 2.6)});
${blink(p, "100 76", [T + 3.4, T + 5.4])}`,
  pond: (p, T, idle) => `
      tl.to("#${p}-belly", { scale: 1.12, svgOrigin: "100 150", duration: 0.4, ease: "sine.inOut", yoyo: true, repeat: ${idle(T + 2.4, 0.4)} }, ${r3(T + 2.4)});
${blink(p, "100 69", [T + 3.2, T + 5.2])}`,
};

// A little drawn bee (a group the caller can move; the inner group places and sizes it).
const miniBee = (id, x, y, k) => `<g id="${id}"><g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="-6" cy="-26" rx="10" ry="16" fill="#eaf6ff" transform="rotate(-20 -6 -26)"/><ellipse cx="0" cy="0" rx="28" ry="21" fill="#ffcf40"/><rect x="-10" y="-20" width="8" height="40" fill="#4a3320"/><rect x="6" y="-19" width="8" height="38" fill="#4a3320"/><circle cx="20" cy="-3" r="4" fill="#3a2a2a"/></g></g>`;

const r3 = (n) => Math.round(n * 1000) / 1000;

const SKY = (a, b, id) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
    <rect x="-200" width="870" height="470" fill="url(#${id})"/>`;

// A few clouds that drift slowly, on every picture with open sky.
const clouds = (pid, y = 60) => `<g id="${pid}-cloud"><ellipse cx="90" cy="${y}" rx="52" ry="20" fill="#fff" opacity=".9"/><ellipse cx="125" cy="${y - 10}" rx="34" ry="18" fill="#fff" opacity=".9"/></g>`;

const HABITAT = {
  // A bird flies in from the left and settles into a twig nest on a branch.
  nest: (pid, T, idle) => ({
    bg: `${SKY("#cdeeff", "#fff3d6", `${pid}-sky`)}
    <circle id="${pid}-sun" cx="400" cy="70" r="36" fill="#ffd84d"/>
    ${clouds(pid, 70)}
    <path d="M-200 380 L-10 372 Q150 352 300 358 L480 346 L670 338" stroke="#8b5a2b" stroke-width="28" stroke-linecap="round" fill="none"/>
    <g id="${pid}-leaves"><ellipse cx="-110" cy="352" rx="30" ry="14" fill="#7ad06a" transform="rotate(12 -110 352)"/><ellipse cx="560" cy="318" rx="30" ry="14" fill="#7ad06a" transform="rotate(-15 560 318)"/><ellipse cx="50" cy="338" rx="30" ry="14" fill="#5fbf57" transform="rotate(-20 50 338)"/><ellipse cx="110" cy="332" rx="30" ry="14" fill="#7ad06a" transform="rotate(15 110 332)"/><ellipse cx="425" cy="326" rx="30" ry="14" fill="#5fbf57" transform="rotate(20 425 326)"/></g>
    <ellipse cx="275" cy="334" rx="96" ry="42" fill="#b9833f"/>
    <ellipse cx="240" cy="322" rx="16" ry="21" fill="#fff4d6"/><ellipse cx="308" cy="326" rx="16" ry="21" fill="#fff4d6"/>`,
    fg: `<path d="M178 332 Q275 410 372 332 L372 345 Q275 425 178 345 Z" fill="#c8964f" stroke="#8f6226" stroke-width="6" stroke-linejoin="round"/>
    <path d="M200 372 L350 360 M215 386 L335 380 M190 352 L360 346" stroke="#8f6226" stroke-width="4" stroke-linecap="round" opacity=".7"/>
    <text id="${pid}-note1" x="330" y="190" font-size="46" fill="#6b4ea2" opacity="0">♪</text><text id="${pid}-note2" x="372" y="170" font-size="38" fill="#6b4ea2" opacity="0">♫</text>`,
    script: `      tl.set("#${pid}-ani", { x: -210, y: 10, rotation: -14, scale: 0.8 }, ${r3(T)});
      tl.to("#${pid}-ani", { x: 190, duration: 1.7, ease: "power2.out" }, ${r3(T)});
      tl.to("#${pid}-ani", { y: 208, duration: 1.7, ease: "power2.in" }, ${r3(T)});
      tl.to("#${pid}-ani", { rotation: 0, scale: 1, duration: 1.7, ease: "power1.out" }, ${r3(T)});
      tl.to("#${pid}-ani", { y: 196, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: ${idle(T + 1.8, 0.5)} }, ${r3(T + 1.8)});
      tl.fromTo("#${pid}-note1", { opacity: 0, y: 14 }, { opacity: 1, y: -10, duration: 0.7, ease: "power2.out" }, ${r3(T + 1.9)});
      tl.fromTo("#${pid}-note2", { opacity: 0, y: 14 }, { opacity: 1, y: -10, duration: 0.7, ease: "power2.out" }, ${r3(T + 2.4)});
      tl.to("#${pid}-sun", { scale: 1.12, svgOrigin: "400 70", duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: ${idle(T, 1.2)} }, ${r3(T)});
      tl.to("#${pid}-cloud", { x: 40, duration: 4, ease: "sine.inOut", yoyo: true, repeat: ${idle(T, 4)} }, ${r3(T)});
      tl.to("#${pid}-leaves", { rotation: 4, svgOrigin: "250 340", duration: 1.1, ease: "sine.inOut", yoyo: true, repeat: ${idle(T, 1.1)} }, ${r3(T)});`,
  }),

  // A bee zigzags to the hive, goes in at the door and comes out again; two more bees buzz about.
  hive: (pid, T, idle) => ({
    bg: `${SKY("#fff3c4", "#ffe08a", `${pid}-sky`)}
    ${clouds(pid, 56)}
    <path d="M235 -10 L235 92" stroke="#8b5a2b" stroke-width="10" stroke-linecap="round"/>
    <g stroke="#c98a14" stroke-width="5">
      <ellipse cx="235" cy="130" rx="62" ry="30" fill="#f6b93b"/><ellipse cx="235" cy="172" rx="82" ry="34" fill="#f2b33d"/>
      <ellipse cx="235" cy="218" rx="94" ry="36" fill="#f6b93b"/><ellipse cx="235" cy="262" rx="82" ry="34" fill="#f2b33d"/>
      <ellipse cx="235" cy="300" rx="62" ry="28" fill="#f6b93b"/>
    </g>
    <ellipse cx="235" cy="222" rx="30" ry="22" fill="#5b3208"/>
    <rect id="${pid}-honey" x="178" y="296" width="18" height="60" rx="9" fill="#f6a800"/>
    <rect x="-200" y="420" width="870" height="50" fill="#79c75a"/>
    <g id="${pid}-flowers"><circle cx="70" cy="410" r="16" fill="#ff7aa8"/><circle cx="140" cy="420" r="14" fill="#ffd84d"/><circle cx="-90" cy="414" r="16" fill="#ffd84d"/><circle cx="560" cy="416" r="15" fill="#ff7aa8"/><circle cx="360" cy="414" r="16" fill="#ff7aa8"/><circle cx="420" cy="422" r="14" fill="#fff"/></g>
    ${miniBee(`${pid}-bee1`, 80, 150, 0.7)}${miniBee(`${pid}-bee2`, 380, 340, 0.6)}`,
    fg: "",
    script: `      tl.set("#${pid}-ani", { x: -190, y: 30, scale: 0.9 }, ${r3(T)});
      tl.to("#${pid}-ani", { x: 80, y: 110, duration: 1.3, ease: "sine.inOut" }, ${r3(T)});
      tl.to("#${pid}-ani", { x: 150, y: 135, duration: 0.7, ease: "sine.inOut" }, ${r3(T + 1.3)});
      tl.to("#${pid}-ani", { scale: 0.25, opacity: 0, duration: 0.5, ease: "power2.in" }, ${r3(T + 2.0)});
      tl.to("#${pid}-ani", { scale: 1, opacity: 1, y: 160, x: 150, duration: 0.5, ease: "back.out(1.7)" }, ${r3(T + 3.0)});
      tl.to("#${pid}-ani", { y: 142, x: 160, duration: 0.45, ease: "sine.inOut", yoyo: true, repeat: ${idle(T + 3.6, 0.45)} }, ${r3(T + 3.6)});
      tl.fromTo("#${pid}-honey", { scaleY: 0.3, svgOrigin: "187 296" }, { scaleY: 1, svgOrigin: "187 296", duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: ${idle(T, 1.6)} }, ${r3(T)});
      tl.to("#${pid}-bee1", { x: 90, y: 40, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: ${idle(T, 1.2)} }, ${r3(T)});
      tl.to("#${pid}-bee2", { x: -70, y: -30, duration: 0.9, ease: "sine.inOut", yoyo: true, repeat: ${idle(T, 0.9)} }, ${r3(T)});
      tl.to("#${pid}-flowers", { rotation: 3, svgOrigin: "235 430", duration: 1, ease: "sine.inOut", yoyo: true, repeat: ${idle(T, 1)} }, ${r3(T)});
      tl.to("#${pid}-cloud", { x: 40, duration: 4, ease: "sine.inOut", yoyo: true, repeat: ${idle(T, 4)} }, ${r3(T)});`,
  }),

  // A fish swims in over moving water, with bubbles rising.
  river: (pid, T, idle) => ({
    bg: `${SKY("#d6f1ff", "#eaf8ff", `${pid}-sky`)}
    <path d="M-200 170 Q-100 125 -10 170 Q80 110 170 160 Q260 100 350 150 Q420 120 480 160 Q570 120 670 170 L670 200 L-200 200Z" fill="#8fd17a"/>
    <rect x="-200" y="170" width="870" height="300" fill="#3b9bdc"/>
    <rect x="-200" y="170" width="870" height="300" fill="#7fd0f5" opacity=".35"/>
    <g id="${pid}-waves" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55">
      <path d="M-200 215 q25 -16 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0"/><path d="M-210 285 q25 -16 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0"/><path d="M-190 355 q25 -16 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0"/>
    </g>
    <g fill="#6f6a7a"><ellipse cx="-110" cy="452" rx="40" ry="16"/><ellipse cx="560" cy="454" rx="40" ry="16"/><ellipse cx="60" cy="448" rx="42" ry="18"/><ellipse cx="190" cy="456" rx="32" ry="12"/><ellipse cx="400" cy="450" rx="46" ry="18"/></g>
    <g stroke="#3f8f4a" stroke-width="8" stroke-linecap="round"><path d="M-90 440 L-92 340"/><path d="M570 440 L574 330"/><path d="M30 440 L30 330"/><path d="M52 440 L56 350"/><path d="M430 440 L426 340"/><path d="M450 440 L452 360"/></g>
    <circle id="${pid}-b1" cx="170" cy="400" r="10" fill="#fff" opacity="0"/><circle id="${pid}-b2" cx="300" cy="380" r="8" fill="#fff" opacity="0"/><circle id="${pid}-b3" cx="250" cy="420" r="12" fill="#fff" opacity="0"/>`,
    fg: "",
    script: `      tl.set("#${pid}-ani", { x: -200, y: 200, scale: 0.9 }, ${r3(T)});
      tl.to("#${pid}-ani", { x: 150, duration: 2.0, ease: "power2.out" }, ${r3(T)});
      tl.to("#${pid}-ani", { y: 250, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: ${idle(T, 0.5)} }, ${r3(T)});
      tl.to("#${pid}-ani", { x: 190, duration: 1.1, ease: "sine.inOut", yoyo: true, repeat: ${idle(T + 2.0, 1.1)} }, ${r3(T + 2.0)});
      tl.to("#${pid}-waves", { x: -50, duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: ${idle(T, 1.6)} }, ${r3(T)});
      tl.fromTo("#${pid}-b1", { opacity: 0.9, y: 0 }, { opacity: 0, y: -170, duration: 1.8, ease: "power1.out", repeat: ${idle(T, 1.8) } }, ${r3(T + 0.4)});
      tl.fromTo("#${pid}-b2", { opacity: 0.9, y: 0 }, { opacity: 0, y: -150, duration: 1.5, ease: "power1.out", repeat: ${idle(T, 1.5)} }, ${r3(T + 0.9)});
      tl.fromTo("#${pid}-b3", { opacity: 0.9, y: 0 }, { opacity: 0, y: -190, duration: 2.1, ease: "power1.out", repeat: ${idle(T, 2.1)} }, ${r3(T + 1.3)});
      tl.to("#${pid}-cloud", { x: 40, duration: 4, ease: "sine.inOut", yoyo: true, repeat: ${idle(T, 4)} }, ${r3(T)});`,
  }),

  // A rabbit pops up out of its hole in the grass, ears wobbling, and hops.
  burrow: (pid, T, idle) => ({
    bg: `${SKY("#cfeeff", "#f1fbff", `${pid}-sky`)}
    ${clouds(pid, 64)}
    <path d="M-200 300 L-10 300 Q120 230 250 290 Q370 240 480 300 L670 300 L670 470 L-200 470Z" fill="#7bcf55"/>
    <ellipse cx="235" cy="338" rx="74" ry="26" fill="#3b2412"/>
    <g id="${pid}-daisies"><circle cx="70" cy="380" r="13" fill="#fff"/><circle cx="70" cy="380" r="5" fill="#ffd84d"/><circle cx="400" cy="372" r="13" fill="#fff"/><circle cx="400" cy="372" r="5" fill="#ffd84d"/><circle cx="360" cy="430" r="11" fill="#ffb3d1"/></g>
    <g transform="translate(112 428) rotate(-30)"><path d="M0 0 L46 -10 L0 -22Z" fill="#ff9140"/><path d="M-2 -11 L-20 -22 M-2 -11 L-22 -8 M-2 -11 L-18 2" stroke="#5aae3a" stroke-width="6" stroke-linecap="round"/></g>`,
    fg: `<path d="M-200 470 L-200 348 L-10 348 Q235 322 480 348 L670 348 L670 470Z" fill="#69c149"/>
    <path d="M-200 348 L-10 348 Q235 322 480 348 L670 348" fill="none" stroke="#4aa332" stroke-width="6"/>`,
    script: `      tl.set("#${pid}-ani", { x: 150, y: 350 }, ${r3(T)});
      tl.to("#${pid}-ani", { y: 200, duration: 0.7, ease: "back.out(1.6)" }, ${r3(T + 0.6)});
      tl.to("#${pid}-ani", { rotation: 5, duration: 0.3, ease: "sine.inOut", yoyo: true, repeat: 3 }, ${r3(T + 1.4)});
      tl.to("#${pid}-ani", { y: 150, duration: 0.35, ease: "power2.out", yoyo: true, repeat: ${idle(T + 2.6, 0.35)} }, ${r3(T + 2.6)});
      tl.to("#${pid}-daisies", { rotation: 4, svgOrigin: "235 400", duration: 1, ease: "sine.inOut", yoyo: true, repeat: ${idle(T, 1)} }, ${r3(T)});
      tl.to("#${pid}-cloud", { x: 40, duration: 4, ease: "sine.inOut", yoyo: true, repeat: ${idle(T, 4)} }, ${r3(T)});`,
  }),

  // A bear walks slowly out of the dark mouth of its cave.
  cave: (pid, T, idle) => ({
    bg: `${SKY("#ffe9c9", "#fff7e8", `${pid}-sky`)}
    ${clouds(pid, 60)}
    <path d="M-220 470 L-110 270 L-10 340 L100 190 L190 270 L290 130 L400 340 L500 230 L580 320 L690 470Z" fill="#9a8a78"/>
    <path d="M290 130 L250 205 L290 190 L325 215Z" fill="#fff" opacity=".9"/>
    <g fill="#3f8f4a"><path d="M-120 420 L-88 340 L-56 420Z"/><path d="M560 420 L590 346 L620 420Z"/><path d="M40 410 L70 330 L100 410Z"/><path d="M420 410 L448 336 L478 410Z"/></g>
    <ellipse cx="250" cy="350" rx="108" ry="104" fill="#2a1d14"/>
    <ellipse cx="250" cy="372" rx="78" ry="78" fill="#150d08"/>`,
    fg: `<path d="M138 372 Q250 190 362 372" fill="none" stroke="#6e6052" stroke-width="24" stroke-linecap="round"/>
    <rect x="-200" y="425" width="870" height="45" fill="#5aa84a"/>
    <text id="${pid}-z1" x="330" y="250" font-size="40" fill="#6b4ea2" opacity="0">z</text><text id="${pid}-z2" x="368" y="215" font-size="52" fill="#6b4ea2" opacity="0">Z</text>`,
    script: `      tl.set("#${pid}-ani", { x: 165, y: 255, scale: 0.45, opacity: 0 }, ${r3(T)});
      tl.to("#${pid}-ani", { opacity: 1, duration: 0.8, ease: "power1.in" }, ${r3(T + 0.5)});
      tl.to("#${pid}-ani", { scale: 1, y: 252, duration: 2.0, ease: "power1.out" }, ${r3(T + 0.5)});
      tl.to("#${pid}-ani", { y: 240, rotation: 3, duration: 0.7, ease: "sine.inOut", yoyo: true, repeat: ${idle(T + 2.6, 0.7)} }, ${r3(T + 2.6)});
      tl.fromTo("#${pid}-z1", { opacity: 0, y: 10 }, { opacity: 1, y: -14, duration: 0.8, ease: "power2.out" }, ${r3(T + 0.3)});
      tl.fromTo("#${pid}-z2", { opacity: 0, y: 10 }, { opacity: 1, y: -14, duration: 0.8, ease: "power2.out" }, ${r3(T + 0.8)});
      tl.to(["#${pid}-z1", "#${pid}-z2"], { opacity: 0, duration: 0.5 }, ${r3(T + 2.2)});
      tl.to("#${pid}-cloud", { x: 40, duration: 4, ease: "sine.inOut", yoyo: true, repeat: ${idle(T, 4)} }, ${r3(T)});`,
  }),

  // A frog jumps from the bank onto a lily pad in a round pond; ripples spread.
  pond: (pid, T, idle) => ({
    bg: `${SKY("#c8ecff", "#e9fbd6", `${pid}-sky`)}
    <rect x="-200" y="150" width="870" height="320" fill="#a9de7b"/>
    <ellipse cx="235" cy="335" rx="200" ry="108" fill="#2e86be"/>
    <ellipse cx="235" cy="335" rx="186" ry="96" fill="#58b5ea"/>
    <ellipse id="${pid}-r1" cx="262" cy="350" rx="50" ry="18" fill="none" stroke="#fff" stroke-width="5" opacity="0"/>
    <ellipse id="${pid}-r2" cx="262" cy="350" rx="50" ry="18" fill="none" stroke="#fff" stroke-width="5" opacity="0"/>
    <g id="${pid}-pad"><ellipse cx="262" cy="352" rx="76" ry="30" fill="#3fae5a"/><path d="M262 352 L330 330" stroke="#58b5ea" stroke-width="10"/></g>
    <g id="${pid}-pad2"><ellipse cx="130" cy="392" rx="44" ry="17" fill="#4cbb66"/><circle cx="130" cy="384" r="12" fill="#ff8fb8"/></g>
    <g stroke="#6b4a2b" stroke-width="7" stroke-linecap="round"><path d="M520 190 L524 112"/><path d="M-100 190 L-98 118"/><path d="M30 190 L30 110"/><path d="M54 190 L56 124"/></g>
    <g fill="#8b5a2b"><ellipse cx="524" cy="106" rx="9" ry="22"/><ellipse cx="-98" cy="112" rx="9" ry="22"/><ellipse cx="30" cy="104" rx="9" ry="22"/><ellipse cx="56" cy="118" rx="9" ry="22"/></g>`,
    fg: "",
    script: `      tl.set("#${pid}-ani", { x: -30, y: 150 }, ${r3(T)});
      tl.to("#${pid}-ani", { x: 175, duration: 1.1, ease: "power1.inOut" }, ${r3(T + 0.7)});
      tl.to("#${pid}-ani", { y: 50, duration: 0.55, ease: "power2.out" }, ${r3(T + 0.7)});
      tl.to("#${pid}-ani", { y: 215, duration: 0.55, ease: "power2.in" }, ${r3(T + 1.25)});
      tl.fromTo("#${pid}-r1", { opacity: 0.9, scale: 0.4, svgOrigin: "262 350" }, { opacity: 0, scale: 1.7, svgOrigin: "262 350", duration: 1.2, ease: "power1.out" }, ${r3(T + 1.8)});
      tl.fromTo("#${pid}-r2", { opacity: 0.9, scale: 0.4, svgOrigin: "262 350" }, { opacity: 0, scale: 1.7, svgOrigin: "262 350", duration: 1.2, ease: "power1.out" }, ${r3(T + 2.3)});
      tl.to("#${pid}-ani", { y: 205, duration: 0.55, ease: "sine.inOut", yoyo: true, repeat: ${idle(T + 2.5, 0.55)} }, ${r3(T + 2.5)});
      tl.to("#${pid}-pad2", { y: 5, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: ${idle(T, 1.2)} }, ${r3(T)});`,
  }),
};

// The scene for one habitat, in the stage contract.
function homeScene(kind) {
  return (p, t) => {
    const make = HABITAT[kind];
    const T = t.at + 0.5;
    // Repeats so that an idle tween lasts until the card leaves (always at least 1).
    const idle = (from, step) => Math.max(1, Math.ceil((t.leave - from) / step));
    const art = make(p, T, idle);
    // The animal's group is centred on its 170 x 170 box, so scaling and turning happen about its middle:
    // its moves were planned for the box's top-left corner, hence the 85 added to every x and y.
    const script = `      tl.set("#${p}-ani", { opacity: 1 }, ${r3(T)});\n${art.script}${ANIMATE[kind](p, T, idle)}`
      .split("\n")
      .map((line) => (line.includes(`"#${p}-ani"`) ? line.replace(/\b([xy]): (-?\d+(?:\.\d+)?)/g, (_, k, n) => `${k}: ${Number(n) + 85}`) : line))
      .join("\n");
    const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="-177.5 40 825 390" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">${art.bg}
    <g id="${p}-ani" style="opacity:0"><g transform="translate(-113 -113) scale(1.125)">${CHAR[kind](p)}</g></g>
    ${art.fg}</svg>`;
    return { svg, lines: script };
  };
}

export const HOME_SCENES = Object.fromEntries(HABITATS.map((kind) => [`home-${kind}`, homeScene(kind)]));

// The drawn animal as a small moving icon (the closing screen's rows), as a scene of the stage contract: it pops in,
// then does what it does at home (wings, ears, tail, arm, belly, blinking) until the card leaves.
function iconScene(kind) {
  return (p, t) => {
    const T = t.at + 0.3;
    const idle = (from, step) => Math.max(1, Math.ceil((t.leave - from) / step));
    const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"><g id="${p}-icon" style="opacity:0">${CHAR[kind](p)}</g></svg>`;
    const lines = `      tl.fromTo("#${p}-icon", { opacity: 0, scale: 0.4, svgOrigin: "100 190" }, { opacity: 1, scale: 1, svgOrigin: "100 190", duration: 0.5, ease: "back.out(1.7)" }, ${r3(t.at)});${ANIMATE[kind](p, T, idle)}`;
    return { svg, lines };
  };
}

export const ICON_SCENES = Object.fromEntries(HABITATS.map((kind) => [`icon-${kind}`, iconScene(kind)]));

// Just the drawn animal, for a small icon (the closing screen's rows).
export function characterSvg(kind, pid) {
  if (!CHAR[kind]) throw new Error(`Unknown habitat "${kind}"`);
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">${CHAR[kind](pid)}</svg>`;
}
