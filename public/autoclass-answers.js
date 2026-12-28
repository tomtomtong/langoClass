// The autoclass answers page: what students said to open questions, grouped by question.
(() => {
  const $ = (id) => document.getElementById(id);
  const i18n = window.LangoI18n;
  const t = (key, vars) => i18n.t(key, vars);

  i18n.addMessagesAll({
    en: {
      "answers.back": "‹ Autoclass lessons",
      "answers.title": "Students' answers",
      "answers.lesson": "Lesson",
      "answers.hint": "What students said to an open question, written down. Only the teacher of the class can see it.",
      "answers.signinTitle": "Sign in first",
      "answers.signinBody": "Open the CMS and sign in, then come back here.",
      "answers.openCms": "Open the CMS",
      "answers.empty": "No answers yet. They appear here after students speak to an open question in class.",
      "answers.all": "All lessons",
      "answers.count": "Answers: {n}",
      "answers.noQuestion": "(No question)",
      "answers.student": "Student",
      "answers.failed": "The answers could not be loaded.",
    },
    yue: {
      "answers.back": "‹ 自動課堂",
      "answers.title": "學員意見",
      "answers.lesson": "課堂",
      "answers.hint": "學員喺開放題講嘅說話，會以文字儲存喺度。只有開課嘅老師睇到。",
      "answers.signinTitle": "請先登入",
      "answers.signinBody": "打開 CMS 登入咗，再返嚟呢度。",
      "answers.openCms": "打開 CMS",
      "answers.empty": "仲未有學員意見。上堂時學員喺開放題錄音之後，就會出現喺度。",
      "answers.all": "所有課堂",
      "answers.count": "{n} 個答案",
      "answers.noQuestion": "（冇題目）",
      "answers.student": "學員",
      "answers.failed": "讀取唔到學員意見。",
    },
    "zh-TW": {
      "answers.back": "‹ 自動課堂",
      "answers.title": "學員意見",
      "answers.lesson": "課堂",
      "answers.hint": "學員在開放題說的話，會以文字儲存在這裡。只有開課的老師看得到。",
      "answers.signinTitle": "請先登入",
      "answers.signinBody": "請先打開 CMS 登入，再回到這裡。",
      "answers.openCms": "打開 CMS",
      "answers.empty": "還沒有學員意見。上課時學員在開放題錄音之後，就會出現在這裡。",
      "answers.all": "所有課堂",
      "answers.count": "{n} 個答案",
      "answers.noQuestion": "（沒有題目）",
      "answers.student": "學員",
      "answers.failed": "無法載入學員意見。",
    },
    "zh-CN": {
      "answers.back": "‹ 自动课堂",
      "answers.title": "学员意见",
      "answers.lesson": "课堂",
      "answers.hint": "学员在开放题说的话，会以文字保存在这里。只有开课的老师看得到。",
      "answers.signinTitle": "请先登录",
      "answers.signinBody": "请先打开 CMS 登录，再回到这里。",
      "answers.openCms": "打开 CMS",
      "answers.empty": "还没有学员意见。上课时学员在开放题录音之后，就会出现在这里。",
      "answers.all": "所有课堂",
      "answers.count": "{n} 个答案",
      "answers.noQuestion": "（没有题目）",
      "answers.student": "学员",
      "answers.failed": "无法载入学员意见。",
    },
  });
  i18n.applyDom();

  function readAuth() {
    try {
      const viewAs = JSON.parse(sessionStorage.getItem("lango_view_as") || "null");
      if (viewAs?.token && viewAs?.user?.id) return viewAs;
    } catch {
      /* ignore */
    }
    try {
      const prefs = JSON.parse(localStorage.getItem("lango_host_prefs") || "null");
      if (prefs?.token && prefs?.user?.id) return { token: prefs.token, user: prefs.user };
    } catch {
      /* ignore */
    }
    return null;
  }

  const auth = readAuth();
  let answers = [];

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  const when = (ms) => (ms ? new Date(ms).toLocaleString(i18n.getLocale() === "yue" ? "zh-HK" : i18n.getLocale(), { hour12: false, dateStyle: "medium", timeStyle: "short" }) : "");

  function render() {
    const lessonFilter = $("answers-lesson").value;
    const shown = answers.filter((item) => !lessonFilter || item.lessonTitle === lessonFilter);
    $("answers-empty").hidden = answers.length > 0;
    const groups = new Map();
    for (const item of shown) {
      const key = `${item.exerciseId}`;
      if (!groups.has(key)) groups.set(key, { lesson: item.lessonTitle, question: item.question, items: [] });
      groups.get(key).items.push(item);
    }
    const list = $("answers-list");
    list.replaceChildren();
    for (const group of groups.values()) {
      const box = el("section", "paper answers-group");
      box.append(el("h3", "", group.question || t("answers.noQuestion")));
      box.append(el("p", "hint", [group.lesson, t("answers.count", { n: group.items.length })].filter(Boolean).join(" · ")));
      for (const item of group.items) {
        const row = el("div", "answers-item");
        row.append(el("b", "", item.name || t("answers.student")), el("span", "", item.text), el("time", "", when(item.at)));
        box.append(row);
      }
      list.append(box);
    }
  }

  function fillLessons() {
    const select = $("answers-lesson");
    const titles = [...new Set(answers.map((item) => item.lessonTitle).filter(Boolean))];
    const chosen = select.value;
    select.replaceChildren(new Option(t("answers.all"), ""), ...titles.map((title) => new Option(title, title)));
    select.value = chosen;
    $("answers-filter").hidden = titles.length < 2;
  }

  async function load() {
    const res = await fetch("/api/autoclass/answers", {
      headers: { Accept: "application/json", Authorization: `Bearer ${auth.token}`, "X-Teacher-Id": String(auth.user.id) },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`);
    answers = data.answers || [];
    fillLessons();
    render();
  }

  if (!auth) {
    $("view-signin").hidden = false;
  } else {
    $("view-answers").hidden = false;
    $("answers-lesson").addEventListener("change", render);
    i18n.onChange(() => {
      if (!answers.length) return;
      fillLessons();
      render();
    });
    load().catch((error) => {
      $("answers-error").textContent = error.message || t("answers.failed");
    });
  }
})();
