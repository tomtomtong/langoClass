// Lango admin (newcms role "admin", sees every school). The Worker decides who is an admin; this page
// only keeps the token and asks /api/lango/admin/me whether it is still valid.
(() => {
  const TOKEN_KEY = "lango_admin_token";
  const state = { token: sessionStorage.getItem(TOKEN_KEY) || "", user: null };
  const $ = (sel) => document.querySelector(sel);

  async function api(path, options = {}) {
    const res = await fetch(path, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
        ...(options.headers || {}),
      },
    });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { message: text };
    }
    if (!res.ok) {
      const err = new Error(data?.message || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function show(loggedIn) {
    const loginScreen = $("#screen-cms-login");
    loginScreen.classList.toggle("active", !loggedIn);
    loginScreen.hidden = loggedIn;
    $("#app-shell").hidden = !loggedIn;
    if (!loggedIn) return;
    const u = state.user || {};
    const name = [u.firstName || u.first_name, u.lastName || u.last_name].filter(Boolean).join(" ") || u.username || "Admin";
    $("#admin-label").textContent = name;
    $("#admin-name").textContent = `Hi, ${name}`;
    if (location.hash === "#settings" || /^#(openrouter|inworld|video)$/.test(location.hash)) openScreen("settings");
    else if (/^#(logs|danger|people|assignments|lessons|tokens|family)$/.test(location.hash)) openScreen(location.hash.slice(1));
    $("#admin-school").textContent = "Lango admin · every school";
  }

  function go(screen) {
    document.querySelectorAll(".app-main > .screen").forEach((el) => el.classList.toggle("active", el.id === `screen-${screen}`));
    document.querySelectorAll(".sidebar-nav .nav-link").forEach((el) => el.classList.toggle("active", el.dataset.nav === screen));
  }

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  let directory = null;

  async function loadDirectory() {
    $("#directory-error").textContent = "";
    try {
      directory = (await api("/api/lango/admin/directory")).schools || [];
    } catch (err) {
      if (err.status === 401 || err.status === 403) return signOut();
      directory = [];
      $("#directory-error").textContent = err.message;
    }
    const sel = $("#teachers-school");
    sel.innerHTML = '<option value="">All schools</option>' + directory.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join("");
    $("#assign-school").innerHTML = '<option value="">Choose a school</option>' + directory.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join("");
    renderDirectory();
  }

  function teacherName(t) {
    return t.nameZh || t.nameEn || t.username || t.email || "—";
  }

  function renderDirectory() {
    if (!directory) return;
    const sum = (f) => directory.reduce((n, s) => n + f(s), 0);
    $("#stat-schools").textContent = directory.length;
    $("#stat-teachers").textContent = sum((s) => s.teachers.length);
    $("#stat-classes").textContent = sum((s) => s.classes.length);
    $("#stat-students").textContent = sum((s) => s.studentCount);

    const sq = $("#schools-search").value.trim().toLowerCase();
    const schools = directory.filter((s) => !sq || `${s.name} ${s.id}`.toLowerCase().includes(sq));
    $("#schools-body").innerHTML = schools.length
      ? schools
          .map(
            (s) => `<tr class="admin-row" data-school="${esc(s.id)}" tabindex="0"><td><strong>${esc(s.name)}</strong><br><span class="hint">${esc(s.id)}${s.partial ? " · some data missing" : ""}</span></td><td>${s.teachers.length}</td><td>${s.classes.length}</td><td>${s.studentCount}</td></tr>`,
          )
          .join("")
      : '<tr><td colspan="4" class="empty">No schools found.</td></tr>';

    const tq = $("#teachers-search").value.trim().toLowerCase();
    const schoolFilter = $("#teachers-school").value;
    const rows = [];
    for (const s of directory) {
      if (schoolFilter && s.id !== schoolFilter) continue;
      for (const t of s.teachers) {
        if (tq && !`${teacherName(t)} ${t.username || ""} ${t.email || ""}`.toLowerCase().includes(tq)) continue;
        rows.push(`<tr><td><strong>${esc(teacherName(t))}</strong><br><span class="hint">${esc(t.email || "")}</span></td><td>${esc(t.username || "")}</td><td>${esc(s.name)}</td><td>${esc(t.classIds.join(", ") || "—")}</td><td><button type="button" class="btn small" data-view-as="${esc(t.id)}" data-school="${esc(s.id)}">View</button></td></tr>`);
      }
    }
    $("#teachers-body").innerHTML = rows.length ? rows.join("") : '<tr><td colspan="5" class="empty">No teachers found.</td></tr>';
  }

  function openSchool(id) {
    $("#teachers-school").value = id;
    renderDirectory();
    $("#teachers-head").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  $("#teachers-body").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-view-as]");
    if (!btn) return;
    btn.disabled = true;
    try {
      const data = await api("/api/lango/admin/view-as", {
        method: "POST",
        body: JSON.stringify({ schoolId: btn.dataset.school, teacherId: btn.dataset.viewAs }),
      });
      sessionStorage.setItem("lango_view_as", JSON.stringify({ token: data.token, user: data.user, adminName: $("#admin-label").textContent }));
      location.href = "/cms.html";
    } catch (err) {
      btn.disabled = false;
      $("#directory-error").textContent = err.message;
      go("people");
    }
  });
  $("#schools-search").addEventListener("input", renderDirectory);
  $("#teachers-search").addEventListener("input", renderDirectory);
  $("#teachers-school").addEventListener("change", renderDirectory);
  $("#schools-body").addEventListener("click", (e) => {
    const row = e.target.closest("[data-school]");
    if (row) openSchool(row.dataset.school);
  });
  $("#schools-body").addEventListener("keydown", (e) => {
    const row = e.target.closest("[data-school]");
    if (row && e.key === "Enter") openSchool(row.dataset.school);
  });

  // ── Course assignment: one community course → chosen teachers (one request each) ──
  const assign = { courses: null, listingId: null, picked: new Map() };

  async function loadAssignCourses() {
    if (assign.courses) return renderAssign();
    try {
      assign.courses = (await api("/api/lango/admin/community")).courses || [];
    } catch (err) {
      assign.courses = [];
      $("#assign-error").textContent = err.message;
    }
    renderAssign();
  }

  function renderAssign() {
    const q = $("#assign-course-search").value.trim().toLowerCase();
    const courses = (assign.courses || []).filter((c) => !q || `${c.name} ${c.description}`.toLowerCase().includes(q));
    $("#assign-courses").innerHTML = courses.length
      ? courses
          .map(
            (c) => `<label class="assign-item"><input type="radio" name="assign-course" value="${esc(c.id)}"${String(assign.listingId) === String(c.id) ? " checked" : ""}><span><strong>${esc(c.name)}</strong><br><span class="hint">${esc(c.exerciseCount)} exercises · by ${esc(c.authorName)}</span></span></label>`,
          )
          .join("")
      : '<p class="empty">No community courses found.</p>';

    const schoolId = $("#assign-school").value;
    const school = (directory || []).find((s) => s.id === schoolId);
    $("#assign-teachers").innerHTML = school
      ? school.teachers.length
        ? school.teachers
            .map(
              (t) => `<label class="assign-item"><input type="checkbox" data-teacher="${esc(t.id)}" data-name="${esc(teacherName(t))}"${assign.picked.has(String(t.id)) ? " checked" : ""}><span><strong>${esc(teacherName(t))}</strong><br><span class="hint">${esc(t.username || "")}</span></span></label>`,
            )
            .join("")
        : '<p class="empty">This school has no teachers.</p>'
      : '<p class="empty">Choose a school first.</p>';

    const n = assign.picked.size;
    const course = (assign.courses || []).find((c) => String(c.id) === String(assign.listingId));
    $("#assign-summary").textContent = course && n ? `Give “${course.name}” to ${n} teacher${n === 1 ? "" : "s"}.` : "Pick a course and at least one teacher.";
    $("#assign-go").disabled = !(course && n);
  }

  async function runAssign() {
    const btn = $("#assign-go");
    const list = $("#assign-results");
    const course = (assign.courses || []).find((c) => String(c.id) === String(assign.listingId));
    if (!course || !assign.picked.size) return;
    btn.disabled = true;
    list.innerHTML = "";
    let done = 0;
    for (const [id, name] of [...assign.picked]) {
      const li = document.createElement("li");
      li.textContent = `${name}: …`;
      list.appendChild(li);
      try {
        const res = await api("/api/lango/admin/assign", { method: "POST", body: JSON.stringify({ listingId: course.id, teacherId: id }) });
        li.textContent = `${name}: ${res.alreadyCopied ? "already had it" : "done"}`;
        done += 1;
      } catch (err) {
        li.textContent = `${name}: failed — ${err.message}`;
        li.className = "error";
      }
    }
    $("#assign-summary").textContent = `Finished: ${done} of ${assign.picked.size} teachers.`;
    btn.disabled = false;
  }

  $("#assign-course-search").addEventListener("input", renderAssign);
  $("#assign-courses").addEventListener("change", (e) => {
    assign.listingId = e.target.value;
    renderAssign();
  });
  $("#assign-school").addEventListener("change", renderAssign);
  $("#assign-teachers").addEventListener("change", (e) => {
    const box = e.target.closest("[data-teacher]");
    if (!box) return;
    if (box.checked) assign.picked.set(box.dataset.teacher, box.dataset.name);
    else assign.picked.delete(box.dataset.teacher);
    renderAssign();
  });
  $("#assign-all").addEventListener("click", () => {
    document.querySelectorAll("#assign-teachers [data-teacher]").forEach((b) => assign.picked.set(b.dataset.teacher, b.dataset.name));
    renderAssign();
  });
  $("#assign-go").addEventListener("click", runAssign);


  // ── Settings: speech, AI models, video API, student data (/api/config, admin only) ──
  async function cfgApi(path, options = {}) {
    return api(path, {
      method: options.method,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  }
  function renderTtsRouting(data) {
    const routing = data.ttsRouting || {};
    const classroom = routing.classroom || {};
    const elderly = routing.elderly || {};
    const classroomEl = $("#config-tts-classroom");
    const elderlyEl = $("#config-tts-elderly");
    const currentEl = $("#config-tts-current");
    if (classroomEl) {
      classroomEl.textContent = `${classroom.provider || "Inworld"} · ${classroom.model || "—"} · voice ${classroom.voice || "—"}`;
    }
    if (elderlyEl) {
      elderlyEl.textContent = `${elderly.provider || "OpenRouter"} · ${elderly.model || "—"} · voice ${elderly.voice || "—"}`;
    }
    if (currentEl) {
      const current = routing.current || {};
      const app = routing.currentVariant === "elderly" ? "HK Elderly" : "Classroom";
      currentEl.textContent = `${app} (${current.provider || "—"} · ${current.model || "—"} · voice ${current.voice || "—"})`;
    }
  }

  function renderConfig(data) {
    $("#config-tts-provider").value = data.gameplayTtsProvider || "";
    $("#config-elevenlabs-voice").value = data.elevenlabsVoiceId || "";
    $("#config-elevenlabs-stability").value = data.elevenlabsStability ?? 0.5;

    renderTtsRouting(data);

    $("#config-inworld-stt-model").value = data.inworldSttModelSaved || "";
    $("#config-inworld-stt-model-effective").textContent = data.effectiveInworldSttModel || "—";
    $("#config-inworld-stt-model-env-default").textContent = data.inworldSttModelEnvDefault || "—";
    $("#config-openrouter-generate-model").value = data.openrouterGenerateModelSaved || "";
    $("#config-openrouter-generate-model-effective").textContent =
      data.effectiveOpenRouterGenerateModel || "—";
    $("#config-openrouter-generate-model-env-default").textContent =
      data.openrouterGenerateModelEnvDefault || "—";

    $("#config-openrouter-tts-model").value = data.openrouterTtsModelSaved || "";
    $("#config-openrouter-tts-model-effective").textContent =
      data.effectiveOpenRouterTtsModel || "—";
    $("#config-openrouter-tts-model-env-default").textContent =
      data.openrouterTtsModelEnvDefault || "—";

    $("#config-video-generator-url").value = data.videoGeneratorApiUrlSaved || "";
    $("#config-video-generator-url-effective").textContent =
      data.effectiveVideoGeneratorApiUrl || "—";
    $("#config-video-generator-url-env-default").textContent =
      data.videoGeneratorApiUrlEnvDefault || "—";

    renderStudentDatabaseStats(data.studentDatabase);
  }

  function renderStudentDatabaseStats(stats) {
    const studentCount = stats?.studentCount ?? 0;
    const recordCount = stats?.recordCount ?? 0;
    $("#config-student-db-count").textContent = String(studentCount);
    $("#config-student-db-records").textContent = String(recordCount);
  }

  async function saveSpeechSettings() {
    const btn = $("#btn-config-save-tts");
    $("#config-tts-error").textContent = "";
    $("#config-tts-status").textContent = "";
    const stabilityInput = $("#config-elevenlabs-stability");
    stabilityInput.removeAttribute("aria-invalid");
    if (!stabilityInput.value.trim() || !stabilityInput.reportValidity()) {
      stabilityInput.setAttribute("aria-invalid", "true");
      $("#config-tts-error").textContent = "Enter stability between 0 and 1.";
      return;
    }
    btn.disabled = true;
    try {
      const data = await cfgApi("/api/config", {
        method: "PUT",
        body: {
          gameplayTtsProvider: $("#config-tts-provider").value,
          elevenlabsVoiceId: $("#config-elevenlabs-voice").value.trim(),
          elevenlabsStability: Number(stabilityInput.value),
        },
      });
      renderConfig(data);
      $("#config-tts-preview").pause();
      $("#config-tts-preview").hidden = true;
      $("#config-tts-status").textContent = `Speech settings saved: ${data.effectiveGameplayTtsProvider}.`;
    } catch (err) {
      $("#config-tts-error").textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  }

  async function testSpeechSettings() {
    const btn = $("#btn-config-test-tts");
    const preview = $("#config-tts-preview");
    preview.pause();
    preview.hidden = true;
    $("#config-tts-error").textContent = "";
    $("#config-tts-status").textContent = "Generating speech sample…";
    btn.disabled = true;
    try {
      const data = await cfgApi("/api/config/test-gameplay-tts", { method: "POST", body: {} });
      preview.src = `data:audio/mpeg;base64,${data.audioContent}`;
      preview.hidden = false;
      $("#config-tts-status").textContent = `Speech test succeeded (${data.provider}, ${data.latencyMs} ms). Press play to listen.`;
    } catch (err) {
      $("#config-tts-status").textContent = "";
      $("#config-tts-error").textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  }

  async function saveVideoGeneratorApiUrl(videoGeneratorApiUrl) {
    $("#config-video-generator-error").textContent = "";
    $("#config-video-generator-save-status").textContent = "";

    const btn = $("#btn-config-save-video-generator-url");
    btn.disabled = true;
    try {
      const data = await cfgApi("/api/config", {
        method: "PUT",
        body: { videoGeneratorApiUrl },
      });
      renderConfig(data);
      $("#config-video-generator-save-status").textContent = videoGeneratorApiUrl
        ? `Video API URL saved: ${data.effectiveVideoGeneratorApiUrl}`
        : "Saved URL cleared. Using environment default.";
    } catch (err) {
      $("#config-video-generator-error").textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  }

  const MODEL_FIELDS = {
    openrouterGenerateModel: "#config-openrouter-generate-model",
    inworldSttModel: "#config-inworld-stt-model",
    openrouterTtsModel: "#config-openrouter-tts-model",
  };

  async function saveModels({ reset = false } = {}) {
    $("#config-models-error").textContent = "";
    $("#config-models-status").textContent = "";
    const body = {};
    for (const [name, selector] of Object.entries(MODEL_FIELDS)) {
      if (reset) $(selector).value = "";
      body[name] = $(selector).value.trim();
    }

    const btn = $(reset ? "#btn-config-reset-models" : "#btn-config-save-models");
    btn.disabled = true;
    try {
      const data = await cfgApi("/api/config", { method: "PUT", body });
      renderConfig(data);
      $("#config-models-status").textContent = reset ? "Models reset to defaults." : "Models saved.";
    } catch (err) {
      $("#config-models-error").textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  }

  async function loadConfig() {
    $("#config-error").textContent = "";
    const data = await cfgApi("/api/config");
    renderConfig(data);
  }

  async function clearStudentDatabase() {
    const stats = {
      studentCount: Number($("#config-student-db-count").textContent) || 0,
      recordCount: Number($("#config-student-db-records").textContent) || 0,
    };

    if (!stats.studentCount && !stats.recordCount) {
      $("#config-student-db-status").textContent = "Student database is already empty.";
      $("#config-student-db-error").textContent = "";
      return;
    }

    // The typed word is the confirmation (the button stays locked until it matches).
    if ($("#config-student-db-confirm").value.trim() !== "DELETE") return;

    $("#config-student-db-error").textContent = "";
    $("#config-student-db-status").textContent = "";

    const btn = $("#btn-config-clear-student-db");
    btn.disabled = true;
    try {
      const data = await cfgApi("/api/config/clear-student-database", { method: "POST" });
      renderStudentDatabaseStats(data.studentDatabase);
      $("#config-student-db-confirm").value = "";
      const cleared = data.cleared || {};
      $("#config-student-db-status").textContent =
        `Cleared ${cleared.students ?? 0} student profile${cleared.students === 1 ? "" : "s"} ` +
        `and ${cleared.records ?? 0} score record${cleared.records === 1 ? "" : "s"}.`;
    } catch (err) {
      $("#config-student-db-error").textContent = err.message;
    } finally {
      btn.disabled = $("#config-student-db-confirm").value.trim() !== "DELETE";
    }
  }
  $("#config-student-db-confirm").addEventListener("input", (e) => {
    $("#btn-config-clear-student-db").disabled = e.target.value.trim() !== "DELETE";
  });

  // ── System logs: the same /api/logs the old log.html read, signed in with this admin token ──
  const logs = { offset: 0, entries: [], categoriesLoaded: false, timer: null };
  const LOG_PAGE = 100;

  async function loadLogs({ more = false } = {}) {
    $("#logs-error").textContent = "";
    if (!logs.categoriesLoaded) {
      try {
        const { categories } = await api("/api/logs/categories");
        $("#logs-category").innerHTML = '<option value="">All categories</option>' + categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
        logs.categoriesLoaded = true;
      } catch (err) {
        if (err.status === 401 || err.status === 403) return signOut();
      }
    }
    if (!more) {
      logs.offset = 0;
      logs.entries = [];
    }
    const params = new URLSearchParams({ limit: String(LOG_PAGE), offset: String(logs.offset) });
    for (const [key, el] of [["category", "#logs-category"], ["level", "#logs-level"], ["q", "#logs-search"]]) {
      const value = $(el).value.trim();
      if (value) params.set(key, value);
    }
    try {
      const data = await api(`/api/logs?${params}`);
      logs.entries.push(...(data.entries || []));
      logs.offset = logs.entries.length;
      renderLogs(data.total || 0);
    } catch (err) {
      if (err.status === 401 || err.status === 403) return signOut();
      $("#logs-error").textContent = err.message;
    }
  }

  function renderLogs(total) {
    $("#logs-summary").textContent = `Showing ${logs.entries.length} of ${total}.`;
    $("#logs-more").hidden = logs.entries.length >= total;
    $("#logs-body").innerHTML = logs.entries.length
      ? logs.entries
          .map((e) => {
            const when = e.ts ? new Date(e.ts).toLocaleString("en-HK", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "";
            const level = String(e.level || "info");
            const meta = e.meta && Object.keys(e.meta).length ? `<details><summary class="hint">Details</summary><pre>${esc(JSON.stringify(e.meta, null, 2))}</pre></details>` : "";
            return `<tr class="log-${esc(level)}"><td class="hint">${esc(when)}</td><td>${esc(e.category)}</td><td>${esc(level)}</td><td><strong>${esc(e.action)}</strong><br>${esc(e.message)}${meta}</td></tr>`;
          })
          .join("")
      : '<tr><td colspan="4" class="empty">No log entries match.</td></tr>';
  }

  $("#logs-refresh").addEventListener("click", () => loadLogs());
  $("#logs-more").addEventListener("click", () => loadLogs({ more: true }));
  $("#logs-category").addEventListener("change", () => loadLogs());
  $("#logs-level").addEventListener("change", () => loadLogs());
  $("#logs-search").addEventListener("input", () => {
    clearTimeout(logs.timer);
    logs.timer = setTimeout(() => loadLogs(), 300);
  });

  // ── Autoclass lessons: every teacher's lessons, and taking one down (worker/autoclass-api.js) ──
  let lessonList = null;

  async function loadLessons() {
    $("#lessons-error").textContent = "";
    try {
      lessonList = (await api("/api/autoclass/lessons")).lessons || [];
    } catch (err) {
      if (err.status === 401) return signOut();
      lessonList = [];
      $("#lessons-error").textContent = err.status === 404 ? "Autoclass is switched off on this server." : err.message;
    }
    renderLessons();
  }

  function teacherLabel(id) {
    for (const s of directory || []) {
      const t = s.teachers.find((x) => String(x.id) === String(id));
      if (t) return `${teacherName(t)} · ${s.name}`;
    }
    return `#${id}`;
  }

  function renderLessons() {
    if (!lessonList) return;
    const q = $("#lessons-search").value.trim().toLowerCase();
    const rows = lessonList.filter((l) => !q || `${l.title} ${l.id} ${teacherLabel(l.teacherId)}`.toLowerCase().includes(q));
    $("#lessons-body").innerHTML = rows.length
      ? rows
          .map((l) => {
            const status = l.takenDown ? `<strong class="error">Taken down</strong>${l.takenDown.reason ? `<br><span class="hint">${esc(l.takenDown.reason)}</span>` : ""}` : "Live";
            const play = !l.takenDown ? ` <a class="btn small ghost" href="/autoclass.html?lesson=${encodeURIComponent(l.id)}&group=off" target="_blank" rel="noopener">Play</a>` : "";
            const act = l.takenDown
              ? `<button type="button" class="btn small" data-takedown="${esc(l.id)}" data-down="0">Put back</button>`
              : `<button type="button" class="btn small cms-danger" data-takedown="${esc(l.id)}" data-down="1">Take down</button>`;
            return `<tr><td><strong>${esc(l.title || l.id)}</strong><br><span class="hint">${esc(l.id)}</span></td><td>${esc(teacherLabel(l.teacherId))}</td><td>${esc(l.language)}</td><td>${esc(l.scenes)}</td><td>${status}</td><td class="row" style="gap:0.4rem;flex-wrap:nowrap">${act}${play}</td></tr>`;
          })
          .join("")
      : '<tr><td colspan="6" class="empty">No lessons found.</td></tr>';
  }

  $("#lessons-search").addEventListener("input", renderLessons);
  $("#lessons-body").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-takedown]");
    if (!btn) return;
    const down = btn.dataset.down === "1";
    let reason = "";
    if (down) {
      reason = window.prompt("Why take this lesson down? (Shown to admins only.)", "") ?? null;
      if (reason === null) return;
    }
    btn.disabled = true;
    try {
      await api(`/api/autoclass/lessons/${encodeURIComponent(btn.dataset.takedown)}/takedown`, { method: "POST", body: JSON.stringify({ down, reason }) });
      await loadLessons();
    } catch (err) {
      btn.disabled = false;
      $("#lessons-error").textContent = err.message;
    }
  });

  // ── Autoclass tokens: allowances, grants and history (worker/autoclass-tokens.js) ──
  const tokens = { accounts: null, settings: { defaultMonthly: 0 }, open: null, ledger: [] };
  const KIND_LABELS = { refill: "Monthly refill", render: "Render", ai: "Written with AI", refund: "Refund", grant: "Given by admin", allowance: "Allowance changed" };

  async function loadTokens() {
    $("#tokens-error").textContent = "";
    try {
      if (!directory) await loadDirectory();
      const data = await api("/api/autoclass/tokens");
      tokens.accounts = data.accounts || [];
      tokens.settings = data.settings || { defaultMonthly: 0 };
    } catch (err) {
      if (err.status === 401) return signOut();
      tokens.accounts = [];
      $("#tokens-error").textContent = err.status === 404 ? "Autoclass is switched off on this server." : err.message;
    }
    $("#tokens-default").value = tokens.settings.defaultMonthly;
    $("#tokens-default-note").textContent = "A new default counts from each teacher's next refill.";
    renderTokens();
  }

  // Every teacher in the directory, with their account if they have one, then accounts of anyone else.
  function tokenRows() {
    const byId = new Map((tokens.accounts || []).map((a) => [String(a.teacherId), a]));
    const rows = [];
    for (const s of directory || []) {
      for (const t of s.teachers) {
        const id = String(t.id);
        rows.push({ id, label: `${teacherName(t)} · ${s.name}`, account: byId.get(id) || null });
        byId.delete(id);
      }
    }
    for (const [id, account] of byId) rows.push({ id, label: `#${id}`, account });
    return rows;
  }

  function renderTokens() {
    if (!tokens.accounts) return;
    const q = $("#tokens-search").value.trim().toLowerCase();
    const def = tokens.settings.defaultMonthly;
    const rows = tokenRows().filter((r) => !q || `${r.label} ${r.id}`.toLowerCase().includes(q));
    $("#tokens-body").innerHTML = rows.length
      ? rows
          .map(({ id, label, account }) => {
            const a = account || { monthly: null, allowanceLeft: def, extra: 0, balance: def };
            const history =
              tokens.open === id
                ? `<tr class="tokens-history"><td colspan="6">${
                    tokens.ledger.length
                      ? `<table class="admin-table"><thead><tr><th>When</th><th>What</th><th>Tokens</th><th>Balance</th><th>Note</th></tr></thead><tbody>${tokens.ledger
                          .map((row) => `<tr><td>${esc(new Date(row.at).toLocaleString())}</td><td>${esc(KIND_LABELS[row.kind] || row.kind)}</td><td>${row.amount > 0 ? "+" : ""}${esc(row.amount)}</td><td>${esc(row.balance)}</td><td>${esc(row.note || "")}</td></tr>`)
                          .join("")}</tbody></table>`
                      : '<p class="hint">No history yet.</p>'
                  }</td></tr>`
                : "";
            return `<tr data-token-teacher="${esc(id)}"><td><strong>${esc(label)}</strong>${account ? "" : '<br><span class="hint">No account yet</span>'}</td>
              <td><input type="number" min="0" step="1" class="tokens-monthly" value="${a.monthly == null ? "" : esc(a.monthly)}" placeholder="Default (${esc(def)})" style="max-width:8rem" /></td>
              <td>${esc(a.allowanceLeft)}</td><td>${esc(a.extra)}</td><td><strong>${esc(a.balance)}</strong></td>
              <td class="row" style="gap:0.4rem;flex-wrap:nowrap"><button type="button" class="btn small" data-token-act="save">Save</button><button type="button" class="btn small" data-token-act="grant">Give tokens</button><button type="button" class="btn small ghost" data-token-act="history">${tokens.open === id ? "Hide history" : "History"}</button></td></tr>${history}`;
          })
          .join("")
      : '<tr><td colspan="6" class="empty">No teachers found.</td></tr>';
  }

  $("#tokens-search").addEventListener("input", renderTokens);
  $("#tokens-default-save").addEventListener("click", async () => {
    $("#tokens-error").textContent = "";
    try {
      await api("/api/autoclass/tokens/settings", { method: "PUT", body: JSON.stringify({ defaultMonthly: Number($("#tokens-default").value) }) });
      await loadTokens();
      $("#tokens-default-note").textContent = "Saved. It counts from each teacher's next refill.";
    } catch (err) {
      $("#tokens-error").textContent = err.message;
    }
  });
  $("#tokens-body").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-token-act]");
    const row = btn?.closest("[data-token-teacher]");
    if (!row) return;
    const id = row.dataset.tokenTeacher;
    const path = `/api/autoclass/tokens/${encodeURIComponent(id)}`;
    $("#tokens-error").textContent = "";
    btn.disabled = true;
    try {
      if (btn.dataset.tokenAct === "history") {
        tokens.open = tokens.open === id ? null : id;
        tokens.ledger = tokens.open ? (await api(`${path}/ledger`)).ledger || [] : [];
      } else if (btn.dataset.tokenAct === "save") {
        const value = row.querySelector(".tokens-monthly").value.trim();
        await api(path, { method: "PUT", body: JSON.stringify({ monthly: value === "" ? null : Number(value) }) });
        await loadTokens();
        return;
      } else {
        const amount = window.prompt("How many tokens to give? (A negative number takes some back.)", "100");
        if (amount === null) return;
        const reason = window.prompt("Why? The teacher sees this in their history.", "");
        if (reason === null) return;
        await api(`${path}/grant`, { method: "POST", body: JSON.stringify({ amount: Number(amount), reason }) });
        if (tokens.open === id) tokens.ledger = (await api(`${path}/ledger`)).ledger || [];
        await loadTokens();
        return;
      }
      renderTokens();
    } catch (err) {
      $("#tokens-error").textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  });

  // ── Play at home: the families' lessons and their free times (worker/family-shelf.js) ──
  const family = { lessons: [], freeTimes: [], now: 0, found: null };
  const HK = { timeZone: "Asia/Hong_Kong" };
  const hkTime = (ms) => new Date(ms).toLocaleString("en-GB", { ...HK, weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  // A datetime-local value is read as Hong Kong time, wherever the admin is (no summer time there).
  const fromHkInput = (value) => Date.parse(`${value}:00+08:00`);
  const familyTitle = (id) => (lessonList || []).find((l) => l.id === id)?.title || id;

  function familySay(text = "", error = "") {
    $("#family-status").textContent = text;
    $("#family-error").textContent = error;
  }

  async function loadFamily() {
    try {
      const [shelf] = await Promise.all([api("/api/family-shelf"), lessonList ? null : loadLessons()]);
      Object.assign(family, shelf);
      renderFamily();
    } catch (err) {
      if (err.status === 401) return signOut();
      familySay("", err.message);
    }
  }

  // How it is used (worker/family-usage.js). Numbers only: no names, answers or recordings are kept.
  const LIMIT_NAMES = {
    family_plays: "lessons a day for one family",
    visitor_plays: "lessons an hour from one address, not signed in",
    open_plays: "lessons an hour for everyone not signed in",
    open_recordings: "recordings a day for everyone not signed in",
    lesson_recordings: "recordings in one lesson",
    day_recordings: "recordings a day for one family",
    lesson_replies: "AI answers in one lesson",
    day_replies: "AI answers a day for one family",
  };
  async function loadReport() {
    try {
      const r = await api(`/api/family-shelf/report?days=${$("#family-days").value}`);
      if (!lessonList) await loadLessons();
      const n = (value) => Number(value || 0).toLocaleString("en-GB");
      const share = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : "–");
      const each = (part, whole) => (whole ? (part / whole).toFixed(1) : "–");
      const table = (heads, rows) => `<div class="paper" style="margin-top:1rem;overflow-x:auto"><table class="admin-table"><thead><tr>${heads.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
      const { total: all, ways } = r;
      const limits = Object.entries(r.limits).map(([kind, times]) => `${esc(LIMIT_NAMES[kind] || kind)}: ${n(times)}`);
      const facts = [
        ["Lessons started", n(all.starts), `${n(all.starts - all.signedIn)} not signed in, ${n(all.signedIn)} signed in. One player: ${n(all.solo)}`],
        ["Played to the end", share(all.finished, all.starts), `${n(all.finished)} of ${n(all.starts)}`],
        ["How they could play", "", `Open to everyone ${n(ways.open)}, free time ${n(ways.free)}, Lango Plus ${n(ways.plus)}, bought or given ${n(ways.owned)}`],
        ["Families that played", n(all.families), "Signed in"],
        ["New families", n(r.families.added), `Of them, ${n(r.families.addedBought)} bought a lesson and ${n(r.families.addedPlus)} have Lango Plus now (free trials count)`],
        ["Lessons bought", n(r.bought.n), `${n(r.bought.coins)} Lango Coin. Refunds: ${n(r.refunds.n)} (${n(r.refunds.coins)})`],
        ["AI use in a lesson", each(all.recordings, all.starts), `recordings listened to on average, and ${each(all.replies, all.starts)} AI answers. In total ${n(all.recordings)} and ${n(all.replies)}`],
        ["Stopped by a limit", limits.length ? "" : "Never", limits.join("<br>")],
      ];
      const lessons = r.lessons.map((l) => [`<strong>${esc(familyTitle(l.lessonId))}</strong>`, n(l.starts), share(l.finished, l.starts), each(l.recordings, l.starts), each(l.replies, l.starts), n(l.bought)]);
      const days = r.daily.filter((d) => d.starts || d.families).reverse().map((d) => [esc(d.day), n(d.starts), share(d.finished, d.starts), n(d.families)]);
      $("#family-report").innerHTML =
        table(["", "", ""], facts.map(([what, value, more]) => [what, `<strong>${value}</strong>`, more])).replace(/<thead>.*?<\/thead>/, "") +
        (lessons.length ? table(["Lesson", "Started", "To the end", "Recordings each", "AI answers each", "Bought"], lessons) : "") +
        (days.length ? `<details style="margin-top:1rem"><summary>Day by day</summary>${table(["Day", "Started", "To the end", "New families"], days)}</details>` : "");
    } catch (err) {
      if (err.status === 401) return signOut();
      $("#family-report").innerHTML = `<p class="error">${esc(err.message)}</p>`;
    }
  }
  $("#family-days").addEventListener("change", loadReport);

  function renderFamily() {
    const onShelf = new Set(family.lessons.map((l) => l.lessonId));
    const running = (id) => family.freeTimes.find((time) => time.lessonId === id && time.startsAt <= family.now && time.endsAt > family.now);
    const tick = (l, key, label) => `<input type="checkbox" data-family="${esc(l.lessonId)}" data-key="${key}" ${l[key] ? "checked" : ""} aria-label="${esc(`${label}: ${familyTitle(l.lessonId)}`)}" />`;
    $("#family-lessons").innerHTML = family.lessons.length
      ? family.lessons
          .map((l) => {
            const who = l.open ? "open" : l.tier;
            const now = !l.shown ? "Hidden" : l.open ? "Open to everyone" : running(l.lessonId) ? "<strong>Free now</strong>" : l.coins ? "On sale" : l.tier === "standard" ? "Plus only" : "Shut";
            const choice = (value, label) => `<option value="${value}" ${who === value ? "selected" : ""}>${label}</option>`;
            return `<tr><td><strong>${esc(familyTitle(l.lessonId))}</strong><br><span class="hint">${esc(l.lessonId)}</span></td><td><select data-family="${esc(l.lessonId)}" data-key="who" aria-label="${esc(`Who can play: ${familyTitle(l.lessonId)}`)}">${choice("open", "Anyone")}${choice("standard", "Plus or coins")}${choice("special", "Coins only")}</select></td><td><input type="number" min="0" max="100000" step="1" value="${l.coins || ""}" placeholder="None" data-family="${esc(l.lessonId)}" data-key="coins" aria-label="${esc(`Price in Lango Coin: ${familyTitle(l.lessonId)}`)}" ${l.open ? "disabled" : ""} /></td><td>${tick(l, "solo", "One player")}</td><td>${tick(l, "shown", "Shown")}</td><td>${now}</td><td><button type="button" class="btn small cms-danger" data-family-remove="${esc(l.lessonId)}">Remove</button></td></tr>`;
          })
          .join("")
      : '<tr><td colspan="7" class="empty">No lessons yet. Add one below.</td></tr>';
    const options = (list) => '<option value="">Choose a lesson</option>' + list.map(([id, title]) => `<option value="${esc(id)}">${esc(title)}</option>`).join("");
    $("#family-add-lesson").innerHTML = options((lessonList || []).filter((l) => !l.takenDown && !onShelf.has(l.id)).map((l) => [l.id, l.title || l.id]));
    const picked = $("#family-time-lesson").value;
    $("#family-time-lesson").innerHTML = options(family.lessons.filter((l) => !l.open).map((l) => [l.lessonId, familyTitle(l.lessonId)]));
    $("#family-time-lesson").value = picked;
    const given = $("#family-gift-lesson").value;
    $("#family-gift-lesson").innerHTML = options(family.lessons.map((l) => [l.lessonId, familyTitle(l.lessonId)]));
    $("#family-gift-lesson").value = given;
    const status = (time) => (time.endsAt <= family.now ? "Ended" : time.startsAt <= family.now ? "<strong>Free now</strong>" : "Coming");
    const times = [...family.freeTimes].sort((a, b) => (a.endsAt <= family.now) - (b.endsAt <= family.now) || a.startsAt - b.startsAt);
    $("#family-times").innerHTML = times.length
      ? times
          .map((time) => {
            const label = time.startsAt > family.now ? "Remove" : "End now";
            const act = time.endsAt > family.now ? `<button type="button" class="btn small cms-danger" data-free-time="${time.id}" data-label="${label}">${label}</button>` : "";
            return `<tr><td>${esc(familyTitle(time.lessonId))}</td><td>${esc(hkTime(time.startsAt))}</td><td>${esc(hkTime(time.endsAt))}</td><td>${status(time)}</td><td>${act}</td></tr>`;
          })
          .join("")
      : '<tr><td colspan="5" class="empty">No free times yet.</td></tr>';
  }

  async function changeFamily(path, options, said) {
    try {
      const res = await api(`/api/family-shelf${path}`, options);
      await loadFamily();
      familySay(typeof said === "function" ? said(res) : said);
      return true;
    } catch (err) {
      if (err.status === 401) return signOut();
      await loadFamily();
      familySay("", err.message);
      return false;
    }
  }

  $("#family-lessons").addEventListener("change", (e) => {
    const { family: id, key } = e.target.dataset;
    if (!id) return;
    const { value, checked } = e.target;
    const change = key === "who" ? (value === "open" ? { open: true } : { open: false, tier: value }) : key === "coins" ? { coins: Number(value) || 0 } : { [key]: checked };
    changeFamily(`/lessons/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(change) }, "Saved.");
  });
  $("#family-lessons").addEventListener("click", (e) => {
    const id = e.target.closest("[data-family-remove]")?.dataset.familyRemove;
    if (!id || !window.confirm(`Take “${familyTitle(id)}” off Play at home? Its coming free times are removed too.`)) return;
    changeFamily(`/lessons/${encodeURIComponent(id)}`, { method: "DELETE" }, "Removed.");
  });
  $("#family-add").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = $("#family-add-lesson").value;
    if (id) changeFamily(`/lessons/${encodeURIComponent(id)}`, { method: "PUT", body: "{}" }, "Added. Families with Lango Plus can play it now. Set a price to sell it too.");
  });
  $("#family-time").addEventListener("submit", async (e) => {
    e.preventDefault();
    const body = { lessonId: $("#family-time-lesson").value, startsAt: fromHkInput($("#family-time-start").value), endsAt: fromHkInput($("#family-time-end").value) };
    const done = await changeFamily("/free-times", { method: "POST", body: JSON.stringify(body) }, ({ overlaps }) => (overlaps?.length ? `Scheduled. Note: ${overlaps.map((time) => familyTitle(time.lessonId)).join(", ")} is also free during that time.` : "Scheduled."));
    if (done) e.target.reset();
  });
  $("#family-times").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-free-time]");
    if (!btn || !window.confirm(`${btn.dataset.label} this free time?`)) return;
    changeFamily(`/free-times/${btn.dataset.freeTime}`, { method: "DELETE" }, "Done.");
  });

  // One family, found in the parent app: its plan, its coins and the lessons it has (worker/family-store.js).
  function renderFound() {
    const found = family.found;
    $("#family-found").hidden = !found;
    if (!found) return;
    const { family: who, owned } = found;
    const facts = [who.plusUntil ? `Lango Plus until ${hkTime(who.plusUntil)}` : "No Lango Plus", who.coins === null ? "" : `${who.coins} Lango Coin`, who.plays ? `${who.plays} plays, last ${hkTime(who.lastPlay)}` : "Not played yet"];
    $("#family-who").innerHTML = `<strong>${esc(who.name || "No name")}</strong> ${esc(who.contact || "")}<br><span class="hint">${facts.filter(Boolean).map(esc).join(" · ")}</span>`;
    $("#family-owned").innerHTML = owned.length
      ? owned
          .map((row) => {
            const how = row.source === "gift" ? `Gift: ${esc(row.reason || "")}` : `Bought for ${row.coins} Lango Coin`;
            const act = row.source === "gift" ? "Take back" : "Refund";
            const state = row.endedAt ? `${row.source === "gift" ? "Taken back" : "Refunded"} ${esc(hkTime(row.endedAt))}<br><span class="hint">${esc(row.endReason || "")}</span>` : `<button type="button" class="btn small cms-danger" data-owned="${row.id}">${act}</button>`;
            return `<tr><td>${esc(familyTitle(row.lessonId))}</td><td>${how}</td><td>${esc(hkTime(row.at))}</td><td>${state}</td></tr>`;
          })
          .join("")
      : '<tr><td colspan="4" class="empty">No lessons yet.</td></tr>';
  }
  async function findFamily(body) {
    family.found = await api("/api/family-shelf/families", { method: "POST", body: JSON.stringify(body) });
    renderFound();
  }
  async function onFamily(work, said) {
    $("#family-find-error").textContent = "";
    $("#family-find-status").textContent = "";
    try {
      await work();
      $("#family-find-status").textContent = said;
      return true;
    } catch (err) {
      if (err.status === 401) return signOut();
      $("#family-find-error").textContent = err.message;
      return false;
    }
  }
  $("#family-find").addEventListener("submit", (e) => {
    e.preventDefault();
    family.found = null;
    renderFound();
    onFamily(() => findFamily({ query: $("#family-query").value }), "");
  });
  $("#family-forget").addEventListener("click", async () => {
    const who = family.found?.family;
    if (!who || !window.confirm(`Delete what Lango Class keeps about ${who.name || who.contact || "this family"}? Their lessons go too, bought ones included, with no refund. This cannot be undone.`)) return;
    const done = await onFamily(() => api(`/api/family-shelf/families/${encodeURIComponent(who.familyId)}/forget`, { method: "POST", body: "{}" }), "Deleted.");
    if (!done) return;
    family.found = null;
    renderFound();
  });
  $("#family-gift").addEventListener("submit", async (e) => {
    e.preventDefault();
    const { familyId } = family.found.family;
    const btn = e.target.querySelector("button");
    btn.disabled = true;
    const done = await onFamily(async () => {
      await api("/api/family-shelf/gifts", { method: "POST", body: JSON.stringify({ familyId, lessonId: $("#family-gift-lesson").value, reason: $("#family-gift-reason").value }) });
      await findFamily({ familyId });
    }, "Given.");
    btn.disabled = false;
    if (done) e.target.reset();
  });
  $("#family-owned").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-owned]");
    const row = btn && family.found.owned.find((item) => item.id === Number(btn.dataset.owned));
    if (!row) return;
    const what = row.source === "gift" ? `Take back “${familyTitle(row.lessonId)}”?` : `Refund “${familyTitle(row.lessonId)}”? The family gets ${row.coins} Lango Coin back and loses the lesson.`;
    const reason = window.prompt(`${what} Write why.`, "");
    if (!reason?.trim()) return;
    btn.disabled = true;
    const { familyId } = family.found.family;
    await onFamily(async () => {
      await api(`/api/family-shelf/owned/${row.id}/end`, { method: "POST", body: JSON.stringify({ reason }) });
      await findFamily({ familyId });
    }, row.source === "gift" ? "Taken back." : "Refunded.");
    btn.disabled = false;
  });

  function openScreen(screen) {
    go(screen);
    if (screen === "assignments") loadAssignCourses();
    if (screen === "settings" || screen === "danger") openSettings();
    if (screen === "logs") loadLogs();
    if (screen === "lessons") loadLessons();
    if (screen === "tokens") loadTokens();
    if (screen === "family") loadFamily().then(loadReport);
  }

  let settingsLoaded = false;
  async function openSettings() {
    if (settingsLoaded) return;
    try {
      await loadConfig();
      settingsLoaded = true;
    } catch (err) {
      if (err.status === 401 || err.status === 403) return signOut();
      $("#config-error").textContent = err.message;
    }
  }

  $("#btn-config-save-models").addEventListener("click", () => saveModels());
  $("#btn-config-reset-models").addEventListener("click", () => saveModels({ reset: true }));
  $("#btn-config-save-tts").addEventListener("click", saveSpeechSettings);
  $("#btn-config-test-tts").addEventListener("click", testSpeechSettings);
  $("#btn-config-save-video-generator-url").addEventListener("click", () => {
    saveVideoGeneratorApiUrl($("#config-video-generator-url").value.trim());
  });
  $("#btn-config-reset-video-generator-url").addEventListener("click", () => {
    $("#config-video-generator-url").value = "";
    saveVideoGeneratorApiUrl("");
  });
  $("#btn-config-clear-student-db").addEventListener("click", clearStudentDatabase);

  function signOut() {
    settingsLoaded = false;
    logs.categoriesLoaded = false;
    lessonList = null;
    tokens.accounts = null;
    assign.courses = null;
    assign.picked.clear();
    directory = null;
    state.token = "";
    state.user = null;
    sessionStorage.removeItem(TOKEN_KEY);
    show(false);
  }

  async function login() {
    const username = $("#login-username").value.trim();
    const password = $("#login-password").value;
    $("#login-error").textContent = "";
    if (!username || !password) {
      $("#login-error").textContent = "Enter username and password.";
      return;
    }
    const btn = $("#btn-login");
    btn.disabled = true;
    try {
      const data = await api("/api/lango/admin/login", {
        method: "POST",
        headers: await window.LangoTurnstile?.headers?.(),
        body: JSON.stringify({ login: username, password }),
      });
      state.token = data.token;
      state.user = data.user;
      sessionStorage.setItem(TOKEN_KEY, data.token);
      $("#login-password").value = "";
      show(true);
      loadDirectory();
    } catch (err) {
      $("#login-error").textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  }

  async function restore() {
    if (!state.token) return show(false);
    try {
      const data = await api("/api/lango/admin/me");
      state.user = data.user;
      show(true);
      loadDirectory();
    } catch {
      signOut();
    }
  }

  $("#btn-login").addEventListener("click", login);
  $("#signin-form").addEventListener("keydown", (e) => {
    if (e.key === "Enter") login();
  });
  $("#btn-logout").addEventListener("click", signOut);
  document.addEventListener("click", (e) => {
    const nav = e.target.closest("[data-nav]");
    if (!nav) return;
    e.preventDefault();
    openScreen(nav.dataset.nav);
  });
  restore();
})();
