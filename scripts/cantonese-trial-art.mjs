// Draws the little flat illustrations of the Cantonese trial lesson (autoclass-video/lessons/cantonese-trial-daily-life.json)
// as transparent PNGs in autoclass-video/media/ (ct-*.png). Run: node scripts/cantonese-trial-art.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const OUT = new URL("../autoclass-video/media/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const INK = "#3b2a4a";
const st = `stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">${body}</svg>`;
const shadow = `<ellipse cx="300" cy="548" rx="190" ry="22" fill="#3b2a4a" opacity=".13"/>`;
const ice = (x, y, r = 0) => `<rect x="${x}" y="${y}" width="52" height="52" rx="10" fill="#e6f6ff" stroke="#6aa9c9" stroke-width="5" transform="rotate(${r} ${x + 26} ${y + 26})"/>`;
const cup = (fill, extra = "") => `
  ${shadow}
  <path d="M385 80 L420 20" ${st} fill="none"/><path d="M385 80 L420 20" stroke="#e8458b" stroke-width="12" stroke-linecap="round"/>
  <path d="M165 120 H435 L400 530 Q398 548 380 548 H220 Q202 548 200 530 Z" fill="#fff8ee" ${st}/>
  <path d="M175 215 H425 L400 520 Q398 538 380 538 H220 Q202 538 200 520 Z" fill="${fill}"/>
  <path d="M165 120 H435" ${st}/>${extra}`;


// A pitch chart with five levels (Chao tone letters): `pts` are [0..1 across, level 1..5].
function tone(color, pts, label) {
  const X = (t) => 120 + t * 360, Y = (lv) => 500 - (lv - 1) * 85;
  const lines = [1, 2, 3, 4, 5].map((lv) => `<path d="M80 ${Y(lv)} H520" stroke="#d7cbe6" stroke-width="5" stroke-dasharray="4 14" stroke-linecap="round"/><text x="52" y="${Y(lv) + 10}" font-size="30" font-family="sans-serif" fill="#8a7a99" text-anchor="middle">${lv}</text>`).join("");
  const [a, b] = pts;
  return svg(`<rect x="20" y="40" width="560" height="520" rx="40" fill="#fff" ${st}/>${lines}
    <path d="M${X(a[0])} ${Y(a[1])} L${X(b[0])} ${Y(b[1])}" stroke="${color}" stroke-width="30" stroke-linecap="round"/>
    <circle cx="${X(a[0])}" cy="${Y(a[1])}" r="26" fill="${color}" ${st}/>
    <text x="440" y="120" font-size="92" font-family="sans-serif" font-weight="900" fill="${color}" text-anchor="middle">${label}</text>`);
}

const art = {
  milktea: svg(cup("#c98a4d", `${ice(228, 250, -8)}${ice(300, 300, 10)}${ice(236, 370, 6)}<path d="M225 150 q75 -30 150 0" stroke="#fff" stroke-width="8" fill="none" opacity=".6" stroke-linecap="round"/>`)),
  noice: svg(`${cup("#c98a4d")}<g transform="translate(300 330)"><rect x="-70" y="-70" width="140" height="140" rx="22" fill="#e6f6ff" stroke="#6aa9c9" stroke-width="6"/><path d="M-110 -110 L110 110 M110 -110 L-110 110" stroke="#e23d3d" stroke-width="22" stroke-linecap="round"/></g>`),
  yinyang: svg(`${shadow}
    <g transform="translate(60 120) scale(.62)">${cup("#d9a566").replace(shadow, "")}</g>
    <g transform="translate(250 120) scale(.62)">${cup("#6b3f22").replace(shadow, "")}</g>`),
  noodles: svg(`${shadow}
    <ellipse cx="300" cy="400" rx="250" ry="120" fill="#fff" ${st}/><ellipse cx="300" cy="390" rx="195" ry="82" fill="#fdf2dd"/>
    <path d="M150 380 q40 -60 80 0 t80 0 t80 0 t60 -20 M170 410 q40 -50 80 0 t80 0 t80 0" stroke="#e7b44c" stroke-width="16" fill="none" stroke-linecap="round"/>
    <rect x="215" y="340" width="70" height="26" rx="12" fill="#8b4a2b" transform="rotate(-12 250 353)"/><rect x="320" y="352" width="70" height="26" rx="12" fill="#8b4a2b" transform="rotate(10 355 365)"/>
    <circle cx="290" cy="395" r="12" fill="#58b368"/><circle cx="350" cy="420" r="11" fill="#58b368"/>
    <path d="M240 250 q-20 -40 0 -70 M300 240 q-20 -40 0 -70 M360 250 q-20 -40 0 -70" stroke="#b9a8c9" stroke-width="10" fill="none" stroke-linecap="round" opacity=".7"/>`),
  bill: svg(`${shadow}
    <path d="M170 40 H430 V520 L400 495 L370 520 L340 495 L310 520 L280 495 L250 520 L220 495 L190 520 L170 505 Z" fill="#fff" ${st}/>
    <rect x="215" y="100" width="170" height="16" rx="8" fill="#cfc3dd"/><rect x="215" y="150" width="120" height="16" rx="8" fill="#cfc3dd"/>
    <rect x="215" y="200" width="150" height="16" rx="8" fill="#cfc3dd"/><rect x="215" y="250" width="100" height="16" rx="8" fill="#cfc3dd"/>
    <path d="M215 320 H385" stroke="${INK}" stroke-width="5" stroke-dasharray="14 12"/>
    <text x="300" y="420" font-size="96" text-anchor="middle" font-weight="800" fill="#b5379a" font-family="sans-serif">$</text>`),
  mtr: svg(`${shadow}
    <rect x="110" y="110" width="380" height="380" rx="70" fill="#f4f1fa" ${st}/>
    <rect x="110" y="110" width="380" height="95" rx="70" fill="#d6372f"/><rect x="110" y="160" width="380" height="45" fill="#d6372f"/>
    <rect x="150" y="225" width="130" height="115" rx="20" fill="#bfe6f7" ${st}/><rect x="320" y="225" width="130" height="115" rx="20" fill="#bfe6f7" ${st}/>
    <circle cx="190" cy="425" r="26" fill="#ffe27a" ${st}/><circle cx="410" cy="425" r="26" fill="#ffe27a" ${st}/>
    <path d="M110 520 H490" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>`),
  octopus: svg(`${shadow}
    <rect x="95" y="150" width="410" height="270" rx="36" fill="#fdeb6d" ${st} transform="rotate(-6 300 285)"/>
    <g transform="rotate(-6 300 285)"><circle cx="300" cy="285" r="78" fill="#fff" ${st}/>
    <path d="M300 215 a70 70 0 0 1 0 140 M300 235 a50 50 0 0 1 0 100 M300 255 a30 30 0 0 1 0 60" stroke="#e8458b" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M135 200 h110 M135 370 h110 M355 200 h110 M355 370 h110" stroke="${INK}" stroke-width="6" stroke-linecap="round" opacity=".35"/></g>
    <path d="M440 120 q30 -30 60 0 M455 90 q45 -50 95 0" stroke="#58b368" stroke-width="12" fill="none" stroke-linecap="round"/>`),
  taxi: svg(`${shadow}
    <path d="M70 380 Q70 300 150 295 L200 205 Q215 180 245 180 H355 Q385 180 400 205 L450 295 Q530 300 530 380 V440 H70 Z" fill="#e23d3d" ${st}/>
    <path d="M215 215 H385 L425 290 H175 Z" fill="#bfe6f7" ${st}/><path d="M300 215 V290" ${st}/>
    <rect x="255" y="140" width="90" height="42" rx="12" fill="#fff" ${st}/><text x="300" y="172" font-size="26" text-anchor="middle" font-weight="800" fill="${INK}" font-family="sans-serif">TAXI</text>
    <circle cx="175" cy="440" r="48" fill="${INK}"/><circle cx="175" cy="440" r="20" fill="#ccc"/><circle cx="425" cy="440" r="48" fill="${INK}"/><circle cx="425" cy="440" r="20" fill="#ccc"/>
    <rect x="85" y="340" width="56" height="26" rx="12" fill="#ffe27a" ${st}/><rect x="459" y="340" width="56" height="26" rx="12" fill="#ffe27a" ${st}/>`),
  price: svg(`${shadow}
    <path d="M120 300 L300 80 H500 V280 L320 500 Q300 520 280 500 L120 340 Q108 318 120 300 Z" fill="#ffe27a" ${st}/>
    <circle cx="440" cy="140" r="22" fill="#fff" ${st}/>
    <text x="320" y="330" font-size="150" text-anchor="middle" font-weight="900" fill="#e23d3d" font-family="sans-serif" transform="rotate(-38 320 300)">$?</text>`),
  card: svg(`${shadow}
    <rect x="80" y="170" width="440" height="270" rx="34" fill="#7f4fb0" ${st}/>
    <rect x="80" y="225" width="440" height="58" fill="${INK}"/><rect x="125" y="340" width="150" height="26" rx="13" fill="#e8d9f6"/><rect x="125" y="385" width="100" height="20" rx="10" fill="#e8d9f6"/>
    <rect x="395" y="330" width="80" height="58" rx="12" fill="#fdeb6d" ${st}/>`),
  rice: svg(`${shadow}
    <ellipse cx="300" cy="400" rx="250" ry="115" fill="#fff" ${st}/><ellipse cx="300" cy="392" rx="195" ry="80" fill="#fbf6ea"/>
    <path d="M160 390 Q300 250 440 390 Z" fill="#fff" ${st}/>
    <path d="M200 395 q50 -55 100 -20 t100 20 L420 440 Q300 470 180 440 Z" fill="#b4531f"/>
    <circle cx="260" cy="385" r="14" fill="#58b368"/><circle cx="345" cy="400" r="13" fill="#58b368"/><circle cx="395" cy="378" r="10" fill="#f6c049"/>`),
  bun: svg(`${shadow}
    <ellipse cx="300" cy="390" rx="235" ry="115" fill="#e9a94b" ${st}/><ellipse cx="300" cy="360" rx="190" ry="78" fill="#f4c76a"/>
    <path d="M170 350 l55 -25 M250 335 l55 -20 M330 335 l55 -20 M215 390 l55 -22 M300 392 l55 -20" stroke="#c9801f" stroke-width="10" stroke-linecap="round"/>
    <rect x="235" y="300" width="130" height="62" rx="14" fill="#ffe96b" ${st} transform="rotate(-6 300 330)"/>`),
  hello: svg(`${shadow}
    <circle cx="300" cy="290" r="210" fill="#fff3c4" ${st}/>
    <circle cx="225" cy="250" r="26" fill="${INK}"/><circle cx="375" cy="250" r="26" fill="${INK}"/>
    <circle cx="215" cy="240" r="9" fill="#fff"/><circle cx="365" cy="240" r="9" fill="#fff"/>
    <path d="M200 340 Q300 450 400 340" ${st} fill="none"/><circle cx="170" cy="330" r="30" fill="#ffb3c7" opacity=".7"/><circle cx="430" cy="330" r="30" fill="#ffb3c7" opacity=".7"/>`),
  bowl: svg(`${shadow}
    <path d="M90 270 H510 Q500 440 380 495 H220 Q100 440 90 270 Z" fill="#fff" ${st}/><path d="M118 270 H482 Q474 330 440 330 H160 Q126 330 118 270 Z" fill="#f4e3b8"/>
    <path d="M150 270 q60 -80 120 0 t120 0 t60 -20" fill="#fbf6ea" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M230 215 q-18 -40 0 -70 M300 205 q-18 -40 0 -70 M370 215 q-18 -40 0 -70" stroke="#b9a8c9" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M440 90 L520 300 M470 80 L540 280" ${st} fill="none"/>`),
  // ---- second set: tones, greetings, shopping, minibus, Lango ----
  tone1: tone("#e8458b", [[0, 5], [1, 5]], "55"),
  tone4: tone("#2f9bd0", [[0, 2], [1, 1]], "21"),
  tone5: tone("#58b368", [[0, 2], [1, 3]], "23"),
  tone6: tone("#f08a24", [[0, 2], [1, 2]], "22"),
  sunrise: svg(`<rect x="60" y="120" width="480" height="420" rx="40" fill="#cfeaff" ${st}/>
    <circle cx="300" cy="400" r="120" fill="#ffd34d" ${st}/>
    <g stroke="#f6a21a" stroke-width="14" stroke-linecap="round"><path d="M300 215 V175 M180 255 L152 227 M420 255 L448 227 M130 340 H92 M470 340 H508"/></g>
    <rect x="60" y="400" width="480" height="140" rx="0" fill="#6fcf8f" ${st}/>
    <path d="M60 400 H540" ${st}/>
    <ellipse cx="170" cy="190" rx="60" ry="26" fill="#fff" ${st}/><ellipse cx="440" cy="170" rx="50" ry="22" fill="#fff" ${st}/>`),
  walk: svg(`${shadow}
    <circle cx="300" cy="150" r="62" fill="#ffd9b0" ${st}/><path d="M244 135 Q300 70 356 135 Q330 112 300 112 Q268 112 244 135Z" fill="#3b2a4a"/>
    <circle cx="282" cy="156" r="7" fill="${INK}"/><circle cx="326" cy="156" r="7" fill="${INK}"/><path d="M286 182 Q304 196 322 182" ${st} fill="none"/>
    <path d="M300 212 L300 360" stroke="#7f4fb0" stroke-width="64" stroke-linecap="round"/>
    <path d="M300 360 L230 520 M300 360 L385 500" stroke="#3b2a4a" stroke-width="40" stroke-linecap="round"/>
    <path d="M280 240 L205 330 M320 240 L395 310" stroke="#ffd9b0" stroke-width="34" stroke-linecap="round"/>`),
  thanks: svg(`${shadow}
    <path d="M90 90 H510 Q540 90 540 120 V380 Q540 410 510 410 H300 L190 500 V410 H90 Q60 410 60 380 V120 Q60 90 90 90Z" fill="#fff" ${st}/>
    <path d="M300 340 C170 260 210 160 300 235 C390 160 430 260 300 340Z" fill="#e8458b" ${st}/>
    <path d="M470 150 l10 -30 l10 30 l30 10 l-30 10 l-10 30 l-10 -30 l-30 -10Z" fill="#f6c049"/>`),
  nothanks: svg(`${shadow}
    <path d="M150 220 H450 L475 520 H125 Z" fill="#ffe27a" ${st}/><path d="M220 220 Q220 110 300 110 Q380 110 380 220" ${st} fill="none"/>
    <circle cx="300" cy="360" r="140" fill="none" stroke="#e23d3d" stroke-width="30"/><path d="M200 460 L400 260" stroke="#e23d3d" stroke-width="30" stroke-linecap="round"/>`),
  bargain: svg(`${shadow}
    <path d="M100 290 L280 80 H500 V300 L320 510 Q300 530 280 510 L100 330 Q88 308 100 290Z" fill="#ffe27a" ${st}/>
    <circle cx="430" cy="150" r="22" fill="#fff" ${st}/>
    <path d="M320 230 V380 M260 330 L320 400 L380 330" stroke="#e23d3d" stroke-width="30" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
  coins: svg(`${shadow}
    ${[[230, 430], [380, 440], [300, 330], [235, 215]].map(([x, y]) => `<ellipse cx="${x}" cy="${y + 26}" rx="115" ry="38" fill="#c9941f" ${st}/><ellipse cx="${x}" cy="${y}" rx="115" ry="38" fill="#ffd34d" ${st}/><ellipse cx="${x}" cy="${y}" rx="70" ry="20" fill="none" stroke="#c9941f" stroke-width="6"/>`).join("")}`),
  minibus: svg(`${shadow}
    <path d="M60 400 V230 Q60 170 120 170 H430 Q480 170 510 250 L540 330 V440 H60Z" fill="#fff" ${st}/>
    <path d="M60 170 H430 Q480 170 510 250 H60Z" fill="#3aa35a" ${st}/>
    <rect x="95" y="260" width="110" height="80" rx="14" fill="#bfe6f7" ${st}/><rect x="225" y="260" width="110" height="80" rx="14" fill="#bfe6f7" ${st}/><path d="M360 260 H470 L500 330 H360Z" fill="#bfe6f7" ${st}/>
    <circle cx="170" cy="440" r="46" fill="${INK}"/><circle cx="170" cy="440" r="18" fill="#ccc"/><circle cx="440" cy="440" r="46" fill="${INK}"/><circle cx="440" cy="440" r="18" fill="#ccc"/>
    <rect x="200" y="100" width="170" height="50" rx="12" fill="#ffe27a" ${st}/><text x="285" y="138" font-size="34" text-anchor="middle" font-weight="800" fill="${INK}" font-family="sans-serif">STOP</text>`),
  chat: svg(`${shadow}
    <path d="M60 90 H340 Q370 90 370 120 V260 Q370 290 340 290 H200 L130 350 V290 H90 Q60 290 60 260 V120 Q60 90 60 90Z" fill="#cfe8ff" ${st}/>
    <path d="M250 270 H520 Q550 270 550 300 V430 Q550 460 520 460 H480 V520 L420 460 H280 Q250 460 250 430 V300 Q250 270 250 270Z" fill="#ffd9ec" ${st}/>
    <circle cx="140" cy="190" r="14" fill="${INK}"/><circle cx="200" cy="190" r="14" fill="${INK}"/><circle cx="260" cy="190" r="14" fill="${INK}"/>
    <text x="400" y="400" font-size="130" text-anchor="middle" font-weight="900" fill="#b5379a" font-family="sans-serif">?</text>`),
  phone: svg(`${shadow}
    <rect x="170" y="40" width="260" height="510" rx="46" fill="#3b2a4a" ${st}/><rect x="192" y="95" width="216" height="390" rx="14" fill="#f4eaff"/>
    <circle cx="300" cy="290" r="70" fill="#b5379a"/><path d="M282 255 L340 290 L282 325Z" fill="#fff"/>
    <rect x="270" y="62" width="60" height="10" rx="5" fill="#8a7a99"/>`),
  books: svg(`${shadow}
    <rect x="110" y="400" width="380" height="90" rx="14" fill="#2f9bd0" ${st}/><rect x="140" y="300" width="330" height="90" rx="14" fill="#e8458b" ${st}/><rect x="100" y="200" width="360" height="90" rx="14" fill="#f6c049" ${st}/>
    <rect x="140" y="425" width="120" height="14" rx="7" fill="#fff" opacity=".7"/><rect x="170" y="325" width="120" height="14" rx="7" fill="#fff" opacity=".7"/><rect x="130" y="225" width="120" height="14" rx="7" fill="#fff" opacity=".7"/>`),
};

for (const [name, body] of Object.entries(art)) {
  await sharp(Buffer.from(body)).resize(600, 600).png().toFile(`${OUT}ct-${name}.png`);
  console.log("ct-" + name + ".png");
}
