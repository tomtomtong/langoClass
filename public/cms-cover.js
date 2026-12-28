// The cover of a course or lesson: its picture, or the host's own colours (rn/apps/host colourOf)
// with the name on them, so it looks the same in both places. Used by the CMS and the studio.
(() => {
  const COLOURS = [
    ["#7C3AED", "#DB2777"],
    ["#0F766E", "#0369A1"],
    ["#C2410C", "#BE123C"],
    ["#1D4ED8", "#6D28D9"],
  ];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  window.cmsCoverMarkup = function cmsCoverMarkup(name, picture) {
    const url = String(picture || "").trim();
    if (url) return `<img class="look-cover-img" alt="" loading="lazy" src="${esc(url)}" data-cover-name="${esc(name)}" />`;
    const sum = [...String(name || "")].reduce((n, ch) => n + ch.codePointAt(0), 0);
    const [from, to] = COLOURS[sum % COLOURS.length];
    return `<div class="look-cover-name" aria-hidden="true" style="background:linear-gradient(135deg,${from},${to})"><span>${esc(name)}</span></div>`;
  };

  // A cover that no longer loads becomes the coloured one (error events do not bubble: capture).
  document.addEventListener(
    "error",
    (event) => {
      const img = event.target;
      if (img?.classList?.contains("look-cover-img")) img.outerHTML = window.cmsCoverMarkup(img.dataset.coverName, "");
    },
    true
  );
})();
