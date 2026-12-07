// The Hong Kong street of the autoclass `city` scene (lib/autoclass-script.mjs, kind "city"):
// a generated isometric diorama (`/assets/autoclass/hk-street.jpg`) inside an SVG stage, so
// LangoCity.zoomTo() moves the camera smoothly onto each shopfront with a bobbing map pin.
(() => {
  const VB_W = 1100;
  const VB_H = 620;
  const STREET_IMG = "/assets/autoclass/hk-street.jpg";
  const SKY = "#fbead0";
  const INK = "#2b2233";
  const f = (n) => Math.round(n * 100) / 100;

  // Each spot's landed viewBox `[x, y, w, h]` (16:9 inside 1100x620) and pin tip `[x, y]`.
  const SPOTS = {
    "cha-chaan-teng": { label: "茶餐廳", view: [145, 15, 620, 350], pin: [410, 58] },
    minibus: { label: "小巴站", view: [365, 75, 735, 414], pin: [718, 200] },
    "wet-market": { label: "街市", view: [460, 130, 640, 361], pin: [945, 138] },
    tenement: { label: "大廈門口", view: [0, 90, 670, 378], pin: [152, 118] },
  };

  function viewOf(spot) {
    const spec = SPOTS[spot];
    return spec ? spec.view.slice() : [0, 0, VB_W, VB_H];
  }

  function pin(spot) {
    const spec = SPOTS[spot];
    if (!spec) return "";
    const [px, py] = spec.pin;
    return `<g class="city-pin" transform="translate(${f(px)} ${f(py)})"><g class="city-pin-bob">`
      + `<path d="M0 0 C-18 -21 -20 -38 0 -48 C20 -38 18 -21 0 0z" fill="#e0453a" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`
      + `<circle cx="0" cy="-32" r="6.5" fill="#fff"/></g></g>`;
  }

  // The whole street. `spot` puts the pin on one of SPOTS.
  function markup({ spot } = {}) {
    return `<svg class="ls-city-svg" viewBox="0 0 ${VB_W} ${VB_H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="香港街景" xmlns="http://www.w3.org/2000/svg">`
      + `<rect x="-3000" y="-3000" width="7000" height="7000" fill="${SKY}"/>`
      + `<image href="${STREET_IMG}" x="0" y="0" width="${VB_W}" height="${VB_H}" preserveAspectRatio="xMidYMid slice"/>`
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
