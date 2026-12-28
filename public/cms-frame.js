// The CMS frame (menu on the left, tools at the top) for the pages that are not cms.html itself:
// the autoclass studio and its students' answers. cms.html has the same frame written out, with
// its own screens behind the menu; here every item is a link back to it.
(() => {
  const PREFS_KEY = "lango_host_prefs"; // cms.js STORAGE_KEY
  const TEXT_SIZE_KEY = "lango.cms.textSize"; // cms.js CMS_TEXT_SIZE_KEY
  const TEXT_SIZES = ["md", "lg", "xl"];
  const i18n = window.LangoI18n;
  const t = (key, vars) => i18n?.t?.(key, vars) ?? key;
  const read = (store, key) => {
    try {
      return store.getItem(key);
    } catch {
      return null;
    }
  };
  const json = (text) => {
    try {
      return JSON.parse(text || "null");
    } catch {
      return null;
    }
  };

  const viewAs = json(read(sessionStorage, "lango_view_as"));
  const auth = viewAs?.token && viewAs.user?.id ? viewAs : json(read(localStorage, PREFS_KEY));
  const user = auth?.token ? auth.user : null;

  const icon = (paths) =>
    `<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
  const NAV = [
    ["/cms.html", "cms.nav.home", '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>'],
    ["/cms.html#courses", "cms.nav.courses", '<path d="M12 6.5C10.5 5 8 4.5 4 4.5V18c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2V4.5c-4 0-6.5.5-8 2Z"/><path d="M12 6.5V20"/>'],
    ["/cms.html#progress", "cms.dash.kicker", '<path d="M4 20h16"/><path d="M7 16v-4"/><path d="M12 16V6"/><path d="M17 16V9"/>'],
    ["/autoclass-studio.html", "cms.nav.autoclass", '<path d="m4 20 11-11"/><path d="m13 7 4 4"/><path d="M18 3v4"/><path d="M16 5h4"/><path d="M8 4v3"/><path d="M6.5 5.5h3"/><path d="M19 14v3"/><path d="M17.5 15.5h3"/>'],
    ["/cms.html#community", "cms.nav.community", '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.4-3.6 3-5.5 6.5-5.5s6.1 1.9 6.5 5.5"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4"/><path d="M18.2 15c2 .8 3.1 2.5 3.3 5"/>'],
  ];

  document.querySelector(".sidebar").innerHTML = `
    <a class="brand sidebar-brand" href="/cms.html"><img class="brand-logo" src="/assets/login/langoclass_logo.svg" alt="Lango Classroom" /></a>
    <nav class="sidebar-nav" data-i18n="cms.nav.main" data-i18n-attr="aria-label" aria-label="CMS navigation">${NAV.map(
      ([href, key, paths]) =>
        `<a class="nav-link${key === "cms.nav.autoclass" ? " active" : ""}" href="${href}"${href === location.pathname ? ' aria-current="page"' : ""}>${icon(paths)}<span data-i18n="${key}"></span></a>`
    ).join("")}</nav>
    <div class="sidebar-foot"${user ? "" : " hidden"}>
      <span class="teacher-chip" id="frame-teacher"></span>
      <button class="btn ghost small sidebar-logout" type="button" id="frame-logout">${icon('<path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5"/><path d="m15 8 4 4-4 4"/><path d="M19 12H9"/>')}<span data-i18n="common.logout">Log out</span></button>
    </div>`;

  // After what the page keeps there itself (the studio's tokens).
  document.querySelector(".topbar").insertAdjacentHTML(
    "beforeend",
    `<div class="topbar-tools">
      <div class="menu" id="settings-menu">
        <button class="btn ghost small topbar-btn" type="button" aria-haspopup="true" aria-expanded="false">${icon('<path d="M4 7h9"/><path d="M19 7h1"/><circle cx="16" cy="7" r="2.5"/><path d="M4 17h1"/><path d="M11 17h9"/><circle cx="8" cy="17" r="2.5"/>')}<span data-i18n="cms.nav.settings">Settings</span></button>
        <div class="menu-list settings-panel">
          <p class="settings-label" data-i18n="cms.nav.textSize">Text size</p>
          <div class="cms-textsize" role="group" data-i18n="cms.nav.textSize" data-i18n-attr="aria-label" aria-label="Text size">${TEXT_SIZES.map(
            (size, i) => `<button type="button" class="cms-textsize-btn${i ? ` cms-textsize-btn--${size}` : ""}" data-text-size="${size}" aria-pressed="false">A${"+".repeat(i)}</button>`
          ).join("")}</div>
          <p class="settings-label" id="frame-language-label" data-i18n="cms.nav.language">Language</p>
          <ul class="cms-language-menu" id="frame-language" role="listbox" aria-labelledby="frame-language-label"></ul>
        </div>
      </div>
      <a class="btn small topbar-host" href="/host.html">${icon('<path d="M8 5.5v13l10.5-6.5Z" fill="currentColor"/>')}<span data-i18n="cms.nav.host">Teach</span></a>
    </div>`
  );

  // ── Text size ──────────────────────────────────────────────────────────────────────────────
  function setTextSize(size) {
    const next = TEXT_SIZES.includes(size) ? size : "lg";
    document.documentElement.dataset.cmsTextSize = next;
    document.querySelectorAll("[data-text-size]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.textSize === next)));
    return next;
  }
  setTextSize(read(localStorage, TEXT_SIZE_KEY));
  document.querySelector(".cms-textsize").addEventListener("click", (event) => {
    const size = event.target.closest("[data-text-size]")?.dataset.textSize;
    if (!size) return;
    try {
      localStorage.setItem(TEXT_SIZE_KEY, setTextSize(size));
    } catch {
      /* not kept for the next page */
    }
  });

  // ── The settings panel ─────────────────────────────────────────────────────────────────────
  const menu = document.getElementById("settings-menu");
  const menuButton = menu.querySelector("button");
  const openMenu = (open) => {
    menu.classList.toggle("open", open);
    menuButton.setAttribute("aria-expanded", String(open));
  };
  menuButton.addEventListener("click", () => openMenu(!menu.classList.contains("open")));
  menu.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !menu.classList.contains("open")) return;
    openMenu(false);
    menuButton.focus();
  });
  document.addEventListener("click", (event) => {
    // Choosing a language draws the list again; that click was still inside.
    if (event.target.isConnected && !menu.contains(event.target)) openMenu(false);
  });

  // ── Language ───────────────────────────────────────────────────────────────────────────────
  const languages = document.getElementById("frame-language");
  function drawLanguages() {
    const now = i18n.getLocale();
    const hadFocus = languages.contains(document.activeElement);
    languages.innerHTML = i18n
      .getLocales()
      .map(({ code, label }) => {
        const on = code === now;
        return `<li class="cms-language-option${on ? " is-selected" : ""}" role="option" data-value="${code}" tabindex="${on ? 0 : -1}" aria-selected="${on}"><span class="cms-language-option-label">${label}</span><span class="cms-language-option-check" aria-hidden="true"></span></li>`;
      })
      .join("");
    if (hadFocus) languages.querySelector(".is-selected")?.focus();
  }
  languages.addEventListener("click", (event) => {
    const code = event.target.closest("[data-value]")?.dataset.value;
    if (code) i18n.setLocale(code);
  });
  languages.addEventListener("keydown", (event) => {
    const options = [...languages.children];
    const index = options.indexOf(document.activeElement);
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (index < 0 || (!step && event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    if (step) options[(index + step + options.length) % options.length].focus();
    else i18n.setLocale(options[index].dataset.value);
  });

  // ── Who is signed in ───────────────────────────────────────────────────────────────────────
  function drawTeacher() {
    if (!user) return;
    const name = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || user.email || `User #${user.id}`;
    const chip = document.getElementById("frame-teacher");
    chip.textContent = name;
    chip.title = t("cms.loggedInAs", { name });
  }
  document.getElementById("frame-logout").addEventListener("click", () => {
    if (viewAs) {
      sessionStorage.removeItem("lango_view_as");
      location.href = "/admin.html";
      return;
    }
    const prefs = json(read(localStorage, PREFS_KEY)) || {};
    localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs, token: null, user: null }));
    location.href = "/cms.html";
  });

  i18n.init();
  i18n.useBrowserLocale();
  drawLanguages();
  drawTeacher();
  i18n.onChange(() => {
    drawLanguages();
    drawTeacher();
  });
})();
