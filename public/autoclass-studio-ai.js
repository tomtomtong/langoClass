// "Write with AI" in the autoclass studio (docs/autoclass-ai-studio-plan.md, step 1): the teacher says
// what the lesson is about, checks and edits an outline (one line per part), and Tommy's writer
// makes every part. The finished lesson is saved like any other and opens in the editor.
// The studio (autoclass-studio.js) hands over its helpers with window.LangoStudio and calls open().
(() => {
  const EN = {
    "ai.btn": "✨ Write with AI",
    "ai.title": "Write a lesson with AI",
    "ai.back": "‹ Back to lessons",
    "ai.topic": "What is the lesson about?",
    "ai.topicHint": "For example: ordering tea at a cha chaan teng, or how to spot a scam call.",
    "ai.material": "Teaching material (optional)",
    "ai.materialHint": "Paste notes, an article or a handout. The lesson uses its facts and nothing else.",
    "ai.length": "How long",
    "ai.parts": "{n} parts",
    "ai.makeOutline": "Make an outline",
    "ai.outlineCost": "The outline costs {n} tokens. Writing the whole lesson after that costs about 12.",
    "ai.planning": "Planning the outline…",
    "ai.needTopic": "Say what the lesson is about, or paste some material.",
    "ai.outlineTitle": "Check the outline",
    "ai.outlineHint": "Change, move or remove any line. When it looks right, Tommy writes every part. You can edit all of it afterwards.",
    "ai.lessonTitle": "Lesson title",
    "ai.partTitle": "Title",
    "ai.partBrief": "What happens in this part",
    "ai.add": "Add a part",
    "ai.up": "Move up",
    "ai.down": "Move down",
    "ai.remove": "Remove",
    "ai.write": "Write the lesson",
    "ai.writeCost": "About {n} tokens. You have {have}.",
    "ai.redo": "‹ Change the topic",
    "ai.kind.warmup": "Warm-up (say hello)",
    "ai.kind.teach": "Teach",
    "ai.kind.speak": "Say it with me",
    "ai.kind.quiz": "Quiz (right answer)",
    "ai.kind.ask": "Sharing question",
    "ai.kind.poll": "Poll (just for fun)",
    "ai.kind.qa": "Questions to Tommy",
    "ai.writingTitle": "Writing the lesson…",
    "ai.frame": "Opening and closing",
    "ai.s.wait": "Waiting",
    "ai.s.doing": "Writing…",
    "ai.s.done": "Done",
    "ai.s.failed": "Could not write this one",
    "ai.retry": "Try the failed ones again",
    "ai.skip": "Save without them",
    "ai.saving": "Saving the lesson…",
    "ai.noTokens": "Not enough tokens. Ask a Lango admin for more.",
    "ai.failed": "Not written: {message}",
    "ai.pictures": "Use pictures from the Lango library where they fit (free)",
    "ai.plan": "The plan",
    "ai.styleWhy": "AI suggests this look: {why}",
    "ai.planHint": "Who the lesson is for, what it teaches, the music and the look. The writer follows it for every part.",
    "ai.shot": "Tommy is shown",
    "ai.music": "Music",
    "ai.revise": "✨ Change with AI",
    "ai.reviseHint": "Say what to change, for example: shorter, easier, add a fourth option, make Tommy funnier.",
    "ai.reviseGo": "Change it",
    "ai.revising": "Changing…",
    "ai.reviseFailed": "Not changed: {message}",
    "ai.picMake": "🎨 Make one with AI (5 tokens)",
    "ai.picNeed": "Type what the picture shows in the search box first.",
    "ai.picMaking": "Making the picture… about 20 seconds.",
    "ai.picAttached": "{n} pictures from the library were added.",
    "ai.fromFile": "Read a file (PDF, Word, PowerPoint, text, picture)",
    "ai.fromPage": "Or read a web page",
    "ai.pageUrl": "https://…",
    "ai.readPage": "Read page",
    "ai.reading": "Reading…",
    "ai.readFailed": "Could not read it: {message}",
    "ai.readDone": "Added “{name}” to the material.",
    "ai.readCut": "Added “{name}”, but only the first {n} characters fit.",
    "ai.readFull": "The material box is full (12,000 characters). Clear some first.",
    "ai.dayLimit": "That is the most AI writing for one day. It starts again tomorrow (Hong Kong time).",
    "ai.whole": "✨ Change the whole lesson with AI",
    "ai.wholeHint": "Say what to change in every part, for example: simpler words, shorter, kinder tone, add more fun. Question time is left as it is. The intro and outro stay too.",
    "ai.wholeGo": "Change {n} parts ({tokens} tokens)",
    "ai.wholeGoing": "Changing… {done}/{n}",
    "ai.wholeDone": "Changed {n} parts.",
    "ai.wholePart": "Changed {n} parts; {failed} could not be changed and stay as they were.",
    "ai.wholeNeed": "Say what to change first.",
    "studio.f.tommy": "How Tommy is shown",
    "studio.f.bgm": "Music for this part",
    "studio.shot.default": "Corner bust (the usual)",
    "studio.shot.full": "Full body",
    "studio.shot.bust": "Corner bust",
    "studio.shot.side": "Larger, beside the content",
    "studio.shot.off": "Off screen",
    "studio.mood.default": "The course music",
    "studio.mood.warm": "Warm",
    "studio.mood.playful": "Playful",
    "studio.mood.energy": "Energetic",
    "studio.mood.boss": "Big moment",
    "studio.mood.stand": "Steady",
    "studio.mood.silent": "Silent",
    "studio.mood.track": "this lesson's own music",
  };
  const YUE = {
    "ai.btn": "✨ 用 AI 寫",
    "ai.title": "用 AI 寫一堂課",
    "ai.back": "‹ 返去課堂列表",
    "ai.topic": "呢堂教咩？",
    "ai.topicHint": "例如：喺茶餐廳點餐，或者點樣識破騙案電話。",
    "ai.material": "教材（可以唔填）",
    "ai.materialHint": "貼上筆記、文章或者講義。課堂只會用入面嘅內容。",
    "ai.length": "長短",
    "ai.parts": "{n} 個環節",
    "ai.makeOutline": "出大綱",
    "ai.outlineCost": "大綱要 {n} 個 token，之後寫成堂課大約再要 12 個。",
    "ai.planning": "諗緊大綱…",
    "ai.needTopic": "請講下呢堂教咩，或者貼啲教材。",
    "ai.outlineTitle": "睇下大綱",
    "ai.outlineHint": "每一行都可以改、搬位或者刪走。啱就㩒寫，Tommy 會寫齊每個環節。寫完仲可以逐個改。",
    "ai.lessonTitle": "課堂名",
    "ai.partTitle": "標題",
    "ai.partBrief": "呢個環節做啲咩",
    "ai.add": "加一個環節",
    "ai.up": "上移",
    "ai.down": "下移",
    "ai.remove": "刪除",
    "ai.write": "寫成堂課",
    "ai.writeCost": "大約 {n} 個 token，你有 {have} 個。",
    "ai.redo": "‹ 改返個題目",
    "ai.kind.warmup": "暖身（打招呼）",
    "ai.kind.teach": "教學",
    "ai.kind.speak": "跟我講",
    "ai.kind.quiz": "選擇題（有標準答案）",
    "ai.kind.ask": "分享題",
    "ai.kind.poll": "投票（玩下）",
    "ai.kind.qa": "問 Tommy 時間",
    "ai.writingTitle": "寫緊堂課…",
    "ai.frame": "開場同結尾",
    "ai.s.wait": "等緊",
    "ai.s.doing": "寫緊…",
    "ai.s.done": "完成",
    "ai.s.failed": "呢個寫唔到",
    "ai.retry": "再試寫唔到嗰啲",
    "ai.skip": "唔要佢哋，直接儲存",
    "ai.saving": "儲存緊…",
    "ai.noTokens": "token 唔夠。請搵 Lango 管理員加。",
    "ai.failed": "寫唔到：{message}",
    "ai.pictures": "有合適嘅就用 Lango 圖庫嘅圖（免費）",
    "ai.plan": "計劃",
    "ai.styleWhy": "AI 建議呢個畫風：{why}",
    "ai.planHint": "呢堂啱邊個、教咩、音樂同畫面感覺。寫每個環節都會跟。",
    "ai.shot": "Tommy 出鏡",
    "ai.music": "音樂",
    "ai.revise": "✨ 用 AI 改",
    "ai.reviseHint": "講你想點改，例如：短啲、淺啲、加多個選項、Tommy 搞笑啲。",
    "ai.reviseGo": "改佢",
    "ai.revising": "改緊…",
    "ai.reviseFailed": "改唔到：{message}",
    "ai.picMake": "🎨 用 AI 整一張（5 個 token）",
    "ai.picNeed": "請先喺搜尋欄打低張圖係咩。",
    "ai.picMaking": "整緊張圖…大約 20 秒。",
    "ai.picAttached": "已經加咗 {n} 張圖庫嘅圖。",
    "ai.fromFile": "讀檔案（PDF、Word、PowerPoint、文字、相）",
    "ai.fromPage": "或者讀網頁",
    "ai.pageUrl": "https://…",
    "ai.readPage": "讀網頁",
    "ai.reading": "讀緊…",
    "ai.readFailed": "讀唔到：{message}",
    "ai.readDone": "已經將「{name}」加入教材。",
    "ai.readCut": "已加入「{name}」，不過只放得落頭 {n} 個字。",
    "ai.readFull": "教材格滿咗（12,000 字），請先清走啲。",
    "ai.dayLimit": "今日用 AI 寫嘅次數已經用晒，聽日（香港時間）再用。",
    "ai.whole": "✨ 用 AI 改成個課堂",
    "ai.wholeHint": "講你想每一部分點改，例如：字眼淺啲、短啲、語氣暖啲、多啲趣味。問答時間同開場、結尾唔會郁。",
    "ai.wholeGo": "改 {n} 個部分（{tokens} 個代幣）",
    "ai.wholeGoing": "改緊… {done}/{n}",
    "ai.wholeDone": "改好 {n} 個部分。",
    "ai.wholePart": "改好 {n} 個部分；有 {failed} 個改唔到，保持原樣。",
    "ai.wholeNeed": "請先講想點改。",
    "studio.f.tommy": "Tommy 點出鏡",
    "studio.f.bgm": "呢個環節嘅音樂",
    "studio.shot.default": "角落半身（平時）",
    "studio.shot.full": "全身",
    "studio.shot.bust": "角落半身",
    "studio.shot.side": "大啲，喺內容旁邊",
    "studio.shot.off": "唔出鏡",
    "studio.mood.default": "課程音樂",
    "studio.mood.warm": "溫暖",
    "studio.mood.playful": "活潑",
    "studio.mood.energy": "有勁",
    "studio.mood.boss": "大時刻",
    "studio.mood.stand": "平穩",
    "studio.mood.silent": "靜音",
    "studio.mood.track": "呢堂自己嘅音樂",
  };
  const ZH_TW = {
    ...YUE,
    "ai.btn": "✨ 用 AI 寫",
    "ai.topicHint": "例如：在茶餐廳點餐，或是如何識破詐騙電話。",
    "ai.material": "教材（可不填）",
    "ai.materialHint": "貼上筆記、文章或講義。課堂只會用裡面的內容。",
    "ai.length": "長短",
    "ai.makeOutline": "產生大綱",
    "ai.outlineCost": "大綱需要 {n} 個 token，之後寫成整堂課大約再需要 12 個。",
    "ai.planning": "正在規劃大綱…",
    "ai.needTopic": "請說明這堂課教什麼，或貼上一些教材。",
    "ai.outlineTitle": "檢查大綱",
    "ai.outlineHint": "每一行都可以修改、移動或刪除。確認後按「寫成整堂課」，Tommy 會寫好每個環節。寫完後還可以逐個修改。",
    "ai.lessonTitle": "課堂名稱",
    "ai.partBrief": "這個環節要做什麼",
    "ai.add": "新增一個環節",
    "ai.up": "上移",
    "ai.down": "下移",
    "ai.remove": "刪除",
    "ai.write": "寫成整堂課",
    "ai.writeCost": "大約 {n} 個 token，你有 {have} 個。",
    "ai.redo": "‹ 修改主題",
    "ai.kind.speak": "跟我說",
    "ai.kind.ask": "分享題",
    "ai.kind.qa": "問 Tommy 時間",
    "ai.s.wait": "等待中",
    "ai.s.doing": "撰寫中…",
    "ai.s.failed": "這個寫不出來",
    "ai.retry": "重試寫不出來的部分",
    "ai.skip": "略過它們，直接儲存",
    "ai.saving": "儲存中…",
    "ai.noTokens": "token 不夠。請聯絡 Lango 管理員。",
    "ai.failed": "寫不出來：{message}",
    "ai.pictures": "有合適的就用 Lango 圖庫的圖片（免費）",
    "ai.styleWhy": "AI 建議這個畫風：{why}",
    "ai.planHint": "這堂課適合誰、教什麼、音樂與畫面感覺。寫每個環節都會依照。",
    "ai.shot": "Tommy 出鏡",
    "ai.revise": "✨ 用 AI 修改",
    "ai.reviseHint": "說明想怎麼改，例如：更短、更簡單、多一個選項、Tommy 更有趣。",
    "ai.reviseGo": "修改",
    "ai.revising": "修改中…",
    "ai.reviseFailed": "改不了：{message}",
    "ai.picMake": "🎨 用 AI 做一張（5 個 token）",
    "ai.picNeed": "請先在搜尋欄輸入圖片內容。",
    "ai.picMaking": "製作圖片中…大約 20 秒。",
    "ai.picAttached": "已加入 {n} 張圖庫的圖片。",
    "ai.fromFile": "讀取檔案（PDF、Word、PowerPoint、文字、圖片）",
    "ai.fromPage": "或讀取網頁",
    "ai.pageUrl": "https://…",
    "ai.readPage": "讀取網頁",
    "ai.reading": "讀取中…",
    "ai.readFailed": "讀取不了：{message}",
    "ai.readDone": "已將「{name}」加入教材。",
    "ai.readCut": "已加入「{name}」，但只放得下前 {n} 個字。",
    "ai.readFull": "教材欄已滿（12,000 字），請先清掉一些。",
    "ai.dayLimit": "今天用 AI 寫課的次數已用完，明天（香港時間）再用。",
    "ai.whole": "✨ 用 AI 修改整個課堂",
    "ai.wholeHint": "說明每一部分想怎麼改，例如：用字更簡單、更短、語氣更溫和、更有趣。問答時間和開場、結尾不會動。",
    "ai.wholeGo": "修改 {n} 個部分（{tokens} 個代幣）",
    "ai.wholeGoing": "修改中… {done}/{n}",
    "ai.wholeDone": "已修改 {n} 個部分。",
    "ai.wholePart": "已修改 {n} 個部分；{failed} 個改不了，維持原樣。",
    "ai.wholeNeed": "請先說明想怎麼改。",
    "studio.f.tommy": "Tommy 如何出鏡",
    "studio.f.bgm": "這個環節的音樂",
    "studio.shot.default": "角落半身（一般）",
    "studio.shot.bust": "角落半身",
    "studio.shot.side": "較大，在內容旁邊",
    "studio.shot.off": "不出鏡",
    "studio.mood.default": "課程音樂",
    "studio.mood.energy": "有活力",
    "studio.mood.stand": "平穩",
    "studio.mood.track": "這堂自己的音樂",
  };

  const KINDS = ["warmup", "teach", "speak", "quiz", "ask", "poll", "qa"];
  const LENGTHS = [6, 8, 12];
  const MAX_ITEMS = 18; // the Worker's limit (lib/autoclass-ai.mjs: MAX_LENGTH + 2)
  const PARALLEL = 3;
  let S = null; // the studio's helpers
  const ai = { step: "input", topic: "", material: "", language: "yue-HK", theme: "elderly", length: 8, pictures: true, title: "", plan: "", visualStyle: "", styleWhy: "", items: [], busy: false, run: null };
  const SHOTS = ["full", "bust", "side", "off"];
  const MOODS = ["warm", "playful", "energy", "boss", "stand", "silent"];

  const $ = (sel) => document.querySelector(sel);
  const root = () => $("#view-ai");
  const t = (k, v) => S.t(k, v);
  const esc = (v) => S.esc(v);

  // The same order the Worker keeps (normalizeOutline): a warm-up first, question time last. The
  // scene numbers must match on both sides.
  function tidy(items) {
    const list = items.filter((i) => KINDS.includes(i.kind)).map((i) => ({ kind: i.kind, title: String(i.title || "").trim() || i.kind, brief: String(i.brief || "").trim() || String(i.title || i.kind), tommy: SHOTS.includes(i.tommy) ? i.tommy : "bust", bgm: MOODS.includes(i.bgm) ? i.bgm : "warm" }));
    const warm = list.findIndex((i) => i.kind === "warmup");
    if (warm > 0) list.unshift(...list.splice(warm, 1));
    if (warm < 0) list.unshift({ kind: "warmup", title: ai.language === "yue-HK" ? "打個招呼" : "Say hello", brief: "Everyone says good morning and their name.", tommy: "side", bgm: "warm" });
    const qa = list.findIndex((i) => i.kind === "qa");
    if (qa >= 0 && qa !== list.length - 1) list.push(...list.splice(qa, 1));
    if (qa < 0) list.push({ kind: "qa", title: ai.language === "yue-HK" ? "問答時間" : "Question time", brief: "Anyone may ask Tommy a question.", tommy: "bust", bgm: "warm" });
    return list.slice(0, MAX_ITEMS);
  }

  function open() {
    S.show("ai");
    S.setError("");
    if (ai.busy) return render();
    ai.step = ai.items.length ? "outline" : "input";
    render();
  }

  function render() {
    root().innerHTML = `<div class="studio-row"><h2 class="studio-ai-title">${esc(t("ai.title"))}</h2><a class="btn ghost small" href="#">${esc(t("ai.back"))}</a></div>` + (ai.step === "input" ? inputHtml() : ai.step === "outline" ? outlineHtml() : writeHtml());
  }

  function langOptions(selected) {
    return S.LANGS.map((l) => `<option value="${l.code}"${l.code === selected ? " selected" : ""}>${esc(t(l.key))}</option>`).join("");
  }

  function styleOptions(selected) {
    const ids = ["paper-collage", "poster-vector", ...(window.LangoVisualStyles?.kit || [])];
    const label = (id) => t(id === "paper-collage" ? "studio.theme.paper" : id === "poster-vector" ? "studio.theme.poster" : `studio.vstyle.${id}`);
    return [["", t("studio.theme.default")], ...ids.map((id) => [id, label(id)])].map(([v, l]) => `<option value="${v}"${v === selected ? " selected" : ""}>${esc(l)}</option>`).join("");
  }

  function inputHtml() {
    return `<div class="paper studio-card studio-ai">
      <label class="field"><span>${esc(t("ai.topic"))}</span><input id="ai-topic" maxlength="500" value="${esc(ai.topic)}" /><small class="hint">${esc(t("ai.topicHint"))}</small></label>
      <label class="field"><span>${esc(t("ai.material"))}</span><textarea id="ai-material" rows="6" maxlength="12000">${esc(ai.material)}</textarea><small class="hint">${esc(t("ai.materialHint"))}</small></label>
      <div class="studio-sources">
        <label class="field"><span>${esc(t("ai.fromFile"))}</span><input type="file" id="ai-file" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.png,.jpg,.jpeg,.webp,.heic"${ai.busy ? " disabled" : ""} /></label>
        <label class="field"><span>${esc(t("ai.fromPage"))}</span><span class="studio-row"><input type="url" id="ai-page" placeholder="${esc(t("ai.pageUrl"))}" maxlength="500" /><button type="button" class="btn ghost small" id="ai-read-page"${ai.busy ? " disabled" : ""}>${esc(t("ai.readPage"))}</button></span></label>
        <p class="hint" id="ai-source-status" role="status"></p>
      </div>
      <div class="studio-fields">
        <label class="field"><span>${esc(t("studio.f.language"))}</span><select id="ai-language">${langOptions(ai.language)}</select></label>
        <label class="field"><span>${esc(t("studio.f.theme"))}</span><select id="ai-theme">${S.THEMES.map(([v, k]) => `<option value="${v}"${v === ai.theme ? " selected" : ""}>${esc(t(k))}</option>`).join("")}</select></label>
        <label class="field"><span>${esc(t("ai.length"))}</span><select id="ai-length">${LENGTHS.map((n) => `<option value="${n}"${n === ai.length ? " selected" : ""}>${esc(t("ai.parts", { n }))}</option>`).join("")}</select></label>
      </div>
      <label class="studio-bool"><input type="checkbox" id="ai-pictures"${ai.pictures ? " checked" : ""} /><span>${esc(t("ai.pictures"))}</span></label>
      <p class="hint">${esc(t("ai.outlineCost", { n: S.prices.outline }))}</p>
      <div class="studio-row"><button type="button" class="btn primary" id="ai-outline-go"${ai.busy ? " disabled" : ""}>${esc(ai.busy ? t("ai.planning") : t("ai.makeOutline"))}</button></div>
    </div>`;
  }

  function outlineHtml() {
    const cost = 1 + ai.items.length;
    const have = S.balance();
    const rows = ai.items
      .map(
        (item, i) => `<div class="studio-ai-row" data-i="${i}">
          <span class="studio-ai-num">${i + 1}</span>
          <div class="studio-ai-fields">
            <div class="studio-row">
              <select data-f="kind" aria-label="kind">${KINDS.map((k) => `<option value="${k}"${k === item.kind ? " selected" : ""}>${esc(t(`ai.kind.${k}`))}</option>`).join("")}</select>
              <input data-f="title" maxlength="60" value="${esc(item.title)}" aria-label="${esc(t("ai.partTitle"))}" />
            </div>
            <textarea data-f="brief" rows="2" maxlength="240" aria-label="${esc(t("ai.partBrief"))}">${esc(item.brief)}</textarea>
            <div class="studio-row">
              <label class="studio-ai-mini"><span>${esc(t("ai.shot"))}</span><select data-f="tommy">${SHOTS.map((k) => `<option value="${k}"${k === item.tommy ? " selected" : ""}>${esc(t(`studio.shot.${k}`))}</option>`).join("")}</select></label>
              <label class="studio-ai-mini"><span>${esc(t("ai.music"))}</span><select data-f="bgm">${MOODS.map((k) => `<option value="${k}"${k === item.bgm ? " selected" : ""}>${esc(t(`studio.mood.${k}`))}</option>`).join("")}</select></label>
            </div>
          </div>
          <div class="studio-ai-tools">
            <button type="button" class="btn ghost small" data-act="up" title="${esc(t("ai.up"))}"${i === 0 ? " disabled" : ""}>↑</button>
            <button type="button" class="btn ghost small" data-act="down" title="${esc(t("ai.down"))}"${i === ai.items.length - 1 ? " disabled" : ""}>↓</button>
            <button type="button" class="btn ghost small" data-act="remove" title="${esc(t("ai.remove"))}">✕</button>
          </div>
        </div>`
      )
      .join("");
    return `<div class="paper studio-card studio-ai">
      <h2>${esc(t("ai.outlineTitle"))}</h2>
      <p class="hint">${esc(t("ai.outlineHint"))}</p>
      <label class="field"><span>${esc(t("ai.lessonTitle"))}</span><input id="ai-title" maxlength="120" value="${esc(ai.title)}" /></label>
      <label class="field"><span>${esc(t("ai.plan"))}</span><textarea id="ai-plan" rows="3" maxlength="600">${esc(ai.plan)}</textarea><small class="hint">${esc(t("ai.planHint"))}</small></label>
      <label class="field"><span>${esc(t("studio.f.visualStyle"))}</span><select id="ai-style">${styleOptions(ai.visualStyle)}</select>${ai.styleWhy ? `<small class="hint">${esc(t("ai.styleWhy", { why: ai.styleWhy }))}</small>` : ""}</label>
      <div class="studio-ai-list">${rows}</div>
      <div class="studio-row"><button type="button" class="btn ghost small" id="ai-add"${ai.items.length >= MAX_ITEMS ? " disabled" : ""}>＋ ${esc(t("ai.add"))}</button></div>
      <p class="hint">${esc(t("ai.writeCost", { n: cost, have }))}</p>
      <div class="studio-row">
        <button type="button" class="btn ghost" id="ai-redo">${esc(t("ai.redo"))}</button>
        <button type="button" class="btn primary" id="ai-write">${esc(t("ai.write"))}</button>
      </div>
    </div>`;
  }

  function writeHtml() {
    const run = ai.run;
    const done = run.tasks.filter((x) => x.status === "done").length;
    const failed = run.tasks.filter((x) => x.status === "failed").length;
    const rows = run.tasks
      .map((x) => `<div class="studio-ai-task ${x.status}"><span>${esc(x.label)}</span><b>${esc(t(`ai.s.${x.status === "wait" ? "wait" : x.status === "doing" ? "doing" : x.status === "done" ? "done" : "failed"}`))}</b>${x.error ? `<small>${esc(x.error)}</small>` : ""}</div>`)
      .join("");
    const stuck = !ai.busy && failed > 0;
    return `<div class="paper studio-card studio-ai">
      <h2>${esc(run.saving ? t("ai.saving") : t("ai.writingTitle"))}</h2>
      <div class="studio-progress"><span style="width:${Math.round((done / run.tasks.length) * 100)}%"></span></div>
      <div class="studio-ai-tasks">${rows}</div>
      ${stuck ? `<div class="studio-row"><button type="button" class="btn primary" id="ai-retry">${esc(t("ai.retry"))}</button>${run.shell && run.scenes().length ? `<button type="button" class="btn ghost" id="ai-skip">${esc(t("ai.skip"))}</button>` : ""}<button type="button" class="btn ghost" id="ai-edit-outline">${esc(t("ai.redo"))}</button></div>` : ""}
    </div>`;
  }

  // ── Calls ──────────────────────────────────────────────────────────────────────────────────
  async function makeOutline() {
    const topic = $("#ai-topic").value.trim();
    const material = $("#ai-material").value.trim();
    Object.assign(ai, { topic, material, language: $("#ai-language").value, theme: $("#ai-theme").value, length: Number($("#ai-length").value), pictures: $("#ai-pictures").checked });
    if (!topic && !material) {
      S.setError(t("ai.needTopic"));
      return;
    }
    S.setError("");
    ai.busy = true;
    render();
    try {
      const out = await S.api("/api/autoclass/ai/outline", { method: "POST", body: { topic, material, language: ai.language, length: ai.length } });
      ai.title = out.title;
      ai.plan = out.plan || "";
      ai.visualStyle = out.visualStyle || "";
      ai.styleWhy = out.styleWhy || "";
      ai.items = tidy(out.items);
      ai.step = "outline";
      S.setBalance(out.account);
    } catch (err) {
      S.setError(failure(err));
    } finally {
      ai.busy = false;
      render();
    }
  }

  const failure = (err) => (err.status === 402 ? t("ai.noTokens") : err.status === 429 ? t("ai.dayLimit") : t("ai.failed", { message: err.message }));

  function readOutline() {
    const box = root();
    ai.title = box.querySelector("#ai-title")?.value.trim() || ai.title;
    if (box.querySelector("#ai-plan")) ai.plan = box.querySelector("#ai-plan").value.trim();
    if (box.querySelector("#ai-style")) ai.visualStyle = box.querySelector("#ai-style").value;
    box.querySelectorAll(".studio-ai-row").forEach((row) => {
      const item = ai.items[Number(row.dataset.i)];
      if (!item) return;
      item.kind = row.querySelector('[data-f="kind"]').value;
      item.title = row.querySelector('[data-f="title"]').value;
      item.brief = row.querySelector('[data-f="brief"]').value;
      item.tommy = row.querySelector('[data-f="tommy"]').value;
      item.bgm = row.querySelector('[data-f="bgm"]').value;
    });
  }

  function newId() {
    return `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  }

  async function writeLesson() {
    readOutline();
    ai.items = tidy(ai.items);
    const items = ai.items;
    const run = {
      id: newId(),
      outline: items,
      shell: null,
      parts: items.map(() => null),
      tasks: [{ key: "shell", label: t("ai.frame"), status: "wait" }, ...items.map((item, i) => ({ key: i, label: `${i + 1}. ${item.title}`, status: "wait" }))],
      saving: false,
      scenes: () => run.parts.filter(Boolean),
    };
    ai.run = run;
    ai.step = "write";
    await runTasks();
  }

  async function runTasks() {
    const run = ai.run;
    ai.busy = true;
    S.setError("");
    run.tasks.forEach((x) => x.status !== "done" && (x.status = "wait", (x.error = "")));
    render();
    const queue = run.tasks.filter((x) => x.status === "wait");
    let outOfTokens = false;
    const common = { language: ai.language, theme: ai.theme, title: ai.title, plan: ai.plan, visualStyle: ai.visualStyle, outline: run.outline };
    const work = async () => {
      while (queue.length && !outOfTokens) {
        const task = queue.shift();
        task.status = "doing";
        render();
        try {
          if (task.key === "shell") {
            const out = await S.api("/api/autoclass/ai/shell", { method: "POST", body: { ...common, id: run.id } });
            run.shell = out.shell;
            S.setBalance(out.account);
          } else {
            const out = await S.api("/api/autoclass/ai/scene", { method: "POST", body: { ...common, index: task.key, pictures: ai.pictures } });
            run.parts[task.key] = out.scene;
            S.setBalance(out.account);
          }
          task.status = "done";
        } catch (err) {
          task.status = "failed";
          task.error = err.message;
          if (err.status === 402) {
            outOfTokens = true;
            S.setError(t("ai.noTokens"));
          }
        }
        render();
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, work));
    ai.busy = false;
    const failed = run.tasks.filter((x) => x.status !== "done");
    if (!failed.length) await saveLesson();
    else render();
  }

  async function saveLesson() {
    const run = ai.run;
    if (!run.shell) {
      render();
      return;
    }
    run.saving = true;
    ai.busy = true;
    render();
    try {
      const script = { ...run.shell, scenes: run.scenes() };
      await S.api(`/api/autoclass/lessons/${run.id}`, { method: "PUT", body: script });
      const id = run.id;
      ai.run = null;
      ai.items = [];
      ai.title = "";
      ai.visualStyle = "";
      ai.styleWhy = "";
      ai.busy = false;
      location.hash = `#edit=${id}`;
    } catch (err) {
      run.saving = false;
      ai.busy = false;
      const first = err.data?.errors?.[0];
      S.setError(t("ai.failed", { message: first ? `${first.path}: ${first.message}` : err.message }));
      render();
    }
  }

  // ── Events ─────────────────────────────────────────────────────────────────────────────────
  function onClick(e) {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.id === "ai-outline-go") makeOutline();
    else if (btn.id === "ai-read-page") readPageUrl(btn);
    else if (btn.id === "ai-write") writeLesson();
    else if (btn.id === "ai-redo") {
      readOutline();
      ai.step = "input";
      render();
    } else if (btn.id === "ai-add") {
      readOutline();
      ai.items.splice(ai.items.length - 1, 0, { kind: "teach", title: "", brief: "", tommy: "bust", bgm: "warm" });
      render();
    } else if (btn.id === "ai-retry") runTasks();
    else if (btn.id === "ai-skip") saveLesson();
    else if (btn.id === "ai-edit-outline") {
      ai.step = "outline";
      render();
    } else if (btn.dataset.act) {
      readOutline();
      const i = Number(btn.closest(".studio-ai-row").dataset.i);
      if (btn.dataset.act === "remove") ai.items.splice(i, 1);
      else {
        const j = btn.dataset.act === "up" ? i - 1 : i + 1;
        if (ai.items[j]) [ai.items[i], ai.items[j]] = [ai.items[j], ai.items[i]];
      }
      render();
    }
  }

  // ── Changing one scene, and making a picture, from the editor ───────────────────────────────
  function toggleRevise(btn) {
    const section = btn.closest("section");
    const existing = section.querySelector(".studio-revise");
    if (existing) {
      existing.remove();
      return;
    }
    const index = btn.dataset.index;
    section.querySelector("header").insertAdjacentHTML(
      "afterend",
      `<div class="studio-revise"><p class="hint">${esc(t("ai.reviseHint"))}</p><div class="studio-row"><input type="text" maxlength="400" aria-label="${esc(t("ai.revise"))}" /><button type="button" class="btn primary small" data-act="ai-revise-go" data-index="${esc(index)}">${esc(t("ai.reviseGo"))} (${S.prices.revise})</button></div></div>`
    );
    section.querySelector(".studio-revise input").focus();
  }

  async function revise(btn) {
    const box = btn.closest(".studio-revise");
    const instruction = box.querySelector("input").value.trim();
    if (!instruction) return box.querySelector("input").focus();
    const index = Number(btn.dataset.index);
    const script = S.script();
    btn.disabled = true;
    btn.textContent = t("ai.revising");
    S.setError("");
    try {
      const out = await S.api("/api/autoclass/ai/revise", {
        method: "POST",
        body: { title: script.title, scene: script.scenes[index], instruction, language: script.voice?.language, theme: script.theme || "" },
      });
      S.setBalance(out.account);
      S.replaceScene(index, out.scene);
    } catch (err) {
      S.setError(err.status === 402 ? t("ai.noTokens") : err.status === 429 ? t("ai.dayLimit") : t("ai.reviseFailed", { message: err.message }));
      btn.disabled = false;
      btn.textContent = `${t("ai.reviseGo")} (${S.prices.revise})`;
    }
  }

  // ── Teaching material from a file or a web page ───────────────────────────────────────────
  const MAX_MATERIAL = 12000;

  function sourceStatus(text) {
    const el = $("#ai-source-status");
    if (el) el.textContent = text || "";
  }

  // Adds the words to the material box, after what is there, up to the Worker's limit.
  function addMaterial(name, text) {
    const box = $("#ai-material");
    const have = box.value.trim();
    const label = `## ${name}\n${String(text || "").trim()}`;
    const room = MAX_MATERIAL - (have ? have.length + 2 : 0);
    if (room < 200) return sourceStatus(t("ai.readFull"));
    const added = label.slice(0, room);
    box.value = have ? `${have}\n\n${added}` : added;
    sourceStatus(added.length < label.length ? t("ai.readCut", { name, n: MAX_MATERIAL }) : t("ai.readDone", { name }));
  }

  async function readFile(input) {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    sourceStatus(t("ai.reading"));
    input.disabled = true;
    try {
      const form = new FormData();
      form.append("files", file);
      form.append("language", ai.language);
      form.append("maxChars", String(MAX_MATERIAL));
      const out = await S.api("/api/cms/extract-material", { method: "POST", body: form, raw: true });
      if (!String(out.text || "").trim()) throw new Error("No text found in it.");
      addMaterial(file.name.replace(/\.[^.]+$/, ""), out.text);
    } catch (err) {
      sourceStatus(t("ai.readFailed", { message: err.message }));
    } finally {
      input.disabled = false;
    }
  }

  async function readPageUrl(btn) {
    const input = $("#ai-page");
    const url = input.value.trim();
    if (!url) return input.focus();
    sourceStatus(t("ai.reading"));
    btn.disabled = true;
    try {
      const out = await S.api("/api/autoclass/ai/page", { method: "POST", body: { url } });
      addMaterial(out.title || new URL(out.url).hostname, out.text);
      input.value = "";
    } catch (err) {
      sourceStatus(t("ai.readFailed", { message: err.message }));
    } finally {
      btn.disabled = false;
    }
  }

  // ── Changing the whole lesson at once ───────────────────────────────────────────────────────
  // Each scene goes through the same one-scene change; scenes the model cannot change stay as they were.
  const whole = { busy: false };
  const wholeScenes = () => (S.script()?.scenes || []).map((scene, i) => i).filter((i) => S.script().scenes[i]?.kind !== "qa");

  function wholeBox() {
    return $("#ai-whole");
  }

  function wholeInit() {
    const box = wholeBox();
    if (!box) return;
    box.innerHTML = `<h2>${esc(t("ai.whole"))}</h2><p class="hint">${esc(t("ai.wholeHint"))}</p><textarea id="ai-whole-text" rows="3" maxlength="400" aria-label="${esc(t("ai.whole"))}"></textarea><div class="studio-row"><button type="button" class="btn primary" id="ai-whole-go"></button></div><p class="hint" id="ai-whole-status" role="status"></p>`;
    box.querySelector("#ai-whole-go").addEventListener("click", reviseAll);
  }

  function wholeRefresh() {
    const box = wholeBox();
    if (!box || !S) return;
    if (!box.firstChild) wholeInit();
    const scenes = S.script() ? wholeScenes().length : 0;
    box.hidden = !scenes;
    if (!whole.busy) box.querySelector("#ai-whole-go").textContent = t("ai.wholeGo", { n: scenes, tokens: scenes * S.prices.revise });
  }

  async function reviseAll() {
    const box = wholeBox();
    const status = box.querySelector("#ai-whole-status");
    const button = box.querySelector("#ai-whole-go");
    const instruction = box.querySelector("#ai-whole-text").value.trim();
    if (!instruction) {
      status.textContent = t("ai.wholeNeed");
      return box.querySelector("#ai-whole-text").focus();
    }
    if (whole.busy) return;
    const script = S.script();
    const queue = wholeScenes();
    const n = queue.length;
    let done = 0;
    let changed = 0;
    let failed = 0;
    let stopped = "";
    whole.busy = true;
    button.disabled = true;
    S.setError("");
    const tick = () => (button.textContent = t("ai.wholeGoing", { done, n }));
    tick();
    const work = async () => {
      while (queue.length && !stopped) {
        const index = queue.shift();
        try {
          const out = await S.api("/api/autoclass/ai/revise", {
            method: "POST",
            body: { title: script.title, scene: script.scenes[index], instruction, language: script.voice?.language, theme: script.theme || "" },
          });
          S.setBalance(out.account);
          S.replaceScene(index, out.scene, { quiet: true });
          changed++;
        } catch (err) {
          failed++;
          if (err.status === 402) stopped = t("ai.noTokens");
          else if (err.status === 429) stopped = t("ai.dayLimit");
        }
        done++;
        tick();
      }
    };
    await Promise.all(Array.from({ length: Math.min(PARALLEL, n) }, work));
    whole.busy = false;
    button.disabled = false;
    S.refresh();
    if (stopped) S.setError(stopped);
    status.textContent = failed ? t("ai.wholePart", { n: changed, failed: n - changed }) : t("ai.wholeDone", { n: changed });
  }

  async function makePicture(prompt) {
    const text = String(prompt || "").trim();
    if (!text) {
      S.pickerStatus(t("ai.picNeed"));
      return;
    }
    S.pickerStatus(t("ai.picMaking"));
    $("#picker-make").disabled = true;
    try {
      const out = await S.api("/api/autoclass/ai/picture", { method: "POST", body: { prompt: text } });
      S.setBalance(out.account);
      S.choosePicture(out.url);
    } catch (err) {
      S.pickerStatus(err.status === 402 ? t("ai.noTokens") : err.message);
    } finally {
      $("#picker-make").disabled = false;
    }
  }

  window.LangoStudioAI = {
    toggleRevise,
    revise,
    makePicture,
    open,
    init(studio) {
      S = studio;
      S.addMessages(EN, YUE, ZH_TW);
      root().addEventListener("click", onClick);
      root().addEventListener("change", (e) => e.target.id === "ai-file" && readFile(e.target));
      $("#btn-ai")?.addEventListener("click", () => (location.hash = "#ai"));
    },
    wholeRefresh,
    rerender() {
      if (wholeBox()) wholeBox().innerHTML = ""; // drawn again, in the new language, with the rail
      if (!root().hidden) render();
    },
  };
})();
