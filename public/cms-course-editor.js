// The look of the CMS course editor (docs/cms-polish-plan.md, batch 3): the course drawn as the road
// the class walks on the host's big screen, one section open under it, the exercise rows with their
// pictures, and the question before leaving with unsaved changes.
// The data stays in cms.js: every section keeps its card in #cms-section-list (cms.js reads the
// fields back from there), and only the picked one shows.
(function () {
  const MESSAGES = {
    en: {
      "cms.editor.path": "Course map",
      "cms.editor.pathHint": "This is the road your class walks. Pick a section to edit it, or drag it to a new place.",
      "cms.editor.stop": "Section {n}: {title}. {count}.",
      "cms.editor.addWays": "How do you want to add it?",
      "cms.editor.addBlank": "Add an empty section",
      "cms.editor.position": "Place",
      "cms.editor.moved": "Moved to place {n}.",
      "cms.editor.questions": "Edit questions",
      "cms.editor.firstQuestion": "Add questions",
      "cms.editor.noQuestions": "This section has no questions yet.",
      "cms.editor.moreQuestions": "{n} more",
      "cms.editor.openQuestion": "Edit {title}",
      "cms.editor.inside": "{n} questions",
      "cms.editor.insideOne": "1 question",
      "cms.editor.slidesInside": "{n} slides",
      "cms.editor.has": "Added",
      "cms.editor.hasNot": "None",
      "cms.editor.more": "More settings",
      "cms.editor.moreEmpty": "Level, time, objectives, notes and dates",
      "cms.editor.objectives": "{n} objectives",
      "cms.editor.notes": "notes",
      "cms.editor.askLango": "Ask Lango to change it",
      "cms.editor.seconds": "{n} sec",
      "cms.editor.minutes": "{n} min",
      "cms.editor.hours": "{h} hr {n} min",
      "cms.editor.leaveTitle": "Leave without saving?",
      "cms.editor.leaveBody": "Your latest changes to this course are not saved yet.",
      "cms.editor.leaveYes": "Leave without saving",
      "cms.editor.leaveNo": "Stay",
      "cms.editor.needName": "Give the course a name before saving.",
      "cms.editor.savedDetails": "Saved.",
      "cms.editor.savedSections": "Sections saved.",
      "cms.editor.savedQuestions": "Questions saved.",
      "cms.editor.deleteTitle": "Delete this course?",
      "cms.editor.deleteBody": "“{name}” will be deleted. This cannot be undone.",
      "cms.editor.unshareTitle": "Stop sharing this course?",
      "cms.editor.unshareBody": "Other teachers will no longer see it in Community.",
      "cms.editor.shared": "Shared to Community.",
      "cms.editor.unshared": "Removed from Community.",
      "cms.form.question": "Question",
      "cms.form.questionN": "Question {n}",
      "cms.form.removeQuestion": "Remove question",
      "cms.form.addQuestion": "+ Add question",
      "cms.form.correct": "Correct",
      "cms.form.option": "Answer",
      "cms.form.optionN": "Answer {n}",
      "cms.form.markCorrect": "Answer {n} is correct",
      "cms.form.removeOption": "Remove answer",
      "cms.form.addOption": "+ Add answer",
      "cms.form.time": "Time (seconds)",
      "cms.form.topic": "Question",
      "cms.form.topicPlaceholder": "What should students talk about?",
      "cms.form.answer": "Correct answer",
      "cms.form.answerPlaceholder": "What a good answer says, for AI marking",
      "cms.form.speechLanguage": "Language students speak",
      "cms.form.speechDefault": "Automatic",
      "cms.form.answerTime": "Answer time (seconds)",
      "cms.form.buzzHint": "Each question needs a correct answer. AI marks each student against it.",
      "cms.form.openHint": "The whole class answers at the same time. Each question needs a correct answer. AI marks each student against it.",
      "cms.form.image": "Picture (optional)",
      "cms.form.imageNone": "No picture yet",
      "cms.form.imageNoneHint": "Upload one, or let AI draw it",
      "cms.form.imageUpload": "Upload picture",
      "cms.form.imageAi": "Draw with AI",
      "cms.form.imageMaking": "Drawing…",
      "cms.form.imageUploading": "Uploading…",
      "cms.form.imageView": "Look at the picture",
      "cms.form.imageRemove": "Remove picture",
      "cms.form.imageFailed": "The picture did not load. Try again later, or choose another one.",
      "cms.form.imageMade": "Picture ready.",
      "cms.form.imageUploaded": "Picture uploaded.",
      "cms.form.imageAsk": "Describe the picture in a few words:",
      "cms.form.imageNeedText": "Write the question first, or describe the picture.",
      "cms.form.preview": "Preview",
      "cms.form.videoUrl": "Video link",
      "cms.form.videoMake": "Make a video with AI",
      "cms.form.videoScript": "Paste the script here…",
      "cms.form.videoMakeButton": "Make video",
      "cms.form.videoMakeHint": "It takes a few minutes. The link is filled in when the video is ready.",
      "cms.form.lectureHint": "This is a lecture, so it plays live in class. Captions are not used.",
      "cms.form.captions": "Captions",
      "cms.form.captionUrl": "Caption link (WebVTT)",
      "cms.form.captionLanguage": "Caption language",
      "cms.form.captionUpload": "Upload captions (.vtt)",
      "cms.form.captionMake": "Make captions",
      "cms.form.captionTranslate": "Translate captions",
      "cms.form.captionEmpty": "Upload a .vtt file, make captions from the sound, or translate the ones you have.",
      "cms.form.captionEdit": "Check and edit captions",
      "cms.form.captionReload": "Reload",
      "cms.form.captionSave": "Save captions",
    },
    "zh-TW": {
      "cms.editor.path": "課程路線圖",
      "cms.editor.pathHint": "這就是上課時看到的路。點單元來編輯，拖曳可以改次序。",
      "cms.editor.stop": "單元 {n}：{title}，{count}",
      "cms.editor.addWays": "想怎麼加？",
      "cms.editor.addBlank": "加一個空白單元",
      "cms.editor.position": "次序",
      "cms.editor.moved": "已移到第 {n} 個。",
      "cms.editor.questions": "編輯題目",
      "cms.editor.firstQuestion": "加入題目",
      "cms.editor.noQuestions": "這個單元還沒有題目。",
      "cms.editor.moreQuestions": "還有 {n} 個",
      "cms.editor.openQuestion": "編輯「{title}」",
      "cms.editor.inside": "共 {n} 題",
      "cms.editor.insideOne": "共 1 題",
      "cms.editor.slidesInside": "共 {n} 頁",
      "cms.editor.has": "已加入",
      "cms.editor.hasNot": "尚未加入",
      "cms.editor.more": "更多設定",
      "cms.editor.moreEmpty": "年級、時間、學習目標、備註和日期",
      "cms.editor.objectives": "{n} 個目標",
      "cms.editor.notes": "有備註",
      "cms.editor.askLango": "請 Lango 幫忙改",
      "cms.editor.seconds": "{n} 秒",
      "cms.editor.minutes": "{n} 分鐘",
      "cms.editor.hours": "{h} 小時 {n} 分鐘",
      "cms.editor.leaveTitle": "還沒儲存，要離開嗎？",
      "cms.editor.leaveBody": "這個課程剛剛的變更還沒儲存。",
      "cms.editor.leaveYes": "不儲存，離開",
      "cms.editor.leaveNo": "留在這裡",
      "cms.editor.needName": "請先為課程命名再儲存。",
      "cms.editor.savedDetails": "已儲存。",
      "cms.editor.savedSections": "單元已儲存。",
      "cms.editor.savedQuestions": "題目已儲存。",
      "cms.editor.deleteTitle": "要刪除這個課程嗎？",
      "cms.editor.deleteBody": "「{name}」會被刪除，而且無法還原。",
      "cms.editor.unshareTitle": "要取消分享這個課程嗎？",
      "cms.editor.unshareBody": "其他老師在社群裡將看不到它。",
      "cms.editor.shared": "已分享到社群。",
      "cms.editor.unshared": "已從社群移除。",
      "cms.form.question": "題目",
      "cms.form.questionN": "第 {n} 題",
      "cms.form.removeQuestion": "移除這一題",
      "cms.form.addQuestion": "+ 加一題",
      "cms.form.correct": "正確",
      "cms.form.option": "答案",
      "cms.form.optionN": "答案 {n}",
      "cms.form.markCorrect": "答案 {n} 是正確的",
      "cms.form.removeOption": "移除答案",
      "cms.form.addOption": "+ 加一個答案",
      "cms.form.time": "時間（秒）",
      "cms.form.topic": "題目",
      "cms.form.topicPlaceholder": "想請學生說什麼？",
      "cms.form.answer": "正確答案",
      "cms.form.answerPlaceholder": "好的答案會說到什麼，AI 會照著評分",
      "cms.form.speechLanguage": "學生說哪種語言",
      "cms.form.speechDefault": "自動",
      "cms.form.answerTime": "作答時間（秒）",
      "cms.form.buzzHint": "每題都要有正確答案，AI 會照著評分。",
      "cms.form.openHint": "全班同時作答。每題都要有正確答案，AI 會照著評分。",
      "cms.form.image": "圖片（選填）",
      "cms.form.imageNone": "還沒有圖片",
      "cms.form.imageNoneHint": "上傳一張，或請 AI 畫",
      "cms.form.imageUpload": "上傳圖片",
      "cms.form.imageAi": "用 AI 畫",
      "cms.form.imageMaking": "正在畫…",
      "cms.form.imageUploading": "上傳中…",
      "cms.form.imageView": "放大看圖片",
      "cms.form.imageRemove": "移除圖片",
      "cms.form.imageFailed": "圖片載入失敗。請稍後再試，或換一張。",
      "cms.form.imageMade": "圖片完成了。",
      "cms.form.imageUploaded": "圖片已上傳。",
      "cms.form.imageAsk": "用幾個字說明想要的圖片：",
      "cms.form.imageNeedText": "請先輸入題目，或說明想要的圖片。",
      "cms.form.preview": "預覽",
      "cms.form.videoUrl": "影片連結",
      "cms.form.videoMake": "用 AI 做影片",
      "cms.form.videoScript": "把講稿貼在這裡…",
      "cms.form.videoMakeButton": "開始做影片",
      "cms.form.videoMakeHint": "需要幾分鐘。做好後會自動填入連結。",
      "cms.form.lectureHint": "這是講課，上課時即時播放，不使用字幕。",
      "cms.form.captions": "字幕",
      "cms.form.captionUrl": "字幕連結（WebVTT）",
      "cms.form.captionLanguage": "字幕語言",
      "cms.form.captionUpload": "上傳字幕（.vtt）",
      "cms.form.captionMake": "自動做字幕",
      "cms.form.captionTranslate": "翻譯字幕",
      "cms.form.captionEmpty": "可以上傳 .vtt 檔、從聲音做字幕，或翻譯現有的字幕。",
      "cms.form.captionEdit": "檢查和編輯字幕",
      "cms.form.captionReload": "重新載入",
      "cms.form.captionSave": "儲存字幕",
    },
    yue: {
      // The slides form (i18n-wizard.js has Traditional Chinese only).
      "wiz.slides.title": "呢頁嘅標題",
      "wiz.slides.bullets": "重點（一行一個）",
      "wiz.slides.bulletsPlaceholder": "一行寫一個重點",
      "wiz.slides.picture": "圖片（可以唔加）",
      "wiz.slides.notes": "想講嘅嘢（可以唔寫）",
      "wiz.slides.notesPlaceholder": "俾自己嘅簡短提示。開咗配音嘅話，亦會讀呢段字。",
      "wiz.slides.add": "+ 加一頁",
      "wiz.slides.remove": "移除呢頁",
      "wiz.slides.moveUp": "將呢頁上移",
      "wiz.slides.moveDown": "將呢頁下移",
      "wiz.slides.hint": "每頁要有標題或者最少一個重點。同學會喺老師個大螢幕睇到。",
      "wiz.slides.voice.toggle": "讀出簡報",
      "wiz.slides.voice.make": "整配音",
      "wiz.slides.voice.making": "整緊配音…可能要一分鐘。",
      "wiz.slides.voice.done": "{slides}嘅配音搞掂喇。",
      "wiz.slides.voice.upToDate": "每頁都已經有配音。",
      "wiz.slides.voice.help": "配音會讀每頁嘅提示；冇提示就讀標題同重點。改咗某頁之後，要再整一次配音。",
      "wiz.slides.voice.noText": "請先喺簡報度加啲字。",
      "wiz.slides.previewClose": "閂咗預覽",
      "wiz.slides.previewHint": "老師個大螢幕就係咁樣。可以用鍵盤箭嘴或者掣揭頁。",
      "wiz.slides.previewEmpty": "請先加一頁，先可以預覽。",
      "cms.editor.path": "課程路線圖",
      "cms.editor.pathHint": "呢條就係上堂見到嗰條路。㩒單元嚟改，拖動就可以改次序。",
      "cms.editor.stop": "單元 {n}：{title}，{count}",
      "cms.editor.addWays": "想點樣加？",
      "cms.editor.addBlank": "加個空白單元",
      "cms.editor.position": "次序",
      "cms.editor.moved": "已經搬去第 {n} 個。",
      "cms.editor.questions": "改題目",
      "cms.editor.firstQuestion": "加題目",
      "cms.editor.noQuestions": "呢個單元未有題目。",
      "cms.editor.moreQuestions": "仲有 {n} 條",
      "cms.editor.openQuestion": "改「{title}」",
      "cms.editor.inside": "入面有 {n} 題",
      "cms.editor.insideOne": "入面有 1 題",
      "cms.editor.slidesInside": "入面有 {n} 頁",
      "cms.editor.has": "有",
      "cms.editor.hasNot": "未有",
      "cms.editor.more": "更多設定",
      "cms.editor.moreEmpty": "年級、時間、學習目標、備註同日期",
      "cms.editor.objectives": "{n} 個目標",
      "cms.editor.notes": "有備註",
      "cms.editor.askLango": "叫 Lango 幫手改",
      "cms.editor.seconds": "{n} 秒",
      "cms.editor.minutes": "{n} 分鐘",
      "cms.editor.hours": "{h} 個鐘 {n} 分鐘",
      "cms.editor.leaveTitle": "未儲存就走？",
      "cms.editor.leaveBody": "你啱啱喺呢個課程改嘅嘢仲未儲存。",
      "cms.editor.leaveYes": "唔儲存，走",
      "cms.editor.leaveNo": "留喺度",
      "cms.editor.needName": "俾課程改個名先，再儲存。",
      "cms.editor.savedDetails": "儲存咗。",
      "cms.editor.savedSections": "單元儲存咗。",
      "cms.editor.savedQuestions": "題目儲存咗。",
      "cms.editor.deleteTitle": "要刪除呢個課程？",
      "cms.editor.deleteBody": "「{name}」會被刪除，而且還原唔到。",
      "cms.editor.unshareTitle": "唔再分享呢個課程？",
      "cms.editor.unshareBody": "其他老師喺社群會見唔到佢。",
      "cms.editor.shared": "已經分享去社群。",
      "cms.editor.unshared": "已經喺社群移除。",
      "cms.form.question": "題目",
      "cms.form.questionN": "第 {n} 題",
      "cms.form.removeQuestion": "移除呢題",
      "cms.form.addQuestion": "+ 加一題",
      "cms.form.correct": "正確",
      "cms.form.option": "答案",
      "cms.form.optionN": "答案 {n}",
      "cms.form.markCorrect": "答案 {n} 係正確",
      "cms.form.removeOption": "移除答案",
      "cms.form.addOption": "+ 加個答案",
      "cms.form.time": "時間（秒）",
      "cms.form.topic": "題目",
      "cms.form.topicPlaceholder": "想學生講啲咩？",
      "cms.form.answer": "正確答案",
      "cms.form.answerPlaceholder": "好嘅答案會講到啲咩，AI 會跟住評分",
      "cms.form.speechLanguage": "學生講咩語言",
      "cms.form.speechDefault": "自動",
      "cms.form.answerTime": "作答時間（秒）",
      "cms.form.buzzHint": "每題都要有正確答案，AI 會跟住評分。",
      "cms.form.openHint": "全班一齊答。每題都要有正確答案，AI 會跟住評分。",
      "cms.form.image": "圖片（可以唔加）",
      "cms.form.imageNone": "未有圖片",
      "cms.form.imageNoneHint": "上傳一張，或者叫 AI 畫",
      "cms.form.imageUpload": "上傳圖片",
      "cms.form.imageAi": "用 AI 畫",
      "cms.form.imageMaking": "畫緊…",
      "cms.form.imageUploading": "上傳緊…",
      "cms.form.imageView": "放大睇圖片",
      "cms.form.imageRemove": "移除圖片",
      "cms.form.imageFailed": "圖片載入唔到。遲啲再試，或者換過一張。",
      "cms.form.imageMade": "圖片畫好咗。",
      "cms.form.imageUploaded": "圖片上傳咗。",
      "cms.form.imageAsk": "用幾個字講吓想要咩圖片：",
      "cms.form.imageNeedText": "打咗題目先，或者講吓想要咩圖片。",
      "cms.form.preview": "預覽",
      "cms.form.videoUrl": "影片連結",
      "cms.form.videoMake": "用 AI 整影片",
      "cms.form.videoScript": "喺度貼上講稿…",
      "cms.form.videoMakeButton": "開始整影片",
      "cms.form.videoMakeHint": "要等幾分鐘。整好會自動填返條連結。",
      "cms.form.lectureHint": "呢段係講課，上堂會即時播，唔使字幕。",
      "cms.form.captions": "字幕",
      "cms.form.captionUrl": "字幕連結（WebVTT）",
      "cms.form.captionLanguage": "字幕語言",
      "cms.form.captionUpload": "上傳字幕（.vtt）",
      "cms.form.captionMake": "自動整字幕",
      "cms.form.captionTranslate": "翻譯字幕",
      "cms.form.captionEmpty": "可以上傳 .vtt 檔、由聲音整字幕，或者翻譯現有嘅字幕。",
      "cms.form.captionEdit": "睇吓同改字幕",
      "cms.form.captionReload": "重新載入",
      "cms.form.captionSave": "儲存字幕",
    },
    "zh-CN": {
      "cms.editor.path": "课程路线图",
      "cms.editor.pathHint": "这就是上课时看到的路。点单元来编辑，拖动可以改顺序。",
      "cms.editor.stop": "单元 {n}：{title}，{count}",
      "cms.editor.addWays": "想怎么加？",
      "cms.editor.addBlank": "加一个空白单元",
      "cms.editor.position": "顺序",
      "cms.editor.moved": "已移到第 {n} 个。",
      "cms.editor.questions": "编辑题目",
      "cms.editor.firstQuestion": "添加题目",
      "cms.editor.noQuestions": "这个单元还没有题目。",
      "cms.editor.moreQuestions": "还有 {n} 个",
      "cms.editor.openQuestion": "编辑“{title}”",
      "cms.editor.inside": "共 {n} 题",
      "cms.editor.insideOne": "共 1 题",
      "cms.editor.slidesInside": "共 {n} 页",
      "cms.editor.has": "已添加",
      "cms.editor.hasNot": "尚未添加",
      "cms.editor.more": "更多设置",
      "cms.editor.moreEmpty": "年级、时间、学习目标、备注和日期",
      "cms.editor.objectives": "{n} 个目标",
      "cms.editor.notes": "有备注",
      "cms.editor.askLango": "请 Lango 帮忙改",
      "cms.editor.seconds": "{n} 秒",
      "cms.editor.minutes": "{n} 分钟",
      "cms.editor.hours": "{h} 小时 {n} 分钟",
      "cms.editor.leaveTitle": "还没保存，要离开吗？",
      "cms.editor.leaveBody": "这个课程刚才的更改还没保存。",
      "cms.editor.leaveYes": "不保存，离开",
      "cms.editor.leaveNo": "留在这里",
      "cms.editor.needName": "请先给课程起个名字再保存。",
      "cms.editor.savedDetails": "已保存。",
      "cms.editor.savedSections": "单元已保存。",
      "cms.editor.savedQuestions": "题目已保存。",
      "cms.editor.deleteTitle": "要删除这个课程吗？",
      "cms.editor.deleteBody": "“{name}”会被删除，而且无法恢复。",
      "cms.editor.unshareTitle": "要取消分享这个课程吗？",
      "cms.editor.unshareBody": "其他老师在社区里将看不到它。",
      "cms.editor.shared": "已分享到社区。",
      "cms.editor.unshared": "已从社区移除。",
      "cms.form.question": "题目",
      "cms.form.questionN": "第 {n} 题",
      "cms.form.removeQuestion": "移除这一题",
      "cms.form.addQuestion": "+ 加一题",
      "cms.form.correct": "正确",
      "cms.form.option": "答案",
      "cms.form.optionN": "答案 {n}",
      "cms.form.markCorrect": "答案 {n} 是正确的",
      "cms.form.removeOption": "移除答案",
      "cms.form.addOption": "+ 加一个答案",
      "cms.form.time": "时间（秒）",
      "cms.form.topic": "题目",
      "cms.form.topicPlaceholder": "想请学生说什么？",
      "cms.form.answer": "正确答案",
      "cms.form.answerPlaceholder": "好的答案会说到什么，AI 会照着评分",
      "cms.form.speechLanguage": "学生说哪种语言",
      "cms.form.speechDefault": "自动",
      "cms.form.answerTime": "作答时间（秒）",
      "cms.form.buzzHint": "每题都要有正确答案，AI 会照着评分。",
      "cms.form.openHint": "全班同时作答。每题都要有正确答案，AI 会照着评分。",
      "cms.form.image": "图片（选填）",
      "cms.form.imageNone": "还没有图片",
      "cms.form.imageNoneHint": "上传一张，或请 AI 画",
      "cms.form.imageUpload": "上传图片",
      "cms.form.imageAi": "用 AI 画",
      "cms.form.imageMaking": "正在画…",
      "cms.form.imageUploading": "上传中…",
      "cms.form.imageView": "放大看图片",
      "cms.form.imageRemove": "移除图片",
      "cms.form.imageFailed": "图片加载失败。请稍后再试，或换一张。",
      "cms.form.imageMade": "图片画好了。",
      "cms.form.imageUploaded": "图片已上传。",
      "cms.form.imageAsk": "用几个字说明想要的图片：",
      "cms.form.imageNeedText": "请先输入题目，或说明想要的图片。",
      "cms.form.preview": "预览",
      "cms.form.videoUrl": "视频链接",
      "cms.form.videoMake": "用 AI 做视频",
      "cms.form.videoScript": "把讲稿贴在这里…",
      "cms.form.videoMakeButton": "开始做视频",
      "cms.form.videoMakeHint": "需要几分钟。做好后会自动填入链接。",
      "cms.form.lectureHint": "这是讲课，上课时实时播放，不使用字幕。",
      "cms.form.captions": "字幕",
      "cms.form.captionUrl": "字幕链接（WebVTT）",
      "cms.form.captionLanguage": "字幕语言",
      "cms.form.captionUpload": "上传字幕（.vtt）",
      "cms.form.captionMake": "自动做字幕",
      "cms.form.captionTranslate": "翻译字幕",
      "cms.form.captionEmpty": "可以上传 .vtt 文件、从声音做字幕，或翻译现有的字幕。",
      "cms.form.captionEdit": "检查和编辑字幕",
      "cms.form.captionReload": "重新加载",
      "cms.form.captionSave": "保存字幕",
    },
  };
  window.LangoI18n?.addMessagesAll?.(MESSAGES);

  const attr = (text) => escapeHtml(text).replace(/"/g, "&quot;");
  const one = (selector) => document.querySelector(selector);

  // ---- Question types: an icon and a picture of the type in class ----

  const ICONS = {
    mcquiz: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="m3.5 6 1.2 1.2L7 5"/><circle cx="5" cy="12" r="1.3"/><circle cx="5" cy="18" r="1.3"/>',
    fastmcquiz: '<path d="M13 2.8 5 13.5h6L10.5 21 19 10h-6Z"/>',
    buzzin: '<path d="M8 12V5.6a1.6 1.6 0 0 1 3.2 0V11"/><path d="M11.2 10.4a1.5 1.5 0 0 1 3 0V12"/><path d="M14.2 11.4a1.5 1.5 0 0 1 3 0V15c0 3.4-2.2 6-5.4 6-2.4 0-3.8-1-5-3l-2.2-3.6c-.8-1.4 1-2.7 2.2-1.5L8 14.2"/><path d="M5 5.5A5 5 0 0 1 6 3.3M14.2 5.5a5 5 0 0 0-1-2.2"/>',
    openanswer: '<path d="M4 5h11a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H9l-4 3v-3H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"/><path d="M19 9h1a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-1v3l-4-3h-3"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m10.3 9.2 4.7 2.8-4.7 2.8Z" fill="currentColor"/>',
    slides: '<path d="M3 4h18M5 4v11h14V4"/><path d="M12 15v3M8.5 21l3.5-3 3.5 3"/><path d="M9 8.5h6M9 11.5h4"/>',
    autoclass: '<path d="M4 16.5h16"/><path d="M6.5 16.5 9 6.5l4.5-3-.8 3.7 2.8 9.3"/><path d="M8 20h8M18 4.5v3M16.5 6h3"/>',
  };
  const typeOf = (exercise) => {
    const type = normalizeExerciseType(exercise?.type);
    return ICONS[type] ? type : "mcquiz";
  };
  function typeIcon(type) {
    return `<svg class="ex-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[type] || ICONS.mcquiz}</svg>`;
  }

  // The first picture the exercise itself has, if any.
  function pictureOf(exercise) {
    for (const item of exercise?.items || []) {
      const url = String(item?.image || item?.imageUrl || "").trim();
      if (url) return url;
    }
    return "";
  }

  // A picture that does not load goes, and the type's icon under it is what shows.
  function thumbMarkup(exercise) {
    const url = pictureOf(exercise);
    return `${typeIcon(typeOf(exercise))}${url ? `<img src="${attr(url)}" alt="" loading="lazy" draggable="false" />` : ""}`;
  }
  document.addEventListener(
    "error",
    (event) => {
      if (!event.target?.matches?.(".ex-thumb img, .path-face img")) return;
      const number = event.target.closest(".path-stop")?.querySelector(".path-number");
      if (number) number.hidden = true; // the number is on the stop itself again
      event.target.remove();
    },
    true
  );

  // "Multiple choice · 3 questions · Which fruit is red?"
  function lineOf(exercise) {
    const type = typeOf(exercise);
    const items = exercise?.items || [];
    const parts = [exerciseTypeShortLabel(type)];
    if (type === "slides" && items.length) parts.push(cmsT("cms.editor.slidesInside", { n: items.length }));
    else if (!["video", "slides", "autoclass"].includes(type) && items.length) {
      parts.push(items.length === 1 ? cmsT("cms.editor.insideOne") : cmsT("cms.editor.inside", { n: items.length }));
    }
    const first = String(items[0]?.title || items[0]?.topic || "").trim();
    if (first && first !== String(exercise.title || "").trim()) parts.push(first);
    return parts.join(" · ");
  }

  function fillExerciseRow(card, exercise) {
    const thumb = card.querySelector(".ex-thumb");
    const line = card.querySelector(".ex-line");
    if (thumb) thumb.innerHTML = thumbMarkup(exercise);
    if (line) line.textContent = lineOf(exercise);
  }

  const PICTURE_LANGUAGE = { en: "en", yue: "yue" };
  function setTypePictures() {
    const language = PICTURE_LANGUAGE[window.LangoI18n?.getLocale?.()] || "zh";
    document.querySelectorAll("img[data-type-picture]").forEach((img) => {
      const type = img.dataset.typePicture;
      const src = `/assets/cms/types/${type}${type === "autoclass" ? "" : `.${language}`}.webp`;
      if (img.getAttribute("src") !== src) img.src = src;
    });
  }

  // ---- The road ----

  let pickedKey = null;
  let pickedIndex = 0;
  let addOpen = false;
  const openParts = new Map(); // section key -> which closed parts the teacher opened

  const keyOf = (section, index) => (section?.id != null ? `id:${section.id}` : `new:${index}`);
  function currentIndex() {
    const sections = state.sections || [];
    const index = sections.findIndex((section, i) => keyOf(section, i) === pickedKey);
    if (index >= 0) return index;
    return Math.min(pickedIndex, Math.max(0, sections.length - 1));
  }

  function reset() {
    pickedKey = null;
    pickedIndex = 0;
    addOpen = false;
    openParts.clear();
  }

  function pick(index, { focus = false } = {}) {
    const section = state.sections?.[index];
    if (!section) return;
    const changed = keyOf(section, index) !== pickedKey;
    pickedKey = keyOf(section, index);
    pickedIndex = index;
    showPicked();
    if (!changed) return;
    const card = one("#cms-section-list .is-picked");
    // Before the card moves in: it is hidden for a moment then, and cannot take the focus.
    if (focus) card?.querySelector(".cms-section-title")?.focus();
    cmsMotion()?.playCmsInsert?.(card);
  }

  function showPicked() {
    const index = currentIndex();
    document.querySelectorAll("#cms-section-list .cms-section-card").forEach((card, i) => card.classList.toggle("is-picked", i === index));
    document.querySelectorAll("#cms-section-path [data-path-section]").forEach((stop) => {
      if (Number(stop.dataset.pathSection) === index) stop.setAttribute("aria-current", "true");
      else stop.removeAttribute("aria-current");
    });
    const scroller = one("#cms-path-scroll");
    const stop = scroller?.querySelector('[aria-current="true"]')?.parentElement;
    if (stop && scroller.scrollWidth > scroller.clientWidth) {
      const left = stop.offsetLeft - scroller.clientWidth / 2;
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      scroller.scrollTo({ left, behavior: still ? "auto" : "smooth" });
    }
  }

  // One stop to the next, level at both ends (the host's roadPath, SectionsStage.tsx).
  const roadPath = (stops) =>
    stops
      .map((to, i) => {
        if (!i) return `M${to.x},${to.y}`;
        const mid = (stops[i - 1].x + to.x) / 2;
        return `C${mid},${stops[i - 1].y} ${mid},${to.y} ${to.x},${to.y}`;
      })
      .join(" ");

  function renderPath() {
    const holder = one("#cms-section-path");
    const scroller = one("#cms-path-scroll");
    if (!holder || !scroller) return;
    const sections = state.sections || [];
    holder.hidden = !sections.length;
    if (!sections.length) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const room = scroller.clientWidth || 900;
    const count = sections.length + 1;
    const step = Math.min(15 * rem, Math.max(9.5 * rem, room / count));
    const width = Math.max(room, step * count);
    const first = (width - step * count) / 2 + step / 2;
    const stops = Array.from({ length: count }, (_, i) => ({ x: first + i * step, y: (i % 2 ? 5.7 : 3.6) * rem }));
    const road = roadPath(stops.slice(0, -1));
    const toAdd = roadPath(stops.slice(-2));
    const place = (stop) => `style="left:${stop.x}px;top:${stop.y}px;width:${step - 0.6 * rem}px"`;
    const had = scroller.scrollLeft;
    scroller.innerHTML = `<div class="path-map" style="width:${width}px">
      <svg class="path-road" width="${width}" height="${9.5 * rem}" aria-hidden="true" focusable="false">
        <path class="path-road-next" d="${toAdd}"/>
        <path class="path-road-shade" d="${road}"/><path class="path-road-top" d="${road}"/><path class="path-road-line" d="${road}"/>
      </svg>
      <ol class="path-stops">${sections
        .map((section, i) => {
          const title = section.title?.trim() || cmsT("cms.sections.untitled");
          const exercises = section.exercises?.length || 0;
          const total = exercises ? cmsCountOneMany(exercises, "cms.count.exerciseOne", "cms.count.exerciseMany") : cmsT("cms.sections.noExercises");
          return `<li class="path-spot" ${place(stops[i])}>
          <div class="path-stop" role="button" tabindex="0" draggable="true" data-path-section="${i}" aria-label="${attr(cmsT("cms.editor.stop", { n: i + 1, title, count: total }))}">
            <span class="path-face">${i + 1}${section.banner ? `<img src="${attr(section.banner)}" alt="" draggable="false" />` : ""}</span>
            <b class="path-number"${section.banner ? "" : " hidden"}>${i + 1}</b>
            <span class="path-title">${escapeHtml(title)}</span>
            <span class="path-count">${escapeHtml(total)}</span>
          </div></li>`;
        })
        .join("")}
        <li class="path-spot" ${place(stops[count - 1])}>
          <button type="button" class="path-stop is-add" data-path-add aria-expanded="${addOpen}" aria-controls="cms-section-add">
            <span class="path-face" aria-hidden="true">+</span><span class="path-title">${escapeHtml(cmsT("cms.sections.add"))}</span>
          </button></li>
      </ol></div>`;
    scroller.scrollLeft = had;
    showPicked();
  }

  function setAddOpen(open) {
    addOpen = open;
    syncSectionsStartUi();
    one("[data-path-add]")?.setAttribute("aria-expanded", String(open));
    if (open) one("#cms-ai-entry-chooser button")?.focus();
  }

  // ---- The picked section's card ----

  const SHOWN = 8;
  function fillSectionCard(card, section) {
    const exercises = section.exercises || [];
    const list = card.querySelector(".cms-section-outline");
    if (list) {
      list.innerHTML = exercises.length
        ? exercises
            .slice(0, SHOWN)
            .map((exercise, i) => {
              const title = exercise.title?.trim() || cmsT("cms.ex.newExercise");
              return `<li><button type="button" class="ex-mini" data-open-exercise="${i}" aria-label="${attr(cmsT("cms.editor.openQuestion", { title }))}">
                <span class="ex-thumb">${thumbMarkup(exercise)}</span>
                <span class="ex-text"><b>${escapeHtml(title)}</b><small>${escapeHtml(lineOf(exercise))}</small></span></button></li>`;
            })
            .join("") +
          (exercises.length > SHOWN
            ? `<li><button type="button" class="ex-mini is-more" data-open-exercise="">${escapeHtml(cmsT("cms.editor.moreQuestions", { n: exercises.length - SHOWN }))}</button></li>`
            : "")
        : `<li class="ex-none">${escapeHtml(cmsT("cms.editor.noQuestions"))}</li>`;
    }
    const manage = card.querySelector(".cms-manage-exercises");
    if (manage) manage.textContent = cmsT(exercises.length ? "cms.editor.questions" : "cms.editor.firstQuestion");
    card.querySelectorAll("details[data-part]").forEach((part) => {
      part.open = Boolean(openParts.get(keyOf(section, Number(card.dataset.sectionIndex)))?.has(part.dataset.part));
    });
    syncParts(card);
  }

  // Whether the closed parts have something in them.
  function syncParts(card) {
    const has = {
      picture: card?.querySelector(".cms-section-banner-value")?.value.trim(),
      video: card?.querySelector(".cms-section-intro-url")?.value.trim(),
    };
    card?.querySelectorAll("details[data-part]").forEach((part) => {
      const mark = part.querySelector(".part-state");
      if (!mark) return;
      const busy = part.dataset.part === "picture" && card.querySelector(".cms-section-cover.is-loading");
      mark.textContent = busy ? cmsT("cms.sections.generatingTile") : cmsT(has[part.dataset.part] ? "cms.editor.has" : "cms.editor.hasNot");
      mark.classList.toggle("is-on", Boolean(has[part.dataset.part]));
    });
  }

  // A card's picture changed: its stop on the road shows it too.
  function pictureChanged(card) {
    syncParts(card);
    const stop = one(`#cms-section-path [data-path-section="${Number(card?.dataset.sectionIndex)}"]`);
    if (!stop || !card?.isConnected) return;
    const url = card.querySelector(".cms-section-banner-value")?.value.trim() || "";
    const face = stop.querySelector(".path-face");
    face.querySelector("img")?.remove();
    if (url) face.insertAdjacentHTML("beforeend", `<img src="${attr(url)}" alt="" draggable="false" />`);
    stop.querySelector(".path-number").hidden = !url;
  }

  function moveSection(from, to) {
    syncSectionsMetadataFromDom();
    const sections = state.sections;
    const target = Math.max(0, Math.min(sections.length - 1, to));
    if (!sections[from]) return;
    if (from !== target) {
      const open = sections[currentIndex()];
      const [moved] = sections.splice(from, 1);
      sections.splice(target, 0, moved);
      sections.forEach((section, i) => (section.order = i + 1));
      // The open section stays open: one that was never saved is known by its place, which changed.
      pickedIndex = sections.indexOf(open);
      pickedKey = keyOf(open, pickedIndex);
      markCmsDirty();
      one("#cms-sections-status").textContent = cmsT("cms.editor.moved", { n: target + 1 });
    }
    renderSectionEditors();
  }

  // ---- Details ----

  function syncMore() {
    const hint = one("#course-more-hint");
    if (!hint) return;
    const value = (id) => one(id)?.value.trim() || "";
    const goals = value("#course-objectives").split("\n").filter((line) => line.trim()).length;
    const dates = [value("#course-start"), value("#course-end")].filter(Boolean).join(" – ");
    const filled = [
      value("#course-level"),
      value("#course-minutes") && cmsT("cms.editor.minutes", { n: value("#course-minutes") }),
      goals && cmsT("cms.editor.objectives", { n: goals }),
      value("#course-author-notes") && cmsT("cms.editor.notes"),
      dates,
    ].filter(Boolean);
    hint.textContent = filled.join(" · ") || cmsT("cms.editor.moreEmpty");
  }

  function duration(seconds) {
    const total = Math.max(0, Math.round(Number(seconds) || 0));
    if (total < 60) return cmsT("cms.editor.seconds", { n: total });
    const minutes = Math.round(total / 60);
    if (minutes < 60) return cmsT("cms.editor.minutes", { n: minutes });
    return cmsT("cms.editor.hours", { h: Math.floor(minutes / 60), n: minutes % 60 });
  }

  // ---- Presses, drags and leaving ----

  function onPath(event) {
    const add = event.target.closest("[data-path-add]");
    if (add) return setAddOpen(!addOpen);
    const stop = event.target.closest("[data-path-section]");
    if (stop) pick(Number(stop.dataset.pathSection));
  }

  function wirePath() {
    const holder = one("#cms-section-path");
    if (!holder) return;
    holder.addEventListener("click", onPath);
    holder.addEventListener("keydown", (event) => {
      if ((event.key !== "Enter" && event.key !== " ") || !event.target.matches("[data-path-section]")) return;
      event.preventDefault();
      onPath(event);
    });

    let from = null;
    let to = null;
    const clear = () => holder.querySelectorAll(".is-before, .is-after").forEach((spot) => spot.classList.remove("is-before", "is-after"));
    holder.addEventListener("dragstart", (event) => {
      const stop = event.target.closest?.("[data-path-section]");
      if (!stop) return;
      from = Number(stop.dataset.pathSection);
      to = null;
      stop.classList.add("is-dragging");
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", String(from));
    });
    holder.addEventListener("dragover", (event) => {
      if (from == null) return;
      event.preventDefault();
      // The nearest stop, so a drop on the road between two stops counts as well.
      const spots = [...holder.querySelectorAll(".path-spot:has([data-path-section])")];
      const middles = spots.map((spot) => spot.getBoundingClientRect()).map((box) => box.left + box.width / 2);
      const slot = middles.filter((x) => x < event.clientX).length;
      to = slot > from ? slot - 1 : slot;
      clear();
      if (to === from) return;
      if (slot < spots.length) spots[slot].classList.add("is-before");
      else spots[slot - 1].classList.add("is-after");
    });
    holder.addEventListener("drop", (event) => {
      if (from == null) return;
      event.preventDefault();
      if (to != null && to !== from) moveSection(from, to);
    });
    holder.addEventListener("dragend", () => {
      from = null;
      clear();
      holder.querySelectorAll(".is-dragging").forEach((stop) => stop.classList.remove("is-dragging"));
    });

    let width = 0;
    new ResizeObserver(([entry]) => {
      if (Math.abs(entry.contentRect.width - width) < 2) return;
      width = entry.contentRect.width;
      if (width) requestAnimationFrame(renderPath);
    }).observe(one("#cms-path-scroll"));
    // The three text sizes change the stops' size without changing the width.
    new MutationObserver(renderPath).observe(document.documentElement, { attributes: true, attributeFilter: ["data-cms-text-size"] });
  }

  const editing = () => Boolean(state.cmsDirty && state.editingCourse && one("#screen-cms-edit")?.classList.contains("active"));

  function wireLeaving() {
    const ways = ".sidebar a, .sidebar button, #btn-back-list";
    document.addEventListener(
      "click",
      (event) => {
        const way = event.target.closest?.(ways);
        if (!way || !editing()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        void openCmsConfirm({
          title: cmsT("cms.editor.leaveTitle"),
          body: cmsT("cms.editor.leaveBody"),
          confirmLabel: cmsT("cms.editor.leaveYes"),
          cancelLabel: cmsT("cms.editor.leaveNo"),
          danger: true,
        }).then((leave) => {
          if (!leave) return;
          clearCmsDirty();
          way.click();
        });
      },
      true
    );
    window.addEventListener("beforeunload", (event) => {
      if (!editing()) return;
      event.preventDefault();
      event.returnValue = "";
    });
  }

  function wire() {
    wirePath();
    wireLeaving();
    const list = one("#cms-section-list");
    list?.addEventListener("click", (event) => {
      const row = event.target.closest("[data-open-exercise]");
      const card = row?.closest(".cms-section-card");
      if (!card) return;
      const at = row.dataset.openExercise;
      openSectionExercises(Number(card.dataset.sectionIndex));
      const target = at === "" ? null : one(`#cms-exercise-list [data-exercise-index="${at}"]`);
      if (!target) return;
      setExerciseExpanded(target, true);
      target.scrollIntoView({ block: "start" });
      target.querySelector(".cms-exercise-toggle")?.focus({ preventScroll: true });
    });
    list?.addEventListener(
      "toggle",
      (event) => {
        const part = event.target.dataset?.part;
        const card = event.target.closest?.(".cms-section-card");
        if (!part || !card?.isConnected) return;
        const index = Number(card.dataset.sectionIndex);
        const key = keyOf(state.sections[index], index);
        const open = openParts.get(key) || new Set();
        if (event.target.open) open.add(part);
        else open.delete(part);
        openParts.set(key, open);
      },
      true
    );
    list?.addEventListener("input", (event) => {
      if (!event.target.matches(".cms-section-title")) return;
      const index = Number(event.target.closest(".cms-section-card")?.dataset.sectionIndex);
      const title = one(`#cms-section-path [data-path-section="${index}"] .path-title`);
      if (title) title.textContent = event.target.value.trim() || cmsT("cms.sections.untitled");
    });
    one("#cms-tab-details")?.addEventListener("input", (event) => {
      if (event.target.closest("#course-more")) syncMore();
      if (event.target.id === "course-name") syncCourseEditorChrome();
    });
    one("#btn-cms-add-close")?.addEventListener("click", () => {
      setAddOpen(false);
      one("[data-path-add]")?.focus();
    });
    // Buttons in a question's form (add, remove, reorder) change it too. In the capture phase: some of
    // them draw the form again, which takes the pressed button off the page.
    one("#cms-exercise-list")?.addEventListener(
      "click",
      (event) => {
        const button = event.target.closest(".cms-exercise-body button");
        if (button && !button.matches(".cms-q-image-preview-btn, .cms-q-image-generate, .cms-slides-preview-btn, .cms-caption-reload")) markCmsDirty();
      },
      true
    );
  }
  document.addEventListener("DOMContentLoaded", wire);

  window.LangoCourseEditor = {
    reset,
    pick,
    renderPath,
    fillSectionCard,
    fillExerciseRow,
    pictureChanged,
    syncParts,
    moveSection,
    syncMore,
    setTypePictures,
    duration,
    isAddOpen: () => addOpen,
    closeAdd: () => (addOpen = false),
  };
})();
