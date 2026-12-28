/**
 * The self-running class's waiting room, like the host's (rn/apps/host/src/stage/WaitingStage.tsx and
 * LessonReel.tsx): what the preview shows, who is in the class list, and the preview itself.
 * Loaded before autoclass.js, which fills the rest of the page.
 */
(function (root) {
  const text = (value) => String(value ?? "").replace(/<\/?(zh|yue|en)>|⏸/g, "").trim();
  const isPicture = (value) => /^(https?:|\/)/.test(value) && /\.(?:jpe?g|png|webp|gif|avif|svg)(?:[?#]|$)/i.test(value);
  // Titles are lists of words for the lesson's own type setting; Chinese and Japanese run together.
  const joinWords = (value) =>
    Array.isArray(value)
      ? value.map(text).filter(Boolean).reduce((line, word) => (line && /[\x21-\u02ff]$/.test(line) && /^[\x21-\u02ff]/.test(word) ? `${line} ${word}` : line + word), "")
      : text(value);

  const MOST = 9;
  const ENOUGH = 4;

  // The preview: the cover, the warm-up question, then the name of each part. Never an answer or a reveal.
  // The same choice as the host's autoclassPreview (rn/packages/core/src/host/preview.ts).
  function previewClips({ script, cover, title }) {
    const marks = (Array.isArray(script?.intro?.emojis) ? script.intro.emojis : []).map(text).filter(Boolean);
    const pictures = marks.filter(isPicture);
    const picture = (value) => (isPicture(text(value)) ? text(value) : "");
    const emojis = marks.filter((mark) => !/^(https?:|\/|scene:)/.test(mark));
    // A cover made for the lesson has its name lettered on it (worker/lesson-covers.js): no words over it.
    const first = picture(cover) || pictures[0] || "";
    const clips = [/^\/assets\/autoclass\/covers\//.test(first) ? { url: first, title: "" } : { url: first, title: text(title) || joinWords(script?.intro?.title), sub: text(script?.intro?.sub), emojis }];
    for (const scene of Array.isArray(script?.scenes) ? script.scenes : []) {
      const emoji = text(scene?.emoji);
      if (scene?.kind === "ask" && scene.warmup) clips.push({ url: picture(scene.image), title: joinWords(scene.q), emojis: emoji ? [emoji] : [] });
      else if (scene?.kind === "teach") {
        const pairs = Array.isArray(scene.pairs) ? scene.pairs : [];
        clips.push({ url: pairs.map((pair) => picture(pair?.image)).find(Boolean) || "", title: joinWords(scene.title), emojis: pairs.map((pair) => text(pair?.emoji)).filter(Boolean).slice(0, 4) });
      }
    }
    const unique = (list) => {
      const seen = new Set();
      return list.filter((clip) => {
        const key = clip.url || `card:${clip.title}`;
        if ((!clip.url && !clip.title) || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    };
    const found = unique(clips);
    return (found.length >= ENOUGH ? found : unique([...found, ...pictures.map((url) => ({ url, title: "", emojis: [] }))])).slice(0, MOST);
  }

  // ---- Who is here: the class list with who has joined, then people who are not on it (core host/lobby.ts). ----

  const plainName = (name) => String(name || "").normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
  const nameOf = (student) => String(student?.fullName || student?.firstName || "").trim();

  function lobbyRows(students, people) {
    const taken = new Set();
    const listed = (Array.isArray(students) ? students : []).filter(nameOf).map((student, index) => {
      const ids = [student.studentCode ?? student.student_id ?? student.id ?? student.username, student.id].filter((id) => id != null && id !== "").map(String);
      const names = [student.fullName, `${student.firstName || ""} ${student.lastName || ""}`].map(plainName).filter(Boolean);
      const person = people.find((p) => !taken.has(p.id) && (ids.includes(p.id) || names.includes(plainName(p.name))));
      if (person) taken.add(person.id);
      return person ? { ...person, joined: true } : { id: `s:${student.id ?? index}`, name: nameOf(student), joined: false };
    });
    const guests = people.filter((p) => !taken.has(p.id)).map((p) => ({ ...p, joined: true }));
    // Joined students first, so the names that matter are at the top.
    return [...listed.filter((row) => row.joined), ...guests, ...listed.filter((row) => !row.joined)];
  }

  function initials(name) {
    const value = String(name || "").trim();
    const number = value.match(/(\d{1,2})$/);
    if (number) return number[1];
    if (/^[\u3400-\u9fff]+$/.test(value)) return value.slice(-2);
    const words = value.split(/\s+/).filter(Boolean);
    return (words.length > 1 ? [words[0], words[words.length - 1]] : words).map((word) => [...word][0].toUpperCase()).join("") || "?";
  }

  // The colour comes from the name, so the round face here and the one on the student's own phone match.
  const hue = (name) => [...String(name || "")].reduce((hash, letter) => (hash * 31 + (letter.codePointAt(0) || 0)) % 360, 0);

  // ---- The preview, playing round and round. Its clock is the CSS animation of the segment at the bottom:
  // when a segment is full the next clip comes in, so Pause (and the class starting) stops everything. ----

  const COLOURS = [["#7c3aed", "#db2777"], ["#0f766e", "#0369a1"], ["#c2410c", "#be123c"], ["#1d4ed8", "#6d28d9"]];
  const FADE_MS = 650;

  function startReel(box, all, words) {
    let clips = all.map((clip) => ({ ...clip }));
    if (!clips.length) return;
    const make = (tag, className, content) => {
      const node = document.createElement(tag);
      node.className = className;
      if (content) node.textContent = content;
      return node;
    };
    const glow = make("div", "lw-glow");
    const screen = make("div", "lw-screen");
    const layers = make("div", "lw-layers");
    const segments = make("div", "lw-segments");
    const pause = make("button", "lw-pause");
    pause.type = "button";
    const showPause = () => pause.setAttribute("aria-label", box.classList.contains("is-paused") ? words.play : words.pause);
    pause.addEventListener("click", () => {
      box.classList.toggle("is-paused");
      showPause();
    });
    showPause();
    screen.append(layers, segments, make("span", "lw-tag", words.label), pause);
    box.replaceChildren(glow, screen);

    let at = 0;
    const next = () => {
      at = (at + 1) % clips.length;
      show();
    };
    segments.addEventListener("animationend", next);

    function show() {
      const clip = clips[at];
      const layer = make("div", "lw-clip");
      const [from, to] = COLOURS[[...clip.title].reduce((sum, letter) => sum + letter.codePointAt(0), 0) % COLOURS.length];
      layer.style.background = `linear-gradient(135deg, ${from}, ${to})`;
      const lines = make("div", !clip.url ? "lw-card" : clip.title ? "lw-words" : "");
      if (!clip.url && clip.emojis?.length) lines.append(make("p", "lw-emojis", clip.emojis.slice(0, 4).join("")));
      if (clip.title) lines.append(make("p", "lw-clip-title", clip.title));
      if (clip.sub) lines.append(make("p", "lw-clip-sub", clip.sub));
      if (clip.url) {
        const behind = make("div", "lw-behind");
        behind.style.backgroundImage = `url("${encodeURI(clip.url)}")`;
        const img = new Image();
        img.alt = "";
        img.onload = () => {
          const shape = img.naturalWidth / Math.max(1, img.naturalHeight);
          if (shape < 1.45 || shape > 2.2) img.classList.add("is-whole");
        };
        // A picture that will not load leaves its title on a card.
        img.onerror = () => {
          clip.url = "";
          clip.title ||= words.title;
          clips = clips.filter((item) => item.url || item.title);
          if (!clips.length) return box.replaceChildren();
          at = Math.min(at, clips.length - 1);
          show();
        };
        img.src = clip.url;
        layer.append(behind, img);
      }
      layer.append(lines);
      layers.append(layer);
      setTimeout(() => {
        while (layers.children.length > 1 && layers.lastChild !== layers.firstChild) layers.firstChild.remove();
      }, FADE_MS + 60);
      glow.style.backgroundImage = clip.url ? `url("${encodeURI(clip.url)}")` : layer.style.background;
      segments.replaceChildren(
        ...(clips.length > 1
          ? clips.map((_, i) => {
              const segment = make("i", i < at ? "is-done" : i === at ? "is-now" : "");
              segment.append(document.createElement("b"));
              return segment;
            })
          : [])
      );
      pause.hidden = clips.length < 2;
    }
    show();
  }

  const api = { previewClips, lobbyRows, initials, hue, startReel };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.LangoAutoclassLobby = api;
})(typeof window !== "undefined" ? window : globalThis);
