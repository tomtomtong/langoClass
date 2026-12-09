// Cinematic Hong Kong documentary chapter transition for the autoclass `city` scene
// (lib/autoclass-script.mjs, kind "city"): real-photography Hong Kong backdrops with a slow
// Ken Burns camera push-in, subtle dark blur scrim, and centered title typography on top.
(() => {
  const VB_W = 1100;
  const VB_H = 620;
  const V = "v4";
  const f = (n) => Math.round(n * 100) / 100;

  // Each spot's photo, label, and subtle Ken Burns landed viewBox `[x, y, w, h]` inside 1100x620.
  const SPOTS = {
    "cha-chaan-teng": {
      label: "茶餐廳",
      image: `/assets/autoclass/hk-scene-cha-chaan-teng.jpg?${V}`,
      view: [66, 37, 968, 546],
    },
    minibus: {
      label: "小巴站",
      image: `/assets/autoclass/hk-scene-minibus.jpg?${V}`,
      view: [78, 36, 956, 539],
    },
    "wet-market": {
      label: "街市",
      image: `/assets/autoclass/hk-scene-wet-market.jpg?${V}`,
      view: [64, 34, 972, 548],
    },
    tenement: {
      label: "大廈大堂",
      image: `/assets/autoclass/hk-scene-tenement.jpg?${V}`,
      view: [66, 37, 968, 546],
    },
  };

  const esc = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  function splitTitle(rawTitle, spotLabel) {
    const clean = String(rawTitle || "").trim();
    if (!clean) return { kicker: "香港實景", headline: spotLabel || "" };
    const m = clean.match(/^([^：:]+)[：:]\s*(.+)$/);
    if (m) return { kicker: m[1].trim(), headline: m[2].trim() };
    return { kicker: spotLabel || "香港實景", headline: clean };
  }

  function viewOf(spot) {
    const spec = SPOTS[spot];
    return spec ? spec.view.slice() : [0, 0, VB_W, VB_H];
  }

  // Full cinematic chapter card: Ken Burns SVG backdrop + dark blurred scrim + foreground title.
  function markup({ spot, title = "" } = {}) {
    const spec = SPOTS[spot] || SPOTS["cha-chaan-teng"];
    const { kicker, headline } = splitTitle(title, spec.label);
    return `<div class="city-stage">`
      + `<svg class="ls-city-svg" viewBox="0 0 ${VB_W} ${VB_H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(spec.label)}" xmlns="http://www.w3.org/2000/svg">`
      + `<rect x="0" y="0" width="${VB_W}" height="${VB_H}" fill="#0d0f16"/>`
      + `<image class="city-photo" href="${esc(spec.image)}" x="0" y="0" width="${VB_W}" height="${VB_H}" preserveAspectRatio="xMidYMid slice"/>`
      + `<g class="city-pin" opacity="0" aria-hidden="true"></g>`
      + `</svg>`
      + `<div class="city-scrim" aria-hidden="true"></div>`
      + `<div class="city-copy">`
      + (kicker ? `<div class="city-kicker"><span class="city-rule"></span><span>${esc(kicker)}</span><span class="city-rule"></span></div>` : "")
      + `<h2 class="city-headline">${esc(headline || spec.label)}</h2>`
      + `<div class="city-loc"><span class="city-loc-dot"></span><span>${esc(spec.label)}</span></div>`
      + `</div>`
      + `</div>`;
  }

  // Smooth Ken Burns push-in from the full frame to `viewOf(spot)`.
  function zoomTo(svg, spot, ms = 2600, isStopped = () => false) {
    if (!svg) return Promise.resolve();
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
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    return new Promise((resolve) => {
      const t0 = performance.now();
      const step = (now) => {
        if (isStopped()) return resolve();
        const t = Math.min(1, (now - t0) / ms);
        const e = ease(t);
        const w = from[2] * Math.pow(to[2] / from[2], e);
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
