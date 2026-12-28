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
    ["Self-running class · LangoClass", "自動課堂 · LangoClass", "自動課堂 · LangoClass", "自动课堂 · LangoClass"],
    ["Loading lesson…", "載入緊課堂…", "正在載入課程…", "正在载入课程…"],
    ["Fetching the lesson…", "攞緊堂課出嚟…", "正在取出課程…", "正在取出课程…"],
    ["Getting ready, {pct}%", "準備緊堂課，{pct}%", "正在準備課程，{pct}%", "正在准备课程，{pct}%"],
    ["The lesson is ready!", "堂課準備好喇！", "課程準備好了！", "课程准备好了！"],
    ["This lesson cannot open", "開唔到呢堂課", "無法開啟這堂課", "无法打开这堂课"],
    ["Pick another lesson", "揀第二堂課", "選擇另一堂課", "选择另一堂课"],
    ["Sign in as a teacher to open a classroom for this lesson.", "用老師帳戶登入，就可以為呢堂開課室。", "以老師帳號登入，就可以為這堂課開課室。", "用老师账号登录，就可以为这堂课开课室。"],
    ["Sign in", "登入", "登入", "登录"],
    ["Come back to this page after signing in.", "登入之後，返嚟呢頁就得。", "登入後，請回到這一頁。", "登录后，请回到这一页。"],
    ["Settings", "設定", "設定", "设置"],
    ["Done", "搞掂", "完成", "完成"],
    ["Phones: {look}", "手機：{look}", "手機：{look}", "手机：{look}"],
    ["{n} question", "{n} 條題目", "{n} 道題目", "{n} 道题目"],
    ["{n} questions", "{n} 條題目", "{n} 道題目", "{n} 道题目"],
    ["{n} chat", "{n} 次傾偈", "{n} 次對話", "{n} 次对话"],
    ["{n} chats", "{n} 次傾偈", "{n} 次對話", "{n} 次对话"],
    ["{n} speaking", "{n} 個講嘢練習", "{n} 個口說練習", "{n} 个口说练习"],
    ["{n} spelling race", "{n} 個串字比賽", "{n} 個拼字比賽", "{n} 个拼字比赛"],
    ["{n} spelling races", "{n} 個串字比賽", "{n} 個拼字比賽", "{n} 个拼字比赛"],
    ["{n} poll", "{n} 個投票", "{n} 個投票", "{n} 个投票"],
    ["{n} polls", "{n} 個投票", "{n} 個投票", "{n} 个投票"],
    ["Students' phones", "學生部手機", "學生手機", "学生手机"],
    ["Same as the lesson", "跟堂課", "依課程", "按课程"],
    ["Night sky", "夜空", "夜空", "夜空"],
    ["Light blue", "淺藍", "淺藍", "浅蓝"],
    ["Elderly (big type)", "長者版（大字）", "長者版（大字）", "长者版（大字）"],
    ["Background", "背景", "背景", "背景"],
    ["Background on the big screen", "大螢幕背景", "大螢幕背景", "大屏幕背景"],
    ["Photo blur", "相片模糊度", "相片模糊度", "照片模糊度"],
    ["Class", "班別", "班級", "班级"],
    ["Open room", "開課室", "開啟課室", "打开课室"],
    ["More than one place", "幾個地方一齊上堂", "多個地點一起上課", "多个地点一起上课"],
    ["Group code", "組別代碼", "群組代碼", "群组代码"],
    [
      "Leave it empty: places on the same lesson and day link up by themselves.",
      "留空就得：同日上同一課嘅地方會自動連埋一齊。",
      "可以留空：同一天上同一課的地點會自動連線。",
      "可以留空：同一天上同一课的地点会自动连线。",
    ],
    ["Type the same group code at each place, and the lesson plays together.", "每個地方打同一個組別代碼，堂課就會一齊播。", "在每個地點輸入相同的群組代碼，課程就會一起播放。", "在每个地点输入相同的群组代码，课程就会一起播放。"],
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
    ["📱 At the end, get your class report on WhatsApp", "📱 堂尾可以用 WhatsApp 收學習報告", "📱 下課時可以用 WhatsApp 收學習報告", "📱 下课时可以用 WhatsApp 收学习报告"],
    ["📱 Look at your phone: type your WhatsApp number to get today's report", "📱 睇下你部手機：入 WhatsApp 號碼，就收到今堂嘅學習報告", "📱 看看你的手機：輸入 WhatsApp 號碼，就能收到這堂課的學習報告", "📱 看看你的手机：输入 WhatsApp 号码，就能收到这堂课的学习报告"],
    ["Countdown starts", "開始倒數", "開始倒數", "开始倒数"],
    ["Getting ready…", "準備緊", "準備中", "准备中"],
    ["Students in", "已入場同學", "已入場同學", "已入场同学"],
    ["Number of students in", "已入場人數", "已入場人數", "已入场人数"],
    ["Waiting for students…", "等緊同學入場……", "等待同學入場……", "等待同学入场……"],
    ["Coming up today", "今日預告", "今日預告", "今日预告"],
    ["Show the QR code large", "放大二維碼", "放大二維碼", "放大二维码"],
    ["Close", "閂返", "關閉", "关闭"],
    ["{name} joined", "{name} 加入咗", "{name} 加入了", "{name} 加入了"],
    ["{name} and {n} more joined", "{name} 同另外 {n} 個加入咗", "{name} 和另外 {n} 人加入了", "{name} 和另外 {n} 人加入了"],
    ["Start now", "即刻開始", "立即開始", "立即开始"],
    ["Online", "上線", "上線", "在线"],
    ["This class is still open (room {code}). Carry on with it?", "呢堂仲開緊（房號 {code}）。要接返嗎？", "這堂課還開著（房號 {code}）。要接著上嗎？", "这堂课还开着（房号 {code}）。要接着上吗？"],
    ["Carry on with this class", "接返呢堂", "接著上這堂", "接着上这堂"],
    ["Open a new room", "開新課室", "開新課室", "开新课室"],
    ["That room has closed. Please open a new one.", "呢個課室已經冇咗，請開過個新嘅。", "這個課室已經關閉，請開新課室。", "这个课室已经关闭，请开新课室。"],

    // ---- Setup messages ----
    ["Request failed ({status}).", "請求失敗（{status}）。", "請求失敗（{status}）。", "请求失败（{status}）。"],
    ["Could not connect to the class server.", "連唔到課堂伺服器。", "無法連線到課堂伺服器。", "无法连接到课堂服务器。"],
    ["nobody yet", "暫時未有人", "目前還沒有人", "目前还没有人"],
    ['No lesson "{id}".', "搵唔到課堂「{id}」。", "找不到課程「{id}」。", "找不到课程“{id}”。"],
    ["Could not load classes: {error}", "載入唔到班別：{error}", "無法載入班級：{error}", "无法载入班级：{error}"],
    ["This account has no classes.", "呢個帳戶冇班別。", "這個帳號沒有班級。", "这个账号没有班级。"],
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
    ["Linked {n} places (group {code})", "已連 {n} 個地方（組 {code}）", "已連線 {n} 個地點（組 {code}）", "已连线 {n} 个地点（组 {code}）"],
    ["Not linked to other places", "未連到其他地方", "未連線到其他地點", "未连线到其他地点"],
    ["Play in step", "同步播放", "同步播放", "同步播放"],
    ["To play in step, type the same four-digit group code at every place.", "要同步播放，請喺每個地方輸入同一個 4 位組號。", "要同步播放，請在每個地點輸入同一個 4 位群組代碼。", "要同步播放，请在每个地点输入同一个 4 位群组代码。"],
    ["The class starts when the main place starts it.", "主控地方撳開始，就會一齊開始。", "主控地點按下開始後，便會一起開始。", "主控地点按下开始后，便会一起开始。"],
    ["Join the class", "加入課堂", "加入課堂", "加入课堂"],
    ["Start everywhere", "全部一齊開始", "全部一起開始", "全部一起开始"],
    ["Waiting for the main place…", "等緊主控地方開始…", "正在等主控地點開始…", "正在等主控地点开始…"],
    ["Starting together", "一齊開始", "一起開始", "一起开始"],
    ["Waiting for the other places… {ready} of {n} ready", "等緊其他地方… {n} 個有 {ready} 個準備好", "正在等其他地點… {n} 個中 {ready} 個已準備好", "正在等其他地点… {n} 个中 {ready} 个已准备好"],
    ["In step: {ready} of {n} places ready (group {code})", "同步播放：{n} 個地方有 {ready} 個準備好（組 {code}）", "同步播放：{n} 個地點中 {ready} 個已準備好（群組 {code}）", "同步播放：{n} 个地点中 {ready} 个已准备好（群组 {code}）"],
  ];

  // Japanese, keyed by the English: for lessons that Japanese speakers run (PAGE_LOCALE below).
  const JA = {
    "Self-running class · LangoClass": "自動で進む授業 · LangoClass",
    "Loading lesson…": "授業を読み込んでいます…",
    "Fetching the lesson…": "授業を取り出しています…",
    "Getting ready, {pct}%": "授業を準備中です。{pct}%",
    "The lesson is ready!": "授業の準備ができました！",
    "This lesson cannot open": "この授業を開けません",
    "Pick another lesson": "ほかの授業を選ぶ",
    "Sign in as a teacher to open a classroom for this lesson.": "先生のアカウントでログインすると、この授業の教室を開けます。",
    "Sign in": "ログイン",
    "Come back to this page after signing in.": "ログインしたら、このページに戻ってください。",
    "Settings": "設定",
    "Done": "完了",
    "Phones: {look}": "スマホ：{look}",
    "{n} question": "クイズ {n} 問",
    "{n} questions": "クイズ {n} 問",
    "{n} chat": "おしゃべり {n} 回",
    "{n} chats": "おしゃべり {n} 回",
    "{n} speaking": "話す練習 {n} 回",
    "{n} spelling race": "スペル競争 {n} 回",
    "{n} spelling races": "スペル競争 {n} 回",
    "{n} poll": "投票 {n} 回",
    "{n} polls": "投票 {n} 回",
    "Students' phones": "参加者のスマホ",
    "Same as the lesson": "授業に合わせる",
    "Night sky": "夜空",
    "Light blue": "水色",
    "Elderly (big type)": "シニア向け（大きな文字）",
    "Background": "背景",
    "Background on the big screen": "大きな画面の背景",
    "Photo blur": "写真のぼかし",
    "Class": "クラス",
    "Open room": "教室を開く",
    "More than one place": "いくつかの場所でいっしょに",
    "Group code": "グループコード",
    "Leave it empty: places on the same lesson and day link up by themselves.": "空欄のままで大丈夫です。同じ日に同じ授業をする場所が自動でつながります。",
    "Type the same group code at each place, and the lesson plays together.": "どの場所でも同じグループコードを入れると、授業がいっしょに進みます。",
    "Auto": "自動",
    "Off": "オフ",
    "Join QR code": "参加用 QR コード",
    "Students join at": "参加はこちら",
    "Room code": "部屋の番号",
    "joined:": "参加中：",
    "Start class": "授業を始める",
    "🎵 Music": "🎵 音楽",
    "🔇 Music off": "🔇 音楽オフ",
    "Try again": "もう一度",
    "Waiting room": "待合室",
    "Scan with your phone to join": "スマホで読み取って参加",
    "📱 At the end, get your class report on WhatsApp": "📱 授業のあと、WhatsApp でレポートを受け取れます",
    "📱 Look at your phone: type your WhatsApp number to get today's report": "📱 スマホを見てね：WhatsApp の番号を入れると今日のレポートが届きます",
    "Countdown starts": "カウントダウン",
    "Getting ready…": "準備中…",
    "Students in": "参加している人",
    "Number of students in": "参加人数",
    "Waiting for students…": "参加者を待っています……",
    "Coming up today": "今日の予告",
    "Show the QR code large": "QR コードを大きく表示",
    "Close": "閉じる",
    "{name} joined": "{name} さんが参加しました",
    "{name} and {n} more joined": "{name} さんとほか {n} 人が参加しました",
    "Start now": "今すぐ始める",
    "Online": "オンライン",
    "This class is still open (room {code}). Carry on with it?": "この授業はまだ開いています（部屋 {code}）。続けますか？",
    "Carry on with this class": "この授業を続ける",
    "Open a new room": "新しい教室を開く",
    "That room has closed. Please open a new one.": "その教室は閉じました。新しい教室を開いてください。",
    "Request failed ({status}).": "うまくいきませんでした（{status}）。",
    "Could not connect to the class server.": "授業のサーバーにつながりませんでした。",
    "nobody yet": "まだだれもいません",
    "No lesson \"{id}\".": "授業「{id}」が見つかりません。",
    "Could not load classes: {error}": "クラスを読み込めませんでした：{error}",
    "This account has no classes.": "このアカウントにはクラスがありません。",
    "Could not load the lesson video ({code}).": "授業の動画を読み込めませんでした（{code}）。",
    "Watch the big screen": "大きな画面を見てね",
    "PIN {code}": "部屋の番号 {code}",
    "Light blue (default)": "水色（標準）",
    "Cream": "クリーム",
    "Mint": "ミント",
    "Rose": "ローズ",
    "Lavender": "ラベンダー",
    "Sunny yellow": "ひまわりイエロー",
    "Photo: classroom (blurred)": "写真：教室（ぼかし）",
    "Photo: meadow and sky (blurred)": "写真：草原と空（ぼかし）",
    "Your own photo…": "自分の写真…",
    "Pause": "一時停止",
    "Play": "再生",
    "Skip question": "この問題をスキップ",
    "Skip poll": "投票をスキップ",
    "Skip spelling": "スペルをスキップ",
    "Skip speaking": "話す練習をスキップ",
    "Skip answer": "答えをスキップ",
    "Skip results": "結果をスキップ",
    "Skip": "スキップ",
    "Continue": "続ける",
    "End class": "授業を終わる",
    "End this class for everyone?": "みんなの授業を終わりにしますか？",
    "Class complete!": "授業おわり！",
    "Replay": "もう一度見る",
    "Get ready…": "準備して…",
    "{n} of {total} answered": "{total} 人中 {n} 人が答えました",
    "Everyone answered! {n} of {total} 🎉": "全員答えました！{n} / {total} 🎉",
    "Could not send the question ({error}). Carrying on.": "問題を送れませんでした（{error}）。授業を続けます。",
    "Could not send the poll ({error}). Carrying on.": "投票を送れませんでした（{error}）。授業を続けます。",
    "Could not send the race ({error}). Carrying on.": "競争を送れませんでした（{error}）。授業を続けます。",
    "Could not send the machine ({error}). Carrying on.": "この練習を送れませんでした（{error}）。授業を続けます。",
    "Could not send it to the phones ({error}). Carrying on.": "スマホに送れませんでした（{error}）。授業を続けます。",
    "Class vote · no wrong answer": "みんなで投票 · まちがいはありません",
    "Poll results": "投票の結果",
    "Vote on your phone": "スマホで投票してね",
    "{n} of {total} voted": "{total} 人中 {n} 人が投票しました",
    "Sharing the results…": "トミーおじさんが結果を話しています…",
    "No votes this time!": "今回は投票がありませんでした！",
    "💬 Thank you for voting!": "💬 投票ありがとう！",
    "No votes this time — jump in on the next one!": "今回は投票がありませんでした。次はいっしょに投票しよう！",
    "Spelling race": "スペル競争",
    "Spelled them all": "全部つづれた",
    "Spelled some": "いくつかつづれた",
    "None yet": "まだ",
    "Time's up!": "時間です！",
    "Spell on your phone · {n} words spelled": "スマホでつづろう · {n} 語つづれました",
    " · {n} spelled them all": " · {n} 人が全部つづれました",
    "{done} of {total} spelled them all": "{total} 人中 {done} 人が全部つづれました",
    "Follow the steps on your phone · step {n} of {total}": "スマホの手順どおりに · {n} / {total} ステップ",
    " · {n} finished": " · {n} 人が完了",
    "{done} of {total} finished": "{total} 人中 {done} 人が完了",
    "Answer on your phone": "スマホで答えてね",
    "Say it on your phone": "スマホに向かって言ってね",
    "{name}'s turn": "{name} さんの番",
    "A student": "参加者",
    "Student": "参加者",
    "Thank you! Marking the answers…": "ありがとう！トミーおじさんがみんなの答えを見ています…",
    "Thank you for speaking!": "声を出してくれてありがとう！",
    "{name} had a go": "{name} さんが言いました",
    "{name} is done. Listening…": "{name} さんが言い終わりました。聞いています…",
    "{n} of {total} had a go": "{total} 人中 {n} 人が言いました",
    "Great": "すばらしい",
    "Almost": "おしい",
    "Good try": "よくがんばった",
    "Got it": "正解",
    "Partly": "一部正解",
    "Not yet": "まだ",
    "Speaking results": "話す練習の結果",
    "{n} / {total} had a go": "{n} / {total} 人が言いました",
    "🌟 Great speaking": "🌟 上手に言えた人",
    "🏆 Top spellers": "🏆 スペル名人",
    "No answer": "答えなし",
    "Hardest word: ": "いちばん難しかった単語：",
    "Share": "話そう",
    "Warm-up": "ウォーミングアップ",
    "{name} has a question": "{name} さんから質問です",
    "{n} students have questions": "{n} 人から質問があります",
    "1 student doesn't get this part": "1 人がここがわかりません",
    "{n} students don't get this part": "{n} 人がここがわかりません",
    "{name} asks": "{name} さんの質問",
    "A question": "質問",
    "Linked: {n} places{title} · group {code}": "{n} か所とつながっています{title} · グループ {code}",
    "Not linked: {error}": "つながっていません：{error}",
    "Could not link.": "つなげませんでした。",
    "Linked {n} places (group {code})": "{n} か所とつながっています（グループ {code}）",
    "Not linked to other places": "ほかの場所とはつながっていません",
    "Play in step": "いっしょに進める",
    "To play in step, type the same four-digit group code at every place.": "同時に進めるには、全部の場所で同じ4けたのグループ番号を入れてください。",
    "The class starts when the main place starts it.": "メインの場所が始めると、いっしょに始まります。",
    "Join the class": "授業に入る",
    "Start everywhere": "全部の場所で始める",
    "Waiting for the main place…": "メインの場所を待っています…",
    "Starting together": "いっしょに始めます",
    "Waiting for the other places… {ready} of {n} ready": "ほかの場所を待っています… {n} か所中 {ready} か所が準備完了",
    "In step: {ready} of {n} places ready (group {code})": "同時進行：{n} か所中 {ready} か所が準備完了（グループ {code}）"
  };

  const COLUMN = { yue: 1, "zh-TW": 2, "zh-CN": 3 };
  const TABLES = { yue: {}, "zh-TW": {}, "zh-CN": {}, ja: JA };
  for (const row of ROWS) for (const code of Object.keys(COLUMN)) TABLES[code][row[0]] = row[COLUMN[code]];

  // Lessons whose big screen is always in one language, whoever runs it: the Japanese–English
  // Christmas lesson is run by Japanese speakers, and Little Gita is an English class (both open without a
  // login, so there are no prefs).
  const PAGE_LOCALE = { "ielts-adults-01": "en", "christmas-japanese-english": "ja", "little-gita-1-courage-to-try": "en" };
  function pageLocale() {
    try {
      return PAGE_LOCALE[new URLSearchParams(global.location?.search || "").get("lesson") || ""] || "";
    } catch {
      return "";
    }
  }

  function storedUiLocale() {
    const forced = pageLocale();
    if (forced) return forced;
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
  const locale = pageLocale() || (i18n?.normalizeLocale ? i18n.normalizeLocale(storedUiLocale()) : "yue");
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
