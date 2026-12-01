// The admin's list of autoclass lessons with an Approve button (worker/autoclass-api.js: GET /api/autoclass/lessons,
// POST /api/autoclass/lessons/:id/approve). It uses the sign-in the CMS keeps in localStorage.
(function () {
  "use strict";

  const PREF_KEYS = ["lango_host_prefs", "lango_host_prefs_hk"];
  const msg = document.getElementById("msg");
  const table = document.getElementById("lessons");
  const body = table.querySelector("tbody");

  function login() {
    for (const key of PREF_KEYS) {
      try {
        const data = JSON.parse(localStorage.getItem(key) || "null");
        if (data?.token && data?.user?.id) return { token: data.token, id: data.user.id };
      } catch {
        /* ignore */
      }
    }
    return null;
  }

  const user = login();
  const say = (text, error = false) => {
    msg.textContent = text;
    msg.classList.toggle("err", error);
  };

  async function api(path, method = "GET", payload) {
    const headers = { Accept: "application/json", Authorization: `Bearer ${user.token}`, "X-Teacher-Id": String(user.id) };
    if (payload !== undefined) headers["Content-Type"] = "application/json";
    const res = await fetch(path, { method, headers, body: payload !== undefined ? JSON.stringify(payload) : undefined });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.message || `錯誤 ${res.status}`), { status: res.status });
    return data;
  }

  const esc = (value) => String(value ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const when = (iso) => (iso ? new Date(iso).toLocaleString("zh-HK", { hour12: false }) : "");

  function render(lessons) {
    table.hidden = !lessons.length;
    if (!lessons.length) return say("暫時冇課堂。");
    say("");
    body.innerHTML = lessons
      .map((lesson) => {
        const approved = lesson.status === "approved";
        return `<tr>
          <td><strong>${esc(lesson.title || lesson.id)}</strong><br /><span class="muted">${esc(lesson.id)} · ${lesson.scenes} 個 scene${lesson.published ? (lesson.published.current ? " · 已 publish" : " · 已 publish（內容有改）") : ""}</span></td>
          <td>${esc(lesson.teacherId)}</td>
          <td>${esc(when(lesson.updatedAt))}</td>
          <td><span class="badge ${approved ? "approved" : "pending"}">${approved ? "已批准" : "待批准"}</span>${approved && lesson.approvedBy ? `<br /><span class="muted">${esc(lesson.approvedBy)} · ${esc(when(lesson.approvedAt))}</span>` : ""}</td>
          <td><button type="button" class="${approved ? "undo" : "go"}" data-id="${esc(lesson.id)}" data-approve="${approved ? "0" : "1"}">${approved ? "取消批准" : "批准"}</button></td>
        </tr>`;
      })
      .join("");
  }

  async function load() {
    try {
      render((await api("/api/autoclass/lessons")).lessons);
    } catch (err) {
      table.hidden = true;
      say(err.status === 403 ? "只有管理員可以批准課堂。請用管理員帳號登入 CMS。" : err.status === 401 ? "請先喺 CMS 登入。" : err.message, true);
    }
  }

  body.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-id]");
    if (!button) return;
    button.disabled = true;
    try {
      await api(`/api/autoclass/lessons/${encodeURIComponent(button.dataset.id)}/approve`, "POST", { approved: button.dataset.approve === "1" });
      await load();
    } catch (err) {
      say(err.message, true);
      button.disabled = false;
    }
  });

  if (!user) say("請先喺 CMS 登入。", true);
  else void load();
})();
