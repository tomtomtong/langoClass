// A picture of what one part of a lesson shows on the big screen, drawn from its script, for the studio
// (docs/autoclass-ai-studio-plan.md, step 3). It is an outline of the screen, not the live player: the real
// look (animation, the pins, the timers) is seen by playing the lesson. The words in it can be edited where they
// are: every element with `data-edit` is a script path (relative to the part, e.g. "pairs.0.home") and the
// studio writes what is typed back into the script.
//
// render(scene, { t }) → { card, says }: the HTML of the screen, and of the lines Tommy says (also editable).
(function (root) {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const LETTERS = "ABCD";
  const TOMMY = "/assets/transitions/user_uncletommy_2.png";

  // An editable piece of text.
  const edit = (path, value, tag = "span", cls = "") => `<${tag} class="pv-edit ${cls}" contenteditable="plaintext-only" spellcheck="false" data-edit="${esc(path)}">${esc(value)}</${tag}>`;
  const picture = (url, emoji, cls = "") => (url ? `<img class="pv-pic ${cls}" src="${esc(url)}" alt="" />` : `<span class="pv-emoji ${cls}">${esc(emoji || "⭐")}</span>`);

  // A lesson's own drawn animation (public/autoclass-scenes), in the page the live player uses. It shows still
  // (hold=1) and plays when the studio sends it { cf: "scene", go: true }, so typing never replays it.
  const frame = (name, cls = "") => `<iframe class="pv-scene-frame ${cls}" src="/autoclass-scene-frame.html?scene=${encodeURIComponent(name)}&hold=1" title="" tabindex="-1" aria-hidden="true"></iframe>`;

  function titleWords(words, hl) {
    return (words || []).map((w, i) => `<span class="${i === hl ? "pv-hl" : ""}">${esc(w)}</span>`).join(" ");
  }

  const SCREENS = {
    teach(s) {
      const cards = (s.pairs || [])
        .map((p, i) => `<div class="pv-card">${p.stage?.scene ? `<div class="pv-card-art">${frame(p.stage.scene)}</div>` : picture(p.image, p.emoji)}<b>${edit(`pairs.${i}.home`, p.home)}</b><small>${edit(`pairs.${i}.sentence`, p.sentence)}</small></div>`)
        .join("");
      return `<h3 class="pv-title">${titleWords(s.title, s.hl)}</h3><div class="pv-cards">${cards}</div>`;
    },
    quiz(s, { t }) {
      const options = (s.options || [])
        .map((o, i) => `<div class="pv-option${i === s.correct ? " right" : ""}"><i>${LETTERS[i] || i + 1}</i>${edit(`options.${i}`, o)}${i === s.correct ? `<em title="${esc(t("studio.pv.right"))}">✓</em>` : ""}</div>`)
        .join("");
      return `<h3 class="pv-q">${edit("q", s.q)}</h3><div class="pv-quiz">${s.image ? picture(s.image, "", "pv-pic-big") : ""}<div class="pv-options">${options}</div></div>`;
    },
    poll(s) {
      const options = (s.options || []).map((o, i) => `<div class="pv-option"><i>${LETTERS[i] || i + 1}</i>${edit(`options.${i}`, o)}</div>`).join("");
      return `<h3 class="pv-q">${edit("q", s.q)}</h3><div class="pv-options">${options}</div>`;
    },
    ask(s, { t }) {
      const chip = s.warmup ? t("studio.pv.warmup") : s.open ? t("studio.pv.sharing") : t("studio.pv.openq");
      return `<span class="pv-chip">${esc(chip)}</span>${picture(s.image, s.emoji, "pv-pic-big")}<h3 class="pv-q">${edit("q", s.q)}</h3><p class="pv-mic">🎤</p>`;
    },
    speak(s) {
      return `${picture(s.image, s.emoji, "pv-pic-big")}<h3 class="pv-q">${edit("sentence", s.sentence)}</h3><p class="pv-mic">🎤</p>`;
    },
    qa(s, { t }) {
      return `<h3 class="pv-title">${edit("title", s.title || "Q&A")}</h3><p class="pv-clock">${Math.floor((s.seconds || 90) / 60)}:${String((s.seconds || 90) % 60).padStart(2, "0")}</p><p class="pv-hint">${esc(t("studio.pv.qa"))}</p>`;
    },
    write(s) {
      return `<h3 class="pv-title">${edit("title", s.title)}</h3><p class="pv-write">${edit("characters", s.characters)}</p>`;
    },
    spell(s) {
      return `<h3 class="pv-title">${esc((s.words || []).map((w) => w.emoji).join(" "))}</h3><p class="pv-hint">${esc((s.words || []).map((w) => w.word).join(" · "))}</p>`;
    },
    fact(s) {
      // A drawn scene fills the whole screen with the words over it, as in the live player.
      // Where characters talk, their lines show instead of the bubble: they are listed below the picture.
      if (s.art?.scene && !s.art.image) return `${frame(s.art.scene, "pv-scene-full")}<div class="pv-over"><h3 class="pv-q">${edit("hook", s.hook)}</h3>${s.dialogue?.length ? "" : `<p class="pv-hint">${esc(s.bubble || "")}</p>`}<span class="pv-chip">${esc(s.card || "")}</span></div>`;
      return `<h3 class="pv-q">${edit("hook", s.hook)}</h3><p class="pv-hint">${esc(s.bubble || "")}</p><span class="pv-chip">${esc(s.card || "")}</span>`;
    },
  };

  // The lines said in a part: [path, value, label key, the character who says it if not Tommy], in order.
  const SAYS = {
    teach: (s) => [["say", s.say, "studio.f.say"], ...(s.pairs || []).map((p, i) => [`pairs.${i}.say`, p.say, "studio.f.pairSay"])],
    quiz: (s) => [["intro", s.intro, "studio.f.intro"], ["ask", s.ask, "studio.f.ask"], ["reveal", s.reveal, "studio.f.reveal"]],
    poll: (s) => [["ask", s.ask, "studio.f.ask"], ["thanks", s.thanks, "studio.f.thanks"]],
    ask: (s) => [["ask", s.ask, "studio.f.ask"], ["reveal", s.reveal, "studio.f.reveal"]],
    speak: (s) => [["ask", s.ask, "studio.f.ask"], ["again", s.again, "studio.f.again"]],
    fact: (s) => [
      ["hookSay", s.hookSay, "studio.f.hookSay"],
      ...(s.dialogue?.length ? s.dialogue.map((turn, i) => [`dialogue.${i}.text`, turn.text, "", turn.speaker]) : [["say", s.say, "studio.f.say"]]),
      ["whySay", s.whySay, "studio.f.whySay"],
      ["doSay", s.doSay, "studio.f.doSay"],
    ],
    write: (s) => [["ask", s.ask, "studio.f.ask"], ["reveal", s.reveal, "studio.f.reveal"]],
    qa: (s) => [["say", s.say, "studio.f.qaSay"], ["close", s.close, "studio.f.qaClose"]],
  };

  // The music badge: a built-in mood is translated; music the lesson brought itself (audio.bgm) shows its name.
  const MOODS = ["warm", "playful", "energy", "boss", "stand", "silent"];
  const moodLabel = (bgm, t) => (!bgm ? t("studio.mood.default") : MOODS.includes(bgm) ? t(`studio.mood.${bgm}`) : String(bgm));

  const hasFrame = (scene) => Boolean(scene?.art?.scene || (scene?.pairs || []).some((p) => p?.stage?.scene));

  function render(scene, { t, style = "" }) {
    const kind = scene?.kind;
    const draw = SCREENS[kind];
    const shot = scene?.tommy || "bust";
    const stage = draw ? draw(scene, { t }) : `<h3 class="pv-title">${esc(t(`studio.kind.${kind}`))}</h3>`;
    const badges = `<span>🎬 ${esc(t(`studio.shot.${scene?.tommy || "default"}`))}</span><span>🎵 ${esc(moodLabel(scene?.bgm, t))}</span>`;
    const play = hasFrame(scene) ? `<button type="button" class="pv-play" data-pv-play>▶ ${esc(t("studio.pv.play"))}</button>` : "";
    const full = scene?.kind === "fact" && scene.art?.scene && !scene.art.image;
    const card = `<div class="pv" data-shot="${esc(shot)}" data-style="${esc(style)}"><div class="pv-stage${full ? " pv-stage-full" : ""}">${stage}</div>${shot === "off" ? "" : `<img class="pv-tommy pv-tommy-${esc(shot)}" src="${TOMMY}" alt="" />`}<div class="pv-badges">${badges}</div>${play}</div>`;
    const lines = (SAYS[kind]?.(scene) || []).filter(([, value]) => value != null && value !== "");
    const says = lines.length ? `<div class="pv-says"><h4>🔊 ${esc(t("studio.pv.says"))}</h4>${lines.map(([path, value, key, who]) => `<div class="pv-say"><small>${esc(who || t(key))}</small>${edit(path, value, "div")}</div>`).join("")}</div>` : "";
    return { card, says };
  }

  // The opening and the closing screens.
  function renderFrame(which, script, { t }) {
    if (which === "intro") {
      const i = script.intro || {};
      const stage = `<h3 class="pv-title">${titleWords(i.title, i.hl)}</h3><p class="pv-hint">${edit("sub", i.sub)}</p><p class="pv-emojis">${esc((i.emojis || []).join(" "))}</p>`;
      const says = (i.say || []).map((line, n) => `<div class="pv-say"><small>${esc(t("studio.f.introSay"))}</small>${edit(`say.${n}`, line, "div")}</div>`).join("");
      return { card: `<div class="pv" data-shot="full"><div class="pv-stage">${stage}</div><img class="pv-tommy pv-tommy-full" src="${TOMMY}" alt="" /></div>`, says: says ? `<div class="pv-says"><h4>🔊 ${esc(t("studio.pv.says"))}</h4>${says}</div>` : "" };
    }
    const o = script.outro || {};
    const rows = (o.rows || []).map((r) => `<div class="pv-row">${esc(r[0])} <b>${esc(r[1])}</b> ${esc(r[2])} <span class="pv-hl">${esc(r[3])}</span></div>`).join("");
    const stage = `<div class="pv-rows">${rows}</div><p class="pv-hint">${edit("bye", o.bye)}</p>`;
    const says = o.say ? `<div class="pv-says"><h4>🔊 ${esc(t("studio.pv.says"))}</h4><div class="pv-say"><small>${esc(t("studio.f.outroSay"))}</small>${edit("say", o.say, "div")}</div></div>` : "";
    return { card: `<div class="pv" data-shot="full"><div class="pv-stage">${stage}</div><img class="pv-tommy pv-tommy-full" src="${TOMMY}" alt="" /></div>`, says };
  }

  const api = { render, renderFrame };
  root.LangoStudioPreview = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
