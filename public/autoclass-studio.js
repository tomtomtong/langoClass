// The autoclass studio: a teacher makes their own self-running Uncle Tommy lessons
// (docs/autoclass-cms-design.md, step 4). Scripts are checked and saved by the Worker
// (worker/autoclass-api.js, lib/autoclass-script.mjs) and play straight from the script on the
// autoclass page (no video to make); pictures come from the library (worker/autoclass-media.js).
// The rules the lessons follow are in docs/autoclass-lesson-rules.md.
(() => {
  const $ = (sel) => document.querySelector(sel);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const DRAFT_KEY = (id) => `lango_studio_draft:${id}`;

  // ── Words ──────────────────────────────────────────────────────────────────────────────────
  const EN = {
    "studio.toList": "‹ All lessons",
    "studio.answers": "Students' answers",
    "studio.loading": "Loading the lessons…",
    "studio.off": "Autoclass is switched off on this server.",
    "studio.title": "Autoclass lessons",
    "studio.signinTitle": "Sign in first",
    "studio.signinBody": "Open the CMS and sign in, then come back here.",
    "studio.openCms": "Open the CMS",
    "studio.listHint": "Uncle Tommy teaches these on his own. Make one, check it and save it: it is ready to play at once. Add a finished lesson to a course section from the course editor.",
    "studio.new": "New lesson",
    "studio.newTitle": "A new lesson",
    "studio.create": "Create",
    "studio.cancel": "Cancel",
    "studio.close": "Close",
    "studio.empty": "No lessons yet. Press New lesson to make your first.",
    "studio.edit": "Edit",
    "studio.play": "Play",
    "studio.scenes": "{n} parts",
    "studio.tokens": "{n} tokens",
    "studio.st.down": "Taken down by Lango",
    "studio.start.starter": "A short example (warm-up, one teaching part, one question)",
    "studio.start.copy": "Copy: {title}",
    "studio.lang.yue": "Cantonese",
    "studio.lang.en": "English",
    "studio.lang.zh": "Mandarin",
    "studio.lang.ja": "Japanese",
    "studio.cost.yue": "Cantonese voicing costs more: a lesson is about 60–150 tokens to make.",
    "studio.cost.other": "A lesson is about 20–40 tokens to make.",
    "studio.cost.copy": "A copied lesson keeps its own language.",
    "studio.theme.elderly": "Big and clear (60+)",
    "studio.theme.mist": "Light blue",
    "studio.theme.default": "Standard",
    "studio.f.title": "Title",
    "studio.f.language": "Tommy speaks",
    "studio.f.theme": "Students' phones",
    "studio.f.visualStyle": "Host screen style",
    "studio.theme.paper": "Paper Collage",
    "studio.theme.poster": "Poster Vector",
    "studio.vstyle.chalkboard": "Chalkboard",
    "studio.vstyle.storybook-watercolor": "Storybook Watercolor",
    "studio.vstyle.retro-pixel": "Retro Pixel",
    "studio.vstyle.editorial-news": "Editorial News",
    "studio.vstyle.christmas": "Christmas",
    "studio.vstyle.colorfigures": "Colorfigures (hand-inked isometric)",
    "studio.f.start": "Start from",
    "studio.f.rate": "Speaking speed (0.7 slow – 1.5 fast)",
    "studio.f.introTitle": "Title on screen (one line each, up to 5)",
    "studio.f.introSub": "Line under the title",
    "studio.f.introEmojis": "Emoji (comma between)",
    "studio.f.introSay": "What Tommy says first (one line each, up to 4)",
    "studio.f.titleWords": "Title words (comma between)",
    "studio.f.say": "What Tommy says",
    "studio.f.pair": "Card",
    "studio.f.emoji": "Emoji",
    "studio.f.word": "Word",
    "studio.f.sentence": "Sentence on screen",
    "studio.f.pairSay": "What Tommy says about it",
    "studio.f.repeat": "Say it with me (leave empty to skip)",
    "studio.f.picture": "Picture",
    "studio.f.big": "Big word or number",
    "studio.f.chant": "Short chant the class says back",
    "studio.f.speakSentence": "Sentence the class says",
    "studio.f.ask": "Tommy asks",
    "studio.f.again": "Tommy asks again",
    "studio.f.seconds": "Seconds to answer",
    "studio.f.speakLanguage": "Language of the sentence",
    "studio.f.q": "Question on screen",
    "studio.f.warmup": "Warm-up (everyone says hello; no marks)",
    "studio.f.open": "Sharing question (no right answer; nobody is marked)",
    "studio.f.answer": "A good answer (for marking; never shown on phones)",
    "studio.f.reveal": "Tommy after the answers",
    "studio.f.options": "Choices",
    "studio.f.correct": "Right answer",
    "studio.f.line": "Line under the question",
    "studio.f.intro": "Tommy before a song or sound",
    "studio.f.timeLimit": "Seconds to answer",
    "studio.f.thanks": "Tommy says thank you",
    "studio.f.word1": "Word (letters a–z)",
    "studio.f.hint": "Hint",
    "studio.f.spellWord": "Word",
    "studio.f.hook": "Question that hooks them",
    "studio.f.hookSay": "Tommy asks it",
    "studio.f.bubble": "Speech bubble",
    "studio.f.turn": "Character line",
    "studio.f.speaker": "Who talks",
    "studio.f.turnText": "What they say",
    "studio.f.why": "Why (one plain sentence)",
    "studio.f.whySay": "Tommy explains",
    "studio.f.doIt": "Something to do (on screen)",
    "studio.f.doSay": "Tommy asks them to do it",
    "studio.f.card": "Card they collect",
    "studio.f.rows": "Recap row",
    "studio.f.rowEmoji": "Emoji",
    "studio.f.rowWord": "Word",
    "studio.f.rowLink": "Joining word",
    "studio.f.rowHl": "Highlighted word",
    "studio.f.outroSay": "Tommy says goodbye",
    "studio.f.bye": "Goodbye on screen",
    "studio.f.badge": "Sticker word",
    "studio.sec.settings": "Lesson",
    "studio.sec.intro": "Opening",
    "studio.sec.outro": "Ending",
    "studio.kind.teach": "Teach",
    "studio.kind.speak": "Say it with me",
    "studio.kind.ask": "Open question",
    "studio.kind.quiz": "Multiple choice",
    "studio.kind.poll": "Vote",
    "studio.kind.spell": "Spelling race",
    "studio.kind.fact": "Fun fact story",
    "studio.kind.qa": "Questions to Tommy",
    "studio.kind.write": "Write it",
    "studio.f.characters": "Characters to write (up to 4, nothing between them)",
    "studio.f.writeSeconds": "Seconds to write",
    "studio.err.noStrokes": "{chars} cannot be written yet. These can: {all}",
    "studio.err.characters": "1 to {n} Chinese characters with nothing between them, for example 人大.",
    "studio.w.writeSeconds": "Part {n}: give older learners at least {s} seconds for each character they write.",
    "studio.railAdd": "Add a part",
    "studio.pv.note": "An outline of the big screen. Play the lesson to see the real thing.",
    "studio.pv.says": "What Tommy says (click a line to change it)",
    "studio.pv.right": "Right answer",
    "studio.pv.warmup": "Warm-up",
    "studio.pv.sharing": "Sharing question",
    "studio.pv.openq": "Open question",
    "studio.pv.qa": "Students ask Tommy on their phones",
    "studio.pv.play": "Play the animation",
    "studio.f.qaTitle": "Title on screen",
    "studio.f.qaSeconds": "Seconds for questions (30 to 300)",
    "studio.f.qaSay": "Tommy opens question time",
    "studio.f.qaClose": "Tommy closes it",
    "studio.part": "Part {n}",
    "studio.add": "Add: ",
    "studio.addItem": "+ Add",
    "studio.remove": "Remove",
    "studio.up": "Move up",
    "studio.down": "Move down",
    "studio.json": "Advanced (JSON)",
    "studio.jsonApply": "Use this JSON",
    "studio.jsonBad": "That JSON could not be read: {message}",
    "studio.choose": "Choose…",
    "studio.pick": "Choose picture",
    "studio.noPicture": "No picture",
    "studio.saveTitle": "Save",
    "studio.save": "Save",
    "studio.saving": "Saving…",
    "studio.saved": "Saved.",
    "studio.unsaved": "Changes not saved yet (kept on this computer).",
    "studio.saveFailed": "Not saved: fix the parts in red.",
    "studio.restore": "There are changes from {when} on this computer that were never saved. Use them?",
    "studio.checkTitle": "Check",
    "studio.checkFirst": "Save to check the lesson.",
    "studio.checkOk": "Nothing to fix. 👍",
    "studio.understood": "I understand",
    "studio.makeTitle": "Play the lesson",
    "studio.needSave": "Save first, then play it.",
    "studio.needFix": "Fix the parts in red first.",
    "studio.needAck": "Read each point under Check and tick I understand.",
    "studio.cost": "Making it costs {n} tokens",
    "studio.costDetail": "{cached} of {lines} lines are already voiced and cost nothing.",
    "studio.have": "You have {n} tokens.",
    "studio.notEnough": "Not enough tokens. Ask a Lango admin for more, or wait for {date}.",
    "studio.make": "Make it ({n} tokens)",
    "studio.progress": "{done} of {all} lines voiced",
    "studio.ready": "Ready for class.",
    "studio.readyOld": "Classes still get the last version you made. Make it again to use your changes.",
    "studio.failed": "It could not be made: {message}. Your tokens were given back.",
    "studio.playIt": "Play it",
    "studio.howToUse": "To use it in class: open a course, add an Autoclass lesson card to a section and pick this lesson.",
    "studio.takenDown": "Lango took this lesson down: {reason}. Classes cannot play it.",
    "studio.pickTitle": "Choose a picture",
    "studio.pickHint": "Search the pictures Lango already has (free), or upload your own.",
    "studio.pickSearch": "Search: bee, 蜜蜂, house…",
    "studio.upload": "Upload",
    "studio.uploading": "Uploading…",
    "studio.searching": "Searching…",
    "studio.noResults": "Nothing found. Try another word, or upload a picture.",
    "studio.err.required": "Please fill this in.",
    "studio.w.warmup": "Start with a warm-up: everyone says good morning and their name (an open question with Warm-up ticked).",
    "studio.w.clipIntro": "Part {n}: a song or sound question needs Tommy's line before the clip.",
    "studio.w.sharing": "Part {n}: a question with no right answer should be a sharing question, so nobody is marked.",
    "studio.w.zh": "{where}: a Mandarin word must be inside <zh>…</zh>, or the Cantonese voice reads it in Cantonese.",
    "studio.w.seconds": "Part {n}: give older learners at least 20 seconds for an open question.",
    "studio.w.children": "Never call the class children (小朋友): speak to them as grown-ups.",
  };
  const YUE = {
    "studio.toList": "‹ 所有課堂",
    "studio.answers": "學員意見",
    "studio.loading": "攞緊啲課堂…",
    "studio.off": "呢個伺服器未開自動課堂。",
    "studio.title": "自動課堂",
    "studio.signinTitle": "請先登入",
    "studio.signinBody": "打開 CMS 登入咗，再返嚟呢度。",
    "studio.openCms": "打開 CMS",
    "studio.listHint": "呢啲課堂由 Tommy 叔叔自己教。整好、檢查好、儲存，即刻就可以播。之後喺課程編輯度將佢加入一個單元。",
    "studio.new": "開新課堂",
    "studio.newTitle": "開一堂新課",
    "studio.create": "建立",
    "studio.cancel": "取消",
    "studio.close": "關閉",
    "studio.empty": "未有課堂。㩒「開新課堂」整第一堂。",
    "studio.edit": "編輯",
    "studio.play": "播",
    "studio.scenes": "{n} 個環節",
    "studio.tokens": "{n} 個 token",
    "studio.st.down": "已被 Lango 下架",
    "studio.start.starter": "一個短範例（暖身、一個教學、一條題目）",
    "studio.start.copy": "複製：{title}",
    "studio.lang.yue": "廣東話",
    "studio.lang.en": "英文",
    "studio.lang.zh": "普通話",
    "studio.lang.ja": "日文",
    "studio.cost.yue": "廣東話配音貴啲：一堂大約要 60–150 個 token。",
    "studio.cost.other": "一堂大約要 20–40 個 token。",
    "studio.cost.copy": "複製嘅課堂會用返原本嘅語言。",
    "studio.theme.elderly": "大字清楚（60 歲以上）",
    "studio.theme.mist": "淺藍",
    "studio.theme.default": "標準",
    "studio.f.title": "標題",
    "studio.f.language": "Tommy 講",
    "studio.f.theme": "學生手機嘅樣",
    "studio.f.visualStyle": "大屏幕畫風",
    "studio.theme.paper": "紙拼貼",
    "studio.theme.poster": "海報向量",
    "studio.vstyle.chalkboard": "黑板粉筆",
    "studio.vstyle.storybook-watercolor": "水彩繪本",
    "studio.vstyle.retro-pixel": "復古像素",
    "studio.vstyle.editorial-news": "雜誌新聞",
    "studio.vstyle.christmas": "聖誕節",
    "studio.vstyle.colorfigures": "手繪等角機械",
    "studio.f.start": "由邊度開始",
    "studio.f.rate": "講嘢速度（0.7 慢 – 1.5 快）",
    "studio.f.introTitle": "畫面標題（每行一句，最多 5 句）",
    "studio.f.introSub": "標題下面嗰行",
    "studio.f.introEmojis": "Emoji（用逗號分開）",
    "studio.f.introSay": "Tommy 開場講嘅（每行一句，最多 4 句）",
    "studio.f.titleWords": "標題字（用逗號分開）",
    "studio.f.say": "Tommy 講嘅",
    "studio.f.pair": "卡",
    "studio.f.emoji": "Emoji",
    "studio.f.word": "字詞",
    "studio.f.sentence": "畫面上嘅句子",
    "studio.f.pairSay": "Tommy 點講佢",
    "studio.f.repeat": "跟我讀（唔要就留空）",
    "studio.f.picture": "圖",
    "studio.f.big": "大字或者數字",
    "studio.f.chant": "全班跟住講嘅口訣",
    "studio.f.speakSentence": "全班要講嘅句子",
    "studio.f.ask": "Tommy 問",
    "studio.f.again": "Tommy 再問",
    "studio.f.seconds": "答題秒數",
    "studio.f.speakLanguage": "句子嘅語言",
    "studio.f.q": "畫面上嘅問題",
    "studio.f.warmup": "暖身（大家打招呼，唔計分）",
    "studio.f.open": "分享題（冇標準答案，唔計分）",
    "studio.f.answer": "好答案（用嚟評分，手機唔會見到）",
    "studio.f.reveal": "答完之後 Tommy 講",
    "studio.f.options": "選項",
    "studio.f.correct": "正確答案",
    "studio.f.line": "問題下面嗰行",
    "studio.f.intro": "播歌或者聲之前 Tommy 講",
    "studio.f.timeLimit": "答題秒數",
    "studio.f.thanks": "Tommy 多謝大家",
    "studio.f.word1": "字（a–z 字母）",
    "studio.f.hint": "提示",
    "studio.f.spellWord": "字",
    "studio.f.hook": "引起興趣嘅問題",
    "studio.f.hookSay": "Tommy 點問",
    "studio.f.bubble": "對話框",
    "studio.f.turn": "角色對話",
    "studio.f.speaker": "邊個講",
    "studio.f.turnText": "講咩",
    "studio.f.why": "點解（一句簡單嘅話）",
    "studio.f.whySay": "Tommy 解釋",
    "studio.f.doIt": "一齊做嘅動作（畫面）",
    "studio.f.doSay": "Tommy 叫大家做",
    "studio.f.card": "收集卡",
    "studio.f.rows": "總結行",
    "studio.f.rowEmoji": "Emoji",
    "studio.f.rowWord": "字詞",
    "studio.f.rowLink": "連接字",
    "studio.f.rowHl": "重點字",
    "studio.f.outroSay": "Tommy 講再見",
    "studio.f.bye": "畫面上嘅再見",
    "studio.f.badge": "貼紙字",
    "studio.sec.settings": "課堂",
    "studio.sec.intro": "開場",
    "studio.sec.outro": "結尾",
    "studio.kind.teach": "教學",
    "studio.kind.speak": "跟我講",
    "studio.kind.ask": "開口題",
    "studio.kind.quiz": "選擇題",
    "studio.kind.poll": "投票",
    "studio.kind.spell": "串字比賽",
    "studio.kind.fact": "趣味知識",
    "studio.kind.qa": "問 Tommy 時間",
    "studio.kind.write": "寫字",
    "studio.f.characters": "要寫嘅字（最多 4 個，中間唔使分隔）",
    "studio.f.writeSeconds": "寫字秒數",
    "studio.err.noStrokes": "「{chars}」暫時未寫得。寫得嘅字：{all}",
    "studio.err.characters": "填 1 至 {n} 個中文字，中間唔使分隔，例如「人大」。",
    "studio.w.writeSeconds": "第 {n} 個環節：寫字要俾長者每個字最少 {s} 秒。",
    "studio.railAdd": "加環節",
    "studio.pv.note": "呢個係大畫面嘅示意，要睇真實效果請播放課堂。",
    "studio.pv.says": "Tommy 會講（㩒一句就可以改）",
    "studio.pv.right": "正確答案",
    "studio.pv.warmup": "暖身",
    "studio.pv.sharing": "分享題",
    "studio.pv.openq": "開口題",
    "studio.pv.qa": "學員用手機問 Tommy",
    "studio.pv.play": "播動畫",
    "studio.f.qaTitle": "畫面上嘅標題",
    "studio.f.qaSeconds": "發問時間（30 至 300 秒）",
    "studio.f.qaSay": "Tommy 開始問答",
    "studio.f.qaClose": "Tommy 完結問答",
    "studio.part": "第 {n} 個環節",
    "studio.add": "加：",
    "studio.addItem": "+ 加",
    "studio.remove": "刪除",
    "studio.up": "上移",
    "studio.down": "下移",
    "studio.json": "進階（JSON）",
    "studio.jsonApply": "用呢段 JSON",
    "studio.jsonBad": "讀唔到呢段 JSON：{message}",
    "studio.choose": "揀…",
    "studio.pick": "揀圖",
    "studio.noPicture": "冇圖",
    "studio.saveTitle": "儲存",
    "studio.save": "儲存",
    "studio.saving": "儲存緊…",
    "studio.saved": "已儲存。",
    "studio.unsaved": "有改動未儲存（暫存喺呢部電腦）。",
    "studio.saveFailed": "未儲存：請改好紅色嘅地方。",
    "studio.restore": "呢部電腦有 {when} 未儲存嘅改動。要用返佢哋嗎？",
    "studio.checkTitle": "檢查",
    "studio.checkFirst": "儲存之後會檢查課堂。",
    "studio.checkOk": "冇嘢要改。👍",
    "studio.understood": "我明白",
    "studio.makeTitle": "播放課堂",
    "studio.needSave": "先儲存，再播。",
    "studio.needFix": "先改好紅色嘅地方。",
    "studio.needAck": "逐條睇過「檢查」嘅提示，㩒「我明白」。",
    "studio.cost": "製作要用 {n} 個 token",
    "studio.costDetail": "{lines} 句入面有 {cached} 句已經有配音，唔使錢。",
    "studio.have": "你有 {n} 個 token。",
    "studio.notEnough": "token 唔夠。可以搵 Lango 管理員加，或者等 {date}。",
    "studio.make": "製作（{n} 個 token）",
    "studio.progress": "{all} 句配好咗 {done} 句",
    "studio.ready": "可以上堂。",
    "studio.readyOld": "上堂仲係用緊上次製作嘅版本。再製作一次就會用新改動。",
    "studio.failed": "製作唔到：{message}。token 已經退返。",
    "studio.playIt": "播嚟睇",
    "studio.howToUse": "上堂用法：打開一個課程，喺單元加一張「自動課堂」卡，揀呢堂。",
    "studio.takenDown": "Lango 下架咗呢堂：{reason}。上堂播唔到。",
    "studio.pickTitle": "揀圖",
    "studio.pickHint": "搵 Lango 已經有嘅圖（免費），或者上載你自己嘅。",
    "studio.pickSearch": "搵：蜜蜂、bee、屋…",
    "studio.upload": "上載",
    "studio.uploading": "上載緊…",
    "studio.searching": "搵緊…",
    "studio.noResults": "搵唔到。試吓第二個字，或者上載一張圖。",
    "studio.err.required": "請填呢度。",
    "studio.w.warmup": "開頭要有暖身：大家講早晨同自己個名（開口題，剔「暖身」）。",
    "studio.w.clipIntro": "第 {n} 個環節：播歌或者聲嘅題目，播之前 Tommy 要講一句。",
    "studio.w.sharing": "第 {n} 個環節：冇標準答案嘅問題應該做分享題，唔好評分。",
    "studio.w.zh": "{where}：普通話字詞要放喺 <zh>…</zh> 入面，唔係廣東話聲會用廣東話讀。",
    "studio.w.seconds": "第 {n} 個環節：開口題要俾長者最少 20 秒。",
    "studio.w.children": "唔好叫學員做「小朋友」：當佢哋係大人咁講。",
  };
  // Written Chinese: Traditional replaces the Cantonese words; Simplified is the Traditional text, converted.
  const ZH_TW = {
    ...YUE,
    "studio.f.outroSay": "Tommy 說再見",
    "studio.f.sentence": "畫面上的句子",
    "studio.f.speakSentence": "全班要說的句子",
    "studio.f.speakLanguage": "句子的語言",
    "studio.f.q": "畫面上的問題",
    "studio.f.hook": "引起興趣的問題",
    "studio.f.speaker": "誰說",
    "studio.f.turnText": "說什麼",
    "studio.f.bye": "畫面上的再見",
    "studio.pickTitle": "選圖",
    "studio.uploading": "上載中…",
    "studio.signinBody": "請先打開 CMS 登入，再回到這裡。",
    "studio.listHint": "這些課堂由 Tommy 叔叔自己教。寫好、檢查好、儲存，馬上就可以播放。之後在課程編輯器把它加入一個單元。",
    "studio.empty": "還沒有課堂。按「開新課堂」做第一堂。",
    "studio.start.starter": "一個簡短範例（暖身、一段教學、一道題目）",
    "studio.cost.yue": "廣東話配音比較貴：一堂大約要 60–150 個 token。",
    "studio.cost.copy": "複製的課堂會沿用原本的語言。",
    "studio.f.language": "Tommy 說的語言",
    "studio.f.theme": "學生手機的外觀",
    "studio.f.visualStyle": "大屏幕畫風",
    "studio.theme.paper": "紙拼貼",
    "studio.theme.poster": "海報向量",
    "studio.vstyle.chalkboard": "黑板粉筆",
    "studio.vstyle.storybook-watercolor": "水彩繪本",
    "studio.vstyle.retro-pixel": "復古像素",
    "studio.vstyle.editorial-news": "雜誌新聞",
    "studio.vstyle.christmas": "聖誕節",
    "studio.vstyle.colorfigures": "手繪等角機械",
    "studio.f.start": "從哪裡開始",
    "studio.f.rate": "說話速度（0.7 慢 – 1.5 快）",
    "studio.f.introSay": "Tommy 開場說的話（每行一句，最多 4 句）",
    "studio.f.introSub": "標題下方的一行",
    "studio.f.say": "Tommy 說的話",
    "studio.f.pairSay": "Tommy 怎樣介紹它",
    "studio.f.repeat": "跟我讀（不需要就留空）",
    "studio.f.chant": "全班跟著說的口訣",
    "studio.f.answer": "好答案（用來評分，手機上不會顯示）",
    "studio.f.reveal": "答完之後 Tommy 說",
    "studio.f.line": "問題下方的一行",
    "studio.f.intro": "播歌或聲音之前 Tommy 說",
    "studio.f.why": "為甚麼（一句簡單的話）",
    "studio.f.doIt": "一起做的動作（畫面）",
    "studio.f.rowHl": "重點字",
    "studio.kind.speak": "跟我說",
    "studio.kind.spell": "拼字比賽",
    "studio.f.characters": "要寫的字（最多 4 個，中間不用分隔）",
    "studio.err.noStrokes": "「{chars}」暫時不能寫。可以寫的字：{all}",
    "studio.err.characters": "填 1 至 {n} 個中文字，中間不用分隔，例如「人大」。",
    "studio.w.writeSeconds": "第 {n} 個環節：寫字要給長者每個字最少 {s} 秒。",
    "studio.part": "第 {n} 個環節",
    "studio.jsonApply": "使用這段 JSON",
    "studio.jsonBad": "無法讀取這段 JSON：{message}",
    "studio.choose": "選擇…",
    "studio.pick": "選圖",
    "studio.noPicture": "沒有圖",
    "studio.saving": "儲存中…",
    "studio.unsaved": "有改動還沒儲存（暫存在這部電腦）。",
    "studio.saveFailed": "未儲存：請修改紅色的地方。",
    "studio.restore": "這部電腦有 {when} 未儲存的改動。要使用它們嗎？",
    "studio.checkFirst": "儲存之後會檢查課堂。",
    "studio.checkOk": "沒有需要修改的地方。👍",
    "studio.needFix": "請先修改紅色的地方。",
    "studio.needAck": "逐條看過「檢查」的提示，並勾選「我明白」。",
    "studio.costDetail": "{lines} 句之中有 {cached} 句已經有配音，不用花 token。",
    "studio.notEnough": "token 不夠。可以請 Lango 管理員增加，或等到 {date}。",
    "studio.progress": "{all} 句已配好 {done} 句",
    "studio.readyOld": "上課時仍然使用上次製作的版本。再製作一次就會用上新的改動。",
    "studio.failed": "無法製作：{message}。token 已經退回。",
    "studio.playIt": "播放看看",
    "studio.play": "播放",
    "studio.howToUse": "上課用法：打開一個課程，在單元加入一張「自動課堂」卡，選擇這一堂。",
    "studio.takenDown": "Lango 已下架這一堂：{reason}。上課時無法播放。",
    "studio.pickHint": "搜尋 Lango 已有的圖片（免費），或上載你自己的。",
    "studio.pickSearch": "搜尋：蜜蜂、bee、房子…",
    "studio.searching": "搜尋中…",
    "studio.noResults": "找不到。換一個字試試，或上載一張圖。",
    "studio.err.required": "請填寫這一項。",
    "studio.w.warmup": "開頭要有暖身：大家說早安和自己的名字（開口題，勾選「暖身」）。",
    "studio.w.clipIntro": "第 {n} 個環節：播歌或聲音的題目，播放之前 Tommy 要先說一句。",
    "studio.w.sharing": "第 {n} 個環節：沒有標準答案的問題應該設為分享題，不評分。",
    "studio.w.zh": "{where}：普通話字詞要放在 <zh>…</zh> 裡面，否則廣東話聲音會用廣東話讀。",
    "studio.w.seconds": "第 {n} 個環節：開口題要給長者最少 20 秒。",
    "studio.w.children": "不要稱學員為「小朋友」：要把他們當大人說話。",
    "studio.toList": "‹ 所有課堂",
    "studio.answers": "學員意見",
    "studio.loading": "正在載入課堂…",
    "studio.off": "這個伺服器沒有開啟自動課堂。",
    "studio.f.warmup": "暖身（大家打招呼，不計分）",
    "studio.f.open": "分享題（沒有標準答案，不計分）",
  };
  const S2C = {"來": "来", "沒": "没", "並": "并", "紹": "绍", "觀": "观", "設": "设", "較": "较", "講": "讲", "連": "连", "著": "着", "這": "这", "個": "个", "課": "课", "製": "制", "選": "选", "擇": "择", "題": "题", "開": "开", "檢": "检", "儲": "储", "刪": "删", "動": "动", "學": "学", "電": "电", "腦": "脑", "載": "载", "圖": "图", "語": "语", "說": "说", "話": "话", "標": "标", "準": "准", "範": "范", "對": "对", "複": "复", "總": "总", "結": "结", "見": "见", "時": "时", "間": "间", "數": "数", "錢": "钱", "員": "员", "們": "们", "給": "给", "還": "还", "讀": "读", "聲": "声", "簡": "简", "單": "单", "嗎": "吗", "頁": "页", "關": "关", "閉": "闭", "經": "经", "過": "过", "會": "会", "為": "为", "麼": "么", "樣": "样", "鐘": "钟", "機": "机", "試": "试", "進": "进", "階": "阶", "讓": "让", "寫": "写", "紅": "红", "處": "处", "應": "应", "該": "该", "計": "计", "長": "长", "藍": "蓝", "發": "发", "釋": "释", "興": "兴", "識": "识", "謝": "谢", "貼": "贴", "紙": "纸", "從": "从", "裡": "里", "邊": "边", "點": "点", "歲": "岁", "體": "体", "環": "环", "節": "节", "號": "号", "廣": "广", "東": "东", "問": "问", "編": "编", "輯": "辑", "詞": "词", "畫": "画", "場": "场", "頭": "头", "條": "条", "張": "张", "請": "请", "貴": "贵", "費": "费", "確": "确", "項": "项", "訣": "诀", "齊": "齐", "評": "评", "暫": "暂", "約": "约", "將": "将", "當": "当", "淺": "浅", "後": "后", "夠": "够", "換": "换", "無": "无", "法": "法", "視": "视", "雙": "双", "賽": "赛", "拼": "拼", "搜": "搜", "尋": "寻", "擊": "击", "種": "种", "卡": "卡", "稱": "称", "則": "则", "甚": "什", "叔": "叔", "喚": "唤", "漢": "汉", "歡": "欢", "習": "习", "練": "练", "隻": "只", "鳥": "鸟", "戲": "戏", "認": "认", "譯": "译", "紀": "纪", "錄": "录", "歷": "历", "傳": "传", "實": "实", "現": "现", "線": "线", "級": "级", "啟": "启", "測": "测", "驗": "验", "響": "响", "劃": "划", "專": "专", "業": "业", "灣": "湾", "臺": "台", "台": "台", "顯": "显", "區": "区", "爾": "尔", "復": "复", "優": "优", "豐": "丰", "遊": "游", "戶": "户", "帳": "账", "隊": "队", "盡": "尽", "歸": "归", "掃": "扫", "屬": "属", "價": "价", "錯": "错", "誤": "误", "須": "须", "寶": "宝", "貝": "贝", "魚": "鱼", "雞": "鸡", "蘋": "苹", "果": "果", "參": "参", "與": "与", "獎": "奖", "臉": "脸"};
  const ZH_CN = {};
  for (const [key, value] of Object.entries(ZH_TW)) ZH_CN[key] = [...value].map((c) => S2C[c] || c).join("");
  ZH_CN["studio.f.why"] = "为什么（一句简单的话）";
  window.LangoI18n?.addMessagesAll?.({ en: EN, yue: YUE, "zh-TW": ZH_TW, "zh-CN": ZH_CN });
  const t = (key, vars) => {
    const out = window.LangoI18n?.t?.(key, vars);
    if (out && out !== key) return out;
    return String(EN[key] || key).replace(/\{(\w+)\}/g, (_, k) => (vars && vars[k] != null ? vars[k] : ""));
  };

  // ── Sign-in, as the CMS keeps it ───────────────────────────────────────────────────────────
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

  async function api(path, { method = "GET", body, raw = false, headers = {} } = {}) {
    const res = await fetch(path, {
      method,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${auth.token}`,
        "X-Teacher-Id": String(auth.user.id),
        ...(body !== undefined && !raw ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data?.message || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  // ── Lesson languages, looks and starting points ───────────────────────────────────────────
  const LANGS = [
    { code: "yue-HK", tutor: "yue", key: "studio.lang.yue" },
    { code: "en-US", tutor: "en", key: "studio.lang.en" },
    { code: "zh-CN", tutor: "zh", key: "studio.lang.zh" },
    { code: "ja-JP", tutor: "ja", key: "studio.lang.ja" },
  ];
  const THEMES = [
    ["elderly", "studio.theme.elderly"],
    ["mist", "studio.theme.mist"],
    ["", "studio.theme.default"],
  ];
  const STARTER_WORDS = {
    "yue-HK": ["大家好！我係 Tommy。今日一齊學「{title}」。", "早晨！你叫咩名？", "首先，同大家打個招呼：講聲早晨，再講你個名。", "多謝大家！好高興見到你哋。", "第一課", "我哋開始啦。", "蘋果", "蘋果係紅色嘅。", "呢個係蘋果。", "邊個係蘋果？", "揀啱嗰個。", "邊個係蘋果？", "答案係第一個，蘋果！", "今日學咗好多，多謝大家！", "下次見！"],
    "en-US": ["Hello everyone! I'm Tommy. Today we learn: {title}.", "Good morning! What's your name?", "First, say good morning and tell us your name.", "Thank you, everyone! Lovely to meet you.", "First words", "Let's begin.", "apple", "An apple is red.", "This is an apple.", "Which one is an apple?", "Pick the right one.", "Which one is the apple?", "It's the first one: the apple!", "You did so well today. Thank you!", "See you next time!"],
    "zh-CN": ["大家好！我是 Tommy。今天一起学「{title}」。", "早上好！你叫什么名字？", "先跟大家打个招呼：说声早上好，再说你的名字。", "谢谢大家！很高兴认识你们。", "第一课", "我们开始吧。", "苹果", "苹果是红色的。", "这是苹果。", "哪个是苹果？", "选对的那个。", "哪个是苹果？", "答案是第一个，苹果！", "今天学了很多，谢谢大家！", "下次见！"],
    "ja-JP": ["みなさん、こんにちは！トミーです。今日は「{title}」を学びましょう。", "おはようございます！お名前は？", "まず、おはようと言って、お名前を教えてください。", "ありがとうございます！会えてうれしいです。", "はじめのことば", "はじめましょう。", "りんご", "りんごは赤いです。", "これはりんごです。", "どれがりんご？", "正しいものを選んでね。", "どれがりんごですか？", "答えは一つ目、りんごです！", "今日はよくがんばりました。ありがとう！", "また今度！"],
  };

  function starterScript(id, title, language, theme) {
    const w = STARTER_WORDS[language] || STARTER_WORDS["en-US"];
    const short = title.slice(0, 40);
    return {
      version: 1,
      id,
      title,
      ...(theme ? { theme } : {}),
      eyebrow: `Lango · ${title}`.slice(0, 120),
      voice: { language },
      tutor: tutorFor(language),
      intro: { title: [short], say: [w[0].replace("{title}", short)] },
      scenes: [
        { kind: "ask", warmup: true, emoji: "👋", q: w[1], ask: w[2], reveal: w[3], seconds: 20 },
        { kind: "teach", title: [w[4]], say: w[5], pairs: [{ emoji: "🍎", home: w[6], sentence: w[7], say: w[8] }] },
        { kind: "quiz", q: w[9], options: ["🍎", "🍌"], correct: 0, line: w[10], ask: w[11], reveal: w[12], timeLimit: 20 },
      ],
      outro: { rows: [["🍎", w[6], "", w[6]]], say: w[13], bye: w[14] },
    };
  }

  function tutorFor(language) {
    const lang = LANGS.find((l) => l.code === language)?.tutor || "en";
    return { language: lang, sttLanguage: lang };
  }

  // ── What each part of a lesson has ────────────────────────────────────────────────────────
  // type: text | line (spoken) | lines (one per line) | words (comma list) | number | bool | select |
  //       options | correct | picture | group (a repeating set of fields)
  const KINDS = ["teach", "ask", "quiz", "speak", "poll", "spell", "fact", "qa"];
  const hasDialogue = (scene) => Boolean(scene?.dialogue?.length);
  // Everyone who has a voice in this lesson: its cast, and whoever already talks in it.
  const speakersOf = (script) => [...new Set([...(script?.cast || []).map((c) => c?.name), ...(script?.scenes || []).flatMap((s) => (s?.dialogue || []).map((turn) => turn?.speaker))].filter(Boolean))];
  const SCENE_FIELDS = {
    teach: [
      { path: "title", type: "words", label: "studio.f.titleWords", wide: true },
      { path: "say", type: "line", label: "studio.f.say", wide: true },
      {
        path: "pairs",
        type: "group",
        label: "studio.f.pair",
        min: 1,
        max: 4,
        add: () => ({ emoji: "⭐", home: "", sentence: "", say: "" }),
        item: [
          { path: "emoji", type: "text", label: "studio.f.emoji" },
          { path: "home", type: "text", label: "studio.f.word" },
          { path: "sentence", type: "text", label: "studio.f.sentence", wide: true },
          { path: "say", type: "line", label: "studio.f.pairSay", wide: true },
          { path: "repeat", type: "line", label: "studio.f.repeat", wide: true, optional: true },
          { path: "image", type: "picture", label: "studio.f.picture", optional: true },
          { path: "big", type: "text", label: "studio.f.big", optional: true },
          { path: "chant", type: "line", label: "studio.f.chant", wide: true, optional: true },
        ],
      },
    ],
    ask: [
      { path: "q", type: "text", label: "studio.f.q", wide: true },
      { path: "warmup", type: "bool", label: "studio.f.warmup" },
      { path: "open", type: "bool", label: "studio.f.open" },
      { path: "emoji", type: "text", label: "studio.f.emoji", optional: true },
      { path: "seconds", type: "number", label: "studio.f.seconds", min: 10, max: 120, optional: true },
      { path: "answer", type: "lines1", label: "studio.f.answer", wide: true, optional: true },
      { path: "ask", type: "line", label: "studio.f.ask", wide: true },
      { path: "reveal", type: "line", label: "studio.f.reveal", wide: true },
    ],
    quiz: [
      { path: "q", type: "text", label: "studio.f.q", wide: true },
      { path: "options", type: "options", label: "studio.f.options", min: 2, max: 4 },
      { path: "correct", type: "correct", label: "studio.f.correct" },
      { path: "timeLimit", type: "number", label: "studio.f.timeLimit", min: 5, max: 120, optional: true },
      { path: "line", type: "text", label: "studio.f.line", wide: true },
      { path: "image", type: "picture", label: "studio.f.picture", optional: true },
      { path: "intro", type: "line", label: "studio.f.intro", wide: true, optional: true },
      { path: "ask", type: "line", label: "studio.f.ask", wide: true },
      { path: "reveal", type: "line", label: "studio.f.reveal", wide: true },
    ],
    speak: [
      { path: "sentence", type: "text", label: "studio.f.speakSentence", wide: true },
      { path: "emoji", type: "text", label: "studio.f.emoji", optional: true },
      { path: "language", type: "select", label: "studio.f.speakLanguage", optional: true, choices: [["", "—"], ["en", "English"], ["zh", "普通話"], ["yue", "廣東話"], ["ja", "日本語"]] },
      { path: "seconds", type: "number", label: "studio.f.seconds", min: 5, max: 60, optional: true },
      { path: "ask", type: "line", label: "studio.f.ask", wide: true },
      { path: "again", type: "line", label: "studio.f.again", wide: true },
    ],
    poll: [
      { path: "q", type: "text", label: "studio.f.q", wide: true },
      { path: "options", type: "options", label: "studio.f.options", min: 2, max: 4 },
      { path: "seconds", type: "number", label: "studio.f.seconds", min: 5, max: 120, optional: true },
      { path: "ask", type: "line", label: "studio.f.ask", wide: true },
      { path: "thanks", type: "line", label: "studio.f.thanks", wide: true, optional: true },
    ],
    qa: [
      { path: "title", type: "text", label: "studio.f.qaTitle", optional: true },
      { path: "seconds", type: "number", label: "studio.f.qaSeconds", min: 30, max: 300, optional: true },
      { path: "say", type: "line", label: "studio.f.qaSay", wide: true },
      { path: "close", type: "line", label: "studio.f.qaClose", wide: true, optional: true },
    ],
    write: [
      { path: "title", type: "text", label: "studio.f.qaTitle", wide: true },
      { path: "characters", type: "text", label: "studio.f.characters", wide: true },
      { path: "ask", type: "line", label: "studio.f.ask", wide: true },
      { path: "reveal", type: "line", label: "studio.f.reveal", wide: true },
      { path: "seconds", type: "number", label: "studio.f.writeSeconds", min: 30, max: 600, optional: true },
    ],
    spell: [
      { path: "ask", type: "line", label: "studio.f.ask", wide: true },
      { path: "reveal", type: "line", label: "studio.f.reveal", wide: true },
      { path: "seconds", type: "number", label: "studio.f.seconds", min: 20, max: 120, optional: true },
      {
        path: "words",
        type: "group",
        label: "studio.f.spellWord",
        min: 3,
        max: 12,
        add: () => ({ emoji: "⭐", word: "" }),
        item: [
          { path: "emoji", type: "text", label: "studio.f.emoji" },
          { path: "word", type: "text", label: "studio.f.word1" },
          { path: "hint", type: "text", label: "studio.f.hint", optional: true },
        ],
      },
    ],
    fact: [
      { path: "hook", type: "text", label: "studio.f.hook", wide: true },
      { path: "hookSay", type: "line", label: "studio.f.hookSay", wide: true },
      { path: "art.image", type: "picture", label: "studio.f.picture", optional: true },
      // Where characters talk, their lines play instead of the bubble and Tommy's telling (autoclass-live.js
      // playStory), so those two are offered only where they are used.
      { path: "bubble", type: "text", label: "studio.f.bubble", when: (scene) => !hasDialogue(scene) },
      { path: "say", type: "line", label: "studio.f.say", wide: true, when: (scene) => !hasDialogue(scene) },
      {
        path: "dialogue",
        type: "group",
        label: "studio.f.turn",
        min: 1,
        max: 6,
        when: hasDialogue,
        add: () => ({ speaker: speakersOf(state.script)[0] || "", text: "" }),
        item: [
          { path: "speaker", type: "speaker", label: "studio.f.speaker" },
          { path: "text", type: "line", label: "studio.f.turnText", wide: true },
        ],
      },
      { path: "why", type: "text", label: "studio.f.why", wide: true },
      { path: "whySay", type: "line", label: "studio.f.whySay", wide: true },
      { path: "doIt", type: "text", label: "studio.f.doIt", optional: true },
      { path: "doSay", type: "line", label: "studio.f.doSay", wide: true, optional: true },
      { path: "card", type: "text", label: "studio.f.card" },
    ],
  };
  const NEW_SCENE = {
    teach: () => ({ kind: "teach", title: [""], say: "", pairs: [{ emoji: "⭐", home: "", sentence: "", say: "" }] }),
    ask: () => ({ kind: "ask", q: "", ask: "", reveal: "", answer: "", seconds: 30 }),
    quiz: () => ({ kind: "quiz", q: "", options: ["", ""], correct: 0, line: "", ask: "", reveal: "", timeLimit: 20 }),
    speak: () => ({ kind: "speak", sentence: "", ask: "", again: "", seconds: 15 }),
    poll: () => ({ kind: "poll", q: "", options: ["", ""], ask: "", seconds: 20 }),
    spell: () => ({ kind: "spell", ask: "", reveal: "", seconds: 60, words: [{ emoji: "⭐", word: "" }, { emoji: "⭐", word: "" }, { emoji: "⭐", word: "" }] }),
    qa: () => ({ kind: "qa", say: "", seconds: 60 }),
    fact: () => ({ kind: "fact", hook: "", hookSay: "", art: {}, bubble: "", say: "", why: "", whySay: "", card: "" }),
  };
  // How Tommy is shown and what plays under a scene (docs/autoclass-lesson-rules.md): left empty, the corner bust and the course music.
  const PLAN_FIELDS = [
    { path: "tommy", type: "select", label: "studio.f.tommy", optional: true, choices: [["", "studio.shot.default"], ["full", "studio.shot.full"], ["bust", "studio.shot.bust"], ["side", "studio.shot.side"], ["off", "studio.shot.off"]] },
    { path: "bgm", type: "select", label: "studio.f.bgm", optional: true, choices: [["", "studio.mood.default"], ["warm", "studio.mood.warm"], ["playful", "studio.mood.playful"], ["energy", "studio.mood.energy"], ["boss", "studio.mood.boss"], ["stand", "studio.mood.stand"], ["silent", "studio.mood.silent"]] },
  ];
  const SETTINGS_FIELDS = [
    { path: "title", type: "text", label: "studio.f.title", wide: true },
    { path: "voice.language", type: "language", label: "studio.f.language" },
    { path: "theme", type: "select", label: "studio.f.theme", optional: true, choices: THEMES },
    { path: "visualStyle", type: "select", label: "studio.f.visualStyle", optional: true, choices: [["", "studio.theme.default"], ["paper-collage", "studio.theme.paper"], ["poster-vector", "studio.theme.poster"], ...(window.LangoVisualStyles?.kit || []).map((id) => [id, `studio.vstyle.${id}`])] },
    { path: "voice.speakingRate", type: "number", label: "studio.f.rate", min: 0.7, max: 1.5, step: 0.05, optional: true },
  ];
  const INTRO_FIELDS = [
    { path: "intro.title", type: "lines", label: "studio.f.introTitle", wide: true },
    { path: "intro.sub", type: "text", label: "studio.f.introSub", wide: true, optional: true },
    { path: "intro.emojis", type: "words", label: "studio.f.introEmojis", optional: true },
    { path: "intro.say", type: "lines", label: "studio.f.introSay", wide: true, spoken: true },
  ];
  const OUTRO_FIELDS = [
    {
      path: "outro.rows",
      type: "group",
      label: "studio.f.rows",
      min: 1,
      max: 6,
      add: () => ["⭐", "", "", ""],
      item: [
        { path: "0", type: "text", label: "studio.f.rowEmoji" },
        { path: "1", type: "text", label: "studio.f.rowWord" },
        { path: "2", type: "text", label: "studio.f.rowLink", keepEmpty: true },
        { path: "3", type: "text", label: "studio.f.rowHl" },
        { path: "4", type: "picture", label: "studio.f.picture", optional: true },
      ],
    },
    { path: "outro.say", type: "line", label: "studio.f.outroSay", wide: true },
    { path: "outro.bye", type: "text", label: "studio.f.bye" },
    { path: "outro.badge", type: "text", label: "studio.f.badge", optional: true },
  ];

  // ── Paths into the script: "scenes.2.pairs.0.say" ─────────────────────────────────────────
  const keyOf = (k) => (/^\d+$/.test(k) ? Number(k) : k);
  function getAt(obj, path) {
    return path.split(".").reduce((o, k) => (o == null ? undefined : o[keyOf(k)]), obj);
  }
  function setAt(obj, path, value) {
    const keys = path.split(".").map(keyOf);
    let o = obj;
    keys.slice(0, -1).forEach((k, i) => {
      if (o[k] == null || typeof o[k] !== "object") o[k] = typeof keys[i + 1] === "number" ? [] : {};
      o = o[k];
    });
    const last = keys[keys.length - 1];
    if (value === undefined) {
      if (Array.isArray(o) && typeof last === "number" && last === o.length - 1 && last >= 4) o.splice(last, 1);
      else delete o[last];
    } else o[last] = value;
  }
  // The server's "scenes[2].pairs[0].say" → "scenes.2.pairs.0.say".
  const dotPath = (p) => String(p || "").replace(/\[(\d+)\]/g, ".$1");

  // ── State ──────────────────────────────────────────────────────────────────────────────────
  const state = {
    account: null,
    lessons: [],
    library: [],
    id: null,
    script: null,
    lesson: null,
    dirty: false,
    saving: false,
    errors: null,
    warnings: null,
    acks: new Set(),
    estimate: null,
    poll: null,
    pickFor: null,
  };

  function show(view) {
    for (const v of ["signin", "list", "edit", "ai"]) $(`#view-${v}`).hidden = v !== view;
  }
  function setError(message) {
    $("#studio-error").textContent = message || "";
  }

  async function loadTokens() {
    try {
      state.account = (await api("/api/autoclass/tokens/me")).account;
      $("#studio-tokens").textContent = t("studio.tokens", { n: state.account.balance });
      $("#studio-tokens").hidden = false;
    } catch {
      $("#studio-tokens").hidden = true;
    }
  }

  // ── The list ───────────────────────────────────────────────────────────────────────────────
  function languageName(code) {
    const lang = LANGS.find((l) => l.code === code);
    return lang ? t(lang.key) : code;
  }

  async function openList() {
    stopPoll();
    state.id = null;
    show("list");
    setError("");
    const box = $("#lesson-list");
    if (!state.lessons.length) box.innerHTML = `<p class="visually-hidden" role="status">${esc(t("studio.loading"))}</p>${`<div class="look-skeleton course-card-skeleton"></div>`.repeat(3)}`;
    try {
      const [mine, library] = await Promise.all([api("/api/autoclass/mine"), api("/api/autoclass/library").catch(() => ({ lessons: [] }))]);
      state.lessons = mine.lessons || [];
      state.library = (library.lessons || []).filter((l) => !l.mine);
    } catch (err) {
      // "No lessons yet" would not be true here.
      if (!state.lessons.length) box.innerHTML = "";
      setError(err.status === 404 ? t("studio.off") : err.message);
      return;
    }
    renderList();
  }

  const PLAY_ICON = '<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10.5-6.5Z" fill="currentColor"/></svg>';

  // The covers first, like My courses. A saved lesson plays straight from its script, so only a
  // lesson that cannot be played says so.
  function renderList() {
    $("#lesson-list").innerHTML = state.lessons.length
      ? state.lessons
          .map((l) => {
            const name = l.title || l.id;
            const id = encodeURIComponent(l.id);
            const play = l.takenDown
              ? `<span class="studio-status down">${esc(t("studio.st.down"))}</span>`
              : `<a class="btn ghost small" target="_blank" rel="noopener" href="/autoclass.html?lesson=${id}&group=off" aria-label="${esc(`${t("studio.play")} · ${name}`)}">${PLAY_ICON}${esc(t("studio.play"))}</a>`;
            return `<article class="paper studio-lesson">
          <div class="look-cover">${window.cmsCoverMarkup?.(name, l.cover) || ""}${!l.cover && l.emoji ? `<span class="studio-cover-emoji" aria-hidden="true">${esc(l.emoji)}</span>` : ""}</div>
          <div class="card-body">
            <h2><a href="#edit=${id}">${esc(name)}</a></h2>
            <p class="hint">${esc(languageName(l.language))} · ${esc(t("studio.scenes", { n: l.scenes }))}</p>
            <div class="card-actions">${play}<a class="btn ghost small" href="#edit=${id}" aria-label="${esc(`${t("studio.edit")} · ${name}`)}">${esc(t("studio.edit"))}</a></div>
          </div>
        </article>`;
          })
          .join("")
      : `<div class="paper community-empty"><img class="empty-tommy" src="/assets/cms/tommy-book.webp" alt="" /><p>${esc(t("studio.empty"))}</p></div>`;
  }

  function fillNewPanel() {
    $("#new-language").innerHTML = LANGS.map((l) => `<option value="${l.code}">${esc(t(l.key))}</option>`).join("");
    $("#new-theme").innerHTML = THEMES.map(([v, k]) => `<option value="${v}">${esc(t(k))}</option>`).join("");
    $("#new-start").innerHTML =
      `<option value="">${esc(t("studio.start.starter"))}</option>` +
      state.library.map((l) => `<option value="${esc(l.id)}">${esc(t("studio.start.copy", { title: l.title || l.id }))} · ${esc(languageName(l.language))}</option>`).join("");
    updateCostHint();
  }
  function updateCostHint() {
    const copying = Boolean($("#new-start").value);
    $("#new-language").disabled = copying;
    $("#new-language-cost").textContent = copying ? t("studio.cost.copy") : t($("#new-language").value === "yue-HK" ? "studio.cost.yue" : "studio.cost.other");
  }

  async function createLesson() {
    const title = $("#new-title").value.trim();
    if (!title) {
      $("#new-title").focus();
      return;
    }
    const id = `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    const theme = $("#new-theme").value;
    let script;
    const from = $("#new-start").value;
    $("#btn-create").disabled = true;
    try {
      if (from) {
        script = structuredClone((await api(`/api/autoclass/lessons/${encodeURIComponent(from)}/template`)).script);
        script.id = id;
        script.title = title;
        script.eyebrow = `Lango · ${title}`.slice(0, 120);
        if (theme) script.theme = theme;
        else delete script.theme;
      } else script = starterScript(id, title, $("#new-language").value, theme);
      await api(`/api/autoclass/lessons/${id}`, { method: "PUT", body: script });
      location.hash = `#edit=${id}`;
    } catch (err) {
      setError(err.message);
    } finally {
      $("#btn-create").disabled = false;
    }
  }

  // ── The editor ─────────────────────────────────────────────────────────────────────────────
  async function openEditor(id) {
    stopPoll();
    show("edit");
    setError("");
    state.id = id;
    state.errors = null;
    state.warnings = null;
    state.acks = new Set();
    state.estimate = null;
    try {
      state.lesson = (await api(`/api/autoclass/lessons/${encodeURIComponent(id)}`)).lesson;
    } catch (err) {
      setError(err.message);
      return;
    }
    state.script = structuredClone(state.lesson.script);
    state.sel = undefined;
    state.dirty = false;
    const draft = readDraft(id);
    if (draft && draft.savedAt > (state.lesson.updatedAt || "") && JSON.stringify(draft.script) !== JSON.stringify(state.script)) {
      if (window.confirm(t("studio.restore", { when: new Date(draft.savedAt).toLocaleString() }))) {
        state.script = draft.script;
        state.dirty = true;
      } else localStorage.removeItem(DRAFT_KEY(id));
    }
    renderForm();
    renderSave();
    renderCheck();
    renderRender();
    // Check the saved script straight away, so the warnings show without a change.
    if (!state.dirty) save({ quiet: true });
  }

  function readDraft(id) {
    try {
      return JSON.parse(localStorage.getItem(DRAFT_KEY(id)) || "null");
    } catch {
      return null;
    }
  }
  let draftTimer = null;
  function markDirty() {
    state.dirty = true;
    state.estimate = null;
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY(state.id), JSON.stringify({ savedAt: new Date().toISOString(), script: state.script }));
      } catch {
        /* storage full: the server copy is still there */
      }
    }, 600);
    renderSave();
    renderRender();
  }

  function fieldHtml(f, base) {
    const path = base ? `${base}.${f.path}` : f.path;
    const value = getAt(state.script, path);
    const label = esc(t(f.label));
    const wide = f.wide ? " wide" : "";
    const spoken = f.type === "line" || f.spoken ? " studio-field-spoken" : "";
    const attrs = `data-path="${esc(path)}" data-type="${f.type}"${f.optional ? " data-optional" : ""}${f.keepEmpty ? " data-keep-empty" : ""}`;
    switch (f.type) {
      case "text":
        return `<label class="field${wide}"><span>${label}</span><input ${attrs} value="${esc(value ?? "")}" /></label>`;
      case "line":
      case "lines1":
        return `<label class="field${wide}${spoken}"><span>${label}</span><textarea rows="2" ${attrs}>${esc(value ?? "")}</textarea></label>`;
      case "lines":
        return `<label class="field${wide}${spoken}"><span>${label}</span><textarea rows="3" ${attrs}>${esc((value || []).join("\n"))}</textarea></label>`;
      case "words":
        return `<label class="field${wide}"><span>${label}</span><input ${attrs} value="${esc((value || []).join(", "))}" /></label>`;
      case "number":
        return `<label class="field"><span>${label}</span><input type="number" ${attrs} min="${f.min}" max="${f.max}" step="${f.step || 1}" value="${esc(value ?? "")}" /></label>`;
      case "bool":
        return `<label class="studio-bool field wide"><input type="checkbox" ${attrs} ${value === true ? "checked" : ""} /><span>${label}</span></label>`;
      case "select": {
        // Music a lesson brings itself (audio.bgm, named by scene.bgm) is offered beside the built-in moods, so a
        // scene using it is shown as it is and is not silently turned back to the course music.
        const own = f.path === "bgm" ? Object.keys(state.script?.audio?.bgm || {}) : [];
        if (f.path === "bgm" && value && ![...f.choices.map((c) => c[0]), ...own].includes(String(value))) own.push(String(value));
        const choices = [...f.choices, ...own.map((name) => [name, `${name} (${t("studio.mood.track")})`])];
        return `<label class="field"><span>${label}</span><select ${attrs}>${choices.map(([v, k]) => `<option value="${esc(v)}" ${String(value ?? "") === v ? "selected" : ""}>${esc(k.startsWith("studio.") ? t(k) : k)}</option>`).join("")}</select></label>`;
      }
      case "speaker":
        return `<label class="field"><span>${label}</span><select ${attrs}>${speakersOf(state.script).map((name) => `<option value="${esc(name)}" ${value === name ? "selected" : ""}>${esc(name)}</option>`).join("")}</select></label>`;
      case "language":
        return `<label class="field"><span>${label}</span><select ${attrs}>${LANGS.map((l) => `<option value="${l.code}" ${value === l.code ? "selected" : ""}>${esc(t(l.key))}</option>`).join("")}</select></label>`;
      case "picture":
        return `<div class="field${wide}"><span>${label}</span><div class="studio-pic">${value ? `<img src="${esc(value)}" alt="" />` : ""}<input ${attrs} value="${esc(value ?? "")}" placeholder="${esc(t("studio.noPicture"))}" /><button type="button" class="btn ghost small" data-act="pick" data-path="${esc(path)}">${esc(t("studio.pick"))}</button></div></div>`;
      case "options": {
        const list = Array.isArray(value) ? value : [];
        return `<div class="field wide"><span>${label}</span>${list
          .map((o, i) => `<div class="studio-row"><input data-path="${esc(path)}.${i}" data-type="text" value="${esc(o)}" style="flex:1" />${list.length > f.min ? `<button type="button" class="btn ghost small" data-act="list-del" data-path="${esc(path)}" data-index="${i}">${esc(t("studio.remove"))}</button>` : ""}</div>`)
          .join("")}${list.length < f.max ? `<button type="button" class="btn ghost small" data-act="list-add" data-path="${esc(path)}">${esc(t("studio.addItem"))}</button>` : ""}</div>`;
      }
      case "correct": {
        const options = getAt(state.script, path.replace(/correct$/, "options")) || [];
        return `<label class="field"><span>${label}</span><select ${attrs} data-correct>${options.map((o, i) => `<option value="${i}" ${Number(value) === i ? "selected" : ""}>${i + 1}. ${esc(o)}</option>`).join("")}</select></label>`;
      }
      case "group": {
        const list = Array.isArray(value) ? value : [];
        const items = list
          .map(
            (_, i) => `<div class="studio-group"><header><span>${label} ${i + 1}</span>${list.length > f.min ? `<button type="button" class="btn ghost small" data-act="list-del" data-path="${esc(path)}" data-index="${i}">${esc(t("studio.remove"))}</button>` : ""}</header>
              <div class="studio-fields">${f.item.map((sub) => fieldHtml(sub, `${path}.${i}`)).join("")}</div></div>`
          )
          .join("");
        const add = list.length < f.max ? `<button type="button" class="btn ghost small" data-act="group-add" data-path="${esc(path)}" data-group="${esc(f.path)}">${esc(t("studio.addItem"))} ${label}</button>` : "";
        return `<div class="field wide">${items}${add}</div>`;
      }
      default:
        return "";
    }
  }

  function sectionHtml(title, fields, { base = "", kind = "", index = null } = {}) {
    const controls =
      index == null
        ? ""
        : `<button type="button" class="btn ghost small" data-act="scene-up" data-index="${index}" ${index === 0 ? "disabled" : ""} aria-label="${esc(t("studio.up"))}">↑</button>
           <button type="button" class="btn ghost small" data-act="scene-down" data-index="${index}" ${index === state.script.scenes.length - 1 ? "disabled" : ""} aria-label="${esc(t("studio.down"))}">↓</button>
           <button type="button" class="btn ghost small" data-act="scene-del" data-index="${index}">${esc(t("studio.remove"))}</button>`;
    const revise = index == null || !window.LangoStudioAI ? "" : `<button type="button" class="btn ghost small" data-act="ai-revise" data-index="${index}">${esc(t("ai.revise"))}</button>`;
    const json =
      index == null
        ? ""
        : `<details class="studio-json" data-index="${index}"><summary>${esc(t("studio.json"))}</summary><textarea spellcheck="false"></textarea><button type="button" class="btn ghost small" data-act="json-apply" data-index="${index}">${esc(t("studio.jsonApply"))}</button></details>`;
    return `<section class="paper studio-section" ${index != null ? `data-scene="${index}"` : ""}>
      <header>${kind ? `<span class="studio-kind">${esc(t(`studio.kind.${kind}`))}</span>` : ""}<h2>${esc(title)}</h2>${revise}${controls}</header>
      <div class="studio-fields">${fields.map((f) => fieldHtml(f, base)).join("")}</div>${json}
    </section>`;
  }

  // The editor shows one part at a time, like a slide: the rail on the left picks it. `state.sel` is
  // "settings", "intro", a scene's index or "outro".
  const KIND_ICONS = { teach: "📖", ask: "🎤", quiz: "❓", speak: "🗣️", poll: "📊", spell: "🔤", fact: "💡", qa: "🙋", write: "✍️" };
  function currentSel() {
    const n = state.script.scenes.length;
    if (typeof state.sel === "number") return state.sel < n ? state.sel : n ? n - 1 : "settings";
    return state.sel || (n ? 0 : "settings");
  }
  function selKeyOf(serverPath) {
    const m = dotPath(serverPath).match(/^scenes\.(\d+)/);
    if (m) return Number(m[1]);
    if (/^intro/.test(serverPath)) return "intro";
    if (/^outro/.test(serverPath)) return "outro";
    return "settings";
  }
  function summaryOf(scene) {
    const text = scene?.q || scene?.sentence || scene?.hook || (Array.isArray(scene?.title) ? scene.title.join(" ") : scene?.title) || scene?.say || "";
    return String(text).slice(0, 40);
  }

  function renderRail() {
    const s = state.script;
    $("#edit-title").textContent = s.title || state.id;
    const bad = new Set((state.errors || []).map((e) => String(selKeyOf(e.path))));
    const item = (key, icon, label, sub, drag) =>
      `<button type="button" class="studio-rail-item${key === state.sel ? " on" : ""}${bad.has(String(key)) ? " bad" : ""}" data-sel="${key}"${drag ? ` draggable="true" data-drag="${key}"` : ""}><span class="studio-rail-icon">${icon}</span><span class="studio-rail-text"><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span></button>`;
    const scenes = (s.scenes || []).map((scene, i) => item(i, KIND_ICONS[scene?.kind] || "🎬", `${i + 1}. ${t(`studio.kind.${scene?.kind}`)}`, summaryOf(scene), true)).join("");
    $("#edit-rail").innerHTML =
      item("settings", "⚙️", t("studio.sec.settings"), "") +
      item("intro", "🎬", t("studio.sec.intro"), "") +
      scenes +
      item("outro", "🏁", t("studio.sec.outro"), "") +
      `<div class="studio-rail-add"><select id="rail-kind" aria-label="${esc(t("studio.add"))}">${KINDS.map((k) => `<option value="${k}">${esc(t(`studio.kind.${k}`))}</option>`).join("")}</select><button type="button" class="btn ghost small" id="rail-add">＋ ${esc(t("studio.railAdd"))}</button></div>`;
    window.LangoStudioAI?.wholeRefresh();
  }

  function previewHtml() {
    const sel = state.sel;
    const P = window.LangoStudioPreview;
    if (!P || sel === "settings") return "";
    const { card, says } = typeof sel === "number" ? P.render(state.script.scenes[sel], { t, style: state.script.visualStyle || "" }) : P.renderFrame(sel, state.script, { t });
    return `<div class="studio-preview">${card}<p class="hint">${esc(t("studio.pv.note"))}</p>${says}</div>`;
  }
  // The lesson's own drawn animation in the preview: each frame shows still, then plays when told to (the
  // frame page listens for it once it has loaded).
  function playPreview({ again = false } = {}) {
    for (const frame of document.querySelectorAll(".studio-preview .pv-scene-frame")) {
      const send = () => frame.contentWindow?.postMessage({ cf: "scene", go: true }, "*");
      if (again) {
        // Playing again means drawing the frame again, so it starts from the beginning.
        frame.addEventListener("load", send, { once: true });
        frame.contentWindow?.location.reload();
      } else if (frame.contentDocument?.readyState === "complete" && frame.contentWindow?.location.href !== "about:blank") send();
      else frame.addEventListener("load", send, { once: true });
    }
  }
  function refreshPreview() {
    const box = document.querySelector(".studio-preview");
    if (!box) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = previewHtml();
    box.replaceWith(wrap.firstElementChild);
  }

  function renderForm() {
    const s = state.script;
    const scroll = window.scrollY;
    const sel = (state.sel = currentSel());
    let section;
    if (sel === "settings") section = sectionHtml(t("studio.sec.settings"), SETTINGS_FIELDS);
    else if (sel === "intro") section = sectionHtml(t("studio.sec.intro"), INTRO_FIELDS);
    else if (sel === "outro") section = sectionHtml(t("studio.sec.outro"), OUTRO_FIELDS);
    else section = sectionHtml(t("studio.part", { n: sel + 1 }), [...(SCENE_FIELDS[s.scenes[sel]?.kind] || []).filter((f) => !f.when || f.when(s.scenes[sel])), ...PLAN_FIELDS], { base: `scenes.${sel}`, kind: s.scenes[sel]?.kind, index: sel });
    $("#edit-form").innerHTML = previewHtml() + section;
    renderRail();
    showFieldErrors();
    window.scrollTo(0, scroll);
    playPreview();
  }

  // Words typed straight into the picture of the screen go into the script, and into the form below it.
  function previewEdit(el) {
    const sel = state.sel;
    const base = typeof sel === "number" ? `scenes.${sel}.` : `${sel}.`;
    const path = base + el.dataset.edit;
    setAt(state.script, path, el.textContent.replace(/\s*\n\s*/g, " "));
    const input = document.querySelector(`#edit-form [data-path="${CSS.escape(path)}"]`);
    if (input) input.value = el.textContent;
    else {
      // A line of a list shown in one box (the opening's lines).
      const list = path.replace(/\.\d+$/, "");
      const box = document.querySelector(`#edit-form [data-path="${CSS.escape(list)}"]`);
      if (box && Array.isArray(getAt(state.script, list))) box.value = getAt(state.script, list).join("\n");
    }
    markDirty();
  }

  // A new part goes before the closing question time, if the lesson has one, and opens.
  function addScene(kind) {
    const scenes = state.script.scenes;
    const at = scenes[scenes.length - 1]?.kind === "qa" && kind !== "qa" ? scenes.length - 1 : scenes.length;
    scenes.splice(at, 0, NEW_SCENE[kind]());
    state.sel = at;
    renderForm();
    markDirty();
  }

  function selectPart(key) {
    state.sel = key;
    renderForm();
  }

  // One field changed: write it into the script.
  function readField(el) {
    const { path, type } = el.dataset;
    const optional = "optional" in el.dataset;
    let value;
    if (type === "bool") value = el.checked ? true : undefined;
    else if (type === "number") value = el.value === "" ? undefined : Number(el.value);
    else if (type === "lines") value = el.value.split("\n").map((x) => x.trim()).filter(Boolean);
    else if (type === "words") value = el.value.split(/[,，、]/).map((x) => x.trim()).filter(Boolean);
    else if (type === "correct") value = Number(el.value);
    else {
      value = el.value;
      if (value.trim() === "" && optional && !("keepEmpty" in el.dataset)) value = undefined;
    }
    if (type === "words" && optional && !value.length) value = undefined;
    setAt(state.script, path, value);
    if (path === "voice.language") state.script.tutor = { ...(state.script.tutor || {}), ...tutorFor(value) };
    // A quiz's right-answer list follows its options.
    const correct = el.closest("[data-scene]")?.querySelector("[data-correct]");
    if (correct && /\.options\.\d+$/.test(path)) {
      const options = getAt(state.script, path.replace(/\.\d+$/, "")) || [];
      [...correct.options].forEach((o, i) => (o.textContent = `${i + 1}. ${options[i] ?? ""}`));
    }
    if (type === "picture") {
      const img = el.parentElement.querySelector("img");
      if (img) img.src = el.value;
    }
    markDirty();
    refreshPreview();
  }

  function act(btn) {
    const s = state.script;
    const { act: action, path, index, kind } = btn.dataset;
    const i = Number(index);
    if (action === "ai-revise") {
      window.LangoStudioAI?.toggleRevise(btn);
      return;
    }
    if (action === "ai-revise-go") {
      window.LangoStudioAI?.revise(btn);
      return;
    }
    if (action === "scene-add") {
      addScene(kind);
      return;
    }
    if (action === "scene-up" || action === "scene-down") {
      const j = action === "scene-up" ? i - 1 : i + 1;
      [s.scenes[i], s.scenes[j]] = [s.scenes[j], s.scenes[i]];
      state.sel = j;
    } else if (action === "scene-del") {
      s.scenes.splice(i, 1);
      state.sel = s.scenes.length ? Math.min(i, s.scenes.length - 1) : "settings";
    } else if (action === "group-add") {
      const spec = findSpec(btn.dataset.group);
      const list = getAt(s, path) || [];
      list.push(spec.add());
      setAt(s, path, list);
    } else if (action === "list-add") {
      const list = getAt(s, path) || [];
      list.push("");
      setAt(s, path, list);
    } else if (action === "list-del") {
      const list = getAt(s, path) || [];
      list.splice(i, 1);
      const correctPath = path.replace(/options$/, "correct");
      if (correctPath !== path && Number(getAt(s, correctPath)) >= list.length) setAt(s, correctPath, 0);
    } else if (action === "json-apply") {
      const box = btn.closest("details").querySelector("textarea");
      try {
        s.scenes[i] = JSON.parse(box.value);
      } catch (err) {
        setError(t("studio.jsonBad", { message: err.message }));
        return;
      }
      setError("");
    } else if (action === "pick") {
      openPicker(path);
      return;
    }
    renderForm();
    markDirty();
  }

  function findSpec(groupPath) {
    for (const f of [...OUTRO_FIELDS, ...Object.values(SCENE_FIELDS).flat()]) if (f.type === "group" && f.path === groupPath) return f;
    return { add: () => ({}) };
  }

  // ── Saving and checking ────────────────────────────────────────────────────────────────────
  // The teacher can go on typing, or open another lesson, while a save is on its way. What comes back is only what was
  // sent: it never replaces newer words, and never lands in another lesson.
  async function save({ quiet = false } = {}) {
    if (state.saving) {
      if (!quiet) state.saveAgain = true;
      return;
    }
    state.saving = true;
    state.saveAgain = false;
    if (!quiet) renderSave(t("studio.saving"));
    const id = state.id;
    const sent = JSON.stringify(state.script);
    try {
      const data = await api(`/api/autoclass/lessons/${encodeURIComponent(id)}`, { method: "PUT", body: state.script });
      if (state.id === id) {
        const edited = JSON.stringify(state.script) !== sent;
        state.lesson = data.lesson;
        state.errors = [];
        const warnings = data.warnings || [];
        // Ticks stay on warnings that are still there.
        state.acks = new Set([...state.acks].filter((w) => warnings.includes(w)));
        state.warnings = warnings;
        state.dirty = edited;
        if (!edited) {
          clearTimeout(draftTimer);
          localStorage.removeItem(DRAFT_KEY(id));
          if (!quiet) {
            state.script = structuredClone(data.lesson.script);
            renderForm();
          }
        }
      }
    } catch (err) {
      if (state.id === id) {
        if (err.status === 400 && err.data?.errors) {
          state.errors = err.data.errors;
          state.warnings = null;
        } else setError(err.message);
      }
    } finally {
      state.saving = false;
      if (state.id === id) {
        showFieldErrors();
        renderSave();
        renderCheck();
        renderRender();
        // Save was pressed again while this one was on its way.
        if (state.saveAgain && state.dirty) save();
      } else if (state.script?.id === state.id && !state.dirty) save({ quiet: true }); // the lesson opened meanwhile still needs its check
    }
  }

  function renderSave(busy) {
    const text = busy || (state.errors?.length ? t("studio.saveFailed") : state.dirty ? t("studio.unsaved") : state.errors ? t("studio.saved") : "");
    $("#save-state").textContent = text;
    $("#btn-save").disabled = Boolean(busy) || !state.dirty;
  }

  function showFieldErrors() {
    document.querySelectorAll(".studio-field-error").forEach((el) => el.remove());
    document.querySelectorAll(".field.has-error").forEach((el) => el.classList.remove("has-error"));
    for (const e of state.errors || []) {
      const el = fieldFor(e.path);
      if (!el) continue;
      const field = el.closest(".field") || el;
      field.classList.add("has-error");
      field.insertAdjacentHTML("beforeend", `<p class="studio-field-error">${esc(errorText(e.message))}</p>`);
    }
  }
  function fieldFor(serverPath) {
    let path = dotPath(serverPath);
    while (path) {
      const el = document.querySelector(`[data-path="${CSS.escape(path)}"]`) || document.querySelector(`[data-scene="${path.match(/^scenes\.(\d+)$/)?.[1]}"]`);
      if (el) return el;
      path = path.includes(".") ? path.slice(0, path.lastIndexOf(".")) : "";
    }
    return null;
  }
  function errorText(message) {
    if (message === "Required.") return t("studio.err.required");
    const noStrokes = message.match(/^No stroke data for (.+?)\. Writable characters: (.+)$/);
    if (noStrokes) return t("studio.err.noStrokes", { chars: noStrokes[1], all: noStrokes[2] });
    const characters = message.match(/^1 to (\d+) Chinese characters/);
    if (characters) return t("studio.err.characters", { n: characters[1] });
    return message;
  }

  // lessonWarnings() sentences, in the teacher's language where we know them.
  function warningText(w) {
    const scene = w.match(/^scenes\[(\d+)\]/);
    const n = scene ? Number(scene[1]) + 1 : "";
    if (/^Start with a warm-up/.test(w)) return t("studio.w.warmup");
    if (/song or sound quiz needs an `intro`/.test(w)) return t("studio.w.clipIntro", { n });
    if (/sharing question/.test(w)) return t("studio.w.sharing", { n });
    if (/must be inside <zh>/.test(w)) return t("studio.w.zh", { where: n ? t("studio.part", { n }) : "" });
    const write = w.match(/a writing scene gives .* at least (\d+) seconds/);
    if (write) return t("studio.w.writeSeconds", { n, s: write[1] });
    if (/at least 20 seconds/.test(w)) return t("studio.w.seconds", { n });
    if (/小朋友/.test(w)) return t("studio.w.children");
    return w;
  }

  function renderCheck() {
    if (state.script && $("#edit-rail")) renderRail();
    const box = $("#check-list");
    if (state.errors == null) {
      box.innerHTML = `<p class="hint">${esc(t("studio.checkFirst"))}</p>`;
      return;
    }
    const errors = (state.errors || []).map(
      (e, i) => `<div class="studio-check-item error">⛔ <button type="button" data-goto="${i}">${esc(placeName(e.path))}: ${esc(errorText(e.message))}</button></div>`
    );
    const warnings = (state.warnings || []).map(
      (w, i) => `<label class="studio-check-item"><input type="checkbox" data-ack="${i}" ${state.acks.has(w) ? "checked" : ""} /><span>⚠️ ${esc(warningText(w))} <strong>${esc(t("studio.understood"))}</strong></span></label>`
    );
    box.innerHTML = errors.length || warnings.length ? `<div class="studio-check">${errors.join("")}${warnings.join("")}</div>` : `<p>${esc(t("studio.checkOk"))}</p>`;
  }
  function placeName(serverPath) {
    const m = dotPath(serverPath).match(/^scenes\.(\d+)/);
    if (m) return t("studio.part", { n: Number(m[1]) + 1 });
    if (/^intro/.test(serverPath)) return t("studio.sec.intro");
    if (/^outro/.test(serverPath)) return t("studio.sec.outro");
    return t("studio.sec.settings");
  }

  // ── Ready for class ────────────────────────────────────────────────────────────────────────
  // The lesson plays from its saved script (the live JSON player), so once it is saved and checked
  // it is ready for class: no video to make, no tokens.
  async function renderRender() {
    const box = $("#render-box");
    const lesson = state.lesson;
    if (!lesson) return;
    const parts = [];
    if (lesson.takenDown) {
      parts.push(`<p class="error">${esc(t("studio.takenDown", { reason: lesson.takenDown.reason || "—" }))}</p>`);
      box.innerHTML = parts.join("");
      return;
    }
    const blocker = state.dirty || state.errors == null ? "studio.needSave" : state.errors.length ? "studio.needFix" : (state.warnings || []).some((w) => !state.acks.has(w)) ? "studio.needAck" : "";
    if (blocker) {
      parts.push(`<p class="hint">${esc(t(blocker))}</p>`);
      box.innerHTML = parts.join("");
      return;
    }
    parts.push(`<p><strong>${esc(t("studio.ready"))}</strong> <a class="btn ghost small" target="_blank" rel="noopener" href="/autoclass.html?lesson=${encodeURIComponent(lesson.id)}&group=off">${esc(t("studio.playIt"))}</a></p>`);
    parts.push(`<p class="hint">${esc(t("studio.howToUse"))}</p>`);
    box.innerHTML = parts.join("");
  }

  function stopPoll() {
    clearInterval(state.poll);
    state.poll = null;
  }

  // ── The picture picker ─────────────────────────────────────────────────────────────────────
  let searchTimer = null;
  function openPicker(path) {
    state.pickFor = path;
    $("#picker-q").value = "";
    $("#picker").showModal();
    search("");
  }
  async function search(q) {
    $("#picker-status").textContent = t("studio.searching");
    try {
      const { pictures } = await api(`/api/autoclass/media?q=${encodeURIComponent(q)}`);
      $("#picker-status").textContent = pictures.length ? "" : t("studio.noResults");
      $("#picker-grid").innerHTML = pictures
        .map((p) => `<button type="button" data-url="${esc(p.url)}" title="${esc(p.description || p.name)}"><img src="${esc(p.url)}" alt="" loading="lazy" /><span>${esc(p.description || p.name)}</span></button>`)
        .join("");
    } catch (err) {
      $("#picker-status").textContent = err.message;
    }
  }
  function choosePicture(url) {
    setAt(state.script, state.pickFor, url);
    $("#picker").close();
    renderForm();
    markDirty();
  }
  async function upload(file) {
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (!["jpg", "jpeg", "png", "webp"].includes(ext)) return;
    const base = file.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "picture";
    const name = `${base}-${Date.now().toString(36)}.${ext}`;
    $("#picker-status").textContent = t("studio.uploading");
    try {
      const data = await api(`/api/autoclass/media/${name}`, { method: "PUT", body: file, raw: true, headers: { "Content-Type": file.type || "application/octet-stream" } });
      choosePicture(data.url);
    } catch (err) {
      $("#picker-status").textContent = err.message;
    }
  }

  // ── Wiring ─────────────────────────────────────────────────────────────────────────────────
  function route() {
    const m = location.hash.match(/^#edit=([a-z0-9-]+)$/);
    if (m) openEditor(m[1]);
    else if (location.hash === "#ai" && window.LangoStudioAI) window.LangoStudioAI.open();
    else openList();
  }

  function boot() {
    window.LangoI18n?.applyDom?.();
    if (!auth) {
      show("signin");
      return;
    }
    $("#btn-new").addEventListener("click", () => {
      fillNewPanel();
      $("#new-panel").hidden = false;
      $("#new-title").focus();
    });
    $("#btn-cancel-new").addEventListener("click", () => ($("#new-panel").hidden = true));
    $("#new-language").addEventListener("change", updateCostHint);
    $("#new-start").addEventListener("change", updateCostHint);
    $("#btn-create").addEventListener("click", createLesson);
    $("#btn-save").addEventListener("click", () => save());

    const form = $("#edit-form");
    form.addEventListener("input", (e) => (e.target.dataset?.edit ? previewEdit(e.target) : e.target.dataset?.path && e.target.dataset.type && readField(e.target)));
    form.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.dataset?.edit) {
        e.preventDefault();
        e.target.blur();
      }
    });
    const rail = $("#edit-rail");
    rail.addEventListener("click", (e) => {
      if (e.target.closest("#rail-add")) {
        addScene($("#rail-kind").value);
        return;
      }
      const key = e.target.closest("[data-sel]")?.dataset.sel;
      if (key != null) selectPart(/^\d+$/.test(key) ? Number(key) : key);
    });
    let dragFrom = null;
    rail.addEventListener("dragstart", (e) => {
      dragFrom = Number(e.target.closest("[data-drag]")?.dataset.drag);
      e.dataTransfer.effectAllowed = "move";
    });
    rail.addEventListener("dragover", (e) => {
      if (dragFrom != null && e.target.closest("[data-drag]")) e.preventDefault();
    });
    rail.addEventListener("drop", (e) => {
      const to = Number(e.target.closest("[data-drag]")?.dataset.drag);
      if (dragFrom == null || Number.isNaN(to) || to === dragFrom) return;
      e.preventDefault();
      const [moved] = state.script.scenes.splice(dragFrom, 1);
      state.script.scenes.splice(to, 0, moved);
      state.sel = to;
      dragFrom = null;
      renderForm();
      markDirty();
    });
    rail.addEventListener("dragend", () => (dragFrom = null));
    form.addEventListener("change", (e) => e.target.dataset?.path && ["bool", "select", "language", "correct"].includes(e.target.dataset.type) && readField(e.target));
    form.addEventListener("click", (e) => {
      if (e.target.closest("[data-pv-play]")) {
        return playPreview({ again: true });
      }
      const btn = e.target.closest("[data-act]");
      if (btn) act(btn);
    });
    form.addEventListener("toggle", (e) => {
      const details = e.target;
      if (details.matches?.("details.studio-json") && details.open) details.querySelector("textarea").value = JSON.stringify(state.script.scenes[Number(details.dataset.index)], null, 2);
    }, true);

    $("#check-list").addEventListener("change", (e) => {
      const i = e.target.dataset?.ack;
      if (i == null) return;
      const w = state.warnings[Number(i)];
      if (e.target.checked) state.acks.add(w);
      else state.acks.delete(w);
      renderRender();
    });
    $("#check-list").addEventListener("click", (e) => {
      const i = e.target.closest("[data-goto]")?.dataset.goto;
      if (i == null) return;
      const key = selKeyOf(state.errors[Number(i)].path);
      if (key !== state.sel) selectPart(key);
      const el = fieldFor(state.errors[Number(i)].path);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus?.();
    });

    $("#picker-q").addEventListener("input", () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => search($("#picker-q").value), 300);
    });
    $("#picker-grid").addEventListener("click", (e) => {
      const url = e.target.closest("[data-url]")?.dataset.url;
      if (url) choosePicture(url);
    });
    $("#picker-make")?.addEventListener("click", () => window.LangoStudioAI?.makePicture($("#picker-q").value));
    $("#picker-file").addEventListener("change", (e) => e.target.files[0] && upload(e.target.files[0]));

    window.addEventListener("beforeunload", (e) => {
      if (state.dirty) e.preventDefault();
    });
    window.addEventListener("hashchange", route);
    window.LangoStudioAI?.init({
      api,
      t,
      esc,
      show,
      setError,
      LANGS,
      THEMES,
      prices: { outline: 2, shell: 1, scene: 1, revise: 1, picture: 5 }, // worker/autoclass-tokens.js: AI_PRICES
      balance: () => state.account?.balance ?? 0,
      setBalance(account) {
        if (!account) return;
        state.account = account;
        $("#studio-tokens").textContent = t("studio.tokens", { n: account.balance });
        $("#studio-tokens").hidden = false;
      },
      script: () => state.script,
      // Quiet: put the scene in without moving the teacher's place; refresh() draws it all when the run is over.
      replaceScene(i, scene, { quiet = false } = {}) {
        state.script.scenes[i] = scene;
        if (quiet) return markDirty();
        state.sel = i;
        renderForm();
        markDirty();
        document.querySelector(`[data-scene="${i}"]`)?.scrollIntoView({ block: "nearest" });
      },
      refresh() {
        renderRail();
        renderForm();
        renderCheck();
      },
      choosePicture,
      pickerStatus: (text) => ($("#picker-status").textContent = text),
      addMessages(en, yue, zhTw) {
        Object.assign(EN, en);
        const cn = {};
        for (const [key, value] of Object.entries(zhTw)) cn[key] = [...value].map((c) => S2C[c] || c).join("");
        window.LangoI18n?.addMessagesAll?.({ en, yue, "zh-TW": zhTw, "zh-CN": cn });
        // The page's own labels (data-i18n) were drawn at boot, before these words existed: draw them again.
        window.LangoI18n?.applyDom?.();
      },
    });
    window.LangoI18n?.onChange?.(() => {
      window.LangoI18n?.applyDom?.();
      window.LangoStudioAI?.rerender();
      if (state.id && state.script) {
        renderForm();
        renderCheck();
        renderRender();
      } else renderList();
    });
    loadTokens();
    route();
  }

  boot();
})();
