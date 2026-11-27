// The group code an autoclass page uses when nobody typed one: places that open the same lesson on
// the same (Hong Kong) day link up by themselves. The same lesson on the same day always gives the
// same four digits; if another lesson already holds that code, the page tries the next few.
// Also loaded by Node tests (worker/autoclass-group-code.test.js).
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.LangoAutoGroup = api;
})(typeof self !== "undefined" ? self : this, function () {
  const HK_OFFSET_MS = 8 * 60 * 60 * 1000;

  // "2026-11-27": the date in Hong Kong, so a class at 9 a.m. there is one day for everyone.
  function hkDate(now) {
    return new Date((now ?? Date.now()) + HK_OFFSET_MS).toISOString().slice(0, 10);
  }

  // Four digits from the lesson and the date (FNV-1a, so it is the same on every device).
  function codeFor(lessonId, date) {
    const text = `${lessonId}|${date}`;
    let hash = 0x811c9dc5;
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return String(hash % 10000).padStart(4, "0");
  }

  // The code, then the following ones (wrapping round), for when another lesson holds it.
  function candidates(lessonId, date, count = 5) {
    const first = Number(codeFor(lessonId, date));
    return Array.from({ length: count }, (_, i) => String((first + i) % 10000).padStart(4, "0"));
  }

  return { hkDate, codeFor, candidates };
});
