// The CMS class progress page (docs/cms-polish-plan.md, batch 2): opens on the last class, with a
// button for each class, three charts (how much is done, each lesson's average, who came), the
// class's courses and its students. The sums are in class-progress.js, shared with the host.
(function () {
  const MESSAGES = {
    en: {
      "cms.progress.classes": "Classes",
      "cms.progress.moreClasses": "{n} more classes",
      "cms.progress.fewerClasses": "Show fewer",
      "cms.progress.overall": "Courses you have started",
      "cms.progress.overallLine": "{done} of {total} exercises done",
      "cms.progress.overallStarted": "{n} started",
      "cms.progress.overallCompleted": "{n} finished",
      "cms.progress.overallNone": "No course started yet",
      "cms.progress.scores": "Average score, lesson by lesson",
      "cms.progress.scoresHint": "Pick a bar to see that lesson.",
      "cms.progress.lessonLine": "{n} people · {exercises} exercises · average {avg}",
      "cms.progress.averageOf": "average {avg}",
      "cms.progress.attendance": "Who came",
      "cms.progress.came": "{n} of {total} came",
      "cms.progress.absent": "Absent: {names}",
      "cms.progress.allCame": "The whole class came.",
      "cms.progress.noRoster": "The class list is not available, so absences are not shown.",
      "cms.progress.seatCame": "{name} · came",
      "cms.progress.seatAbsent": "{name} · absent",
      "cms.progress.lessonGuests": "plus {n} guests",
      "cms.progress.noLessons": "No lessons yet",
      "cms.progress.noLessonsBody": "Scores and attendance show up here after the first lesson.",
      "cms.progress.courses": "Courses",
      "cms.progress.exercises": "{done} / {total} exercises",
      "cms.progress.noExercises": "No exercises yet",
      "cms.progress.notStarted": "Not started",
      "cms.progress.finished": "Finished",
      "cms.progress.lastSection": "Last time: {section}",
      "cms.progress.hardest": "Hardest: {title}",
      "cms.progress.teach": "Teach",
      "cms.progress.edit": "Edit course",
      "cms.progress.moreCourses": "{n} more courses",
      "cms.progress.noCourses": "No courses for this class yet",
      "cms.progress.noCoursesBody": "Pick this class on a course in My courses.",
      "cms.progress.goCourses": "Go to My courses",
      "cms.progress.students": "Students",
      "cms.progress.filterAll": "All {n}",
      "cms.progress.filterFollow": "To follow up {n}",
      "cms.progress.filterMissed": "Missed the last lesson {n}",
      "cms.progress.filterNone": "Nobody here. Well done!",
      "cms.progress.followHint": "To follow up: missed 2 or more lessons in a row, or an average under half of the class's.",
      "cms.progress.tagMissed": "Missed the last lesson",
      "cms.progress.tagMissedMany": "Missed {n} in a row",
      "cms.progress.tagLow": "Low scores",
      "cms.progress.colName": "Name",
      "cms.progress.colLessons": "Last {n} lessons",
      "cms.progress.colAverage": "Average",
      "cms.progress.colTotal": "Points",
      "cms.progress.colLast": "Last lesson",
      "cms.progress.never": "Not yet",
      "cms.progress.cameOf": "Came to {n} of the last {total} lessons",
      "cms.progress.showAll": "Show all {n} students",
      "cms.progress.showLess": "Show fewer",
      "cms.progress.noStudents": "No students in this class yet.",
      "cms.progress.guests": "Guests {n}",
      "cms.progress.guestsHint": "They joined under a name that is not on the class list, so they are not counted above.",
      "cms.progress.guestLine": "{points} points · {n} lessons",
      "cms.progress.failed": "Some of this class did not load.",
      "cms.progress.retry": "Try again",
      "cms.progress.loading": "Loading…",
    },
    "zh-TW": {
      "cms.progress.classes": "班別",
      "cms.progress.moreClasses": "還有 {n} 班",
      "cms.progress.fewerClasses": "收起",
      "cms.progress.overall": "已開始課程的完成度",
      "cms.progress.overallLine": "完成 {done} / {total} 個練習",
      "cms.progress.overallStarted": "已開始 {n} 個",
      "cms.progress.overallCompleted": "已完成 {n} 個",
      "cms.progress.overallNone": "還沒有開始任何課程",
      "cms.progress.scores": "每堂平均分",
      "cms.progress.scoresHint": "按一條柱，看那一堂。",
      "cms.progress.lessonLine": "{n} 人 · {exercises} 個練習 · 平均 {avg} 分",
      "cms.progress.averageOf": "平均 {avg} 分",
      "cms.progress.attendance": "出席情況",
      "cms.progress.came": "{total} 位學生，{n} 位出席",
      "cms.progress.absent": "缺席：{names}",
      "cms.progress.allCame": "全班出席。",
      "cms.progress.noRoster": "未能取得學生名單，所以不顯示缺席。",
      "cms.progress.seatCame": "{name} · 出席",
      "cms.progress.seatAbsent": "{name} · 缺席",
      "cms.progress.lessonGuests": "另有 {n} 位訪客",
      "cms.progress.noLessons": "這個班還沒有上過堂",
      "cms.progress.noLessonsBody": "上完第一堂，分數和出席就會在這裡出現。",
      "cms.progress.courses": "課程",
      "cms.progress.exercises": "{done} / {total} 個練習",
      "cms.progress.noExercises": "還沒有練習",
      "cms.progress.notStarted": "未開始",
      "cms.progress.finished": "已完成",
      "cms.progress.lastSection": "上次教到：{section}",
      "cms.progress.hardest": "最難：{title}",
      "cms.progress.teach": "上堂",
      "cms.progress.edit": "編輯課程",
      "cms.progress.moreCourses": "還有 {n} 個課程",
      "cms.progress.noCourses": "這個班還沒有課程",
      "cms.progress.noCoursesBody": "在「我的課程」為課程選這個班。",
      "cms.progress.goCourses": "前往我的課程",
      "cms.progress.students": "學生",
      "cms.progress.filterAll": "全部 {n}",
      "cms.progress.filterFollow": "要跟進 {n}",
      "cms.progress.filterMissed": "上一堂缺席 {n}",
      "cms.progress.filterNone": "一個都沒有，很好！",
      "cms.progress.followHint": "要跟進：連續 2 堂或以上缺席，或平均分低於全班的一半。",
      "cms.progress.tagMissed": "上一堂缺席",
      "cms.progress.tagMissedMany": "連續 {n} 堂缺席",
      "cms.progress.tagLow": "分數偏低",
      "cms.progress.colName": "名字",
      "cms.progress.colLessons": "最近 {n} 堂",
      "cms.progress.colAverage": "平均分",
      "cms.progress.colTotal": "總分",
      "cms.progress.colLast": "上次上堂",
      "cms.progress.never": "未上過",
      "cms.progress.cameOf": "最近 {total} 堂出席 {n} 堂",
      "cms.progress.showAll": "顯示全部 {n} 位學生",
      "cms.progress.showLess": "收起",
      "cms.progress.noStudents": "這個班還沒有學生。",
      "cms.progress.guests": "訪客 {n}",
      "cms.progress.guestsHint": "他們用的名字不在學生名單上，所以上面沒有計算在內。",
      "cms.progress.guestLine": "{points} 分 · {n} 堂",
      "cms.progress.failed": "這個班有部分資料未能載入。",
      "cms.progress.retry": "再試一次",
      "cms.progress.loading": "載入中…",
    },
    yue: {
      "cms.progress.classes": "班",
      "cms.progress.moreClasses": "仲有 {n} 班",
      "cms.progress.fewerClasses": "收埋",
      "cms.progress.overall": "開咗嘅課程做咗幾多",
      "cms.progress.overallLine": "做咗 {done} / {total} 個練習",
      "cms.progress.overallStarted": "開咗 {n} 個",
      "cms.progress.overallCompleted": "教完 {n} 個",
      "cms.progress.overallNone": "未開始任何課程",
      "cms.progress.scores": "每堂平均分",
      "cms.progress.scoresHint": "撳一條柱，睇嗰堂。",
      "cms.progress.lessonLine": "{n} 個人 · {exercises} 個練習 · 平均 {avg} 分",
      "cms.progress.averageOf": "平均 {avg} 分",
      "cms.progress.attendance": "邊個有嚟",
      "cms.progress.came": "{total} 個學生，{n} 個有嚟",
      "cms.progress.absent": "冇嚟：{names}",
      "cms.progress.allCame": "全班都有嚟。",
      "cms.progress.noRoster": "攞唔到學生名單，所以唔知邊個冇嚟。",
      "cms.progress.seatCame": "{name} · 有嚟",
      "cms.progress.seatAbsent": "{name} · 冇嚟",
      "cms.progress.lessonGuests": "仲有 {n} 個訪客",
      "cms.progress.noLessons": "呢班未上過堂",
      "cms.progress.noLessonsBody": "上完第一堂，分數同邊個有嚟就會喺度見到。",
      "cms.progress.courses": "課程",
      "cms.progress.exercises": "{done} / {total} 個練習",
      "cms.progress.noExercises": "未有練習",
      "cms.progress.notStarted": "未開始",
      "cms.progress.finished": "教完",
      "cms.progress.lastSection": "上次教到：{section}",
      "cms.progress.hardest": "最難：{title}",
      "cms.progress.teach": "上堂",
      "cms.progress.edit": "改課程",
      "cms.progress.moreCourses": "仲有 {n} 個課程",
      "cms.progress.noCourses": "呢班未有課程",
      "cms.progress.noCoursesBody": "去「我嘅課程」，喺課程度揀返呢班。",
      "cms.progress.goCourses": "去我嘅課程",
      "cms.progress.students": "學生",
      "cms.progress.filterAll": "全部 {n}",
      "cms.progress.filterFollow": "要跟進 {n}",
      "cms.progress.filterMissed": "上一堂冇嚟 {n}",
      "cms.progress.filterNone": "一個都冇，好嘢！",
      "cms.progress.followHint": "要跟進：連續 2 堂或以上冇嚟，或者平均分低過全班一半。",
      "cms.progress.tagMissed": "上一堂冇嚟",
      "cms.progress.tagMissedMany": "連續 {n} 堂冇嚟",
      "cms.progress.tagLow": "分數偏低",
      "cms.progress.colName": "名",
      "cms.progress.colLessons": "最近 {n} 堂",
      "cms.progress.colAverage": "平均分",
      "cms.progress.colTotal": "總分",
      "cms.progress.colLast": "上次上堂",
      "cms.progress.never": "未上過",
      "cms.progress.cameOf": "最近 {total} 堂嚟咗 {n} 堂",
      "cms.progress.showAll": "睇晒 {n} 個學生",
      "cms.progress.showLess": "收埋",
      "cms.progress.noStudents": "呢班未有學生。",
      "cms.progress.guests": "訪客 {n}",
      "cms.progress.guestsHint": "佢哋用嘅名唔喺學生名單度，所以上面冇計。",
      "cms.progress.guestLine": "{points} 分 · {n} 堂",
      "cms.progress.failed": "呢班有啲資料載入唔到。",
      "cms.progress.retry": "再試",
      "cms.progress.loading": "載入緊…",
    },
    "zh-CN": {
      "cms.progress.classes": "班级",
      "cms.progress.moreClasses": "还有 {n} 个班",
      "cms.progress.fewerClasses": "收起",
      "cms.progress.overall": "已开始课程的完成度",
      "cms.progress.overallLine": "完成 {done} / {total} 个练习",
      "cms.progress.overallStarted": "已开始 {n} 个",
      "cms.progress.overallCompleted": "已完成 {n} 个",
      "cms.progress.overallNone": "还没有开始任何课程",
      "cms.progress.scores": "每节课平均分",
      "cms.progress.scoresHint": "点一条柱，看那一节课。",
      "cms.progress.lessonLine": "{n} 人 · {exercises} 个练习 · 平均 {avg} 分",
      "cms.progress.averageOf": "平均 {avg} 分",
      "cms.progress.attendance": "出席情况",
      "cms.progress.came": "{total} 位学生，{n} 位出席",
      "cms.progress.absent": "缺席：{names}",
      "cms.progress.allCame": "全班出席。",
      "cms.progress.noRoster": "无法取得学生名单，所以不显示缺席。",
      "cms.progress.seatCame": "{name} · 出席",
      "cms.progress.seatAbsent": "{name} · 缺席",
      "cms.progress.lessonGuests": "另有 {n} 位访客",
      "cms.progress.noLessons": "这个班还没有上过课",
      "cms.progress.noLessonsBody": "上完第一节课，分数和出席就会在这里出现。",
      "cms.progress.courses": "课程",
      "cms.progress.exercises": "{done} / {total} 个练习",
      "cms.progress.noExercises": "还没有练习",
      "cms.progress.notStarted": "未开始",
      "cms.progress.finished": "已完成",
      "cms.progress.lastSection": "上次教到：{section}",
      "cms.progress.hardest": "最难：{title}",
      "cms.progress.teach": "上课",
      "cms.progress.edit": "编辑课程",
      "cms.progress.moreCourses": "还有 {n} 个课程",
      "cms.progress.noCourses": "这个班还没有课程",
      "cms.progress.noCoursesBody": "在“我的课程”为课程选这个班。",
      "cms.progress.goCourses": "前往我的课程",
      "cms.progress.students": "学生",
      "cms.progress.filterAll": "全部 {n}",
      "cms.progress.filterFollow": "要跟进 {n}",
      "cms.progress.filterMissed": "上一节缺席 {n}",
      "cms.progress.filterNone": "一个都没有，很好！",
      "cms.progress.followHint": "要跟进：连续 2 节或以上缺席，或平均分低于全班的一半。",
      "cms.progress.tagMissed": "上一节缺席",
      "cms.progress.tagMissedMany": "连续 {n} 节缺席",
      "cms.progress.tagLow": "分数偏低",
      "cms.progress.colName": "名字",
      "cms.progress.colLessons": "最近 {n} 节",
      "cms.progress.colAverage": "平均分",
      "cms.progress.colTotal": "总分",
      "cms.progress.colLast": "上次上课",
      "cms.progress.never": "未上过",
      "cms.progress.cameOf": "最近 {total} 节出席 {n} 节",
      "cms.progress.showAll": "显示全部 {n} 位学生",
      "cms.progress.showLess": "收起",
      "cms.progress.noStudents": "这个班还没有学生。",
      "cms.progress.guests": "访客 {n}",
      "cms.progress.guestsHint": "他们用的名字不在学生名单上，所以上面没有计算在内。",
      "cms.progress.guestLine": "{points} 分 · {n} 节",
      "cms.progress.failed": "这个班有部分资料无法加载。",
      "cms.progress.retry": "再试一次",
      "cms.progress.loading": "加载中…",
    },
  };
  window.LangoI18n?.addMessagesAll?.(MESSAGES);

  const sums = window.LangoClassProgress;
  const CHARTED = 10; // lessons on the score chart, as on the host
  const CLASSES_SHOWN = 8;
  const CLASSES_MAX = 11; // up to here every class has its button
  const COURSES_SHOWN = 5;
  const STUDENTS_SHOWN = 10;
  const LESSON_DOTS = 5;

  const cache = new Map(); // class id -> { courses, scores, failed }
  const view = { classId: "", lessonId: "", filter: "all", allClasses: false, allCourses: false, allStudents: false };
  let asked = 0;

  const $id = (id) => document.getElementById(id);
  const t = (key, vars) => {
    const full = `cms.progress.${key}`;
    const text = window.LangoI18n?.t?.(full, vars);
    const out = text && text !== full ? text : String(MESSAGES.en[full] || key).replace(/\{(\w+)\}/g, (_, name) => (vars?.[name] != null ? vars[name] : ""));
    return locale() === "en" ? out.replace(/(^|\s)1 (people|(?:more )?(?:exercises|lessons|guests|points|courses|classes))\b/g, (_, gap, word) => `${gap}1 ${word === "people" ? "person" : word.replace(/(class)es$|s$/, "$1")}`) : out;
  };
  const esc = (value) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const locale = () => {
    const code = window.LangoI18n?.getLocale?.() || "en";
    return code === "yue" ? "zh-HK" : code;
  };
  const dateText = (at, options) => {
    const date = new Date(at || "");
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleString(locale(), options);
  };
  const DAY = { month: "short", day: "numeric" };
  // Under a bar: the day, and the month below it where it changes, so ten of them fit.
  const dayMarkup = (at, before) => {
    const date = new Date(at || "");
    if (Number.isNaN(date.getTime())) return "";
    const same = before && new Date(before).getMonth() === date.getMonth();
    return `${date.getDate()}${same ? "" : `<small>${esc(dateText(at, { month: "short" }))}</small>`}`;
  };
  const lessonDate = (at) => dateText(at, { ...DAY, weekday: "short", hour: "numeric", minute: "2-digit" });

  const classes = () => window.state?.classes || [];
  const shownClass = () => classes().find((item) => String(item.id) === view.classId) || null;

  // ---- Which class ----

  // The class used last on this page, else the one taught last, else the first.
  async function firstClass() {
    const list = classes();
    const has = (id) => list.some((item) => String(item.id) === String(id));
    const last = window.state?.dashboardClassId;
    if (last != null && has(last)) return String(last);
    if (list.length < 2) return list[0] ? String(list[0].id) : "";
    if (!window.state.homeClassSummary?.size) await window.loadHomeCourseProgressMap?.();
    const taught = [...recentlyTaught().keys()];
    return taught[0] || String(list[0].id);
  }

  // Classes by their last lesson, newest first (Home already asked for this).
  function recentlyTaught() {
    const summaries = window.state?.homeClassSummary || new Map();
    const dated = classes()
      .map((item) => [String(item.id), Date.parse(summaries.get(String(item.id))?.lastHostAt || "")])
      .filter(([, at]) => !Number.isNaN(at));
    return new Map(dated.sort((a, b) => b[1] - a[1]));
  }

  function renderClasses() {
    const box = $id("progress-classes");
    if (!box) return;
    const list = classes();
    box.hidden = list.length < 2;
    let shown = list;
    if (list.length > CLASSES_MAX && !view.allClasses) {
      const first = new Set([view.classId, ...recentlyTaught().keys(), ...list.map((item) => String(item.id))].slice(0, CLASSES_SHOWN + 1));
      shown = list.filter((item) => first.has(String(item.id))).slice(0, CLASSES_SHOWN + 1);
      if (!shown.some((item) => String(item.id) === view.classId) && shownClass()) shown = [shownClass(), ...shown.slice(1)];
    }
    const more =
      list.length > CLASSES_MAX
        ? `<button type="button" class="progress-class is-more" data-progress-more="classes" aria-expanded="${view.allClasses}">${esc(view.allClasses ? t("fewerClasses") : t("moreClasses", { n: list.length - shown.length }))}</button>`
        : "";
    box.setAttribute("aria-label", t("classes"));
    box.innerHTML =
      shown
        .map((item) => {
          const id = String(item.id);
          const on = id === view.classId;
          return `<button type="button" class="progress-class${on ? " is-on" : ""}" data-progress-class="${esc(id)}" aria-pressed="${on}">${esc(item.name || id)}</button>`;
        })
        .join("") + more;
  }

  // ---- The page ----

  async function open() {
    const content = $id("class-progress");
    if (!content) return;
    const run = ++asked;
    $id("cms-dashboard-error").textContent = "";
    // The class list is usually here already: show its last numbers now, and check for new ones.
    const last = String(window.state.dashboardClassId ?? "");
    if (classes().some((item) => String(item.id) === last)) show(last, run);
    else content.innerHTML = skeleton();
    try {
      await loadClasses();
      if (run !== asked) return;
      const id = await firstClass();
      if (run !== asked) return;
      if (id && id === view.classId && cache.has(id)) renderClasses();
      else show(id, run);
    } catch {
      if (run !== asked) return;
      if (!cache.has(view.classId)) content.innerHTML = failure();
    }
  }

  function show(id, run = ++asked) {
    if (id !== view.classId) Object.assign(view, { classId: id, lessonId: "", filter: "all", allCourses: false, allStudents: false });
    renderClasses();
    const content = $id("class-progress");
    if (!shownClass()) {
      content.innerHTML = noClasses();
      return;
    }
    window.state.dashboardClassId = shownClass().id;
    if (typeof savePrefs === "function") savePrefs();
    if (cache.has(id)) render();
    else content.innerHTML = skeleton();
    load(id, run);
  }

  async function load(id, run) {
    const [progress, scores] = await Promise.allSettled([
      api(`/api/cms/dashboard/progress?classId=${encodeURIComponent(id)}`),
      api(`/api/scores?classId=${encodeURIComponent(id)}`),
    ]);
    const before = cache.get(id);
    const data = {
      courses: progress.status === "fulfilled" ? progress.value.courses || [] : before?.courses || [],
      scores: scores.status === "fulfilled" ? scores.value.scores || [] : before?.scores || [],
      failed: progress.status === "rejected" || scores.status === "rejected",
      // Not here at all, now or before: the page leaves that part out, and does not say it is zero.
      noCourses: progress.status === "rejected" && (!before || before.noCourses),
      noScores: scores.status === "rejected" && (!before || before.noScores),
    };
    const empty = data.noCourses && data.noScores;
    if (!empty) cache.set(id, data);
    if (run !== asked || id !== view.classId) return; // another class was picked meanwhile
    if (empty) $id("class-progress").innerHTML = failure();
    // Nothing new: leave the page, and where the keyboard is, alone.
    else if (!before || JSON.stringify(before) !== JSON.stringify(data)) render();
  }

  // Everything the page shows, from the class's data.
  function facts() {
    const data = cache.get(view.classId);
    const scores = (data?.scores || []).map(sums.presentScoreRecord);
    const courses = (data?.courses || []).map(sums.presentCourseProgress).map((course) => ({ ...course, hardest: sums.hardestExercise(scores, course.courseId) }));
    const lessons = sums.lessonsFrom(scores);
    const roster = shownClass()?.studentList || [];
    const lesson = lessons.slice(0, CHARTED).find((item) => item.roomId === view.lessonId) || lessons[0] || null;
    return { failed: data?.failed, noCourses: data?.noCourses, noScores: data?.noScores, courses, scores, lessons, roster, lesson, ...sums.studentRecords(roster, scores, lessons) };
  }

  function render() {
    const now = facts();
    const box = $id("class-progress");
    if (!box) return;
    box.innerHTML = `
      ${now.failed ? `<p class="progress-failed" role="alert">${esc(t("failed"))} <button type="button" class="btn ghost small" data-progress-retry>${esc(t("retry"))}</button></p>` : ""}
      <div class="progress-charts${now.lessons.length && !now.noCourses ? "" : " is-new"}">
        ${now.noCourses ? "" : overallCard(now)}
        ${now.lessons.length ? `${scoresCard(now)}<section class="paper progress-card" id="progress-attendance"></section>` : now.noScores ? "" : newClassCard(now)}
      </div>
      ${now.noCourses ? "" : `<section class="home-block"><h2>${esc(t("courses"))}</h2><div id="progress-courses"></div></section>`}
      ${now.noScores ? "" : `<section class="home-block" id="progress-students"></section>`}`;
    if (now.lessons.length) renderLesson(now);
    if (!now.noCourses) renderCourses(now);
    if (!now.noScores) renderStudents(now);
  }

  const skeleton = () =>
    `<span class="visually-hidden" role="status">${esc(t("loading"))}</span><div class="progress-charts" aria-hidden="true">${'<div class="look-skeleton progress-skeleton"></div>'.repeat(3)}</div>`;

  const failure = () =>
    `<div class="paper home-empty" role="alert"><div><h2>${esc(t("failed"))}</h2><div class="row"><button type="button" class="btn primary" data-progress-retry>${esc(t("retry"))}</button></div></div></div>`;

  const empty = (title, body, action) =>
    `<div class="paper home-empty"><img class="empty-tommy" src="/assets/cms/tommy-book.webp" alt="" width="640" height="640" /><div><h2>${esc(title)}</h2><p>${esc(body)}</p>${action ? `<div class="row">${action}</div>` : ""}</div></div>`;

  const homeText = (key) => window.LangoI18n?.t?.(`cms.homeDash.${key}`) || "";
  const noClasses = () => empty(homeText("noClassesTitle"), homeText("noClassesBody"), "");

  // ---- The three charts ----

  function overallCard({ courses }) {
    const all = sums.overallProgress(courses);
    const line = all.started
      ? `<p class="progress-overall-line">${esc(t("overallLine", { done: all.done, total: all.total }))}</p><p class="hint">${esc([t("overallStarted", { n: all.started }), all.completed ? t("overallCompleted", { n: all.completed }) : ""].filter(Boolean).join(" · "))}</p>`
      : `<p class="progress-overall-line">${esc(t("overallNone"))}</p>`;
    return `<section class="paper progress-card progress-overall"><h2>${esc(t("overall"))}</h2>${window.cmsRingMarkup(all.percent, "is-huge")}<div>${line}</div></section>`;
  }

  function scoresCard({ lessons, courses }) {
    // Left to right, oldest first, as on the host.
    const charted = lessons.slice(0, CHARTED).reverse();
    const top = sums.scoreCeiling(charted.map((lesson) => lesson.average));
    const bars = charted
      .map(
        (lesson, index) => `<button type="button" class="score-bar" data-progress-lesson="${esc(lesson.roomId)}" style="--size:${Math.max(2, (Math.min(lesson.average, top) / top) * 100)}%;--i:${index}" aria-label="${esc([lessonName(courses, lesson), t("averageOf", { avg: lesson.average })].join(" · "))}">
          <span class="score-bar-space"><b>${lesson.average}</b><i></i></span><span class="score-bar-day">${dayMarkup(lesson.at, charted[index - 1]?.at)}</span>
        </button>`
      )
      .join("");
    return `<section class="paper progress-card progress-scores">
      <h2>${esc(t("scores"))}</h2>
      <div class="progress-chart"><div class="progress-axis" aria-hidden="true"><span>${top}</span><span>${top / 2}</span><span>0</span></div><div class="score-bars">${bars}</div></div>
      <div class="progress-lesson" id="progress-lesson" aria-live="polite"></div>
    </section>`;
  }

  const lessonName = (courses, lesson) => [lessonDate(lesson.at), courses.find((course) => course.courseId === lesson.courseId)?.name].filter(Boolean).join(" · ");

  // The lesson picked on the chart: its bar, its line under the chart, and who came to it.
  function renderLesson(now = facts()) {
    const { lesson, lessons, roster, scores, courses } = now;
    document.querySelectorAll("#class-progress [data-progress-lesson]").forEach((bar) => {
      const on = bar.dataset.progressLesson === lesson.roomId;
      bar.classList.toggle("is-on", on);
      bar.setAttribute("aria-pressed", String(on));
    });
    $id("progress-lesson").innerHTML = `<p><strong>${esc(lessonName(courses, lesson))}</strong></p>
      <p class="hint">${esc(t("lessonLine", { n: lesson.students.length, exercises: lesson.exercises, avg: lesson.average }))}${lessons.length > 1 ? `<br>${esc(t("scoresHint"))}` : ""}</p>`;

    const box = $id("progress-attendance");
    const date = dateText(lesson.at, { ...DAY, weekday: "short" });
    if (!roster.length) {
      box.innerHTML = `<h2>${esc(t("attendance"))}</h2><p class="hint">${esc(date)}</p><p>${esc(t("noRoster"))}</p>`;
      return;
    }
    const absent = sums.absentFrom(roster, lesson, scores);
    const names = roster.map(sums.studentName);
    const missing = names.filter((_, index) => absent.has(index));
    const here = new Set(names.map((name) => name.toLowerCase()));
    const ids = new Set(roster.map((student) => String(student.id ?? "")));
    const guests = new Set(
      scores
        .filter((record) => record.roomId === lesson.roomId && !ids.has(record.studentUserId) && !here.has(record.displayName.trim().toLowerCase()))
        .map((record) => record.studentUserId)
    ).size;
    const seats = names
      .map((name, index) => {
        const label = t(absent.has(index) ? "seatAbsent" : "seatCame", { name });
        return `<li class="progress-seat${absent.has(index) ? " is-absent" : ""}" title="${esc(label)}"><span aria-hidden="true">${esc(sums.studentInitials(name))}</span><span class="visually-hidden">${esc(label)}</span></li>`;
      })
      .join("");
    box.innerHTML = `<h2>${esc(t("attendance"))}</h2>
      <p class="progress-came"><strong>${esc(t("came", { n: names.length - missing.length, total: names.length }))}</strong></p>
      <p class="hint">${esc([date, guests ? t("lessonGuests", { n: guests }) : ""].filter(Boolean).join(" · "))}</p>
      <ul class="progress-seats${names.length > 30 ? " is-many" : ""}">${seats}</ul>
      <p class="progress-absent" title="${esc(missing.join("、"))}">${esc(missing.length ? t("absent", { names: missing.join(locale().startsWith("zh") ? "、" : ", ") }) : t("allCame"))}</p>`;
  }

  function newClassCard({ courses }) {
    const next = courses.find((course) => course.status !== "completed");
    return `<section class="paper progress-card progress-new"><img class="empty-tommy" src="/assets/cms/tommy-book.webp" alt="" width="640" height="640" /><div><h2>${esc(t("noLessons"))}</h2><p>${esc(t("noLessonsBody"))}</p>${next ? teachLink(next, "is-big") : ""}</div></section>`;
  }

  // ---- Courses ----

  function teachLink(course, cls) {
    const params = new URLSearchParams({ class: view.classId, course: String(course.courseId) });
    return `<a class="btn btn-teach ${cls}" href="${esc(`/host.html?${params}`)}" aria-label="${esc(`${t("teach")} · ${course.name}`)}">${esc(t("teach"))}</a>`;
  }

  function renderCourses({ courses } = facts()) {
    const box = $id("progress-courses");
    if (!courses.length) {
      box.innerHTML = `<div class="paper home-empty"><div><h2>${esc(t("noCourses"))}</h2><p>${esc(t("noCoursesBody"))}</p><div class="row"><button type="button" class="btn primary" data-progress-courses>${esc(t("goCourses"))}</button></div></div></div>`;
      return;
    }
    // The server puts started courses first, last taught first.
    const shown = view.allCourses || courses.length <= COURSES_SHOWN + 1 ? courses : courses.slice(0, COURSES_SHOWN);
    const rows = shown.map((course) => {
      const done = course.status === "completed";
      const status = done ? t("finished") : course.status === "not_started" ? t("notStarted") : "";
      const count = course.totalExercises ? t("exercises", { done: course.completedCount, total: course.totalExercises }) : t("noExercises");
      const line = [status, count, !done && course.lastSectionTitle ? t("lastSection", { section: course.lastSectionTitle }) : "", course.hardest ? t("hardest", { title: course.hardest }) : ""];
      return `<li class="progress-course${done ? " is-completed" : ""}">
        <div class="progress-course-cover">${window.cmsCoverMarkup(course.name, course.banner)}</div>
        <div class="progress-course-text"><h3>${esc(course.name)}</h3>
          <div class="progress-course-bar"><span class="progress-track" aria-hidden="true"><span style="width:${course.percent}%"></span></span><b>${done ? "✓ " : ""}${course.percent}%</b></div>
          <p class="hint">${esc(line.filter(Boolean).join(" · "))}</p></div>
        <div class="progress-course-actions">${done ? "" : teachLink(course, "")}<button type="button" class="btn ghost" data-progress-edit="${course.courseId}" aria-label="${esc(`${t("edit")} · ${course.name}`)}">${esc(t("edit"))}</button></div>
      </li>`;
    });
    box.innerHTML = `<ul class="paper progress-courses">${rows.join("")}</ul>${moreButton("courses", courses.length > COURSES_SHOWN + 1, view.allCourses, t("moreCourses", { n: courses.length - COURSES_SHOWN }), t("fewerClasses"))}`;
  }

  const moreButton = (what, useful, open, more, less) =>
    useful ? `<button type="button" class="btn ghost progress-more" data-progress-more="${what}" aria-expanded="${open}">${esc(open ? less : more)}</button>` : "";

  // ---- Students ----

  function tags(row) {
    const out = [];
    if (row.missed > 1) out.push(["is-follow", t("tagMissedMany", { n: row.missed })]);
    if (row.low) out.push(["is-follow", t("tagLow")]);
    if (row.missed === 1) out.push(["", t("tagMissed")]);
    return out.map(([cls, text]) => `<span class="progress-tag ${cls}">${esc(text)}</span>`).join("");
  }

  function renderStudents(now = facts()) {
    const box = $id("progress-students");
    const { students, guests, lessons } = now;
    const follow = students.filter(sums.needsFollowUp);
    const missed = students.filter((row) => row.missed > 0);
    // The ones to look after first, then the most points.
    const rank = (row) => (sums.needsFollowUp(row) ? 0 : row.missed ? 1 : 2);
    const picked = { all: students, follow, missed }[view.filter] || students;
    const list = [...picked].sort((a, b) => rank(a) - rank(b) || b.total - a.total || a.name.localeCompare(b.name));
    const long = view.filter === "all" && list.length > STUDENTS_SHOWN + 2;
    const shown = long && !view.allStudents ? list.slice(0, STUDENTS_SHOWN) : list;
    const dots = Math.min(LESSON_DOTS, lessons.length);
    const flagged = dots > 0 && students.some((row) => row.came);

    const filters = [["all", students.length], ["follow", follow.length], ["missed", missed.length]]
      .map(([key, n]) => `<button type="button" class="progress-filter${view.filter === key ? " is-on" : ""}" data-progress-filter="${key}" aria-pressed="${view.filter === key}">${esc(t({ all: "filterAll", follow: "filterFollow", missed: "filterMissed" }[key], { n }))}</button>`)
      .join("");
    const rows = shown
      .map((row) => {
        const came = (row.came || []).slice(0, dots).reverse();
        const lessonsCell = flagged
          ? `<td class="progress-dots-cell"><span class="progress-dots" role="img" aria-label="${esc(t("cameOf", { n: came.filter(Boolean).length, total: dots }))}">${came.map((on) => `<i class="${on ? "is-on" : ""}"></i>`).join("")}</span></td>`
          : "";
        return `<tr><th scope="row"><span class="progress-name"><span class="progress-face${row.missed ? " is-absent" : ""}" aria-hidden="true">${esc(sums.studentInitials(row.name))}</span><span class="progress-who"><span>${esc(row.name)}</span>${tags(row)}</span></span></th>${lessonsCell}<td>${row.exercises ? row.average : "–"}</td><td>${row.total}</td><td>${esc(dateText(row.last, DAY) || t("never"))}</td></tr>`;
      })
      .join("");
    const head = `<tr><th scope="col">${esc(t("colName"))}</th>${flagged ? `<th scope="col" class="progress-dots-cell">${esc(t("colLessons", { n: dots }))}</th>` : ""}<th scope="col">${esc(t("colAverage"))}</th><th scope="col">${esc(t("colTotal"))}</th><th scope="col">${esc(t("colLast"))}</th></tr>`;
    const table = !students.length
      ? `<p class="paper progress-none">${esc(t("noStudents"))}</p>`
      : !list.length
        ? `<p class="paper progress-none">${esc(t("filterNone"))}</p>`
        : `<div class="paper progress-table-wrap"><table class="progress-table"><thead>${head}</thead><tbody>${rows}</tbody></table></div>`;
    const guestsOpen = $id("progress-guests")?.open ? " open" : "";
    const guestList = guests.length
      ? `<details class="paper progress-guests" id="progress-guests"${guestsOpen}><summary>${esc(t("guests", { n: guests.length }))}</summary><p class="hint">${esc(t("guestsHint"))}</p><ul>${guests
          .map((row) => `<li><strong>${esc(row.name)}</strong> <span class="hint">${esc(t("guestLine", { points: row.total, n: row.rooms.size }))}</span></li>`)
          .join("")}</ul></details>`
      : "";
    box.innerHTML = `<div class="progress-students-head"><h2>${esc(t("students"))}</h2>${flagged ? `<div class="progress-filters">${filters}</div>` : ""}</div>
      ${flagged ? `<p class="hint progress-follow-hint">${esc(t("followHint"))}</p>` : ""}
      ${table}${moreButton("students", long, view.allStudents, t("showAll", { n: students.length }), t("showLess"))}${guestList}`;
  }

  // ---- Presses ----

  // A part drawn again loses the keyboard's place: put it back on the same button.
  function redraw(draw, selector) {
    draw();
    document.querySelector(`#screen-cms-dashboard ${selector}`)?.focus({ preventScroll: true });
  }

  document.addEventListener("click", (event) => {
    const btn = event.target.closest?.("#screen-cms-dashboard button");
    if (!btn) return;
    const { progressClass, progressLesson, progressMore, progressFilter, progressEdit } = btn.dataset;
    if (progressClass) {
      redraw(() => show(progressClass), `[data-progress-class="${CSS.escape(progressClass)}"]`);
    } else if (progressLesson) {
      view.lessonId = progressLesson;
      renderLesson();
    } else if (progressMore) {
      const key = { classes: "allClasses", courses: "allCourses", students: "allStudents" }[progressMore];
      view[key] = !view[key];
      redraw({ classes: renderClasses, courses: renderCourses, students: renderStudents }[progressMore], `[data-progress-more="${progressMore}"]`);
    } else if (progressFilter) {
      view.filter = progressFilter;
      redraw(renderStudents, `[data-progress-filter="${progressFilter}"]`);
    } else if (progressEdit) {
      openCourseEditor(Number(progressEdit));
    } else if (btn.hasAttribute("data-progress-courses")) {
      enterCourseList();
    } else if (btn.hasAttribute("data-progress-retry")) {
      open();
    }
  });

  // A new language draws the page again from what is already here.
  window.LangoI18n?.onChange?.(() => {
    if (!$id("screen-cms-dashboard")?.classList.contains("active") || !classes().length) return;
    renderClasses();
    if (cache.has(view.classId)) render();
  });

  // Logging out: the next teacher starts with nothing of this one's.
  function reset() {
    asked += 1;
    cache.clear();
    Object.assign(view, { classId: "", lessonId: "", filter: "all", allClasses: false, allCourses: false, allStudents: false });
    for (const id of ["progress-classes", "class-progress"]) if ($id(id)) $id(id).innerHTML = "";
  }

  window.cmsClassProgress = { open, reset };
})();
