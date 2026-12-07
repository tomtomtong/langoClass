// The little Hong Kong street of the autoclass `city` scene (lib/autoclass-script.mjs, kind "city"): an
// isometric diorama drawn as one inline SVG, so a camera zoom stays sharp however far it goes in.
// The live player shows the whole street first, then LangoCity.zoomTo() moves the viewBox onto a spot
// (a shopfront) in one slow, steady move. Nothing here loops except a little steam and a bobbing pin,
// and both stop under prefers-reduced-motion (public/autoclass-live.css).
//
// World coordinates: x runs right-down and y left-down on the screen, z up; one unit is S pixels.
// Each wall is drawn in its own flat frame (front() / side()) so a sign, a window or a line of text is
// drawn upright and the matrix skews it onto the wall.
(() => {
  const VB_W = 1100;
  const VB_H = 620;
  const S = 44;
  const CX = Math.cos(Math.PI / 6);
  const SY = 0.5;
  const OX = 470;
  const OY = 170;
  const INK = "#2b2233";
  const FONT = "'PingFang HK','Noto Sans TC','Microsoft JhengHei','Heiti TC',sans-serif";
  const f = (n) => Math.round(n * 100) / 100;

  const P = (x, y, z = 0) => [OX + (x - y) * CX * S, OY + (x + y) * SY * S - z * S];
  const pts = (list) => list.map(([x, y, z]) => P(x, y, z).map(f).join(",")).join(" ");
  const poly = (list, fill, sw = 1.6) => `<polygon points="${pts(list)}" fill="${fill}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  const flat = (list, fill) => `<polygon points="${pts(list)}" fill="${fill}"/>`;

  // A solid block: top, the face towards +y (left on screen) and the face towards +x (right).
  function box(x, y, z, w, d, h, c, sw = 1.6) {
    return [
      poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], c.left, sw),
      poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], c.right, sw),
      poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], c.top, sw),
    ].join("");
  }

  // A flat drawing frame on the wall facing +y: u along x, v down from the wall's top, both in world units.
  function front(x0, y1, zTop, inner) {
    const [px, py] = P(x0, y1, zTop);
    return `<g transform="matrix(${f(CX * S)} ${f(SY * S)} 0 ${S} ${f(px)} ${f(py)})">${inner}</g>`;
  }
  // The same on the wall facing +x: u runs towards -y (rightwards on the screen).
  function side(x1, yMax, zTop, inner) {
    const [px, py] = P(x1, yMax, zTop);
    return `<g transform="matrix(${f(CX * S)} ${f(-SY * S)} 0 ${S} ${f(px)} ${f(py)})">${inner}</g>`;
  }

  const SW = 0.04; // ink width in wall units (about 1.7px)
  const rect = (u, v, w, h, fill, sw = SW, extra = "") => `<rect x="${u}" y="${v}" width="${w}" height="${h}" fill="${fill}" stroke="${sw ? INK : "none"}" stroke-width="${sw}" stroke-linejoin="round" ${extra}/>`;
  const text = (u, v, t, size, fill, extra = "") => `<text x="${u}" y="${v}" font-size="${size}" font-weight="800" fill="${fill}" text-anchor="middle" font-family="${FONT}" ${extra}>${t}</text>`;

  const PALETTES = {
    peach: { top: "#ffd8c2", left: "#f7b794", right: "#cf8664" },
    blue: { top: "#d4eaf1", left: "#a9d3e0", right: "#74a3b6" },
    green: { top: "#e8f2cd", left: "#c9e08f", right: "#8fb25f" },
    cream: { top: "#fff4d9", left: "#fdebc0", right: "#d6b480" },
  };

  // A plain Hong Kong block: rows of windows, some with an air-conditioner, a shutter on the ground floor.
  function tenement(x0, y0, w, d, h, pal, shutter, entrance = false) {
    let out = box(x0, y0, 0, w, d, h, pal);
    const floors = Math.max(1, Math.floor((h - 1) / 0.95));
    let wall = "";
    for (let fl = 0; fl < floors; fl++) {
      for (let i = 0; i < Math.floor(w / 0.7); i++) {
        const u = 0.22 + i * 0.7;
        const v = 0.2 + fl * 0.95;
        wall += rect(u, v, 0.42, 0.55, "#8fc1d6") + rect(u, v + 0.55, 0.42, 0.14, "#e9e2d4", 0.03);
        if ((i + fl) % 3 === 1) wall += rect(u + 0.04, v + 0.72, 0.34, 0.16, "#f1ece0", 0.03);
      }
    }
    if (entrance) {
      // a lobby: glass door, the house number, a lantern, post boxes and a notice board
      wall += rect(0.12, h - 0.9, w - 0.24, 0.9, "#d9c7b0", SW);
      wall += rect(0.72, h - 0.86, 0.62, 0.86, "#9b4a32", 0.045) + rect(0.8, h - 0.78, 0.46, 0.42, "#bfe3ee", 0.03) + `<circle cx="1.24" cy="${h - 0.3}" r="0.035" fill="#ffd54a" stroke="${INK}" stroke-width="0.02"/>`;
      wall += rect(0.78, h - 1.08, 0.5, 0.2, "#fff6e8", 0.03) + text(1.03, h - 0.93, "88號", 0.14, "#8a2a24");
      wall += `<circle cx="0.55" cy="${h - 1.0}" r="0.1" fill="#d8453b" stroke="${INK}" stroke-width="0.03"/>`;
      wall += rect(1.5, h - 0.62, 0.32, 0.34, "#8d98a3", 0.035) + rect(1.54, h - 0.56, 0.24, 0.04, INK, 0) + rect(1.54, h - 0.46, 0.24, 0.04, INK, 0);
      wall += rect(0.22, h - 0.7, 0.34, 0.46, "#f6efe0", 0.03) + text(0.39, h - 0.5, "通告", 0.1, "#8a2a24");
    } else wall += rect(0.12, h - 0.8, w - 0.24, 0.8, shutter, SW);
    out += front(x0, y0 + d, h, wall);
    let sideWall = "";
    for (let fl = 0; fl < floors; fl++) {
      for (let i = 0; i < Math.floor(d / 0.8); i++) sideWall += rect(0.3 + i * 0.8, 0.2 + fl * 0.95, 0.42, 0.55, "#7fa6b8");
    }
    out += side(x0 + w, y0 + d, h, sideWall);
    return out;
  }

  // The tea restaurant (茶餐廳): the part the lesson zooms in on.
  function chaChaanTeng() {
    const x0 = 2.4;
    const y0 = 0.8;
    const w = 3.2;
    const d = 1.8;
    const h = 3.4;
    let out = box(x0, y0, 0, w, d, h, PALETTES.cream);
    let wall = "";
    // upper floor: three windows with shutters and an air-conditioner
    for (let i = 0; i < 3; i++) {
      const u = 0.28 + i * 1.0;
      wall += rect(u, 0.2, 0.7, 0.72, "#8fc1d6") + rect(u + 0.35, 0.2, 0.02, 0.72, INK, 0.0, 'opacity="0.55"');
      wall += rect(u, 0.92, 0.7, 0.1, "#e9e2d4", 0.03);
    }
    wall += rect(2.5, 1.0, 0.4, 0.2, "#f1ece0", 0.03);
    // the signboard: dark green, red edge, gold characters
    wall += rect(0.1, 1.25, 3.0, 0.7, "#1e5b46", 0.05);
    wall += rect(0.16, 1.31, 2.88, 0.58, "none", 0.03, 'stroke="#ffd54a" stroke-dasharray="0.08 0.07"');
    wall += text(1.6, 1.78, "茶 餐 廳", 0.5, "#ffd54a", 'letter-spacing="0.05"');
    // the red and white awning with a scalloped edge
    let awn = "";
    for (let i = 0; i < 8; i++) awn += `<path d="M${i * 0.4} 1.95 h0.4 v0.24 a0.2 0.2 0 0 1 -0.4 0 z" fill="${i % 2 ? "#fff6e8" : "#d8453b"}" stroke="${INK}" stroke-width="0.03"/>`;
    wall += rect(0, 1.95, 3.2, 0.06, "#8a2a24", 0.03) + awn;
    // the door and a menu board beside it, then the shop window: warm light inside, a cup of milk tea steaming on the counter
    wall += rect(0.2, 2.45, 0.62, 0.95, "#c9553d", 0.045) + rect(0.29, 2.54, 0.44, 0.5, "#ffe9b8", 0.03);
    wall += text(0.51, 3.0, "營業中", 0.13, "#1e5b46", 'font-weight="700"') + `<circle cx="0.74" cy="3.0" r="0.035" fill="${INK}"/>`;
    wall += rect(0.92, 2.5, 0.4, 0.66, "#2f3b35", 0.04);
    wall += text(1.12, 2.7, "奶茶", 0.12, "#fff", 'font-weight="700"') + text(1.12, 2.86, "多士", 0.12, "#ffd54a", 'font-weight="700"') + text(1.12, 3.02, "常餐", 0.12, "#fff", 'font-weight="700"');
    wall += rect(1.45, 2.5, 1.2, 0.8, "#ffe9b8", 0.045);
    wall += rect(1.5, 3.08, 1.1, 0.1, "#9a6b46", 0.03);
    wall += rect(1.72, 2.72, 0.26, 0.36, "#fff", 0.03) + rect(1.72, 2.84, 0.26, 0.14, "#c98a54", 0, "");
    wall += `<path d="M1.98 2.8 q0.13 0.02 0.11 0.13 q-0.02 0.1 -0.11 0.1" fill="none" stroke="${INK}" stroke-width="0.03"/>`;
    wall += `<g class="city-steam"><path d="M1.82 2.68 q-0.08 -0.12 0 -0.22 q0.08 -0.1 0 -0.2" fill="none" stroke="#fff" stroke-width="0.05" stroke-linecap="round"/><path d="M1.92 2.68 q-0.08 -0.12 0 -0.22 q0.08 -0.1 0 -0.2" fill="none" stroke="#fff" stroke-width="0.05" stroke-linecap="round"/></g>`;
    wall += rect(2.2, 2.78, 0.34, 0.3, "#e9b568", 0.03) + rect(2.23, 2.81, 0.28, 0.08, "#f5cf8e", 0, "");
    out += front(x0, y0 + d, h, wall);
    // the vertical hanging sign out over the pavement, as the real shops have
    out += box(5.5, 2.6, 1.0, 0.12, 0.55, 2.2, { top: "#2a7a5c", left: "#1e5b46", right: "#1e5b46" }, 1.4);
    let vs = rect(0.03, 0.08, 0.49, 2.04, "#1e5b46", 0.0) + rect(0.07, 0.13, 0.41, 1.94, "none", 0.025, 'stroke="#ffd54a"');
    ["茶", "餐", "廳"].forEach((c, i) => (vs += text(0.275, 0.78 + i * 0.6, c, 0.38, "#ffd54a")));
    out += side(5.62, 3.15, 3.2, vs);
    return out;
  }

  function minibus() {
    const x = 7.0;
    const y = 3.35;
    const w = 2.3;
    const d = 0.8;
    let out = box(x, y, 0.2, w, d, 0.85, { top: "#f6efe0", left: "#fbf6ea", right: "#d9d0bb" });
    out += box(x + 0.1, y + 0.05, 1.05, w - 0.2, d - 0.1, 0.12, { top: "#3c9a63", left: "#2f8553", right: "#25683f" });
    let win = rect(0, 0, w, 0.12, "#3c9a63", 0.03);
    for (let i = 0; i < 4; i++) win += rect(0.15 + i * 0.52, 0.2, 0.44, 0.36, "#8fc1d6", 0.035);
    win += rect(0, 0.62, w, 0.08, "#3c9a63", 0.0);
    out += front(x, y + d, 1.05, win);
    // the door, a handle and a green stripe on the long side; the roof sign
    out += front(x, y + d, 1.05, rect(1.55, 0.18, 0.6, 0.5, "none", 0.03) + `<circle cx="1.62" cy="0.45" r="0.03" fill="${INK}"/>` + rect(0, 0.72, w, 0.06, "#3c9a63", 0));
    out += box(x + 1.5, y + 0.25, 1.17, 0.3, 0.3, 0.2, { top: "#ffe08a", left: "#ffd54a", right: "#e0b030" }, 1.4);
    out += front(x + 1.5, y + 0.55, 1.37, text(0.15, 0.14, "旺角", 0.13, "#8a2a24", 'font-weight="700"'));
    // the front: windscreen, a destination board, headlights and a bumper
    out += side(x + w, y + d, 1.05, rect(0.08, 0.12, 0.64, 0.34, "#8fc1d6", 0.04) + rect(0.12, 0.5, 0.56, 0.14, "#d8453b", 0.03) + text(0.4, 0.61, "旺角", 0.11, "#fff", 'font-weight="700"') + `<circle cx="0.14" cy="0.75" r="0.06" fill="#ffe08a" stroke="${INK}" stroke-width="0.025"/><circle cx="0.66" cy="0.75" r="0.06" fill="#ffe08a" stroke="${INK}" stroke-width="0.025"/>`);
    // wheels: circles in the wall frame become the right slanted ellipses
    out += front(x, y + d, 0.2, `<circle cx="0.5" cy="0.2" r="0.2" fill="#3a3340" stroke="${INK}" stroke-width="0.04"/><circle cx="1.8" cy="0.2" r="0.2" fill="#3a3340" stroke="${INK}" stroke-width="0.04"/>`);
    return out;
  }

  // The wet market (街市): a red sign, a striped awning and three stalls of fruit and vegetables.
  function market() {
    const x0 = 7.9;
    const y0 = 1.2;
    const w = 2.9;
    const d = 1.4;
    const h = 2.0;
    let out = box(x0, y0, 0, w, d, h, PALETTES.green);
    let wall = rect(0.1, 0.1, 2.7, 0.58, "#d8453b", 0.05) + rect(0.16, 0.16, 2.58, 0.46, "none", 0.025, 'stroke="#fff6e8"');
    wall += text(1.45, 0.52, "街  市", 0.4, "#fff6e8", 'letter-spacing="0.06"');
    let awn = "";
    for (let i = 0; i < 7; i++) awn += `<path d="M${i * 0.4 + 0.05} 0.78 h0.4 v0.2 a0.2 0.2 0 0 1 -0.4 0 z" fill="${i % 2 ? "#fff6e8" : "#3c9a63"}" stroke="${INK}" stroke-width="0.03"/>`;
    wall += rect(0.05, 0.78, 2.8, 0.05, "#25683f", 0.03) + awn;
    wall += rect(0.1, 1.22, 2.7, 0.78, "#e8dcc4", 0.04);
    const fruit = ["#f08a24", "#d8453b", "#5aa469"];
    for (let i = 0; i < 3; i++) {
      const u = 0.2 + i * 0.9;
      wall += rect(u, 1.55, 0.74, 0.4, "#b07a4a", 0.04);
      for (let k = 0; k < 4; k++) wall += `<circle cx="${u + 0.13 + k * 0.16}" cy="1.48" r="0.1" fill="${fruit[i]}" stroke="${INK}" stroke-width="0.025"/>`;
      for (let k = 0; k < 3; k++) wall += `<circle cx="${u + 0.21 + k * 0.16}" cy="1.36" r="0.1" fill="${fruit[i]}" stroke="${INK}" stroke-width="0.025"/>`;
      wall += rect(u + 0.2, 1.64, 0.34, 0.18, "#fff6e8", 0.025) + text(u + 0.37, 1.78, "$10", 0.12, "#8a2a24");
    }
    out += front(x0, y0 + d, h, wall);
    out += side(x0 + w, y0 + d, h, rect(0.25, 0.3, 0.5, 0.6, "#7fa6b8", 0.04) + rect(0.25, 1.1, 0.5, 0.7, "#d8453b", 0.04));
    return out;
  }

  // A neighbour, drawn upright on the screen (a figure is not skewed onto a wall): `wave` raises an arm.
  function person(x, y, c) {
    const [px, py] = P(x, y, 0);
    const u = S;
    return `<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f(0.3 * u)}" ry="${f(0.1 * u)}" fill="#7b8fb8" opacity="0.3"/>`
      + `<rect x="${f(px - 0.17 * u)}" y="${f(py - 0.55 * u)}" width="${f(0.12 * u)}" height="${f(0.52 * u)}" fill="${c.pants}" stroke="${INK}" stroke-width="1.3"/>`
      + `<rect x="${f(px + 0.05 * u)}" y="${f(py - 0.55 * u)}" width="${f(0.12 * u)}" height="${f(0.52 * u)}" fill="${c.pants}" stroke="${INK}" stroke-width="1.3"/>`
      + (c.wave ? `<path d="M${f(px + 0.2 * u)} ${f(py - 1.1 * u)} L${f(px + 0.45 * u)} ${f(py - 1.5 * u)}" stroke="${INK}" stroke-width="${f(0.17 * u)}" stroke-linecap="round" fill="none"/><path d="M${f(px + 0.2 * u)} ${f(py - 1.1 * u)} L${f(px + 0.45 * u)} ${f(py - 1.5 * u)}" stroke="${c.shirt}" stroke-width="${f(0.12 * u)}" stroke-linecap="round" fill="none"/><circle cx="${f(px + 0.46 * u)}" cy="${f(py - 1.55 * u)}" r="${f(0.09 * u)}" fill="#f3c9a0" stroke="${INK}" stroke-width="1.2"/>` : "")
      + `<rect x="${f(px - 0.23 * u)}" y="${f(py - 1.25 * u)}" width="${f(0.46 * u)}" height="${f(0.75 * u)}" rx="${f(0.12 * u)}" fill="${c.shirt}" stroke="${INK}" stroke-width="1.5"/>`
      + `<circle cx="${f(px)}" cy="${f(py - 1.5 * u)}" r="${f(0.23 * u)}" fill="#f3c9a0" stroke="${INK}" stroke-width="1.5"/>`
      + `<path d="M${f(px - 0.25 * u)} ${f(py - 1.5 * u)} a${f(0.25 * u)} ${f(0.25 * u)} 0 0 1 ${f(0.5 * u)} 0 q-${f(0.12 * u)} -${f(0.08 * u)} -${f(0.25 * u)} -${f(0.06 * u)} q-${f(0.13 * u)} -${f(0.02 * u)} -${f(0.25 * u)} ${f(0.06 * u)}z" fill="${c.hair}" stroke="${INK}" stroke-width="1.3"/>`
      + `<circle cx="${f(px - 0.08 * u)}" cy="${f(py - 1.47 * u)}" r="1.3" fill="${INK}"/><circle cx="${f(px + 0.08 * u)}" cy="${f(py - 1.47 * u)}" r="1.3" fill="${INK}"/>`
      + `<path d="M${f(px - 0.07 * u)} ${f(py - 1.38 * u)} q${f(0.07 * u)} ${f(0.06 * u)} ${f(0.14 * u)} 0" stroke="${INK}" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
  }

  function tree(x, y, size = 1) {
    const [cx, cy] = P(x, y, 0);
    const r = 24 * size;
    return `<ellipse cx="${f(cx)}" cy="${f(cy + 3)}" rx="${f(r * 0.9)}" ry="${f(r * 0.38)}" fill="#7a9a68" opacity="0.5"/>`
      + `<rect x="${f(cx - 3.5)}" y="${f(cy - 34 * size)}" width="7" height="${f(34 * size)}" rx="2" fill="#8a5d3f" stroke="${INK}" stroke-width="1.4"/>`
      + `<circle cx="${f(cx)}" cy="${f(cy - 50 * size)}" r="${f(r)}" fill="#5aa469" stroke="${INK}" stroke-width="1.6"/>`
      + `<path d="M${f(cx - r * 0.1)} ${f(cy - 50 * size - r * 0.98)} a${f(r)} ${f(r)} 0 0 1 ${f(r * 0.1)} ${f(r * 1.96)} a${f(r * 0.85)} ${f(r * 0.85)} 0 0 0 0 -${f(r * 1.96)}z" fill="#3f8556" opacity="0.55"/>`;
  }

  // Where the lesson can zoom: the walls' world points the camera should frame, and the pin's place.
  // `frame` is what the camera lands on (world points), `cover` how much of the view it fills, `pin` where the pin stands.
  const SPOTS = {
    "cha-chaan-teng": { label: "茶餐廳", frame: [[2.4, 2.6, 0], [5.6, 2.6, 0], [2.4, 2.6, 3.4], [5.6, 2.6, 3.4]], pin: [4.0, 2.6, 3.5] },
    minibus: { label: "小巴站", frame: [[6.0, 4.9, 0], [7.0, 4.15, 1.9], [9.3, 4.15, 0], [9.3, 3.35, 1.4]], pin: [8.1, 3.75, 1.85], cover: 0.85 },
    "wet-market": { label: "街市", frame: [[7.9, 2.6, 0], [10.8, 2.6, 0], [7.9, 2.6, 2.0], [10.8, 2.6, 2.0]], pin: [9.35, 2.6, 2.1], cover: 0.9 },
    tenement: { label: "大廈門口", frame: [[0.2, 2.6, 0], [2.2, 2.6, 0], [0.2, 2.6, 2.4], [2.2, 2.6, 2.4], [0.3, 2.95, 0]], pin: [1.2, 2.6, 3.5], cover: 0.85 },
  };

  function viewOf(spot) {
    const spec = SPOTS[spot];
    if (!spec) return [0, 0, VB_W, VB_H];
    const cover = spec.cover || 0.9;
    const xs = spec.frame.map((p) => P(...p)[0]);
    const ys = spec.frame.map((p) => P(...p)[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const w = Math.max((Math.max(...xs) - Math.min(...xs)) / cover, ((Math.max(...ys) - Math.min(...ys)) / (cover + 0.02)) * (VB_W / VB_H));
    const h = w * (VB_H / VB_W);
    return [f(cx - w / 2), f(cy - h / 2), f(w), f(h)];
  }

  function pin(spot) {
    const spec = SPOTS[spot];
    if (!spec) return "";
    const [px, py] = P(...spec.pin);
    return `<g class="city-pin" transform="translate(${f(px)} ${f(py)})"><g class="city-pin-bob">`
      + `<path d="M0 0 C-22 -26 -24 -46 0 -60 C24 -46 22 -26 0 0z" fill="#e0453a" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`
      + `<circle cx="0" cy="-40" r="8" fill="#fff"/></g></g>`;
  }

  // The whole street. `spot` puts the pin on one of SPOTS.
  function markup({ spot } = {}) {
    const slab = box(0, 0, -0.5, 11, 7, 0.5, { top: "#d3e6bd", left: "#9a8470", right: "#7e6a59" }, 1.8);
    // pavement, road and its dashes, flat on the ground
    const ground = [
      flat([[0.1, 2.6, 0], [10.9, 2.6, 0], [10.9, 4.7, 0], [0.1, 4.7, 0]], "#e9ddca"),
      flat([[0.1, 3.0, 0], [10.9, 3.0, 0], [10.9, 4.3, 0], [0.1, 4.3, 0]], "#5d5a68"),
      ...Array.from({ length: 8 }, (_, i) => flat([[0.4 + i * 1.3, 3.62, 0], [1.2 + i * 1.3, 3.62, 0], [1.2 + i * 1.3, 3.7, 0], [0.4 + i * 1.3, 3.7, 0]], "#f4ecd8")),
    ].join("");
    const stop = box(6.4, 4.4, 0, 0.1, 0.1, 1.7, { top: "#bbb", left: "#9a9aa4", right: "#7a7a84" }, 1.2)
      + box(6.1, 4.36, 1.5, 0.7, 0.18, 0.4, { top: "#4ba878", left: "#3c9a63", right: "#2a7a4b" }, 1.4)
      + front(6.1, 4.54, 1.9, text(0.35, 0.28, "小巴站", 0.17, "#fff"));
    const bench = box(6.9, 4.62, 0, 1.0, 0.3, 0.35, { top: "#c28a58", left: "#a8723f", right: "#855a30" }, 1.3);
    const neighbours = person(0.3, 2.95, { shirt: "#e0719a", pants: "#6b5b73", hair: "#b8b8c0", wave: true }) + person(0.85, 2.98, { shirt: "#4f8bc2", pants: "#4a4a55", hair: "#4a3b32", wave: true });
    return `<svg class="ls-city-svg" viewBox="0 0 ${VB_W} ${VB_H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="香港街景" xmlns="http://www.w3.org/2000/svg">`
      + `<defs><linearGradient id="city-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbeed6"/><stop offset="1" stop-color="#f3dcc0"/></linearGradient></defs>`
      + `<rect x="-3000" y="-3000" width="7000" height="7000" fill="url(#city-sky)"/>`
      + `<ellipse cx="${f(P(5.5, 3.5)[0])}" cy="${f(P(5.5, 3.5)[1] + 96)}" rx="300" ry="34" fill="#7b8fb8" opacity="0.22"/>`
      + slab + ground
      + tenement(0.2, 0.4, 2.0, 2.2, 3.4, PALETTES.peach, "#8b9aa5", true)
      + chaChaanTeng()
      + tenement(5.8, 0.4, 1.9, 2.2, 5.0, PALETTES.blue, "#7f8f99")
      + market()
      + neighbours + minibus() + bench + stop + tree(1.2, 5.6, 1.1) + tree(3.6, 6.2, 1) + tree(8.0, 6.6, 1.05)
      + (spot ? pin(spot) : "")
      + `</svg>`;
  }

  // Moves the viewBox of `svg` to a spot (or back to the whole street) in `ms`, easing in and out.
  // The centre travels in "zoom space" (van Wijk), so the move reads as one steady dive, not a slide then a zoom.
  // Resolves when it lands; `isStopped()` cuts it short.
  function zoomTo(svg, spot, ms = 2600, isStopped = () => false) {
    const from = (svg.getAttribute("viewBox") || `0 0 ${VB_W} ${VB_H}`).split(/[\s,]+/).map(Number);
    const to = viewOf(spot);
    const set = (v) => svg.setAttribute("viewBox", v.map(f).join(" "));
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!ms || reduced) {
      set(to);
      return Promise.resolve();
    }
    const c0 = [from[0] + from[2] / 2, from[1] + from[3] / 2];
    const c1 = [to[0] + to[2] / 2, to[1] + to[3] / 2];
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    return new Promise((resolve) => {
      const t0 = performance.now();
      const step = (now) => {
        if (isStopped()) return resolve();
        const t = Math.min(1, (now - t0) / ms);
        const e = ease(t);
        const w = from[2] * Math.pow(to[2] / from[2], e);
        // fraction of the way in zoom space, so a far target is not left behind while the view shrinks
        const k = from[2] === to[2] ? e : (1 / w - 1 / from[2]) / (1 / to[2] - 1 / from[2]);
        const cx = c0[0] + (c1[0] - c0[0]) * k;
        const cy = c0[1] + (c1[1] - c0[1]) * k;
        const h = w * (VB_H / VB_W);
        set([cx - w / 2, cy - h / 2, w, h]);
        if (t < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
  }

  window.LangoCity = { SPOTS, markup, viewOf, zoomTo, VB_W, VB_H };
})();
