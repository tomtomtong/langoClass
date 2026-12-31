// Autoclass (internal test): a class that runs itself from one lesson video.
//
// The lesson is a HyperFrames render plus a cues file, both made by the render container from a
// saved lesson script (docs/autoclass-step2-plan.md) and loaded by id: ?lesson=<id> reads
// /api/autoclass/lessons/<id>/cues, the render the lesson last published:
//   { "video": "...mp4", "cues": [{ "at": 37, "exercise": { id, type: "mcquiz", title, items } }] }
// A cue can be a poll instead of a question: { "at": 59, "poll": { id, question, options, seconds } }.
// Or "say it with me": { "at": 48, "speak": { sentence, seconds }, "exercise": { type: "openanswer", practice: true } }
// (see "Speak" below).
// Or a spelling race: { "at": 70, "spell": { id, seconds, words: [{ word, emoji, hint }] } } (see "Spell" below).
// The video does not show a poll; this page draws it over the paused video (see "Poll" below).
// The video shows each question itself and pauses on it at `at`. This page sends that quiz to
// the phones with the same room events host.html uses (start_next_exercise, create_room_game,
// start_room_game, next_question), waits for the results, then plays on into the reveal.
// Between questions the phones show the usual "watch the big screen" screen (a video exercise).
(function () {
  "use strict";

  const params = new URLSearchParams(location.search);
  // The demo page's classes (?whatsapp=1) tell the waiting room the report comes by WhatsApp at the end.
  if (params.get("whatsapp") === "1") document.getElementById("scene-wa")?.removeAttribute("hidden");
  const LESSON = params.get("lesson") || "animal-homes";
  if (LESSON === "ielts-adults-01") {
    document.documentElement.classList.add("ielts-adults");
    const sheet = document.createElement("link");
    sheet.rel = "stylesheet";
    sheet.href = "/autoclass-ielts.css?v=2";
    document.head.appendChild(sheet);
    const solo = document.createElement("a");
    solo.className = "ielts-solo";
    solo.href = "/uploads/autoclass/ielts-adults-01/before-the-first-call.html";
    solo.textContent = "Practise on your own →";
    document.getElementById("su-facts").after(solo);
    // The adult Tommy, in place of each of the page's own (the live player draws its own: .ielts-coach).
    for (const id of ["result-tommy", "tutor-tommy"]) {
      const video = document.getElementById(id);
      const coach = document.createElement("span");
      coach.className = `${video.className} ielts-tommy`;
      coach.setAttribute("aria-hidden", "true");
      video.after(coach);
    }
    for (const node of document.querySelectorAll("#su-tommy, #scene-tommy, .host-leaderboard__tommy-img")) node.classList.add("ielts-tommy");
    // Ready before the scene that shows them.
    for (const name of ["suit/tommy", "smart-casual/tommy", "suit/jessica", "smart-casual/dan", "suit/ryan", "smart-casual/chris"]) {
      new Image().src = `/assets/autoclass/story-poses/workplace/${name}.webp`;
    }
  }
  // Lessons anyone can run from a big screen with no login (worker/public-autoclass-room.js): the page opens
  // a room of its own, people scan its QR code to join, and the phones show the lesson's language.
  const PUBLIC_LESSONS = { "christmas-japanese-english": { phoneLocale: "ja" }, "little-gita-1-courage-to-try": { phoneLocale: "en" }, "ielts-adults-01": { phoneLocale: "en", byLink: true } };
  // byLink: teachers run it with their own classes too, so it needs no login only with ?public=1.
  const PUBLIC = PUBLIC_LESSONS[LESSON]?.byLink && params.get("public") !== "1" ? null : PUBLIC_LESSONS[LESSON] || null;
  const PUBLIC_ROOM_URL = "/api/autoclass/public-room";
  // Lessons play from their script (the live JSON player); rendered videos are no longer made.
  // `?live=0` still plays an old rendered video, if the lesson has one.
  const LIVE_PARAM = !/^(0|false|no)$/i.test(params.get("live") || "");
  const AUTOSTART = /^(1|true|yes)$/i.test(params.get("autostart") || "");
  // Waiting room before an autostart class: seconds to let people scan in (?lobby=<seconds>, default 60).
  const LOBBY_SECONDS = Math.max(0, Number(params.get("lobby")) || 60);
  const CUES_URL = `/api/autoclass/lessons/${encodeURIComponent(LESSON)}/cues`;
  const LIVE_URL = `/api/autoclass/lessons/${encodeURIComponent(LESSON)}/live`;
  const PREF_KEYS = ["lango_host_prefs", "lango_host_prefs_hk"];
  const RESULT_HOLD_MS = 1500;
  const CLOSE_WAIT_MS = 3000;

  const el = (id) => document.getElementById(id);
  const Lobby = window.LangoAutoclassLobby;
  const video = el("lesson-video");

  const state = {
    lesson: null,
    liveMode: false,
    livePayload: null,
    livePlayer: null,
    liveDone: null,
    token: "",
    user: null,
    classes: [],
    classItem: null,
    roomId: "",
    hostKey: "", // a public room's secret (PUBLIC): only this screen can run the class
    socket: null,
    participants: [],
    cueIndex: 0,
    quiz: null, // { cue, endsAt, clockOffset, timer }
    totals: new Map(), // playerId -> { name, score }
    ended: false,
    hands: new Map(), // askId -> { name }: questions for Uncle Tommy, heard but not yet answered
    answers: [], // answers made and waiting for a quiet moment
    answered: 0,
    usedBreaks: new Set(),
    asking: false, // whether the phones currently show the hand button
    qaOpen: false, // a `qa` scene is on: in a lesson that has one, questions are taken and answered only then
    qaBase: 0, // how many answers were played before this Q&A scene opened: each one has its own allowance
    qaUp: false, // its time is up: no new questions while the last ones are answered
    askNews: 0, // when a question last came in, was made ready, was let go or was answered
    answerEnded: 0, // when the last answer went off the screen
    finishing: false, // the video has ended: no new questions, and the ones still waiting are answered first
    groupError: "", // why the room could not be linked, shown beside the group chip
    sync: null, // playing in step with the other places (autoclass-sync.js; see "In step")
    group: null, // { code, members, title }: linked to other places running this lesson (see "Group")
    watchSlot: null, // another place's answer, picked and ready for a quiet moment: { item, receivedAt }
    watched: 0, // how many of other places' answers this class has played
    seenAsks: new Set(), // answers from other places already picked, so none is shown twice
    lastPull: 0,
    pendingResult: null, // { cue, payload }: a question's results, shown when the video reaches cue.result.at
    highlights: null, // { cue, picks, ready }: the best answers to an open question, read out on its results page
    picker: window.LangoAutoclassAnalysis ? window.LangoAutoclassAnalysis.makePicker() : null,
  };

  function showError(message) {
    el("setup-error").textContent = message || "";
    el("scene-error").textContent = message || ""; // the waiting room has no setup card to show it in
  }

  // ---- Sign-in reuse: the host page keeps the teacher's token in localStorage. ----

  function loadHostLogin() {
    for (const key of PREF_KEYS) {
      try {
        const data = JSON.parse(localStorage.getItem(key) || "null");
        if (data?.token && data?.user?.id) return { token: data.token, user: data.user };
      } catch {
        /* ignore */
      }
    }
    return null;
  }

  async function api(path, { method = "GET", body } = {}) {
    const headers = { Accept: "application/json" };
    if (state.token) headers.Authorization = `Bearer ${state.token}`;
    if (state.user?.id) headers["X-Teacher-Id"] = String(state.user.id);
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const res = await fetch(path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    if (!res.ok) throw new Error(data?.message || data?.error || acT("Request failed ({status}).", { status: res.status }));
    return data;
  }

  // ---- Socket helpers: every room event acks; turn the acks into promises. ----

  function emit(event, data = {}) {
    return new Promise((resolve, reject) => {
      state.socket.emit(event, { roomId: state.roomId, ...data }, (res) => {
        if (res && res.ok === false) reject(Object.assign(new Error(res.error || `${event} failed.`), { code: res.errorCode }));
        else resolve(res || {});
      });
    });
  }

  function connectRoom(roomId) {
    const socket = io({ transports: ["websocket", "polling"] });
    state.socket = socket;
    socket.on("session_lobby_update", (data) => renderParticipants(data?.participants || []));
    socket.on("question_preview", () => setLive(acT("Get ready…"), ""));
    // The video already shows the question, so open answers straight away instead of waiting
    // for Uncle Tommy's reading.
    socket.on("question_speaking", (data) => {
      // A question the phones are already looking at (view only, see startPreview) waits for the
      // page to pause; then runCue opens the answers.
      if (state.preview && !state.quiz) {
        state.preview.speaking = data;
        return;
      }
      setLive(acT("Get ready…"), "");
      state.socket.emit("question_tts_done", { questionIndex: data?.questionIndex });
    });
    socket.on("question_start", onQuestionStart);
    socket.on("answer_count", onAnswerCount);
    socket.on("question_results", onQuestionResults);
    socket.on("reaction", showReaction);
    socket.on("poll_votes", onPollVotes);
    socket.on("poll_summary", onPollSummary);
    socket.on("spell_progress", onSpellProgress);
    socket.on("appliance_progress", onApplianceProgress);
    socket.on("ask_received", onAskReceived);
    socket.on("tutor_answer", onTutorAnswer);
    socket.on("tutor_declined", onTutorDeclined);
    socket.on("openanswer_update", onSpeakUpdate);
    // A picked student has stopped recording and the recording is on its way: say so on the big screen, so the
    // few seconds before their words arrive do not look like nothing is happening.
    socket.on("openanswer_sending", (data) => {
      const run = state.quiz;
      if (run?.speak && run.target && String(run.target.playerId) === String(data?.playerId)) run.sending = true;
    });
    socket.on("openanswer_closed", onSpeakClosed);
    socket.on("openanswer_highlights", onHighlights);
    socket.on("result_cheer", onCheer);
    socket.on("group_sync", (data) => state.sync?.take(data));
    socket.io?.on?.("reconnect", () => emit("host_session", hostSessionData()).then(() => joinGroup()).catch(() => {}));

    return new Promise((resolve, reject) => {
      socket.once("connect", () => {
        emit("host_session", hostSessionData())
          .then((res) => {
            renderParticipants(res.participants || []);
            resolve();
          })
          .catch(reject);
      });
      socket.once("connect_error", () => reject(new Error(acT("Could not connect to the class server."))));
      socket.connect(roomId);
    });
  }

  function renderParticipants(list) {
    state.participants = list;
    const online = list.filter((p) => p.online !== false);
    el("joined-count").textContent = String(online.length);
    const onlineEl = el("roomcard-online-count"); // the top-right card shows how many are in, all class long
    if (onlineEl.textContent !== String(online.length)) {
      onlineEl.textContent = String(online.length);
      onlineEl.classList.remove("pop");
      void onlineEl.offsetWidth;
      onlineEl.classList.add("pop");
    }
    el("joined-names").textContent = online.map((p) => p.displayName || p.name).join(", ") || acT("nobody yet");
    renderLobbyPlayers(online);
    noteClassSize();
  }

  // Someone left (or joined). A poll, spelling race or play-along that was waiting
  // on them can end once everyone still here is done. The answer strip for a
  // quiz is updated by the room's answer_count, which no longer counts leavers.
  function noteClassSize() {
    const run = state.quiz;
    if (!run || run.closing) return;
    const online = onlineCount();
    if (!online) return;
    if (run.poll && (run.voters || 0) >= online) setTimeout(() => closePoll(run.cue), POLL_ALL_IN_MS);
    if (run.spell && run.progress && run.progress.finished >= online && !run.allInTimer) {
      run.allInTimer = setTimeout(() => closeSpell(run.cue), SPELL_ALL_IN_MS);
    }
    if (run.appliance && run.progress && run.progress.finished >= online && !run.allInTimer) {
      run.allInTimer = setTimeout(() => closeAppliance(run.cue), APPLIANCE_ALL_IN_MS);
    }
  }

  // The waiting room's class, like the host's: everyone on the class list, those who are in first and in
  // colour, then the rest; a ding, a pop and a line at the foot for each new arrival.
  const lobbySeen = new Set();
  let lobbyPrimed = false;
  let lobbyLineTimer = 0;
  function renderLobbyPlayers(online) {
    const people = online.map((p) => ({ id: String(p.userId ?? p.id ?? p.displayName ?? p.name), name: p.displayName || p.name || "?" }));
    const fresh = people.filter((p) => !lobbySeen.has(p.id));
    fresh.forEach((p) => lobbySeen.add(p.id));
    if (fresh.length && lobbyPrimed && !el("setup").hidden) {
      playLobbySound("/assets/soundeffect/login_success.mp3", 0.5);
      const line = el("scene-line");
      line.textContent = acT(fresh.length > 1 ? "{name} and {n} more joined" : "{name} joined", { name: fresh[0].name, n: fresh.length - 1 });
      line.hidden = true;
      void line.offsetWidth; // restart its entrance
      line.hidden = false;
      clearTimeout(lobbyLineTimer);
      lobbyLineTimer = setTimeout(() => (line.hidden = true), 5000);
    }
    lobbyPrimed = true;

    const rows = Lobby.lobbyRows(state.classItem?.studentList, people);
    const count = el("scene-count");
    if (count.textContent !== String(people.length)) {
      count.textContent = String(people.length);
      count.classList.remove("pop");
      void count.offsetWidth; // restart the pop
      count.classList.add("pop");
    }
    el("scene-total").textContent = rows.length > people.length ? `/ ${rows.length}` : "";
    el("scene-wait").hidden = rows.length > 0;
    const grid = el("scene-players");
    grid.dataset.size = rows.length <= 6 ? "s" : rows.length <= 12 ? "m" : "l";
    grid.innerHTML = rows
      .map((row) => `<li class="lw-student${row.joined ? "" : " is-away"}${fresh.some((p) => p.id === row.id) ? " pop" : ""}"><span class="lw-avatar" style="--hue:${Lobby.hue(row.name)}" aria-hidden="true">${escapeText(Lobby.initials(row.name))}</span><span class="lw-name">${escapeText(row.name)}</span></li>`)
      .join("");
    if (fresh.length) grid.scrollTop = 0; // the ones who are in come first
  }

  // Short sounds in the waiting room. The browser may refuse until someone has clicked the page; then it is silent.
  function playLobbySound(src, volume) {
    try {
      const audio = new Audio(src);
      audio.volume = volume;
      audio.play().catch(() => {});
    } catch {
      /* no sound */
    }
  }

  // The students' join page takes the lesson's look (for example big type for older learners).
  // The teacher can override it on the setup page (kept on this device); "standard" is no theme.
  const LOOK_KEY = "lango_autoclass_look";
  // [value, name, the drawing of it]. "" follows the lesson, so its drawing is the lesson's own look.
  const LOOKS = [
    ["", acT("Same as the lesson"), ""],
    ["standard", acT("Night sky"), "night"],
    ["mist", acT("Light blue"), "mist"],
    ["elderly", acT("Elderly (big type)"), "elderly"],
  ];
  let lookChoice = "";
  function chosenTheme() {
    const look = lookChoice;
    if (look === "standard") return "";
    // A lesson for adult learners has its own look on the phones (rn core phonesTheme).
    if (!look && LESSON === "ielts-adults-01") return "workplace";
    const theme = look || state.lesson?.theme || "";
    return theme === "paper-collage" ? "mist" : theme;
  }

  // ---- Background: a colour or a blurred photo behind the lesson, changed any time. Only when the
  // lesson has a see-through video (cues.videoAlpha) and the browser plays it; otherwise the
  // lesson's own light-blue background stays. A photo is blurred and washed out so it never
  // competes with the lesson. ----

  const BG_KEY = "lango_autoclass_bg";
  const BACKGROUNDS = [
    [acT("Light blue (default)"), ""],
    [acT("Cream"), "color:#fff3df"],
    [acT("Mint"), "color:#e1f6ec"],
    [acT("Rose"), "color:#ffe6f0"],
    [acT("Lavender"), "color:#eee8ff"],
    [acT("Sunny yellow"), "color:#fff4c2"],
    [acT("Photo: classroom (blurred)"), "photo:/assets/waiting/bg.jpg"],
    [acT("Photo: meadow and sky (blurred)"), "photo:/assets/class/bg.jpg"],
    [acT("Your own photo…"), "custom"],
  ];

  // Chrome, Edge and Firefox play a WebM with a see-through background; Safari does not.
  function playsSeeThrough() {
    const ua = navigator.userAgent;
    return !(/safari/i.test(ua) && !/chrome|chromium|crios|edg|android/i.test(ua));
  }

  let customPhotoUrl = "";

  function applyBackground(value) {
    const layer = el("bg-layer");
    layer.style.removeProperty("--bg-photo");
    layer.style.removeProperty("--bg-wash");
    layer.style.background = "";
    if (value.startsWith("color:")) {
      layer.style.background = value.slice(6);
    } else if (value.startsWith("photo:") || (value === "custom" && customPhotoUrl)) {
      layer.style.setProperty("--bg-photo", `url("${value === "custom" ? customPhotoUrl : value.slice(6)}")`);
      layer.style.setProperty("--bg-wash", "0.3");
      layer.style.background = "#eaf1ff";
    }
  }

  let bgChoice = "";
  function showBackgroundChoice() {
    el("bg-live").value = bgChoice;
    for (const input of el("bg-options").querySelectorAll("input")) input.checked = input.value === bgChoice;
    el("bg-name").textContent = (BACKGROUNDS.find(([, value]) => value === bgChoice)?.[0] || "").replace(/…$/, "");
    el("bg-blur-row").hidden = !bgChoice.startsWith("photo:") && bgChoice !== "custom";
    showSettingsNow();
  }

  function chooseBackground(value) {
    if (value === "custom" && !customPhotoUrl) {
      showBackgroundChoice(); // stays on the one in use until a photo is picked
      el("bg-file").click();
      return;
    }
    bgChoice = value;
    applyBackground(value);
    // A photo from this computer is not remembered, only the choice of a colour or a built-in photo.
    try {
      if (value !== "custom") localStorage.setItem(BG_KEY, value);
    } catch {
      /* private mode */
    }
    showBackgroundChoice();
  }

  // How blurred a photo is (0 to 24 px), changed any time; the default shows the photo fairly clearly.
  const BLUR_KEY = "lango_autoclass_bgblur";
  function setBlur(px, { save = true } = {}) {
    const value = Math.max(0, Math.min(24, Math.round(Number(px)) || 0));
    el("bg-layer").style.setProperty("--bg-blur", `${value}px`);
    for (const id of ["bg-blur", "bg-blur-live"]) el(id).value = String(value);
    if (!save) return;
    try {
      localStorage.setItem(BLUR_KEY, String(value));
    } catch {
      /* private mode */
    }
  }

  function initBackground(alpha) {
    el("frame").classList.toggle("has-alpha", alpha);
    el("bg-step").hidden = !alpha;
    el("bg-live").hidden = !alpha;
    el("bg-blur-live").hidden = !alpha;
    if (!alpha) return;
    let savedBlur = 8;
    try {
      const raw = localStorage.getItem(BLUR_KEY);
      if (raw !== null) savedBlur = Number(raw);
    } catch {
      /* private mode */
    }
    setBlur(savedBlur, { save: false });
    for (const id of ["bg-blur", "bg-blur-live"]) el(id).addEventListener("input", () => setBlur(el(id).value));
    const live = el("bg-live");
    live.innerHTML = BACKGROUNDS.map(([label, value]) => `<option value="${value}">${label}</option>`).join("");
    live.addEventListener("change", () => chooseBackground(live.value));
    const swatches = el("bg-options");
    swatches.innerHTML = BACKGROUNDS.map(([label, value]) => {
      const paint = value.startsWith("color:") ? `background:${value.slice(6)}` : value.startsWith("photo:") ? `background-image:url(${value.slice(6)})` : "";
      return `<label class="su-swatch${value === "custom" ? " is-own" : ""}" title="${label}"><input type="radio" name="bg" value="${value}" aria-label="${label}" /><i style="${paint}"></i></label>`;
    }).join("");
    swatches.addEventListener("change", (event) => chooseBackground(event.target.value));
    // Picking your own photo again opens the file window again.
    swatches.addEventListener("click", (event) => {
      if (event.target.value === "custom" && bgChoice === "custom") el("bg-file").click();
    });
    el("bg-file").addEventListener("change", () => {
      const file = el("bg-file").files?.[0];
      if (!file) return;
      if (customPhotoUrl) URL.revokeObjectURL(customPhotoUrl);
      customPhotoUrl = URL.createObjectURL(file);
      swatches.querySelector(".is-own i").style.backgroundImage = `url("${customPhotoUrl}")`;
      chooseBackground("custom");
    });
    let saved = "";
    try {
      saved = localStorage.getItem(BG_KEY) || "";
    } catch {
      /* private mode */
    }
    chooseBackground(BACKGROUNDS.some(([, value]) => value === saved) && saved !== "custom" ? saved : "");
  }

  // The phones speak the page's language (autoclass-i18n.js: the teacher's, else Cantonese), so the
  // big screen and the students' join page never end up in two languages.
  // The phones' language. A public lesson's phones follow the lesson (Japanese for the Japanese + English one).
  function hostUiLocale() {
    // The demo page's booths (?whatsapp=1): the phones, and so each student's report, are always in
    // Cantonese Chinese, whatever language the booth computer was last set to. Lango IELTS is all in English.
    if (params.get("whatsapp") === "1") return LESSON === "ielts-adults-01" ? "en" : "yue";
    return PUBLIC?.phoneLocale || window.acLocale || "yue";
  }

  // The outro's recap rows as { emoji, label, text }: what this lesson taught, in the words on its last card.
  function lessonSummary() {
    const rows = state.livePayload?.script?.outro?.rows || [];
    const plain = (v) => String(v ?? "").replace(/<\/?(zh|yue|en)>|⏸/g, "").trim();
    return rows.slice(0, 8).map((r) => ({
      emoji: /^(https?:|\/|scene:)/.test(String(r?.[0] || "")) ? "" : plain(r?.[0]),
      label: plain(r?.[1]),
      text: [plain(r?.[2]), plain(r?.[3])].filter(Boolean).join(" "),
    })).filter((row) => row.label || row.text);
  }

  // The language the lesson teaches: the one most of its "say it with me" scenes use (a Cantonese lesson
  // can teach English), else Tommy's voice. The report's last tip follows it (rn/.../report/pdf.ts).
  function lessonLanguage() {
    const script = state.livePayload?.script;
    const code = (v) => String(v || "").toLowerCase().match(/^[a-z]{2,3}/)?.[0] || "";
    const counts = {};
    for (const s of script?.scenes || []) if (s?.kind === "speak") counts[code(s.language || "en")] = (counts[code(s.language || "en")] || 0) + 1;
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
    return top || code(script?.voice?.language);
  }

  function hostSessionData() {
    const data = { uiLocale: hostUiLocale(), theme: chosenTheme(), signUp: state.lesson?.signUpUrl || "" };
    // Its practice in the Lango app: a button on the phones from the practice page on, and at the end of the class.
    const practice = state.lesson?.practice;
    data.practice = practice ? { url: practice.url, title: practice.title, note: practice.note, open: !!state.practiceOpen } : null;
    if (state.hostKey) data.hostKey = state.hostKey;
    // The lesson's name and recap card go into each student's report at the end (worker/room-report.js summaryFrames).
    data.lessonTitle = state.lesson?.title || "";
    data.lessonSummary = lessonSummary();
    data.lessonLanguage = lessonLanguage();
    // ?whatsapp=1 (the demo page): at the end each phone may have its report sent by WhatsApp.
    if (params.get("whatsapp") === "1") data.whatsAppReport = true;
    return data;
  }

  // Each look is a small drawing of the phone (autoclass-setup.css .su-phone).
  const PHONE = "<b></b><u></u><u></u><u></u>";
  function initLookChoice() {
    try {
      const saved = localStorage.getItem(LOOK_KEY);
      if (saved != null && LOOKS.some(([value]) => value === saved)) lookChoice = saved;
    } catch {
      /* private mode */
    }
    const box = el("look-options");
    box.innerHTML = LOOKS.map(
      ([value, name, drawing]) =>
        `<label class="su-look"><input type="radio" name="look" value="${value}"${value === lookChoice ? " checked" : ""} /><i class="su-phone" data-look="${drawing}" aria-hidden="true">${PHONE}</i><span>${name}</span></label>`
    ).join("");
    box.addEventListener("change", (event) => {
      lookChoice = event.target.value;
      try {
        localStorage.setItem(LOOK_KEY, lookChoice);
      } catch {
        /* private mode */
      }
      showSettingsNow();
      // Once the room is open the phones follow at once.
      if (state.socket) emit("host_session", hostSessionData()).catch(() => {});
    });
  }

  // What is chosen, beside "Settings", so nobody has to open it to check.
  function showSettingsNow() {
    const theme = chosenTheme();
    const drawing = theme === "elderly" ? "elderly" : theme === "mist" ? "mist" : "night";
    el("look-options").querySelector("i").dataset.look = drawing;
    const look = LOOKS.find(([, , d]) => d === drawing)[1];
    el("su-settings-now").textContent = acT("Phones: {look}", { look });
  }

  // ---- Setup ----

  // Where the lesson has got to, in Uncle Tommy's speech bubble: `pct` while it is on its way, null when there
  // is nothing to count.
  function showReady(text, pct = null) {
    el("ready-text").textContent = text;
    el("scene-ready").textContent = text; // and in the waiting room, where Start waits for it
    el("ready-bar").hidden = pct == null;
    if (pct != null) el("ready-bar").firstElementChild.style.width = `${pct}%`;
  }

  // The lesson as a poster: its cover, or a title card made from its opening when it has none. Settles once it
  // is up, or after POSTER_WAIT_MS: the lesson's own files wait for it, or they take the line and the poster
  // stays blank for ten seconds and more.
  const POSTER_WAIT_MS = 3000;
  function showPoster() {
    const script = state.livePayload?.script || {};
    const intro = script.intro || {};
    const poster = el("su-poster");
    const plain = (v) => String(v ?? "").replace(/<\/?(zh|yue|en)>|⏸/g, "").trim();
    let shown;
    const up = new Promise((resolve) => (shown = resolve));
    setTimeout(shown, POSTER_WAIT_MS);
    const lightUp = () => {
      el("su").classList.remove("is-loading");
      shown();
    };
    const titleCard = () => {
      const lines = (intro.title?.length ? intro.title : [state.lesson.title]).map(plain);
      const emojis = (intro.emojis || []).map(String).filter((e) => !e.startsWith("scene:")).slice(0, 5);
      const tile = (e) => `<i>${/^(https?:|\/)/.test(e) ? `<img src="${escapeText(e).replace(/"/g, "&quot;")}" alt="" onerror="this.parentNode.remove()" />` : escapeText(e)}</i>`;
      poster.className = "su-poster is-drawn";
      poster.innerHTML = `<p class="${lines.length > 2 || lines.join("").length > 16 ? "is-long" : ""}">${lines.map((line, i) => `<span${intro.title?.length > 1 && i === intro.hl ? ' class="is-hl"' : ""}>${escapeText(line)}</span>`).join("")}</p>${emojis.length ? `<div>${emojis.map(tile).join("")}</div>` : ""}`;
      lightUp();
    };
    const cover = state.livePayload?.cover;
    if (cover) {
      const img = new Image();
      img.alt = "";
      img.onload = () => {
        poster.className = "su-poster";
        // A picture out of the lesson may be tall or square: shown whole, over a blur of itself.
        if (img.naturalWidth / img.naturalHeight < 1.3) poster.classList.add("is-whole");
        poster.style.setProperty("--cover", `url("${encodeURI(cover)}")`);
        poster.replaceChildren(img);
        el("su-glow").style.backgroundImage = `url("${encodeURI(cover)}")`;
        lightUp();
      };
      img.onerror = titleCard;
      img.fetchPriority = "high";
      img.src = cover;
    } else titleCard();

    el("setup-lesson").textContent = state.lesson.title;
    const sub = plain(intro.sub);
    el("su-sub").textContent = sub;
    el("su-sub").hidden = !sub;

    const cues = state.lesson.cues;
    const count = (kind) => cues.filter((cue) => cue[kind]).length;
    const [polls, speaks, spells, asks] = [count("poll"), count("speak"), count("spell"), count("ask")];
    const facts = [
      [cues.length - polls - speaks - spells - asks, "{n} question", "{n} questions"],
      [asks, "{n} chat", "{n} chats"],
      [speaks, "{n} speaking", "{n} speaking"],
      [spells, "{n} spelling race", "{n} spelling races"],
      [polls, "{n} poll", "{n} polls"],
    ].filter(([n]) => n > 0);
    el("su-facts").innerHTML = facts.map(([n, one, many]) => `<li>${escapeText(acT(n === 1 ? one : many)).replace("{n}", `<b>${n}</b>`)}</li>`).join("");
    el("su-facts").hidden = !facts.length;
    return up;
  }

  function notifyLiveDone(val) {
    const fn = state.liveDone;
    state.liveDone = null;
    fn?.(val);
  }

  // A lesson families pay for is shut to a visitor (401): it is asked for again as the signed-in teacher.
  async function fetchLesson(url) {
    const res = await fetch(url, { cache: "no-store" });
    const login = res.status === 401 && loadHostLogin();
    return login ? fetch(url, { cache: "no-store", headers: { Authorization: `Bearer ${login.token}`, "X-Teacher-Id": String(login.user.id) } }) : res;
  }

  async function init() {
    initLookChoice();
    try {
      let useLive = LIVE_PARAM && Boolean(window.LangoAutoclassLive);
      let res = await fetchLesson(useLive ? LIVE_URL : CUES_URL);
      if (!useLive && res.status === 404 && window.LangoAutoclassLive) {
        const liveRes = await fetchLesson(LIVE_URL);
        if (liveRes.ok) {
          useLive = true;
          res = liveRes;
        }
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((res.status !== 404 && data.message) || acT('No lesson "{id}".', { id: LESSON }));
      }
      if (useLive) {
        state.liveMode = true;
        state.livePayload = await res.json();
        useLessonAudio(state.livePayload?.script?.audio);
        state.lesson = window.LangoAutoclassLive.buildSyntheticLesson(state.livePayload);
        video.hidden = true;
      } else {
        state.lesson = await res.json();
      }
      const paper = state.liveMode && state.lesson.visualStyle === "paper-collage";
      el("stage").classList.toggle("theme-paper-collage", paper);
      el("stage").classList.toggle("paper-layout-trial", paper && LESSON === "pocket-money-smart-spending");
      const poster = state.liveMode && state.lesson.visualStyle === "poster-vector";
      el("stage").classList.toggle("theme-poster-vector", poster);
      // The styles made from the kit (autoclass-visual-styles.css): one class for the style, one for the kit.
      const styles = window.LangoVisualStyles;
      const kit = state.liveMode && styles?.kit.includes(state.lesson.visualStyle) ? state.lesson.visualStyle : "";
      for (const id of styles?.kit || []) el("stage").classList.toggle(`theme-${id}`, id === kit);
      el("stage").classList.toggle("vs-kit", Boolean(kit));
      el("stage").classList.toggle("steam-machine-course", kit === "colorfigures" && /^machine-lab-[1-4]-/.test(LESSON));
      el("stage").classList.toggle("poster-vector-little-gita", poster && LESSON === "little-gita-1-courage-to-try");
      if (state.liveMode && state.lesson.presenter === "vivana") {
        el("stage").classList.add("has-vivana");
        for (const id of ["poll-tommy", "result-tommy", "tutor-tommy"]) {
          const video = el(id);
          const avatar = window.LangoAutoclassLive.createVivanaAvatar();
          avatar.classList.add(video.className);
          video.after(avatar);
        }
        const sprite = el("final").querySelector(".host-leaderboard__tommy-img");
        const avatar = window.LangoAutoclassLive.createVivanaAvatar();
        avatar.classList.add("vivana-final");
        sprite.after(avatar);
      }
      if (state.liveMode && state.lesson.presenter === "vivana") {
        const avatar = window.LangoAutoclassLive.createVivanaAvatar();
        avatar.classList.add("su-vivana");
        el("su-tommy").replaceWith(avatar);
        el("scene-tommy").replaceWith(window.LangoAutoclassLive.createVivanaAvatar());
      }
      const posterUp = showPoster();
      showSettingsNow();
      if (state.liveMode) {
        initBackground(true);
        void preloadLiveLesson(AUTOSTART ? null : posterUp); // Start waits only for the lead; the rest loads in the background
      } else {
        const seeThrough = Boolean(state.lesson.videoAlpha) && playsSeeThrough();
        initBackground(seeThrough);
        void loadVideo(seeThrough ? state.lesson.videoAlpha : state.lesson.video);
      }
    } catch (err) {
      el("su").classList.add("is-broken");
      el("other-lesson").hidden = false;
      showReady(acT("This lesson cannot open"));
      showError(err.message);
      return;
    }

    if (PUBLIC) {
      // No login and no class: Open room opens a room of the page's own.
      el("class-pick").hidden = true;
      el("group-step").hidden = true;
      el("class-step").hidden = false;
      if (AUTOSTART) void autoStart();
      else offerResume();
      return;
    }
    const login = loadHostLogin();
    if (!login) {
      el("signin-needed").hidden = false;
      return;
    }
    state.token = login.token;
    state.user = login.user;

    try {
      state.classes = extractClassList(await api("/api/lango/classList"));
    } catch (err) {
      showError(acT("Could not load classes: {error}", { error: err.message }));
      return;
    }
    if (!state.classes.length) {
      showError(acT("This account has no classes."));
      return;
    }
    const select = el("class-select");
    select.innerHTML = state.classes
      .map((c) => `<option value="${String(c.id).replace(/"/g, "&quot;")}">${escapeText(c.name || c.class_name || c.id)}</option>`)
      .join("");
    el("class-step").hidden = false;
    if (AUTOSTART) void autoStart();
    else offerResume();
  }

  // ---- A refresh keeps the class. The room number, and where the video had got to, are kept in this
  // tab (sessionStorage), so a host who refreshes (or whose browser reloads) is asked whether to go back
  // into the same room instead of being left on the setup page with a class of students stuck on the
  // phones. The room itself lives on the server; the page only has to join it again. ----

  const HOST_KEY = `lango_autoclass_host:${LESSON}${PUBLIC?.byLink ? ":public" : ""}`;
  const HOST_KEEP_MS = 3 * 60 * 60 * 1000;

  function saveHost(extra = {}) {
    if (!state.roomId || state.ended) return;
    try {
      const old = JSON.parse(sessionStorage.getItem(HOST_KEY) || "null") || {};
      sessionStorage.setItem(HOST_KEY, JSON.stringify({ ...old, roomId: state.roomId, hostKey: state.hostKey || old.hostKey || "", classId: state.classItem?.id ?? old.classId, savedAt: Date.now(), ...extra }));
    } catch {
      /* private mode: a refresh then starts a new room, as before */
    }
  }

  function forgetHost() {
    try {
      sessionStorage.removeItem(HOST_KEY);
    } catch {
      /* private mode */
    }
  }

  function savedHost() {
    try {
      const rec = JSON.parse(sessionStorage.getItem(HOST_KEY) || "null");
      return rec?.roomId && Date.now() - Number(rec.savedAt || 0) < HOST_KEEP_MS ? rec : null;
    } catch {
      return null;
    }
  }

  let hostSaveTimer = null;
  function keepSavingHost() {
    clearInterval(hostSaveTimer);
    hostSaveTimer = setInterval(() => saveHost({ running: true, time: video.currentTime || 0 }), 2000);
  }

  // The video time to start again from: just after the last question that was finished. A question that
  // was open when the page went is asked again from its start.
  function resumePoint(time) {
    const cues = state.lesson?.cues || [];
    let done = 0;
    cues.forEach((cue, i) => {
      if (cue.at < time - 1) done = i + 1;
    });
    const last = cues[done - 1];
    return { index: done, at: last ? last.resumeAt ?? last.at : 0 };
  }

  function offerResume() {
    const rec = savedHost();
    if (!rec || el("resume-box")) return;
    const box = document.createElement("div");
    box.id = "resume-box"; // while it shows, the class and Open room wait behind it (autoclass-setup.css)
    box.innerHTML = `<p class="su-lead">${escapeText(acT("This class is still open (room {code}). Carry on with it?", { code: formatRoomCode(rec.roomId) }))}</p>
      <button id="resume-room" type="button" class="su-go">${escapeText(acT("Carry on with this class"))}</button>
      <button id="resume-new" type="button" class="su-plain">${escapeText(acT("Open a new room"))}</button>`;
    el("class-step").prepend(box);
    el("resume-new").addEventListener("click", () => {
      forgetHost();
      box.remove();
    });
    el("resume-room").addEventListener("click", () => void resumeRoom(rec, box));
  }

  async function resumeRoom(rec, box) {
    const button = el("resume-room");
    button.disabled = true;
    showError("");
    try {
      if (!PUBLIC) state.classItem = state.classes.find((c) => String(c.id) === String(rec.classId)) || state.classes.find((c) => String(c.id) === el("class-select").value) || state.classes[0];
      state.roomId = rec.roomId;
      state.hostKey = rec.hostKey || "";
      if (rec.syncCode) {
        el("group-code").value = rec.syncCode;
        el("group-sync").checked = true;
      }
      await connectRoom(state.roomId);
      await emit("set_reactions", { enabled: true }).catch((err) => console.warn("autoclass: reactions", err));
      await syncAsking();
      await joinGroup();
      showRoomInfo();
      box.remove();
      enterWaitingRoom();
      if (!rec.running) {
        startBgm();
        return;
      }
      if (state.sync) {
        // In step, the group knows where the lesson is: this place comes back in at the next part.
        while (!state.videoReady) await new Promise((resolve) => setTimeout(resolve, 200));
        if (state.sync.state?.status === "running") await launchSync();
        return;
      }
      // The class was running: wait for the video, then carry on from the last finished question.
      while (!state.videoReady) await new Promise((resolve) => setTimeout(resolve, 200));
      const point = resumePoint(Number(rec.time) || 0);
      await emit("start_next_exercise", { exercise: WATCH_EXERCISE() });
      el("setup").hidden = true;
      el("stage").hidden = false;
      showRoomCard();
      state.cueIndex = point.index;
      video.currentTime = point.at;
      startBgm();
      preloadTommyMoods();
      keepSavingHost();
      await video.play().catch(() => {});
      requestAnimationFrame(watchForCue);
    } catch (err) {
      // The room is gone (it ended, or timed out): a fresh class has to be opened.
      state.socket?.disconnect();
      state.socket = null;
      state.roomId = "";
      forgetHost();
      box.remove();
      showError(acT("That room has closed. Please open a new one."));
    }
  }

  // ?autostart=1 (the demo page, autoclass-demo.html): no clicks. Picks the class (?class=<name or id>,
  // else the first), opens the room, shows a waiting room (big QR code, PIN, how many have joined,
  // and a countdown) for ?lobby=<seconds>, then starts the class once the video is ready. The Start
  // button skips the wait. If the browser refuses to play with sound, the first click in the page
  // starts the video.
  async function autoStart() {
    const wanted = params.get("class");
    if (wanted) {
      const match = state.classes.find((c) => String(c.id) === wanted || String(c.name || c.class_name) === wanted);
      if (match) el("class-select").value = String(match.id);
    }
    el("setup").classList.add("lobby", "lw-loading"); // only the preview plays until the room is open
    showReel();
    await openRoom();
    if (!state.roomId) {
      el("setup").classList.remove("lobby", "lw-loading"); // show the setup card and its error
      return;
    }

    const deadline = Date.now() + LOBBY_SECONDS * 1000;
    const timer = el("scene-timer");
    const label = el("scene-timer-label");
    for (;;) {
      if (el("setup").hidden) return; // someone pressed Start class
      const left = Math.max(0, deadline - Date.now());
      const secs = Math.ceil(left / 1000);
      label.textContent = left > 0 || state.videoReady ? acT("Countdown starts") : acT("Getting ready…");
      const clock = `${String(Math.floor(secs / 60)).padStart(2, "0")} : ${String(secs % 60).padStart(2, "0")}`;
      if (timer.textContent !== clock) {
        timer.textContent = clock;
        timer.classList.remove("is-urgent");
        void timer.offsetWidth; // a pulse on each of the last ten seconds
        timer.classList.toggle("is-urgent", secs > 0 && secs <= 10);
      }
      if (left <= 0 && state.videoReady) break;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    if (LESSON !== "ielts-adults-01") playLobbySound("/assets/soundeffect/uncletommy_letsgo_1.mp3", 0.9);
    await startClass();
    if (video.paused) {
      document.addEventListener("click", () => video.play().catch(() => {}), { once: true });
    }
  }

  // A live lesson is fetched ahead, so no line or picture waits on the network halfway through. Start waits
  // only for the lead (the first lines Tommy says, the first scenes' pictures and the shared sounds); the rest
  // of Tommy's voice lines are made and every recording, picture and sound downloaded in the background, in the
  // order the class needs them (autoclass-live.js preloadLesson). A failure never blocks Start: the player
  // fetches whatever is missing when it is due.
  async function preloadLiveLesson(after) {
    const start = el("start-class");
    start.disabled = true;
    state.videoReady = false;
    const progress = (pct) => showReady(acT("Getting ready, {pct}%", { pct }), pct);
    progress(0);
    await after;
    try {
      await window.LangoAutoclassLive.preloadLesson({
        lessonId: LESSON,
        payload: state.livePayload,
        // It goes on counting the files that load behind the class; by then the lesson can start.
        onProgress: (done, total) => state.videoReady || progress(Math.min(99, Math.floor((done / Math.max(1, total)) * 100))),
      }).then((result) => {
        result.finished?.then((all) => all.failed && console.warn(`autoclass: ${all.failed} lesson file(s) will load as needed`));
      });
    } catch (err) {
      console.warn("autoclass: preload", err);
    }
    state.videoReady = true;
    start.disabled = false;
    showReady(acT("The lesson is ready!"));
  }

  // Stream the lesson instead of downloading it all first (a 25 MB render took most of a minute on
  // a slow network). R2 serves ranges (worker/uploads.js) and the renders put the moov box first,
  // so the video can seek exactly to each cue. Start is allowed once the browser expects to play
  // through; it keeps buffering ahead with preload="auto", including while the video is paused on
  // a quiz.
  function loadVideo(url) {
    const start = el("start-class");
    start.disabled = true;
    state.videoReady = false;
    const ready = () => {
      if (state.videoReady) return;
      state.videoReady = true;
      start.disabled = false;
      showReady(acT("The lesson is ready!"));
    };
    video.addEventListener("canplaythrough", ready, { once: true });
    video.addEventListener("progress", () => {
      if (state.videoReady || !video.duration || !video.buffered.length) return;
      const loaded = video.buffered.end(video.buffered.length - 1) / video.duration;
      const pct = Math.round(loaded * 100);
      showReady(acT("Getting ready, {pct}%", { pct }), pct);
    });
    video.addEventListener("error", () => showError(acT("Could not load the lesson video ({code}).", { code: video.error?.code ?? "?" })), { once: true });
    video.preload = "auto";
    video.src = url;
  }

  function escapeText(value) {
    const div = document.createElement("div");
    div.textContent = String(value ?? "");
    return div.innerHTML;
  }

  async function openRoom() {
    if (wantsSync() && !syncCodeTyped()) {
      showError(acT("To play in step, type the same four-digit group code at every place."));
      el("su-settings").open = true;
      el("group-code").focus();
      return;
    }
    startBgm(); // still inside the click, so the browser will allow the music
    const button = el("open-room");
    button.disabled = true;
    showError("");
    try {
      if (PUBLIC) {
        const result = await api(PUBLIC_ROOM_URL, { method: "POST", body: { lessonId: LESSON } });
        state.roomId = result.roomId;
        state.hostKey = result.hostKey;
      } else {
        state.classItem = state.classes.find((c) => String(c.id) === el("class-select").value) || state.classes[0];
        const result = await api("/api/session/start", {
          method: "POST",
          body: { class: state.classItem, user: state.user, uiLocale: hostUiLocale() },
        });
        state.roomId = result.roomId || result.sessionId;
      }
      await connectRoom(state.roomId);
      // Turn on the emoji bar on the students' join page for this room.
      await emit("set_reactions", { enabled: true }).catch((err) => console.warn("autoclass: reactions", err));
      await syncAsking();
      await joinGroup(); // never holds the class up: a failure only shows in the chip
      showRoomInfo();
      saveHost({ running: false, syncCode: state.sync ? state.group.code : "" });
      enterWaitingRoom();
      startBgm(); // the room is waiting (the video is paused), so this plays until the class starts
    } catch (err) {
      showError(err.message);
      button.disabled = false;
    }
  }

  // The room's link, PIN and QR code, on the setup card and the room card.
  function showRoomInfo() {
    const joinUrl = studentJoinUrl(location.origin, { roomId: state.roomId, lang: hostUiLocale() });
    el("room-link").href = joinUrl;
    el("room-link").textContent = joinUrl;
    el("room-pin").textContent = state.roomId;
    el("live-pin").textContent = acT("PIN {code}", { code: state.roomId });
    el("room-qr").src = `/api/room-qr.svg?url=${encodeURIComponent(joinUrl)}`;
    el("roomcard-qr").src = el("room-qr").src;
    el("roomcard-code").textContent = formatRoomCode(state.roomId);
    el("class-step").hidden = true;
    el("room-step").hidden = false;
  }

  // The room is open: show the host-style waiting room (code card with QR, who has joined, Start).
  // Started by hand (Open room) it has no countdown; autoStart adds one.
  // How many places are linked, so the host can check before starting.
  function showLobbyLesson() {
    const alone = state.group?.members === 1 && !el("group-code").value;
    const linked = state.group && !alone
      ? acT("Linked {n} places (group {code})", { n: state.group.members, code: state.group.code })
      : state.groupError
        ? acT("Not linked to other places")
        : "";
    const sync = state.sync?.state;
    const inStep = sync
      ? acT("In step: {ready} of {n} places ready (group {code})", { ready: sync.status === "lobby" ? sync.ready : sync.active, n: sync.rooms, code: state.group?.code || "" })
      : "";
    el("scene-lesson").textContent = inStep || linked;
  }

  // The preview of the lesson, playing while the class comes in.
  let reelOn = false;
  function showReel() {
    if (reelOn) return;
    reelOn = true;
    const clips = Lobby.previewClips({ script: state.livePayload?.script, cover: state.livePayload?.cover, title: state.lesson?.title });
    Lobby.startReel(el("scene-reel"), clips, { title: state.lesson?.title || "", label: acT("Coming up today"), pause: acT("Pause"), play: acT("Play") });
  }

  let waitingRoomWired = false;
  function enterWaitingRoom() {
    const setup = el("setup");
    setup.classList.add("lobby");
    setup.classList.remove("lw-loading");
    setup.classList.toggle("untimed", !AUTOSTART);
    el("scene-class").textContent = state.classItem ? state.classItem.name || state.classItem.class_name || "" : "";
    el("scene-pin").textContent = formatRoomCode(state.roomId);
    el("scene-qr").src = el("room-qr").src;
    el("scene-url").textContent = el("room-link").href.replace(/^https?:\/\//, "").replace(/\?.*$/, "");
    showLobbyLesson();
    const start = el("scene-start");
    start.textContent = AUTOSTART ? acT("Start now") : acT("Start class");
    if (waitingRoomWired) return;
    waitingRoomWired = true;
    showReel();
    const zoom = el("scene-zoom");
    el("scene-ticket").addEventListener("click", () => {
      zoom.querySelector("img").src = el("scene-qr").src;
      zoom.querySelector("b").textContent = el("scene-pin").textContent;
      zoom.showModal();
    });
    zoom.addEventListener("click", () => zoom.close());
    start.addEventListener("click", () => el("start-class").click());
    // The Start button follows the lesson video: not before it can play through.
    const sync = setInterval(() => {
      if (setup.hidden) return clearInterval(sync);
      start.disabled = !state.videoReady;
      if (state.sync) {
        start.textContent = syncStartLabel();
        if (!state.sync.leads && state.sync.state?.status !== "running") start.disabled = true;
      }
    }, 250);
  }

  // ---- Running the class ----

  const WATCH_EXERCISE = () => ({
    id: `autoclass-watch-${LESSON}`,
    type: "video",
    title: state.lesson?.title || acT("Watch the big screen"),
    items: [],
  });

  // ---- Background music: soft music so the room is never silent. A rendered lesson already has
  // its soundtrack in the video, so this track stays quiet while that video plays. A live lesson
  // has only Tommy's voice, so the music keeps going and ducks under him, and it goes quiet for a
  // song or clip. It is also lower while he talks on a results page or answers a question. The
  // level and mute come from the host's sound settings on this device, and the Music button mutes it. ----

  const BGM_LOBBY_TRACKS = [
    { src: "/assets/bgm/BGM_1.mp3", trim: 1 },
    { src: "/assets/bgm/BGM_2.mp3", trim: 0.68 }, // mastered hotter than BGM_1
  ];
  const BGM_MOODS = {
    lobby: BGM_LOBBY_TRACKS[Math.floor(Math.random() * BGM_LOBBY_TRACKS.length)],
    warm: { src: "/assets/bgm/warmth-in-the-morning.mp3", trim: 0.92 },
    playful: { src: "/assets/bgm/sneaky-mouse-chase.mp3", trim: 0.9 },
    energy: { src: "/assets/bgm/full-throttle.mp3", trim: 0.85 },
    boss: { src: "/assets/bgm/turbo-overdrive.mp3", trim: 0.85 },
    stand: { src: "/assets/bgm/final-stand.mp3", trim: 0.85 },
  };
  const BGM_DEFAULT_VOLUME = 0.48; // lively music between lines and while waiting
  const BGM_TALK_VOLUME = 0.24; // warm, clearly audible background bed underneath Uncle Tommy's voice
  const BGM_SOFT_VOLUME = 0.15; // a scene marked "silent": a quiet bed, clear of his voice and the phones' microphones
  const BGM_MUTE_KEY = "lango_autoclass_bgm_muted";
  const BGM_HOLD_MS = 1400; // how long it stays ducked after he stops
  const bgm = { mood: "lobby", audio: null, trim: BGM_MOODS.lobby.trim, soft: false, level: 0, pool: {}, fading: [], timer: null, muted: false, talkUntil: 0, unlock: null };

  // A lesson can bring its own tracks (`script.audio.bgm`, files in the shared media folder). Their names can
  // never be a built-in mood, except "lobby", which replaces the waiting-room track. A scene can also say
  // "silent": the track it would have without that word, kept low, so the room is never left bare. A
  // track that fails to load falls back to the warm morning one.
  function useLessonAudio(audio) {
    for (const [name, track] of Object.entries(audio?.bgm || {})) {
      if (!track?.src || ["warm", "playful", "energy", "boss", "stand", "silent"].includes(name)) continue;
      BGM_MOODS[name] = { src: track.src, trim: Number(track.trim) || 0.85, custom: true };
      delete bgm.pool[name];
    }
  }

  function bgmTrackFailed(key) {
    if (!BGM_MOODS[key]?.custom) return;
    console.warn(`autoclass: BGM track "${key}" did not load; using the warm track`);
    BGM_MOODS[key] = { ...BGM_MOODS.warm };
    delete bgm.pool[key];
    if (bgm.mood === key) {
      bgm.mood = "";
      setBgmMood(key, bgm.soft);
    }
  }

  function bgmAudioFor(mood) {
    const key = BGM_MOODS[mood] ? mood : "warm";
    if (!bgm.pool[key]) {
      const a = new Audio(BGM_MOODS[key].src);
      a.loop = true;
      a.preload = "auto";
      if (BGM_MOODS[key].custom) a.addEventListener("error", () => bgmTrackFailed(key), { once: true });
      bgm.pool[key] = a;
    }
    return bgm.pool[key];
  }

  function setBgmMood(nextMood, soft = false) {
    bgm.soft = soft;
    const key = BGM_MOODS[nextMood] ? nextMood : "warm";
    if (bgm.mood === key && bgm.audio) return;
    if (bgm.audio && !bgm.fading.some((f) => f.audio === bgm.audio)) {
      bgm.fading.push({ audio: bgm.audio, level: bgm.level });
    }
    bgm.mood = key;
    bgm.trim = BGM_MOODS[key].trim;
    const incoming = bgmAudioFor(key);
    const reuseIdx = bgm.fading.findIndex((f) => f.audio === incoming);
    if (reuseIdx >= 0) {
      bgm.level = bgm.fading[reuseIdx].level;
      bgm.fading.splice(reuseIdx, 1);
    } else {
      bgm.level = 0;
    }
    bgm.audio = incoming;
    bgm.audio.volume = Math.max(0, Math.min(1, bgm.level));
    if (bgm.timer && !bgm.muted && bgmTarget() > 0 && bgm.audio.paused) {
      bgm.audio.play().catch(() => {});
    }
  }

  function hostSoundPrefs() {
    for (const key of PREF_KEYS) {
      try {
        const data = JSON.parse(localStorage.getItem(key) || "null");
        if (data) return data;
      } catch {
        /* ignore */
      }
    }
    return {};
  }

  function bgmTarget() {
    // Autoclass has its own Music button (`bgm.muted`), so stale mute flags from host.html never
    // silently kill the music while the button still reads "🎵 Music".
    if (state.ended || bgm.muted) return 0;
    if (state.liveMode) {
      const hold = state.livePlayer?.audioHold?.();
      if (hold === "silence") return 0;
      if (hold === "duck") bgm.talkUntil = Date.now() + BGM_HOLD_MS;
    } else if (!video.paused && !state.quiz) {
      return 0;
    }
    // Tommy's voice always wins: music stays as a warm background bed while he talks on a results
    // page, answers a question, reads a poll out, or teaches live, then gently swells afterwards.
    const voice = state.quiz?.audio && !state.quiz.audio.paused && !state.quiz.audio.ended;
    if (tutorBusy || resultBusy || voice) bgm.talkUntil = Date.now() + BGM_HOLD_MS;
    const talking = Date.now() < bgm.talkUntil;
    const level = bgm.soft ? BGM_SOFT_VOLUME : talking ? BGM_TALK_VOLUME : BGM_DEFAULT_VOLUME;
    return level * bgm.trim;
  }

  function bgmTick() {
    // Smoothly fade out any previous mood tracks during a scene crossfade (~0.8-1s).
    for (let i = bgm.fading.length - 1; i >= 0; i--) {
      const f = bgm.fading[i];
      f.level = Math.max(0, f.level - (bgm.muted ? 0.12 : 0.045));
      f.audio.volume = Math.max(0, Math.min(1, f.level));
      if (f.level <= 0.002) {
        if (!f.audio.paused) f.audio.pause();
        bgm.fading.splice(i, 1);
      }
    }
    const audio = bgm.audio;
    if (!audio) return;
    const target = bgmTarget();
    // A gentle fade: about a second from silence to full.
    // down quickly when he starts (a voice must never fight the music), up slowly afterwards
    bgm.level += Math.max(-0.08, Math.min(0.03, target - bgm.level));
    audio.volume = Math.max(0, Math.min(1, bgm.level));
    if (bgm.level < 0.002 && target === 0) {
      if (!audio.paused) audio.pause();
    } else if (audio.paused) {
      audio.play().catch(() => {});
    }
    if (state.ended && bgm.level < 0.002 && !bgm.fading.length) stopBgm();
  }

  function startBgm() {
    unlockSfx();
    if (bgm.audio && bgm.timer) {
      // A click may be the first moment the browser allows sound. Calling play() here, before any
      // await, is what starts the music; the later ticks are not a click, so they cannot.
      if (bgm.audio.paused && !bgm.muted) bgm.audio.play().catch(() => {});
      return;
    }
    try {
      bgm.muted = localStorage.getItem(BGM_MUTE_KEY) === "1";
    } catch {
      bgm.muted = false;
    }
    const key = BGM_MOODS[bgm.mood] ? bgm.mood : "warm";
    bgm.mood = key;
    bgm.trim = BGM_MOODS[key].trim;
    bgm.audio = bgmAudioFor(key);
    const initial = bgmTarget();
    bgm.level = initial;
    bgm.audio.volume = Math.max(0, Math.min(1, initial));
    // Start synchronously inside the user click gesture so browser autoplay policy allows it.
    if (!bgm.muted && initial > 0) bgm.audio.play().catch((err) => console.warn("autoclass: bgm play", err));
    bgm.unlock = () => {
      if (bgm.audio && bgm.audio.paused && bgmTarget() > 0) bgm.audio.play().catch(() => {});
    };
    window.addEventListener("pointerdown", bgm.unlock, { passive: true });
    window.addEventListener("keydown", bgm.unlock, { passive: true });
    bgm.timer = setInterval(bgmTick, 100);
    renderMusicButton();
  }

  function stopBgm() {
    clearInterval(bgm.timer);
    bgm.timer = null;
    if (bgm.unlock) {
      window.removeEventListener("pointerdown", bgm.unlock);
      window.removeEventListener("keydown", bgm.unlock);
      bgm.unlock = null;
    }
    for (const f of bgm.fading) f.audio.pause();
    bgm.fading = [];
    bgm.audio?.pause();
    bgm.audio = null;
  }

  function renderMusicButton() {
    const label = bgm.muted ? acT("🔇 Music off") : acT("🎵 Music");
    el("btn-music").textContent = label;
    el("lobby-music").textContent = label;
    el("scene-music").textContent = label;
  }

  function toggleMusic() {
    bgm.muted = !bgm.muted;
    try {
      localStorage.setItem(BGM_MUTE_KEY, bgm.muted ? "1" : "0");
    } catch {
      /* private mode */
    }
    if (!bgm.muted) startBgm();
    renderMusicButton();
  }

  async function startClass() {
    if (wantsSync() && !state.sync) {
      // Not linked yet: one more try. If it fails, the class goes on by itself.
      el("start-class").disabled = true;
      await joinGroup();
      el("start-class").disabled = false;
    }
    if (state.sync) return startInStep();
    return runClass();
  }

  async function runClass() {
    startBgm(); // still inside the click; the room call below is awaited
    el("start-class").disabled = true;
    showError("");
    try {
      await emit("start_next_exercise", { exercise: WATCH_EXERCISE() });
    } catch (err) {
      showError(err.message);
      el("start-class").disabled = false;
      return;
    }
    el("setup").hidden = true;
    el("stage").hidden = false;
    showRoomCard();
    state.cueIndex = 0;
    startBgm();
    preloadTommyMoods();
    saveHost({ running: true, time: 0 });
    keepSavingHost();
    if (state.liveMode && window.LangoAutoclassLive) {
      state.livePlayer = window.LangoAutoclassLive.createLivePlayer({
        stageEl: el("live-stage"),
        lessonId: LESSON,
        payload: state.livePayload,
        hooks: {
          ...(state.sync ? { onGate: syncGate, onSkipCue: () => (state.cueIndex += 1) } : {}),
          onPlayState: (playing) => {
            el("btn-pause").textContent = playing ? acT("Pause") : acT("Play");
          },
          onMood: (mood, soft) => setBgmMood(mood, soft),
          onPreviewQuiz: (cue) => {
            if (isMcCue(cue)) startPreview(cue);
          },
          onRunQuiz: (cue) =>
            new Promise((resolve) => {
              state.liveDone = resolve;
              void runCue(cue);
            }),
          onRunPoll: (cue) =>
            new Promise((resolve) => {
              state.liveDone = resolve;
              runPoll(cue);
            }),
          onRunAsk: (cue) =>
            new Promise((resolve) => {
              state.liveDone = resolve;
              void runSpeak(cue);
            }),
          onRunSpeak: (cue, opts) =>
            new Promise((resolve) => {
              state.liveDone = resolve;
              void runSpeak(cue, opts);
            }),
          // A free-flow role-play turn: the room has a model write the character's answer and voices it (worker/room-roleplay.js).
          onRoleplayReply: async (payload) => {
            const got = await emit("roleplay_reply", payload);
            const url = audioSource("", got.audioContent);
            return got.reply && url ? { reply: got.reply, url } : null;
          },
          // A character line that is already written (the wait line, the scripted fallback), in that character's voice.
          onCharacterVoice: async (payload) => {
            const got = await emit("roleplay_voice", payload);
            return audioSource("", got.audioContent);
          },
          onRunSpell: (cue) =>
            new Promise((resolve) => {
              state.liveDone = resolve;
              void runSpell(cue);
            }),
          onRunAppliance: (cue, frame) =>
            new Promise((resolve) => {
              state.liveDone = resolve;
              void runAppliance(cue, frame);
            }),
          onShowResult: () => {
            if (!state.pendingResult) return Promise.resolve();
            return new Promise((resolve) => {
              state.liveDone = resolve;
              void runResult();
            });
          },
          // Every answer that is ready is played, one after another, not just the first.
          onTutorCheck: async () => {
            while (answerWaiting()) {
              await new Promise((resolve) => {
                state.liveDone = resolve;
                void runTutor();
              });
              // The card is still fading out, and holds the next one until it has gone.
              while (tutorBusy && !state.ended) await new Promise((resolve) => setTimeout(resolve, 100));
            }
          },
          // A Q&A scene opens and closes the hand button on the phones; qaStatus tells it when to stop waiting.
          onQa: (open) => {
            if (Boolean(open) !== state.qaOpen) state.qaBase = state.answered;
            // The room counts questions too (12 until asking is turned on again): Q&A time starts it over.
            if (open) state.asking = false;
            state.qaOpen = Boolean(open);
            state.qaUp = false;
            void syncAsking();
          },
          // Its time is up: no new questions while the last ones are answered.
          onQaUp: () => {
            if (!state.qaOpen || !state.hands.size) return;
            state.qaUp = true;
            void syncAsking();
          },
          qaStatus: () => {
            const tutor = tutorConfig();
            return {
              idle: !tutorBusy && !answerReady() && !state.hands.size,
              full: !tutor || askedSoFar(tutor) >= allowance(tutor),
              newsAt: state.askNews,
            };
          },
          onPractice: () => {
            state.practiceOpen = true;
            emit("host_session", hostSessionData()).catch(() => {});
          },
          onEnded: () => onVideoEnded(),
          // The demo page's classes end with Tommy pointing to the WhatsApp report on the phones.
          reportCall: params.get("whatsapp") === "1",
        },
      });
      void state.livePlayer.start(state.lesson.cues);
      return;
    }
    video.currentTime = 0;
    await video.play().catch(() => {});
    requestAnimationFrame(watchForCue);
  }

  // timeupdate fires only ~4 times a second; a frame loop stops within one frame of the cue.
  function watchForCue() {
    if (state.ended) return;
    const cue = state.lesson.cues[state.cueIndex];
    // A question's results come before whatever cue follows it, even if this loop was slow to notice
    // (a window in the background runs it only about once a second).
    if (cue && !state.quiz && !state.preview && !video.paused && isMcCue(cue) && cue.previewAt != null
      && video.currentTime >= cue.previewAt && video.currentTime < cue.at) {
      startPreview(cue);
    }
    if (resultDue()) {
      void runResult();
    } else if (cue && !state.quiz && !video.paused && video.currentTime >= cue.at) {
      video.pause();
      video.currentTime = cue.at;
      // Tommy has just finished asking: a student's question can be answered first, then the question
      // opens. Not when the phones already have this question (view only): their clock is running.
      if (answerWaiting() && !state.preview) void runTutor();
      else void runCue(cue);
    } else {
      const quietAt = takeBreak();
      if (quietAt !== null) void runTutor();
    }
    if (!tutorBusy && !el("tutor").hidden) hideTutor(); // the card can never be left on screen
    if (!resultBusy && !el("result").hidden) hideResult(); // nor the results page
    requestAnimationFrame(watchForCue);
  }

  const isMcCue = (cue) => !cue.poll && !cue.spell && !cue.appliance && !cue.speak && !cue.ask && cue.exercise?.type === "mcquiz";

  async function runCue(cue) {
    if (cue.poll) return runPoll(cue);
    if (cue.spell) return runSpell(cue);
    if (cue.appliance) return runAppliance(cue, document.querySelector(".ls-figure"));
    if (cue.speak || cue.ask) return runSpeak(cue);
    const quiz = mcQuizPayloadFromExercise(cue.exercise);
    const pre = state.preview?.cue === cue && !state.preview.failed ? state.preview : null;
    state.preview = null;
    state.quiz = { cue, endsAt: 0, clockOffset: 0, timer: null };
    clearLost();
    el("btn-skip").textContent = acT("Skip question");
    el("btn-skip").hidden = false;
    setLive(acT("Get ready…"), "");
    try {
      if (pre) {
        // The phones have had the question for a few seconds already: open the answers now. If the
        // room has not said it is waiting yet, the question_speaking handler does it when it does.
        await pre.starting;
        if (pre.speaking) state.socket.emit("question_tts_done", { questionIndex: pre.speaking.questionIndex });
        return;
      }
      // A warm-up has no marking: the room just counts each go (worker/room-open-answer.js).
      await emit("start_next_exercise", { exercise: cue.exercise });
      await emit("create_room_game", { quiz });
      await emit("start_room_game");
    } catch (err) {
      console.warn("autoclass: could not start the quiz", err);
      setLive(acT("Could not send the question ({error}). Carrying on.", { error: err.message }), "");
      setTimeout(() => finishCue(null), 2500);
    }
  }

  // Phones show a multiple-choice question (view only) while Tommy is still reading it on the big
  // screen: the room game starts here, and runCue opens the answers when the page pauses.
  function startPreview(cue) {
    const quiz = mcQuizPayloadFromExercise(cue.exercise);
    const pre = { cue, speaking: null, failed: false, starting: null };
    state.preview = pre;
    pre.starting = (async () => {
      try {
        await emit("start_next_exercise", { exercise: cue.exercise });
        await emit("create_room_game", { quiz });
        await emit("start_room_game");
      } catch (err) {
        console.warn("autoclass: could not preview the question", err);
        pre.failed = true;
      }
    })();
  }

  function onQuestionStart(data) {
    if (!state.quiz) return;
    state.quiz.clockOffset = Number(data.serverNow || Date.now()) - Date.now();
    state.quiz.endsAt = Number(data.endsAt) || Date.now() + (data.timeLimit || 15) * 1000;
    el("live").dataset.answered = "0";
    setLive(acT("{n} of {total} answered", { n: 0, total: Math.max(1, onlineCount()) }), "");
    playGoChime();
    clearInterval(state.quiz.timer);
    const totalMs = Math.max(1000, state.quiz.endsAt - (Date.now() + state.quiz.clockOffset));
    let lastLeft = null;
    const tick = () => {
      const rem = Math.max(0, state.quiz.endsAt - (Date.now() + state.quiz.clockOffset));
      const left = Math.max(0, Math.ceil(rem / 1000));
      const changed = left !== lastLeft;
      updateLiveCountdown(left, rem, totalMs, changed);
      if (changed) {
        if (lastLeft !== null) playCountdownTick(left);
        lastLeft = left;
      }
    };
    tick();
    state.quiz.timer = setInterval(tick, 150);
  }

  // The strip counts the answers as they come in, with a pop each time that climbs as more arrive,
  // and a little fanfare when the last student is in.
  function onAnswerCount({ answered = 0, total = 0 } = {}) {
    const run = state.quiz;
    if (!run || run.speak || run.tutor || run.result || !total) return;
    const text = answered >= total ? acT("Everyone answered! {n} of {total} 🎉", { n: answered, total }) : acT("{n} of {total} answered", { n: answered, total });
    const label = el("live-text");
    label.textContent = text;
    const live = el("live");
    const before = Number(live.dataset.answered || 0);
    live.dataset.answered = String(answered);
    setLiveFill(answered / total);
    live.classList.remove("is-bump");
    void live.offsetWidth;
    live.classList.add("is-bump");
    playAnswerSound(answered, total, before);
  }

  function onQuestionResults(payload) {
    if (!state.quiz) return;
    clearInterval(state.quiz.timer);
    for (const r of payload.results || []) {
      const entry = state.totals.get(r.playerId) || { name: r.name, score: 0 };
      entry.name = r.name || entry.name;
      entry.score += Number(r.points) || 0;
      state.totals.set(r.playerId, entry);
    }
    // Close the one-question game so its scores are saved, then put the phones back on "watch".
    // Wait until the room says the game is closed ("game_finished"; next_question has no ack):
    // sent together, the phones get the game's leaderboard after the watch screen and stay on
    // the leaderboard. Never wait long, so the class cannot hang.
    const cue = state.quiz.cue;
    const closed = new Promise((resolve) => state.socket.once("game_finished", resolve));
    const waitedEnough = new Promise((resolve) => setTimeout(resolve, CLOSE_WAIT_MS));
    emit("next_question").catch(() => {});
    Promise.race([closed, waitedEnough]).then(() => {
      if (state.quiz?.cue === cue) finishCue(payload); // not if "Skip question" got there first
    });
  }

  function phonesToWatch() {
    emit("start_next_exercise", { exercise: WATCH_EXERCISE() }).catch(() => {});
  }

  function finishCue(payload) {
    const cue = state.quiz?.cue;
    if (!cue) return;
    clearInterval(state.quiz.timer);
    state.quiz = null;
    state.cueIndex += 1;
    el("btn-skip").hidden = true;

    const results = payload?.results || [];
    const answered = results.filter((r) => r.answerIndex !== null && r.answerIndex !== undefined).length;
    if (results.length) {
      // How many took part, the same count the strip showed while the answers came in. Who got it
      // right is for the results page, after the reveal, so this strip does not give it away.
      setLive(acT("{n} of {total} answered", { n: answered, total: results.length }), "", true, answered / results.length);
    } else {
      setLive("", "");
    }
    // A skipped question (no payload), or a class with nobody in it, has no results to show.
    state.pendingResult = cue.result && results.length && window.LangoAutoclassAnalysis ? { cue, payload } : null;
    emit("start_next_exercise", { exercise: WATCH_EXERCISE() }).catch(() => {});
    setTimeout(() => {
      if (state.ended) return;
      if (state.liveMode) {
        if (!state.quiz) el("live").hidden = true;
        notifyLiveDone(payload);
        return;
      }
      video.currentTime = cue.resumeAt ?? cue.at;
      video.play().catch(() => {});
      // Keep the result up through the on-video reveal, then clear the strip.
      setTimeout(() => {
        if (!state.quiz) el("live").hidden = true;
      }, 6000);
    }, RESULT_HOLD_MS);
  }

  // ---- Poll: a question with no right answer, between two parts of the video. It gives no
  // points. This page draws it; the bars grow as the phones vote (worker/room-poll.js). ----

  const POLL_SECONDS = 20;
  const POLL_ALL_IN_MS = 1200; // after the last student votes
  const POLL_HOLD_MS = 4000; // fallback hold when no live summary is played
  const POLL_SUMMARY_WAIT_MS = 12000; // max wait for Tommy's spoken result + elaboration

  function onlineCount() {
    return state.participants.filter((p) => p.online !== false).length;
  }

  function runPoll(cue) {
    const poll = cue.poll;
    const run = {
      cue,
      poll: true,
      timer: null,
      endsAt: Date.now() + (poll.seconds || POLL_SECONDS) * 1000,
      closing: false,
      aborted: false,
      audio: null,
      wake: null,
      voters: 0,
      counts: poll.options.map(() => 0),
      summary: null,
      summaryReady: null,
      resolveSummary: null,
    };
    state.quiz = run; // a poll holds the video the same way a question does
    clearLost();
    el("btn-skip").textContent = acT("Skip poll");
    el("btn-skip").hidden = false;
    el("poll").classList.remove("is-result");
    el("poll-tag").textContent = acT("Class vote · no wrong answer");
    el("poll-stage").hidden = state.lesson?.presenter !== "vivana";
    el("poll-tommy").hidden = true;
    el("poll-tommy").pause();
    el("poll-question").textContent = poll.question;
    el("poll-caption").hidden = true;
    el("poll-caption").textContent = "";
    el("poll-bars").innerHTML = poll.options
      .map((text) => `<li><span>${escapeText(text)}</span><span class="poll-track"><span class="poll-fill"></span></span><span class="poll-count">0</span></li>`)
      .join("");
    renderPollVotes({ counts: [], voters: 0 });
    el("poll").hidden = false;
    setLive(acT("Vote on your phone"), "");
    playGoChime();
    playPollAudio(run, poll.askAudio);
    emit("start_poll", { id: poll.id, question: poll.question, options: poll.options }).catch((err) => {
      console.warn("autoclass: could not start the poll", err);
      setLive(acT("Could not send the poll ({error}). Carrying on.", { error: err.message }), "");
      setTimeout(() => finishPoll(cue), 2500);
    });
    const totalMs = Math.max(1000, run.endsAt - Date.now());
    let lastLeft = null;
    const tick = () => {
      const rem = Math.max(0, run.endsAt - Date.now());
      const left = Math.max(0, Math.ceil(rem / 1000));
      const changed = left !== lastLeft;
      updateLiveCountdown(left, rem, totalMs, changed);
      if (changed) {
        if (lastLeft !== null) playCountdownTick(left);
        lastLeft = left;
      }
      if (!left) closePoll(cue);
    };
    tick();
    run.timer = setInterval(tick, 150);
  }

  function onPollVotes(data = {}) {
    const run = state.quiz;
    if (!run?.poll || data.id !== run.cue.poll.id) return;
    const prev = run.voters || 0;
    renderPollVotes(data);
    const online = onlineCount();
    if ((data.voters || 0) > prev) playAnswerSound(data.voters, Math.max(online, data.voters), prev);
    if (online && data.voters >= online) setTimeout(() => closePoll(run.cue), POLL_ALL_IN_MS);
  }

  function onPollSummary(data = {}) {
    const run = state.quiz;
    if (!run?.poll || data.id !== run.cue.poll.id || run.summary) return;
    run.summary = data;
    run.resolveSummary?.();
  }

  // Each bar is that option's share of the class, so a bar only ever grows.
  function renderPollVotes({ counts = [], voters = 0 }) {
    const everyone = Math.max(onlineCount(), voters, 1);
    const rows = [...el("poll-bars").children];
    rows.forEach((row, index) => {
      const count = counts[index] || 0;
      row.querySelector(".poll-fill").style.width = `${(count / everyone) * 100}%`;
      row.querySelector(".poll-count").textContent = String(count);
    });
    el("poll-voters").textContent = acT("{n} of {total} voted", { n: voters, total: everyone });
    if (state.quiz?.poll) {
      state.quiz.voters = voters;
      state.quiz.counts = rows.map((_, i) => counts[i] || 0);
    }
  }

  function markPollWinners(counts, voters) {
    const max = Math.max(0, ...(counts || []));
    const total = Number(voters) || (counts || []).reduce((sum, n) => sum + (Number(n) || 0), 0);
    [...el("poll-bars").children].forEach((row, index) => {
      const count = counts[index] || 0;
      row.classList.toggle("is-top", max > 0 && count === max);
      if (total > 0) {
        const pct = Math.round((count / total) * 100);
        row.querySelector(".poll-count").textContent = `${count} (${pct}%)`;
      }
    });
  }

  function showPollResultPage(captionText) {
    el("live").hidden = true;
    el("poll").classList.add("is-result");
    el("poll-tag").textContent = acT("Poll results");
    el("poll-stage").hidden = false;
    el("poll-caption").textContent = captionText;
    el("poll-caption").hidden = !captionText;
    const tommy = el("poll-tommy");
    const src = state.lesson?.tutor?.tommyVideo;
    if (src) {
      if (tommy.getAttribute("src") !== src) tommy.src = src;
      tommy.hidden = false;
      tommy.currentTime = 0;
      tommy.play().catch(() => {});
    } else {
      tommy.hidden = true;
    }
  }

  // Time is up, or everyone has voted: switch to the Poll Results page, highlight the top
  // choice(s), and have Tommy speak out the result and elaborate before the video resumes.
  async function closePoll(cue) {
    const run = state.quiz;
    if (!run?.poll || run.cue !== cue || run.closing) return;
    run.closing = true;
    clearInterval(run.timer);
    run.audio?.pause();
    el("btn-skip").textContent = acT("Continue");
    el("btn-skip").hidden = false;
    run.summaryReady = new Promise((resolve) => (run.resolveSummary = resolve));
    const tutor = state.lesson?.tutor || {};
    const lesson = {
      id: state.lesson?.customVoice ? LESSON : undefined,
      title: state.lesson?.title || "",
      outline: tutor.outline || "",
      audience: tutor.audience || "",
      language: tutor.language || "en",
    };
    // A poll with teaching scenes (`explain`) needs no live AI comment: Tommy teaches the pick.
    const explain = cue.poll.explain;
    const ended = await emit("end_poll", explain?.length ? {} : { lesson }).catch(() => null);
    if (run.aborted || state.quiz !== run) return;
    if (ended && Array.isArray(ended.counts)) renderPollVotes(ended);
    markPollWinners(run.counts, run.voters);
    if (explain?.length && run.voters) {
      await teachPollPick(run, cue).catch((err) => err !== ABORT && finishPoll(cue));
      return;
    }
    showPollResultPage(run.voters ? acT("Sharing the results…") : acT("No votes this time!"));
    try {
      if (run.voters && ended?.summaryPending) {
        await Promise.race([run.summaryReady, wait(run, POLL_SUMMARY_WAIT_MS)]);
        if (run.aborted || state.quiz !== run) return;
        const summary = run.summary;
        if (summary?.say) {
          el("poll-caption").textContent = `💬 ${summary.say}`;
          el("poll-caption").hidden = false;
          const started = Date.now();
          if (summary.audioContent) await playClip(run, `data:audio/mpeg;base64,${summary.audioContent}`);
          const left = Math.max(3000, summary.say.length * 90) - (Date.now() - started);
          if (!summary.audioContent && left > 0) await wait(run, left);
          await wait(run, 1200);
          finishPoll(cue);
          return;
        }
      }
      el("poll-caption").textContent = run.voters ? acT("💬 Thank you for voting!") : acT("No votes this time — jump in on the next one!");
      el("poll-caption").hidden = false;
      if (cue.poll.doneAudio) await playClip(run, cue.poll.doneAudio);
      await wait(run, cue.poll.doneAudio ? 800 : POLL_HOLD_MS);
      finishPoll(cue);
    } catch (err) {
      if (err !== ABORT) finishPoll(cue);
    }
  }

  // The option(s) that came top: one, or the first two on a tie.
  function pollPicks(counts) {
    const max = Math.max(0, ...counts);
    const top = counts.map((count, i) => (max > 0 && count === max ? i : -1)).filter((i) => i >= 0);
    return top.slice(0, 2);
  }

  // The results page with Tommy's line on the top choice (or the tie), then the teaching scene of
  // each pick: the video plays from its start to its end, and finishPoll jumps past the others.
  // In live mode the live player draws the scenes instead (finishPoll hands it the picks).
  async function teachPollPick(run, cue) {
    const explain = cue.poll.explain;
    const picks = pollPicks(run.counts || []);
    if (!picks.length) return finishPoll(cue);
    const tie = picks.length > 1;
    showPollResultPage(`💬 ${tie ? cue.poll.tieText || "" : explain[picks[0]].winText || ""}`);
    await playClip(run, tie ? cue.poll.tieAudio : explain[picks[0]].winAudio);
    await wait(run, 700);
    run.picks = picks;
    if (state.liveMode) return finishPoll(cue);
    el("poll-tommy").pause();
    el("poll").hidden = true;
    for (const index of picks) await playVideoPart(run, explain[index]);
    finishPoll(cue);
  }

  // Plays the video from `at` and resolves when it reaches `end` (the frame loop stops it there).
  function playVideoPart(run, { at, end }) {
    video.currentTime = at;
    video.play().catch(() => {});
    return new Promise((resolve) => {
      const check = () => {
        if (run.aborted) return resolve(); // skipped: finishPoll moves the video on
        if (video.currentTime >= end - 0.04 || video.ended) {
          video.pause();
          resolve();
          return;
        }
        requestAnimationFrame(check);
      };
      run.wake = () => {
        run.aborted = true;
      };
      requestAnimationFrame(check);
    }).then(() => {
      if (run.aborted) throw ABORT;
    });
  }

  function finishPoll(cue) {
    const run = state.quiz;
    if (!run?.poll || run.cue !== cue) return;
    run.aborted = true;
    clearInterval(run.timer);
    run.resolveSummary?.();
    if (!run.closing) emit("end_poll").catch(() => {}); // skipped
    run.audio?.pause();
    run.wake?.();
    state.quiz = null;
    state.cueIndex += 1;
    el("btn-skip").hidden = true;
    el("poll-tommy").pause();
    el("poll-tommy").hidden = true;
    el("poll-stage").hidden = true;
    el("poll-caption").hidden = true;
    el("poll-caption").textContent = "";
    el("poll").classList.remove("is-result");
    el("poll-tag").textContent = acT("Class vote · no wrong answer");
    el("poll").hidden = true;
    el("live").hidden = true;
    if (state.ended) return;
    if (state.liveMode) {
      notifyLiveDone(run.picks || []);
      return;
    }
    video.currentTime = cue.resumeAt ?? cue.at;
    video.play().catch(() => {});
  }

  // Uncle Tommy's lines for a poll are separate files, because the video has no poll scene.
  function playPollAudio(run, url) {
    if (!url) return;
    run.audio?.pause();
    run.audio = new Audio(url);
    animateVivanaSpeech(run, run.audio);
    run.audio.play().catch(() => {});
  }

  // ---- Spell: a spelling race. The video shows the words' emojis with blanks and pauses; every
  // phone spells the words from scrambled tiles at its own pace (worker/room-spell.js), and each
  // right word scores. Like a poll it runs over the "watch" exercise, so the phones go straight
  // back to watching when it ends. The race ends when the time is up or everyone has spelled every
  // word; then the video writes the words in, and the results page shows who spelled them all.
  // Each student counts as option 0 (all spelled), 1 (some) or 2 (tried, none yet) of a
  // three-option question, so the results page and Tommy's quiz lines work as they do for a quiz. ----

  const SPELL_LATE_MS = 1500; // the room still takes answers sent just as the time runs out
  const SPELL_ALL_IN_MS = 1200; // after the last student has spelled every word
  const SPELL_OPTIONS = [
    { text: acT("Spelled them all"), letter: "🏆" },
    { text: acT("Spelled some"), letter: "✏️" },
    { text: acT("None yet"), letter: "💪" },
  ];

  async function runSpell(cue) {
    const spell = cue.spell;
    const run = { cue, spell: true, timer: null, endsAt: Date.now() + (spell.seconds || 60) * 1000, closing: false, progress: null, allInTimer: null };
    state.quiz = run;
    clearLost();
    el("btn-skip").textContent = acT("Skip spelling");
    el("btn-skip").hidden = false;
    setLive(acT("Get ready…"), "");
    try {
      const started = await emit("start_spellrace", {
        id: spell.id,
        title: cue.exercise?.title || acT("Spelling race"),
        seconds: spell.seconds,
        words: spell.words,
      });
      if (state.quiz !== run) return; // skipped meanwhile
      // The time left, not the room's clock: this computer's clock may be off.
      run.endsAt = Date.now() + (Number(started?.msLeft) || (spell.seconds || 60) * 1000);
    } catch (err) {
      console.warn("autoclass: could not start the spelling race", err);
      setLive(acT("Could not send the race ({error}). Carrying on.", { error: err.message }), "");
      setTimeout(() => finishSpell(cue, null), 2500);
      return;
    }
    playGoChime();
    const totalMs = Math.max(1000, run.endsAt - Date.now());
    let lastLeft = null;
    const tick = () => {
      const rem = Math.max(0, run.endsAt - Date.now());
      const left = Math.max(0, Math.ceil(rem / 1000));
      const changed = left !== lastLeft;
      if (!run.closing) updateLiveCountdown(left, rem, totalMs, changed);
      if (changed) {
        if (lastLeft !== null && !run.closing) playCountdownTick(left);
        lastLeft = left;
      }
      const p = run.progress;
      el("live-text").textContent = run.closing
        ? acT("Time's up!")
        : acT("Spell on your phone · {n} words spelled", { n: p?.spelled || 0 }) + (p?.finished ? acT(" · {n} spelled them all", { n: p.finished }) : "");
      if (!left && !run.closing) setTimeout(() => closeSpell(cue), SPELL_LATE_MS);
    };
    tick();
    run.timer = setInterval(tick, 150);
  }

  function onSpellProgress(data = {}) {
    const run = state.quiz;
    if (!run?.spell || data.id !== run.cue.spell.id) return;
    run.progress = data;
    const online = onlineCount();
    if (online && data.finished >= online && !run.allInTimer) run.allInTimer = setTimeout(() => closeSpell(run.cue), SPELL_ALL_IN_MS);
  }

  // Time is up, or everyone has spelled every word: end the race and keep its results.
  async function closeSpell(cue) {
    const run = state.quiz;
    if (!run?.spell || run.cue !== cue || run.closing) return;
    run.closing = true;
    clearInterval(run.timer);
    clearTimeout(run.allInTimer);
    el("btn-skip").hidden = true;
    let results = null;
    try {
      results = await emit("end_spellrace");
    } catch (err) {
      console.warn("autoclass: could not end the spelling race", err);
    }
    finishSpell(cue, results);
  }

  // `ended` is the room's results ({ players, words }), or null for a skipped or failed race.
  function finishSpell(cue, ended) {
    const run = state.quiz;
    if (!run?.spell || run.cue !== cue) return;
    clearInterval(run.timer);
    clearTimeout(run.allInTimer);
    if (!run.closing) emit("end_spellrace").catch(() => {}); // skipped: stop the phones
    state.quiz = null;
    state.cueIndex += 1;
    el("btn-skip").hidden = true;

    const players = ended?.players || [];
    const total = cue.spell.words.length;
    for (const p of players) {
      if (!p.score) continue;
      const entry = state.totals.get(p.id) || { name: p.name, score: 0 };
      entry.name = p.name || entry.name;
      entry.score += p.score;
      state.totals.set(p.id, entry);
    }
    const online = new Set(state.participants.filter((p) => p.online !== false).map((p) => p.userId));
    const results = players
      .filter((p) => p.tried || online.has(p.id))
      .map((p) => ({
        playerId: p.id,
        name: p.name,
        solved: p.solved,
        answerIndex: p.solved >= total ? 0 : p.solved > 0 ? 1 : p.tried ? 2 : null,
        correct: p.solved >= total,
      }));
    const done = results.filter((r) => r.correct).length;
    setLive(results.length ? acT("{done} of {total} spelled them all", { done, total: results.length }) : "", "", true);
    state.pendingResult = ended && results.length && cue.result && window.LangoAutoclassAnalysis
      ? { cue, payload: { results, correctIndex: 0, words: ended.words || [] } }
      : null;
    setTimeout(() => {
      if (state.ended) return;
      if (state.liveMode) {
        if (!state.quiz) el("live").hidden = true;
        notifyLiveDone(state.pendingResult?.payload || null);
        return;
      }
      video.currentTime = cue.resumeAt ?? cue.at;
      video.play().catch(() => {});
      setTimeout(() => {
        if (!state.quiz) el("live").hidden = true;
      }, 6000);
    }, RESULT_HOLD_MS);
  }

  // ---- Appliance: a play-along machine. The page shows the figure (an iframe, view only); every
  // phone runs its own copy and presses the steps in order (worker/room-appliance.js). Nobody is
  // marked: the screen follows the class, doing each step as soon as the first student has done it,
  // and the scene ends when the time is up or everyone online has finished. ----

  const APPLIANCE_ALL_IN_MS = 1500;
  const APPLIANCE_STEP_WAIT_MS = 8000; // a step that never reports back (a slow or failed page) does not hold the queue

  async function runAppliance(cue, frame) {
    const machine = cue.appliance;
    const run = { cue, appliance: true, timer: null, endsAt: Date.now() + (machine.seconds || 120) * 1000, closing: false, progress: null, allInTimer: null, frame, applied: 0, chain: Promise.resolve() };
    state.quiz = run;
    clearLost();
    el("btn-skip").textContent = acT("Skip");
    el("btn-skip").hidden = false;
    setLive(acT("Get ready…"), "");
    try {
      const started = await emit("start_appliance", { id: machine.id, figure: machine.figure, title: machine.title, seconds: machine.seconds, steps: machine.steps });
      if (state.quiz !== run) return; // skipped meanwhile
      run.endsAt = Date.now() + (Number(started?.msLeft) || (machine.seconds || 120) * 1000);
    } catch (err) {
      console.warn("autoclass: could not start the play-along", err);
      setLive(acT("Could not send the machine ({error}). Carrying on.", { error: err.message }), "");
      setTimeout(() => finishAppliance(cue), 2500);
      return;
    }
    playGoChime();
    const totalMs = Math.max(1000, run.endsAt - Date.now());
    let lastLeft = null;
    const tick = () => {
      const rem = Math.max(0, run.endsAt - Date.now());
      const left = Math.max(0, Math.ceil(rem / 1000));
      const changed = left !== lastLeft;
      if (!run.closing) updateLiveCountdown(left, rem, totalMs, changed);
      if (changed) {
        if (lastLeft !== null && !run.closing) playCountdownTick(left);
        lastLeft = left;
      }
      const p = run.progress;
      el("live-text").textContent = run.closing
        ? acT("Time's up!")
        : acT("Follow the steps on your phone · step {n} of {total}", { n: p?.lead || 0, total: machine.steps.length }) + (p?.finished ? acT(" · {n} finished", { n: p.finished }) : "");
      if (!left && !run.closing) closeAppliance(cue);
    };
    tick();
    run.timer = setInterval(tick, 150);
  }

  // The big machine does each step the class has got to, one after another (a step takes a moment).
  function followClass(run, lead) {
    const steps = run.cue.appliance.steps;
    while (run.applied < Math.min(lead, steps.length)) {
      const step = steps[run.applied++];
      run.chain = run.chain.then(
        () =>
          new Promise((resolve) => {
            const win = run.frame?.contentWindow;
            if (!win) return resolve();
            const done = (e) => {
              if (e.source !== win || e.data?.cf !== "step" || e.data.step !== step.id) return;
              clearTimeout(wait);
              removeEventListener("message", done);
              resolve();
            };
            const wait = setTimeout(() => {
              removeEventListener("message", done);
              resolve();
            }, APPLIANCE_STEP_WAIT_MS);
            addEventListener("message", done);
            win.postMessage({ cf: "do", step: step.id }, "*");
          })
      );
    }
  }

  function onApplianceProgress(data = {}) {
    const run = state.quiz;
    if (!run?.appliance || data.id !== run.cue.appliance.id) return;
    run.progress = data;
    followClass(run, data.lead || 0);
    const online = onlineCount();
    if (online && data.finished >= online && !run.allInTimer) run.allInTimer = setTimeout(() => closeAppliance(run.cue), APPLIANCE_ALL_IN_MS);
  }

  async function closeAppliance(cue) {
    const run = state.quiz;
    if (!run?.appliance || run.cue !== cue || run.closing) return;
    run.closing = true;
    clearInterval(run.timer);
    clearTimeout(run.allInTimer);
    el("btn-skip").hidden = true;
    // let the machine catch up with the class before Tommy talks about it
    await run.chain;
    try {
      await emit("end_appliance");
    } catch (err) {
      console.warn("autoclass: could not end the play-along", err);
    }
    finishAppliance(cue);
  }

  function finishAppliance(cue) {
    const run = state.quiz;
    if (!run?.appliance || run.cue !== cue) return;
    clearInterval(run.timer);
    clearTimeout(run.allInTimer);
    if (!run.closing) emit("end_appliance").catch(() => {}); // skipped: stop the phones
    state.quiz = null;
    state.cueIndex += 1;
    el("btn-skip").hidden = true;
    const done = run.progress?.finished || 0;
    const total = run.progress?.players?.length || 0;
    setLive(total ? acT("{done} of {total} finished", { done, total }) : "", "", true);
    setTimeout(() => {
      if (state.ended) return;
      if (state.liveMode) {
        if (!state.quiz) el("live").hidden = true;
        notifyLiveDone(null);
        return;
      }
      video.currentTime = cue.resumeAt ?? cue.at;
      video.play().catch(() => {});
    }, RESULT_HOLD_MS);
  }

  // ---- Speak: "say it with me". The video has just asked the class to say a sentence; every phone
  // records it at once (Everyone Answers, in practice mode: worker/room-open-answer.js). There are
  // no points and nothing is kept; each phone hears back "great", "almost" or "tried" at once. Those
  // count as option 0, 1 or 2 of a three-option question, so the results page and Tommy's lines
  // (cues.json `speakAnalysis`) work as they do for a quiz.
  //
  // Ask (cue.ask) runs the same round for an open question: a real Everyone Answers round
  // (exercise.autoclass: the room marks each answer with the model, saves no points and does not
  // read the question again). The verdicts (correct, partial, incorrect) are options 0, 1 and 2, and
  // Tommy uses the quiz banks. Marking takes a few seconds, so the results wait for it. ----

  const SPEAK_LATE_MS = 5000; // a recording stopped by the clock still has to be sent and read
  const SPEAK_ALL_IN_MS = 1000; // after the last student has had a go
  const SPEAK_VERDICTS = ["great", "almost", "tried"];
  const SPEAK_OPTIONS = [
    { text: acT("Great"), letter: "🌟" },
    { text: acT("Almost"), letter: "👍" },
    { text: acT("Good try"), letter: "💪" },
  ];
  const ASK_VERDICTS = ["correct", "partial", "incorrect"];
  const ASK_OPTIONS = [
    { text: acT("Got it"), letter: "✅" },
    { text: acT("Partly"), letter: "👍" },
    { text: acT("Not yet"), letter: "💪" },
  ];
  const ASK_MARK_MAX_MS = 20000; // never wait longer than this for the model to mark the answers

  // Every answer is in and marked (practice answers are marked as they arrive).
  const marked = (run) => !run.ask || run.responses.every((r) => r.analysisStatus !== "pending");

  // A warm-up, or a sharing question with no right answer: nobody is marked or scored.
  const unmarked = (cue) => Boolean(cue.ask?.warmup || cue.ask?.open);

  // A role-play turn (cue.exercise.pickOne): the room picks one student by lot, `opts.onTarget(target)` lets the
  // lesson show who it is (and waits for that), then only that phone records. Nobody online: it is open to all.
  async function runSpeak(cue, opts = {}) {
    const ask = !!cue.ask;
    const seconds = (ask ? cue.ask.seconds : cue.speak.seconds) || (ask ? 30 : 15);
    let prompt = ask ? acT("Answer on your phone") : acT("Say it on your phone");
    const run = { cue, speak: true, ask, target: null, timer: null, endsAt: 0, clockOffset: 0, closing: false, settled: false, responses: [], finishTimer: null, capTimer: null, onHeard: opts.onHeard || null, heard: false };
    state.quiz = run;
    clearLost();
    el("btn-skip").textContent = ask ? acT("Skip question") : acT("Skip speaking");
    el("btn-skip").hidden = false;
    setLive(acT("Get ready…"), "");
    try {
      // A warm-up or sharing question has no marking: the room just counts each go (room-open-answer.js).
      await emit("start_next_exercise", { exercise: unmarked(cue) ? { ...cue.exercise, warmup: true } : cue.exercise });
      const started = await emit("start_openanswer_round");
      if (state.quiz !== run) return; // skipped meanwhile
      run.target = cue.exercise?.pickOne && started.target?.playerId ? started.target : null;
      if (run.target) {
        prompt = acT("{name}'s turn", { name: run.target.displayName || acT("A student") });
        setLive(prompt, "");
        await opts.onTarget?.(run.target);
        if (state.quiz !== run) return;
      }
      const opened = await emit("open_openanswer_window");
      if (state.quiz !== run) return; // skipped meanwhile
      run.clockOffset = Number(opened.serverNow || Date.now()) - Date.now();
      run.endsAt = Number(opened.endsAt) || Date.now() + seconds * 1000;
    } catch (err) {
      console.warn("autoclass: could not start speaking", err);
      setLive(acT("Could not send it to the phones ({error}). Carrying on.", { error: err.message }), "");
      setTimeout(() => finishSpeak(cue, false), 2500);
      return;
    }
    setLive(prompt, "");
    playGoChime();
    const totalMs = Math.max(1000, run.endsAt - (Date.now() + run.clockOffset));
    let lastLeft = null;
    const tick = () => {
      const rem = Math.max(0, run.endsAt - (Date.now() + run.clockOffset));
      const left = Math.max(0, Math.ceil(rem / 1000));
      const changed = left !== lastLeft;
      if (!run.closing) updateLiveCountdown(left, rem, totalMs, changed);
      if (changed) {
        if (lastLeft !== null && !run.closing) playCountdownTick(left);
        lastLeft = left;
      }
      setLiveFill(run.target ? Math.min(1, run.responses.length) : run.responses.length / Math.max(1, onlineCount(), run.responses.length));
      el("live-text").textContent = !run.closing
        ? run.target
          ? run.sending
            ? acT("{name} is done. Listening…", { name: run.target.displayName || acT("A student") })
            : prompt
          : `${prompt} · ${run.responses.length} / ${Math.max(onlineCount(), run.responses.length)}`
        : ask
          ? acT("Thank you! Marking the answers…")
          : acT("Thank you for speaking!");
      // Never wait on the room's close: if it is lost, the class still goes on.
      if (!left && !run.finishTimer) run.finishTimer = setTimeout(() => finishSpeak(cue, true), (ask ? ASK_MARK_MAX_MS : SPEAK_LATE_MS) + 1500);
    };
    tick();
    run.timer = setInterval(tick, 150);
  }

  // The round on screen, if this frame is about it: a speak round is practice, an ask round is not.
  function openRun(data) {
    const run = state.quiz;
    return run?.speak && !!data.practice === !run.ask ? run : null;
  }

  // A picked student's words are in (a free-flow role-play turn): tell the lesson at once, so the character's
  // answer is made while the screen is still holding on the student, not after.
  function heardTarget(run) {
    if (!run.onHeard || run.heard || !run.target) return;
    const said = run.responses.find((r) => r.playerId === run.target.playerId)?.text;
    if (!said) return;
    run.heard = true;
    run.onHeard(said);
  }

  function onSpeakUpdate(data = {}) {
    const run = openRun(data);
    if (!run || !Array.isArray(data.responses)) return;
    run.responses = data.responses;
    heardTarget(run);
    if (unmarked(run.cue) && !run.target) popNames(run);
    // Late recordings and late marks: once everything is in, there is nothing left to wait for.
    if (run.closing) settleSpeak(run, "");
  }

  // Warm-up: a name pops up on the big screen as each student speaks, in a free spot.
  const NAME_POP_COLS = 4;
  const NAME_POP_ROWS = 3;
  function popNames(run) {
    run.popped ||= new Set();
    run.popSlots ||= [];
    const layer = el("name-pops");
    for (const r of run.responses) {
      if (!r?.playerId || run.popped.has(r.playerId)) continue;
      run.popped.add(r.playerId);
      if (!run.popSlots.length) {
        const all = [];
        for (let row = 0; row < NAME_POP_ROWS; row++) for (let col = 0; col < NAME_POP_COLS; col++) all.push([col, row]);
        run.popSlots = all.sort(() => Math.random() - 0.5);
      }
      const [col, row] = run.popSlots.pop();
      const chip = document.createElement("span");
      chip.className = "name-pop";
      chip.textContent = `👋 ${r.displayName || acT("Student")}`;
      chip.style.left = `${((col + 0.5) / NAME_POP_COLS) * 100 + (Math.random() - 0.5) * 6}%`;
      chip.style.top = `${((row + 0.5) / NAME_POP_ROWS) * 100 + (Math.random() - 0.5) * 8}%`;
      chip.style.setProperty("--tilt", `${(Math.random() - 0.5) * 8}deg`);
      layer.append(chip);
      const pop = new Audio("/assets/soundeffect/user_click.mp3");
      pop.volume = 0.35;
      pop.play().catch(() => {});
    }
  }

  function onSpeakClosed(data = {}) {
    const run = openRun(data);
    if (!run) return;
    if (Array.isArray(data.responses)) run.responses = data.responses;
    heardTarget(run);
    if (unmarked(run.cue) && !run.target) popNames(run);
    run.closing = true;
    el("btn-skip").hidden = true;
    if (run.ask) run.capTimer = setTimeout(() => finishSpeak(run.cue, true), ASK_MARK_MAX_MS);
    settleSpeak(run, data.closeReason);
  }

  // After the close: wait for any answer still being marked, then for latecomers a little while.
  function settleSpeak(run, closeReason) {
    if (!marked(run)) return;
    if (closeReason === "all" || run.responses.length >= (run.target ? 1 : onlineCount())) scheduleSpeakFinish(run, SPEAK_ALL_IN_MS);
    else if (!run.settled) scheduleSpeakFinish(run, SPEAK_LATE_MS);
    run.settled = true;
  }

  function scheduleSpeakFinish(run, ms) {
    clearTimeout(run.finishTimer);
    run.finishTimer = setTimeout(() => finishSpeak(run.cue, true), ms);
  }

  // `heard` is false for a skipped or failed round: no results page then.
  function finishSpeak(cue, heard) {
    const run = state.quiz;
    if (!run?.speak || run.cue !== cue) return;
    clearInterval(run.timer);
    clearTimeout(run.finishTimer);
    clearTimeout(run.capTimer);
    state.quiz = null;
    state.cueIndex += 1;
    el("btn-skip").hidden = true;
    el("name-pops").replaceChildren();

    // A picked turn has no results page (one student, no class to compare): the phone keeps its kind word
    // through the hold, then the lesson goes on with what the NPC says back.
    if (run.target) {
      const spoke = run.responses.some((r) => r.playerId === run.target.playerId);
      setLive(spoke ? acT("{name} had a go", { name: run.target.displayName || acT("A student") }) : "", "", true);
      state.pendingResult = null;
      if (run.closing === false) emit("close_openanswer_window").catch(() => {}); // skipped: stop the phone recording
      setTimeout(() => {
        if (state.ended) return;
        phonesToWatch();
        if (!state.quiz) el("live").hidden = true;
        // `text`: what the student said, for a free-flow turn (an open answer, so it was written down).
        const said = run.responses.find((r) => r.playerId === run.target.playerId)?.text || "";
        notifyLiveDone({ turn: { target: run.target, spoke, text: said } });
      }, RESULT_HOLD_MS);
      return;
    }

    // Everyone in the class, as a quiz's results are: a student who did not speak is a silent row.
    const byId = new Map(run.responses.map((r) => [r.playerId, r]));
    const people = state.participants.filter((p) => p.online !== false).map((p) => ({ playerId: p.userId, name: p.displayName || p.name }));
    for (const r of run.responses) if (!people.some((p) => p.playerId === r.playerId)) people.push({ playerId: r.playerId, name: r.displayName });
    // An answer the model could not mark (in time) still counts as a go: "good try" / "not yet".
    const results = people.map(({ playerId, name }) => {
      const answer = byId.get(playerId);
      const index = run.ask ? ASK_VERDICTS.indexOf(answer?.answerVerdict) : SPEAK_VERDICTS.indexOf(answer?.practiceVerdict);
      return { playerId, name, answerIndex: index < 0 ? (answer ? 2 : null) : index, correct: index === 0 };
    });
    const spoke = results.filter((r) => r.answerIndex !== null).length;
    setLive(results.length && heard ? acT("{n} of {total} had a go", { n: spoke, total: results.length }) : "", "", true);
    // The phones keep showing each student's "great speaking!" while Tommy says the sentence again,
    // and go back to "watch" when the results page opens (runResult).
    // A warm-up has no marks to show: only the answers Tommy reads out, so nobody spoke, no page.
    const warm = Boolean(run.ask && unmarked(cue));
    state.pendingResult = heard && results.length && cue.result && window.LangoAutoclassAnalysis && (!warm || spoke)
      ? { cue, payload: { results, correctIndex: 0 }, watchLater: true }
      : null;
    if (run.closing === false) emit("close_openanswer_window").catch(() => {}); // skipped: stop the phones recording
    if (run.ask && state.pendingResult && spoke) askHighlights(cue);
    if (!state.pendingResult) phonesToWatch();
    setTimeout(() => {
      if (state.ended) return;
      if (state.liveMode) {
        if (!state.quiz) el("live").hidden = true;
        notifyLiveDone(state.pendingResult?.payload || null);
        return;
      }
      video.currentTime = cue.resumeAt ?? cue.at;
      video.play().catch(() => {});
      setTimeout(() => {
        if (!state.quiz) el("live").hidden = true;
      }, 6000);
    }, RESULT_HOLD_MS);
  }

  // ---- Best answers: after an open question (cue.ask), the room has a model pick a few of the
  // class's answers and write Uncle Tommy's line about each, by name (worker/room-highlights.js).
  // It is asked for as soon as the answers are in, so it is usually ready by the time Tommy has
  // given the answer; the results page reads them out after its usual lines, and waits a little for
  // them at most. Nothing picked, or too slow: the class just carries on. ----

  const HIGHLIGHTS_WAIT_MS = 12000;

  function askHighlights(cue) {
    let resolve;
    const ready = new Promise((r) => (resolve = r));
    state.highlights = { cue, picks: null, ready, resolve };
    const tutor = state.lesson?.tutor || {};
    emit("openanswer_highlights", {
      question: cue.ask.question,
      lesson: { id: state.lesson?.customVoice ? LESSON : undefined, title: state.lesson?.title || "", audience: tutor.audience || "", language: tutor.language || "en" },
    })
      .then((res) => {
        if (res?.pending === false) onHighlights({ picks: res.picks || [] });
      })
      .catch(() => onHighlights({ picks: [] }));
  }

  function onHighlights(data) {
    const h = state.highlights;
    if (!h || h.picks) return;
    h.picks = Array.isArray(data?.picks) ? data.picks.filter((p) => p?.quote && p?.say) : [];
    h.resolve();
  }

  // ---- Cheer: on the page of students who got it right, Uncle Tommy also thanks a few of them by
  // name (worker/room-cheer.js). Asked for when the results open, so it is ready by page 2. No
  // names, no voice or too slow: the page just carries on without it. ----

  const CHEER_WAIT_MS = 6000;

  function askCheer(payload) {
    const names = (payload.results || [])
      .filter((r) => r && r.correct && r.name)
      .sort((a, b) => (b.points || 0) - (a.points || 0))
      .map((r) => String(r.name))
      .slice(0, 3);
    let resolve;
    const ready = new Promise((r) => (resolve = r));
    state.cheer = { ready, resolve, data: null };
    if (!names.length) return resolve();
    emit("result_cheer", { names, lesson: { id: state.lesson?.customVoice ? LESSON : undefined, language: state.lesson?.tutor?.language || "en" } })
      .then((res) => {
        if (res?.pending === false) resolve();
      })
      .catch(() => resolve());
  }

  function onCheer(data) {
    const c = state.cheer;
    if (!c || c.data) return;
    c.data = data?.say ? data : null;
    c.resolve();
  }

  async function sayCheer(run) {
    const c = state.cheer;
    state.cheer = null;
    if (!c) return;
    await Promise.race([c.ready, wait(run, CHEER_WAIT_MS)]);
    if (!c.data) return;
    await sayLine(run, { text: c.data.say, url: c.data.audioContent ? `data:audio/mpeg;base64,${c.data.audioContent}` : "" });
  }

  async function sayHighlights(run, cue) {
    const h = state.highlights;
    if (!h || h.cue !== cue) return;
    state.highlights = null;
    await Promise.race([h.ready, wait(run, HIGHLIGHTS_WAIT_MS)]);
    const caption = el("result-caption");
    for (const pick of h.picks || []) {
      caption.classList.add("is-swapping");
      await wait(run, 200);
      caption.textContent = `💬 ${pick.name ? `${pick.name}：` : ""}「${pick.quote}」`;
      caption.classList.remove("is-swapping");
      await wait(run, 900); // time to read whose answer it is
      const started = Date.now();
      setTommyMood(run.speakMood || "happy");
      if (pick.audioContent) await playClip(run, `data:audio/mpeg;base64,${pick.audioContent}`);
      setTommyMood("neutral");
      const left = Math.max(2500, pick.say.length * 120) - (Date.now() - started);
      if (!pick.audioContent && left > 0) await wait(run, left);
      await wait(run, 500);
    }
  }

  // ---- Tutor: a student raises a hand and asks Uncle Tommy a question out loud. The worker makes
  // the answer (worker/room-tutor.js); this page decides WHEN to play it. It never cuts in: it waits
  // for one of the quiet moments in the cues file (`tutor.breaks`: Tommy has just finished a line
  // in a teaching scene), says a short lead-in, shows the question, plays the answer, says a
  // lead-out and plays on. The card grows out of the small Tommy in the video and goes back into
  // him, so the screen never jumps. ----

  const TUTOR_WINDOW_S = 0.6; // a break is used if the video is this close after it
  const TUTOR_MAX_S = 75; // an answer never holds the class longer than this
  const ABORT = Symbol("tutor aborted");
  let tutorBusy = false; // from the card opening until it has fully gone

  function tutorConfig() {
    const tutor = state.lesson?.tutor;
    return tutor?.enabled ? tutor : null;
  }

  // The hand is on the phones the whole lesson (students ask any time); an answer plays at the next
  // quiet moment, and a Q&A scene is the time set aside for them.
  // The questions used up against the allowance: in a lesson with Q&A scenes it starts again when one opens and when it closes.
  function askedSoFar(tutor) {
    return state.answered + state.hands.size - (tutor?.qa ? state.qaBase : 0);
  }

  // Q&A time answers everyone who asks while its clock runs, up to what the room takes (worker/room-tutor.js
  // TUTOR_MAX_ASKS); the rest of the lesson has the lesson's own allowance.
  const QA_MAX_ANSWERS = 12;
  function allowance(tutor) {
    return state.qaOpen && tutor.maxAnswers !== 0 ? QA_MAX_ANSWERS : tutor.maxAnswers;
  }

  // The phones show the hand button only while Tommy can still take questions: the class gets
  // at most its allowance, counting the ones already waiting.
  async function syncAsking() {
    const tutor = tutorConfig();
    if (!tutor || !state.socket) return;
    const machineLab = /^machine-lab-[1-4]-/.test(LESSON);
    const want = !state.finishing && !state.qaUp && askedSoFar(tutor) < allowance(tutor);
    if (want === state.asking) return;
    state.asking = want;
    await emit("set_tutor", {
      enabled: want,
      lesson: { id: state.lesson.customVoice || machineLab || LESSON === "little-gita-1-courage-to-try" ? LESSON : undefined, title: state.lesson.title, outline: tutor.outline, audience: tutor.audience || "", language: tutor.language, sttLanguage: tutor.sttLanguage },
    }).catch((err) => {
      state.asking = !want;
      console.warn("autoclass: questions", err);
    });
  }

  function renderHands() {
    const count = state.hands.size;
    el("hands").hidden = !count;
    if (!count) return;
    const [first] = state.hands.values();
    el("hands-text").textContent = count === 1 ? acT("{name} has a question", { name: first.name || acT("A student") }) : acT("{n} students have questions", { n: count });
  }

  function onAskReceived({ id, name } = {}) {
    if (!id) return;
    state.hands.set(id, { name });
    state.askNews = Date.now();
    playHandBell();
    renderHands();
    void syncAsking();
  }

  function onTutorAnswer(data = {}) {
    const entry = state.hands.get(data.id);
    if (!entry || !data.answer) return;
    state.answers.push({ ...data, name: data.name || entry.name });
    state.askNews = Date.now();
  }

  function onTutorDeclined({ id } = {}) {
    state.hands.delete(id);
    state.askNews = Date.now();
    renderHands();
    void syncAsking();
  }

  // True when the video has just reached a quiet moment in a teaching scene (Tommy has finished a
  // line) and an answer is ready to play. The answer never cuts in mid-sentence: it also plays when the
  // page pauses for a question (Tommy has just asked it) and when a results page closes, whichever
  // comes first. See answerWaiting().
  function takeBreak() {
    const tutor = tutorConfig();
    if (!tutor || state.quiz || state.ended || video.paused || !answerReady()) return null;
    const now = video.currentTime;
    const index = tutor.breaks.findIndex((at, i) => !state.usedBreaks.has(i) && now >= at && now < at + TUTOR_WINDOW_S);
    if (index < 0) return null;
    state.usedBreaks.add(index);
    return tutor.breaks[index];
  }

  // ---- Group: several places run this lesson live at once and share Uncle Tommy. Each place's
  // questions are answered in its own room (worker/room-tutor.js); a place with no answer of its own
  // to play picks another place's, one at a time, so the class feels like one. It is pulled from
  // the group (worker/group.js), not pushed, so a hundred places do not each get every answer. ----

  const TUTOR_FOREIGN_TTL_S = 180; // an answer picked from another place waits at most this long for a quiet moment
  const PULL_EVERY_MS = 20 * 1000;
  const DEFAULT_WATCH_MAX = 3;

  // Which group codes to try. A code typed in the field, or in the link (?group=1234), is used as it is.
  // `?group=off` links to nobody. Otherwise the places on the same lesson and day link up by
  // themselves: the day's code for this lesson (worker group codes are four digits), and the next few
  // if another lesson already holds it.
  function groupPlan() {
    const param = (params.get("group") || "").trim().toLowerCase();
    if (param === "off") return { codes: [], auto: false };
    const typed = el("group-code").value.trim();
    if (/^\d{4}$/.test(typed)) return { codes: [typed], auto: false };
    if (/^\d{4}$/.test(param)) return { codes: [param], auto: false };
    const auto = window.LangoAutoGroup;
    return { codes: auto ? auto.candidates(LESSON, auto.hkDate()) : [], auto: true };
  }

  function showGroup(text, { error = false, retry = false } = {}) {
    el("group-chip").hidden = !text;
    el("group-chip").classList.toggle("is-error", error);
    el("group-chip-text").textContent = text;
    el("group-retry").hidden = !retry;
  }

  // Links this room to the others with the same code. Failing is allowed: the class goes on by itself.
  async function joinGroup() {
    if (PUBLIC) return; // a room with no teacher is never linked to other places
    const tutor = tutorConfig();
    const plan = groupPlan();
    if (!plan.codes.length || (!tutor && !wantsSync()) || !state.socket || !state.roomId) return;
    // Already linked (the socket came back): go back to the same group.
    const codes = state.group ? [state.group.code] : plan.codes;
    let failure = null;
    for (const code of codes) {
      try {
        const res = await emit("join_group", { code, lessonId: LESSON, lessonTitle: state.lesson?.title || "", rate: tutor?.groupRate });
        state.group = { code, members: res.members || 1, title: res.lessonTitle || state.lesson?.title || "", auto: plan.auto };
        state.groupError = "";
        await joinSync();
        showLobbyLesson();
        showGroup(groupText());
        if (tutor) scheduleWatch();
        return;
      } catch (err) {
        failure = err;
        if (err.code !== "lesson") break; // only "another lesson has this code" is worth trying the next code for
      }
    }
    state.group = null;
    state.groupError = failure?.message || acT("Could not link.");
    showLobbyLesson();
    showGroup(acT("Not linked: {error}", { error: state.groupError }), { error: true, retry: true });
  }

  // "已連 3 個地方 · Animal Homes · 組 1234": the code lets a host check that everyone is in the same group.
  function groupText() {
    const group = state.group;
    return acT("Linked: {n} places{title} · group {code}", { n: group.members, title: group.title ? ` · ${group.title}` : "", code: group.code });
  }

  // ---- In step: the linked places start together, wait for each other before every part of the lesson, and
  // pause together. The first place in runs it; the rules are in worker/group-sync.js. It is asked for (the
  // tick box, or ?sync=1) and needs a typed group code: the automatic one also links classes of other
  // teachers who happen to run the same lesson that day. ----

  const wantsSync = () => !PUBLIC && state.liveMode && el("group-sync").checked && Boolean(window.LangoAutoclassSync);
  const syncCodeTyped = () => /^\d{4}$/.test(el("group-code").value.trim());
  let syncOverlayTimer = null;
  let syncPaused = false;
  let syncLaunching = false;

  async function joinSync() {
    if (!wantsSync() || !state.group || state.ended) return;
    if (state.sync) return; // the socket came back: its next beat catches up
    const sync = window.LangoAutoclassSync.createSync({
      roomId: state.roomId,
      call: (data) => emit("group_sync", data),
      onChange: onSyncChange,
    });
    state.sync = sync;
    try {
      await sync.join();
    } catch (err) {
      sync.stop();
      state.sync = null;
      throw err;
    }
    void (async () => {
      while (!state.videoReady) await new Promise((resolve) => setTimeout(resolve, 200));
      if (state.sync === sync && sync.state?.status === "lobby") await sync.ready().catch(() => {});
    })();
  }

  function onSyncChange(sync) {
    showLobbyLesson();
    el("btn-pause").hidden = !state.sync?.leads;
    // The class is starting: every waiting room goes to the lesson by itself.
    if (sync.status === "running" && sync.step === 0 && state.sync.untilGo() > 0 && !el("setup").hidden && state.videoReady) void launchSync();
    if (!state.livePlayer) return;
    if (sync.paused !== syncPaused) {
      syncPaused = sync.paused;
      if (syncPaused) state.livePlayer.pause();
      else state.livePlayer.resume();
    }
  }

  async function launchSync() {
    if (syncLaunching) return;
    syncLaunching = true;
    try {
      await runClass();
    } finally {
      syncLaunching = false;
    }
  }

  // The Start button: the place that runs the class starts everyone; a place that came late goes in.
  async function startInStep() {
    showError("");
    if (state.sync.state?.status === "running") return launchSync();
    if (!state.sync.leads) return showError(acT("The class starts when the main place starts it."));
    el("start-class").disabled = true;
    try {
      await state.sync.start((state.livePayload.script.scenes || []).length + 2); // the intro and the ending too
    } catch (err) {
      showError(err.message);
    }
    el("start-class").disabled = false;
  }

  function syncStartLabel() {
    const sync = state.sync.state;
    if (sync?.status === "running") return acT("Join the class");
    return state.sync.leads ? acT("Start everywhere") : acT("Waiting for the main place…");
  }

  // Shown while this place waits; a short wait shows nothing. Before the intro it counts down.
  async function syncGate(step) {
    const sync = state.sync;
    if (!sync) return step;
    const began = Date.now();
    clearInterval(syncOverlayTimer);
    syncOverlayTimer = setInterval(() => {
      const now = sync.state;
      const left = sync.untilGo();
      const counting = now?.step === 0 && left > 0;
      el("sync-wait").hidden = !counting && (Date.now() - began < 800 || left > 0);
      el("sync-wait-count").textContent = counting ? String(Math.min(3, Math.ceil(left / 1000))) : "";
      el("sync-wait-text").textContent = counting
        ? acT("Starting together")
        : acT("Waiting for the other places… {ready} of {n} ready", { ready: now?.ready ?? 0, n: now?.active ?? 0 });
    }, 100);
    try {
      return await sync.gate(step);
    } finally {
      clearInterval(syncOverlayTimer);
      el("sync-wait").hidden = true;
    }
  }

  let watchTimer = null;
  function scheduleWatch() {
    if (watchTimer) return;
    watchTimer = setInterval(() => void maybePull(), 5000);
  }

  // A place with no answer of its own, and room left in its share, picks one answer from another place.
  async function maybePull() {
    const tutor = tutorConfig();
    if (!state.group || !tutor || state.ended || tutorBusy || el("setup").hidden === false) return;
    if (state.watchSlot || state.answers.length || state.watched >= (tutor.watchMax ?? DEFAULT_WATCH_MAX)) return;
    if (Date.now() - state.lastPull < PULL_EVERY_MS) return;
    state.lastPull = Date.now();
    try {
      const res = await emit("group_pull", {});
      if (state.group && res.members) {
        state.group.members = res.members;
        showGroup(groupText());
      }
      const answer = res.answer;
      if (!answer || state.seenAsks.has(answer.askId) || state.watchSlot) return;
      state.seenAsks.add(answer.askId);
      const item = {
        id: answer.askId,
        name: answer.name,
        question: answer.question,
        answer: answer.answer,
        audioUrl: answer.audioUrl,
        questionAudioUrl: answer.questionAudioUrl,
        foreign: true,
      };
      // Ready the voices now, so they play the moment a quiet moment comes.
      const preload = [item.questionAudioUrl, item.audioUrl].filter(Boolean).map((url) => {
        const audio = new Audio(url);
        audio.preload = "auto";
        return audio;
      });
      state.watchSlot = { item, receivedAt: Date.now(), preload };
    } catch (err) {
      console.warn("autoclass: could not pick another place's answer", err);
    }
  }

  function watchReady() {
    const slot = state.watchSlot;
    if (!slot) return false;
    if (Date.now() - slot.receivedAt >= TUTOR_FOREIGN_TTL_S * 1000) {
      state.watchSlot = null; // it waited too long: let it go
      return false;
    }
    return true;
  }

  // Something to play at the next quiet moment: this room's own answer first, else another place's.
  function answerReady() {
    return state.answers.length > 0 || watchReady();
  }

  function nextAnswer() {
    if (state.answers.length) return state.answers.shift();
    if (!watchReady()) return null;
    const { item } = state.watchSlot;
    state.watchSlot = null;
    state.watched += 1;
    state.lastPull = Date.now(); // the next one is picked after a pause
    return item;
  }

  // A recorded voice: its address in R2 for a linked room, else the sound itself sent in the message.
  function audioSource(url, base64) {
    if (url) return url;
    return base64 ? `data:audio/mpeg;base64,${base64}` : "";
  }

  // An answer is ready and nothing is holding the class: play it at this scene change.
  function answerWaiting() {
    return Boolean(tutorConfig() && answerReady() && !tutorBusy && !state.ended);
  }

  function wait(run, ms) {
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, ms);
      run.wake = () => {
        clearTimeout(timer);
        resolve();
      };
    }).then(() => {
      if (run.aborted) throw ABORT;
    });
  }

  function animateVivanaSpeech(run, audio) {
    if (state.lesson?.presenter !== "vivana") return null;
    const panel = run.poll ? "poll" : run.tutor ? "tutor" : "result";
    const avatar = el(panel).querySelector(".vivana-avatar");
    const stop = () => avatar?.classList.remove("is-speaking");
    audio.addEventListener("playing", () => avatar?.classList.add("is-speaking"));
    for (const event of ["pause", "ended", "error"]) audio.addEventListener(event, stop);
    return stop;
  }

  // Plays a presenter's recorded line or an answer and resolves when it ends.
  // `onTime(progress)` follows it; a missing or broken file just resolves.
  function playClip(run, url, onTime) {
    if (!url) return Promise.resolve();
    return new Promise((resolve) => {
      const audio = new Audio(url);
      run.audio = audio;
      const stopAnimation = animateVivanaSpeech(run, audio);
      const end = () => {
        stopAnimation?.();
        resolve();
      };
      audio.addEventListener("ended", end, { once: true });
      audio.addEventListener("error", end, { once: true });
      if (onTime) audio.addEventListener("timeupdate", () => audio.duration && onTime(audio.currentTime / audio.duration));
      run.wake = end;
      audio.play().catch(end);
    }).then(() => {
      run.audio = null;
      if (run.aborted) throw ABORT;
    });
  }

  const pick = (list) => list?.[Math.floor(Math.random() * list.length)];

  // Cantonese has no spaces, so it lights up in short runs of characters.
  function answerWords(text) {
    const parts = /\s/.test(text) ? text.split(/(\s+)/) : text.match(/.{1,3}/gu) || [];
    return parts.map((part) => (/^\s+$/.test(part) ? part : `<span class="w">${escapeText(part)}</span>`)).join("");
  }

  function lightUp(progress) {
    const words = el("tutor-answer").querySelectorAll(".w");
    const lit = Math.ceil(progress * words.length * 1.02);
    words.forEach((word, i) => word.classList.toggle("on", i < lit));
  }

  const frame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  async function runTutor() {
    const tutor = tutorConfig();
    const item = nextAnswer();
    if (!tutor || !item) return;
    tutorBusy = true;
    const run = { tutor: true, aborted: false, audio: null, wake: null };
    state.quiz = run; // like a question or a poll, this holds the video
    const limit = setTimeout(skipTutor, TUTOR_MAX_S * 1000);
    clearLost();
    el("live").hidden = true; // the card owns the bottom right
    el("hands").hidden = true;
    el("btn-skip").textContent = acT("Skip answer");
    el("btn-skip").hidden = false;

    const layer = el("tutor");
    const a = tutor.anchor;
    layer.style.setProperty("--ar", `${(1920 - a.x - a.w) / 19.2}cqw`);
    layer.style.setProperty("--ab", `${(1080 - a.y - a.h) / 19.2}cqw`);
    layer.style.setProperty("--aw", `${a.w / 19.2}cqw`);
    layer.style.setProperty("--ah", `${a.h / 19.2}cqw`);
    const tommy = el("tutor-tommy");
    const tommySrc = tutor.tommyVideo || "/assets/tommy/tommy-happy.webm";
    if (state.lesson?.presenter !== "vivana" && (!tommy.getAttribute("src") || tommy.getAttribute("src") === "null")) tommy.src = tommySrc;
    el("tutor-name").textContent = item.name ? acT("{name} asks", { name: item.name }) : acT("A question");
    el("tutor-question").textContent = item.question ? `“${item.question}”` : "";
    el("tutor-answer").innerHTML = answerWords(item.answer);

    try {
      // Same size, place and colour as the small Tommy, with the live one on top of him.
      video.pause();
      layer.classList.remove("is-open", "is-text", "is-fading");
      layer.hidden = false;
      tommy.currentTime = 0;
      tommy.play().catch(() => {});
      await frame();
      layer.classList.add("is-open");
      // One answer straight after another needs no new opening line.
      const leadIn = playClip(run, Date.now() - state.answerEnded < 2500 ? "" : pick(tutor.leadIns));
      leadIn.catch(() => {}); // an abort during the next wait is handled there
      await wait(run, 450);
      layer.classList.add("is-text");
      await leadIn;
      // Tommy says the question again, so the whole room hears what was asked.
      const questionSrc = audioSource(item.questionAudioUrl, item.questionAudioContent);
      if (questionSrc) await playClip(run, questionSrc);
      await wait(run, 700); // time to read the question
      const answerSrc = audioSource(item.audioUrl, item.audioContent);
      if (answerSrc) {
        await playClip(run, answerSrc, lightUp);
      } else {
        // The voice failed: the words still light up, at reading speed.
        const words = el("tutor-answer").querySelectorAll(".w").length;
        for (let i = 1; i <= words; i += 1) {
          lightUp(i / words);
          await wait(run, 380);
        }
        await wait(run, 1500);
      }
      lightUp(1);
      await wait(run, 500);
      // "Back to our lesson" is for the last one: not with another answer ready, or still being made in Q&A time.
      const more = state.answers.length > 0 || (state.qaOpen && [...state.hands.keys()].some((id) => id !== item.id));
      if (!more) await playClip(run, pick(tutor.leadOuts));
    } catch (error) {
      if (error !== ABORT) console.warn("autoclass: could not answer", error);
    }
    clearTimeout(limit);
    try {
      await closeTutor(run, layer, tommy, item);
    } catch (error) {
      console.warn("autoclass: could not close the answer card cleanly", error);
    } finally {
      // Whatever went wrong, the card goes and the class carries on.
      tutorBusy = false;
      state.answerEnded = state.askNews = Date.now();
      hideTutor();
      if (state.quiz === run) {
        state.quiz = null;
        state.hands.delete(item.id);
        renderHands();
        el("btn-skip").hidden = true;
        if (state.liveMode) notifyLiveDone();
        else if (!state.ended && !video.ended) video.play().catch(() => {}); // play() on a finished video would start it over
      }
    }
  }

  function hideTutor() {
    el("tutor").hidden = true;
    el("tutor-tommy").pause();
  }

  async function closeTutor(run, layer, tommy, item) {
    run.closing = true;
    run.aborted = false; // the closing steps always play out
    run.audio?.pause();
    layer.classList.remove("is-text");
    await wait(run, 250);
    layer.classList.remove("is-open");
    await wait(run, 650);
    // Back at the small Tommy's size: the video starts again and the card fades into him.
    layer.classList.add("is-fading");
    state.quiz = null;
    if (!item.foreign) state.answered += 1; // another place's answer does not use up this room's own questions
    state.hands.delete(item.id);
    renderHands();
    el("btn-skip").hidden = true;
    if (state.liveMode) notifyLiveDone();
    else if (!state.ended && !video.ended) video.play().catch(() => {}); // play() on a finished video would start it over
    void syncAsking();
    await wait(run, 350);
  }

  function skipTutor() {
    const run = state.quiz;
    if ((!run?.tutor && !run?.result) || run.closing) return;
    run.aborted = true;
    run.audio?.pause();
    run.wake?.();
  }

  // ---- Results: after a question's scene has revealed the answer, the page pauses once more and
  // shows how the class answered, while Uncle Tommy says a few things about it. His lines are all
  // recorded when the lesson is built (cues.json `analysis`, many per situation) and
  // public/autoclass-analysis.js only picks which to play, so there is no waiting and nothing is
  // made up in class. The page fades in over the paused video and out again before it plays on. ----

  const RESULT_MAX_S = 60; // like an answer, the results never hold the class longer than this
  const extra0 = (names) => (names.length > RESULT_NAMES_MAX ? RESULT_NAMES_MAX - 1 : RESULT_NAMES_MAX);
  const RESULT_NAMES_MAX = 15; // the board fills the screen's left side: five across, three down
  let resultBusy = false;

  // Emoji are a distraction while the class is watching, so the phones' emoji bar is open only
  // while the results page is up: the class has just answered and has something to react to.
  // ("I don't get it" stays on all through the lesson.)
  let emojiOpen = false;
  function setEmojiOpen(open) {
    if (open === emojiOpen || !state.socket) return;
    emojiOpen = open;
    emit("set_emoji", { open }).catch(() => {
      emojiOpen = !open;
    });
  }

  // True once the video reaches the pause point of the question that was just answered. If it is
  // long past (the class was rewound or skipped on), the results are dropped instead of shown late.
  function resultDue() {
    const pending = state.pendingResult;
    if (!pending || state.quiz || state.ended || video.paused) return false;
    const at = pending.cue.result.at;
    if (video.currentTime > at + 2) {
      if (pending.watchLater) phonesToWatch();
      state.pendingResult = null;
      return false;
    }
    return video.currentTime >= at;
  }

  function setAnchor(element, tutor) {
    const a = tutor?.anchor || { x: 1600, y: 735, w: 276, h: 324 };
    element.style.setProperty("--ar", `${(1920 - a.x - a.w) / 19.2}cqw`);
    element.style.setProperty("--ab", `${(1080 - a.y - a.h) / 19.2}cqw`);
    element.style.setProperty("--aw", `${a.w / 19.2}cqw`);
    element.style.setProperty("--ah", `${a.h / 19.2}cqw`);
  }

  function resultOptions(cue) {
    if (cue.speak) return SPEAK_OPTIONS;
    if (cue.ask) return ASK_OPTIONS;
    if (cue.spell) return SPELL_OPTIONS;
    return cue.exercise.items[0].options;
  }

  const RESULT_SILENT_COLOR = "#cfc8da";

  function t(key, vars, fallback) {
    const text = typeof uiT === "function" ? uiT(key, vars) : key;
    return text === key ? fallback : text;
  }

  function initialsOf(name) {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    return parts.slice(0, 2).map((part) => [...part][0]?.toUpperCase() || "").join("") || "?";
  }

  // Laid out like the host's quiz results: the question and its answer, then a donut of how the
  // class answered, and the students who got it right.
  function renderResult(cue, payload, summary) {
    const item = cue.exercise.items?.[0];
    const speak = !!cue.speak;
    const ask = !!cue.ask;
    const spell = !!cue.spell;
    const colors = typeof LANGO_MCQ_OPTION_COLORS !== "undefined" ? LANGO_MCQ_OPTION_COLORS : ["#E838A8", "#FFE566", "#5C3A9E", "#45E0E8"];
    el("result-tag").textContent = speak ? acT("Speaking results") : spell ? acT("Spelling race") : t("mcq.resultsTitle", null, "Results");
    el("result-question").textContent = speak
      ? `“${cue.speak.sentence}”`
      : ask
        ? cue.ask.question
        : spell
          ? cue.spell.words.map((w) => `${w.emoji} ${w.word}`).join("  ·  ")
          : item.title;

    const options = resultOptions(cue);
    const letterOf = (option, index) => (speak || ask || spell ? option.letter : `${option.letter || String.fromCharCode(65 + index)}.`);
    const right = options[payload.correctIndex];
    const correct = el("result-correct");
    correct.hidden = speak || !right;
    const hardest = spell ? hardestWord(payload) : null;
    if (spell) {
      // The word the class found hardest is worth a look; if everyone got every word, nothing is.
      correct.hidden = !hardest;
      if (hardest) {
        el("result-correct-text").innerHTML = `${escapeText(acT("Hardest word: "))}<span class="result-correct-highlight">${escapeText(`${hardest.emoji || ""} ${hardest.word}`.trim())}</span>`;
      }
    } else if (ask) {
      el("result-correct-text").innerHTML = `${escapeText(t("mcq.correctAnswer", null, "Correct Answer:"))} <span class="result-correct-highlight">${escapeText(cue.ask.answer)}</span>`;
    } else if (!speak && right) {
      el("result-correct-text").innerHTML = `${escapeText(t("mcq.correctAnswer", null, "Correct Answer:"))} <span class="result-correct-letter">${escapeText(letterOf(right, payload.correctIndex))}</span> <span class="result-correct-highlight">${escapeText(right.text)}</span>`;
    }

    const rows = options.map((option, index) => ({
      letter: letterOf(option, index),
      text: option.text,
      count: summary.counts[index] || 0,
      color: colors[index % colors.length],
      right: !speak && index === payload.correctIndex,
    }));
    // Students who did not answer are a grey slice of their own: it is not a wrong answer.
    if (summary.silent > 0) rows.push({ letter: "–", text: acT("No answer"), count: summary.silent, color: RESULT_SILENT_COLOR, silent: true });

    const whole = Math.max(rows.reduce((sum, row) => sum + row.count, 0), 1);
    let offset = 0;
    const stops = rows.map((row) => {
      const start = offset;
      offset += (row.count / whole) * 100;
      return `${row.color} ${start}% ${offset}%`;
    });
    const donut = el("result-donut");
    donut.style.setProperty("--donut-fill", offset ? stops.join(", ") : `${RESULT_SILENT_COLOR} 0% 100%`);
    el("result-donut-label").textContent = t("mcq.totalResponses", null, "Total Responses");
    el("result-total").textContent = String(summary.answered);
    el("result-distribution-title").textContent = t("mcq.answerDistribution", null, "Answer Distribution");
    const countLabel = (n) => (n === 1 ? t("mcq.responseCountOne", { n }, `${n} Response`) : t("mcq.responseCount", { n }, `${n} Responses`));
    el("result-legend").innerHTML = rows
      .map((row, i) => `<li class="result-legend-item${row.right ? " is-right" : ""}${row.silent ? " is-silent" : ""}" style="--i: ${i}">
        <span class="result-legend-dot" style="--dot-color: ${row.color}"></span>
        <span class="result-legend-letter">${escapeText(row.letter)}</span>
        <span class="result-legend-copy">${escapeText(row.text)}</span>
        <strong>${escapeText(countLabel(row.count))}</strong></li>`)
      .join("");

    // Only the ones who got it right are named: nobody is named for a mistake or a silence. A race
    // names its top spellers, most words first, with how many each spelled.
    const names = spell
      ? (payload.results || [])
        .filter((r) => r && r.solved > 0 && r.name)
        .sort((a, b) => b.solved - a.solved)
        .map((r) => ({ name: String(r.name), label: `${r.name} · ${r.solved}` }))
      : (payload.results || []).filter((r) => r && r.correct && r.name).map((r) => ({ name: String(r.name), label: String(r.name) }));
    const got = el("result-got");
    got.hidden = !names.length;
    const count = el("result-got-count");
    count.hidden = !summary.total;
    count.textContent = `${speak ? summary.answered : summary.right} / ${summary.total}`;
    if (names.length) {
      el("result-got-title").textContent = speak ? acT("🌟 Great speaking") : spell ? acT("🏆 Top spellers") : t("mcq.correctResponses", null, "Correct Responses");
      const shown = names.slice(0, extra0(names));
      const extra = names.length - shown.length;
      const cells = shown.length + (extra ? 1 : 0);
      el("result-got-grid").style.setProperty("--cols", String(Math.min(cells, 5)));
      el("result-got-grid").innerHTML =
        shown
          .map(({ name, label }, i) => `<div class="result-got-student" style="--i: ${i}" title="${escapeText(label)}">
            <span class="result-got-avatar">${escapeText(initialsOf(name))}</span><span class="result-got-name">${escapeText(label)}</span></div>`)
          .join("") +
        (extra ? `<div class="result-got-student" style="--i: ${shown.length}"><span class="result-got-avatar is-more">+${extra}</span></div>` : "");
    }
    el("result-caption").textContent = "";
  }

  // The word fewest students spelled (most wrong tries breaks a tie), or null when everyone who
  // took part spelled every word.
  function hardestWord(payload) {
    const tried = (payload.results || []).filter((r) => r.answerIndex !== null).length;
    const words = (payload.words || []).filter((w) => w.right < tried || w.misses > 0);
    if (!tried || !words.length) return null;
    return words.reduce((worst, w) => (w.right < worst.right || (w.right === worst.right && w.misses > worst.misses) ? w : worst));
  }

  // ---- Tommy's moods on the results page: calm while he waits, happy while he talks, and cheering
  // (arms wide) when he celebrates a good result. Each is a short loop (public/assets/tommy/),
  // made from the Lottie animations the team supplied. ----

  const TOMMY_MOODS = {
    neutral: "/assets/tommy/tommy-neutral.webm",
    happy: "/assets/tommy/tommy-happy.webm",
    excited: "/assets/tommy/tommy-excited.webm",
  };
  const moodVideos = [];

  function preloadTommyMoods() {
    if (state.lesson?.presenter === "vivana" || moodVideos.length) return;
    for (const src of Object.values(TOMMY_MOODS)) {
      const v = document.createElement("video");
      v.preload = "auto";
      v.muted = true;
      v.src = src;
      moodVideos.push(v);
    }
  }

  function setTommyMood(mood) {
    if (state.lesson?.presenter === "vivana") return;
    const v = el("result-tommy");
    const src = TOMMY_MOODS[mood];
    if (!src) return;
    if (!v.src.endsWith(src)) v.src = src;
    v.play().catch(() => {});
  }

  async function sayLine(run, line) {
    const caption = el("result-caption");
    caption.classList.add("is-swapping");
    await wait(run, 200);
    caption.textContent = line.text;
    caption.classList.remove("is-swapping");
    const started = Date.now();
    setTommyMood(run.speakMood || "happy");
    for (const url of line.urls?.length ? line.urls : [line.url]) await playClip(run, url);
    setTommyMood("neutral");
    // If the recording is missing the words still stay long enough to read.
    const left = Math.max(1800, line.text.length * 55) - (Date.now() - started);
    if (left > 0) await wait(run, left);
    await wait(run, 250);
  }

  // ---- Results sound: when the answers come in, a short sound that matches how the class did.
  // A fanfare when everyone got it, a bright chime when most did, and something warm and
  // rising when it was hard: never a buzzer, so a wrong answer never feels like a telling-off.
  // The chimes are made here (Web Audio); the fanfare, the ding and the applause are sound files. ----

  const RESULT_SOUND_FILES = {
    fanfare: { src: "/assets/soundeffect/login_success.mp3", volume: 0.4 },
    ding: { src: "/assets/soundeffect/user_correct_answer.mp3", volume: 0.55 },
    // Applause made with earshot (MIT): big, medium and soft. They are equally loud in the files,
    // so the volume sets how big the room sounds.
    applauseBig: { src: "/assets/soundeffect/applause-big.mp3", volume: 0.7 },
    applauseMid: { src: "/assets/soundeffect/applause-mid.mp3", volume: 0.55 },
    applauseSoft: { src: "/assets/soundeffect/applause-soft.mp3", volume: 0.4 },
  };
  // Notes (Hz) and when each starts (s): a bright run up, a softer two-note lift, a warm rise.
  const RESULT_CHIMES = {
    sparkle: [[784, 0], [988, 0.09], [1175, 0.18], [1568, 0.27]],
    lift: [[523, 0], [659, 0.16], [784, 0.32]],
    warm: [[392, 0], [494, 0.22], [587, 0.44], [784, 0.7]],
  };
  const RESULT_SOUNDS = {
    allRight: ["fanfare", "sparkle", "applauseBig"],
    singleRight: ["fanfare", "sparkle", "applauseBig"],
    mostRight: ["ding", "lift", "applauseMid"],
    mixed: ["lift", "applauseSoft"],
    mostWrong: ["warm", "applauseSoft"],
    noneRight: ["warm"],
    singleWrong: ["warm"],
    warmup: ["sparkle", "applauseMid"],
    everyoneIn: ["fanfare", "ding", "sparkle", "applauseSoft"],
  };
  let resultAudioContext = null;

  // Create and unlock the Web Audio context inside a user gesture so countdown ticks, chimes
  // and gongs play reliably in Chrome and Safari instead of staying suspended.
  function unlockSfx() {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      resultAudioContext ||= new Ctor();
      if (resultAudioContext.state === "suspended") resultAudioContext.resume().catch(() => {});
      return resultAudioContext;
    } catch {
      return null;
    }
  }
  window.addEventListener("pointerdown", unlockSfx, { passive: true });
  window.addEventListener("keydown", unlockSfx, { passive: true });

  function sfxMuted() {
    return false;
  }

  function playGoChime() {
    if (sfxMuted()) return;
    playChime([[587, 0], [880, 0.08]], { decay: 0.45, level: 1.35 });
  }

  function playHandBell() {
    if (sfxMuted()) return;
    playChime([[1047, 0], [1319, 0.09]], { decay: 0.5, level: 1.25 });
  }

  // Answering countdown ticks: crisp alternating tick-tock above 5s, punchy rising urgent beeps
  // for 5..1 (with a double-beep on 3..1), and a clear double-chime gong when time hits 0.
  function playCountdownTick(left) {
    if (sfxMuted()) return;
    try {
      const ctx = unlockSfx();
      if (!ctx) return;
      const now = ctx.currentTime + 0.01;
      if (left === 0) {
        playChime([[880, 0], [659, 0.12]], { decay: 0.7, level: 1.6 });
        return;
      }
      if (left <= 5) {
        const pitches = [1175, 1046, 932, 830, 740]; // 1..5 -> rising urgency as left drops
        const freq = pitches[left - 1] || 880;
        const hits = left <= 3 ? [0, 0.14] : [0];
        for (const offset of hits) {
          for (const [mult, amp, type] of [[1, 0.36, "triangle"], [2, 0.12, "sine"]]) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq * mult, now + offset);
            gain.gain.setValueAtTime(0.0001, now + offset);
            gain.gain.linearRampToValueAtTime(amp, now + offset + 0.008);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.14);
            osc.connect(gain).connect(ctx.destination);
            osc.start(now + offset);
            osc.stop(now + offset + 0.16);
          }
        }
        return;
      }
      // Crisp clock tick-tock above 5s so the countdown feels alive without tiring the ear
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(left % 2 === 0 ? 880 : 660, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch {
      /* no Web Audio */
    }
  }

  function playResultSound(situation) {
    if (sfxMuted()) return;
    for (const name of RESULT_SOUNDS[situation] || []) {
      if (RESULT_SOUND_FILES[name]) {
        const { src, volume } = RESULT_SOUND_FILES[name];
        const audio = new Audio(src);
        audio.volume = volume;
        audio.play().catch(() => {});
      } else if (RESULT_CHIMES[name]) {
        playChime(RESULT_CHIMES[name]);
      }
    }
  }

  // One answer came in: a short bright pop that climbs as more students answer. When the last one
  // is in: a ding and a run of bells.
  function playAnswerSound(answered, total, before = 0) {
    if (answered >= total) {
      playResultSound("everyoneIn");
      return;
    }
    const base = 620 + 640 * (answered / total);
    playChime([[base, 0], [base * 1.5, 0.06]], { decay: 0.35, level: 1.4 });
    // Crossing half way: a quick "level up" run of notes on top of the pop.
    if (before / total < 0.5 && answered / total >= 0.5) {
      playChime([[523, 0.1], [659, 0.18], [784, 0.26], [1047, 0.34]], { decay: 0.5, level: 1.2 });
    }
  }

  function playChime(notes, { decay = 1.1, level = 1 } = {}) {
    try {
      resultAudioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const ctx = resultAudioContext;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const start = ctx.currentTime + 0.05;
      for (const [freq, at] of notes) {
        // A soft bell: a sine with a little of its octave, a quick attack and a long fade.
        for (const [mult, amp] of [[1, 0.18 * level], [2, 0.05 * level]]) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = freq * mult;
          gain.gain.setValueAtTime(0, start + at);
          gain.gain.linearRampToValueAtTime(amp, start + at + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + at + decay);
          osc.connect(gain).connect(ctx.destination);
          osc.start(start + at);
          osc.stop(start + at + decay + 0.1);
        }
      }
    } catch {
      /* no Web Audio: the results just show */
    }
  }

  async function runResult() {
    const { cue, payload, watchLater } = state.pendingResult;
    state.pendingResult = null;
    if (watchLater) phonesToWatch();
    const tutor = tutorConfig();
    const run = { result: true, aborted: false, audio: null, wake: null, cue };
    state.quiz = run; // like a question, this holds the video
    resultBusy = true;
    const limit = setTimeout(skipTutor, (cue.ask ? RESULT_MAX_S + 45 : RESULT_MAX_S) * 1000 /* an open question also reads out the best answers */);
    clearLost();
    el("live").hidden = true;
    el("hands").hidden = true;
    el("btn-skip").textContent = acT("Skip results");
    el("btn-skip").hidden = false;

    const layer = el("result");
    const tommy = el("result-tommy");
    let lines = [];

    const warm = unmarked(cue);
    try {
      video.pause();
      // If this loop was late the video has run a little into the next scene: go back to the answer.
      if (video.currentTime > cue.result.at) video.currentTime = cue.result.at;
      // A warm-up shows only the answers Tommy reads out by name; with none picked it just plays on.
      if (warm) {
        const h = state.highlights;
        if (h?.cue === cue) await Promise.race([h.ready, wait(run, HIGHLIGHTS_WAIT_MS)]);
        if (!h || h.cue !== cue || !h.picks?.length) {
          state.highlights = null;
          throw ABORT;
        }
      }
      const options = resultOptions(cue);
      const analysis = window.LangoAutoclassAnalysis;
      const summary = analysis.summarize(payload.results, options.length, payload.correctIndex);
      layer.classList.toggle("vivana-cheers", state.lesson?.presenter === "vivana"
        && !cue.ask && ["allRight", "singleRight", "mostRight"].includes(summary.situation));
      // Speaking has its own lines: nothing there may sound like a mistake.
      const banks = (cue.speak ? state.lesson.speakAnalysis : state.lesson.analysis) || {};
      lines = state.picker && !warm
        ? analysis.plan(summary, banks, cue.result.wrong || {}, state.picker, { questionKey: cue.result.key }).lines
        : [];
      renderResult(cue, payload, summary);
      if (warm) el("result-tag").textContent = `${cue.ask.open ? "💬" : "👋"} ${cue.ask.tag || (cue.ask.open ? acT("Share") : acT("Warm-up"))}`;
      setAnchor(layer, tutor);
      setTommyMood("neutral");
      layer.classList.remove("is-open", "is-revealed", "is-step-2");
      layer.classList.toggle("is-warmup", warm);
      // Students who got it right get a page of their own, after the question and the donut.
      const board = !warm && !el("result-got").hidden;
      if (board) askCheer(payload);
      layer.classList.toggle("is-step-1", board);
      layer.hidden = false;
      tommy.hidden = false;
      tommy.currentTime = 0;
      tommy.play().catch(() => {});
      await frame();
      layer.classList.add("is-open");
      setEmojiOpen(true);
      await wait(run, 450);
      // The donut sweeps round and the answers come in one after another.
      layer.classList.add("is-revealed");
      if (!board) playResultSound(warm ? "warmup" : summary.situation);
      await wait(run, 1100);
      if (!board) {
        for (const line of lines) await sayLine(run, line);
        if (cue.ask) await sayHighlights(run, cue);
        if (!lines.length && !warm) await wait(run, 5000); // no recordings: the bars alone, for a few seconds
      } else {
        // Page 1: how the class answered. Tommy leads in and talks about the wrong answers or the
        // silent friends; the line about how the class did waits for the students on page 2.
        const cheer = lines.find((line) => line.kind === summary.situation);
        const first = lines.filter((line) => line !== cheer);
        for (const line of first) await sayLine(run, line);
        if (!first.length) await wait(run, 4000);
        await wait(run, 500);
        // Page 2: the question fades out, the students who got it right fill the screen.
        el("result-caption").textContent = "";
        layer.classList.remove("is-step-1");
        layer.classList.add("is-step-2");
        // A good result is cheered with arms wide; otherwise he stays warm.
        run.speakMood = ["allRight", "singleRight", "mostRight"].includes(summary.situation) ? "excited" : "happy";
        setTommyMood(run.speakMood);
        playResultSound(summary.situation);
        await wait(run, 1300);
        if (cheer) await sayLine(run, cheer);
        await sayCheer(run);
        if (cue.ask) await sayHighlights(run, cue);
        if (!cheer) await wait(run, 3500);
        await wait(run, 2200); // time to find your own name
      }
      await wait(run, 600);
    } catch (error) {
      if (error !== ABORT) console.warn("autoclass: could not show the results", error);
    }
    clearTimeout(limit);
    run.closing = true;
    run.aborted = false; // the closing steps always play out
    run.audio?.pause();
    setEmojiOpen(false);
    try {
      layer.classList.remove("is-open");
      await wait(run, 450);
    } catch {
      /* closing never stops half way */
    } finally {
      resultBusy = false;
      hideResult();
      if (state.quiz === run) {
        state.quiz = null;
        el("btn-skip").hidden = true;
        // A scene change: a waiting answer plays now, then the lesson goes on.
        if (!state.ended) {
          if (state.liveMode) notifyLiveDone();
          else if (answerWaiting()) void runTutor();
          else video.play().catch(() => {});
        }
      }
    }
  }

  function hideResult() {
    el("result").hidden = true;
    el("result-tommy").pause();
  }

  // ---- Emoji reactions: each one floats up from the bottom of the frame and fades. ----

  const MAX_FLOATING = 40;
  let floating = 0;
  let reactionSeq = 0;

  function showReaction({ emoji, name } = {}) {
    if (!emoji || floating >= MAX_FLOATING || el("stage").hidden) return;
    floating += 1;
    reactionSeq += 1;
    const item = document.createElement("div");
    item.className = "reaction-float";
    // Spread along the right edge so it stays clear of the question, the bars and the live strip text.
    const lane = (reactionSeq * 37) % 100;
    item.style.left = `${76 + lane * 0.18}%`;
    item.style.setProperty("--drift", `${((reactionSeq * 53) % 7) - 3}cqw`);
    item.innerHTML = `<span class="reaction-emoji">${escapeText(emoji)}</span>${name ? `<span class="reaction-name">${escapeText(name)}</span>` : ""}`;
    item.addEventListener("animationend", () => {
      item.remove();
      floating -= 1;
    }, { once: true });
    el("reactions").appendChild(item);
  }

  // ---- "I don't get it": how many students pressed it lately, and a replay of that part. ----

  const LOST_WINDOW_MS = 20000; // one press counts this long (join-reactions.js LOST_HOLD_MS)
  const REPLAY_LEAD_S = 10; // students press a little after they got lost
  const lost = new Map(); // playerId -> when their press stops counting
  let lostSince = 0; // video time of the first press in this batch
  let lostTicker = null;

  function onLost({ playerId } = {}) {
    if (!playerId || state.quiz || state.ended || video.ended || el("stage").hidden) return;
    if (!lost.size) lostSince = video.currentTime;
    lost.set(playerId, Date.now() + LOST_WINDOW_MS);
    renderLost();
  }

  function renderLost() {
    const now = Date.now();
    for (const [playerId, until] of lost) if (until <= now) lost.delete(playerId);
    const count = lost.size;
    el("lost").hidden = !count;
    if (count) {
      el("lost-text").textContent = count === 1 ? acT("1 student doesn't get this part") : acT("{n} students don't get this part", { n: count });
      if (!lostTicker) lostTicker = setInterval(renderLost, 1000);
    } else {
      clearInterval(lostTicker);
      lostTicker = null;
    }
  }

  function clearLost() {
    lost.clear();
    renderLost();
  }

  // Go back to a little before the first press, but never past the last question.
  function replayLostPart() {
    if (state.quiz || state.ended || !lost.size) return;
    const lastCue = state.lesson.cues[state.cueIndex - 1];
    const floor = lastCue ? lastCue.resumeAt ?? lastCue.at : 0;
    video.currentTime = Math.max(floor, lostSince - REPLAY_LEAD_S);
    clearLost();
    video.play().catch(() => {});
  }

  // `fill` (0 to 1) is how far the strip's bar is filled: the answers in so far.
  function setLive(text, timer, isResult = false, fill = 0) {
    const live = el("live");
    live.hidden = !text;
    live.classList.toggle("is-result", !!isResult);
    setLiveFill(fill);
    if (!timer || isResult) clearLiveCountdown();
    el("live-text").textContent = text;
    el("live-timer").textContent = timer;
    document.querySelector(".live-phone").hidden = !!isResult;
  }

  function updateLiveCountdown(left, remainingMs, totalMs, changed) {
    const live = el("live");
    const timerEl = el("live-timer");
    const pct = totalMs > 0 ? Math.max(0, Math.min(100, (remainingMs / totalMs) * 100)) : 0;
    live.style.setProperty("--cd", `${pct.toFixed(2)}%`);
    live.dataset.urgency = left <= 0 ? "zero" : left <= 3 ? "crit" : left <= 5 ? "warn" : "calm";
    timerEl.textContent = String(left);
    if (changed) {
      timerEl.classList.remove("is-tick");
      void timerEl.offsetWidth;
      timerEl.classList.add("is-tick");
    }
  }

  function clearLiveCountdown() {
    const live = el("live");
    live.style.setProperty("--cd", "0%");
    delete live.dataset.urgency;
    el("live-timer")?.classList.remove("is-tick");
  }

  function setLiveFill(fill) {
    const live = el("live");
    const share = Math.max(0, Math.min(1, Number(fill) || 0));
    live.style.setProperty("--fill", `${Math.round(share * 100)}%`);
    live.dataset.level = share >= 1 ? "full" : share >= 0.5 ? "mid" : "low";
  }

  // The video is over, but a student's question may still be waiting for its answer (asked in the last
  // scene, so the answer was not ready before the video ran out). Every question Tommy heard gets its
  // answer before the final board: no new questions are taken, the answers still being made are waited
  // for (FINISH_WAIT_S at most, so one lost job cannot hold the class), and each is played in turn.
  const FINISH_WAIT_S = 45;
  async function answerLastQuestions() {
    if (!tutorConfig() || state.finishing) return;
    state.finishing = true;
    void syncAsking();
    const until = Date.now() + FINISH_WAIT_S * 1000;
    while (!state.ended) {
      if (answerReady() && !tutorBusy) {
        await runTutor();
      } else if (tutorBusy || (state.hands.size && Date.now() < until)) {
        await new Promise((resolve) => setTimeout(resolve, 400));
      } else {
        break;
      }
    }
  }

  async function onVideoEnded() {
    if (state.ended) return;
    state.sync?.done();
    await answerLastQuestions();
    if (state.ended) return;
    try {
      await emit("end_room_exercise", { exerciseId: WATCH_EXERCISE().id, exerciseType: "video" });
    } catch {
      /* the board still shows */
    }
    showFinalBoard();
    if (params.get("whatsapp") === "1") void endRoomQuietly();
  }

  // The demo page's classes (?whatsapp=1) end their room by themselves once the final board is up, so the phones
  // move on to the class-ended screen, with each student's report and its WhatsApp ticket (worker/report-whatsapp.js).
  // Otherwise the room stays open after the lesson and the phones never get there. The board stays on the big screen.
  async function endRoomQuietly() {
    if (state.ended || !state.roomId) return;
    state.ended = true;
    clearInterval(hostSaveTimer);
    forgetHost();
    try {
      if (PUBLIC) await api(PUBLIC_ROOM_URL, { method: "DELETE", body: { roomId: state.roomId, hostKey: state.hostKey } });
      else await api("/api/session/end", { method: "POST", body: { roomId: state.roomId, class: state.classItem, user: state.user } });
    } catch {
      /* the room may already be gone */
    }
  }

  function fitFinalBoard() {
    el("final").style.setProperty("--final-scale", String(el("frame").clientWidth / 1280));
  }
  window.addEventListener("resize", fitFinalBoard);

  // The host's own end-of-round leaderboard: podium for the top three, a sheet for the rest.
  // ---- Room card: the QR code and room code in the top right while the class runs. ----

  // The QR code never folds away or hides: someone who comes in late can always scan in.
  function showRoomCard() {
    el("roomcard").hidden = false;
  }

  function showFinalBoard() {
    clearInterval(hostSaveTimer);
    forgetHost(); // the class is over: a refresh must not offer to go back into it
    // Inside the demo page (autoclass-demo.html): tell it the class is over, so it can count down to the next.
    if (window.parent !== window) window.parent.postMessage({ type: "autoclass-ended", lesson: LESSON }, location.origin);
    el("roomcard").hidden = true;
    const rows = [...state.totals.entries()].map(([id, r]) => ({ id, name: r.name, score: r.score }));
    const board = el("final");
    board.hidden = false;
    fitFinalBoard();
    el("live").hidden = true;
    clearLost();
    el("final-cheer").textContent = t("leaderboard.tommyCheer", null, "Great work, class!");
    el("final-wa").hidden = params.get("whatsapp") !== "1";
    showExerciseLeaderboards({
      exerciseLeaderboard: rows,
      semesterLeaderboard: [],
      exerciseListEl: el("final-list"),
      semesterListEl: el("final-list-overall"),
      exerciseWrapEl: el("final-board"),
      semesterWrapEl: el("final-board-overall"),
    });
    if (el("host-leaderboard-title").textContent === "leaderboard.exerciseResults") {
      el("host-leaderboard-title").textContent = acT("Class complete!");
    }
  }

  async function endClass() {
    if (!confirm(acT("End this class for everyone?"))) return;
    state.ended = true;
    clearInterval(hostSaveTimer);
    forgetHost();
    setEmojiOpen(false);
    skipTutor();
    state.sync?.done();
    state.livePlayer?.stop();
    notifyLiveDone(null);
    video.pause();
    try {
      if (PUBLIC) await api(PUBLIC_ROOM_URL, { method: "DELETE", body: { roomId: state.roomId, hostKey: state.hostKey } });
      else await api("/api/session/end", { method: "POST", body: { roomId: state.roomId, class: state.classItem, user: state.user } });
    } catch {
      /* the room may already be gone */
    }
    state.socket?.disconnect();
    showFinalBoard();
    el("btn-end").hidden = true;
    el("btn-pause").hidden = true;
  }

  function togglePause() {
    if (state.quiz) return; // a question is already holding the video
    if (state.sync) {
      // Everyone pauses together, when the group says so (onSyncChange).
      if (state.sync.leads) state.sync.pause(!syncPaused).catch((err) => console.warn("autoclass: pause", err));
      return;
    }
    if (state.liveMode) {
      state.livePlayer?.togglePause();
      return;
    }
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }

  video.addEventListener("play", () => (el("btn-pause").textContent = acT("Pause")));
  video.addEventListener("pause", () => (el("btn-pause").textContent = acT("Play")));
  video.addEventListener("ended", onVideoEnded);
  el("open-room").addEventListener("click", openRoom);
  el("start-class").addEventListener("click", startClass);
  el("btn-pause").addEventListener("click", togglePause);
  el("btn-skip").addEventListener("click", () => {
    if (state.quiz?.tutor || state.quiz?.result) skipTutor();
    else if (state.quiz?.poll) finishPoll(state.quiz.cue);
    else if (state.quiz?.spell) finishSpell(state.quiz.cue, null);
    else if (state.quiz?.appliance) finishAppliance(state.quiz.cue);
    else if (state.quiz?.speak) finishSpeak(state.quiz.cue, false);
    else finishCue(null);
  });
  el("btn-end").addEventListener("click", endClass);
  el("btn-music").addEventListener("click", toggleMusic);
  el("lobby-music").addEventListener("click", toggleMusic);
  el("group-retry").addEventListener("click", () => void joinGroup());
  if (/^\d{4}$/.test(params.get("group") || "")) el("group-code").value = params.get("group");
  if (/^(1|true|yes)$/i.test(params.get("sync") || "")) el("group-sync").checked = true;
  if ((params.get("group") || "").trim().toLowerCase() === "off") {
    el("group-code").disabled = true;
    el("group-code").placeholder = acT("Off");
  }
  el("scene-music").addEventListener("click", toggleMusic);

  init();
})();
