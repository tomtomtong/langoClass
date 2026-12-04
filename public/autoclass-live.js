// Live JSON Player for Autoclass (no MP4/WebM video rendering required).
// Plays a validated lesson JSON script directly in #live-stage using cached R2 voice MP3s
// (/uploads/autoclass/_voice/<key>.mp3), synthesizing any missing line on demand via
// POST /api/autoclass/lessons/:id/voice, and delegating interactive scenes (quiz, poll, ask)
// to the host page's existing room engine (public/autoclass.js).
(() => {
  const LETTERS = ["A", "B", "C", "D"];
  const BEAT_GAP_MS = 350;
  const FULL_TOMMY = "/assets/tommy/tommy-full-talking.webm";
  const CORRECT_SFX = "/assets/soundeffect/correct.mp3";

  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const isMediaUrl = (s) => typeof s === "string" && /^(\/|https?:\/\/)/.test(s);

  function collectOrderedLines(script) {
    const out = [];
    const push = (v) => {
      if (Array.isArray(v)) v.forEach(push);
      else if (typeof v === "string" && v.trim()) out.push(v.trim());
    };
    push(script.intro?.say);
    for (const s of script.scenes || []) {
      if (s.kind === "teach") {
        push(s.say);
        for (const p of s.pairs || []) push(p.say);
      } else if (s.kind === "quiz") {
        push(s.ask);
        push(s.reveal);
      } else if (s.kind === "ask") {
        push(s.ask);
        push(s.reveal);
      } else if (s.kind === "poll") {
        push(s.ask);
        push(s.thanks);
        (s.explain || []).forEach((item) => push(item.say));
      } else if (s.kind === "speak") {
        push(s.ask);
        push(s.again);
      }
    }
    push(script.outro?.say);
    return out;
  }

  function buildSyntheticLesson(payload) {
    const script = payload.script;
    const voices = payload.voices || {};
    const voiceUrl = (text) => (text && voices[String(text).trim()]?.url) || null;
    const mapBank = (bank = {}) => {
      const out = {};
      for (const [key, list] of Object.entries(bank)) {
        if (!Array.isArray(list)) continue;
        out[key] = list.map((text) => ({ text, audio: voiceUrl(text) })).filter((item) => item.audio);
      }
      return out;
    };
    const cues = [];
    let pollIdx = 0;
    let qIdx = 0;
    let askIdx = 0;
    (script.scenes || []).forEach((s, i) => {
      if (s.kind === "poll") {
        pollIdx += 1;
        cues.push({
          at: i,
          resumeAt: i,
          poll: {
            id: `poll-${pollIdx}`,
            question: s.q,
            options: s.options || [],
            seconds: s.seconds || 20,
            askAudio: voiceUrl(s.ask),
            doneAudio: voiceUrl(s.thanks),
          },
        });
      } else if (s.kind === "quiz") {
        qIdx += 1;
        const wrong = {};
        if (s.wrongLines) {
          for (const [optText, lines] of Object.entries(s.wrongLines)) {
            const idx = (s.options || []).indexOf(optText);
            if (idx >= 0 && Array.isArray(lines)) {
              wrong[String(idx)] = lines.map((text) => ({ text, audio: voiceUrl(text) })).filter((item) => item.audio);
            }
          }
        }
        cues.push({
          at: i,
          resumeAt: i,
          previewAt: i,
          result: { at: i, key: `q${qIdx}`, wrong },
          exercise: {
            id: `autoclass-${script.id}-q${qIdx}`,
            type: "mcquiz",
            title: `${script.title} · Q${qIdx}`,
            items: [
              {
                title: s.q,
                timeLimit: s.timeLimit || 25,
                ...(s.image ? { image: s.image } : {}),
                options: (s.options || []).map((text, idx) => (idx === Number(s.correct) ? { text, isCorrect: true } : { text })),
              },
            ],
          },
        });
      } else if (s.kind === "ask") {
        askIdx += 1;
        const id = `ask${askIdx}`;
        const warm = Boolean(s.warmup);
        cues.push({
          at: i,
          resumeAt: i,
          ask: {
            question: s.q,
            answer: s.answer || "",
            seconds: s.seconds || 20,
            ...(warm ? { warmup: true, tag: "Warm-up" } : {}),
            ...(s.open && !warm ? { open: true, tag: "Share your idea" } : {}),
          },
          result: { at: i, key: id, wrong: {} },
          exercise: {
            id: `autoclass-${script.id}-${id}`,
            type: "openanswer",
            autoclass: true,
            title: `${script.title} · ${s.q}`,
            items: [
              {
                topic: s.q,
                correctAnswer: s.answer || "",
                sttLanguage: script.tutor?.sttLanguage || "en",
                timeLimit: s.seconds || 20,
              },
            ],
          },
        });
      }
    });
    const tutor = script.tutor
      ? {
          ...script.tutor,
          tommyVideo: payload.tommyVideo || null,
          leadIns: (script.tutor.leadIns || []).map((t) => voiceUrl(t)).filter(Boolean),
          leadOuts: (script.tutor.leadOuts || []).map((t) => voiceUrl(t)).filter(Boolean),
          breaks: [],
          anchor: { x: 1460, y: 660, w: 380, h: 380 },
        }
      : null;
    return {
      id: script.id,
      title: script.title,
      liveMode: true,
      cues,
      analysis: mapBank(script.analysis),
      speakAnalysis: mapBank(script.speakAnalysis),
      tutor,
    };
  }

  function createLivePlayer({ stageEl, lessonId, payload, hooks }) {
    const script = payload.script;
    const voiceMap = { ...(payload.voices || {}) };
    const inflightVoice = new Map();
    const orderedLines = collectOrderedLines(script);
    let lineCursor = 0;

    let stopped = false;
    let paused = false;
    let pauseResolvers = [];
    let currentAudio = null;
    let tommyEl = null;

    function isPlaying() {
      return !stopped && !paused;
    }

    function waitIfPaused() {
      if (!paused || stopped) return Promise.resolve();
      return new Promise((resolve) => pauseResolvers.push(resolve));
    }

    function pause() {
      if (paused || stopped) return;
      paused = true;
      currentAudio?.pause();
      if (tommyEl && tommyEl.tagName === "VIDEO") tommyEl.pause();
      hooks.onPlayState?.(false);
    }

    function resume() {
      if (!paused || stopped) return;
      paused = false;
      currentAudio?.play().catch(() => {});
      if (tommyEl && tommyEl.tagName === "VIDEO") tommyEl.play().catch(() => {});
      const list = pauseResolvers;
      pauseResolvers = [];
      list.forEach((fn) => fn());
      hooks.onPlayState?.(true);
    }

    function togglePause() {
      if (paused) resume();
      else pause();
    }

    function stop() {
      stopped = true;
      paused = false;
      const list = pauseResolvers;
      pauseResolvers = [];
      list.forEach((fn) => fn());
      if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
      }
      if (tommyEl && tommyEl.tagName === "VIDEO") tommyEl.pause();
      stageEl.hidden = true;
      stageEl.classList.remove("is-hero");
      stageEl.innerHTML = "";
    }

    function delay(ms) {
      return new Promise((resolve) => {
        let elapsed = 0;
        const step = () => {
          if (stopped) return resolve();
          if (paused) {
            waitIfPaused().then(() => {
              if (!stopped) setTimeout(step, 50);
              else resolve();
            });
            return;
          }
          if (elapsed >= ms) return resolve();
          const slice = Math.min(80, ms - elapsed);
          elapsed += slice;
          setTimeout(step, slice);
        };
        step();
      });
    }

    async function ensureVoiceUrl(text) {
      const clean = String(text || "").trim();
      if (!clean) return "";
      const entry = voiceMap[clean];
      if (entry?.cached && entry.url) return entry.url;
      if (inflightVoice.has(clean)) return inflightVoice.get(clean);
      const promise = (async () => {
        try {
          const res = await fetch(`/api/autoclass/lessons/${encodeURIComponent(lessonId)}/voice`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ text: clean }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data.url) {
            voiceMap[clean] = { key: data.key || "", url: data.url, cached: true };
            return data.url;
          }
        } catch (err) {
          console.warn("autoclass-live: voice fetch failed", err);
        }
        return entry?.url || "";
      })();
      inflightVoice.set(clean, promise);
      const url = await promise;
      inflightVoice.delete(clean);
      return url;
    }

    function prefetchAhead(fromText) {
      const idx = orderedLines.indexOf(String(fromText || "").trim());
      if (idx >= 0) lineCursor = Math.max(lineCursor, idx + 1);
      for (let i = lineCursor; i < Math.min(orderedLines.length, lineCursor + 3); i++) {
        void ensureVoiceUrl(orderedLines[i]);
      }
    }

    // Says a line. `marks` = [{ at: 0..1, fn }]: each fn runs once when the voice reaches that share of the line,
    // so a slide can build up while Tommy talks (the voice has no word timings, so the share is an estimate).
    async function speak(text, marks = []) {
      const clean = String(text || "").trim();
      if (!clean || stopped) return;
      await waitIfPaused();
      if (stopped) return;
      prefetchAhead(clean);
      const url = await ensureVoiceUrl(clean);
      if (!url || stopped) {
        marks.forEach((m) => m.fn());
        return;
      }
      await waitIfPaused();
      if (stopped) return;
      await new Promise((resolve) => {
        const audio = new Audio(url);
        currentAudio = audio;
        const pending = [...marks].sort((a, b) => a.at - b.at);
        const fire = () => {
          const d = audio.duration;
          while (pending.length && (!d || audio.currentTime / d >= pending[0].at)) pending.shift().fn();
        };
        const timer = marks.length ? setInterval(fire, 80) : 0;
        const done = () => {
          clearInterval(timer);
          pending.splice(0).forEach((m) => m.fn());
          if (currentAudio === audio) currentAudio = null;
          resolve();
        };
        audio.addEventListener("ended", done, { once: true });
        audio.addEventListener("error", done, { once: true });
        audio.play().catch(done);
      });
      if (!stopped) await delay(BEAT_GAP_MS);
    }

    // Where in a line a phrase starts, as 0..1 (the phrase's position in the text; a bit early so it lands as he says it).
    function shareOf(line, phrase, fallback) {
      const at = phrase ? String(line).indexOf(phrase) : -1;
      if (at < 0) return fallback;
      return Math.max(0, at / Math.max(1, String(line).length) - 0.03);
    }

    function ensureTommy() {
      if (tommyEl && stageEl.contains(tommyEl)) return tommyEl;
      if (payload.tommyVideo) {
        const v = document.createElement("video");
        v.className = "ls-tommy";
        v.src = payload.tommyVideo;
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        v.autoplay = true;
        v.play().catch(() => {});
        tommyEl = v;
      } else {
        const img = document.createElement("img");
        img.className = "ls-tommy";
        img.src = "/assets/tommy/tommy-happy.webp";
        img.alt = "";
        tommyEl = img;
      }
      stageEl.appendChild(tommyEl);
      return tommyEl;
    }

    // The results page is the host page's own screen (with its own Tommy): hide the stage so the last scene's
    // card and corner Tommy do not sit on top of it. The next scene shows the stage again.
    async function showResultPage(cue, payload) {
      stageEl.hidden = true;
      await hooks.onShowResult?.(cue, payload);
    }

    function setSceneHtml(html) {
      stageEl.hidden = false;
      stageEl.innerHTML = html;
      tommyEl = null;
      ensureTommy();
    }

    // Intro and outro show Tommy full length (the corner video is only head and shoulders).
    function useFullBodyTommy() {
      const v = document.createElement("video");
      v.className = "ls-tommy ls-tommy-full";
      v.src = FULL_TOMMY;
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.autoplay = true;
      v.play().catch(() => {});
      if (tommyEl && stageEl.contains(tommyEl)) tommyEl.replaceWith(v);
      else stageEl.appendChild(v);
      tommyEl = v;
    }

    function mediaMarkup(src, fallbackEmoji = "✨") {
      if (isMediaUrl(src)) return `<img src="${esc(src)}" alt="" />`;
      return `<span>${esc(src || fallbackEmoji)}</span>`;
    }

    async function playIntro() {
      stageEl.classList.add("is-hero");
      const intro = script.intro || {};
      const lines = Array.isArray(intro.title) ? intro.title : [script.title || ""];
      const hl = Number(intro.hl) || 0;
      const tiles = (intro.emojis || []).slice(0, 4);
      setSceneHtml(`
        <div class="ls-scene ls-intro">
          <div>
            ${script.eyebrow ? `<span class="ls-eyebrow">${esc(script.eyebrow)}</span>` : ""}
            <h1 class="ls-intro-title">${lines.map((l, i) => `<span class="${i === hl ? "is-hl" : ""}">${esc(l)}</span>`).join("")}</h1>
            ${intro.sub ? `<p class="ls-intro-sub">${esc(intro.sub)}</p>` : ""}
          </div>
          <div class="ls-intro-grid">
            ${tiles.map((t) => `<div class="ls-tile">${mediaMarkup(t)}</div>`).join("")}
          </div>
        </div>
      `);
      useFullBodyTommy();
      for (const line of intro.say || []) {
        await speak(line);
        if (stopped) return;
      }
    }

    // "build" layout (like the lecture videos): the title stays and each step stacks up as Tommy reaches it
    // (chip + name, then the definition, then the quoted example) and earlier steps stay on screen.
    // Text may mark a key word with **double stars**: it gets a highlighter sweep once it shows.
    const rich = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<mark class="ls-mark">$1</mark>');
    const plain = (t) => String(t || "").replace(/\*\*/g, "");
    const POP_SFX = "/assets/soundeffect/Page_nextbutton.mp3";

    async function playTeachBuild(scene) {
      const words = Array.isArray(scene.title) ? scene.title : [scene.title || ""];
      const hl = Number(scene.hl) || 0;
      const pairs = scene.pairs || [];
      const TONES = ["pink", "purple", "teal", "gold"];
      setSceneHtml(`
        <div class="ls-scene ls-build">
          <h2 class="ls-build-title">${words.map((w, i) => `<span class="${i === hl ? "is-hl" : ""}">${esc(w)}</span>`).join(" ")}</h2>
          <div class="ls-build-steps${pairs.length > 3 ? " is-four" : ""}">
            ${pairs
              .map((pair, i) => {
                const tone = pair.tone || TONES[i % TONES.length];
                const chip = pair.chip || pair.big || (pair.emoji && !isMediaUrl(pair.emoji) ? pair.emoji : String(i + 1));
                const emoji = pair.emoji && !isMediaUrl(pair.emoji) ? pair.emoji : "";
                return `<div class="ls-step" data-step="${i}">
                  <span class="ls-chip is-${tone}${[...String(chip)].length > 3 ? " is-long" : ""}">${esc(chip)}</span>
                  <div class="ls-step-body">
                    <div class="ls-step-name">${esc(pair.home || "")}${emoji ? `<span class="ls-step-emoji">${esc(emoji)}</span>` : ""}</div>
                    ${pair.think ? `<div class="ls-step-think is-in">🤔 ${esc(pair.think)}</div>` : ""}
                    <div class="ls-step-def">${rich(pair.def || pair.sentence || "")}</div>
                    ${pair.quote ? `<div class="ls-step-quote">&ldquo;${rich(pair.quote)}&rdquo;</div>` : ""}
                  </div>
                </div>`;
              })
              .join("")}
          </div>
        </div>
      `);
      const tick = () => {
        const a = new Audio(POP_SFX);
        a.volume = 0.25;
        a.play().catch(() => {});
      };
      const show = (el) => {
        if (!el) return;
        el.classList.add("is-in");
        // the highlighter sweeps in a moment after the text has shown
        setTimeout(() => el.querySelectorAll(".ls-mark").forEach((m) => m.classList.add("is-on")), 450);
      };
      const stepEl = (i) => stageEl.querySelector(`.ls-step[data-step="${i}"]`);
      if (scene.say) {
        await speak(scene.say);
        if (stopped) return;
      }
      for (let i = 0; i < pairs.length; i++) {
        const pair = pairs[i];
        const el = stepEl(i);
        stageEl.querySelectorAll(".ls-step.is-now").forEach((n) => n.classList.remove("is-now"));
        show(el);
        el?.classList.add("is-now");
        tick();
        const marks = [];
        const say = String(pair.say || "");
        marks.push({
          at: shareOf(say, pair.defCue, pair.think ? 0.4 : 0.1),
          fn: () => {
            el?.querySelector(".ls-step-think")?.classList.remove("is-in");
            show(el?.querySelector(".ls-step-def"));
          },
        });
        if (pair.quote) marks.push({ at: shareOf(say, pair.quoteCue, 0.55), fn: () => show(el?.querySelector(".ls-step-quote")) });
        await speak(pair.say, marks);
        if (stopped) return;
        await hooks.onTutorCheck?.();
        if (stopped) return;
      }
      stageEl.querySelectorAll(".ls-step.is-now").forEach((n) => n.classList.remove("is-now"));
      // a little wave over the finished steps: everything on this page, once more, before moving on
      stageEl.querySelectorAll(".ls-step").forEach((n, i) => {
        n.style.setProperty("--wave", `${i * 140}ms`);
        n.classList.add("is-wave");
      });
      await delay(900 + pairs.length * 140);
    }

    async function playTeach(scene) {
      if (scene.layout === "build") return playTeachBuild(scene);
      const words = Array.isArray(scene.title) ? scene.title : [scene.title || ""];
      const hl = Number(scene.hl) || 0;
      const pairs = scene.pairs || [];
      const renderCard = (activeIndex) => {
        const pair = pairs[activeIndex];
        setSceneHtml(`
          <div class="ls-scene ls-teach">
            <div class="ls-teach-head">
              <span class="ls-eyebrow is-purple">Key takeaway</span>
              <h2 class="ls-teach-title">${words.map((w, i) => `<span class="${i === hl ? "is-hl" : ""}">${esc(w)}</span>`).join(" ")}</h2>
              ${
                pairs.length > 1
                  ? `<div class="ls-dots">${pairs.map((_, i) => `<span class="ls-dot ${i === activeIndex ? "is-active" : ""}"></span>`).join("")}</div>`
                  : ""
              }
            </div>
            ${
              pair
                ? `<div class="ls-pair-card">
                    <div class="ls-pair-media">
                      ${mediaMarkup(pair.image || pair.emoji, pair.emoji || "💡")}
                      ${pair.big ? `<span class="ls-pair-big">${esc(pair.big)}</span>` : ""}
                    </div>
                    <div>
                      <h3 class="ls-pair-home">${esc(pair.home || "")}</h3>
                      <p class="ls-pair-sentence">${esc(pair.sentence || "")}</p>
                    </div>
                  </div>`
                : ""
            }
          </div>
        `);
      };
      renderCard(0);
      if (scene.say) {
        await speak(scene.say);
        if (stopped) return;
      }
      for (let i = 0; i < pairs.length; i++) {
        renderCard(i);
        await speak(pairs[i].say);
        if (stopped) return;
        await hooks.onTutorCheck?.();
        if (stopped) return;
      }
    }

    async function playQuiz(scene, cue) {
      const options = scene.options || [];
      const hasMedia = Boolean(scene.image || scene.emoji);
      const renderQuiz = (revealed) => {
        setSceneHtml(`
          <div class="ls-scene ls-quiz">
            <div>
              <span class="ls-eyebrow">Quick quiz</span>
              <h2 class="ls-quiz-q">${esc(scene.q || "")}</h2>
            </div>
            <div class="ls-quiz-body ${hasMedia ? "" : "no-media"}">
              ${hasMedia ? `<div class="ls-quiz-media">${mediaMarkup(scene.image || scene.emoji, "❓")}</div>` : ""}
              <div>
                <ol class="ls-opts">
                  ${options
                    .map((opt, idx) => {
                      const cls = revealed ? (idx === Number(scene.correct) ? "ls-opt is-correct" : "ls-opt is-dim") : "ls-opt";
                      return `<li class="${cls}"><span class="ls-opt-letter">${LETTERS[idx] || idx + 1}</span><span>${esc(opt)}</span></li>`;
                    })
                    .join("")}
                </ol>
                ${revealed && scene.line ? `<p class="ls-quiz-line">✓ ${esc(scene.line)}</p>` : ""}
              </div>
            </div>
          </div>
        `);
      };
      renderQuiz(false);
      hooks.onPreviewQuiz?.(cue);
      await speak(scene.ask);
      if (stopped) return;
      stageEl.classList.add("is-answering");
      const quizPayload = await hooks.onRunQuiz?.(cue);
      stageEl.classList.remove("is-answering");
      if (stopped) return;
      renderQuiz(true);
      const ding = new Audio(CORRECT_SFX);
      ding.volume = 0.45; // a ding, not louder than Tommy
      ding.play().catch(() => {});
      await speak(scene.reveal);
      if (stopped) return;
      if (quizPayload) {
        await showResultPage(cue, quizPayload);
        if (stopped) return;
      }
    }

    // The lines a rendered lesson takes from the video's labels (video-container/autoclass/lesson.mjs).
    const yue = /^(yue|zh-hk)/i.test(String(script.voice?.language || ""));
    const untag = (t) => String(t || "").replace(/<\/?(zh|yue)>/g, "");
    const pollWin = (option) => (yue ? `最多人揀「${option}」！我哋就講下佢。` : `Most of you picked ${option}! Let's talk about it.`);
    const pollTie = yue ? "打和喎！咁兩樣都講埋佢。" : "It's a tie! So we'll do both.";

    async function playPoll(scene, cue) {
      // Ensure ask/thanks audio are cached before opening the 2-page Poll overlay.
      const askUrl = await ensureVoiceUrl(scene.ask);
      const thanksUrl = await ensureVoiceUrl(scene.thanks);
      if (stopped) return;
      cue.poll.askAudio = askUrl || cue.poll.askAudio;
      cue.poll.doneAudio = thanksUrl || cue.poll.doneAudio;
      if (Array.isArray(scene.explain)) {
        const tie = scene.tie || pollTie;
        cue.poll.tieText = untag(tie);
        cue.poll.tieAudio = await ensureVoiceUrl(tie);
        cue.poll.explain = [];
        for (const [i, item] of scene.explain.entries()) {
          const win = item.win || pollWin(scene.options[i]);
          cue.poll.explain.push({ winText: untag(win), winAudio: await ensureVoiceUrl(win) });
        }
        if (stopped) return;
      }
      // The poll overlay is its own page: hide the stage so the previous scene (e.g. the warm-up card)
      // does not sit on top of the voting and results pages.
      stageEl.hidden = true;
      let picks = [];
      try {
        picks = (await hooks.onRunPoll?.(cue)) || [];
      } finally {
        stageEl.hidden = false;
      }
      for (const index of picks) {
        if (stopped || !scene.explain?.[index]) return;
        await playPollExplain(scene, index);
      }
    }

    // The teaching scene for the option the class picked: its picture, and Tommy's lines landing one
    // by one as he says them.
    async function playPollExplain(scene, index) {
      const item = scene.explain[index];
      setSceneHtml(`
        <div class="ls-scene ls-explain">
          <span class="ls-eyebrow is-purple">${esc(yue ? "大家揀咗" : "You picked")}</span>
          <h2 class="ls-explain-title">${esc(scene.options[index])}</h2>
          <div class="ls-explain-body">
            <div class="ls-explain-pic">${mediaMarkup(item.image || item.emoji, "💡")}</div>
            <div class="ls-explain-lines">
              ${item.say.map((line) => `<p class="ls-explain-line">${esc(untag(line))}</p>`).join("")}
            </div>
          </div>
        </div>
      `);
      const rows = [...stageEl.querySelectorAll(".ls-explain-line")];
      for (const [k, line] of item.say.entries()) {
        rows[k]?.classList.add("is-in");
        await speak(line);
        if (stopped) return;
        await delay(BEAT_GAP_MS);
      }
      await delay(600);
    }

    async function playAsk(scene, cue) {
      const badge = scene.warmup ? "Warm-up" : scene.open ? "Share your idea" : "Open question";
      setSceneHtml(`
        <div class="ls-scene ls-ask">
          <div class="ls-ask-card">
            <span class="ls-eyebrow is-teal">${esc(badge)}</span>
            ${scene.emoji ? `<div class="ls-ask-emoji">${esc(scene.emoji)}</div>` : ""}
            <h2 class="ls-ask-q">${esc(scene.q || "")}</h2>
          </div>
        </div>
      `);
      await speak(scene.ask);
      if (stopped) return;
      stageEl.classList.add("is-answering");
      const openPayload = await hooks.onRunAsk?.(cue);
      stageEl.classList.remove("is-answering");
      if (stopped) return;
      await speak(scene.reveal);
      if (stopped) return;
      if (openPayload && cue.result) {
        await showResultPage(cue, openPayload);
        if (stopped) return;
      }
    }

    async function playOutro() {
      stageEl.classList.add("is-hero");
      const outro = script.outro || {};
      const rows = outro.rows || [];
      setSceneHtml(`
        <div class="ls-scene ls-outro">
          <span class="ls-eyebrow is-purple">${esc(outro.badge || "Lesson complete")}</span>
          <div class="ls-outro-grid">
            ${rows
              .map(
                (r) => `<div class="ls-outro-card">
                  <div class="ls-outro-thumb">${mediaMarkup(r[4] || r[0], r[0] || "✨")}</div>
                  <div><strong>${esc(r[1] || "")}</strong><span>${esc([r[2], r[3]].filter(Boolean).join(" "))}</span></div>
                </div>`
              )
              .join("")}
          </div>
          ${outro.bye ? `<p class="ls-outro-bye">${esc(outro.bye)}</p>` : ""}
        </div>
      `);
      useFullBodyTommy();
      await speak(outro.say);
      if (stopped) return;
      await delay(1000);
    }

    async function start(cues) {
      stopped = false;
      paused = false;
      stageEl.hidden = false;
      hooks.onPlayState?.(true);
      // Warm first 3 lines immediately
      for (let i = 0; i < Math.min(orderedLines.length, 3); i++) void ensureVoiceUrl(orderedLines[i]);
      await playIntro();
      stageEl.classList.remove("is-hero");
      if (stopped) return;
      let cuePtr = 0;
      for (const scene of script.scenes || []) {
        if (stopped) return;
        await hooks.onTutorCheck?.();
        if (stopped) return;
        if (scene.kind === "teach") {
          await playTeach(scene);
        } else if (scene.kind === "quiz") {
          const cue = cues[cuePtr++];
          await playQuiz(scene, cue);
        } else if (scene.kind === "poll") {
          const cue = cues[cuePtr++];
          await playPoll(scene, cue);
        } else if (scene.kind === "ask") {
          const cue = cues[cuePtr++];
          await playAsk(scene, cue);
        }
      }
      if (stopped) return;
      await playOutro();
      if (stopped) return;
      stageEl.hidden = true;
      hooks.onEnded?.();
    }

    return { start, pause, resume, togglePause, stop, isPlaying };
  }

  window.LangoAutoclassLive = { createLivePlayer, buildSyntheticLesson };
})();
