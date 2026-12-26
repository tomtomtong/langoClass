/**
 * Bridges the reference CMS UI to existing cms.js API handlers.
 */
(function cmsUiBridge() {
  const COMING_SOON_MSG = "Coming Soon";

  function showComingSoonToast(feature) {
    const msg = feature ? `${feature} — ${COMING_SOON_MSG}` : COMING_SOON_MSG;
    if (typeof showCmsToast === "function") showCmsToast(msg, { variant: "info" });
    else if (typeof window.alert === "function") window.alert(msg);
  }

  window.cmsComingSoon = showComingSoonToast;

  // The home page's own words, in the CMS languages (English for the rest).
  const HOME_MESSAGES = {
    en: {
      "cms.nav.settings": "Settings",
      "cms.nav.language": "Language",
      "cms.agent.hello": "Hi! I can help with courses, sections, AI exercises, sharing and teaching. What do you need?",
      "cms.homeDash.host": "Teach",
      "cms.homeDash.morning": "Good morning, {name}",
      "cms.homeDash.afternoon": "Good afternoon, {name}",
      "cms.homeDash.evening": "Good evening, {name}",
      "cms.homeDash.fromMaterials": "Section from your files",
      "cms.homeDash.continue": "Continue last class",
      "cms.homeDash.firstLesson": "Ready to start",
      "cms.homeDash.nextUp": "Next course",
      "cms.homeDash.lastSection": "Last time: {section}",
      "cms.homeDash.exercises": "{done} of {total} exercises done",
      "cms.homeDash.noExercises": "No exercises yet",
      "cms.homeDash.classesTitle": "Your classes",
      "cms.homeDash.otherClasses": "Your other classes",
      "cms.homeDash.week": "Last 7 days",
      "cms.homeDash.weekLine": "{n} of {total} classes had a lesson",
      "cms.homeDash.finished": "Courses finished",
      "cms.homeDash.moreClasses": "+{n} more",
      "cms.homeDash.taught": "had a lesson",
      "cms.homeDash.notTaught": "no lesson yet",
      "cms.homeDash.noClassesTitle": "No classes yet",
      "cms.homeDash.noClassesBody": "Your classes show up here once your school adds them. You can build courses now.",
      "cms.homeDash.noCoursesTitle": "Make your first course",
      "cms.homeDash.noCoursesBody": "Start from a blank course, or turn a file you already have into a section.",
      "cms.homeDash.allDoneTitle": "Every course is finished",
      "cms.homeDash.allDoneBody": "Make a new course, or pick one from Community.",
      "cms.homeDash.browse": "Look in Community",
      "cms.homeDash.noProgress": "Progress is not available right now",
      "cms.homeDash.loadFailed": "This page did not load.",
      "cms.homeDash.retry": "Try again",
      "cms.list.more": "More",
      "cms.list.tabOpen": "Not finished",
      "cms.list.progress": "{class}: {done} of {total} exercises done",
      "cms.list.notStarted": "Not started · {total} exercises",
      "cms.list.done": "Finished with {class} · {total} exercises",
      "cms.list.noExercises": "No exercises yet",
      "cms.list.sections": "{n} sections",
      "cms.list.anyClass": "Every class can use it",
      "cms.list.change": "Change",
      "cms.list.changeClose": "Done",
      "cms.list.pickClasses": "Classes that can use this course",
      "cms.list.noClasses": "You have no classes yet.",
      "cms.list.loading": "Loading courses…",
      "cms.list.assignFailed": "Could not change the classes for this course.",
      "cms.list.exporting": "Preparing export…",
      "cms.list.exported": "Export downloaded.",
      "cms.list.importing": "Preparing import…",
      "cms.list.importConfirm": "Import one course from this ZIP file?\n\nYour existing courses stay as they are. If the ZIP has several courses, only the first is imported.",
      "cms.homeUpload.remove": "Remove",
      "cms.homeUpload.removeFile": "Remove {name}",
      "cms.homeUpload.videoLink": "Video link",
      "cms.homeUpload.videoAdded": "Video link added",
      "cms.homeUpload.files": "{n} files · {size} / 100 MB",
      "cms.homeUpload.tooBig": "The files can be 100 MB in total.",
      "cms.homeUpload.needUrl": "Paste a direct video link first.",
      "cms.homeUpload.badUrl": "That is not a valid link.",
      "cms.homeUpload.needMaterial": "Add files or a video link first.",
      "cms.homeDash.students": "Students",
      "cms.homeDash.summary": "{date} · {classes} classes · {courses} courses",
      "cms.homeDash.lastHost": "Last lesson · {date}",
      "cms.homeDash.noHost": "No lesson yet",
      "cms.homeDash.viewDashboard": "See progress",
      "cms.homeDash.nextCourse": "Next: {course}",
      "cms.homeDash.start": "Start: {course}",
      "cms.homeDash.allDone": "Every course finished",
      "cms.homeDash.noCourse": "No course for this class yet",
      "cms.homeDash.studentsN": "{n} students",
      "cms.classDash.recentTitle": "Recent lessons",
      "cms.classDash.recentEmpty": "No lessons with scores yet.",
      "cms.classDash.recentLine": "{students} students · {exercises} exercises · avg {avg} points",
      "cms.classDash.studentsTitle": "Students",
      "cms.classDash.studentsHint": "Points from every exercise this class has played, highest first.",
      "cms.classDash.colName": "Name",
      "cms.classDash.colTotal": "Points",
      "cms.classDash.colExercises": "Exercises",
      "cms.classDash.colLast": "Last played",
      "cms.classDash.never": "Not yet",
      "cms.classDash.studentsEmpty": "No students in this class yet.",
      "cms.classDash.loading": "Loading…",
      "cms.tokens.title": "Autoclass tokens",
      "cms.tokens.balance": "{count} tokens",
      "cms.tokens.month": "This month: {left} of {monthly} left",
      "cms.tokens.extra": "Extra: {extra}",
      "cms.tokens.refill": "Fills back up on {date}",
      "cms.tokens.help": "Rendering an autoclass lesson uses tokens. Run out? Ask a Lango admin for more, or wait for the refill.",
      "cms.tokens.history": "History",
      "cms.tokens.noHistory": "Nothing yet.",
      "cms.tokens.kind.refill": "Monthly refill",
      "cms.tokens.kind.render": "Render",
      "cms.tokens.kind.ai": "Written with AI",
      "cms.tokens.kind.refund": "Refund",
      "cms.tokens.kind.grant": "From an admin",
      "cms.tokens.kind.allowance": "Allowance changed",
      "cms.type.autoclass": "Autoclass lesson",
      "cms.typeDesc.autoclass": "Uncle Tommy teaches a ready-made lesson.",
      "cms.autoclass.pick": "Lesson",
      "cms.autoclass.loading": "Loading lessons…",
      "cms.autoclass.choose": "Choose a lesson",
      "cms.autoclass.none": "No lessons are ready yet",
      "cms.autoclass.hint": "When you press Start in class, the lesson opens on the autoclass page with its own join code.",
      "cms.autoclass.scenes": "{count} scenes",
      "cms.autoclass.mine": "yours",
      "cms.autoclass.unavailable": "{id} (not available now)",
      "cms.autoclass.loadFailed": "Could not load the lessons: {message}",
      "cms.autoclass.lang.yue": "Cantonese",
      "cms.autoclass.lang.zh": "Mandarin",
      "cms.autoclass.lang.en": "English",
      "cms.autoclass.lang.ja": "Japanese",
    },
    "zh-TW": {
      "cms.nav.settings": "設定",
      "cms.nav.language": "語言",
      "cms.agent.hello": "您好！課程、單元、AI 出題、分享和上課，我都可以幫忙。想做什麼？",
      "cms.homeDash.morning": "早安，{name}",
      "cms.homeDash.afternoon": "午安，{name}",
      "cms.homeDash.evening": "晚上好，{name}",
      "cms.homeDash.fromMaterials": "用教材建立單元",
      "cms.homeDash.continue": "繼續上次",
      "cms.homeDash.firstLesson": "可以開始",
      "cms.homeDash.nextUp": "下一個課程",
      "cms.homeDash.lastSection": "上次教到：{section}",
      "cms.homeDash.exercises": "完成 {done} / {total} 個練習",
      "cms.homeDash.noExercises": "還沒有練習",
      "cms.homeDash.classesTitle": "你的班",
      "cms.homeDash.otherClasses": "其他班",
      "cms.homeDash.week": "最近 7 天",
      "cms.homeDash.weekLine": "{total} 個班有 {n} 個上過課",
      "cms.homeDash.finished": "教完的課程",
      "cms.homeDash.moreClasses": "還有 {n} 個",
      "cms.homeDash.taught": "上過課",
      "cms.homeDash.notTaught": "還沒上課",
      "cms.homeDash.noClassesTitle": "還沒有班別",
      "cms.homeDash.noClassesBody": "學校加好班別後就會在這裡出現。你可以先準備課程。",
      "cms.homeDash.noCoursesTitle": "建立第一個課程",
      "cms.homeDash.noCoursesBody": "可以由空白課程開始，或者用現有的檔案做一個單元。",
      "cms.homeDash.allDoneTitle": "所有課程都教完了",
      "cms.homeDash.allDoneBody": "建立新課程，或者去社群選一個。",
      "cms.homeDash.browse": "去社群看看",
      "cms.homeDash.noProgress": "現在看不到進度",
      "cms.homeDash.loadFailed": "這一頁載入失敗。",
      "cms.homeDash.retry": "再試一次",
      "cms.list.more": "更多",
      "cms.list.tabOpen": "未教完",
      "cms.list.progress": "{class}：完成 {done} / {total} 個練習",
      "cms.list.notStarted": "還沒開始 · {total} 個練習",
      "cms.list.done": "{class} 已教完 · {total} 個練習",
      "cms.list.noExercises": "還沒有練習",
      "cms.list.sections": "{n} 個單元",
      "cms.list.anyClass": "所有班都可以用",
      "cms.list.change": "更改",
      "cms.list.changeClose": "完成",
      "cms.list.pickClasses": "可以用這個課程的班",
      "cms.list.noClasses": "你還沒有班別。",
      "cms.list.loading": "載入課程中…",
      "cms.list.assignFailed": "無法更改這個課程的班別。",
      "cms.list.exporting": "正在準備匯出…",
      "cms.list.exported": "已下載匯出檔案。",
      "cms.list.importing": "正在準備匯入…",
      "cms.list.importConfirm": "要從這個 ZIP 檔案匯入一個課程嗎？\n\n你現有的課程不會改變。如果 ZIP 裡有幾個課程，只會匯入第一個。",
      "cms.homeUpload.remove": "移除",
      "cms.homeUpload.removeFile": "移除 {name}",
      "cms.homeUpload.videoLink": "影片連結",
      "cms.homeUpload.videoAdded": "已加入影片連結",
      "cms.homeUpload.files": "{n} 個檔案 · {size} / 100 MB",
      "cms.homeUpload.tooBig": "檔案合計最大 100 MB。",
      "cms.homeUpload.needUrl": "請先貼上影片連結。",
      "cms.homeUpload.badUrl": "這個連結不正確。",
      "cms.homeUpload.needMaterial": "請先加入檔案或影片連結。",
      "cms.homeDash.students": "學生",
      "cms.homeDash.summary": "{date} · {classes} 個班 · {courses} 個課程",
      "cms.homeDash.lastHost": "上次上課 · {date}",
      "cms.homeDash.noHost": "未上過課",
      "cms.homeDash.host": "上課",
      "cms.homeDash.viewDashboard": "查看進度",
      "cms.homeDash.nextCourse": "下一堂：{course}",
      "cms.homeDash.start": "開始：{course}",
      "cms.homeDash.allDone": "所有課程已完成",
      "cms.homeDash.noCourse": "這個班還沒有課程",
      "cms.homeDash.studentsN": "{n} 位學生",
      "cms.classDash.recentTitle": "最近的課堂",
      "cms.classDash.recentEmpty": "還沒有有分數的課堂。",
      "cms.classDash.recentLine": "{students} 位學生 · {exercises} 個練習 · 平均 {avg} 分",
      "cms.classDash.studentsTitle": "學生",
      "cms.classDash.studentsHint": "這個班所有練習的分數，由高至低。",
      "cms.classDash.colName": "名字",
      "cms.classDash.colTotal": "分數",
      "cms.classDash.colExercises": "練習",
      "cms.classDash.colLast": "上次參與",
      "cms.classDash.never": "未參與",
      "cms.classDash.studentsEmpty": "這個班還沒有學生。",
      "cms.classDash.loading": "載入中…",
      "cms.tokens.title": "自動課堂 token",
      "cms.tokens.balance": "{count} 個 token",
      "cms.tokens.month": "本月：{monthly} 個剩 {left} 個",
      "cms.tokens.extra": "額外：{extra}",
      "cms.tokens.refill": "{date} 補回額度",
      "cms.tokens.help": "製作自動課堂要用 token。用完了可以找 Lango 管理員加，或者等下次補額。",
      "cms.tokens.history": "記錄",
      "cms.tokens.noHistory": "還沒有記錄。",
      "cms.tokens.kind.refill": "每月補額",
      "cms.tokens.kind.render": "製作課堂",
      "cms.tokens.kind.ai": "AI 寫課堂",
      "cms.tokens.kind.refund": "退回",
      "cms.tokens.kind.grant": "管理員派",
      "cms.tokens.kind.allowance": "額度更改",
      "cms.type.autoclass": "自動課堂",
      "cms.typeDesc.autoclass": "由 Tommy 叔叔教一堂現成的課。",
      "cms.autoclass.pick": "課堂",
      "cms.autoclass.loading": "載入課堂中…",
      "cms.autoclass.choose": "選擇課堂",
      "cms.autoclass.none": "還沒有可以上的課堂",
      "cms.autoclass.hint": "上課時按開始，課堂會在自動課堂頁打開，有自己的加入碼。",
      "cms.autoclass.scenes": "{count} 個場景",
      "cms.autoclass.mine": "你的",
      "cms.autoclass.unavailable": "{id}（現在不能用）",
      "cms.autoclass.loadFailed": "載入課堂失敗：{message}",
      "cms.autoclass.lang.yue": "廣東話",
      "cms.autoclass.lang.zh": "普通話",
      "cms.autoclass.lang.en": "英文",
      "cms.autoclass.lang.ja": "日文",
    },
    yue: {
      "cms.nav.settings": "設定",
      "cms.nav.language": "語言",
      "cms.agent.hello": "你好！課程、單元、AI 出題、分享同上堂，我都幫到手。想做啲乜？",
      "cms.homeDash.morning": "早晨，{name}",
      "cms.homeDash.afternoon": "午安，{name}",
      "cms.homeDash.evening": "你好，{name}",
      "cms.homeDash.fromMaterials": "用教材開單元",
      "cms.homeDash.continue": "繼續上次",
      "cms.homeDash.firstLesson": "可以開始",
      "cms.homeDash.nextUp": "下一個課程",
      "cms.homeDash.lastSection": "上次教到：{section}",
      "cms.homeDash.exercises": "做咗 {done} / {total} 個練習",
      "cms.homeDash.noExercises": "未有練習",
      "cms.homeDash.classesTitle": "你嘅班",
      "cms.homeDash.otherClasses": "其他班",
      "cms.homeDash.week": "最近 7 日",
      "cms.homeDash.weekLine": "{total} 個班有 {n} 個上過堂",
      "cms.homeDash.finished": "教完嘅課程",
      "cms.homeDash.moreClasses": "仲有 {n} 個",
      "cms.homeDash.taught": "上過堂",
      "cms.homeDash.notTaught": "未上堂",
      "cms.homeDash.noClassesTitle": "未有班別",
      "cms.homeDash.noClassesBody": "學校加好班別就會喺度出現。你可以先準備課程。",
      "cms.homeDash.noCoursesTitle": "開第一個課程",
      "cms.homeDash.noCoursesBody": "可以由空白課程開始，或者用現有嘅檔案整一個單元。",
      "cms.homeDash.allDoneTitle": "所有課程都教完喇",
      "cms.homeDash.allDoneBody": "開個新課程，或者去社群揀一個。",
      "cms.homeDash.browse": "去社群睇下",
      "cms.homeDash.noProgress": "而家睇唔到進度",
      "cms.homeDash.loadFailed": "呢一頁載入唔到。",
      "cms.homeDash.retry": "再試一次",
      "cms.list.more": "更多",
      "cms.list.tabOpen": "未教完",
      "cms.list.progress": "{class}：做咗 {done} / {total} 個練習",
      "cms.list.notStarted": "未開始 · {total} 個練習",
      "cms.list.done": "{class} 教完 · {total} 個練習",
      "cms.list.noExercises": "未有練習",
      "cms.list.sections": "{n} 個單元",
      "cms.list.anyClass": "所有班都用得",
      "cms.list.change": "改",
      "cms.list.changeClose": "搞掂",
      "cms.list.pickClasses": "用得呢個課程嘅班",
      "cms.list.noClasses": "你未有班別。",
      "cms.list.loading": "載入緊課程…",
      "cms.list.assignFailed": "改唔到呢個課程嘅班別。",
      "cms.list.exporting": "準備緊匯出…",
      "cms.list.exported": "匯出檔案下載咗。",
      "cms.list.importing": "準備緊匯入…",
      "cms.list.importConfirm": "由呢個 ZIP 檔案匯入一個課程？\n\n你現有嘅課程唔會變。如果 ZIP 入面有幾個課程，只會匯入第一個。",
      "cms.homeUpload.remove": "拎走",
      "cms.homeUpload.removeFile": "拎走 {name}",
      "cms.homeUpload.videoLink": "影片連結",
      "cms.homeUpload.videoAdded": "加咗影片連結",
      "cms.homeUpload.files": "{n} 個檔案 · {size} / 100 MB",
      "cms.homeUpload.tooBig": "檔案合共最大 100 MB。",
      "cms.homeUpload.needUrl": "請先貼影片連結。",
      "cms.homeUpload.badUrl": "呢個連結唔啱。",
      "cms.homeUpload.needMaterial": "請先加檔案或者影片連結。",
      "cms.homeDash.students": "學生",
      "cms.homeDash.summary": "{date} · {classes} 個班 · {courses} 個課程",
      "cms.homeDash.lastHost": "上次上堂 · {date}",
      "cms.homeDash.noHost": "未上過堂",
      "cms.homeDash.host": "上堂",
      "cms.homeDash.viewDashboard": "睇進度",
      "cms.homeDash.nextCourse": "下一堂：{course}",
      "cms.homeDash.start": "開始：{course}",
      "cms.homeDash.allDone": "所有課程都完成咗",
      "cms.homeDash.noCourse": "呢個班未有課程",
      "cms.homeDash.studentsN": "{n} 個學生",
      "cms.classDash.recentTitle": "最近嘅堂",
      "cms.classDash.recentEmpty": "未有有分數嘅堂。",
      "cms.classDash.recentLine": "{students} 個學生 · {exercises} 個練習 · 平均 {avg} 分",
      "cms.classDash.studentsTitle": "學生",
      "cms.classDash.studentsHint": "呢個班所有練習嘅分數，由高到低。",
      "cms.classDash.colName": "名",
      "cms.classDash.colTotal": "分數",
      "cms.classDash.colExercises": "練習",
      "cms.classDash.colLast": "上次玩",
      "cms.classDash.never": "未玩過",
      "cms.classDash.studentsEmpty": "呢個班未有學生。",
      "cms.classDash.loading": "載入緊…",
      "cms.tokens.title": "自動課堂 token",
      "cms.tokens.balance": "{count} 個 token",
      "cms.tokens.month": "今個月：{monthly} 個剩 {left} 個",
      "cms.tokens.extra": "額外：{extra}",
      "cms.tokens.refill": "{date} 補返額度",
      "cms.tokens.help": "整自動課堂要用 token。用完可以搵 Lango 管理員加，或者等下次補額。",
      "cms.tokens.history": "記錄",
      "cms.tokens.noHistory": "未有記錄。",
      "cms.tokens.kind.refill": "每月補額",
      "cms.tokens.kind.render": "整課堂",
      "cms.tokens.kind.ai": "AI 寫課堂",
      "cms.tokens.kind.refund": "退返",
      "cms.tokens.kind.grant": "管理員派",
      "cms.tokens.kind.allowance": "額度改咗",
      "cms.type.autoclass": "自動課堂",
      "cms.typeDesc.autoclass": "由 Tommy 叔叔教一堂現成嘅課。",
      "cms.autoclass.pick": "課堂",
      "cms.autoclass.loading": "載入緊課堂…",
      "cms.autoclass.choose": "揀課堂",
      "cms.autoclass.none": "未有可以上嘅課堂",
      "cms.autoclass.hint": "上堂㩒開始，課堂會喺自動課堂頁打開，有自己嘅加入碼。",
      "cms.autoclass.scenes": "{count} 個場景",
      "cms.autoclass.mine": "你嘅",
      "cms.autoclass.unavailable": "{id}（而家用唔到）",
      "cms.autoclass.loadFailed": "載入唔到課堂：{message}",
      "cms.autoclass.lang.yue": "廣東話",
      "cms.autoclass.lang.zh": "普通話",
      "cms.autoclass.lang.en": "英文",
      "cms.autoclass.lang.ja": "日文",
    },
    "zh-CN": {
      "cms.nav.settings": "设置",
      "cms.nav.language": "语言",
      "cms.agent.hello": "您好！课程、单元、AI 出题、分享和上课，我都可以帮忙。想做什么？",
      "cms.homeDash.morning": "早上好，{name}",
      "cms.homeDash.afternoon": "下午好，{name}",
      "cms.homeDash.evening": "晚上好，{name}",
      "cms.homeDash.fromMaterials": "用教材创建单元",
      "cms.homeDash.continue": "继续上次",
      "cms.homeDash.firstLesson": "可以开始",
      "cms.homeDash.nextUp": "下一个课程",
      "cms.homeDash.lastSection": "上次教到：{section}",
      "cms.homeDash.exercises": "完成 {done} / {total} 个练习",
      "cms.homeDash.noExercises": "还没有练习",
      "cms.homeDash.classesTitle": "你的班",
      "cms.homeDash.otherClasses": "其他班",
      "cms.homeDash.week": "最近 7 天",
      "cms.homeDash.weekLine": "{total} 个班有 {n} 个上过课",
      "cms.homeDash.finished": "教完的课程",
      "cms.homeDash.moreClasses": "还有 {n} 个",
      "cms.homeDash.taught": "上过课",
      "cms.homeDash.notTaught": "还没上课",
      "cms.homeDash.noClassesTitle": "还没有班级",
      "cms.homeDash.noClassesBody": "学校加好班级后就会在这里出现。你可以先准备课程。",
      "cms.homeDash.noCoursesTitle": "创建第一个课程",
      "cms.homeDash.noCoursesBody": "可以从空白课程开始，或者用现有的文件做一个单元。",
      "cms.homeDash.allDoneTitle": "所有课程都教完了",
      "cms.homeDash.allDoneBody": "创建新课程，或者去社区选一个。",
      "cms.homeDash.browse": "去社区看看",
      "cms.homeDash.noProgress": "现在看不到进度",
      "cms.homeDash.loadFailed": "这一页加载失败。",
      "cms.homeDash.retry": "再试一次",
      "cms.list.more": "更多",
      "cms.list.tabOpen": "未教完",
      "cms.list.progress": "{class}：完成 {done} / {total} 个练习",
      "cms.list.notStarted": "还没开始 · {total} 个练习",
      "cms.list.done": "{class} 已教完 · {total} 个练习",
      "cms.list.noExercises": "还没有练习",
      "cms.list.sections": "{n} 个单元",
      "cms.list.anyClass": "所有班都可以用",
      "cms.list.change": "更改",
      "cms.list.changeClose": "完成",
      "cms.list.pickClasses": "可以用这个课程的班",
      "cms.list.noClasses": "你还没有班级。",
      "cms.list.loading": "正在加载课程…",
      "cms.list.assignFailed": "无法更改这个课程的班级。",
      "cms.list.exporting": "正在准备导出…",
      "cms.list.exported": "已下载导出文件。",
      "cms.list.importing": "正在准备导入…",
      "cms.list.importConfirm": "要从这个 ZIP 文件导入一个课程吗？\n\n你现有的课程不会改变。如果 ZIP 里有几个课程，只会导入第一个。",
      "cms.homeUpload.remove": "移除",
      "cms.homeUpload.removeFile": "移除 {name}",
      "cms.homeUpload.videoLink": "视频链接",
      "cms.homeUpload.videoAdded": "已加入视频链接",
      "cms.homeUpload.files": "{n} 个文件 · {size} / 100 MB",
      "cms.homeUpload.tooBig": "文件合计最大 100 MB。",
      "cms.homeUpload.needUrl": "请先粘贴视频链接。",
      "cms.homeUpload.badUrl": "这个链接不正确。",
      "cms.homeUpload.needMaterial": "请先加入文件或视频链接。",
      "cms.homeDash.students": "学生",
      "cms.homeDash.summary": "{date} · {classes} 个班 · {courses} 个课程",
      "cms.homeDash.lastHost": "上次上课 · {date}",
      "cms.homeDash.noHost": "还没上过课",
      "cms.homeDash.host": "上课",
      "cms.homeDash.viewDashboard": "查看进度",
      "cms.homeDash.nextCourse": "下一堂：{course}",
      "cms.homeDash.start": "开始：{course}",
      "cms.homeDash.allDone": "所有课程已完成",
      "cms.homeDash.noCourse": "这个班还没有课程",
      "cms.homeDash.studentsN": "{n} 名学生",
      "cms.classDash.recentTitle": "最近的课堂",
      "cms.classDash.recentEmpty": "还没有有分数的课堂。",
      "cms.classDash.recentLine": "{students} 名学生 · {exercises} 个练习 · 平均 {avg} 分",
      "cms.classDash.studentsTitle": "学生",
      "cms.classDash.studentsHint": "这个班所有练习的分数，由高到低。",
      "cms.classDash.colName": "名字",
      "cms.classDash.colTotal": "分数",
      "cms.classDash.colExercises": "练习",
      "cms.classDash.colLast": "上次参与",
      "cms.classDash.never": "未参与",
      "cms.classDash.studentsEmpty": "这个班还没有学生。",
      "cms.classDash.loading": "加载中…",
      "cms.tokens.title": "自动课堂 token",
      "cms.tokens.balance": "{count} 个 token",
      "cms.tokens.month": "本月：{monthly} 个剩 {left} 个",
      "cms.tokens.extra": "额外：{extra}",
      "cms.tokens.refill": "{date} 补回额度",
      "cms.tokens.help": "制作自动课堂要用 token。用完了可以找 Lango 管理员加，或者等下次补额。",
      "cms.tokens.history": "记录",
      "cms.tokens.noHistory": "还没有记录。",
      "cms.tokens.kind.refill": "每月补额",
      "cms.tokens.kind.render": "制作课堂",
      "cms.tokens.kind.ai": "AI 写课堂",
      "cms.tokens.kind.refund": "退回",
      "cms.tokens.kind.grant": "管理员派",
      "cms.tokens.kind.allowance": "额度更改",
      "cms.type.autoclass": "自动课堂",
      "cms.typeDesc.autoclass": "由 Tommy 叔叔教一堂现成的课。",
      "cms.autoclass.pick": "课堂",
      "cms.autoclass.loading": "正在加载课堂…",
      "cms.autoclass.choose": "选择课堂",
      "cms.autoclass.none": "还没有可以上的课堂",
      "cms.autoclass.hint": "上课时按开始，课堂会在自动课堂页打开，有自己的加入码。",
      "cms.autoclass.scenes": "{count} 个场景",
      "cms.autoclass.mine": "你的",
      "cms.autoclass.unavailable": "{id}（现在不能用）",
      "cms.autoclass.loadFailed": "加载课堂失败：{message}",
      "cms.autoclass.lang.yue": "粤语",
      "cms.autoclass.lang.zh": "普通话",
      "cms.autoclass.lang.en": "英语",
      "cms.autoclass.lang.ja": "日语",
    },
  };
  window.LangoI18n?.addMessagesAll?.(HOME_MESSAGES);

  function homeT(key, vars) {
    const out = window.LangoI18n?.t?.(key, vars);
    if (out && out !== key) return out;
    return String(HOME_MESSAGES.en[key] || key).replace(/\{(\w+)\}/g, (_, k) => (vars && vars[k] != null ? vars[k] : ""));
  }

  function homeLocale() {
    const code = window.LangoI18n?.getLocale?.() || "en";
    return code === "yue" ? "zh-HK" : code;
  }

  const HOSTED_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatHomeDate(iso) {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString(homeLocale(), { month: "short", day: "numeric" });
  }

  // One class on the home page: how far its started courses got, and when it last had a Host.
  function summarizeClass(rows) {
    const started = rows.filter((row) => row.started);
    const percent = started.length
      ? Math.round(started.reduce((sum, row) => sum + (row.percent || 0), 0) / started.length)
      : 0;
    const times = rows.map((row) => Date.parse(row.updatedAt || "")).filter((t) => !Number.isNaN(t));
    // The server puts started courses first, latest Host first: the first unfinished one is next.
    const next = rows.find((row) => row.status !== "completed") || null;
    return {
      percent,
      lastHostAt: started.length && times.length ? new Date(Math.max(...times)).toISOString() : null,
      next,
      allDone: rows.length > 0 && !next,
    };
  }

  async function loadHomeCourseProgressMap() {
    const map = new Map();
    const classSummary = new Map();
    window.state && (window.state.homeClassSummary = classSummary);
    const classes = window.state?.classes || [];
    if (typeof api !== "function" || !classes.length) return map;
    try {
      // One request for every class: each class used to read all the courses again.
      const ids = classes.map((cl) => encodeURIComponent(cl.id)).join(",");
      const data = await api(`/api/cms/dashboard/progress?classIds=${ids}`);
      for (const entry of data.classes || []) {
        classSummary.set(String(entry.classId), summarizeClass(entry.courses || []));
        for (const row of entry.courses || []) {
          const id = Number(row.courseId);
          const prev = map.get(id);
          if (!prev || (row.percent || 0) > (prev.percent || 0)) {
            map.set(id, { ...row, classId: entry.classId });
          }
        }
      }
    } catch {
      /* optional */
    }
    window.state.homeCourseProgress = map;
    return map;
  }

  window.loadHomeCourseProgressMap = loadHomeCourseProgressMap;

  // ---- Shared pieces of the new look (Home and My courses) ----

  // The host's own colours for a course with no cover (rn/apps/host colourOf), so a course looks
  // the same in both places.
  const COVER_COLOURS = [
    ["#7C3AED", "#DB2777"],
    ["#0F766E", "#0369A1"],
    ["#C2410C", "#BE123C"],
    ["#1D4ED8", "#6D28D9"],
  ];

  function coverMarkup(name, banner) {
    const url = banner && typeof courseBannerUrl === "function" ? courseBannerUrl({ banner }) : "";
    if (url) return `<img class="look-cover-img" alt="" loading="lazy" src="${escapeHtml(url)}" data-cover-name="${escapeHtml(name || "")}" />`;
    const sum = [...String(name || "")].reduce((n, ch) => n + ch.codePointAt(0), 0);
    const [from, to] = COVER_COLOURS[sum % COVER_COLOURS.length];
    return `<div class="look-cover-name" aria-hidden="true" style="background:linear-gradient(135deg,${from},${to})"><span>${escapeHtml(name || "")}</span></div>`;
  }
  window.cmsCoverMarkup = coverMarkup;
  // A cover that no longer loads becomes the coloured one (error events do not bubble: capture).
  document.addEventListener(
    "error",
    (event) => {
      const img = event.target;
      if (img?.classList?.contains("look-cover-img")) img.outerHTML = coverMarkup(img.dataset.coverName, "");
    },
    true
  );

  // A progress ring. It only repeats the "13 / 20" text beside it, so screen readers skip it.
  function ringMarkup(percent, cls = "") {
    const value = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
    const done = value >= 100;
    return `<span class="look-ring ${cls}${done ? " is-done" : ""}" aria-hidden="true">
      <svg viewBox="0 0 44 44"><circle class="look-ring-track" cx="22" cy="22" r="18" /><circle class="look-ring-value" cx="22" cy="22" r="18" pathLength="100" stroke-dasharray="${value} 100" /></svg>
      <span>${done ? "✓" : `${value}%`}</span>
    </span>`;
  }

  function greeting() {
    const name = typeof teacherDisplayName === "function" ? teacherDisplayName() : "";
    const hour = new Date().getHours();
    const key = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
    return homeT(`cms.homeDash.${key}`, { name }).replace(/[，,]\s*$/, "");
  }

  function renderHomeGreeting() {
    const hello = document.getElementById("home-hello");
    const line = document.getElementById("home-school");
    if (hello) hello.textContent = greeting();
    if (!line) return;
    const date = new Date().toLocaleDateString(homeLocale(), { weekday: "long", month: "long", day: "numeric" });
    line.textContent = window.state?.coursesLoaded
      ? homeT("cms.homeDash.summary", { date, classes: (window.state.classes || []).length, courses: (window.state.courses || []).length })
      : date;
  }
  window.renderCmsHomeGreeting = renderHomeGreeting;

  // Grey shapes while the first data loads. Coming back to Home keeps the last content instead.
  window.renderCmsHomeLoading = function renderCmsHomeLoading() {
    renderHomeGreeting();
    if (window.state?.coursesLoaded && window.state?.homeClassSummary) return;
    const lead = document.getElementById("home-continue");
    if (lead) lead.innerHTML = `<div class="look-skeleton home-continue-skeleton"></div>`;
  };

  window.renderCmsHomeError = function renderCmsHomeError() {
    if (window.state?.coursesLoaded && window.state?.homeClassSummary) return; // the last content is still there
    const lead = document.getElementById("home-continue");
    if (!lead) return;
    lead.parentElement.classList.add("is-single");
    lead.innerHTML = `<div class="paper home-empty" role="alert"><div><h2>${escapeHtml(homeT("cms.homeDash.loadFailed"))}</h2><div class="row"><button type="button" class="btn primary" data-home-retry>${escapeHtml(homeT("cms.homeDash.retry"))}</button></div></div></div>`;
    lead.querySelector("[data-home-retry]").addEventListener("click", () => {
      if (typeof enterHome === "function") enterHome();
    });
  };

  const hostLink = (cl, next) => {
    const params = new URLSearchParams({ class: String(cl.id) });
    if (next) params.set("course", String(next.courseId));
    return `/host.html?${params.toString()}`;
  };
  const hostIcon = `<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10.5-6.5Z" fill="currentColor"/></svg>`;
  const exerciseLine = (row) =>
    row.totalExercises > 0
      ? homeT("cms.homeDash.exercises", { done: row.completedCount || 0, total: row.totalExercises })
      : homeT("cms.homeDash.noExercises");

  function openClassProgress(classId) {
    if (window.state) window.state.dashboardClassId = dashboardClassIdOf(classId);
    if (typeof enterDashboard === "function") enterDashboard();
  }
  function wireProgressButtons(root) {
    root.querySelectorAll("[data-progress]").forEach((btn) => {
      btn.addEventListener("click", () => openClassProgress(btn.dataset.progress));
    });
  }

  // The class to carry on with: the one taught last that still has something to teach, or, before
  // the first lesson, the first class that has a course.
  function pickLeadClass(classes, summaries) {
    const open = classes.filter((cl) => summaries.get(String(cl.id))?.next);
    const taught = open.filter((cl) => summaries.get(String(cl.id)).lastHostAt);
    taught.sort((a, b) => Date.parse(summaries.get(String(b.id)).lastHostAt) - Date.parse(summaries.get(String(a.id)).lastHostAt));
    return taught[0] || open[0] || null;
  }

  function renderHomeLead(box, classes, courses, summaries) {
    const cl = pickLeadClass(classes, summaries);
    if (cl) {
      const sum = summaries.get(String(cl.id));
      const next = sum.next;
      const kicker = next.started ? "continue" : sum.lastHostAt ? "nextUp" : "firstLesson";
      const last = formatHomeDate(sum.lastHostAt);
      const facts = [
        next.lastSectionTitle ? homeT("cms.homeDash.lastSection", { section: next.lastSectionTitle }) : "",
        last ? homeT("cms.homeDash.lastHost", { date: last }) : "",
      ].filter(Boolean);
      box.innerHTML = `<article class="home-continue">
        <div class="home-continue-cover">${coverMarkup(next.name, next.banner)}</div>
        <div class="home-continue-body">
          <p class="home-continue-kicker">${escapeHtml(homeT(`cms.homeDash.${kicker}`))}</p>
          <h2><span class="home-continue-class">${escapeHtml(cl.name)}</span>${escapeHtml(next.name)}</h2>
          ${facts.map((fact) => `<p class="home-continue-fact">${escapeHtml(fact)}</p>`).join("")}
          <div class="home-continue-progress">${ringMarkup(next.percent, "is-on-dark")}<span>${escapeHtml(exerciseLine(next))}</span></div>
          <div class="home-continue-actions">
            <a class="btn btn-teach is-big" href="${escapeHtml(hostLink(cl, next))}">${hostIcon}${escapeHtml(homeT("cms.homeDash.host"))}</a>
            <button class="btn home-continue-more" type="button" data-progress="${escapeHtml(String(cl.id))}">${escapeHtml(homeT("cms.homeDash.viewDashboard"))}</button>
          </div>
        </div>
      </article>`;
      return cl;
    }
    const known = !classes.length || classes.some((item) => summaries.has(String(item.id)));
    const kind = !classes.length ? "noClasses" : !courses.length ? "noCourses" : known ? "allDone" : "";
    if (!kind) {
      box.innerHTML = `<div class="paper home-empty"><div><h2>${escapeHtml(homeT("cms.homeDash.noProgress"))}</h2></div></div>`;
      return null;
    }
    const button =
      kind === "allDone"
        ? `<button class="btn primary" type="button" data-home="community">${escapeHtml(homeT("cms.homeDash.browse"))}</button>`
        : `<button class="btn primary" type="button" data-home="create">${escapeHtml(homeT("cms.home.newCourse"))}</button>`;
    box.innerHTML = `<div class="paper home-empty">
      <img class="empty-tommy" src="/assets/cms/tommy-book.webp" alt="" width="640" height="640" />
      <div><h2>${escapeHtml(homeT(`cms.homeDash.${kind}Title`))}</h2><p>${escapeHtml(homeT(`cms.homeDash.${kind}Body`))}</p><div class="row">${button}</div></div>
    </div>`;
    return null;
  }

  const WEEK_CHIPS = 12;
  function renderHomeWeek(box, classes, courses, progressMap, summaries) {
    box.hidden = !classes.length || !summaries.size;
    if (box.hidden) return;
    const weekAgo = Date.now() - HOSTED_WEEK_MS;
    const taught = (cl) => {
      const at = summaries.get(String(cl.id))?.lastHostAt;
      return Boolean(at && Date.parse(at) >= weekAgo);
    };
    const n = classes.filter(taught).length;
    const counts = classes.map((cl) => cl.studentCount).filter((count) => typeof count === "number" && count >= 0);
    const finished = courses.filter((course) => {
      const row = progressMap.get(Number(course.id));
      return row && row.totalExercises > 0 && row.completedCount >= row.totalExercises;
    }).length;
    const ordered = [...classes].sort((a, b) => Number(taught(b)) - Number(taught(a)));
    const chips = ordered
      .slice(0, WEEK_CHIPS)
      .map((cl) => {
        const on = taught(cl);
        return `<li class="${on ? "is-on" : ""}"><span aria-hidden="true">${on ? "✓" : ""}</span><b title="${escapeHtml(cl.name)}">${escapeHtml(cl.name)}</b><span class="visually-hidden"> · ${escapeHtml(homeT(on ? "cms.homeDash.taught" : "cms.homeDash.notTaught"))}</span></li>`;
      })
      .join("");
    const rest = classes.length > WEEK_CHIPS ? `<li class="is-more">${escapeHtml(homeT("cms.homeDash.moreClasses", { n: classes.length - WEEK_CHIPS }))}</li>` : "";
    box.innerHTML = `<h2>${escapeHtml(homeT("cms.homeDash.week"))}</h2>
      <p class="home-week-line">${escapeHtml(homeT("cms.homeDash.weekLine", { n, total: classes.length }))}</p>
      <ul class="home-week-chips">${chips}${rest}</ul>
      <dl class="home-week-facts">
        ${counts.length ? `<div><dt>${escapeHtml(homeT("cms.homeDash.students"))}</dt><dd>${counts.reduce((sum, count) => sum + count, 0)}</dd></div>` : ""}
        ${courses.length ? `<div><dt>${escapeHtml(homeT("cms.homeDash.finished"))}</dt><dd>${finished} / ${courses.length}</dd></div>` : ""}
      </dl>`;
  }

  window.renderCmsHomeWidgets = async function renderCmsHomeWidgets(preloadedProgress) {
    const courses = window.state?.courses || [];
    const classes = window.state?.classes || [];
    const progressMap = await (preloadedProgress || loadHomeCourseProgressMap());
    const summaries = window.state?.homeClassSummary || new Map();
    renderHomeGreeting();
    renderHomeTokens().catch(() => {});

    const leadBox = document.getElementById("home-continue");
    const weekBox = document.getElementById("home-week");
    const block = document.getElementById("home-classes-block");
    const grid = document.getElementById("home-classes");
    if (!leadBox || !weekBox || !block || !grid) return;
    const lead = renderHomeLead(leadBox, classes, courses, summaries);
    renderHomeWeek(weekBox, classes, courses, progressMap || new Map(), summaries);
    leadBox.parentElement.classList.toggle("is-single", weekBox.hidden);

    const rest = classes.filter((cl) => cl !== lead);
    block.hidden = !rest.length;
    document.getElementById("home-today-title").textContent = homeT(lead ? "cms.homeDash.otherClasses" : "cms.homeDash.classesTitle");
    grid.innerHTML = rest.map((cl) => homeClassCard(cl, summaries.get(String(cl.id)))).join("");
    wireProgressButtons(leadBox);
    wireProgressButtons(grid);
  };

  // The teacher's autoclass tokens (worker/autoclass-tokens.js), read once per page. Hidden when
  // autoclass is off, or for a teacher who has never had any.
  let homeTokens = null;
  async function renderHomeTokens() {
    const box = document.getElementById("home-tokens");
    if (!box || typeof api !== "function") return;
    if (!homeTokens) homeTokens = api("/api/autoclass/tokens/me").catch(() => null);
    const data = await homeTokens;
    const a = data?.account;
    const ledger = data?.ledger || [];
    if (!a || (!a.balance && !a.effectiveMonthly && !ledger.length)) {
      box.hidden = true;
      return;
    }
    const date = (iso) => new Date(iso).toLocaleDateString(homeLocale(), { year: "numeric", month: "short", day: "numeric" });
    const rows = ledger
      .slice(0, 10)
      .map((row) => `<li><span>${escapeHtml(date(row.at))}</span><span>${escapeHtml(homeT(`cms.tokens.kind.${row.kind}`))}${row.note ? ` · ${escapeHtml(row.note)}` : ""}</span><strong>${row.amount > 0 ? "+" : ""}${row.amount}</strong></li>`)
      .join("");
    box.innerHTML = `<div class="home-tokens-head">
        <div><h2>${escapeHtml(homeT("cms.tokens.title"))}</h2><p class="home-tokens-balance">${escapeHtml(homeT("cms.tokens.balance", { count: a.balance }))}</p></div>
        <p class="hint">${escapeHtml(homeT("cms.tokens.month", { left: a.allowanceLeft, monthly: a.effectiveMonthly }))}${a.extra ? ` · ${escapeHtml(homeT("cms.tokens.extra", { extra: a.extra }))}` : ""}<br>${escapeHtml(homeT("cms.tokens.refill", { date: date(`${a.nextRefill}T00:00:00+08:00`) }))}</p>
      </div>
      <p class="hint">${escapeHtml(homeT("cms.tokens.help"))}</p>
      <details class="home-tokens-history"><summary>${escapeHtml(homeT("cms.tokens.history"))}</summary>${rows ? `<ul>${rows}</ul>` : `<p class="hint">${escapeHtml(homeT("cms.tokens.noHistory"))}</p>`}</details>`;
    box.hidden = false;
  }

  // One class on the home page: where it stopped, 上堂 to carry on, and its progress page.
  function homeClassCard(cl, sum) {
    const next = sum?.next;
    let text = homeT("cms.homeDash.noCourse");
    if (!sum) text = homeT("cms.homeDash.noProgress");
    else if (sum.allDone) text = homeT("cms.homeDash.allDone");
    else if (next && next.started && next.lastSectionTitle) text = `${next.name} · ${homeT("cms.homeDash.lastSection", { section: next.lastSectionTitle })}`;
    else if (next && next.started) text = homeT("cms.homeDash.nextCourse", { course: next.name });
    else if (next) text = homeT("cms.homeDash.start", { course: next.name });
    const last = formatHomeDate(sum?.lastHostAt);
    const facts = [
      typeof cl.studentCount === "number" ? homeT("cms.homeDash.studentsN", { n: cl.studentCount }) : "",
      sum ? (last ? homeT("cms.homeDash.lastHost", { date: last }) : homeT("cms.homeDash.noHost")) : "",
      next?.started ? exerciseLine(next) : "",
    ].filter(Boolean);
    return `<article class="paper home-class-card">
      ${ringMarkup(sum?.allDone ? 100 : next?.percent || 0)}
      <div class="home-class-text">
        <h3>${escapeHtml(cl.name)}</h3>
        <p class="home-class-next">${escapeHtml(text)}</p>
        <p class="hint">${escapeHtml(facts.join(" · "))}</p>
      </div>
      <div class="home-class-actions">
        <button class="btn ghost" type="button" data-progress="${escapeHtml(String(cl.id))}">${escapeHtml(homeT("cms.homeDash.viewDashboard"))}</button>
        ${next ? `<a class="btn btn-teach" href="${escapeHtml(hostLink(cl, next))}">${hostIcon}${escapeHtml(homeT("cms.homeDash.host"))}</a>` : ""}
      </div>
    </article>`;
  }

  // Class progress page, under the course cards: the class's recent lessons (one Host room each)
  // and every student's points, roster students with none included.
  let classDetailFor = null;
  window.renderClassDetail = async function renderClassDetail(classId, courses) {
    const box = document.getElementById("cms-class-detail");
    if (!box) return;
    classDetailFor = classId;
    if (classId == null) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    document.getElementById("class-recent-title").textContent = homeT("cms.classDash.recentTitle");
    document.getElementById("class-students-title").textContent = homeT("cms.classDash.studentsTitle");
    document.getElementById("class-students-hint").textContent = homeT("cms.classDash.studentsHint");
    const recentEl = document.getElementById("class-recent");
    const studentsEl = document.getElementById("class-students");
    const loading = `<p class="hint">${escapeHtml(homeT("cms.classDash.loading"))}</p>`;
    recentEl.innerHTML = loading;
    studentsEl.innerHTML = loading;
    let data = { students: [], scores: [] };
    try {
      data = await api(`/api/scores?classId=${encodeURIComponent(classId)}`);
    } catch {
      /* the page still shows the roster */
    }
    if (String(classDetailFor) !== String(classId)) return; // another class was picked meanwhile
    const courseNames = new Map((courses || []).map((c) => [Number(c.courseId), c.name]));
    renderClassRecent(recentEl, data.scores || [], courseNames);
    const classItem = (window.state?.classes || []).find((c) => String(c.id) === String(classId));
    renderClassStudents(studentsEl, data.students || [], classItem?.studentList || []);
  };

  function renderClassRecent(box, scores, courseNames) {
    const rooms = new Map();
    for (const record of scores) {
      const key = record.roomId || record.savedAt;
      const room = rooms.get(key) || { at: record.savedAt, courseId: record.courseId, students: new Set(), exercises: new Set(), total: 0, count: 0 };
      if (record.savedAt < room.at) room.at = record.savedAt;
      room.students.add(String(record.studentUserId));
      room.exercises.add(String(record.exerciseId));
      room.total += Math.max(0, Number(record.score) || 0);
      room.count += 1;
      rooms.set(key, room);
    }
    const list = [...rooms.values()].sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 5);
    if (!list.length) {
      box.innerHTML = `<p class="hint">${escapeHtml(homeT("cms.classDash.recentEmpty"))}</p>`;
      return;
    }
    box.innerHTML = list
      .map((room) => {
        const when = room.at ? new Date(room.at).toLocaleString(homeLocale(), { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";
        const course = courseNames.get(Number(room.courseId)) || "";
        const line = homeT("cms.classDash.recentLine", {
          students: room.students.size,
          exercises: room.exercises.size,
          avg: Math.round(room.total / Math.max(1, room.count)),
        });
        return `<article class="paper progress-item class-recent-item"><strong>${escapeHtml([when, course].filter(Boolean).join(" · "))}</strong><span class="hint">${escapeHtml(line)}</span></article>`;
      })
      .join("");
  }

  function renderClassStudents(box, scored, roster) {
    const rows = new Map();
    for (const student of roster) {
      rows.set(String(student.id), { name: student.fullName || student.username || `#${student.id}`, total: 0, exercises: 0, last: null });
    }
    for (const student of scored) {
      const key = String(student.studentUserId);
      const row = rows.get(key) || { name: student.displayName || `#${key}`, total: 0, exercises: 0, last: null };
      row.total = student.totalScore || 0;
      row.exercises = student.exerciseCount || 0;
      row.last = student.lastScoreAt || null;
      if (!row.name && student.displayName) row.name = student.displayName;
      rows.set(key, row);
    }
    const list = [...rows.values()].sort((a, b) => b.total - a.total || String(a.name).localeCompare(String(b.name)));
    if (!list.length) {
      box.innerHTML = `<p class="hint">${escapeHtml(homeT("cms.classDash.studentsEmpty"))}</p>`;
      return;
    }
    const head = ["colName", "colTotal", "colExercises", "colLast"].map((k) => `<th>${escapeHtml(homeT(`cms.classDash.${k}`))}</th>`).join("");
    const body = list
      .map((row) => `<tr><td>${escapeHtml(row.name)}</td><td>${row.total}</td><td>${row.exercises}</td><td>${escapeHtml(formatHomeDate(row.last) || homeT("cms.classDash.never"))}</td></tr>`)
      .join("");
    box.innerHTML = `<table class="class-students-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
  }

  // A new language redraws the home page with what it already has (no new requests).
  window.LangoI18n?.onChange?.(() => {
    const map = window.state?.homeCourseProgress;
    if (map && window.state?.coursesLoaded) window.renderCmsHomeWidgets(Promise.resolve(map)).catch(() => {});
    if (classDetailFor != null && !document.getElementById("cms-class-detail")?.hidden) {
      window.renderClassDetail(classDetailFor, window.state?.dashboardCourses || []).catch(() => {});
    }
  });

  function wireComingSoonInteractions() {
    document.getElementById("community-main")?.addEventListener("mousedown", (e) => {
      e.preventDefault();
      showComingSoonToast("Category filters");
    });
    document.getElementById("community-sub")?.addEventListener("mousedown", (e) => {
      e.preventDefault();
      showComingSoonToast("Category filters");
    });
  }

  function wireSidebarNav() {
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", (event) => {
        event.preventDefault();
        if (!window.state?.token) return;
        const nav = btn.dataset.nav;
        if (nav === "home" && typeof enterHome === "function") enterHome();
        else if (nav === "courses" && typeof enterCourseList === "function") enterCourseList();
        else if (nav === "community" && typeof enterCommunity === "function") enterCommunity();
        else if (nav === "progress" && typeof enterDashboard === "function") enterDashboard();
        syncSidebarNav(nav);
      });
    });
  }

  // Delegated, because the empty states on Home are drawn later than this runs.
  function wireHomeQuickActions() {
    document.addEventListener("click", (event) => {
      const btn = event.target.closest?.("[data-home]");
      if (!btn || !window.state?.token) return;
      const map = { create: "new-course", edit: "courses", community: "community", progress: "progress" };
      if (typeof handleHomeAction === "function" && map[btn.dataset.home]) {
        handleHomeAction(map[btn.dataset.home]);
      }
    });
  }

  function wireCoursesTabs() {
    const tabs = document.getElementById("courses-tabs");
    if (!tabs) return;
    tabs.addEventListener("click", (event) => {
      const tab = event.target.closest("[data-courses-tab]");
      if (!tab) return;
      if (!window.state) return;
      window.state.coursesTab = tab.dataset.coursesTab || "all";
      tabs.querySelectorAll(".courses-tab").forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
      if (typeof renderCourseList === "function") renderCourseList();
    });
  }

  function wireTemplatesTabs() {
    const tabs = document.getElementById("templates-tabs");
    if (!tabs) return;
    const minePanel = document.getElementById("templates-mine-panel");
    const communityPanel = document.getElementById("templates-community-panel");
    tabs.addEventListener("click", (event) => {
      const tab = event.target.closest("[data-templates-tab]");
      if (!tab) return;
      const isMine = tab.dataset.templatesTab === "mine";
      tabs.querySelectorAll(".templates-tab").forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
      if (minePanel) minePanel.hidden = !isMine;
      if (communityPanel) communityPanel.hidden = isMine;
      if (isMine) showComingSoonToast("My templates");
      else if (typeof renderCommunityList === "function") renderCommunityList();
    });
  }

  // Every .menu with a [data-menu] button: click opens it, a click outside or Escape closes it.
  // Clicks inside the settings panel keep it open, so the text size can be tried a few times.
  function wireMenus() {
    const menus = [...document.querySelectorAll(".menu")].filter((menu) => menu.querySelector("[data-menu]"));
    const set = (menu, open) => {
      menu.classList.toggle("open", open);
      menu.querySelector("[data-menu]").setAttribute("aria-expanded", open ? "true" : "false");
    };
    menus.forEach((menu) => {
      menu.querySelector("[data-menu]").addEventListener("click", () => {
        const open = !menu.classList.contains("open");
        menus.forEach((other) => set(other, other === menu && open));
      });
      menu.querySelector(".menu-list")?.addEventListener("click", (event) => {
        if (!menu.querySelector(".settings-panel") && event.target.closest("a, button")) set(menu, false);
      });
      menu.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || !menu.classList.contains("open")) return;
        event.stopPropagation();
        set(menu, false);
        menu.querySelector("[data-menu]").focus();
      });
    });
    document.addEventListener("click", (event) => {
      menus.forEach((menu) => {
        // A redraw can remove the clicked option before this runs; that click was still inside.
        if (event.target.isConnected && !menu.contains(event.target)) set(menu, false);
      });
    });
  }

  // "Section from your files" on Home. The panel stays open while it holds files, and dragging a
  // file anywhere over Home opens it.
  function wireHomeUploadToggle() {
    const button = document.getElementById("home-upload-toggle");
    const block = document.getElementById("home-upload-block");
    const screen = document.getElementById("screen-cms-home");
    if (!button || !block) return;
    const set = (open) => {
      block.hidden = !open;
      button.setAttribute("aria-expanded", open ? "true" : "false");
    };
    window.openHomeUpload = () => set(true);
    button.addEventListener("click", () => {
      set(block.hidden);
      if (!block.hidden) document.getElementById("home-dropzone")?.focus();
    });
    screen?.addEventListener("dragenter", (event) => {
      if ([...(event.dataTransfer?.types || [])].includes("Files")) set(true);
    });
  }

  window.syncSidebarNav = function syncSidebarNav(screenId) {
    // The course editor belongs to My courses.
    const navKey = { list: "courses", edit: "courses", dashboard: "progress" }[screenId] || screenId;
    document.querySelectorAll(".sidebar-nav .nav-link").forEach((link) => {
      const active = link.dataset.nav === navKey;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  };

  document.addEventListener("DOMContentLoaded", () => {
    wireSidebarNav();
    wireHomeQuickActions();
    wireComingSoonInteractions();
    wireCoursesTabs();
    wireTemplatesTabs();
    wireMenus();
    wireHomeUploadToggle();
  });
})();
