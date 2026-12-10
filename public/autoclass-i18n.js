/**
 * Words on the self-running class page (autoclass.html, autoclass.js), in one language at a time.
 * The English text is the key: acT("Skip question") gives the sentence in the page's language and
 * falls back to the English when a language has no entry. {name} style parts are filled from `vars`.
 * Elements in autoclass.html carry their English as the text and get `data-ac` (the text),
 * `data-ac-html` (the inner HTML) or `data-ac-attr="title,placeholder,alt,aria-label"` (those attributes).
 *
 * The language is the teacher's (lango_ui_locale, or the host page's uiLocale). With neither it is
 * Cantonese: this page is for the Hong Kong class. Loaded before autoclass.js.
 */
(function (global) {
  // [English, 廣東話, 繁體中文, 简体中文]
  const ROWS = [
    // ---- The setup card ----
    ["Autoclass (internal test) · LangoClass", "自動課堂（內部測試）· LangoClass", "自動課堂（內部測試）· LangoClass", "自动课堂（内部测试）· LangoClass"],
    ["Internal test · Autoclass", "內部測試 · 自動課堂", "內部測試 · 自動課堂", "内部测试 · 自动课堂"],
    ["Self-running class", "自動上堂", "自動上課", "自动上课"],
    ["Loading lesson…", "載入緊課堂…", "正在載入課程…", "正在载入课程…"],
    [
      'Sign in on <a href="/host.html">the host page</a> first, then come back here.',
      '請先喺<a href="/host.html">老師頁面</a>登入，再返嚟呢度。',
      '請先在<a href="/host.html">老師頁面</a>登入，再回到這裡。',
      '请先在<a href="/host.html">老师页面</a>登录，再回到这里。',
    ],
    ["Students' phones", "學生部手機", "學生手機", "学生手机"],
    ["Lesson default", "跟課堂預設", "依課程預設", "按课程默认"],
    ["Standard", "標準", "標準", "标准"],
    ["Standard, light-blue background", "標準，淺藍背景", "標準，淺藍背景", "标准，浅蓝背景"],
    ["Elderly (big type, light-blue background)", "長者版（大字，淺藍背景）", "長者版（大字，淺藍背景）", "长者版（大字，浅蓝背景）"],
    ["Background", "背景", "背景", "背景"],
    ["Photo blur", "相片模糊度", "相片模糊度", "照片模糊度"],
    ["Class", "班別", "班級", "班级"],
    ["Open room", "開房", "開啟房間", "开启房间"],
    [
      "Group code (empty: places on the same lesson and day link up by themselves)",
      "組別代碼（留空：同日上同一課嘅地方會自動連埋一齊）",
      "群組代碼（留空：同一天上同一課的地點會自動連線）",
      "群组代码（留空：同一天上同一课的地点会自动连线）",
    ],
    ["Auto", "自動", "自動", "自动"],
    ["Off", "唔連", "不連線", "不连线"],
    ["Join QR code", "加入二維碼", "加入二維碼", "加入二维码"],
    ["Students join at", "同學喺呢度加入", "同學請到此加入", "同学请到此加入"],
    ["Room code", "房間編號", "房間編號", "房间编号"],
    ["joined:", "已加入：", "已加入：", "已加入："],
    ["Start class", "開始上堂", "開始上課", "开始上课"],
    ["🎵 Music", "🎵 音樂", "🎵 音樂", "🎵 音乐"],
    ["🔇 Music off", "🔇 音樂關咗", "🔇 音樂已關閉", "🔇 音乐已关闭"],
    ["Try again", "再試", "再試一次", "再试一次"],

    // ---- The waiting room ----
    ["Waiting room", "等候室", "等候室", "等候室"],
    ["Scan with your phone to join", "用手機掃描加入", "用手機掃描加入", "用手机扫描加入"],
    ["Countdown starts", "開始倒數", "開始倒數", "开始倒数"],
    ["Getting ready…", "準備緊", "準備中", "准备中"],
    ["Students in", "已入場同學", "已入場同學", "已入场同学"],
    ["Number of students in", "已入場人數", "已入場人數", "已入场人数"],
    ["Waiting for students…", "等緊同學入場……", "等待同學入場……", "等待同学入场……"],
    ["Start now", "即刻開始", "立即開始", "立即开始"],
    ["Online", "上線", "上線", "在线"],
    ["Tap to fold or unfold the QR code", "撳一下收埋／展開二維碼", "點一下收合／展開二維碼", "点一下收起／展开二维码"],
    ["This class is still open (room {code}). Carry on with it?", "呢堂仲開緊（房號 {code}）。要接返嗎？", "這堂課還開著（房號 {code}）。要接著上嗎？", "这堂课还开着（房号 {code}）。要接着上吗？"],
    ["Carry on with this class", "接返呢堂", "接著上這堂", "接着上这堂"],
    ["Open a new room", "開新房間", "開新房間", "开新房间"],
    ["That room has closed. Please open a new one.", "呢個房已經冇咗，請開新房間。", "這個房間已經關閉，請開新房間。", "这个房间已经关闭，请开新房间。"],

    // ---- Setup messages ----
    ["Request failed ({status}).", "請求失敗（{status}）。", "請求失敗（{status}）。", "请求失败（{status}）。"],
    ["Could not connect to the class server.", "連唔到課堂伺服器。", "無法連線到課堂伺服器。", "无法连接到课堂服务器。"],
    ["nobody yet", "暫時未有人", "目前還沒有人", "目前还没有人"],
    ['No lesson "{id}".', "搵唔到課堂「{id}」。", "找不到課程「{id}」。", "找不到课程“{id}”。"],
    ["Lesson: {title} · {n} questions", "課堂：{title} · {n} 條題目", "課程：{title} · {n} 道題目", "课程：{title} · {n} 道题目"],
    [" · {n} speaking", " · {n} 個講嘢練習", " · {n} 個口說練習", " · {n} 个口说练习"],
    [" · {n} spelling race", " · {n} 個串字比賽", " · {n} 個拼字比賽", " · {n} 个拼字比赛"],
    [" · {n} spelling races", " · {n} 個串字比賽", " · {n} 個拼字比賽", " · {n} 个拼字比赛"],
    [" · {n} poll", " · {n} 個投票", " · {n} 個投票", " · {n} 个投票"],
    [" · {n} polls", " · {n} 個投票", " · {n} 個投票", " · {n} 个投票"],
    ["Could not load classes: {error}", "載入唔到班別：{error}", "無法載入班級：{error}", "无法载入班级：{error}"],
    ["This account has no classes.", "呢個帳戶冇班別。", "這個帳號沒有班級。", "这个账号没有班级。"],
    [" · getting the lesson ready {pct}%", " · 準備緊堂課 {pct}%", " · 正在準備課程 {pct}%", " · 正在准备课程 {pct}%"],
    [" · lesson ready", " · 堂課準備好", " · 課程已準備好", " · 课程已准备好"],
    [" · lesson ready (some files will load as needed)", " · 堂課準備好（有啲檔案會邊播邊載）", " · 課程已準備好（部分檔案會邊播邊載）", " · 课程已准备好（部分文件会边播边载）"],
    [" · video ready", " · 影片準備好", " · 影片已準備好", " · 视频已准备好"],
    [" · loading video {pct}%", " · 載入緊影片 {pct}%", " · 正在載入影片 {pct}%", " · 正在载入视频 {pct}%"],
    ["Could not load the lesson video ({code}).", "載入唔到課堂影片（{code}）。", "無法載入課程影片（{code}）。", "无法载入课程视频（{code}）。"],
    ["Watch the big screen", "請望住大螢幕", "請看大螢幕", "请看大屏幕"],
    ["PIN {code}", "房間編號 {code}", "房間編號 {code}", "房间编号 {code}"],

    // ---- Backgrounds ----
    ["Light blue (default)", "淺藍（預設）", "淺藍（預設）", "浅蓝（默认）"],
    ["Cream", "奶油白", "奶油白", "奶油白"],
    ["Mint", "薄荷綠", "薄荷綠", "薄荷绿"],
    ["Rose", "玫瑰粉", "玫瑰粉", "玫瑰粉"],
    ["Lavender", "薰衣草紫", "薰衣草紫", "薰衣草紫"],
    ["Sunny yellow", "陽光黃", "陽光黃", "阳光黄"],
    ["Photo: classroom (blurred)", "相片：課室（模糊）", "相片：教室（模糊）", "照片：教室（模糊）"],
    ["Photo: meadow and sky (blurred)", "相片：草地同天空（模糊）", "相片：草地與天空（模糊）", "照片：草地与天空（模糊）"],
    ["Your own photo…", "自己張相…", "自己的照片…", "自己的照片…"],

    // ---- The controls ----
    ["Pause", "暫停", "暫停", "暂停"],
    ["Play", "播放", "播放", "播放"],
    ["Skip question", "跳過呢題", "跳過這題", "跳过这题"],
    ["Skip poll", "跳過投票", "跳過投票", "跳过投票"],
    ["Skip spelling", "跳過串字", "跳過拼字", "跳过拼字"],
    ["Skip speaking", "跳過講嘢", "跳過口說", "跳过口说"],
    ["Skip answer", "跳過答案", "跳過回答", "跳过回答"],
    ["Skip results", "跳過結果", "跳過結果", "跳过结果"],
    ["Skip", "跳過", "跳過", "跳过"],
    ["Continue", "繼續", "繼續", "继续"],
    ["End class", "下課", "結束課堂", "结束课堂"],
    ["End this class for everyone?", "要幫全班下課嗎？", "要為全班結束課堂嗎？", "要为全班结束课堂吗？"],
    ["Class complete!", "上完堂喇！", "課堂完成！", "课堂完成！"],
    ["Replay", "重播", "重播", "重播"],

    // ---- While a question is open ----
    ["Get ready…", "準備…", "準備…", "准备…"],
    ["{n} of {total} answered", "{n} / {total} 個答咗", "{n} / {total} 人已回答", "{n} / {total} 人已回答"],
    ["Everyone answered! {n} of {total} 🎉", "全部人都答咗！{n} / {total} 🎉", "全部的人都回答了！{n} / {total} 🎉", "全部的人都回答了！{n} / {total} 🎉"],
    ["Could not send the question ({error}). Carrying on.", "發唔到條題目（{error}）。繼續上堂。", "無法送出題目（{error}）。繼續上課。", "无法送出题目（{error}）。继续上课。"],
    ["Could not send the poll ({error}). Carrying on.", "發唔到投票（{error}）。繼續上堂。", "無法送出投票（{error}）。繼續上課。", "无法送出投票（{error}）。继续上课。"],
    ["Could not send the race ({error}). Carrying on.", "發唔到比賽（{error}）。繼續上堂。", "無法送出比賽（{error}）。繼續上課。", "无法送出比赛（{error}）。继续上课。"],
    ["Could not send the machine ({error}). Carrying on.", "發唔到呢個練習（{error}）。繼續上堂。", "無法送出這個練習（{error}）。繼續上課。", "无法送出这个练习（{error}）。继续上课。"],
    ["Could not send it to the phones ({error}). Carrying on.", "發唔到去手機（{error}）。繼續上堂。", "無法送到手機（{error}）。繼續上課。", "无法送到手机（{error}）。继续上课。"],

    // ---- Polls ----
    ["Class vote · no wrong answer", "全班投票 · 冇啱錯", "全班投票 · 沒有對錯", "全班投票 · 没有对错"],
    ["Poll results", "投票結果", "投票結果", "投票结果"],
    ["Vote on your phone", "用手機投票", "用手機投票", "用手机投票"],
    ["{n} of {total} voted", "{n} / {total} 個投咗票", "{n} / {total} 人已投票", "{n} / {total} 人已投票"],
    ["Sharing the results…", "Tommy 叔叔講緊結果…", "Tommy 叔叔正在說明結果…", "Tommy 叔叔正在说明结果…"],
    ["No votes this time!", "今次冇人投票！", "這次沒有人投票！", "这次没有人投票！"],
    ["💬 Thank you for voting!", "💬 多謝大家投票！", "💬 謝謝大家投票！", "💬 谢谢大家投票！"],
    ["No votes this time — jump in on the next one!", "今次冇人投票，下次一齊投啦！", "這次沒有人投票，下次一起投吧！", "这次没有人投票，下次一起投吧！"],

    // ---- Spelling race, machines, speaking ----
    ["Spelling race", "串字比賽", "拼字比賽", "拼字比赛"],
    ["Spelled them all", "全部串啱", "全部拼對", "全部拼对"],
    ["Spelled some", "串啱一部分", "拼對一部分", "拼对一部分"],
    ["None yet", "未有", "還沒有", "还没有"],
    ["Time's up!", "時間到！", "時間到！", "时间到！"],
    ["Spell on your phone · {n} words spelled", "用手機串字 · 已串 {n} 隻字", "用手機拼字 · 已拼 {n} 個字", "用手机拼字 · 已拼 {n} 个字"],
    [" · {n} spelled them all", " · {n} 個全部串啱", " · {n} 人全部拼對", " · {n} 人全部拼对"],
    ["{done} of {total} spelled them all", "{done} / {total} 個全部串啱", "{done} / {total} 人全部拼對", "{done} / {total} 人全部拼对"],
    ["Follow the steps on your phone · step {n} of {total}", "跟住手機做 · 第 {n} / {total} 步", "跟著手機做 · 第 {n} / {total} 步", "跟着手机做 · 第 {n} / {total} 步"],
    [" · {n} finished", " · {n} 個做完", " · {n} 人完成", " · {n} 人完成"],
    ["{done} of {total} finished", "{done} / {total} 個做完", "{done} / {total} 人完成", "{done} / {total} 人完成"],
    ["Answer on your phone", "用手機答", "用手機回答", "用手机回答"],
    ["Say it on your phone", "用手機講出嚟", "用手機說出來", "用手机说出来"],
    ["{name}'s turn", "輪到 {name}", "輪到 {name}", "轮到 {name}"],
    ["A student", "一位同學", "一位同學", "一位同学"],
    ["Student", "同學", "同學", "同学"],
    ["Thank you! Marking the answers…", "多謝！Tommy 叔叔睇緊大家嘅答案…", "謝謝！Tommy 叔叔正在看大家的答案…", "谢谢！Tommy 叔叔正在看大家的答案…"],
    ["Thank you for speaking!", "多謝大家開口講！", "謝謝大家開口說！", "谢谢大家开口说！"],
    ["{name} had a go", "{name} 試咗", "{name} 試過了", "{name} 试过了"],
    ["{name} is done. Listening…", "{name} 講完喇，聽緊…", "{name} 說完了，正在聽…", "{name} 说完了，正在听…"],
    ["{n} of {total} had a go", "{n} / {total} 個試咗", "{n} / {total} 人試過了", "{n} / {total} 人试过了"],
    ["Great", "好叻", "很棒", "很棒"],
    ["Almost", "差少少", "差一點", "差一点"],
    ["Good try", "好勇敢", "勇敢嘗試", "勇敢尝试"],
    ["Got it", "啱晒", "答對了", "答对了"],
    ["Partly", "啱咗一部分", "對了一部分", "对了一部分"],
    ["Not yet", "未啱", "還沒答對", "还没答对"],
    ["Speaking results", "講嘢結果", "口說結果", "口说结果"],
    ["{n} / {total} had a go", "{n} / {total} 個試咗", "{n} / {total} 人試過了", "{n} / {total} 人试过了"],
    ["🌟 Great speaking", "🌟 講得好", "🌟 說得很好", "🌟 说得很好"],
    ["🏆 Top spellers", "🏆 串字高手", "🏆 拼字高手", "🏆 拼字高手"],
    ["No answer", "冇答", "沒有回答", "没有回答"],
    ["Hardest word: ", "最難嗰隻字：", "最難的字：", "最难的字："],
    ["Share", "分享", "分享", "分享"],
    ["Warm-up", "熱身", "熱身", "热身"],

    // ---- Questions to Tommy, hands, lost ----
    ["{name} has a question", "{name} 有條問題", "{name} 有問題", "{name} 有问题"],
    ["{n} students have questions", "{n} 位同學有問題", "{n} 位同學有問題", "{n} 位同学有问题"],
    ["1 student doesn't get this part", "1 位同學唔明呢部分", "1 位同學不懂這個部分", "1 位同学不懂这个部分"],
    ["{n} students don't get this part", "{n} 位同學唔明呢部分", "{n} 位同學不懂這個部分", "{n} 位同学不懂这个部分"],
    ["{name} asks", "{name} 問", "{name} 問", "{name} 问"],
    ["A question", "一條問題", "一個問題", "一个问题"],

    // ---- Linked places ----
    ["Linked: {n} places{title} · group {code}", "已連 {n} 個地方{title} · 組 {code}", "已連線 {n} 個地點{title} · 群組 {code}", "已连线 {n} 个地点{title} · 群组 {code}"],
    ["Not linked: {error}", "未連到：{error}", "未連線：{error}", "未连线：{error}"],
    ["Could not link.", "連唔到。", "無法連線。", "无法连线。"],
  ];

  const COLUMN = { yue: 1, "zh-TW": 2, "zh-CN": 3 };
  const TABLES = { yue: {}, "zh-TW": {}, "zh-CN": {} };
  for (const row of ROWS) for (const code of Object.keys(COLUMN)) TABLES[code][row[0]] = row[COLUMN[code]];

  function storedUiLocale() {
    try {
      const own = localStorage.getItem("lango_ui_locale");
      if (own) return own;
    } catch {
      /* private mode */
    }
    for (const key of ["lango_host_prefs", "lango_host_prefs_hk"]) {
      try {
        const locale = JSON.parse(localStorage.getItem(key) || "null")?.uiLocale;
        if (locale) return locale;
      } catch {
        /* ignore */
      }
    }
    return "yue";
  }

  const i18n = global.LangoI18n;
  const locale = i18n?.normalizeLocale ? i18n.normalizeLocale(storedUiLocale()) : "yue";
  // Not saved: the page follows the host's choice; it does not change what the other pages use.
  if (i18n?.setLocale) i18n.setLocale(locale, { persist: false, apply: false });

  function acT(english, vars) {
    let text = (TABLES[locale] && TABLES[locale][english]) || english;
    if (vars) for (const name of Object.keys(vars)) text = text.split(`{${name}}`).join(String(vars[name]));
    return text;
  }

  // Translates the page's own markup: the English text is kept in the element until it is read here.
  function applyAcDom(root) {
    const scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll("[data-ac]").forEach((el) => {
      el.textContent = acT(el.getAttribute("data-ac") || el.textContent.trim());
    });
    scope.querySelectorAll("[data-ac-html]").forEach((el) => {
      el.innerHTML = acT(el.getAttribute("data-ac-html") || el.innerHTML.trim().replace(/\s+/g, " "));
    });
    scope.querySelectorAll("[data-ac-attr]").forEach((el) => {
      el.getAttribute("data-ac-attr")
        .split(",")
        .forEach((name) => {
          const attr = name.trim();
          if (attr && el.hasAttribute(attr)) el.setAttribute(attr, acT(el.getAttribute(attr)));
        });
    });
    document.title = acT(document.title);
  }

  global.acT = acT;
  global.acLocale = locale;
  global.acApplyDom = applyAcDom;
  if (typeof document !== "undefined") {
    document.documentElement.lang = locale;
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => applyAcDom());
    else applyAcDom();
  }
})(typeof window !== "undefined" ? window : globalThis);
