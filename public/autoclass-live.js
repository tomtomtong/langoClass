// Live JSON Player for Autoclass (no MP4/WebM video rendering required).
// Plays a validated lesson JSON script directly in #live-stage using cached R2 voice MP3s
// (/uploads/autoclass/_voice/<key>.mp3), synthesizing any missing line on demand via
// POST /api/autoclass/lessons/:id/voice, and delegating interactive scenes (quiz, poll, ask)
// to the host page's existing room engine (public/autoclass.js).
(() => {
  const LETTERS = ["A", "B", "C", "D"];
  const BEAT_GAP_MS = 350;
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

    async function speak(text) {
      const clean = String(text || "").trim();
      if (!clean || stopped) return;
      await waitIfPaused();
      if (stopped) return;
      prefetchAhead(clean);
      const url = await ensureVoiceUrl(clean);
      if (!url || stopped) return;
      await waitIfPaused();
      if (stopped) return;
      await new Promise((resolve) => {
        const audio = new Audio(url);
        currentAudio = audio;
        const done = () => {
          if (currentAudio === audio) currentAudio = null;
          resolve();
        };
        audio.addEventListener("ended", done, { once: true });
        audio.addEventListener("error", done, { once: true });
        audio.play().catch(done);
      });
      if (!stopped) await delay(BEAT_GAP_MS);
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

    function setSceneHtml(html) {
      stageEl.innerHTML = html;
      tommyEl = null;
      ensureTommy();
    }

    function mediaMarkup(src, fallbackEmoji = "✨") {
      if (isMediaUrl(src)) return `<img src="${esc(src)}" alt="" />`;
      return `<span>${esc(src || fallbackEmoji)}</span>`;
    }

    async function playIntro() {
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
      for (const line of intro.say || []) {
        await speak(line);
        if (stopped) return;
      }
    }

    async function playTeach(scene) {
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
      new Audio(CORRECT_SFX).play().catch(() => {});
      await speak(scene.reveal);
      if (stopped) return;
      if (quizPayload) {
        await hooks.onShowResult?.(cue, quizPayload);
        if (stopped) return;
      }
    }

    async function playPoll(scene, cue) {
      // Ensure ask/thanks audio are cached before opening the 2-page Poll overlay.
      const askUrl = await ensureVoiceUrl(scene.ask);
      const thanksUrl = await ensureVoiceUrl(scene.thanks);
      if (stopped) return;
      cue.poll.askAudio = askUrl || cue.poll.askAudio;
      cue.poll.doneAudio = thanksUrl || cue.poll.doneAudio;
      stageEl.classList.add("is-answering");
      await hooks.onRunPoll?.(cue);
      stageEl.classList.remove("is-answering");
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
        await hooks.onShowResult?.(cue, openPayload);
        if (stopped) return;
      }
    }

    async function playOutro() {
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
