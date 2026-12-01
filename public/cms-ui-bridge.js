/**
 * Bridges the reference CMS UI to existing cms.js API handlers.
 */
(function cmsUiBridge() {
  const COMING_SOON_MSG = "Coming Soon";

  function showComingSoonToast(feature) {
    const msg = feature ? `${feature} — ${COMING_SOON_MSG}` : COMING_SOON_MSG;
    if (typeof showCmsToast === "function") showCmsToast(msg, { variant: "info" });
    else if (typeof window.alert === "function") window.alert(msg);
  }

  window.cmsComingSoon = showComingSoonToast;

  // The home page's own words, in the CMS languages (English for the rest).
  const HOME_MESSAGES = {
    en: {
      "cms.homeDash.courses": "Courses",
      "cms.homeDash.completed": "Completed",
      "cms.homeDash.classes": "Classes",
      "cms.homeDash.students": "Students",
      "cms.homeDash.avgProgress": "Avg. progress",
      "cms.homeDash.hostedWeek": "Classes hosted this week",
      "cms.homeDash.summary": "{date} · {classes} classes · {courses} courses",
      "cms.homeDash.lastHost": "Last Host · {date}",
      "cms.homeDash.noHost": "No Host yet",
      "cms.homeDash.classLineNoCount": "{percent}% complete",
      "cms.homeDash.noClasses": "No classes yet.",
      "cms.homeDash.host": "Host",
      "cms.homeDash.viewDashboard": "See progress",
      "cms.homeDash.todayTitle": "Today's classes",
      "cms.homeDash.todayHint": "Each class with where it stopped. Press Host to carry on.",
      "cms.homeDash.next": "Next: {course} · {section}",
      "cms.homeDash.nextCourse": "Next: {course}",
      "cms.homeDash.start": "Start: {course}",
      "cms.homeDash.allDone": "Every course finished",
      "cms.homeDash.noCourse": "No course for this class yet",
      "cms.homeDash.studentsN": "{n} students",
    },
    "zh-TW": {
      "cms.homeDash.courses": "課程",
      "cms.homeDash.completed": "已完成",
      "cms.homeDash.classes": "班別",
      "cms.homeDash.students": "學生",
      "cms.homeDash.avgProgress": "平均進度",
      "cms.homeDash.hostedWeek": "本週上過課的班別",
      "cms.homeDash.summary": "{date} · {classes} 個班 · {courses} 個課程",
      "cms.homeDash.lastHost": "上次上課 · {date}",
      "cms.homeDash.noHost": "未上過課",
      "cms.homeDash.classLineNoCount": "完成 {percent}%",
      "cms.homeDash.noClasses": "還沒有班別。",
      "cms.homeDash.host": "上課",
      "cms.homeDash.viewDashboard": "查看進度",
      "cms.homeDash.todayTitle": "今天的班",
      "cms.homeDash.todayHint": "每個班上次停在哪裡。按「上課」繼續。",
      "cms.homeDash.next": "下一堂：{course} · {section}",
      "cms.homeDash.nextCourse": "下一堂：{course}",
      "cms.homeDash.start": "開始：{course}",
      "cms.homeDash.allDone": "所有課程已完成",
      "cms.homeDash.noCourse": "這個班還沒有課程",
      "cms.homeDash.studentsN": "{n} 位學生",
    },
    yue: {
      "cms.homeDash.courses": "課程",
      "cms.homeDash.completed": "完成咗",
      "cms.homeDash.classes": "班別",
      "cms.homeDash.students": "學生",
      "cms.homeDash.avgProgress": "平均進度",
      "cms.homeDash.hostedWeek": "今個禮拜上過堂嘅班",
      "cms.homeDash.summary": "{date} · {classes} 個班 · {courses} 個課程",
      "cms.homeDash.lastHost": "上次上堂 · {date}",
      "cms.homeDash.noHost": "未上過堂",
      "cms.homeDash.classLineNoCount": "完成咗 {percent}%",
      "cms.homeDash.noClasses": "未有班別。",
      "cms.homeDash.host": "上堂",
      "cms.homeDash.viewDashboard": "睇進度",
      "cms.homeDash.todayTitle": "今日嘅班",
      "cms.homeDash.todayHint": "每個班上次去到邊。㩒「上堂」繼續。",
      "cms.homeDash.next": "下一堂：{course} · {section}",
      "cms.homeDash.nextCourse": "下一堂：{course}",
      "cms.homeDash.start": "開始：{course}",
      "cms.homeDash.allDone": "所有課程都完成咗",
      "cms.homeDash.noCourse": "呢個班未有課程",
      "cms.homeDash.studentsN": "{n} 個學生",
    },
    "zh-CN": {
      "cms.homeDash.courses": "课程",
      "cms.homeDash.completed": "已完成",
      "cms.homeDash.classes": "班级",
      "cms.homeDash.students": "学生",
      "cms.homeDash.avgProgress": "平均进度",
      "cms.homeDash.hostedWeek": "本周上过课的班级",
      "cms.homeDash.summary": "{date} · {classes} 个班 · {courses} 个课程",
      "cms.homeDash.lastHost": "上次上课 · {date}",
      "cms.homeDash.noHost": "还没上过课",
      "cms.homeDash.classLineNoCount": "完成 {percent}%",
      "cms.homeDash.noClasses": "还没有班级。",
      "cms.homeDash.host": "上课",
      "cms.homeDash.viewDashboard": "查看进度",
      "cms.homeDash.todayTitle": "今天的班",
      "cms.homeDash.todayHint": "每个班上次停在哪里。按「上课」继续。",
      "cms.homeDash.next": "下一堂：{course} · {section}",
      "cms.homeDash.nextCourse": "下一堂：{course}",
      "cms.homeDash.start": "开始：{course}",
      "cms.homeDash.allDone": "所有课程已完成",
      "cms.homeDash.noCourse": "这个班还没有课程",
      "cms.homeDash.studentsN": "{n} 名学生",
    },
  };
  window.LangoI18n?.addMessagesAll?.(HOME_MESSAGES);

  function homeT(key, vars) {
    const out = window.LangoI18n?.t?.(key, vars);
    if (out && out !== key) return out;
    return String(HOME_MESSAGES.en[key] || key).replace(/\{(\w+)\}/g, (_, k) => (vars && vars[k] != null ? vars[k] : ""));
  }

  function homeLocale() {
    const code = window.LangoI18n?.getLocale?.() || "en";
    return code === "yue" ? "zh-HK" : code;
  }

  const HOSTED_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatHomeDate(iso) {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString(homeLocale(), { month: "short", day: "numeric" });
  }

  function courseProgressMeta(courseId, progressMap) {
    return progressMap.get(Number(courseId)) || null;
  }

  function isCourseComplete(course, progressMap) {
    const p = courseProgressMeta(course.id, progressMap);
    if (!p) return false;
    return p.totalExercises > 0 && p.completedCount >= p.totalExercises;
  }

  // One class on the home page: how far its started courses got, and when it last had a Host.
  function summarizeClass(rows) {
    const started = rows.filter((row) => row.started);
    const percent = started.length
      ? Math.round(started.reduce((sum, row) => sum + (row.percent || 0), 0) / started.length)
      : 0;
    const times = rows.map((row) => Date.parse(row.updatedAt || "")).filter((t) => !Number.isNaN(t));
    // The server puts started courses first, latest Host first: the first unfinished one is next.
    const next = rows.find((row) => row.status !== "completed") || null;
    return {
      percent,
      lastHostAt: started.length && times.length ? new Date(Math.max(...times)).toISOString() : null,
      next,
      allDone: rows.length > 0 && !next,
    };
  }

  async function loadHomeCourseProgressMap() {
    const map = new Map();
    const classSummary = new Map();
    window.state && (window.state.homeClassSummary = classSummary);
    const classes = window.state?.classes || [];
    if (typeof api !== "function" || !classes.length) return map;
    try {
      // One request for every class: each class used to read all the courses again.
      const ids = classes.map((cl) => encodeURIComponent(cl.id)).join(",");
      const data = await api(`/api/cms/dashboard/progress?classIds=${ids}`);
      for (const entry of data.classes || []) {
        classSummary.set(String(entry.classId), summarizeClass(entry.courses || []));
        for (const row of entry.courses || []) {
          const id = Number(row.courseId);
          const prev = map.get(id);
          if (!prev || (row.percent || 0) > (prev.percent || 0)) {
            map.set(id, { ...row, classId: entry.classId });
          }
        }
      }
    } catch {
      /* optional */
    }
    window.state.homeCourseProgress = map;
    return map;
  }

  function statDisplay(value) {
    if (value === null || value === undefined || value === "") return "...";
    if (typeof value === "number" && Number.isNaN(value)) return "...";
    return value;
  }

  function renderDashStats(container, stats) {
    if (!container) return;
    container.innerHTML = stats
      .map(
        (s) =>
          `<article class="paper dash-stat"><div class="dash-num">${escapeHtml(String(statDisplay(s.value)))}</div><div class="hint">${escapeHtml(s.label)}</div></article>`
      )
      .join("");
  }

  window.loadHomeCourseProgressMap = loadHomeCourseProgressMap;

  window.renderCmsHomeWidgets = async function renderCmsHomeWidgets(preloadedProgress) {
    const courses = window.state?.courses || [];
    const classes = window.state?.classes || [];
    const progressMap = await (preloadedProgress || loadHomeCourseProgressMap());

    const hello = document.getElementById("home-hello");
    const school = document.getElementById("home-school");
    const teacherName = typeof teacherDisplayName === "function" ? teacherDisplayName() : "";
    if (hello) hello.textContent = teacherName ? `Hi, ${teacherName}` : "Hi";
    if (school) {
      const date = new Date().toLocaleDateString(homeLocale(), { weekday: "short", month: "short", day: "numeric" });
      school.textContent = homeT("cms.homeDash.summary", { date, classes: classes.length, courses: courses.length });
    }

    const completed = courses.filter((c) => isCourseComplete(c, progressMap));
    const title = document.getElementById("home-today-title");
    const hint = document.getElementById("home-today-hint");
    if (title) title.textContent = homeT("cms.homeDash.todayTitle");
    if (hint) hint.textContent = homeT("cms.homeDash.todayHint");

    let avgProgress = null;
    if (progressMap.size) {
      avgProgress = `${Math.round(
        [...progressMap.values()].reduce((s, p) => s + (p.percent || 0), 0) / progressMap.size
      )}%`;
    }
    const summaries = window.state?.homeClassSummary || new Map();
    const counts = classes.map((cl) => cl.studentCount).filter((n) => typeof n === "number" && n >= 0);
    const students = counts.length ? counts.reduce((sum, n) => sum + n, 0) : null;
    const weekAgo = Date.now() - HOSTED_WEEK_MS;
    const hostedWeek = summaries.size
      ? [...summaries.values()].filter((sum) => sum.lastHostAt && Date.parse(sum.lastHostAt) >= weekAgo).length
      : null;
    renderDashStats(document.getElementById("home-stats"), [
      { label: homeT("cms.homeDash.classes"), value: classes.length },
      { label: homeT("cms.homeDash.students"), value: students },
      { label: homeT("cms.homeDash.hostedWeek"), value: hostedWeek },
      { label: homeT("cms.homeDash.avgProgress"), value: avgProgress },
      { label: homeT("cms.homeDash.courses"), value: courses.length },
      { label: homeT("cms.homeDash.completed"), value: completed.length },
    ]);

    const classBox = document.getElementById("home-classes");
    if (!classBox) return;
    classBox.innerHTML = "";
    if (!classes.length) {
      classBox.innerHTML = `<p class="hint">${escapeHtml(homeT("cms.homeDash.noClasses"))}</p>`;
      return;
    }
    classes.forEach((cl) => classBox.appendChild(homeClassCard(cl, summaries.get(String(cl.id)))));
  };

  // One class on the home page: where it stopped, Host to carry on, and its progress page.
  function homeClassCard(cl, summary) {
    const sum = summary || { percent: 0, lastHostAt: null, next: null, allDone: false };
    const next = sum.next;
    let nextText = homeT("cms.homeDash.noCourse");
    if (sum.allDone) nextText = homeT("cms.homeDash.allDone");
    else if (next && next.started && next.lastSectionTitle) nextText = homeT("cms.homeDash.next", { course: next.name, section: next.lastSectionTitle });
    else if (next && next.started) nextText = homeT("cms.homeDash.nextCourse", { course: next.name });
    else if (next) nextText = homeT("cms.homeDash.start", { course: next.name });
    const last = formatHomeDate(sum.lastHostAt);
    const hostText = last ? homeT("cms.homeDash.lastHost", { date: last }) : homeT("cms.homeDash.noHost");
    const params = new URLSearchParams({ class: String(cl.id) });
    if (next) params.set("course", String(next.courseId));
    const el = document.createElement("article");
    el.className = "paper progress-item home-class-card";
    el.innerHTML = `
      <div class="row" style="justify-content:space-between;align-items:baseline">
        <h3>${escapeHtml(cl.name)}</h3>
        ${typeof cl.studentCount === "number" ? `<span class="hint">${escapeHtml(homeT("cms.homeDash.studentsN", { n: cl.studentCount }))}</span>` : ""}
      </div>
      <p class="home-class-next">${escapeHtml(nextText)}</p>
      <span class="hint">${escapeHtml(hostText)} · ${escapeHtml(homeT("cms.homeDash.classLineNoCount", { percent: sum.percent }))}</span>
      <div class="bar"><span style="width:${sum.percent}%"></span></div>
      <div class="row home-class-actions">
        <a class="btn primary" href="/host.html?${params.toString()}">${escapeHtml(homeT("cms.homeDash.host"))}</a>
        <button class="btn ghost" type="button" data-progress>${escapeHtml(homeT("cms.homeDash.viewDashboard"))}</button>
      </div>`;
    el.querySelector("[data-progress]").addEventListener("click", () => {
      if (window.state) window.state.dashboardClassId = dashboardClassIdOf(cl.id);
      if (typeof enterDashboard === "function") enterDashboard();
    });
    return el;
  }

  // A new language redraws the home page with what it already has (no new requests).
  window.LangoI18n?.onChange?.(() => {
    const map = window.state?.homeCourseProgress;
    if (map && window.state?.coursesLoaded) window.renderCmsHomeWidgets(Promise.resolve(map)).catch(() => {});
  });

  function wireComingSoonInteractions() {
    document.getElementById("community-main")?.addEventListener("mousedown", (e) => {
      e.preventDefault();
      showComingSoonToast("Category filters");
    });
    document.getElementById("community-sub")?.addEventListener("mousedown", (e) => {
      e.preventDefault();
      showComingSoonToast("Category filters");
    });
  }

  function wireSidebarNav() {
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", (event) => {
        event.preventDefault();
        if (!window.state?.token) return;
        const nav = btn.dataset.nav;
        if (nav === "home" && typeof enterHome === "function") enterHome();
        else if (nav === "courses" && typeof enterCourseList === "function") enterCourseList();
        else if (nav === "community" && typeof enterCommunity === "function") enterCommunity();
        else if (nav === "progress" && typeof enterDashboard === "function") enterDashboard();
        syncSidebarNav(nav);
      });
    });
  }

  function wireHomeQuickActions() {
    document.querySelectorAll("[data-home]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!window.state?.token) return;
        const map = { create: "new-course", edit: "courses", community: "community", progress: "progress" };
        if (typeof handleHomeAction === "function" && map[btn.dataset.home]) {
          handleHomeAction(map[btn.dataset.home]);
        }
      });
    });
  }

  function wireCoursesTabs() {
    const tabs = document.getElementById("courses-tabs");
    if (!tabs) return;
    tabs.addEventListener("click", (event) => {
      const tab = event.target.closest("[data-courses-tab]");
      if (!tab) return;
      if (!window.state) return;
      window.state.coursesTab = tab.dataset.coursesTab || "all";
      tabs.querySelectorAll(".courses-tab").forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
      if (typeof renderCourseList === "function") renderCourseList();
    });
  }

  function wireTemplatesTabs() {
    const tabs = document.getElementById("templates-tabs");
    if (!tabs) return;
    const minePanel = document.getElementById("templates-mine-panel");
    const communityPanel = document.getElementById("templates-community-panel");
    tabs.addEventListener("click", (event) => {
      const tab = event.target.closest("[data-templates-tab]");
      if (!tab) return;
      const isMine = tab.dataset.templatesTab === "mine";
      tabs.querySelectorAll(".templates-tab").forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
      if (minePanel) minePanel.hidden = !isMine;
      if (communityPanel) communityPanel.hidden = isMine;
      if (isMine) showComingSoonToast("My templates");
      else if (typeof renderCommunityList === "function") renderCommunityList();
    });
  }

  function wirePreviewsMenu() {
    const menu = document.getElementById("previews-menu");
    if (!menu) return;
    menu.querySelector("[data-menu='previews-menu']")?.addEventListener("click", (e) => {
      e.stopPropagation();
      menu.classList.toggle("open");
    });
    document.addEventListener("click", () => menu.classList.remove("open"));
  }

  window.syncSidebarNav = function syncSidebarNav(screenId) {
    const navKey =
      screenId === "list" ? "courses" : screenId === "dashboard" ? "progress" : screenId === "community" ? "community" : screenId;
    document.querySelectorAll(".sidebar-nav .nav-link").forEach((link) => {
      link.classList.toggle("active", link.dataset.nav === navKey);
    });
  };

  document.addEventListener("DOMContentLoaded", () => {
    wireSidebarNav();
    wireHomeQuickActions();
    wireComingSoonInteractions();
    wireCoursesTabs();
    wireTemplatesTabs();
    wirePreviewsMenu();
  });
})();
