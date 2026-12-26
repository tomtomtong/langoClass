// The teachers' preview (linked from the CMS; worker/join-page.js and host-page.js send the old
// ?preview=1 links here). It frames the real student page and the real host app in their preview
// mode, ?demo=<scene>: a made-up class that never reaches a room or the server
// (rn/packages/core/src/demo).
(() => {
  const TEXT = {
    en: {
      title: "Preview", note: "Sample class. Nothing here reaches your students.",
      viewLabel: "Which screen", scenesLabel: "Moments in a class", stageLabel: "Preview screen", lookLabel: "Look", sizeLabel: "Device",
      student: "Student's phone", host: "Teacher's big screen", standard: "Standard", elderly: "Seniors", phone: "Phone", tablet: "Tablet", again: "Play again",
      scenes: {
        student: { join: "Join", waiting: "Waiting for class", video: "Watching a video", quiz: "Quiz question", result: "Quiz result", podium: "Leaderboard", buzz: "Buzz In", turn: "Their turn to speak", open: "Everyone answers", poll: "Poll", spell: "Spelling race", ended: "Class ended" },
        host: { home: "Home", waiting: "Waiting room", sections: "Course units", slides: "Slides", quiz: "Quiz question", result: "Quiz result", podium: "Leaderboard", buzz: "Buzz In", open: "Everyone answers" },
      },
    },
    yue: {
      title: "預覽", note: "示範班嚟㗎，唔會影響你啲學生。",
      viewLabel: "睇邊個畫面", scenesLabel: "上堂嘅時刻", stageLabel: "預覽畫面", lookLabel: "外觀", sizeLabel: "裝置",
      student: "學生手機", host: "老師大電視", standard: "標準", elderly: "長者", phone: "手機", tablet: "平板", again: "再播一次",
      scenes: {
        student: { join: "入班", waiting: "等上堂", video: "睇片", quiz: "選擇題", result: "答題結果", podium: "龍虎榜", buzz: "搶答題", turn: "輪到佢講", open: "全班作答", poll: "投票", spell: "串字比賽", ended: "落堂" },
        host: { home: "首頁", waiting: "等候室", sections: "課程單元", slides: "簡報", quiz: "選擇題", result: "答題結果", podium: "龍虎榜", buzz: "搶答題", open: "全班作答" },
      },
    },
    "zh-TW": {
      title: "預覽", note: "這是示範班，不會影響你的學生。",
      viewLabel: "看哪個畫面", scenesLabel: "上課的時刻", stageLabel: "預覽畫面", lookLabel: "外觀", sizeLabel: "裝置",
      student: "學生手機", host: "老師大螢幕", standard: "標準", elderly: "長者", phone: "手機", tablet: "平板", again: "再播一次",
      scenes: {
        student: { join: "加入課堂", waiting: "等待上課", video: "看影片", quiz: "選擇題", result: "答題結果", podium: "排行榜", buzz: "搶答題", turn: "輪到他說", open: "全班作答", poll: "投票", spell: "拼字比賽", ended: "下課" },
        host: { home: "首頁", waiting: "等候室", sections: "課程單元", slides: "簡報", quiz: "選擇題", result: "答題結果", podium: "排行榜", buzz: "搶答題", open: "全班作答" },
      },
    },
    "zh-CN": {
      title: "预览", note: "这是示范班，不会影响你的学生。",
      viewLabel: "看哪个画面", scenesLabel: "上课的时刻", stageLabel: "预览画面", lookLabel: "外观", sizeLabel: "设备",
      student: "学生手机", host: "老师大屏幕", standard: "标准", elderly: "长者", phone: "手机", tablet: "平板", again: "再播一次",
      scenes: {
        student: { join: "加入课堂", waiting: "等待上课", video: "看视频", quiz: "选择题", result: "答题结果", podium: "排行榜", buzz: "抢答题", turn: "轮到他说", open: "全班作答", poll: "投票", spell: "拼字比赛", ended: "下课" },
        host: { home: "首页", waiting: "等候室", sections: "课程单元", slides: "幻灯片", quiz: "选择题", result: "答题结果", podium: "排行榜", buzz: "抢答题", open: "全班作答" },
      },
    },
  };
  // The CMS's links name the old page's layouts (exercise-utils.js joinPreviewLayoutForExercise).
  const LAYOUTS = { video: "video", "buzzin-join": "buzz", "buzzin-turn": "turn", "open-answer": "open", "mc-question": "quiz" };
  const SIZES = { phone: [390, 844, 44], tablet: [820, 1180, 28], host: [1280, 720, 14] };
  const FIRST = { student: "waiting", host: "waiting" };

  const params = new URLSearchParams(location.search);
  const stored = (() => {
    try {
      return localStorage.getItem("lango_ui_locale") || "";
    } catch {
      return "";
    }
  })();
  const lang = [params.get("lang"), stored, navigator.language === "zh-HK" ? "yue" : navigator.language].find((code) => TEXT[code]) || "en";
  const text = TEXT[lang];
  const pick = (value, allowed, fallback) => (Object.hasOwn(allowed, value || "") ? value : fallback);
  const state = { view: pick(params.get("view"), text.scenes, "student"), look: params.get("look") === "elderly" ? "elderly" : "standard", size: params.get("size") === "tablet" ? "tablet" : "phone" };
  state.scene = pick(params.get("scene") || LAYOUTS[params.get("layout")], text.scenes[state.view], FIRST[state.view]);

  const $ = (id) => document.getElementById(id);
  document.documentElement.lang = lang === "yue" ? "zh-HK" : lang;
  document.title = `${text.title} · Lango Class`;
  document.querySelectorAll("[data-t]").forEach((node) => (node.textContent = text[node.dataset.t]));
  document.querySelectorAll("[data-t-label]").forEach((node) => node.setAttribute("aria-label", text[node.dataset.tLabel]));

  function fill(node, entries, current, attribute, choose) {
    const focused = node.contains(document.activeElement);
    node.replaceChildren(
      ...entries.map(([value, label]) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.dataset.value = value;
        button.setAttribute(attribute, String(value === current));
        button.addEventListener("click", () => choose(value));
        return button;
      })
    );
    const active = node.querySelector(`[${attribute}="true"]`);
    if (focused) active?.focus({ preventScroll: true });
    if (active && node.scrollWidth > node.clientWidth) node.scrollLeft = active.offsetLeft - node.offsetLeft - 60;
  }

  function set(patch) {
    if (patch.view && patch.view !== state.view) {
      // The same moment on the other screen when it has one.
      patch.scene = pick(state.scene, text.scenes[patch.view], FIRST[patch.view]);
    }
    Object.assign(state, patch);
    render();
  }

  function render() {
    const options = (...keys) => keys.map((key) => [key, text[key]]);
    fill($("views"), options("student", "host"), state.view, "aria-pressed", (view) => set({ view }));
    fill($("scenes"), Object.entries(text.scenes[state.view]), state.scene, "aria-current", (scene) => set({ scene }));
    fill($("looks"), options("standard", "elderly"), state.look, "aria-pressed", (look) => set({ look }));
    fill($("sizes"), options("phone", "tablet"), state.size, "aria-pressed", (size) => set({ size }));
    $("sizes").hidden = state.view === "host";
    const next = new URLSearchParams({ view: state.view, scene: state.scene, look: state.look, ...(state.view === "student" ? { size: state.size } : {}), lang });
    history.replaceState(null, "", `${location.pathname}?${next}`);
    play();
  }

  // A new frame each time, so every scene starts from its beginning.
  function play() {
    const frame = document.createElement("iframe");
    frame.title = `${text[state.view]} · ${text.scenes[state.view][state.scene]}`;
    frame.src = `/${state.view === "host" ? "host" : "join"}.html?${new URLSearchParams({ demo: state.scene, look: state.look, lang })}`;
    $("device").replaceChildren(frame);
    fit();
  }

  function fit() {
    const [width, height, radius] = SIZES[state.view === "host" ? "host" : state.size];
    const { clientWidth, clientHeight } = $("stage");
    const scale = Math.max(0.1, Math.min((clientWidth - 48) / width, (clientHeight - 40) / height, state.view === "host" ? 2 : 1));
    Object.assign($("device").style, { width: `${width}px`, height: `${height}px`, borderRadius: `${radius}px`, transform: `scale(${scale}) translate(-50%, -50%)` });
  }

  $("again").addEventListener("click", play);
  new ResizeObserver(fit).observe($("stage"));
  render();
})();
