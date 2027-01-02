// Autoclass demo page: autoclass full screen; the timetable and promo videos in a side panel that can be put away.
// Edit SCHEDULE and PROMOS below. Times are 24h "HH:MM", every day (the demo has no dates).
// ?now=10:20 pretends it is 10:20 (the clock keeps ticking from there), for trying it out.
(function () {
  "use strict";

  // The classes opened here offer each student their report by WhatsApp at the end (&whatsapp=1,
  // worker/report-whatsapp.js). The autoclass lessons (autoclass-video/lessons/<id>.json), run in turn.
  // weight: how many times a lesson comes up in one round of the day's order (default 1).
  // ?course=running&date=2027-01-03 is a single Hong Kong exhibition day.
  // Keep the regular booths' daily shuffle, local clock and promo reel separate.
  const params = new URLSearchParams(location.search);
  const running = params.get("course") === "running";
  const eventDate = running && params.get("date");
  const eventStart = /^\d{4}-\d{2}-\d{2}$/.test(eventDate) ? Date.parse(eventDate + "T00:00:00+08:00") : NaN;
  const dated = Number.isFinite(eventStart);
  const LESSONS = running ? [
    { lesson: "run-trivia-1-flying", title: "跑步係咪飛緊？", scene: "run-hello" },
    { lesson: "run-trivia-2-arms", title: "雙手唔郁，跑步會點？", scene: "run2-hello" },
    { lesson: "run-trivia-3-start", title: "聽到聲先跑，都會犯規？", scene: "run3-hello" },
    { lesson: "run-trivia-4-horse", title: "人同馬跑，邊個贏？", scene: "run4-hello" },
    { lesson: "run-trivia-5-marathon", title: "馬拉松點解要跑 42.195 公里？", scene: "run5-hello" },
  ] : [
    { lesson: "hk-nostalgia", title: "香港老友記：估估佢係乜", sub: "Hong Kong nostalgia" },
    { lesson: "dont-get-fooled-by-ai", title: "唔好俾 AI 呃到你", sub: "Don't get fooled by AI" },
    { lesson: "animal-homes", title: "Animal Homes", sub: "English" },
    { lesson: "japanese-1-hello", title: "日文（一）：打招呼同漢字", sub: "Japanese in Cantonese" },
    { lesson: "japanese-3-animals-colors", title: "日文（三）：動物同顏色", sub: "Japanese in Cantonese" },
    { lesson: "japanese-6-anime-classics", title: "日文（六）：估動畫同經典", sub: "Japanese in Cantonese" },
    { lesson: "kids-trivia-1-animals", title: "冷知識小學堂（一）：動物", sub: "Trivia for kids", weight: 2 },
    { lesson: "kids-trivia-2-body", title: "冷知識小學堂（二）：身體", sub: "Trivia for kids", weight: 2 },
    { lesson: "kids-trivia-3-space-earth", title: "冷知識小學堂（三）：地球同太空", sub: "Trivia for kids", weight: 2 },
  ];
  // The timetable: from START every LENGTH minutes with a GAP between, until a lesson would end after END.
  const LOBBY_LEAD = 180; // seconds before a lesson starts that its waiting room (QR code, who has joined) goes up
  const LOBBY_MIN = 180; // the shortest wait, when the page is opened late or in the middle of a lesson
  const START = "10:00", END = "17:00", LENGTH = 30, GAP = 10;
  // ?booth=2, 3, ...: another screen at the same event. Booth n runs the day's order moved n-1 lessons
  // along, so two booths never show the same lesson at the same time, and its classes are not linked
  // into a group with other places running that lesson (?group=off), so one booth's answers are never
  // read out at another. No ?booth (or booth=1): the usual order, linked as before.
  const BOOTH = Math.max(1, parseInt(new URLSearchParams(location.search).get("booth"), 10) || 1);
  const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
  // The order is shuffled, and is a different one every (Hong Kong) day. It comes from the date, not
  // from Math.random, so every screen and every reload shows the same lesson at the same time.
  // In each round every lesson comes up `weight` times (in random places) before any comes round
  // again, and the same one never runs twice in a row (so booth 2, one slot along, never clashes).
  function dayOrder(weights, slots) {
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Hong_Kong" }).format(new Date()); // "2026-11-29"
    let seed = 0;
    for (const ch of day) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
    const random = () => {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let x = seed;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
    const pool = weights.flatMap((w, i) => Array(Math.max(1, w | 0)).fill(i));
    const order = [];
    let left = [];
    while (order.length < slots) {
      if (!left.length) left = pool.slice();
      const prev = order[order.length - 1];
      const can = left.map((v, k) => k).filter((k) => left[k] !== prev);
      if (!can.length) {
        left.push(...pool); // only repeats of the last lesson are left in this round: start the next one early
        continue;
      }
      order.push(left.splice(can[Math.floor(random() * can.length)], 1)[0]);
    }
    return order;
  }
  const SCHEDULE = [];
  {
    const [sh, sm] = START.split(":").map(Number);
    const [eh, em] = END.split(":").map(Number);
    const times = [];
    for (let t = sh * 60 + sm; t + LENGTH <= eh * 60 + em; t += LENGTH + GAP) times.push(t);
    // Booth n shows the lesson booth 1 shows n-1 slots later, so booth 2 never runs the lesson booth 1 runs.
    if (running) {
      times.forEach((t, i) => SCHEDULE.push({ ...LESSONS[i % LESSONS.length], from: hhmm(t), to: hhmm(t + LENGTH) }));
    } else {
      const order = dayOrder(LESSONS.map((l) => l.weight || 1), times.length + BOOTH - 1);
      times.forEach((t, i) => SCHEDULE.push({ ...LESSONS[order[i + BOOTH - 1]], from: hhmm(t), to: hhmm(t + LENGTH) }));
    }
  }
  // Files in public/demo-media/, played in order and then round again.
  const PROMOS = [
    { src: "/demo-media/promo-latest.mp4", label: "Promo" },
    { src: "/demo-media/lango-reels-60s.mp4", label: "Reels 60s" },
    { src: "/demo-media/lango-parent-student-guide.mp4", label: "家長學生教學" },
    { src: "/demo-media/eiken-pre2-internship.mp4", label: "Eiken Pre2" },
    { src: "/demo-media/ai-smart-life.mp4", label: "AI智慧生活" },
    { src: "/demo-media/video-2026-10-14.mp4", label: "Video 10/14" },
  ];

  const el = (id) => document.getElementById(id);
  const frame = el("class-frame");
  const list = el("schedule");
  const autoBox = el("auto");
  const promo = el("promo");

  if (running) {
    document.body.classList.add("running");
    document.title = "跑步冷知識 · 展位時間表 | Lango Class";
    for (const id of ["run-heading", "run-art", "run-footer"]) el(id).hidden = false;
    document.querySelector(".pane-video").hidden = true;
    document.querySelector(".cd-tommy").hidden = true;
    el("schedule-title").textContent = "跑步場次";
    el("run-date").textContent = (dated ? new Intl.DateTimeFormat("zh-HK", {
      timeZone: "Asia/Hong_Kong", month: "long", day: "numeric", weekday: "short",
    }).format(eventStart) + "　" : "") + "香港時間 10:00 – 17:00";
    el("clock").title = "香港時間";
    autoBox.checked = true;
    const refreshLogin = () => {
      const signedIn = ["lango_host_prefs", "lango_host_prefs_hk"].some((key) => {
        try {
          const prefs = JSON.parse(localStorage.getItem(key));
          return prefs?.token && prefs?.user?.id;
        } catch { return false; }
      });
      el("run-login").hidden = signedIn;
    };
    refreshLogin();
    window.addEventListener("storage", refreshLogin);
  }

  const toMin = (hhmm) => {
    const [h, m] = String(hhmm).split(":").map(Number);
    return h * 60 + m;
  };
  const pad = (n) => String(n).padStart(2, "0");

  // "Now" in seconds since midnight, honouring ?now=HH:MM.
  const fake = params.get("now");
  const simulate = /^\d{1,2}:\d{2}$/.test(fake);
  const fakeOffset = simulate ? (toMin(fake) * 60 - nowRealSeconds() + 86400) % 86400 : 0;
  function nowRealSeconds() {
    if (running) {
      const utc = Math.floor(Date.now() / 1000);
      return dated ? utc - eventStart / 1000 : (utc + 8 * 3600) % 86400;
    }
    const d = new Date();
    return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
  }
  function nowSeconds() {
    if (dated && !simulate) return nowRealSeconds();
    return ((nowRealSeconds() + fakeOffset) % 86400 + 86400) % 86400;
  }

  function statusAt(slot, sec) {
    if (sec >= toMin(slot.from) * 60 && sec < toMin(slot.to) * 60) return "live";
    if (sec >= toMin(slot.to) * 60) return "done";
    return "upcoming";
  }

  const countdown = el("countdown");
  const ENDED_HOLD_MS = 25000; // the class's final board stays up this long before the countdown
  let selected = -1; // the slot shown in the frame, -1 when the countdown is up
  let autoSlot = -1; // the live slot the frame was last switched to automatically
  let endedTimer = null;

  // lobbySeconds: how long the class waits for people to scan in before it starts by itself.
  function openLesson(index, lobbySeconds = LOBBY_MIN) {
    if (index === selected && countdown.hidden) return; // do not restart a class that is running
    clearTimeout(endedTimer);
    selected = index;
    countdown.hidden = true;
    if (running) {
      setSide(false, { save: false });
      el("run-art").removeAttribute("src");
    }
    frame.src = `/autoclass.html?autostart=1&lobby=${Math.round(lobbySeconds)}&lesson=${encodeURIComponent(SCHEDULE[index].lesson)}&whatsapp=1${running || BOOTH > 1 ? "&group=off" : ""}`;
    render();
  }

  // The lesson to have open now: one whose waiting room should be up (LOBBY_LEAD seconds before it
  // starts) or that is already on. Not while another class is still running (a few minutes' grace).
  function dueLesson(sec) {
    const i = SCHEDULE.findIndex((s) => sec < toMin(s.to) * 60 && toMin(s.from) * 60 - sec <= LOBBY_LEAD);
    if (i < 0 || i === autoSlot) return -1;
    // A manual choice must never be interrupted before the participants get their reports.
    if (running && selected >= 0) return -1;
    const busy = selected >= 0 && sec < toMin(SCHEDULE[selected].to) * 60 + 300;
    return busy && selected !== i ? -1 : i;
  }

  // The left pane as a countdown to the next lesson (a blank frame stops the old class and its sound).
  function showCountdown() {
    clearTimeout(endedTimer);
    selected = -1;
    frame.src = "about:blank";
    countdown.hidden = false;
    if (running) setSide(true, { save: false });
    updateCountdown();
    render();
  }

  function updateCountdown() {
    const sec = nowSeconds();
    // After the last lesson of the day: count down to tomorrow's first.
    const today = SCHEDULE.find((s, i) => (!running || i !== autoSlot) && statusAt(s, sec) === "upcoming");
    const next = today || SCHEDULE[0];
    if (running) {
      const over = dated && !today;
      const preview = el("run-art");
      const scene = over ? SCHEDULE.at(-1).scene : next.scene;
      const src = "/autoclass-scene-frame.html?scene=" + scene;
      if (preview.getAttribute("src") !== src) preview.src = src;
      el("cd-label").textContent = over ? "今日活動已完結" : "下一場　" + next.from;
      el("cd-title").textContent = over ? "多謝參與！" : next.title;
      el("cd-hint").textContent = over ? "請喺手機查看個人報告" : "開場前 3 分鐘，掃描 QR code 加入課堂";
      el("cd-time").hidden = over;
      el("cd-at").hidden = true;
      if (!over) {
        const remaining = toMin(next.from) * 60 - sec + (today ? 0 : 86400);
        const h = Math.floor(remaining / 3600);
        el("cd-time").textContent = (h ? h + ":" : "") + pad(Math.floor(remaining / 60) % 60) + ":" + pad(remaining % 60);
      }
      return;
    }
    const left = toMin(next.from) * 60 - sec + (today ? 0 : 86400);
    const h = Math.floor(left / 3600);
    el("cd-label").textContent = today ? "下一堂" : "今日課堂完咗，多謝大家！下一堂";
    el("cd-title").textContent = today ? next.title : "聽日第一堂"; // tomorrow's order is shuffled again, so it is not named yet
    el("cd-time").classList.toggle("hours", h > 0); // h:mm:ss is longer, so a smaller size
    el("cd-time").textContent = `${h ? h + ":" : ""}${pad(Math.floor((left % 3600) / 60))}:${pad(left % 60)}`;
    el("cd-at").textContent = `${today ? "" : "聽日 "}${next.from} 開始`;
  }

  // The class page says when its class is over (final board up): hold it a while, then count down.
  window.addEventListener("message", (event) => {
    if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
    if (event.data?.type !== "autoclass-ended" || selected < 0) return;
    if (running && event.data.lesson !== SCHEDULE[selected].lesson) return;
    const ended = selected;
    if (running) {
      const sec = nowSeconds();
      const slot = SCHEDULE[ended];
      if (sec >= toMin(slot.from) * 60 - LOBBY_LEAD && sec < toMin(slot.to) * 60) autoSlot = ended;
    }
    clearTimeout(endedTimer);
    endedTimer = setTimeout(() => {
      if (selected === ended) showCountdown();
    }, ENDED_HOLD_MS);
  });

  let lastMinute = -1;
  function render() {
    const sec = nowSeconds();
    lastMinute = Math.floor(sec / 60);
    const now = (lastMinute % 1440 + 1440) % 1440;
    const nextIndex = SCHEDULE.findIndex((s, i) => (!running || (i !== autoSlot && i !== selected)) && statusAt(s, sec) === "upcoming");
    el("clock").textContent = `${pad(Math.floor(now / 60))}:${pad(now % 60)}`;
    const keepScroll = list.scrollTop;
    list.textContent = "";
    SCHEDULE.forEach((slot, i) => {
      const status = running && i === selected ? "live"
        : running && i === autoSlot && selected < 0 ? "done" : statusAt(slot, sec);
      const isNext = status === "upcoming" && i === nextIndex;
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `slot ${status === "upcoming" ? "" : status} ${isNext ? "next" : ""} ${i === selected ? "selected" : ""}`.replace(/\s+/g, " ").trim();
      const badge = status === "live" ? "上課中" : status === "done" ? "已完" : isNext ? `${Math.ceil((toMin(slot.from) * 60 - sec) / 60)} 分鐘後` : "未開始";
      btn.innerHTML = `<span class="time"></span><span class="name"></span><span class="badge"></span>`;
      btn.querySelector(".time").textContent = `${slot.from}–${slot.to}`;
      btn.querySelector(".name").innerHTML = `${escapeHtml(slot.title)}<span class="sub">${escapeHtml(slot.sub || "")}</span>`;
      if (running) {
        btn.querySelector(".time").textContent = slot.from;
        btn.querySelector(".sub").remove();
        btn.querySelector(".badge").textContent = i === selected ? "進行中" : status === "done" ? "已完" : isNext ? "下一場" : "第 " + (i % LESSONS.length + 1) + " 堂";
      } else btn.querySelector(".badge").textContent = badge;
      if (i === selected) btn.setAttribute("aria-current", "true");
      btn.addEventListener("click", () => {
        if (running && selected >= 0 && i !== selected &&
            !window.confirm("而家轉堂，參加者可能收唔到今堂嘅報告。確定轉堂？")) return;
        openLesson(i);
      });
      li.appendChild(btn);
      list.appendChild(li);
    });
    list.scrollTop = keepScroll;
    // Keep the open (or next) lesson in view, only when that changed, so a scroll by hand is left alone.
    const focus = selected >= 0 ? selected : nextIndex;
    if (scrolledTo !== focus) {
      scrolledTo = focus;
      const row = list.children[focus]?.firstElementChild;
      if (row) list.scrollTop = row.offsetTop - list.offsetTop - 8;
    }
  }
  let scrolledTo = -2;

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  }

  // Every second: open the next lesson when its waiting room is due (a click on the timetable wins
  // until then), keep the countdown running, and redraw the timetable each minute.
  function tick() {
    const sec = nowSeconds();
    if (autoBox.checked) {
      const due = dueLesson(sec);
      if (due >= 0) {
        autoSlot = due;
        openLesson(due, Math.max(LOBBY_MIN, toMin(SCHEDULE[due].from) * 60 - sec));
      }
    }
    if (!countdown.hidden) updateCountdown();
    if (Math.floor(sec / 60) !== lastMinute) render();
  }

  // Promo videos: one at a time, round and round. Buttons: previous, play/pause, next, sound.
  let promoIndex = 0;
  function playPromo(index, autoplay) {
    promoIndex = (index + PROMOS.length) % PROMOS.length;
    promo.src = PROMOS[promoIndex].src;
    el("promo-title").textContent = `${PROMOS[promoIndex].label}（${promoIndex + 1} / ${PROMOS.length}）`;
    el("promo-fill").style.transform = "scaleX(0)";
    if (autoplay) promo.play().catch(() => {});
  }
  function syncPromoButtons() {
    const playing = !promo.paused;
    const play = el("promo-play");
    play.classList.toggle("is-paused", !playing);
    play.setAttribute("aria-label", playing ? "暫停" : "播放");
    play.title = playing ? "暫停" : "播放";
    const sound = el("promo-sound");
    sound.classList.toggle("is-on", !promo.muted);
    sound.setAttribute("aria-label", promo.muted ? "開聲音" : "閂聲音");
    sound.title = promo.muted ? "開聲音" : "閂聲音";
  }
  el("promo-prev").addEventListener("click", () => playPromo(promoIndex - 1, true));
  el("promo-next").addEventListener("click", () => playPromo(promoIndex + 1, true));
  el("promo-play").addEventListener("click", () => (promo.paused ? promo.play().catch(() => {}) : promo.pause()));
  el("promo-sound").addEventListener("click", () => {
    promo.muted = !promo.muted;
    syncPromoButtons();
  });
  // Full screen for the video itself (the player buttons stay on the page; Esc comes back).
  el("promo-full").addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else promo.requestFullscreen?.().catch(() => {});
  });
  // Controls show while the pointer moves over the video, and stay while it is paused; otherwise they hide.
  const videoPane = promo.closest(".pane-video");
  let idleTimer = 0;
  function wakeControls() {
    videoPane.classList.remove("idle");
    clearTimeout(idleTimer);
    if (!promo.paused) idleTimer = setTimeout(() => videoPane.classList.add("idle"), 2500);
  }
  ["pointermove", "pointerdown", "keydown"].forEach((type) => videoPane.addEventListener(type, wakeControls));
  videoPane.addEventListener("pointerleave", () => {
    clearTimeout(idleTimer);
    if (!promo.paused) videoPane.classList.add("idle");
  });
  promo.addEventListener("pause", wakeControls);
  promo.addEventListener("play", wakeControls);
  videoPane.classList.add("idle"); // hidden until someone moves over it
  ["play", "pause", "volumechange"].forEach((type) => promo.addEventListener(type, syncPromoButtons));
  promo.addEventListener("timeupdate", () => {
    if (promo.duration) el("promo-fill").style.transform = `scaleX(${promo.currentTime / promo.duration})`;
  });
  promo.addEventListener("ended", () => playPromo(promoIndex + 1, true));
  if (!running) playPromo(0, false);
  syncPromoButtons();

  // The side panel (timetable and videos) over the class. Closed at first, so the class has the whole screen;
  // the choice is kept for the next visit. The videos play only while the panel is open, and carry on
  // from where they were when it opens again (unless someone paused them).
  const side = el("side");
  const sideToggle = el("side-toggle");
  const SIDE_KEY = "autoclass-demo-side";
  let promoWanted = !running; // false once someone pauses the video by hand
  el("promo-play").addEventListener("click", () => (promoWanted = !promo.paused)); // runs after the toggle above, so it reads the new state
  function setSide(open, { save = true } = {}) {
    side.classList.toggle("is-open", open);
    side.inert = !open;
    sideToggle.setAttribute("aria-expanded", String(open));
    const label = (open ? "收埋" : "打開") + (running ? "時間表" : "時間表同影片");
    if (running) document.body.classList.toggle("schedule-open", open);
    sideToggle.setAttribute("aria-label", label);
    sideToggle.title = label;
    if (open && promoWanted) promo.play().catch(() => {}); // muted, so the browser allows it; the lesson keeps the sound
    if (!open) promo.pause();
    if (save && !running) {
      try {
        localStorage.setItem(SIDE_KEY, open ? "open" : "closed");
      } catch {
        /* private mode: not kept */
      }
    }
    if (open) scrolledTo = -2; // bring the open (or next) lesson into view again
    render();
  }
  sideToggle.addEventListener("click", () => setSide(!side.classList.contains("is-open")));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && side.classList.contains("is-open") && !document.fullscreenElement) setSide(false);
  });
  let savedSide = "";
  try {
    savedSide = localStorage.getItem(SIDE_KEY) || "";
  } catch {
    /* private mode */
  }
  setSide(!running && savedSide === "open", { save: false });

  // The whole page full screen (the class, with the dock and the panel still over it). Esc comes back.
  const pageFull = el("page-full");
  pageFull.addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  });
  document.addEventListener("fullscreenchange", () => {
    const on = document.fullscreenElement === document.documentElement;
    pageFull.classList.toggle("is-full", on);
    pageFull.setAttribute("aria-label", on ? "離開全螢幕" : "全螢幕");
    pageFull.title = on ? "離開全螢幕" : "全螢幕";
  });

  // Start: the lesson that is due (waiting room or on), else count down to the next one.
  const due0 = dueLesson(nowSeconds());
  if (due0 >= 0) {
    autoSlot = due0;
    openLesson(due0, Math.max(LOBBY_MIN, toMin(SCHEDULE[due0].from) * 60 - nowSeconds()));
  } else showCountdown();
  setInterval(tick, 1000);
})();
