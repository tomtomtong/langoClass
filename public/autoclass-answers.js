// The autoclass answers page: what students said to open questions, grouped by question.
(() => {
  const $ = (id) => document.getElementById(id);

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

  const when = (ms) => (ms ? new Date(ms).toLocaleString("zh-HK", { hour12: false, dateStyle: "medium", timeStyle: "short" }) : "");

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
      box.append(el("h3", "", group.question || "（冇題目）"));
      box.append(el("p", "hint", `${group.lesson || ""} · ${group.items.length} 個答案`));
      for (const item of group.items) {
        const row = el("div", "answers-item");
        row.append(el("b", "", item.name || "學員"), el("span", "", item.text), el("time", "", when(item.at)));
        box.append(row);
      }
      list.append(box);
    }
  }

  function fillLessons() {
    const select = $("answers-lesson");
    const titles = [...new Set(answers.map((item) => item.lessonTitle).filter(Boolean))];
    select.replaceChildren(new Option("全部堂課", ""), ...titles.map((title) => new Option(title, title)));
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
    load().catch((error) => {
      $("answers-error").textContent = error.message || "讀取失敗";
    });
  }
})();
