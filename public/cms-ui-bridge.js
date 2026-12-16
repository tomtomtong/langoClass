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
      "cms.classDash.recentTitle": "Recent lessons",
      "cms.classDash.recentEmpty": "No lessons with scores yet.",
      "cms.classDash.recentLine": "{students} students · {exercises} exercises · avg {avg} points",
      "cms.classDash.studentsTitle": "Students",
      "cms.classDash.studentsHint": "Points from every exercise this class has played, highest first.",
      "cms.classDash.colName": "Name",
      "cms.classDash.colTotal": "Points",
      "cms.classDash.colExercises": "Exercises",
      "cms.classDash.colLast": "Last played",
      "cms.classDash.never": "Not yet",
      "cms.classDash.studentsEmpty": "No students in this class yet.",
      "cms.classDash.loading": "Loading…",
      "cms.tokens.title": "Autoclass tokens",
      "cms.tokens.balance": "{count} tokens",
      "cms.tokens.month": "This month: {left} of {monthly} left",
      "cms.tokens.extra": "Extra: {extra}",
      "cms.tokens.refill": "Fills back up on {date}",
      "cms.tokens.help": "Rendering an autoclass lesson uses tokens. Run out? Ask a Lango admin for more, or wait for the refill.",
      "cms.tokens.history": "History",
      "cms.tokens.noHistory": "Nothing yet.",
      "cms.tokens.kind.refill": "Monthly refill",
      "cms.tokens.kind.render": "Render",
      "cms.tokens.kind.ai": "Written with AI",
      "cms.tokens.kind.refund": "Refund",
      "cms.tokens.kind.grant": "From an admin",
      "cms.tokens.kind.allowance": "Allowance changed",
      "cms.type.autoclass": "Autoclass lesson",
      "cms.typeDesc.autoclass": "Uncle Tommy teaches a ready-made lesson.",
      "cms.autoclass.pick": "Lesson",
      "cms.autoclass.loading": "Loading lessons…",
      "cms.autoclass.choose": "Choose a lesson",
      "cms.autoclass.none": "No lessons are ready yet",
      "cms.autoclass.hint": "When you press Start in class, the lesson opens on the autoclass page with its own join code.",
      "cms.autoclass.scenes": "{count} scenes",
      "cms.autoclass.mine": "yours",
      "cms.autoclass.unavailable": "{id} (not available now)",
      "cms.autoclass.loadFailed": "Could not load the lessons: {message}",
      "cms.autoclass.lang.yue": "Cantonese",
      "cms.autoclass.lang.zh": "Mandarin",
      "cms.autoclass.lang.en": "English",
      "cms.autoclass.lang.ja": "Japanese",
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
      "cms.classDash.recentTitle": "最近的課堂",
      "cms.classDash.recentEmpty": "還沒有有分數的課堂。",
      "cms.classDash.recentLine": "{students} 位學生 · {exercises} 個練習 · 平均 {avg} 分",
      "cms.classDash.studentsTitle": "學生",
      "cms.classDash.studentsHint": "這個班所有練習的分數，由高至低。",
      "cms.classDash.colName": "名字",
      "cms.classDash.colTotal": "分數",
      "cms.classDash.colExercises": "練習",
      "cms.classDash.colLast": "上次參與",
      "cms.classDash.never": "未參與",
      "cms.classDash.studentsEmpty": "這個班還沒有學生。",
      "cms.classDash.loading": "載入中…",
      "cms.tokens.title": "自動課堂 token",
      "cms.tokens.balance": "{count} 個 token",
      "cms.tokens.month": "本月：{monthly} 個剩 {left} 個",
      "cms.tokens.extra": "額外：{extra}",
      "cms.tokens.refill": "{date} 補回額度",
      "cms.tokens.help": "製作自動課堂要用 token。用完了可以找 Lango 管理員加，或者等下次補額。",
      "cms.tokens.history": "記錄",
      "cms.tokens.noHistory": "還沒有記錄。",
      "cms.tokens.kind.refill": "每月補額",
      "cms.tokens.kind.render": "製作課堂",
      "cms.tokens.kind.ai": "AI 寫課堂",
      "cms.tokens.kind.refund": "退回",
      "cms.tokens.kind.grant": "管理員派",
      "cms.tokens.kind.allowance": "額度更改",
      "cms.type.autoclass": "自動課堂",
      "cms.typeDesc.autoclass": "由 Tommy 叔叔教一堂現成的課。",
      "cms.autoclass.pick": "課堂",
      "cms.autoclass.loading": "載入課堂中…",
      "cms.autoclass.choose": "選擇課堂",
      "cms.autoclass.none": "還沒有可以上的課堂",
      "cms.autoclass.hint": "上課時按開始，課堂會在自動課堂頁打開，有自己的加入碼。",
      "cms.autoclass.scenes": "{count} 個場景",
      "cms.autoclass.mine": "你的",
      "cms.autoclass.unavailable": "{id}（現在不能用）",
      "cms.autoclass.loadFailed": "載入課堂失敗：{message}",
      "cms.autoclass.lang.yue": "廣東話",
      "cms.autoclass.lang.zh": "普通話",
      "cms.autoclass.lang.en": "英文",
      "cms.autoclass.lang.ja": "日文",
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
      "cms.classDash.recentTitle": "最近嘅堂",
      "cms.classDash.recentEmpty": "未有有分數嘅堂。",
      "cms.classDash.recentLine": "{students} 個學生 · {exercises} 個練習 · 平均 {avg} 分",
      "cms.classDash.studentsTitle": "學生",
      "cms.classDash.studentsHint": "呢個班所有練習嘅分數，由高到低。",
      "cms.classDash.colName": "名",
      "cms.classDash.colTotal": "分數",
      "cms.classDash.colExercises": "練習",
      "cms.classDash.colLast": "上次玩",
      "cms.classDash.never": "未玩過",
      "cms.classDash.studentsEmpty": "呢個班未有學生。",
      "cms.classDash.loading": "載入緊…",
      "cms.tokens.title": "自動課堂 token",
      "cms.tokens.balance": "{count} 個 token",
      "cms.tokens.month": "今個月：{monthly} 個剩 {left} 個",
      "cms.tokens.extra": "額外：{extra}",
      "cms.tokens.refill": "{date} 補返額度",
      "cms.tokens.help": "整自動課堂要用 token。用完可以搵 Lango 管理員加，或者等下次補額。",
      "cms.tokens.history": "記錄",
      "cms.tokens.noHistory": "未有記錄。",
      "cms.tokens.kind.refill": "每月補額",
      "cms.tokens.kind.render": "整課堂",
      "cms.tokens.kind.ai": "AI 寫課堂",
      "cms.tokens.kind.refund": "退返",
      "cms.tokens.kind.grant": "管理員派",
      "cms.tokens.kind.allowance": "額度改咗",
      "cms.type.autoclass": "自動課堂",
      "cms.typeDesc.autoclass": "由 Tommy 叔叔教一堂現成嘅課。",
      "cms.autoclass.pick": "課堂",
      "cms.autoclass.loading": "載入緊課堂…",
      "cms.autoclass.choose": "揀課堂",
      "cms.autoclass.none": "未有可以上嘅課堂",
      "cms.autoclass.hint": "上堂㩒開始，課堂會喺自動課堂頁打開，有自己嘅加入碼。",
      "cms.autoclass.scenes": "{count} 個場景",
      "cms.autoclass.mine": "你嘅",
      "cms.autoclass.unavailable": "{id}（而家用唔到）",
      "cms.autoclass.loadFailed": "載入唔到課堂：{message}",
      "cms.autoclass.lang.yue": "廣東話",
      "cms.autoclass.lang.zh": "普通話",
      "cms.autoclass.lang.en": "英文",
      "cms.autoclass.lang.ja": "日文",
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
      "cms.classDash.recentTitle": "最近的课堂",
      "cms.classDash.recentEmpty": "还没有有分数的课堂。",
      "cms.classDash.recentLine": "{students} 名学生 · {exercises} 个练习 · 平均 {avg} 分",
      "cms.classDash.studentsTitle": "学生",
      "cms.classDash.studentsHint": "这个班所有练习的分数，由高到低。",
      "cms.classDash.colName": "名字",
      "cms.classDash.colTotal": "分数",
      "cms.classDash.colExercises": "练习",
      "cms.classDash.colLast": "上次参与",
      "cms.classDash.never": "未参与",
      "cms.classDash.studentsEmpty": "这个班还没有学生。",
      "cms.classDash.loading": "加载中…",
      "cms.tokens.title": "自动课堂 token",
      "cms.tokens.balance": "{count} 个 token",
      "cms.tokens.month": "本月：{monthly} 个剩 {left} 个",
      "cms.tokens.extra": "额外：{extra}",
      "cms.tokens.refill": "{date} 补回额度",
      "cms.tokens.help": "制作自动课堂要用 token。用完了可以找 Lango 管理员加，或者等下次补额。",
      "cms.tokens.history": "记录",
      "cms.tokens.noHistory": "还没有记录。",
      "cms.tokens.kind.refill": "每月补额",
      "cms.tokens.kind.render": "制作课堂",
      "cms.tokens.kind.ai": "AI 写课堂",
      "cms.tokens.kind.refund": "退回",
      "cms.tokens.kind.grant": "管理员派",
      "cms.tokens.kind.allowance": "额度更改",
      "cms.type.autoclass": "自动课堂",
      "cms.typeDesc.autoclass": "由 Tommy 叔叔教一堂现成的课。",
      "cms.autoclass.pick": "课堂",
      "cms.autoclass.loading": "正在加载课堂…",
      "cms.autoclass.choose": "选择课堂",
      "cms.autoclass.none": "还没有可以上的课堂",
      "cms.autoclass.hint": "上课时按开始，课堂会在自动课堂页打开，有自己的加入码。",
      "cms.autoclass.scenes": "{count} 个场景",
      "cms.autoclass.mine": "你的",
      "cms.autoclass.unavailable": "{id}（现在不能用）",
      "cms.autoclass.loadFailed": "加载课堂失败：{message}",
      "cms.autoclass.lang.yue": "粤语",
      "cms.autoclass.lang.zh": "普通话",
      "cms.autoclass.lang.en": "英语",
      "cms.autoclass.lang.ja": "日语",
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

    renderHomeTokens().catch(() => {});

    const classBox = document.getElementById("home-classes");
    if (!classBox) return;
    classBox.innerHTML = "";
    if (!classes.length) {
      classBox.innerHTML = `<p class="hint">${escapeHtml(homeT("cms.homeDash.noClasses"))}</p>`;
      return;
    }
    classes.forEach((cl) => classBox.appendChild(homeClassCard(cl, summaries.get(String(cl.id)))));
  };

  // The teacher's autoclass tokens (worker/autoclass-tokens.js), read once per page. Hidden when
  // autoclass is off, or for a teacher who has never had any.
  let homeTokens = null;
  async function renderHomeTokens() {
    const box = document.getElementById("home-tokens");
    if (!box || typeof api !== "function") return;
    if (!homeTokens) homeTokens = api("/api/autoclass/tokens/me").catch(() => null);
    const data = await homeTokens;
    const a = data?.account;
    const ledger = data?.ledger || [];
    if (!a || (!a.balance && !a.effectiveMonthly && !ledger.length)) {
      box.hidden = true;
      return;
    }
    const date = (iso) => new Date(iso).toLocaleDateString(homeLocale(), { year: "numeric", month: "short", day: "numeric" });
    const rows = ledger
      .slice(0, 10)
      .map((row) => `<li><span>${escapeHtml(date(row.at))}</span><span>${escapeHtml(homeT(`cms.tokens.kind.${row.kind}`))}${row.note ? ` · ${escapeHtml(row.note)}` : ""}</span><strong>${row.amount > 0 ? "+" : ""}${row.amount}</strong></li>`)
      .join("");
    box.innerHTML = `<div class="home-tokens-head">
        <div><h2>${escapeHtml(homeT("cms.tokens.title"))}</h2><p class="home-tokens-balance">${escapeHtml(homeT("cms.tokens.balance", { count: a.balance }))}</p></div>
        <p class="hint">${escapeHtml(homeT("cms.tokens.month", { left: a.allowanceLeft, monthly: a.effectiveMonthly }))}${a.extra ? ` · ${escapeHtml(homeT("cms.tokens.extra", { extra: a.extra }))}` : ""}<br>${escapeHtml(homeT("cms.tokens.refill", { date: date(`${a.nextRefill}T00:00:00+08:00`) }))}</p>
      </div>
      <p class="hint">${escapeHtml(homeT("cms.tokens.help"))}</p>
      <details class="home-tokens-history"><summary>${escapeHtml(homeT("cms.tokens.history"))}</summary>${rows ? `<ul>${rows}</ul>` : `<p class="hint">${escapeHtml(homeT("cms.tokens.noHistory"))}</p>`}</details>`;
    box.hidden = false;
  }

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

  // Class progress page, under the course cards: the class's recent lessons (one Host room each)
  // and every student's points, roster students with none included.
  let classDetailFor = null;
  window.renderClassDetail = async function renderClassDetail(classId, courses) {
    const box = document.getElementById("cms-class-detail");
    if (!box) return;
    classDetailFor = classId;
    if (classId == null) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    document.getElementById("class-recent-title").textContent = homeT("cms.classDash.recentTitle");
    document.getElementById("class-students-title").textContent = homeT("cms.classDash.studentsTitle");
    document.getElementById("class-students-hint").textContent = homeT("cms.classDash.studentsHint");
    const recentEl = document.getElementById("class-recent");
    const studentsEl = document.getElementById("class-students");
    const loading = `<p class="hint">${escapeHtml(homeT("cms.classDash.loading"))}</p>`;
    recentEl.innerHTML = loading;
    studentsEl.innerHTML = loading;
    let data = { students: [], scores: [] };
    try {
      data = await api(`/api/scores?classId=${encodeURIComponent(classId)}`);
    } catch {
      /* the page still shows the roster */
    }
    if (String(classDetailFor) !== String(classId)) return; // another class was picked meanwhile
    const courseNames = new Map((courses || []).map((c) => [Number(c.courseId), c.name]));
    renderClassRecent(recentEl, data.scores || [], courseNames);
    const classItem = (window.state?.classes || []).find((c) => String(c.id) === String(classId));
    renderClassStudents(studentsEl, data.students || [], classItem?.studentList || []);
  };

  function renderClassRecent(box, scores, courseNames) {
    const rooms = new Map();
    for (const record of scores) {
      const key = record.roomId || record.savedAt;
      const room = rooms.get(key) || { at: record.savedAt, courseId: record.courseId, students: new Set(), exercises: new Set(), total: 0, count: 0 };
      if (record.savedAt < room.at) room.at = record.savedAt;
      room.students.add(String(record.studentUserId));
      room.exercises.add(String(record.exerciseId));
      room.total += Math.max(0, Number(record.score) || 0);
      room.count += 1;
      rooms.set(key, room);
    }
    const list = [...rooms.values()].sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 5);
    if (!list.length) {
      box.innerHTML = `<p class="hint">${escapeHtml(homeT("cms.classDash.recentEmpty"))}</p>`;
      return;
    }
    box.innerHTML = list
      .map((room) => {
        const when = room.at ? new Date(room.at).toLocaleString(homeLocale(), { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";
        const course = courseNames.get(Number(room.courseId)) || "";
        const line = homeT("cms.classDash.recentLine", {
          students: room.students.size,
          exercises: room.exercises.size,
          avg: Math.round(room.total / Math.max(1, room.count)),
        });
        return `<article class="paper progress-item class-recent-item"><strong>${escapeHtml([when, course].filter(Boolean).join(" · "))}</strong><span class="hint">${escapeHtml(line)}</span></article>`;
      })
      .join("");
  }

  function renderClassStudents(box, scored, roster) {
    const rows = new Map();
    for (const student of roster) {
      rows.set(String(student.id), { name: student.fullName || student.username || `#${student.id}`, total: 0, exercises: 0, last: null });
    }
    for (const student of scored) {
      const key = String(student.studentUserId);
      const row = rows.get(key) || { name: student.displayName || `#${key}`, total: 0, exercises: 0, last: null };
      row.total = student.totalScore || 0;
      row.exercises = student.exerciseCount || 0;
      row.last = student.lastScoreAt || null;
      if (!row.name && student.displayName) row.name = student.displayName;
      rows.set(key, row);
    }
    const list = [...rows.values()].sort((a, b) => b.total - a.total || String(a.name).localeCompare(String(b.name)));
    if (!list.length) {
      box.innerHTML = `<p class="hint">${escapeHtml(homeT("cms.classDash.studentsEmpty"))}</p>`;
      return;
    }
    const head = ["colName", "colTotal", "colExercises", "colLast"].map((k) => `<th>${escapeHtml(homeT(`cms.classDash.${k}`))}</th>`).join("");
    const body = list
      .map((row) => `<tr><td>${escapeHtml(row.name)}</td><td>${row.total}</td><td>${row.exercises}</td><td>${escapeHtml(formatHomeDate(row.last) || homeT("cms.classDash.never"))}</td></tr>`)
      .join("");
    box.innerHTML = `<table class="class-students-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
  }

  // A new language redraws the home page with what it already has (no new requests).
  window.LangoI18n?.onChange?.(() => {
    const map = window.state?.homeCourseProgress;
    if (map && window.state?.coursesLoaded) window.renderCmsHomeWidgets(Promise.resolve(map)).catch(() => {});
    if (classDetailFor != null && !document.getElementById("cms-class-detail")?.hidden) {
      window.renderClassDetail(classDetailFor, window.state?.dashboardCourses || []).catch(() => {});
    }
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
