// The host screen styles a lesson can pick (`visualStyle` in its script): one list for the live player
// (autoclass.js), the studio's style dropdown and its screen preview. The look of each style is in CSS:
//   paper-collage, poster-vector   their own files (autoclass-paper-collage.css, autoclass-poster-vector.css)
//   the "kit" styles               autoclass-visual-styles.css: a block of --vs-* colours and fonts per style, and
//                                  one set of rules that reads them, so a new style is a new block, not new rules.
// lib/autoclass-script.mjs (VISUAL_STYLES) keeps the same ids for the Worker's check; a test compares them.
(function (root) {
  const KIT = ["chalkboard", "storybook-watercolor", "retro-pixel", "editorial-news", "christmas", "colorfigures"];
  const api = { ids: ["paper-collage", "poster-vector", ...KIT], kit: KIT };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.LangoVisualStyles = api;
})(typeof window !== "undefined" ? window : globalThis);
