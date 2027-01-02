// Live JSON Player for Autoclass (no MP4/WebM video rendering required).
// Plays a validated lesson JSON script directly in #live-stage using cached R2 voice MP3s
// (/uploads/autoclass/_voice/<key>.mp3), synthesizing any missing line on demand via
// POST /api/autoclass/lessons/:id/voice, and delegating interactive scenes (quiz, poll, ask, speak, spell)
// to the host page's existing room engine (public/autoclass.js).
(() => {
  const LETTERS = ["A", "B", "C", "D"];
  // A breath between two of Tommy's lines (pauses inside a line come with the lesson: payload.chunks),
  // both stretched by the lesson's `pace` (as rn/packages/core/src/autoclass/live.ts).
  const BEAT_GAP_MS = 1000;
  const lessonPace = (script) => {
    const p = Number(script?.pace);
    return Number.isFinite(p) && p > 0 ? Math.min(2, Math.max(0.6, p)) : 1;
  };
  // Time for the class to say a phrase back: a longer phrase gets longer (as sayBackMs in live.ts).
  const sayBackMs = (text) => {
    const said = String(text ?? "").replace(/<\/?(zh|yue|en)>|⏸|\*\*/g, "").replace(/[\p{P}\p{S}\s]+/gu, " ");
    const cjk = (said.match(/[\u3400-\u9fff\u3040-\u30ff]/g) || []).length;
    const latin = (said.replace(/[\u3400-\u9fff\u3040-\u30ff]/g, " ").match(/[\p{L}\p{N}]+/gu) || []).length;
    return Math.min(8000, 2500 + cjk * 400 + latin * 700);
  };
  const FULL_TOMMY = "/assets/tommy/tommy-full-talking.webm";
  const TOMMY_TALK = "/assets/tommy/tommy-happy.webm"; // bust, mouth open, only while his voice is playing
  const TOMMY_IDLE = "/assets/tommy/tommy-neutral.webm"; // bust, mouth closed, whenever he is quiet
  const START_SFX = "/assets/soundeffect/Start.mp3";
  const CORRECT_SFX = "/assets/soundeffect/correct.mp3";
  const PAGE_SFX = "/assets/soundeffect/Page_nextbutton.mp3";
  const FANFARE_SFX = "/assets/soundeffect/login_success.mp3";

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
        for (const p of s.pairs || []) push([p.say, p.chant || p.repeat]);
      } else if (s.kind === "fact") {
        push([s.hookSay, s.say, s.whySay, s.doSay]);
      } else if (s.kind === "city") {
        push([s.say, s.arrive]);
      } else if (s.kind === "qa") {
        push([s.say, s.close]);
      } else if (s.kind === "spell") {
        push([s.ask, s.reveal]);
      } else if (s.kind === "appliance") {
        push([s.ask, s.tour || [], s.reveal, (s.steps || []).map((step) => step.say)]);
      } else if (s.kind === "write") {
        push([s.ask, s.reveal]);
      } else if (s.kind === "quiz") {
        push(s.clip ? s.intro : null);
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
        // A character voice reads the NPC lines live. Tommy's cache is only for his own lines, and for
        // an NPC line when the scene names no voice and has no recording.
        (s.turns || []).forEach((turn) =>
          push([turn.pick, s.voice ? "" : turn.hold, turn.cueAudio || s.voice ? "" : turn.cue, turn.replyAudio || s.voice ? "" : turn.reply, turn.again])
        );
        push(s.again);
      }
    }
    push(script.outro?.say);
    push(script.practice?.say);
    return out;
  }

  // The warm-up and sharing-question tags, in the lesson's language (the same words as the labels in createLivePlayer).
  function askTagsOf(script) {
    const lang = String(script?.voice?.language || "");
    if (/^(yue|zh-hk)/i.test(lang)) return { warm: "熱身", share: "講下你嘅諗法" };
    if (/^(zh|cmn)/i.test(lang)) return { warm: "热身", share: "说说你的想法" };
    if (/^ja/i.test(lang)) return { warm: "ウォーミングアップ", share: "あなたの考え" };
    return { warm: "Warm-up", share: "Share your idea" };
  }

  function buildSyntheticLesson(payload) {
    const script = payload.script;
    const askTags = askTagsOf(script);
    const voices = payload.voices || {};
    const voiceUrl = (text) => {
      const v = text ? voices[String(text).trim()] : null;
      return v?.url || v?.parts?.[0]?.url || null;
    };
    // Every recording of a line: one, or one per voice for a line with <zh>…</zh> / <yue>…</yue> tags.
    const voiceUrls = (text) => {
      const v = text ? voices[String(text).trim()] : null;
      const urls = v?.parts?.length ? v.parts.map((part) => part?.url) : [v?.url];
      return urls.filter(Boolean);
    };
    // A line on the results page: the words shown without the voice tags, every recording said in turn.
    const resultLine = (text) => {
      const urls = voiceUrls(text);
      return { text: String(text ?? "").replace(/<\/?(zh|yue|en)>|⏸/g, ""), url: urls[0] || null, urls };
    };
    const mapBank = (bank = {}) => {
      const out = {};
      for (const [key, list] of Object.entries(bank)) {
        if (!Array.isArray(list)) continue;
        out[key] = list.map(resultLine).filter((item) => item.url); // the results page plays `urls`
      }
      return out;
    };
    const cues = [];
    let pollIdx = 0;
    let qIdx = 0;
    let askIdx = 0;
    let speakIdx = 0;
    let spellIdx = 0;
    let applianceIdx = 0;
    (script.scenes || []).forEach((s, i) => {
      if (s.kind === "speak") {
        speakIdx += 1;
        const id = `say${speakIdx}`;
        cues.push({
          at: i,
          resumeAt: i,
          speak: { sentence: s.sentence, seconds: s.seconds || 15 },
          result: { at: i, key: id, wrong: {} },
          exercise: {
            id: `autoclass-${script.id}-${id}`,
            type: "openanswer",
            practice: true,
            title: `${script.title} · Say it with me`,
            items: [{ topic: s.sentence, correctAnswer: s.sentence, sttLanguage: s.language || "en", timeLimit: s.seconds || 15 }],
          },
        });
      } else if (s.kind === "spell") {
        spellIdx += 1;
        const id = `spell${spellIdx}`;
        cues.push({
          at: i,
          resumeAt: i,
          spell: {
            id: `autoclass-${script.id}-${id}`,
            seconds: s.seconds || 60,
            words: (s.words || []).map(({ word, emoji, hint }) => ({ word, emoji, hint })),
          },
          result: { at: i, key: id, wrong: {} },
          exercise: { id: `autoclass-${script.id}-${id}`, type: "spellrace", title: `${script.title} · Spelling race` },
        });
      } else if (s.kind === "appliance") {
        applianceIdx += 1;
        cues.push({
          at: i,
          resumeAt: i,
          appliance: {
            id: `autoclass-${script.id}-machine${applianceIdx}`,
            figure: s.figure,
            title: s.title,
            seconds: s.seconds || 120,
            steps: (s.steps || []).map(({ id, text }) => ({ id, text })),
          },
        });
      } else if (s.kind === "write") {
        // A stroke-order writing scene runs as an appliance one (worker/room-appliance.js): each
        // character is a step, finished when a student has traced it (rn/packages/writing).
        applianceIdx += 1;
        cues.push({
          at: i,
          resumeAt: i,
          appliance: {
            id: `autoclass-${script.id}-machine${applianceIdx}`,
            figure: "write",
            title: s.title,
            seconds: s.seconds || 120,
            steps: [...s.characters].map((text, n) => ({ id: `c${n + 1}`, text })),
          },
        });
      } else if (s.kind === "poll") {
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
              wrong[String(idx)] = lines.map(resultLine).filter((item) => item.url);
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
            ...(warm ? { warmup: true, tag: askTags.warm } : {}),
            ...(s.open && !warm ? { open: true, tag: askTags.share } : {}),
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
          tommyVideo: payload.tommyVideo || "/assets/tommy/tommy-happy.webm",
          leadIns: (script.tutor.leadIns || []).map((t) => voiceUrl(t)).filter(Boolean),
          leadOuts: (script.tutor.leadOuts || []).map((t) => voiceUrl(t)).filter(Boolean),
          breaks: [],
          // The hand is on the phones the whole lesson; a Q&A scene is the time set aside for answers.
          qa: (script.scenes || []).some((s) => s.kind === "qa"),
          anchor: { x: 1460, y: 660, w: 380, h: 380 },
        }
      : null;
    return {
      id: script.id,
      title: script.title,
      liveMode: true,
      theme: script.theme || "",
      visualStyle: script.visualStyle || "",
      presenter: script.presenter || "",
      customVoice: Boolean(script.voice?.inworldVoiceId),
      signUpUrl: script.signUpUrl || "",
      practice: script.practice || null,
      cues,
      analysis: mapBank(script.analysis),
      speakAnalysis: mapBank(script.speakAnalysis),
      tutor,
    };
  }

  function createVivanaAvatar() {
    const avatar = document.createElement("span");
    avatar.className = "vivana-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.innerHTML = '<span class="vivana-motion"><span class="vivana-face"></span><span class="vivana-speech"><i></i><i></i><i></i></span></span>';
    return avatar;
  }

  // The scenes that have a cue (buildSyntheticLesson), which a place that skips ahead must step over.
  const CUE_KINDS = new Set(["quiz", "poll", "ask", "speak", "spell", "appliance", "write"]);

  // Lessons whose drawn teaching cards and quiz pictures fill the screen (the React host: Autoclass.bigArt,
  // rn/packages/core/src/autoclass/live.ts). Their pictures carry the character being taught. Tommy is only a voice
  // on them. The views are areas of the 800 x 600 drawing, 16:9: a card is full height with room for the words on its
  // right; a question leaves the bottom clear for the answer count.
  const BIG_ART_LESSONS = /^hanzi-p1-/;
  const BIG_TEACH_VIEW = "30,0,1067,600";
  const BIG_QUIZ_VIEW = "0,0,1269,714";

  function createLivePlayer({ stageEl, lessonId, payload, hooks }) {
    const bigArt = BIG_ART_LESSONS.test(lessonId);
    const bigQuiz = (scene) => bigArt && scene.kind === "quiz" && Boolean(scene.scene) && !scene.clip?.src;
    const script = payload.script;
    const vivana = script.presenter === "vivana";
    const ielts = lessonId === "ielts-adults-01";
    const interviewPrompt = (q) => {
      if (!ielts) return "";
      if (q === "What do you usually do before you start work or study?") return "question";
      if (q === "When do you find it easiest to concentrate?") return "transfer";
      return "";
    };
    const paperTrial = Boolean(stageEl.closest(".paper-layout-trial"));
    const posterVector = script.visualStyle === "poster-vector";
    const machineLab = /^machine-lab-[1-4]-/.test(lessonId);
    const steamRecap = machineLab && script.visualStyle === "colorfigures";
    const bookendMood = (ielts || posterVector) && script.audio?.bgm?.lobby ? "lobby" : "warm";
    // A style's own chapter transition: a sheet that sweeps across the stage after the opening, at each new
    // part (after a Q&A) and before the ending. Its look is the class's CSS; other changes keep the fade.
    const chapterWipe = paperTrial ? "paper-trial-wipe" : script.visualStyle === "christmas" ? "xmas-wipe" : script.visualStyle === "colorfigures" ? "cf-wipe" : "";
    let paperChapter = false;
    const PACE = lessonPace(script);
    // Shared with preloadLesson, which may still be making the later lines in the background after the class
    // has started: a line it has made is seen here, and one it is making now is awaited, not made twice.
    const voiceMap = payload.voices || (payload.voices = {});
    const inflightVoice = payload.voiceInflight || (payload.voiceInflight = new Map());
    const orderedLines = collectOrderedLines(script);
    let lineCursor = 0;
    // The chunks Tommy says a line in, with the pause after each (the server cuts it where a teacher
    // stops: after a sentence, a question, an option). A line not in the map is one chunk.
    const lineChunks = payload.chunks || {};
    const chunksOf = (line) => lineChunks[line] || [{ text: line, pause: 0 }];

    let stopped = false;
    let paused = false;
    let pauseResolvers = [];
    let currentAudio = null;
    let classGreeting = "";
    let audioHoldKind = null; // "duck" under Tommy's voice, "silence" under a song or clip
    let tommyEl = null;
    let tommyTalking = false;
    // How the scene on screen shows Tommy ("full", "bust", "side" or "off", from `scene.tommy`); null is the usual corner bust.
    let tommyShot = null;

    function isPlaying() {
      return !stopped && !paused;
    }

    // What the lesson is sounding right now, so background music can duck under Tommy and
    // stay out of a song. Null when nothing of the lesson is audible (a pause, a gap, a quiz wait).
    function audioHold() {
      const audio = currentAudio;
      if (!audio || audio.paused || audio.ended) return null;
      return audioHoldKind;
    }

    function setCurrentAudio(el, hold) {
      currentAudio = el;
      audioHoldKind = el ? hold : null;
    }

    let sfxCtx = null;

    function ensureSfxCtx() {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        sfxCtx ||= new Ctor();
        if (sfxCtx.state === "suspended") sfxCtx.resume().catch(() => {});
        return sfxCtx;
      } catch {
        return null;
      }
    }
    window.addEventListener("pointerdown", ensureSfxCtx, { passive: true });
    window.addEventListener("keydown", ensureSfxCtx, { passive: true });

    function playTone(notes, { decay = 0.45, level = 0.9 } = {}) {
      try {
        const ctx = ensureSfxCtx();
        if (!ctx) return;
        const start = ctx.currentTime + 0.01;
        for (const [freq, at] of notes) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, start + at);
          gain.gain.setValueAtTime(0.0001, start + at);
          gain.gain.linearRampToValueAtTime(0.14 * level, start + at + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + at + decay);
          osc.connect(gain).connect(ctx.destination);
          osc.start(start + at);
          osc.stop(start + at + decay + 0.05);
        }
      } catch {
        /* no Web Audio */
      }
    }

    // Crisp rising countdown tick (3 -> 2 -> 1) for the fun-fact guessing beat.
    function playCountdownBeat(left, total) {
      const idx = Math.max(0, total - left);
      const scale = [587.33, 659.25, 783.99, 880, 987.77]; // D5, E5, G5, A5, B5
      const freq = scale[Math.min(idx, scale.length - 1)];
      playTone(
        [
          [freq, 0],
          [freq * 2, 0],
        ],
        { decay: left === 1 ? 0.28 : 0.2, level: left === 1 ? 1.05 : 0.85 }
      );
    }

    function playSwoosh() {
      try {
        const ctx = ensureSfxCtx();
        if (!ctx) return;
        const now = ctx.currentTime + 0.01;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.35);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.28, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.42);
      } catch {
        /* no Web Audio */
      }
    }

    function playSfx(src, volume = 0.8) {
      const a = new Audio(src);
      a.volume = Math.max(0, Math.min(1, volume));
      a.play().catch(() => {});
    }

    // A lesson can give its own sound for three moments (`script.audio.sfx`: enter, reveal, done). A moment it
    // gives nothing for keeps the shared sound. Returns true when the lesson's own sound played.
    const lessonSfx = script.audio?.sfx || {};
    function playCue(name, fallbackSrc, fallbackVolume = 0.8) {
      const own = lessonSfx[name];
      if (own?.src) {
        playSfx(own.src, own.volume ?? 0.7);
        return true;
      }
      if (fallbackSrc) playSfx(fallbackSrc, fallbackVolume);
      return false;
    }
    let popQuietUntil = 0;

    // Crisp page turn when a new card/step comes up, matched to ElevenLabs speech loudness.
    function pop() {
      if (Date.now() < popQuietUntil) return; // the lesson's own "enter" sound has just played
      playSfx(PAGE_SFX, 0.72);
    }

    function waitIfPaused() {
      if (!paused || stopped) return Promise.resolve();
      return new Promise((resolve) => pauseResolvers.push(resolve));
    }

    function pause() {
      if (paused || stopped) return;
      paused = true;
      currentAudio?.pause();
      tommyEl?.querySelectorAll("video").forEach((v) => v.pause());
      tommyEl?.classList.add("is-paused");
      hooks.onPlayState?.(false);
    }

    function resume() {
      if (!paused || stopped) return;
      paused = false;
      currentAudio?.play().catch(() => {});
      tommyEl?.classList.remove("is-paused");
      applyTommyFace();
      const list = pauseResolvers;
      pauseResolvers = [];
      list.forEach((fn) => fn());
      hooks.onPlayState?.(true);
    }

    function togglePause() {
      if (paused) resume();
      else pause();
    }

    // A line Tommy has not got a recording of yet is made on demand, which can take several seconds. A wait that long
    // shows a card (Tommy and "one moment") instead of a frozen screen; a short one shows nothing.
    let loadingEl = null;
    let loadingCount = 0;
    const LOADING_DELAY_MS = 700;
    function showLoading() {
      if (loadingEl || stopped) return;
      const host = stageEl.closest(".frame") || tommyHost();
      const box = document.createElement("div");
      box.className = "ls-loading";
      box.setAttribute("role", "status");
      box.innerHTML = `<div class="ls-loading-card">${vivana ? "" : `<video class="ls-loading-tommy" src="${TOMMY_IDLE}" muted loop autoplay playsinline></video>`}<p class="ls-loading-text">${esc(L.loading)}<span class="ls-loading-dots" aria-hidden="true"><i></i><i></i><i></i></span></p></div>`;
      if (vivana) box.querySelector(".ls-loading-card").prepend(createVivanaAvatar());
      host.appendChild(box);
      box.querySelector("video")?.play?.().catch?.(() => {});
      loadingEl = box;
    }
    function hideLoading() {
      const box = loadingEl;
      loadingEl = null;
      if (!box) return;
      box.classList.add("is-out");
      setTimeout(() => box.remove(), 300);
    }
    async function whileLoading(promise) {
      loadingCount += 1;
      const timer = setTimeout(showLoading, LOADING_DELAY_MS);
      try {
        return await promise;
      } finally {
        clearTimeout(timer);
        loadingCount -= 1;
        if (loadingCount <= 0) hideLoading();
      }
    }

    function stop() {
      stopped = true;
      paused = false;
      const list = pauseResolvers;
      pauseResolvers = [];
      list.forEach((fn) => fn());
      if (currentAudio) {
        currentAudio.pause();
        setCurrentAudio(null);
      }
      clearTimeout(talkOffTimer);
      audioReady.clear();
      pictures.length = 0;
      tommyEl?.remove();
      tommyEl = null;
      loadingEl?.remove();
      loadingEl = null;
      tommyTalking = false;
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

    // The recordings of a line, in order: one, or one per voice for a line with <zh>…</zh> tags.
    const urlsOf = (entry) => (entry?.parts ? entry.parts.map((p) => p.url).filter(Boolean) : entry?.url ? [entry.url] : []);

    async function ensureVoiceUrls(text) {
      const clean = String(text || "").trim();
      if (!clean) return [];
      const entry = voiceMap[clean];
      if (entry?.cached && urlsOf(entry).length) return urlsOf(entry);
      if (inflightVoice.has(clean)) return inflightVoice.get(clean);
      const promise = (async () => {
        try {
          const res = await fetch(`/api/autoclass/lessons/${encodeURIComponent(lessonId)}/voice`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ text: clean }),
            ...(machineLab ? { signal: AbortSignal.timeout(12000) } : {}),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && urlsOf(data).length) {
            voiceMap[clean] = data.parts ? { parts: data.parts, cached: true } : { key: data.key || "", url: data.url, cached: true };
            return urlsOf(data);
          }
        } catch (err) {
          console.warn("autoclass-live: voice fetch failed", err);
        }
        return urlsOf(entry);
      })();
      inflightVoice.set(clean, promise);
      const urls = await promise;
      inflightVoice.delete(clean);
      return urls;
    }

    // One recording, for the room engine's own players (the poll's lines): the first piece.
    async function ensureVoiceUrl(text) {
      return (await ensureVoiceUrls(text))[0] || "";
    }

    function prefetchAhead(fromText) {
      const idx = orderedLines.indexOf(String(fromText || "").trim());
      if (idx >= 0) lineCursor = Math.max(lineCursor, idx + 1);
      for (let i = lineCursor; i < Math.min(orderedLines.length, lineCursor + 3); i++) warmLine(orderedLines[i]);
    }

    // A recording's file is fetched ahead too, not only its address: a new Audio(url) made when the chunk is due
    // waits for the network, which showed as a stall between two chunks of one line (a pause after every sentence).
    const audioReady = new Map();
    function preloadAudio(url) {
      if (!url || stopped || audioReady.has(url)) return;
      const el = new Audio();
      el.preload = "auto";
      el.src = url;
      audioReady.set(url, el);
    }
    function takeAudio(url) {
      const el = audioReady.get(url);
      audioReady.delete(url);
      return el || new Audio(url);
    }

    function warmLine(line) {
      for (const chunk of chunksOf(String(line || "").trim())) void ensureVoiceUrls(chunk.text).then((urls) => urls.forEach(preloadAudio));
    }

    // The lesson's pictures, fetched (and decoded) a few at a time in the order they show, so a card's picture is
    // there when the card pops in instead of arriving halfway through its animation.
    const pictures = [];
    function preloadPictures() {
      const urls = [];
      const walk = (v) => {
        if (typeof v === "string") {
          if (isMediaUrl(v) && /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(v) && !urls.includes(v)) urls.push(v);
        } else if (Array.isArray(v)) v.forEach(walk);
        else if (v && typeof v === "object") Object.values(v).forEach(walk);
      };
      walk(payload.scenePictures || runningPictures(lessonId));
      walk(script.scenes);
      walk(script.intro);
      let next = 0;
      const lane = async () => {
        while (next < urls.length && !stopped) {
          const img = new Image();
          img.decoding = "async";
          img.src = urls[next++];
          pictures.push(img); // kept, so the decoded picture is not dropped before its scene
          await (img.decode ? img.decode().catch(() => {}) : new Promise((r) => (img.onload = img.onerror = r)));
        }
      };
      void Promise.all([lane(), lane(), lane()]);
    }

    // Says a line. `marks` = [{ at: 0..1, fn }]: each fn runs once when the voice reaches that share of the line,
    // so a slide can build up while Tommy talks (the voice has no word timings, so the share is an estimate).
    // `gapMs`: the quiet after the line. `onChunk(chunk)` runs as each chunk of the line is about to be voiced (the quiz lights each option as it is read).
    async function speak(text, marks = [], onChunk = null, gapMs = BEAT_GAP_MS * PACE) {
      const clean = String(text || "").trim();
      if (!clean || stopped) return;
      await waitIfPaused();
      if (stopped) return;
      const chunks = chunksOf(clean);
      warmLine(clean); // every chunk at once, so the next is ready while this one plays
      prefetchAhead(clean);
      const pending = [...marks].sort((a, b) => a.at - b.at);
      const fireUpTo = (share) => {
        while (pending.length && share >= pending[0].at) pending.shift().fn();
      };
      // Where each chunk sits in the line, by its share of the letters: a slide's build marks
      // (shares of the whole line) land in the right chunk.
      const sizes = chunks.map((c) => Math.max(1, c.text.length));
      const total = sizes.reduce((a, b) => a + b, 0);
      let start = 0;
      let saidAny = false;
      for (const [c, chunk] of chunks.entries()) {
        if (stopped) return;
        const from = start / total;
        const span = sizes[c] / total;
        start += sizes[c];
        const urls = await whileLoading(ensureVoiceUrls(chunk.text));
        await waitIfPaused();
        if (stopped) return;
        onChunk?.(chunk, c);
        // A line in several voices: the share of the chunk is the piece's place plus how far into it.
        for (const [k, url] of urls.entries()) {
          if (stopped) return;
          saidAny = true;
          setTommyTalking(!chunk.speaker);
          await new Promise((resolve) => {
            const audio = takeAudio(url);
            setCurrentAudio(audio, "duck");
            const fire = () => {
              const d = audio.duration;
              fireUpTo(from + (span * (k + (d ? audio.currentTime / d : 1))) / urls.length);
            };
            const timer = pending.length ? setInterval(fire, 80) : 0;
            let watchdog;
            const done = () => {
              clearInterval(timer);
              clearInterval(watchdog);
              audio.removeEventListener("ended", done);
              audio.removeEventListener("error", done);
              fire();
              if (currentAudio === audio) setCurrentAudio(null);
              resolve();
            };
            if (machineLab) {
              let position = audio.currentTime;
              let stalledFor = 0;
              watchdog = setInterval(() => {
                if (paused) return;
                if (audio.currentTime !== position) {
                  position = audio.currentTime;
                  stalledFor = 0;
                } else if (stopped || (stalledFor += 500) >= 8000) {
                  audio.pause();
                  done();
                }
              }, 500);
            }
            audio.addEventListener("ended", done, { once: true });
            audio.addEventListener("error", done, { once: true });
            audio.play().catch(done);
          });
          setTommyTalking(false);
        }
        fireUpTo(from + span);
        // The pause after the chunk, as a teacher stops after a sentence, a question or an option.
        if (urls.length && chunk.pause && c < chunks.length - 1 && !stopped) await delay(chunk.pause * PACE);
      }
      pending.splice(0).forEach((m) => m.fn());
      if (saidAny && !stopped) await delay(gapMs);
    }

    // Where in a line a phrase starts, as 0..1 (the phrase's position in the text; a bit early so it lands as he says it).
    function shareOf(line, phrase, fallback) {
      const at = phrase ? String(line).indexOf(phrase) : -1;
      if (at < 0) return fallback;
      return Math.max(0, at / Math.max(1, String(line).length) - 0.03);
    }

    // The results page is the host page's own screen (with its own Tommy): hide the stage so the last scene's
    // card and corner Tommy do not sit on top of it. The next scene shows the stage again.
    async function showResultPage(cue, payload) {
      stageEl.hidden = true;
      await hooks.onShowResult?.(cue, payload);
    }

    // Out, then in: the old scene fades out and drifts up as a ghost while the new one waits invisible
    // (animation-delay), then the new scene fades in. They never show at the same time, so no stacking.
    function setSceneHtml(html) {
      const old = stageEl.hidden ? null : stageEl.querySelector(":scope > .ls-scene");
      // The same kind of scene re-rendered (the next card of a teach scene) is not a scene change: swap
      // the content in place and let only the card animate, instead of fading the whole page out and in.
      const tpl = document.createElement("template");
      tpl.innerHTML = html.trim();
      const sameKind = old && tpl.content.firstElementChild?.className === old.className;
      // The old scene itself fades out, not a clone of it: a clone starts every entrance animation inside
      // it again (the card slides in, the picture and the big word pop up from nothing), which showed as
      // the leaving scene flashing at every change. The new scene goes in front of it in the DOM, so a
      // lookup like stageEl.querySelector(".ls-step") still finds the new one first.
      const motion = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      const paperWipe = Boolean(chapterWipe) && motion && !sameKind && (paperChapter || old?.classList.contains("ls-intro"));
      paperChapter = false;
      const ghost = old && !sameKind && motion && !paperWipe ? old : null;
      stageEl.hidden = false;
      for (const n of [...stageEl.childNodes]) if (n !== ghost) n.remove();
      stageEl.insertAdjacentHTML("afterbegin", html);
      if (paperWipe) {
        const sheet = document.createElement("div");
        sheet.className = chapterWipe;
        sheet.setAttribute("aria-hidden", "true");
        sheet.addEventListener("animationend", () => sheet.remove(), { once: true });
        stageEl.append(sheet);
      }
      if (sameKind) stageEl.querySelector(":scope > .ls-scene")?.style.setProperty("animation", "none");
      if (ghost) {
        ghost.querySelectorAll("video, audio, .ls-saywith").forEach((n) => n.remove());
        // A scene that was re-rendered in place has `animation: none` inline: without this it would not fade
        // out but sit over the next scene and then vanish in one frame.
        ghost.style.removeProperty("animation");
        ghost.classList.add("ls-ghost");
        setTimeout(() => ghost.remove(), 460);
      }
      ensureTommy();
    }

    // Tommy stands on the screen's bottom edge (outside the 16:9 frame, so the black letterbox
    // does not leave him floating). The corner bust is the closed-mouth clip until he actually speaks.
    function tommyHost() {
      return stageEl.closest(".stage") || stageEl;
    }

    let talkOffTimer = 0;

    function makeTommyClip(src, kind) {
      const v = document.createElement("video");
      v.className = `ls-tommy-clip is-${kind}`;
      v.src = src;
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.preload = "auto";
      v.play().catch(() => {});
      return v;
    }

    // Idle and talking stay loaded together. Swapping a video's src blanks it for a frame, which
    // read as a flicker every time a sentence started or ended.
    function placeTommy(shot) {
      const kind = shot === true ? "full" : shot || "bust";
      const host = tommyHost();
      if (!tommyEl || !host.contains(tommyEl)) {
        const box = document.createElement("div");
        box.className = "ls-tommy";
        if (ielts) {
          box.classList.add("ielts-coach");
        } else if (vivana) {
          box.classList.add("ls-vivana");
          box.append(createVivanaAvatar());
        } else {
          box.append(makeTommyClip(TOMMY_IDLE, "idle"), makeTommyClip(TOMMY_TALK, "talk"), makeTommyClip(FULL_TOMMY, "full"));
        }
        tommyEl = box;
        host.appendChild(box);
      }
      tommyEl.classList.toggle("is-full", kind === "full");
      tommyEl.classList.toggle("is-side", kind === "side");
      tommyEl.classList.toggle("is-off", kind === "off");
      stageEl.classList.toggle("is-tommy-side", kind === "side"); // the scene leaves room beside the larger bust
      stageEl.classList.toggle("is-tommy-off", kind === "off");
      applyTommyFace();
      return tommyEl;
    }

    // The opening and the ending are always full length; in between a scene may pick its own shot (`scene.tommy`).
    function ensureTommy() {
      return placeTommy(stageEl.classList.contains("is-hero") ? "full" : tommyShot);
    }

    function applyTommyFace() {
      if (!tommyEl || paused) return;
      const full = tommyEl.classList.contains("is-full");
      if (vivana) {
        tommyEl.querySelector(".vivana-avatar").classList.toggle("is-speaking", tommyTalking);
        return;
      }
      tommyEl.classList.toggle("is-talking", Boolean(tommyTalking) && !full);
      tommyEl.classList.toggle("is-quiet", !tommyTalking); // full length has no quiet clip: the CSS sways the still frame
      for (const v of tommyEl.querySelectorAll("video")) {
        const isFull = v.classList.contains("is-full");
        const shouldPlay = isFull ? full && tommyTalking : true;
        if (shouldPlay) {
          if (v.paused) v.play().catch(() => {});
        } else if (!v.paused) v.pause();
      }
    }

    // The talking bust shows only while Tommy's own voice is going. A short gap between two
    // pieces of one line does not swap, or his hands would jump down and straight back up.
    function setTommyTalking(on) {
      tommyTalking = Boolean(on);
      clearTimeout(talkOffTimer);
      if (!tommyEl) return;
      if (on) {
        applyTommyFace();
        return;
      }
      talkOffTimer = setTimeout(() => {
        if (!tommyTalking) applyTommyFace();
      }, 280);
    }

    // Intro and outro show Tommy full length (the corner video is only head and shoulders).
    function useFullBodyTommy() {
      placeTommy(true);
    }

    // The words the stage writes itself, in the lesson's language (as video-container/autoclass/lesson.mjs).
    const yue = /^(yue|zh-hk)/i.test(String(script.voice?.language || ""));
    // A Mandarin-voiced lesson (e.g. Cantonese taught in Mandarin) gets Mandarin labels, not English.
    const mandarin = /^(zh|cmn)/i.test(String(script.voice?.language || ""));
    // A Japanese-voiced lesson (Japanese, or English taught in Japanese) gets Japanese labels.
    const japanese = /^ja/i.test(String(script.voice?.language || ""));
    const L = japanese
      ? { practiceTag: "Lango アプリで練習", sayWithMe: (w) => `いっしょに言おう：<b>${esc(w)}</b>！`, speakTag: "言ってみよう", turnOf: (n, total) => `${n} / ${total} 回目`, pickWho: "つぎは", speakHint: "🎤 スマホで言ってみよう", wellDone: "よくできました！", freeLine: "なんでも話してね 🎤", takeawayTag: "ポイント", warmTag: "ウォーミングアップ", shareTag: "あなたの考え", openTag: "自由に答えよう", doneBadge: "レッスン完了", quizTag: "クイズ", listen: "🎧 よく聞いてね", loading: "少しまってね、準備中", adTag: "📺 もとの広告", spellTag: "スペル競争！", spellHint: "📱 スマホでつづろう", machineTag: "いっしょにやろう！", machineHint: "📱 スマホで一つずつ", writeTag: "いっしょに書こう！", writeHint: "📱 スマホでなぞろう", factTag: (n) => `豆知識 #${n}`, guessPrompt: "予想してみよう！", whyTag: "どうして？", doTag: "やってみよう", cardTag: "豆知識カード", storyTag: "おはなし", storyCardTag: "おはなしカード", qaTag: "質問タイム", qaHint: "✋ 質問は？スマホの ✋ ボタンをタップしてね", qaLast: "時間です！最後の質問に答えておわりにします" }
      : mandarin
      ? { practiceTag: "用 Lango App 练习", sayWithMe: (w) => `跟我说：<b>${esc(w)}</b>！`, speakTag: "轮到你说", turnOf: (n, total) => `第 ${n} / ${total} 轮`, pickWho: "轮到", speakHint: "🎤 用手机说出来", wellDone: "说得好！", freeLine: "想说什么都行 🎤", takeawayTag: "重点", warmTag: "热身", shareTag: "说说你的想法", openTag: "开放题", doneBadge: "本课完成", quizTag: "小测验", listen: "🎧 请仔细听", loading: "稍等一下，正在准备", adTag: "📺 原来的广告", spellTag: "拼字比赛！", spellHint: "📱 用手机拼字", machineTag: "跟着做！", machineHint: "📱 用手机一步步做", writeTag: "跟着写！", writeHint: "📱 用手机描字", factTag: (n) => `冷知识 #${n}`, guessPrompt: "先猜一猜！", whyTag: "为什么？", doTag: "试一试", cardTag: "冷知识卡", storyTag: "故事", storyCardTag: "故事卡", qaTag: "问答时间", qaHint: "✋ 有问题？用手机点「问 Tommy」", qaLast: "时间到！答完最后的问题就结束" }
      : yue
      ? { practiceTag: "用 Lango App 練習", sayWithMe: (w) => `跟我講：<b>${esc(w)}</b>！`, speakTag: "到你講", turnOf: (n, total) => `第 ${n} / ${total} 輪`, pickWho: "輪到", speakHint: "🎤 用手機講出嚟", wellDone: "做得好！", freeLine: "想講乜都得 🎤", takeawayTag: "重點", warmTag: "熱身", shareTag: "講下你嘅諗法", openTag: "開放題", doneBadge: "今堂完成", quizTag: "小測驗", listen: "🎧 專心聽下", loading: "等我一陣，準備緊", adTag: "📺 原裝廣告", spellTag: "串字比賽！", spellHint: "📱 用手機串字", machineTag: "跟住做！", machineHint: "📱 用手機一步步做", writeTag: "跟住寫！", writeHint: "📱 用手機描字", factTag: (n) => `冷知識 #${n}`, guessPrompt: "估下先！", whyTag: "點解？", doTag: "做做睇", cardTag: "冷知識卡", storyTag: "故事", storyCardTag: "故事卡", qaTag: "問答時間", qaHint: "✋ 有問題？用手機㩒「問 Tommy」", qaLast: "夠鐘喇！答完最後嘅問題就收工" }
      : { practiceTag: "Practise in the Lango app", sayWithMe: (w) => `Say it with me: <b>${esc(w)}</b>!`, speakTag: "Your turn to speak", turnOf: (n, total) => `Round ${n} of ${total}`, pickWho: "Your turn,", speakHint: "🎤 Say it on your phone", wellDone: "Well done!", freeLine: "Say anything you like 🎤", takeawayTag: "Key takeaway", warmTag: "Warm-up", shareTag: "Share your idea", openTag: "Open question", doneBadge: "Lesson complete", quizTag: "Quick quiz", listen: "🎧 Listen closely", loading: "One moment, getting ready", adTag: "📺 The original ad", spellTag: "Spelling race!", spellHint: "📱 Spell on your phone", machineTag: "Do it with me!", machineHint: "📱 Do the steps on your phone", writeTag: "Write it with me!", writeHint: "📱 Trace it on your phone", factTag: (n) => `Fun fact #${n}`, guessPrompt: "Take a guess!", whyTag: "Why?", doTag: "Try it!", cardTag: "Trivia card", storyTag: "Story", storyCardTag: "Story card", qaTag: "Q&A time", qaHint: "✋ Got a question? Tap “Ask Tommy” on your phone", qaLast: "Time's up! We'll finish the last questions" };
    // A lesson can ask for longer quiet holds (script.pace, seconds). Without it, the short beats stay.
    const paceMs = (key) => {
      const n = Number(script.pace?.[key]);
      return Number.isFinite(n) && n > 0 ? Math.round(n * 1000) : 0;
    };
    // The quiet after a teaching point (`pace.point`): it takes the place of the gap after the line and the hold
    // before the next card.
    const pointGapMs = paceMs("point") || BEAT_GAP_MS * PACE;
    const pointHoldMs = paceMs("point") ? 0 : 1200 * PACE;
    // A fact card's hand-drawn scenes (and Animal Homes' pair.stage.scene) play in a little page of their own
    // (autoclass-scene-frame.html, the way the city does).
    // Chris and Jessica guess along on a trivia card (four square poses in a strip: thinking, then cheering).
    const DETECTIVES = ["/assets/autoclass/story-poses/chris.webp", "/assets/autoclass/story-poses/jessica.webp"];

    // "Say it with me" after a teaching pair: the word (or the chant) on screen, Tommy says it, and a beat
    // for the class to say it back.
    async function sayWithMe(pair) {
      const line = pair.chant || pair.repeat;
      if (!line) return;
      const box = document.createElement("div");
      box.className = "ls-saywith";
      box.innerHTML = pair.chant ? esc(untag(pair.chant)) : L.sayWithMe(pair.home || "");
      stageEl.querySelector(".ls-scene")?.appendChild(box);
      requestAnimationFrame(() => box.classList.add("is-in"));
      try {
        await speak(line, [], null, pointGapMs);
        if (stopped) return;
        const echo = paceMs("echo");
        if (echo) box.classList.add("is-hold");
        await delay(echo || sayBackMs(pair.chant || pair.home || pair.repeat) * PACE);
      } finally {
        box.remove(); // a skip must not leave the box behind to show over the next scene
      }
    }

    // The frame of a drawn scene. `hold`: it shows still and plays when `go()` is called (the story card's reveal).
    // `view`: the area of the drawing to show, for a card that fills the screen.
    const sceneFrame = (name, hold, revealed = false, view = "") =>
      `<iframe class="ls-scene-frame" src="/autoclass-scene-frame.html?scene=${encodeURIComponent(name)}${hold ? "&hold=1" : ""}${revealed ? "&revealed=1" : ""}${view ? `&view=${view}` : ""}" title="" tabindex="-1" aria-hidden="true"></iframe>`;
    function sceneGo(root) {
      const frame = root?.querySelector(".ls-scene-frame");
      if (!frame) return;
      const send = () => frame.contentWindow?.postMessage({ cf: "scene", go: true }, "*");
      send();
      frame.addEventListener("load", send, { once: true }); // not loaded yet: its page listens by then
    }

    // The phone, the raised hand, the headphones, the thinking bubble and the page in the player's own hints (a game
    // or writing page, the Q&A page, a quiz's "listen" chip, a story card's guess prompt, the report card) are drawn
    // and move a little, in place of the 📱 ✋ 🎧 🤔 📄 emoji the words carry (📱 and ✋ match the host app's).
    const HINT_ICONS = {
      "📱": `<svg class="ls-hint-icon" viewBox="0 0 24 28" aria-hidden="true"><g><animateTransform attributeName="transform" type="rotate" values="0 12 26;-9 12 26;9 12 26;-6 12 26;0 12 26;0 12 26" keyTimes="0;0.1;0.2;0.3;0.4;1" dur="2.4s" repeatCount="indefinite"/><rect x="5" y="2" width="14" height="24" rx="3.5" fill="#ffffff" stroke="#3a2a55" stroke-width="2"/><rect x="7.5" y="5.5" width="9" height="13.5" rx="1.5" fill="#C9B6F2"/><circle cx="12" cy="22.5" r="1.5" fill="#3a2a55"/></g></svg>`,
      "✋": `<svg class="ls-hint-icon" viewBox="0 0 24 28" aria-hidden="true"><g><animateTransform attributeName="transform" type="rotate" values="0 12 26;-14 12 26;12 12 26;-8 12 26;0 12 26;0 12 26" keyTimes="0;0.12;0.24;0.36;0.48;1" dur="2s" repeatCount="indefinite"/><g fill="#f7d3b5" stroke="#b8805c" stroke-width="1.4"><rect x="5" y="5" width="3.4" height="11" rx="1.7"/><rect x="8.6" y="2.5" width="3.4" height="13" rx="1.7"/><rect x="12.2" y="2.5" width="3.4" height="13" rx="1.7"/><rect x="15.8" y="4.5" width="3.4" height="11" rx="1.7"/><rect x="17" y="12" width="3.4" height="8" rx="1.7" transform="rotate(30 18.7 16)"/><rect x="5" y="12" width="14.6" height="13" rx="5.5"/></g></g></svg>`,
      "🎧": `<svg class="ls-hint-icon" viewBox="0 0 24 28" aria-hidden="true"><g><animateTransform attributeName="transform" type="translate" values="0 0;0 -1.5;0 0;0 0" keyTimes="0;0.2;0.4;1" dur="1.6s" repeatCount="indefinite"/><path d="M4 18 V13 a8 8 0 0 1 16 0 V18" fill="none" stroke="#3a2a55" stroke-width="2.4" stroke-linecap="round"/><rect x="2.5" y="15" width="5" height="9" rx="2.2" fill="#F57FA8" stroke="#3a2a55" stroke-width="1.6"/><rect x="16.5" y="15" width="5" height="9" rx="2.2" fill="#F57FA8" stroke="#3a2a55" stroke-width="1.6"/></g></svg>`,
      "🤔": `<svg class="ls-hint-icon" viewBox="0 0 24 28" aria-hidden="true"><g><animateTransform attributeName="transform" type="rotate" values="0 12 14;-8 12 14;8 12 14;0 12 14;0 12 14" keyTimes="0;0.15;0.3;0.45;1" dur="2.2s" repeatCount="indefinite"/><circle cx="4.5" cy="25" r="1.6" fill="#ffffff" stroke="#3a2a55" stroke-width="1.2"/><circle cx="7.5" cy="21.5" r="2.4" fill="#ffffff" stroke="#3a2a55" stroke-width="1.2"/><ellipse cx="14" cy="11" rx="9.5" ry="8.5" fill="#ffffff" stroke="#3a2a55" stroke-width="1.6"/><text x="14" y="15.6" text-anchor="middle" font-size="12" font-weight="900" fill="#F57FA8" font-family="sans-serif">?</text></g></svg>`,
      "📄": `<svg class="ls-hint-icon" viewBox="0 0 24 28" aria-hidden="true"><path d="M5 2 H15 L20 7 V26 H5Z" fill="#ffffff" stroke="#3a2a55" stroke-width="1.8" stroke-linejoin="round"/><path d="M15 2 V7 H20" fill="#E3F7F1" stroke="#3a2a55" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 12 H17 M8 16 H17 M8 20 H14" stroke="#7a5cd6" stroke-width="1.8" stroke-linecap="round"><animate attributeName="stroke-dasharray" values="0 20;20 0;20 0" keyTimes="0;0.5;1" dur="2.4s" repeatCount="indefinite"/></path></svg>`,
    };
    const hintHtml = (text) => String(text ?? "").split(/(📱|✋|🎧|🤔|📄)/u).map((part) => HINT_ICONS[part] || esc(part)).join("");

    function mediaMarkup(src, fallbackEmoji = "✨") {
      if (isMediaUrl(src)) return `<img src="${esc(src)}" alt="" />`;
      return `<span>${esc(src || fallbackEmoji)}</span>`;
    }

    function paperTitle(line) {
      return [...line].map((glyph) => glyph.trim()
        ? `<i aria-hidden="true">${esc(glyph)}</i>`
        : `<i class="paper-title-space" aria-hidden="true"></i>`).join("");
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
            <h1 class="ls-intro-title"${paperTrial ? ` aria-label="${esc(lines.join(" "))}"` : ""}>${lines.map((l, i) => `<span class="${i === hl ? "is-hl" : ""}">${paperTrial ? paperTitle(l) : esc(l)}</span>`).join("")}</h1>
            ${intro.sub ? `<p class="ls-intro-sub">${esc(intro.sub)}</p>` : ""}
          </div>
          ${paperTrial ? "" : `<div class="ls-intro-grid">
            ${tiles.map((t) => String(t).startsWith("scene:")
              ? `<div class="ls-tile has-scene">${sceneFrame(`icon-${String(t).slice(6)}`, false)}</div>` // a small moving icon
              : `<div class="ls-tile">${mediaMarkup(t)}</div>`).join("")}
          </div>`}
        </div>
      `);
      useFullBodyTommy();
      playCue("enter", START_SFX, posterVector ? 0.28 : 0.85);
      for (const line of [classGreeting, ...(intro.say || [])].filter(Boolean)) {
        await speak(line);
        if (stopped) return;
      }
    }

    // The street first, with a pin on the place Tommy names; then the camera dives onto it (public/autoclass-city.js)
    // while he is still talking, and he says what is there once it lands. Nothing is asked.
    async function playCity(scene) {
      const city = window.LangoCity;
      if (!city) {
        await speak(scene.say);
        if (!stopped && scene.arrive) await speak(scene.arrive);
        return;
      }
      const words = Array.isArray(scene.title) ? scene.title : [scene.title || ""];
      pop();
      setSceneHtml(`
        <div class="ls-scene ls-city">
          <div class="ls-city-frame">
            ${city.markup({ spot: scene.spot, title: words.join("") })}
          </div>
        </div>
      `);
      const frame = stageEl.querySelector(".ls-city-frame");
      const svg = stageEl.querySelector(".ls-city-svg");
      let dive = null;
      const goIn = () => {
        dive ??= (
          playSwoosh(),
          frame.classList.add("is-diving"),
          city.zoomTo(svg, scene.spot, 2800, () => stopped)
        ).then(() => {
          frame.classList.add("is-in");
          if (!stopped) playTone([[659, 0], [988, 0.09]], { decay: 0.45, level: 0.85 });
        });
        return dive;
      };
      await delay(900);
      if (stopped) return;
      await speak(scene.say, [{ at: 0.55, fn: goIn }]);
      if (stopped) return;
      await goIn();
      if (stopped) return;
      if (scene.arrive) await speak(scene.arrive);
      if (!stopped) await delay(paceMs("city") || 500);
    }

    // "build" layout (like the lecture videos): the title stays and each step stacks up as Tommy reaches it
    // (chip + name, then the definition, then the quoted example) and earlier steps stay on screen.
    // Text may mark a key word with **double stars**: it gets a highlighter sweep once it shows.
    const rich = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<mark class="ls-mark">$1</mark>');
    const plain = (t) => String(t || "").replace(/\*\*/g, "");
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
                    ${pair.think ? `<div class="ls-step-think is-in"><span>${hintHtml("🤔 ")}${esc(pair.think)}</span></div>` : ""}
                    <div class="ls-step-def"><span>${rich(pair.def || pair.sentence || "")}</span></div>
                    ${pair.quote ? `<div class="ls-step-quote"><span>&ldquo;${rich(pair.quote)}&rdquo;</span></div>` : ""}
                  </div>
                </div>`;
              })
              .join("")}
          </div>
        </div>
      `);
      const tick = () => pop();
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
        stageEl.querySelectorAll(".ls-step.is-now").forEach((n) => {
          n.classList.remove("is-now");
          n.querySelector(".ls-step-think")?.classList.remove("is-in");
        });
        show(el);
        el?.classList.add("is-now");
        tick();
        const marks = [];
        const say = String(pair.say || "");
        marks.push({
          at: shareOf(say, pair.defCue, pair.think ? 0.4 : 0.1),
          fn: () => show(el?.querySelector(".ls-step-def")),
        });
        if (pair.quote) marks.push({ at: shareOf(say, pair.quoteCue, 0.55), fn: () => show(el?.querySelector(".ls-step-quote")) });
        await speak(pair.say, marks, null, pointGapMs);
        if (stopped) return;
        await sayWithMe(pair);
        if (stopped) return;
        await delay(pointHoldMs); // a quiet moment before the next step
      }
      stageEl.querySelectorAll(".ls-step.is-now").forEach((n) => {
        n.classList.remove("is-now");
        n.querySelector(".ls-step-think")?.classList.remove("is-in");
      });
      // a little wave over the finished steps: everything on this page, once more, before moving on
      stageEl.querySelectorAll(".ls-step").forEach((n, i) => {
        n.style.setProperty("--wave", `${i * 140}ms`);
        n.classList.add("is-wave");
      });
      await delay(900 + pairs.length * 140 + paceMs("teach"));
    }

    async function playTeach(scene) {
      if (scene.layout === "build") return playTeachBuild(scene);
      const words = Array.isArray(scene.title) ? scene.title : [scene.title || ""];
      const hl = Number(scene.hl) || 0;
      const pairs = scene.pairs || [];
      const dotsHtml = (activeIndex) => pairs.length > 1
        ? `<div class="ls-dots">${pairs.map((_, i) => `<span class="ls-dot ${i === activeIndex ? "is-active" : ""}"></span>`).join("")}</div>`
        : "";
      const renderCard = (activeIndex) => {
        const pair = pairs[activeIndex];
        // Big pictures: the drawn card fills the screen, with the word and its example written on the same paper.
        if (bigArt && pair?.stage?.scene) {
          setSceneHtml(`
            <div class="ls-scene ls-bigteach">
              <div class="ls-bigteach-art">${sceneFrame(pair.stage.scene, false, false, BIG_TEACH_VIEW)}</div>
              <div class="ls-bigteach-copy">
                <h2 class="ls-bigteach-title">${esc(words.join(" "))}</h2>
                <h3 class="ls-bigteach-home${String(pair.home || "").length > 1 ? " is-word" : ""}">${esc(pair.home || "")}</h3>
                <p class="ls-bigteach-text">${esc(pair.sentence || "")}</p>
                ${dotsHtml(activeIndex)}
              </div>
            </div>
          `);
          return;
        }
        setSceneHtml(`
          <div class="ls-scene ls-teach">
            <div class="ls-teach-head">
              <span class="ls-eyebrow is-purple">${esc(L.takeawayTag)}</span>
              <h2 class="ls-teach-title">${words.map((w, i) => `<span class="${i === hl ? "is-hl" : ""}">${esc(w)}</span>`).join(" ")}</h2>
              ${dotsHtml(activeIndex)}
            </div>
            ${
              pair
                ? `<div class="ls-pair-card">
                    <div class="ls-pair-media">
                      ${pair.stage?.scene ? sceneFrame(pair.stage.scene, false) : mediaMarkup(pair.image || pair.emoji, pair.emoji || "💡")}
                      ${pair.big ? `<span class="ls-pair-big">${esc(pair.big)}</span>` : ""}
                      <span class="ls-spark s1">✦</span><span class="ls-spark s2">✦</span><span class="ls-spark s3">✦</span>
                    </div>
                    <div class="ls-pair-copy">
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
      pop();
      if (scene.say) {
        await speak(scene.say);
        if (stopped) return;
      }
      for (let i = 0; i < pairs.length; i++) {
        if (i > 0) {
          renderCard(i);
          pop();
        }
        await speak(pairs[i].say);
        if (stopped) return;
        await sayWithMe(pairs[i]);
        if (stopped) return;
        await delay(pointHoldMs); // a quiet moment before the next card
      }
      if (paceMs("teach")) await delay(paceMs("teach"));
    }

    // Plays a piece of a sound or video file: `seconds` from `from`, or to its end if that comes first.
    // It goes through currentAudio, so the lesson's pause and stop reach it. `fadeSec` fades a song in and out.
    async function playMediaPiece(el, from, seconds, fadeSec = 0) {
      if (stopped) return;
      await waitIfPaused();
      if (stopped) return;
      setCurrentAudio(el, "silence");
      await new Promise((resolve) => {
        let timer = 0;
        let finished = false;
        const done = () => {
          if (finished) return;
          finished = true;
          clearInterval(timer);
          el.pause();
          if (currentAudio === el) setCurrentAudio(null);
          resolve();
        };
        el.addEventListener("ended", done, { once: true });
        el.addEventListener("error", done, { once: true });
        const begin = () => {
          try {
            el.currentTime = from || 0;
          } catch {
            /* seeks again once the file is ready */
          }
          el.volume = fadeSec ? 0 : 1;
          el.play().catch(done);
          timer = setInterval(() => {
            if (stopped) return done();
            if (el.paused) return; // lesson paused: the clock waits too
            const t = el.currentTime - (from || 0);
            if (fadeSec) el.volume = Math.max(0, Math.min(1, t / fadeSec, (seconds - t) / fadeSec));
            if (t >= seconds) done();
          }, 60);
        };
        if (el.readyState >= 1) begin();
        else el.addEventListener("loadedmetadata", begin, { once: true });
        el.load?.();
      });
    }

    const recordMarkup = (spinning) =>
      `<div class="ls-record${spinning ? " is-playing" : ""}"><div class="ls-vinyl"><span class="ls-vinyl-label"></span></div><span class="ls-arm"></span></div>`;

    async function playQuiz(scene, cue) {
      const options = scene.options || [];
      const clip = scene.clip?.src ? scene.clip : null;
      const hasMedia = Boolean(clip || scene.scene || scene.image || scene.emoji);
      const cast = ielts && clip ? (clip.src.endsWith("/ielts-01-handover.mp3")
        ? '<div class="ielts-pair"><span class="ryan">Ryan</span><span class="chris">Chris</span></div>'
        : '<div class="ielts-pair"><span class="jessica">Jessica</span><span class="dan">Dan</span></div>') : "";
      // A song or sound quiz: the class listens first. Tommy's intro, the record plays, then the question.
      if (clip) {
        setSceneHtml(`
          <div class="ls-scene ls-quiz ls-quiz-listen">
            <span class="ls-eyebrow">${esc(L.quizTag)}</span>
            ${ielts ? '<h2 class="ielts-listen">' + esc(scene.q) + '</h2>' : ""}
            <div class="ls-quiz-stage">${cast || recordMarkup(false)}</div>
            <p class="ls-listen-chip">${hintHtml(L.listen)}</p>
          </div>
        `);
        if (scene.intro) {
          await speak(scene.intro);
          if (stopped) return;
        }
        stageEl.querySelector(".ls-record")?.classList.add("is-playing");
        await playMediaPiece(new Audio(clip.src), clip.from, clip.seconds, ielts ? 0 : 0.4);
        if (stopped) return;
        stageEl.querySelector(".ls-record")?.classList.remove("is-playing");
        await delay(500);
        if (stopped) return;
      }
      const correctIdx = Number(scene.correct);
      // Listen first, then answer: when Tommy's `ask` is cut into the question and one chunk per option
      // ("A，…"), the options stay hidden while he reads the question, each one lights up as he says it,
      // and the answers open only after the last. An older line with no such chunks shows all at once.
      const optionOfChunk = (chunk) => {
        const m = /^([A-D])(?:[，,、.:：)）]|\s)/.exec(String(chunk.text || "").replace(/<\/?(?:zh|yue|en)>|⏸/g, "").trim());
        return m ? m[1].charCodeAt(0) - 65 : -1;
      };
      const askChunks = chunksOf(String(scene.ask || "").trim());
      const heardOptions = new Set(askChunks.map(optionOfChunk).filter((n) => n >= 0 && n < options.length));
      const stepwise = options.length > 1 && heardOptions.size === options.length;
      setSceneHtml(`
        <div class="ls-scene ls-quiz${stepwise ? " is-listening" : ""}${bigQuiz(scene) ? " is-bigart" : ""}">
          <div>
            <span class="ls-eyebrow">${esc(L.quizTag)}</span>
            <h2 class="ls-quiz-q">${esc(scene.q || "")}</h2>
            ${stepwise ? `<p class="ls-listen-chip ls-quiz-chip">${hintHtml(L.listen)}</p>` : ""}
          </div>
          <div class="ls-quiz-body ${hasMedia ? "" : "no-media"}">
            ${hasMedia ? `<div class="ls-quiz-media${clip ? " is-record" : ""}">${clip ? (cast || recordMarkup(false)) : scene.scene ? sceneFrame(scene.scene, false, false, bigQuiz(scene) ? BIG_QUIZ_VIEW : "") : mediaMarkup(scene.image || scene.emoji, "❓")}</div>` : ""}
            <div>
              <ol class="ls-opts">
                ${options
                  .map(
                    (opt, idx) =>
                      `<li class="ls-opt" style="--opt-i:${idx}" data-idx="${idx}">` +
                      `<span class="ls-opt-letter">${LETTERS[idx] || idx + 1}</span>` +
                      `<span class="ls-opt-text">${esc(opt)}</span>` +
                      `<span class="ls-opt-tick" aria-hidden="true">✓</span>` +
                      (idx === correctIdx
                        ? `<span class="ls-opt-spark s1" aria-hidden="true">✦</span><span class="ls-opt-spark s2" aria-hidden="true">✦</span><span class="ls-opt-spark s3" aria-hidden="true">✦</span>`
                        : "") +
                      `</li>`
                  )
                  .join("")}
              </ol>
              ${scene.line ? `<p class="ls-quiz-line">✓ ${esc(scene.line)}</p>` : ""}
            </div>
          </div>
        </div>
      `);
      pop();
      hooks.onPreviewQuiz?.(cue);
      const optEls = [...stageEl.querySelectorAll(".ls-quiz .ls-opt")];
      await speak(scene.ask, [], stepwise
        ? (chunk) => {
            const idx = optionOfChunk(chunk);
            optEls.forEach((el, i) => el.classList.toggle("is-reading", i === idx));
            if (idx >= 0) optEls[idx]?.classList.add("is-heard");
          }
        : null);
      if (stopped) return;
      if (stepwise) {
        // Everything has been said: all options stay, the highlight goes, then a beat before the phones open.
        optEls.forEach((el) => {
          el.classList.remove("is-reading");
          el.classList.add("is-heard");
        });
        stageEl.querySelector(".ls-quiz-chip")?.classList.add("is-done");
        await delay(700 * PACE);
        if (stopped) return;
      }
      stageEl.classList.add("is-answering");
      const quizPayload = await hooks.onRunQuiz?.(cue);
      stageEl.classList.remove("is-answering");
      if (stopped) return;
      const quizEl = stageEl.querySelector(".ls-quiz");
      if (quizEl) {
        quizEl.querySelectorAll(".ls-opt").forEach((el, idx) => {
          el.classList.add(idx === correctIdx ? "is-correct" : "is-dim");
        });
        quizEl.classList.add("is-revealed");
        // a drawn picture that shows the choices in turn settles on the right one
        quizEl.querySelector(".ls-scene-frame")?.contentWindow?.postMessage({ cf: "answer", answer: options[correctIdx] }, "*");
      }
      playCue("reveal", CORRECT_SFX, 0.9);
      // a gentle fall of confetti over the whole screen (the page of drawn scenes, as a see-through overlay)
      if (quizEl && !matchMedia("(prefers-reduced-motion: reduce)").matches) quizEl.insertAdjacentHTML("beforeend", `<iframe class="ls-scene-frame ls-fx-frame" src="/autoclass-scene-frame.html?scene=fx-confetti" title="" tabindex="-1" aria-hidden="true"></iframe>`);
      await speak(scene.reveal);
      if (stopped) return;
      // The reveal video (e.g. the ad itself): big, with room around it, then back to the lesson.
      if (scene.revealVideo?.src) {
        setSceneHtml(`
          <div class="ls-scene ls-quiz ls-quiz-ad">
            <span class="ls-eyebrow">${esc(L.adTag)}</span>
            <div class="ls-ad-frame"><video class="ls-ad-video" playsinline preload="auto" src="${esc(scene.revealVideo.src)}"></video></div>
          </div>
        `);
        const vid = stageEl.querySelector(".ls-ad-video");
        if (vid) {
          await playMediaPiece(vid, scene.revealVideo.from, scene.revealVideo.seconds);
          if (stopped) return;
          await delay(600);
          if (stopped) return;
        }
      }
      if (quizPayload) {
        await showResultPage(cue, quizPayload);
        if (stopped) return;
      }
    }

    const untag = (t) => String(t || "").replace(/<\/?(zh|yue|en)>|⏸/g, "");
    const pollWin = (option) => (yue ? `最多人揀「${option}」！我哋就講下佢。` : `Most of you picked ${option}! Let's talk about it.`);
    const pollTie = yue ? "打和喎！咁兩樣都講埋佢。" : "It's a tie! So we'll do both.";

    async function playPoll(scene, cue) {
      // Ensure ask/thanks audio are cached before opening the 2-page Poll overlay.
      const askUrl = await whileLoading(ensureVoiceUrl(scene.ask));
      const thanksUrl = await whileLoading(ensureVoiceUrl(scene.thanks));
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
      pop();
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
          <span class="ls-eyebrow is-purple">${esc(mandarin ? "大家选了" : yue ? "大家揀咗" : "You picked")}</span>
          <h2 class="ls-explain-title">${esc(scene.options[index])}</h2>
          <div class="ls-explain-body">
            <div class="ls-explain-pic${item.scene ? " has-scene" : ""}">${item.scene ? sceneFrame(item.scene, false) : mediaMarkup(item.image || item.emoji, "💡")}</div>
            <div class="ls-explain-lines">
              ${item.say.map((line) => `<p class="ls-explain-line">${esc(untag(line))}</p>`).join("")}
            </div>
          </div>
        </div>
      `);
      pop();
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
      const prompt = interviewPrompt(scene.q);
      const badge = prompt ? "Jessica · Speaking Part 1" : scene.warmup ? L.warmTag : scene.open ? L.shareTag : L.openTag;
      const question = scene.warmup && classGreeting ? `${classGreeting} ${scene.q}` : scene.q;
      if (question !== scene.q && cue?.exercise) {
        cue = { ...cue, ask: { ...cue.ask, question }, exercise: {
          ...cue.exercise, items: cue.exercise.items.map((item) => ({ ...item, topic: question })),
        } };
      }
      setSceneHtml(`
        <div class="ls-scene ls-ask${prompt ? " ielts-interview" : ""}">
          <div class="ls-ask-card">
            <span class="ls-eyebrow is-teal">${esc(badge)}</span>
            ${scene.scene ? `<div class="ls-ask-art">${sceneFrame(scene.scene, false)}</div>` : scene.emoji ? `<div class="ls-ask-emoji">${esc(scene.emoji)}</div>` : ""}
            <h2 class="ls-ask-q">${esc(question || "")}</h2>
          </div>
        </div>
      `);
      pop();
      if (prompt) {
        // Use the approved interviewer for both attempts. Retain newly edited prompts as written.
        const cue = (name) => playMediaPiece(new Audio("/assets/autoclass/ielts-01/" + name + ".mp3"), 0, 30);
        // Tommy's lead-in is spoken sentence by sentence: the server only voices the lesson's own lines and their parts.
        const parts = chunksOf(scene.ask);
        if (parts.at(-1)?.text === scene.q) {
          for (const part of parts.slice(0, -1)) {
            await speak(part.text);
            if (!stopped && part.pause) await delay(part.pause);
          }
          if (!stopped) await cue(prompt);
        } else await speak(scene.ask);
      } else await speak(scene.ask);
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

    // Plays a short voice clip (e.g. a role-play NPC line) end-to-end while ducking background music,
    // respecting lesson pause/stop so the scene never stalls on a missing or slow clip.
    async function playVoiceClip(elOrSrc) {
      if (stopped || !elOrSrc) return;
      await waitIfPaused();
      if (stopped) return;
      const el = typeof elOrSrc === "string" ? new Audio(elOrSrc) : elOrSrc;
      setCurrentAudio(el, "duck");
      await new Promise((resolve) => {
        let finished = false;
        let poll = 0;
        const done = () => {
          if (finished) return;
          finished = true;
          clearInterval(poll);
          clearTimeout(cap);
          el.pause();
          if (currentAudio === el) setCurrentAudio(null);
          resolve();
        };
        const cap = setTimeout(done, 15000);
        el.addEventListener("ended", done, { once: true });
        el.addEventListener("error", done, { once: true });
        try {
          el.currentTime = 0;
        } catch {
          /* not yet seekable */
        }
        el.volume = 1;
        el.play().catch(done);
        poll = setInterval(() => {
          if (stopped) done();
        }, 80);
      });
    }

    // "Say it with me": the sentence on screen, Tommy asks, every phone records it (the room engine's
    // speak round), then Tommy says it again with the words lighting up, and how the class did.
    async function playSpeak(scene, cue) {
      if (Array.isArray(scene.turns) && scene.turns.length) return playRoleplayTurns(scene, cue);
      const wordsHtml = esc(untag(scene.sentence))
        .split(" ")
        .map((w) => `<span class="ls-word">${w}</span>`)
        .join(" ");
      const cueAudioEl = isMediaUrl(scene.cueAudio) ? new Audio(scene.cueAudio) : null;
      const replyAudioEl = isMediaUrl(scene.replyAudio) ? new Audio(scene.replyAudio) : null;
      if (cueAudioEl) cueAudioEl.preload = "auto";
      if (replyAudioEl) replyAudioEl.preload = "auto";
      if (scene.scene) {
        setSceneHtml(`
          <div class="ls-scene ls-speak has-drawing">
            <div class="ls-speak-drawing">${sceneFrame(scene.scene, false, true)}</div>
            <div class="ls-speak-copy">
              <span class="ls-eyebrow is-teal">${esc(L.speakTag)}</span>
              <h2 class="ls-speak-line">${wordsHtml}</h2>
              <p class="ls-hint">${esc(L.speakHint)}</p>
              <p class="ls-done">✨ ${esc(L.wellDone)}</p>
            </div>
          </div>
        `);
      } else if (isMediaUrl(scene.image)) {
        const roleLabel = scene.role || L.speakTag;
        setSceneHtml(`
          <div class="ls-scene ls-speak has-roleplay">
            <div class="ls-rp-stage">
              <img class="ls-rp-pic" src="${esc(scene.image)}" alt="" />
              <span class="ls-rp-role">🎭 ${esc(roleLabel)}</span>
            </div>
            <div class="ls-rp-side">
              ${
                scene.cue || scene.reply
                  ? `<div class="ls-rp-npc${scene.cue ? "" : " is-hidden"}">
                      <span class="ls-rp-npc-bubble">
                        <span class="ls-rp-npc-text">${esc(scene.cue || "")}</span>
                        <span class="ls-rp-eq" aria-hidden="true"><i></i><i></i><i></i></span>
                      </span>
                    </div>`
                  : ""
              }
              <div class="ls-rp-out">
                <div class="ls-rp-card">
                  <span class="ls-rp-you">${esc(L.speakTag)}</span>
                  <h2 class="ls-speak-line">${wordsHtml}</h2>
                  <div class="ls-rp-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
                </div>
              </div>
              <p class="ls-done">✨ ${esc(L.wellDone)}</p>
            </div>
          </div>
        `);
      } else {
        setSceneHtml(`
          <div class="ls-scene ls-speak">
            <span class="ls-eyebrow is-teal">${esc(L.speakTag)}</span>
            <div class="ls-speak-emoji">${esc(scene.emoji || "🎤")}</div>
            <h2 class="ls-speak-line">${wordsHtml}</h2>
            <p class="ls-hint">${esc(L.speakHint)}</p>
            <p class="ls-done">✨ ${esc(L.wellDone)}</p>
          </div>
        `);
      }
      pop();
      const scn = stageEl.querySelector(".ls-speak");
      await speak(scene.ask);
      if (stopped) return;
      if (cueAudioEl) {
        scn?.classList.add("is-npc-speaking");
        await playVoiceClip(cueAudioEl);
        scn?.classList.remove("is-npc-speaking");
        if (stopped) return;
        await delay(180);
        if (stopped) return;
      }
      scn?.classList.add("is-answering");
      stageEl.classList.add("is-answering");
      const payload = await hooks.onRunSpeak?.(cue);
      stageEl.classList.remove("is-answering");
      scn?.classList.remove("is-answering");
      if (stopped) return;
      if (scene.reply || replyAudioEl) {
        const npcWrap = scn?.querySelector(".ls-rp-npc");
        const npcText = scn?.querySelector(".ls-rp-npc-text");
        if (npcWrap && scene.reply) {
          npcWrap.classList.remove("is-hidden", "is-reply");
          if (npcText) npcText.textContent = scene.reply;
          void npcWrap.offsetWidth;
          npcWrap.classList.add("is-reply");
        }
        if (replyAudioEl) {
          scn?.classList.add("is-npc-speaking");
          await playVoiceClip(replyAudioEl);
          scn?.classList.remove("is-npc-speaking");
          if (stopped) return;
          await delay(220);
          if (stopped) return;
        }
      }
      await speak(scene.again, [
        { at: 0.3, fn: () => scn?.classList.add("is-lit") },
        { at: 0.8, fn: () => scn?.classList.add("is-done") },
      ]);
      if (stopped) return;
      if (payload) await showResultPage(cue, payload);
    }

    // A role-play of several turns (scene.turns): the NPC speaks, one student is picked by lot (the room engine,
    // exercise.pickOne), their name lights up and only their phone records, then the NPC answers back. Nobody gets
    // a second turn before everyone online has had one, and a student who stays quiet is never remarked on.
    const AI_REPLY_WAIT_MS = 12000; // the longest the class waits for a free-flow reply
    async function playRoleplayTurns(scene, cue) {
      const turns = scene.turns;
      const seconds = scene.seconds || 15;
      const picked = [];
      const wordsOf = (sentence) =>
        esc(untag(sentence))
          .split(" ")
          .map((w) => `<span class="ls-word">${w}</span>`)
          .join(" ");
      setSceneHtml(`
        <div class="ls-scene ls-speak has-roleplay is-turns">
          <div class="ls-rp-stage">
            ${isMediaUrl(scene.image) ? `<img class="ls-rp-pic" src="${esc(scene.image)}" alt="" />` : ""}
            <span class="ls-rp-role">🎭 ${esc(scene.role || L.speakTag)}</span>
            <span class="ls-rp-turn"></span>
            <div class="ls-rp-pick" aria-live="polite"><span class="ls-rp-pick-who">${esc(L.pickWho)}</span><b class="ls-rp-pick-name"></b></div>
          </div>
          <div class="ls-rp-side">
            <div class="ls-rp-npc is-hidden">
              <span class="ls-rp-npc-bubble">
                <span class="ls-rp-npc-text"></span>
                <span class="ls-rp-eq" aria-hidden="true"><i></i><i></i><i></i></span>
              </span>
            </div>
            <div class="ls-rp-out">
              <div class="ls-rp-card">
                <span class="ls-rp-you">${esc(L.speakTag)}</span>
                <h2 class="ls-speak-line"></h2>
                <div class="ls-rp-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
              </div>
            </div>
            <p class="ls-done">✨ ${esc(L.wellDone)}</p>
          </div>
        </div>
      `);
      pop();
      const scn = stageEl.querySelector(".ls-speak");
      const npcWrap = scn.querySelector(".ls-rp-npc");
      const npcText = scn.querySelector(".ls-rp-npc-text");
      const lineEl = scn.querySelector(".ls-speak-line");
      const turnEl = scn.querySelector(".ls-rp-turn");
      const pickEl = scn.querySelector(".ls-rp-pick");
      const pickName = scn.querySelector(".ls-rp-pick-name");

      // What the NPC says: its recording, or Tommy's voice when the turn has none.
      const playable = (url) => isMediaUrl(url) || (typeof url === "string" && url.startsWith("data:audio/"));
      const npcSays = async (text, audioUrl, reply) => {
        if (!text && !playable(audioUrl)) return;
        if (text) {
          npcWrap.classList.remove("is-hidden", "is-reply");
          npcText.textContent = untag(text);
          void npcWrap.offsetWidth;
          if (reply) npcWrap.classList.add("is-reply");
        }
        scn.classList.add("is-npc-speaking");
        if (playable(audioUrl)) {
          await playVoiceClip(audioUrl);
          await delay(200);
        } else if (scene.voice && hooks.onCharacterVoice) {
          // No recording: say it as the character, not as Tommy. Tommy is the fallback if that voice fails.
          let url = "";
          try {
            url = await hooks.onCharacterVoice({ text: untag(text), voice: scene.voice, language: scene.language });
          } catch {
            url = "";
          }
          if (playable(url)) {
            await playVoiceClip(url);
            await delay(200);
          } else await speak(text);
        } else {
          await speak(text);
        }
        scn.classList.remove("is-npc-speaking");
      };

      // A free-flow turn (turn.ai): the character answers what the student really said, in the character's own
      // voice (scene.voice, the same one as the recorded cue). The answer is asked for the moment the words are in
      // (onHeard), while the screen still holds on the student, and the character says a short "hmm, let me see"
      // (turn.hold) if it is not ready yet, in that same voice. It never holds the class for long: no words heard,
      // no reply in time or any error, and the turn's scripted reply (a neutral line) plays, also in that voice.
      // The host page asks the room (hooks.onRoleplayReply / onCharacterVoice, worker/room-roleplay.js).
      const history = [];
      let lastNpc = ""; // what the character said last: the line the student is answering
      const askAi = (turn, said, last) => {
        if (!said || !hooks.onRoleplayReply) return Promise.resolve(null);
        const ask = Promise.resolve()
          .then(() =>
            hooks.onRoleplayReply({
              persona: scene.npc,
              npcLine: untag(turn.cue || lastNpc),
              text: said,
              history: history.slice(),
              language: scene.language,
              voice: scene.voice,
              last,
              playerId: picked[picked.length - 1] || "", // the picked student keeps the exchange in their report
            })
          )
          .then((got) => (got?.reply && got.url ? got : null))
          .catch(() => null);
        return Promise.race([ask, delay(AI_REPLY_WAIT_MS).then(() => null)]);
      };

      await speak(scene.ask);
      for (const [i, turn] of turns.entries()) {
        if (stopped) return;
        scn.classList.remove("is-done", "is-lit", "is-picked", "is-settled");
        pickEl.classList.remove("is-on");
        const free = turn.ai === true && Boolean(scene.npc);
        // A free-flow turn shows no sentence to read out: the student says what they like.
        lineEl.innerHTML = free ? esc(L.freeLine) : wordsOf(turn.sentence);
        turnEl.textContent = L.turnOf(i + 1, turns.length);
        turnEl.classList.remove("is-pop");
        void turnEl.offsetWidth;
        turnEl.classList.add("is-pop");
        await npcSays(turn.cue, turn.cueAudio, false);
        if (stopped) return;
        if (turn.pick) await speak(turn.pick);
        if (stopped) return;
        const turnSeconds = free ? Math.max(seconds, 20) : seconds; // an open answer gets time to think
        const turnCue = free
          ? {
              // Heard and written down, never marked: an open answer, one picked student (the room's "warm-up" round).
              ...cue,
              ask: { question: untag(turn.cue || lastNpc || L.freeLine), seconds: turnSeconds, warmup: true },
              exercise: {
                ...cue.exercise,
                id: `${cue.exercise.id}-t${i + 1}`,
                practice: false,
                autoclass: true,
                pickOne: true,
                pickExclude: picked.slice(),
                items: [{ topic: untag(turn.cue || lastNpc || L.freeLine), correctAnswer: "", sttLanguage: scene.language || "en", timeLimit: turnSeconds }],
              },
            }
          : {
              ...cue,
              speak: { sentence: turn.sentence, seconds },
              exercise: {
                ...cue.exercise,
                id: `${cue.exercise.id}-t${i + 1}`,
                pickOne: true,
                pickExclude: picked.slice(),
                items: [{ topic: turn.sentence, correctAnswer: turn.sentence, sttLanguage: scene.language || "en", timeLimit: seconds }],
              },
            };
        const onTarget = async (target) => {
          if (target.playerId != null) picked.push(String(target.playerId));
          pickName.textContent = target.displayName || "";
          scn.classList.add("is-picked");
          pickEl.classList.add("is-on");
          playSfx(START_SFX, 0.7);
          await delay(2200);
          scn.classList.add("is-settled"); // the name moves to the corner while they speak
        };
        scn.classList.add("is-answering");
        stageEl.classList.add("is-answering");
        // A free-flow turn: the answer is asked for as soon as the student's words are in (see askAi).
        let aiAnswer = null;
        let aiSettled = false;
        let holdClip = null;
        const onHeard = (said) => {
          if (!free || aiAnswer) return;
          aiAnswer = askAi(turn, said, i === turns.length - 1).then((got) => ((aiSettled = true), got));
          // The wait line is made at the same time as the reply, in the character's voice, so it is ready to fill the gap.
          if (turn.hold && scene.voice && hooks.onCharacterVoice) {
            holdClip = Promise.resolve()
              .then(() => hooks.onCharacterVoice({ text: untag(turn.hold), voice: scene.voice, language: scene.language }))
              .then((url) => (playable(url) ? url : ""))
              .catch(() => "");
          }
        };
        const outcome = await hooks.onRunSpeak?.(turnCue, { onTarget, onHeard });
        stageEl.classList.remove("is-answering");
        scn.classList.remove("is-answering");
        if (stopped) return;
        scn.classList.add("is-lit");
        if (free && !aiAnswer) onHeard(outcome?.turn?.text);
        let live = null;
        if (aiAnswer) {
          if (!aiSettled) {
            // Not ready yet: the character fills the wait, or just thinks (the bars move) while it is made.
            if (turn.hold) await npcSays(turn.hold, holdClip ? await holdClip : "", false);
            else {
              npcWrap.classList.remove("is-hidden", "is-reply");
              npcText.textContent = "…";
              scn.classList.add("is-npc-speaking");
            }
          }
          live = await aiAnswer;
          scn.classList.remove("is-npc-speaking");
        }
        if (stopped) return;
        if (live) {
          history.push({ npc: untag(turn.cue || lastNpc), student: outcome.turn.text });
          lastNpc = untag(live.reply);
          await npcSays(live.reply, live.url, true);
        } else if (!free || outcome?.turn?.spoke) {
          // The scripted reply: for a free-flow turn a neutral line, said only to a student who did speak (a silent one is never remarked on).
          lastNpc = untag(turn.reply || "");
          await npcSays(turn.reply, turn.replyAudio, true);
        }
        if (stopped) return;
        scn.classList.add("is-done");
        if (outcome?.turn?.spoke) playSfx(CORRECT_SFX, 0.8);
        if (turn.again) await speak(turn.again);
        else await delay(600);
        pickEl.classList.remove("is-on");
      }
      if (stopped) return;
      await speak(scene.again);
    }

    // A spelling race: each word's picture with a blank per letter; the phones spell (the room engine's
    // race), then the words are written in while Tommy says `reveal`, and how the class did.
    async function playSpell(scene, cue) {
      const words = scene.words || [];
      const size = words.length <= 4 ? "is-lg" : words.length <= 8 ? "is-md" : "is-sm";
      setSceneHtml(`
        <div class="ls-scene ls-spell">
          <span class="ls-eyebrow is-gold">${esc(L.spellTag)}</span>
          <div class="ls-spell-grid ${size}">
            ${words
              .map(
                (w) => `<div class="ls-spell-card">
                  <div class="ls-spell-emoji">${mediaMarkup(w.emoji, "🔤")}</div>
                  <div class="ls-spell-word"><span class="ls-spell-blank">${"_".repeat(String(w.word).length).split("").join(" ")}</span><span class="ls-spell-answer">${esc(w.word)}</span></div>
                </div>`
              )
              .join("")}
          </div>
          <p class="ls-hint">${hintHtml(L.spellHint)}</p>
        </div>
      `);
      const scn = stageEl.querySelector(".ls-spell");
      await speak(scene.ask);
      if (stopped) return;
      scn?.classList.add("is-answering");
      stageEl.classList.add("is-answering");
      const payload = await hooks.onRunSpell?.(cue);
      stageEl.classList.remove("is-answering");
      scn?.classList.remove("is-answering");
      if (stopped) return;
      scn?.classList.add("is-revealed");
      playCue("reveal", CORRECT_SFX, 0.9);
      await speak(scene.reveal);
      if (stopped) return;
      await delay(800);
      if (payload) await showResultPage(cue, payload);
    }

    // A play-along machine: a Colorfigures page (public/figures) shown big, view only. The phones run
    // their own copy and press the steps (worker/room-appliance.js); the page's runAppliance moves
    // this one forward as the class gets through the steps. Then Tommy says `reveal`.
    async function playAppliance(scene, cue) {
      setSceneHtml(`
        <div class="ls-scene ls-appliance${machineLab && !scene.write ? " ls-machine-lab" : ""}">
          <span class="ls-eyebrow is-gold">${esc(scene.write ? L.writeTag : machineLab ? scene.title : L.machineTag)}</span>
          <div class="ls-machine-frame"><iframe class="ls-figure" title="${esc(scene.title)}" src="/figures/${esc(scene.figure)}.html?embed=view${scene.inside ? "&xr=1&labels=1" : ""}${scene.tourFocus ? "&tour=1" : ""}${scene.query ? `&${scene.query}` : ""}"></iframe></div>
          <p class="ls-hint">${hintHtml(scene.write ? L.writeHint : L.machineHint)}</p>
        </div>
      `);
      const scn = stageEl.querySelector(".ls-appliance");
      const frame = scn?.querySelector(".ls-figure");
      const hint = scn?.querySelector(".ls-hint");
      const defaultHint = hint?.textContent;
      let parts = [];
      const showParts = () => frame?.contentWindow?.postMessage({ cf: "tour-focus", parts }, location.origin);
      if (scene.tourFocus) frame?.addEventListener("load", showParts);
      const focus = (next) => {
        parts = next;
        if (hint) {
          hint.textContent = parts.length ? parts.join(" · ") : defaultHint;
          hint.classList.toggle("is-tour-focus", parts.length > 0);
        }
        showParts();
      };
      await speak(scene.ask);
      for (const [n, line] of (scene.tour || []).entries()) {
        if (stopped) return;
        const shot = scene.tourFocus?.[n];
        await speak(line, shot ? [{ at: 0.03, fn: () => focus(shot) }] : []);
      }
      if (stopped) return;
      if (scene.tourFocus) focus([]);
      scn?.classList.add("is-answering");
      stageEl.classList.add("is-answering");
      await hooks.onRunAppliance?.(cue, scn?.querySelector(".ls-figure"));
      stageEl.classList.remove("is-answering");
      scn?.classList.remove("is-answering");
      if (stopped) return;
      scn?.classList.add("is-revealed");
      playCue("reveal", CORRECT_SFX, 0.9);
      await speak(scene.reveal);
      if (stopped) return;
      await delay(800);
    }

    // A story page (a drawn scene with characters talking, or `story: true`): the picture is clear from the start and
    // nothing covers it. The strip below shows one thing at a time: the question, who is talking and their words, why,
    // something to try, and the card to keep. The React host draws the same page (rn/apps/host/src/LiveScene.tsx).
    async function playStory(scene) {
      const talk = Boolean(scene.dialogue?.length);
      setSceneHtml(`
        <div class="ls-scene ls-story">
          <div class="ls-story-art">${sceneFrame(scene.art.scene, true)}</div>
          <div class="ls-story-strip"><span class="ls-story-tag"></span><p class="ls-story-text"></p></div>
        </div>
      `);
      const scn = stageEl.querySelector(".ls-story:not(.ls-ghost)");
      const tagEl = scn?.querySelector(".ls-story-tag");
      const textEl = scn?.querySelector(".ls-story-text");
      const show = (tone, tag, text) => {
        if (!tagEl || !textEl) return;
        tagEl.className = `ls-story-tag is-${tone}`;
        tagEl.textContent = tag;
        textEl.textContent = text;
        textEl.classList.toggle("is-long", text.length > 60);
      };
      show("story", L.storyTag, scene.hook);
      pop();
      await speak(scene.hookSay);
      if (stopped) return;
      await delay(paceMs("guess") || 1700); // a beat to think, with no countdown
      if (stopped) return;
      sceneGo(scn);
      const frame = scn?.querySelector(".ls-scene-frame");
      let currentSpeaker;
      const sendSpeaker = () => {
        if (currentSpeaker) frame?.contentWindow?.postMessage(currentSpeaker, location.origin);
      };
      // An uncached iframe may still be importing its scenes when the first line starts.
      if (lessonId?.startsWith("run-trivia-") || payload.scenePictures?.length) frame?.addEventListener("load", sendSpeaker, { once: true });
      const highlight = (speaker, turn) => {
        currentSpeaker = { cf: "speaker", speaker, turn };
        sendSpeaker();
      };
      if (!talk) show("story", L.storyTag, scene.bubble);
      await speak(scene.say, [], (chunk, index) => {
        if (!chunk.speaker) return;
        show("speaker", chunk.speaker, scene.dialogue?.[index]?.text || "");
        highlight(chunk.speaker, index);
      });
      if (stopped) return;
      highlight("");
      show("why", L.whyTag, scene.why);
      await speak(scene.whySay);
      if (stopped) return;
      if (scene.doSay) {
        show("do", L.doTag, scene.doIt);
        await speak(scene.doSay);
        if (stopped) return;
        await delay(1800); // time to do it
        if (stopped) return;
      }
      show("card", L.storyCardTag, scene.card);
      playTone([[784, 0], [1047, 0.07]], { decay: 0.5, level: 0.95 });
      await delay(2600);
    }

    // A fun fact: the picture veiled with a "?" and the question; a beat to guess; the answer in a
    // speech bubble; why; something to try; and the card to keep.
    async function playFact(scene, n) {
      const art = scene.art || {};
      const pic = art.image
        ? `<img class="ls-fact-blur" src="${esc(art.image)}" alt="" /><div class="ls-fact-photo"><img class="ls-fact-pic" src="${esc(art.image)}" alt="" /></div>`
        : art.scene
          ? sceneFrame(art.scene, true)
          : `<span class="ls-fact-emoji">🔍</span>`;
      const kids = scene.detectives === false ? "" : DETECTIVES.map((src, i) => `<span class="ls-fact-kid is-k${i + 1}" style="background-image:url(${src})" aria-hidden="true"></span>`).join("");
      setSceneHtml(`
        <div class="ls-scene ls-fact${art.image ? " is-scene is-photo" : art.scene ? " is-scene" : ""}">
          <div class="ls-fact-head">
            <span class="ls-eyebrow is-gold ls-fact-badge">${esc(L.factTag(n))}</span>
            <h2 class="ls-fact-hook">${esc(scene.hook)}</h2>
          </div>
          <div class="ls-fact-body">
            <div class="ls-fact-stage">
              <div class="ls-fact-art">${pic}</div>
              <div class="ls-fact-veil">
                <span class="ls-fact-q">?</span>
                <div class="ls-fact-timer" aria-hidden="true">
                  <span class="ls-fact-pulse"></span>
                  <svg class="ls-fact-ring" viewBox="0 0 120 120">
                    <circle class="ls-fact-ring-track" cx="60" cy="60" r="52" />
                    <circle class="ls-fact-ring-fill" cx="60" cy="60" r="52" />
                  </svg>
                  <span class="ls-fact-count"></span>
                </div>
              </div>
              ${kids}
              <div class="ls-fact-card"><small>${esc(L.cardTag)}</small>${esc(scene.card)}</div>
            </div>
            <div class="ls-fact-side">
              <div class="ls-fact-guess"><span>${hintHtml("🤔 ")}${esc(L.guessPrompt)}</span><span class="ls-fact-guess-n" aria-live="polite"></span></div>
              <div class="ls-fact-bubble">${esc(scene.bubble)}</div>
              <div class="ls-fact-bars">
                <div class="ls-fact-bar is-why"><b>${esc(L.whyTag)}</b><span>${esc(scene.why)}</span></div>
                ${scene.doIt ? `<div class="ls-fact-bar is-do"><b>${esc(L.doTag)}</b><span>${esc(scene.doIt)}</span></div>` : ""}
              </div>
            </div>
          </div>
        </div>
      `);
      const scn = stageEl.querySelector(".ls-fact");
      pop();
      const on = (cls) => scn?.classList.add(cls);
      await speak(scene.hookSay);
      if (stopped) return;
      // Animated visual + audio countdown (e.g. 3 -> 2 -> 1) while the class guesses.
      const guessTotalMs = paceMs("guess") || 3000;
      const guessSecs = Math.max(2, Math.round(guessTotalMs / 1000));
      const tickMs = Math.round(guessTotalMs / guessSecs);
      const ringFill = scn?.querySelector(".ls-fact-ring-fill");
      const countEl = scn?.querySelector(".ls-fact-count");
      const pulseEl = scn?.querySelector(".ls-fact-pulse");
      const guessNumEl = scn?.querySelector(".ls-fact-guess-n");
      const CIRC = 2 * Math.PI * 52;
      if (ringFill) {
        ringFill.style.strokeDasharray = String(CIRC);
        ringFill.style.strokeDashoffset = "0";
      }
      on("is-counting");
      for (let s = guessSecs; s >= 1; s--) {
        if (stopped) return;
        if (countEl) {
          countEl.textContent = String(s);
          countEl.classList.remove("is-tick", "is-last");
          void countEl.offsetWidth;
          countEl.classList.add("is-tick");
          if (s === 1) countEl.classList.add("is-last");
        }
        if (pulseEl) {
          pulseEl.classList.remove("is-tick");
          void pulseEl.offsetWidth;
          pulseEl.classList.add("is-tick");
        }
        if (guessNumEl) {
          guessNumEl.textContent = `${s}s`;
          guessNumEl.classList.toggle("is-last", s === 1);
        }
        if (ringFill) {
          ringFill.style.transition = `stroke-dashoffset ${tickMs}ms linear`;
          const progress = (guessSecs - s + 1) / guessSecs;
          requestAnimationFrame(() => {
            ringFill.style.strokeDashoffset = String(CIRC * progress);
          });
        }
        playCountdownBeat(s, guessSecs);
        await delay(tickMs);
        if (stopped) return;
      }
      scn?.classList.remove("is-counting");
      on("is-revealed");
      sceneGo(scn);
      playTone([[523, 0], [659, 0.07], [784, 0.14], [1047, 0.21]], { decay: 0.48, level: 0.9 });
      await speak(scene.say);
      if (stopped) return;
      on("is-why");
      await speak(scene.whySay);
      if (stopped) return;
      if (scene.doSay) {
        on("is-do");
        await speak(scene.doSay);
        if (stopped) return;
        await delay(1800); // time to do it
        if (stopped) return;
      }
      on("is-card");
      playTone([[784, 0], [1047, 0.07]], { decay: 0.5, level: 0.95 });
      await delay(2600);
    }

    // Q&A time: the one stretch where the phones show the "ask Tommy" hand. Tommy opens it, each question is
    // answered as it comes in (the host's onTutorCheck plays it), and it closes once `seconds` have gone and
    // nothing is waiting (or the class has used up its questions). Once the time is up no new questions are taken.
    // A question lost on the way cannot hold the class: QA_GRACE_MS after the last news of any it closes anyway.
    const QA_GRACE_MS = 45000;
    async function playQa(scene) {
      setSceneHtml(`
        <div class="ls-scene ls-qa">
          <span class="ls-eyebrow is-gold">${esc(scene.title || L.qaTag)}</span>
          <p class="ls-qa-hint">${hintHtml(vivana ? "✋ Got a question? Use the question button on your phone." : machineLab ? "✋ 有問題？用手機撳「問 Uncle Tommy」" : L.qaHint)}</p>
          <div class="ls-qa-clock" role="timer" aria-label="${esc(scene.title || L.qaTag)}"><span class="ls-qa-time"></span></div>
        </div>
      `);
      const until = Date.now() + (scene.seconds || 90) * 1000;
      // The class sees how long is left, so they know when to ask: m:ss, red for the last 10 seconds.
      const clock = stageEl.querySelector(".ls-qa-clock");
      const timeEl = stageEl.querySelector(".ls-qa-time");
      const drawClock = () => {
        if (!clock || !timeEl) return;
        const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
        clock.classList.toggle("is-low", left > 0 && left <= 10);
        clock.classList.toggle("is-up", left === 0);
        timeEl.textContent = left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : L.qaLast;
      };
      drawClock();
      // Time up is told from the clock, not the loop below, which is held while answers play one after another.
      let up = false;
      const ticker = setInterval(() => {
        drawClock();
        if (up || Date.now() < until) return;
        up = true;
        hooks.onQaUp?.();
      }, 250);
      hooks.onQa?.(true);
      try {
        await speak(scene.say);
        while (!stopped) {
          await waitIfPaused();
          if (stopped) break;
          await hooks.onTutorCheck?.();
          if (stopped) break;
          const status = hooks.qaStatus?.() || { idle: true, full: true };
          const now = Date.now();
          if (status.idle && (now >= until || status.full)) break;
          if (now >= Math.max(until, status.newsAt || 0) + QA_GRACE_MS) break;
          await delay(400);
        }
      } finally {
        clearInterval(ticker);
        hooks.onQa?.(false);
      }
      if (stopped) return;
      if (scene.close) await speak(scene.close);
    }

    async function playOutro() {
      stageEl.classList.add("is-hero");
      const outro = script.outro || {};
      const rows = outro.rows || [];
      const musicCredits = posterVector
        ? (script.audio?.credit || []).filter((credit) => /^https:\/\//i.test(credit.source))
        : [];
      // One cream sheet (it stays readable on any background the host picks): the heading, then what the class
      // learned as a 2 x 2 of picture + situation + the phrase itself, big, then Tommy's goodbye.
      setSceneHtml(`
        <div class="ls-scene ls-outro${steamRecap ? " ls-outro-colorfigures" : ""}">
          <section class="ls-outro-sheet">
            <h2 class="ls-outro-title">${esc(outro.badge || "Lesson complete")}</h2>
            <ol class="ls-outro-list">
              ${rows
                .map((r, i) => {
                  const phrase = r[3] || r[2] || "";
                  const lead = r[3] ? r[2] || "" : "";
                  return `<li class="ls-outro-item" style="--i:${i}">
                    ${
                      String(r[4] || "").startsWith("scene:")
                        ? `<div class="ls-outro-thumb has-scene">${sceneFrame(`icon-${String(r[4]).slice(6)}`, false)}</div>` // the drawn animal, moving
                        : `<div class="ls-outro-thumb">${mediaMarkup(r[4] || r[0], r[0] || "✨")}</div>`
                    }
                    <div class="ls-outro-text">
                      ${steamRecap
                        ? `<p class="ls-outro-mechanism"><b>${esc((r[1] || "") + lead)}</b><strong><span class="ls-outro-key">${esc(phrase)}</span></strong></p>`
                        : `<small><b>${esc(r[1] || "")}</b>${lead ? `<span>${esc(lead)}</span>` : ""}</small>
                           <strong${[...phrase].length > 4 ? ' class="is-long"' : ""}><span class="ls-outro-key">${esc(phrase)}</span></strong>`}
                    </div>
                  </li>`;
                })
                .join("")}
            </ol>
            ${outro.bye ? `<p class="ls-outro-bye">${esc(outro.bye)}</p>` : ""}
            ${musicCredits.length ? `<p class="ls-music-credits">Music · ${musicCredits.map((credit) =>
              `<a href="${esc(credit.source)}" target="_blank" rel="noopener noreferrer">${esc(credit.creator || credit.file)} (${esc(credit.license)})</a>`
            ).join(" · ")}</p>` : ""}
          </section>
        </div>
      `);
      useFullBodyTommy();
      if (lessonSfx.done?.src) {
        playCue("done");
      } else if (!posterVector) {
        playTone([[523, 0], [659, 0.09], [784, 0.18], [1047, 0.27]], { decay: 0.65, level: 0.95 });
        playSfx(FANFARE_SFX, 0.75);
        playSfx("/assets/soundeffect/applause-mid.mp3", 0.75);
      }
      await speak(outro.say);
      if (stopped) return;
      await delay(1000);
    }

    // The last page: the matching lesson in the Lango app, as a QR code. The phones get a button for it at the same
    // moment (hooks.onPractice), so nobody has to scan. It stays a while after Tommy has finished talking.
    const PRACTICE_HOLD_MS = 15000; // the same as rn/packages/core/src/autoclass/live.ts
    async function playPractice(practice) {
      stageEl.classList.add("is-hero");
      setSceneHtml(`
        <div class="ls-scene ls-practice">
          <section class="ls-practice-sheet">
            <p class="ls-practice-tag">${esc(L.practiceTag)}</p>
            <h2 class="ls-practice-title">${esc(practice.title)}</h2>
            <div class="ls-practice-body">
              <img class="ls-practice-qr" src="/api/room-qr.svg?url=${encodeURIComponent(practice.url)}" alt="${esc(practice.title)}" />
              <ol class="ls-practice-steps">${(practice.steps || []).map((step, i) => `<li><span>${i + 1}</span>${esc(step)}</li>`).join("")}</ol>
            </div>
            ${practice.note ? `<p class="ls-practice-note">${esc(practice.note)}</p>` : ""}
          </section>
        </div>
      `);
      useFullBodyTommy();
      playSfx(PAGE_SFX, 0.6);
      hooks.onPractice?.();
      await speak(practice.say);
      if (stopped) return;
      await delay(PRACTICE_HOLD_MS);
      await waitIfPaused();
    }

    // The demo page's last scene (hooks.reportCall, ?whatsapp=1): after the goodbye, Tommy beside a big phone
    // tells the class to type their WhatsApp number on the phone for today's report, and to reply once to the
    // message so its link opens (WhatsApp keeps a stranger's links shut until you reply). The three steps light
    // up as he reaches them. His line is payload.reportCall (worker/report-whatsapp.js), voiced with the lesson.
    async function playReportCall() {
      const line = String(payload.reportCall || "").trim();
      if (!line) return;
      const W = yue
        ? { title: "📱 WhatsApp 份學習報告畀你", steps: ["入 WhatsApp 號碼", "剔同意，㩒掣", "回覆一個字"], from: "Lango", report: "📄 你嘅學習報告", tap: "㩒入去睇", reply: "1" }
        : { title: "📱 Get your report on WhatsApp", steps: ["Type your number", "Tick, then tap", "Reply with any letter"], from: "Lango", report: "📄 Your class report", tap: "Tap to open", reply: "1" };
      stageEl.classList.remove("is-hero");
      setSceneHtml(`
        <div class="ls-scene ls-report-call">
          <section class="ls-report-sheet">
            <h2 class="ls-report-title">${hintHtml(W.title)}</h2>
            <div class="ls-report-body">
              <div class="ls-report-phone" aria-hidden="true">
                <div class="ls-report-bar">${esc(W.from)}</div>
                <div class="ls-report-chat">
                  <p class="ls-report-in"><b>${hintHtml(W.report)}</b><span>${esc(W.tap)}</span></p>
                  <p class="ls-report-out">${esc(W.reply)}</p>
                </div>
              </div>
              <ol class="ls-report-steps">
                ${W.steps.map((step, i) => `<li class="ls-report-step" data-step="${i}"><span>${i + 1}</span>${esc(step)}</li>`).join("")}
              </ol>
            </div>
          </section>
        </div>
      `);
      tommyShot = "side";
      placeTommy("side");
      const light = (i) => () => {
        stageEl.querySelector(`.ls-report-step[data-step="${i}"]`)?.classList.add("is-on");
        if (i === 2) stageEl.querySelector(".ls-report-out")?.classList.add("is-on");
      };
      playSfx(PAGE_SFX, 0.6);
      // Both lines say the three steps in their 3rd, 4th and 5th sentences: each lights up as its sentence starts.
      await speak(line, [], (chunk, c) => {
        if (c >= 2 && c <= 4) light(c - 2)();
      });
      if (stopped) return;
      [0, 1, 2].forEach((i) => light(i)());
      await delay(2500);
    }

    // Picks a BGM mood for each scene: explicit `scene.bgm` wins, otherwise each scene kind gets a
    // fitting feel (warm morning, playful comedy/trivia, full-throttle game energy, or boss hype).
    function moodForScene(scene) {
      if (scene?.bgm && scene.bgm !== "silent") return scene.bgm; // "silent": its usual track, kept very soft
      if (script.audio?.bgm?.lobby) return "lobby"; // a course with its own music keeps its motif where no scene names a track
      const kind = scene?.kind;
      if (kind === "fact" || kind === "poll" || kind === "appliance") return "playful";
      if (kind === "quiz" || kind === "spell") return "energy";
      if (kind === "speak") return /boss|終極|终极/i.test(`${scene.role || ""} ${scene.ask || ""}`) ? "boss" : "energy";
      if (kind === "city") {
        if (scene.spot === "tenement") return "warm";
        if (scene.spot === "wet-market") return "playful";
        if (scene.spot === "cha-chaan-teng") return "stand";
        return "energy";
      }
      return "warm";
    }

    async function start(cues) {
      const hour = new Date().getHours();
      const part = hour >= 5 && hour < 12 ? 0 : hour >= 12 && hour < 18 ? 1 : 2;
      classGreeting = script.intro?.greetings?.[part] || "";
      if (classGreeting) warmLine(classGreeting);
      stopped = false;
      paused = false;
      stageEl.hidden = false;
      hooks.onPlayState?.(true);
      hooks.onMood?.(bookendMood);
      // Warm first 3 lines immediately
      for (let i = 0; i < Math.min(orderedLines.length, 3); i++) warmLine(orderedLines[i]);
      preloadPictures();
      // Tommy's lines on the results pages (how the class did, a wrong answer) are not in the scene order: make any
      // that were never recorded now, in the background, so they are ready when the answers come in.
      void (async () => {
        const result = [];
        for (const banks of [script.analysis, script.speakAnalysis]) Object.values(banks || {}).flat().forEach((t) => result.push(t));
        for (const sc of script.scenes || []) if (sc.kind === "quiz") Object.values(sc.wrongLines || {}).flat().forEach((t) => result.push(t));
        const todo = [...new Set(result.map((t) => String(t || "").trim()).filter((t) => t && voiceMap[t] && !voiceMap[t].cached))];
        for (let i = 0; i < todo.length && !stopped; i += 3) await Promise.all(todo.slice(i, i + 3).map((t) => ensureVoiceUrls(t)));
      })();
      // Playing in step with other places (autoclass-sync.js): each part (0 the intro, then the scenes, then
      // the ending) waits here for the others. The answer can be a later part, when they have gone on.
      const scenes = script.scenes || [];
      let playFrom = 0;
      const gate = async (step) => {
        if (hooks.onGate && step >= playFrom) playFrom = await hooks.onGate(step);
        await waitIfPaused();
        return step >= playFrom;
      };
      if (await gate(0)) await playIntro();
      if (stopped) return;
      stageEl.classList.remove("is-hero");
      placeTommy(false);
      let cuePtr = 0;
      let facts = 0;
      for (const [index, scene] of scenes.entries()) {
        if (stopped) return;
        // A student's question is answered between two scenes, never in the middle of one.
        if (index + 1 >= playFrom) await hooks.onTutorCheck?.();
        if (stopped) return;
        const play = await gate(index + 1);
        if (stopped) return;
        if (!play) {
          if (CUE_KINDS.has(scene.kind)) {
            cuePtr += 1;
            hooks.onSkipCue?.();
          }
          if (scene.kind === "fact" && !scene.story) facts += 1;
          continue;
        }
        hooks.onMood?.(moodForScene(scene), scene?.bgm === "silent");
        tommyShot = bigQuiz(scene) ? "off" : scene.tommy || null;
        if (lessonSfx.enter?.src) {
          popQuietUntil = Date.now() + 900;
          playCue("enter");
        }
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
        } else if (scene.kind === "speak") {
          const cue = cues[cuePtr++];
          await playSpeak(scene, cue);
        } else if (scene.kind === "spell") {
          const cue = cues[cuePtr++];
          await playSpell(scene, cue);
        } else if (scene.kind === "appliance") {
          const cue = cues[cuePtr++];
          await playAppliance(scene, cue);
        } else if (scene.kind === "write") {
          const cue = cues[cuePtr++];
          await playAppliance({ ...scene, figure: "write", query: `chars=${encodeURIComponent(scene.characters)}`, write: true }, cue);
        } else if (scene.kind === "city") {
          await playCity(scene);
        } else if (scene.kind === "qa") {
          await playQa(scene);
          paperChapter = Boolean(chapterWipe);
        } else if (scene.kind === "fact" && scene.story) {
          await playStory(scene);
        } else if (scene.kind === "fact") {
          facts += 1;
          await playFact(scene, facts);
        }
        if (!stopped) await delay(1500 * PACE); // a breath before the next scene
      }
      if (stopped) return;
      await hooks.onTutorCheck?.();
      if (stopped) return;
      await gate(scenes.length + 1);
      if (stopped) return;
      hooks.onMood?.(bookendMood);
      paperChapter = Boolean(chapterWipe);
      await playOutro();
      if (stopped) return;
      if (script.practice?.url) {
        await playPractice(script.practice);
        if (stopped) return;
      }
      if (hooks.reportCall) {
        await playReportCall();
        if (stopped) return;
      }
      stageEl.hidden = true;
      hooks.onEnded?.();
    }

    return { start, pause, resume, togglePause, stop, isPlaying, audioHold };
  }

  // Gets the lesson ready in two steps, so Start never waits for the whole lesson:
  //  1. the lead (the first LEAD_LINES lines Tommy says, the first scenes' pictures, the shared sounds and
  //     the picture-scene page) is made and downloaded, then `onReady()` runs: Start can be pressed.
  //  2. the rest carries on in the background, in the order the lines are said, so it stays ahead of the class:
  //     every line with no recording yet is made, then every recording, picture, clip and sound is downloaded
  //     into the browser's cache. The player shares `payload.voices` / `payload.voiceInflight`, so a line made
  //     here is found by it, and a line it is waiting on is never made twice.
  // `onProgress(done, total)` runs as lead items finish. It never throws: an item that fails is left for the
  // player to fetch when it is due. Resolves with { done, total, failed } once the lead is ready (the rest keeps
  // going; `result.finished` resolves when it is all done).
  const LEAD_LINES = 6;
  const LEAD_SCENES = 2;
  // SVG-internal images are absent from the lesson JSON. Warm them before the opening.
  function runningPictures(id) {
    if (!id?.startsWith("run-trivia-")) return [];
    const actors = ["dan", "chris", "ryan", "jessica"];
    return [
      "/assets/autoclass/story-poses/tommy.webp",
      "/assets/autoclass/ai-scam/bg-classroom.webp",
      ...(id.startsWith("run-trivia-1-") ? ["/assets/autoclass/ai-scam/bg-corridor.webp"] : []),
      ...actors.map((actor) => `/assets/autoclass/story-poses/${actor}-run.webp`),
      ...actors.filter((actor) => actor !== "dan").map((actor) => `/assets/autoclass/ai-scam/kid-${actor}.webp`),
    ];
  }
  const STORY_SPRITES = ["ari", "chris", "dan", "ira", "jessica", "ryan"];
  async function preloadLesson({ lessonId, payload, onProgress, onReady, isCancelled }) {
    const script = payload?.script || {};
    const voices = payload.voices || (payload.voices = {});
    const inflight = payload.voiceInflight || (payload.voiceInflight = new Map());
    const chunks = payload.chunks || {};
    const urlsOf = (entry) => (entry?.parts ? entry.parts.map((p) => p.url).filter(Boolean) : entry?.url ? [entry.url] : []);
    const hasVoice = (text) => Boolean(voices[text]?.cached && urlsOf(voices[text]).length);
    const textsOfLine = (line) => (chunks[line] || [{ text: line }]).map((c) => c.text);

    // Every voice text, in the order the class says it: the lead lines first, then the rest of the script, then
    // any line only a results page or a wrong answer uses.
    const ordered = collectOrderedLines(script);
    const voiceOrder = [];
    const seen = new Set();
    const addText = (t) => {
      if (voices[t] && !seen.has(t)) {
        seen.add(t);
        voiceOrder.push(t);
      }
    };
    ordered.forEach((line) => textsOfLine(line).forEach(addText));
    Object.keys(voices).forEach(addText);
    const leadTexts = new Set(ordered.slice(0, LEAD_LINES).flatMap(textsOfLine).filter((t) => voices[t]));

    const walkInto = (set) => {
      const walk = (v) => {
        if (typeof v === "string") {
          if (isMediaUrl(v) && /\.(png|jpe?g|webp|gif|avif|mp3|m4a|wav|ogg)(\?|$)/i.test(v)) set.add(v);
        } else if (Array.isArray(v)) v.forEach(walk);
        else if (v && typeof v === "object") Object.values(v).forEach(walk);
      };
      return walk;
    };
    const leadFiles = new Set([START_SFX, CORRECT_SFX, PAGE_SFX, FANFARE_SFX, payload.tommyVideo || ""].filter(Boolean));
    const laterFiles = new Set(["/assets/soundeffect/applause-mid.mp3"]);
    const scenes = script.scenes || [];
    // Fetch each drawn character once, before the story pages first appear, with the guide who tells the story.
    const embedded = payload.scenePictures || runningPictures(lessonId);
    const cast = (embedded.length ? [] : script.cast || []).map((c) => c.name.toLowerCase()).filter((name) => STORY_SPRITES.includes(name)).map((name) => `${name}.webp`);
    if (cast.length) cast.push(script.presenter === "vivana" ? "vivana.svg" : "tommy.webp");
    embedded.forEach((src) => leadFiles.add(src));
    cast.forEach((file) => leadFiles.add("/assets/autoclass/story-poses/" + file));
    walkInto(leadFiles)(script.intro);
    walkInto(leadFiles)(scenes.slice(0, LEAD_SCENES));
    walkInto(laterFiles)(scenes.slice(LEAD_SCENES));
    walkInto(laterFiles)(script.outro);
    // The lesson's own sound cues (its BGM tracks load when they are first needed, as the shared ones do).
    walkInto(leadFiles)(script.audio?.sfx);
    // the drawn scenes' page, their drawing code and the animation library
    if (/"scene":\s*"|"scene:/.test(JSON.stringify([scenes, script.outro?.rows || []])) || scenes.some((sc) => sc?.kind === "quiz")) {
      for (const f of ["/autoclass-scene-frame.html", "/vendor/gsap/gsap.min.js", "/autoclass-scenes/index.js", "/autoclass-scenes/elephant-jump.js", "/autoclass-scenes/octopus-hearts.js", "/autoclass-scenes/seahorse-dad.js", "/autoclass-scenes/animal-homes.js", "/autoclass-scenes/christmas.js", "/autoclass-scenes/science.js", "/autoclass-scenes/kids-trivia.js", "/autoclass-scenes/money.js", "/autoclass-scenes/extras.js", "/autoclass-scenes/machines.js", "/autoclass-scenes/ai-scam.js", "/autoclass-scenes/machine-story-data.js", "/autoclass-scenes/jp-2.js", "/autoclass-scenes/jp-4.js", "/autoclass-scenes/jp-5.js", "/autoclass-scenes/japan-props.js", "/autoclass-scenes/japan-data.js", "/autoclass-scenes/xmas-story.js", "/autoclass-scenes/xmas-props.js", "/autoclass-scenes/xmas-data.js", "/autoclass-scenes/lab-props.js", "/autoclass-scenes/lab-1.js", "/autoclass-scenes/lab-2.js", "/autoclass-scenes/lab-3.js", "/autoclass-scenes/lab-4.js", "/autoclass-scenes/wash.js", "/autoclass-scenes/sci-data.js", "/autoclass-scenes/sci-props.js", "/autoclass-scenes/sci-1.js", "/autoclass-scenes/sci-2.js", "/autoclass-scenes/sci-3.js", "/autoclass-scenes/sci-4.js", "/autoclass-scenes/sci-5.js", "/autoclass-scenes/ai-scam-props.js", "/autoclass-scenes/ai-scam-1.js", "/autoclass-scenes/ai-scam-2.js", "/autoclass-scenes/ai-scam-3.js", "/autoclass-scenes/ai-scam-4.js", "/autoclass-scenes/ai-scam-5.js", "/autoclass-scenes/story-poses.js", "/autoclass-scenes/hanzi-story.js", "/autoclass-scenes/gita-story.js", "/autoclass-scenes/hanzi-kai-strokes.js", "/autoclass-scenes/hanzi-kai.js", "/autoclass-scenes/hanzi-p1.js", "/autoclass-scenes/hanzi-p1-props.js", "/autoclass-scenes/hanzi-p1-2.js", "/autoclass-scenes/hanzi-p1-3.js", "/autoclass-scenes/hanzi-p1-4.js", "/autoclass-scenes/hanzi-p1-5.js", "/autoclass-scenes/runner.js", "/autoclass-scenes/run-trivia-props.js", "/autoclass-scenes/run-trivia-1.js", "/autoclass-scenes/run-trivia-2.js", "/autoclass-scenes/run-trivia-3.js", "/autoclass-scenes/run-trivia-4.js", "/autoclass-scenes/run-trivia-5.js"]) leadFiles.add(f);
    }
    const fetched = new Set();

    let failed = 0;
    let done = 0;
    let total = 0;
    const tick = () => onProgress?.(done, total);
    const runAll = async (items, work, lanes) => {
      const queue = [...items];
      await Promise.all(
        Array.from({ length: lanes }, async () => {
          while (queue.length && !isCancelled?.()) {
            try {
              await work(queue.shift());
            } catch {
              failed += 1;
            }
            done += 1;
            tick();
          }
        }),
      );
    };
    // One line made (or awaited, if the player is already making it).
    const makeVoice = (text) => {
      if (hasVoice(text)) return Promise.resolve(urlsOf(voices[text]));
      if (inflight.has(text)) return inflight.get(text);
      const promise = (async () => {
        const res = await fetch(`/api/autoclass/lessons/${encodeURIComponent(lessonId)}/voice`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !urlsOf(data).length) throw new Error("voice");
        voices[text] = data.parts ? { parts: data.parts, cached: true } : { key: data.key || "", url: data.url, cached: true };
        return urlsOf(data);
      })();
      // The player awaits this too and expects it never to reject: a failed line falls back to its guessed address.
      inflight.set(text, promise.catch(() => urlsOf(voices[text])));
      const clear = () => inflight.delete(text);
      promise.then(clear, clear);
      return promise;
    };
    const download = async (url) => {
      if (fetched.has(url)) return;
      fetched.add(url);
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      await res.arrayBuffer(); // read it all, so the whole file lands in the cache
    };
    // A voice step: each line is made if it has no recording yet, then its recording is downloaded, so lines
    // come ready in the order they are said.
    const voiceStep = async (texts, lanes) => {
      total += texts.length;
      await runAll(
        texts,
        async (text) => {
          if (!hasVoice(text)) await makeVoice(text);
          for (const u of urlsOf(voices[text])) await download(u);
        },
        lanes,
      );
    };

    // 1. The lead.
    const lead = voiceOrder.filter((t) => leadTexts.has(t));
    total = leadFiles.size;
    tick();
    await Promise.all([voiceStep(lead, 6), runAll([...leadFiles], download, 4)]);
    const result = { done, total, failed };

    // 2. The rest, in the background.
    const rest = voiceOrder.filter((t) => !leadTexts.has(t));
    result.finished = (async () => {
      try {
        total += laterFiles.size;
        await Promise.all([voiceStep(rest, 3), runAll([...laterFiles], download, 2)]);
      } catch (err) {
        console.warn("autoclass: background preload", err);
      }
      return { done, total, failed };
    })();
    onReady?.(result);
    return result;
  }

  window.LangoAutoclassLive = { createLivePlayer, buildSyntheticLesson, createVivanaAvatar, preloadLesson };
})();
