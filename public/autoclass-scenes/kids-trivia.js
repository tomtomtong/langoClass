// Full-stage diagrams for the Cantonese kids' trivia lessons. The reveal starts at "go",
// after Tommy's countdown. Keep the teaching detail in the middle, clear of the fact overlays.
const INK = "#302942";
const PAPER = "#fff7e5";

function diagram(p, t, { top, bottom, art, reveal, still, idle }) {
  const svg = `<svg id="${p}-scene" class="scene-svg" viewBox="0 0 1100 520" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="${p}-sky" x2="0" y2="1">
        <stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/>
      </linearGradient>
      <pattern id="${p}-paper" width="26" height="26" patternUnits="userSpaceOnUse">
        <circle cx="4" cy="4" r="1.4" fill="#fff" opacity=".14"/>
      </pattern>
    </defs>
    <rect width="1100" height="520" fill="url(#${p}-sky)"/>
    <rect width="1100" height="520" fill="url(#${p}-paper)"/>
    <g stroke-linejoin="round" stroke-linecap="round" font-family="system-ui, sans-serif" font-weight="800">${art}</g>
  </svg>`;
  const revealStillAt = t.go + still;
  const lines = [
    `tl.fromTo("#${p}-scene", { opacity: 0 }, { opacity: 1, duration: 0.35 }, ${t.at});`,
    ...reveal,
    // During practice, keep the revealed comparison visible and give it a quiet idle motion.
    ...(t.revealed ? [`tl.to("#${p}-${idle}", { opacity: .55, duration: 1.2, yoyo: true, repeat: 39, ease: "sine.inOut" }, ${revealStillAt});`] : []),
  ].join("\n");
  return { svg, lines, revealStillAt };
}

function heartPump(p, t) {
  const g = t.go;
  const vessels = [
    "M486 225 C427 218 405 183 362 179 C322 176 310 161 285 151",
    "M489 244 C419 235 421 286 359 282 Q313 279 279 315",
    "M605 222 C670 214 691 181 735 178 Q772 176 817 146",
    "M607 249 C668 234 690 284 737 280 Q780 279 822 311",
  ];
  const heart = "M546 300 C526 280 473 249 471 209 C468 172 510 155 546 186 C578 151 624 167 625 208 C627 247 574 286 546 300Z";
  return diagram(p, t, {
    top: "#562d52", bottom: "#c97079", still: 3.1, idle: "flow",
    art: `
      <ellipse cx="550" cy="228" rx="334" ry="151" fill="#f28c99" opacity=".17"/>
      <ellipse cx="550" cy="228" rx="249" ry="126" fill="none" stroke="#ffd8ce" stroke-width="2" opacity=".35"/>
      ${vessels.map((d) => `<path d="${d}" fill="none" stroke="#76385f" stroke-width="21"/><path d="${d}" fill="none" stroke="#e88191" stroke-width="11"/>`).join("")}
      <g id="${p}-flow" fill="none" stroke="#ffe98d" stroke-width="7" opacity="0">
        ${vessels.map((d) => `<path d="${d}" pathLength="1" stroke-dasharray=".11 .15"/>`).join("")}
      </g>
      <g id="${p}-heart">
        <path d="${heart}" fill="#ef637d" stroke="${INK}" stroke-width="7"/>
        <path d="M490 208 C489 189 509 179 525 187" fill="none" stroke="#ffb9bc" stroke-width="8"/>
        <path d="M488 226 H517 L530 207 L546 250 L561 219 L571 226 H606" fill="none" stroke="${PAPER}" stroke-width="5"/>
      </g>
      <g id="${p}-count" opacity="0">
        <rect x="671" y="193" width="238" height="65" rx="32" fill="${PAPER}" stroke="${INK}" stroke-width="4"/>
        <text x="790" y="235" fill="${INK}" text-anchor="middle" font-size="27">一日約 10 萬下</text>
      </g>`,
    reveal: [
      `tl.to("#${p}-heart", { scale: 1.15, svgOrigin: "546 222", duration: .28, ease: "sine.inOut", repeat: 7, yoyo: true }, ${g});`,
      `tl.to("#${p}-flow", { opacity: 1, duration: .22 }, ${g + .2});`,
      `tl.to("#${p}-flow path", { attr: { "stroke-dashoffset": -1 }, duration: 2.7, ease: "none" }, ${g + .2});`,
      `tl.to("#${p}-count", { opacity: 1, duration: .4 }, ${g + 1.5});`,
      `tl.to("#${p}-flow", { opacity: .8, duration: .3 }, ${g + 2.8});`,
    ],
  });
}

function bonesJoin(p, t) {
  const g = t.go;
  // The two drawn skull plates are an example of fusion, not a count of skull bones.
  const leftPlate = "M540 161 C456 154 418 204 435 254 Q459 287 540 279 L546 258 L534 238 L547 216 L536 196Z";
  const rightPlate = "M540 161 C624 154 662 204 645 254 Q621 287 540 279 L546 258 L534 238 L547 216 L536 196Z";
  return diagram(p, t, {
    top: "#294f58", bottom: "#518b87", still: 3.5, idle: "halo",
    art: `
      <ellipse cx="540" cy="221" rx="188" ry="122" fill="#b5e2cf" opacity=".15"/>
      <ellipse id="${p}-halo" cx="540" cy="221" rx="221" ry="144" fill="none" stroke="#b5e2cf" stroke-width="2" opacity=".28"/>
      <g transform="translate(-42 0)"><path id="${p}-left" d="${leftPlate}" fill="#ffdea7" stroke="${INK}" stroke-width="6"/></g>
      <g transform="translate(42 0)"><path id="${p}-right" d="${rightPlate}" fill="#fff0ca" stroke="${INK}" stroke-width="6"/></g>
      <g id="${p}-joined" opacity="0">
        <path d="M540 161 C456 154 418 204 435 254 Q459 287 540 279 Q621 287 645 254 C662 204 624 154 540 161Z" fill="#ffe6b1" stroke="${INK}" stroke-width="6"/>
        <path d="M544 174 L539 195 L550 216 L537 237 L549 258 L543 270" fill="none" stroke="#aa7156" stroke-width="4" stroke-dasharray="6 8"/>
        <path d="M454 212 Q469 178 511 176" fill="none" stroke="#fff8dc" stroke-width="8"/>
      </g>
      <g id="${p}-baby" opacity="0">
        <rect x="218" y="190" width="145" height="69" rx="27" fill="${PAPER}"/>
        <text x="290" y="219" fill="${INK}" text-anchor="middle" font-size="19">BB</text>
        <text x="290" y="246" fill="${INK}" text-anchor="middle" font-size="25">約 300</text>
      </g>
      <g id="${p}-adult" opacity="0">
        <rect x="720" y="190" width="145" height="69" rx="27" fill="${PAPER}"/>
        <text x="792" y="219" fill="${INK}" text-anchor="middle" font-size="19">大人</text>
        <text x="792" y="246" fill="${INK}" text-anchor="middle" font-size="25">206</text>
      </g>`,
    reveal: [
      `tl.to("#${p}-baby", { opacity: 1, duration: .35 }, ${g});`,
      `tl.to("#${p}-left", { x: 42, duration: 1.6, ease: "sine.inOut" }, ${g + .4});`,
      `tl.to("#${p}-right", { x: -42, duration: 1.6, ease: "sine.inOut" }, ${g + .4});`,
      `tl.to("#${p}-joined", { opacity: 1, duration: .4 }, ${g + 2});`,
      `tl.set("#${p}-left, #${p}-right", { opacity: 0 }, ${g + 2.4});`,
      `tl.to("#${p}-adult", { opacity: 1, duration: .4 }, ${g + 2.5});`,
    ],
  });
}

function soundInVacuum(p, t) {
  const g = t.go;
  const panels = [
    { id: "air", x: 228, color: "#285c73", label: "有空氣", dot: "#9af5e5" },
    { id: "vacuum", x: 570, color: "#343257", label: "真空", dot: "#ffc583" },
  ];
  return diagram(p, t, {
    top: "#151b3d", bottom: "#47497a", still: 3.5, idle: "air-result",
    art: panels.map(({ id, x, color, label, dot }) => `
      <g transform="translate(${x} 140)">
        <rect width="302" height="167" rx="28" fill="${color}" stroke="#b1bde4" stroke-width="3"/>
        <text x="151" y="36" fill="#fff" font-size="25" text-anchor="middle">${label}</text>
        <g id="${p}-${id}-source">
          <path d="M29 79 H45 L68 62 V120 L45 104 H29Z" fill="#e2edff" stroke="${INK}" stroke-width="4"/>
        </g>
        <path d="M263 68 C238 55 228 82 239 95 C251 106 244 116 254 120 Q269 124 267 110 M250 87 Q256 72 263 84" fill="none" stroke="#e2edff" stroke-width="6"/>
        ${id === "air" ? `<g fill="${dot}" opacity=".65">${[0, 1, 2].map((row) =>
          [99, 123, 147, 171, 195, 219].map((cx, i) => `<circle cx="${cx}" cy="${71 + row * 18 + (i % 2) * 4}" r="3"/>`).join("")
        ).join("")}</g>` : ""}
        <g id="${p}-${id}-result" fill="none" stroke="${dot}" stroke-width="5" opacity="0">
          ${id === "air"
            ? '<path d="M82 75 Q102 91 82 107 M118 69 Q142 91 118 113 M157 65 Q185 91 157 117 M195 60 Q224 91 195 122"/>'
            : '<path d="M137 79 L164 105 M164 79 L137 105"/>'}
        </g>
      </g>`).join(""),
    reveal: [
      `tl.to("#${p}-air-source, #${p}-vacuum-source", { x: 5, duration: .18, repeat: 5, yoyo: true }, ${g});`,
      `tl.fromTo("#${p}-air-result path", { attr: { pathLength: 1, "stroke-dasharray": 1, "stroke-dashoffset": 1 } }, { attr: { "stroke-dashoffset": 0 }, duration: 1.3 }, ${g + .15});`,
      `tl.to("#${p}-air-result", { opacity: 1, duration: .2 }, ${g + .1});`,
      `tl.to("#${p}-vacuum-result", { opacity: 1, duration: .4 }, ${g + 1.15});`,
      `tl.to("#${p}-air-result", { opacity: .65, duration: .38, repeat: 3, yoyo: true }, ${g + 1.8});`,
    ],
  });
}

function lightningHeat(p, t) {
  const g = t.go;
  const thermometer = (x, id, height, color) => `<g transform="translate(${x} 0)">
      <rect x="-12" y="142" width="24" height="147" rx="12" fill="#fbf5ff" stroke="${INK}" stroke-width="4"/>
      <rect id="${p}-${id}" x="-6" y="${282 - height}" width="12" height="${height}" rx="6" fill="${color}" opacity="0"/>
      <circle cx="0" cy="286" r="17" fill="${color}" stroke="${INK}" stroke-width="4"/>
    </g>`;
  return diagram(p, t, {
    top: "#263756", bottom: "#7787a5", still: 3.8, idle: "heat",
    art: `
      <path d="M0 429 Q170 383 360 435 T690 429 T1100 412 V520 H0Z" fill="#405d68"/>
      <path d="M0 464 Q225 422 410 462 T790 455 T1100 457 V520 H0Z" fill="#344a5d"/>
      <circle cx="305" cy="205" r="64" fill="#ffd16c" opacity=".14"/>
      <circle cx="305" cy="205" r="42" fill="#ffd16c" stroke="${INK}" stroke-width="5"/>
      <path d="M305 147 V135 M305 263 V275 M247 205 H235 M363 205 H375 M264 164 L254 154 M346 164 L356 154 M264 246 L254 256 M346 246 L356 256" stroke="#ffd16c" stroke-width="5"/>
      <path d="M564 167 Q545 138 580 127 Q596 96 633 108 Q659 75 693 106 Q752 92 753 138 Q781 161 741 172Z" fill="#c8d3e9" stroke="${INK}" stroke-width="6"/>
      <path id="${p}-bolt" d="M658 170 L615 231 H650 L621 311 L707 211 H669 L699 170Z" fill="#fce282" stroke="${INK}" stroke-width="5" opacity="0"/>
      <g id="${p}-heat" fill="none" stroke="#ffcb86" stroke-width="4" opacity="0">
        <path d="M594 213 Q578 227 593 242 Q603 252 587 269 M711 231 Q729 246 712 257 Q700 269 714 284"/>
      </g>
      ${thermometer(414, "sun-level", 26, "#ffb45e")}
      ${thermometer(802, "bolt-level", 134, "#fa7f68")}
      <g id="${p}-sun-temp" opacity="0">
        <rect x="260" y="306" width="193" height="40" rx="20" fill="${PAPER}"/>
        <text x="356" y="332" fill="${INK}" text-anchor="middle" font-size="20">太陽表面約 5,500°C</text>
      </g>
      <g id="${p}-bolt-temp" opacity="0">
        <rect x="682" y="306" width="217" height="40" rx="20" fill="${PAPER}"/>
        <text x="790" y="332" fill="${INK}" text-anchor="middle" font-size="20">空氣可達 30,000°C</text>
      </g>`,
    reveal: [
      `tl.fromTo("#${p}-sun-level", { opacity: 1, scaleY: 0, svgOrigin: "414 282" }, { immediateRender: false, scaleY: 1, duration: .75 }, ${g});`,
      `tl.to("#${p}-sun-temp", { opacity: 1, duration: .35 }, ${g + .5});`,
      `tl.to("#${p}-bolt", { opacity: 1, duration: .4 }, ${g + .8});`,
      `tl.to("#${p}-heat", { opacity: 1, duration: .35 }, ${g + 1.1});`,
      `tl.fromTo("#${p}-bolt-level", { opacity: 1, scaleY: 0, svgOrigin: "802 282" }, { immediateRender: false, scaleY: 1, duration: 1.65 }, ${g + 1.15});`,
      `tl.to("#${p}-bolt-temp", { opacity: 1, duration: .4 }, ${g + 2.5});`,
    ],
  });
}

export const KIDS_TRIVIA_SCENES = {
  "kt-heart-pump": heartPump,
  "kt-bones-join": bonesJoin,
  "kt-sound-vacuum": soundInVacuum,
  "kt-lightning-heat": lightningHeat,
};
