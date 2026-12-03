# React Native（App + Web）plan

狀態：草案，未開工。日期：2026-11-30
取代：[react-web-migration-plan.md](react-web-migration-plan.md)（Join 唔再用 Vite DOM）、
擴展：[host-app-plan.md](host-app-plan.md)（Host 部分照用）

## 1. 決定（2026-11-30 已確認）

- 一套 code：**Expo（React Native）+ react-native-web**。
- **Host 獨立一個 app**（`apps/host`）：Apple TV、Android TV、iPad、Android tablet，加 Web（`/host.html`）。
- **Join 唔另出 app**：
  - 有帳戶嘅學生：Join 做成一個 module，放入 **Lango 3.0**（學生 app）。
  - Guest：掃 QR 開 Web（`/join.html`），唔使裝 app、唔使登入。
  - 兩邊共用 `packages/join`（RN component + `usePlayerRoom`），Web 用 react-native-web 渲染。
- 點解唔合埋一個 app：用家唔同（老師 / 大屏 vs 學生手機）、Host 要 TV build 同 D-pad、
  Lango 3.0 已經係學生入口，加 Join 落去學生唔使多裝一個 app；分開 release 唔互相拖。
- CMS、admin、log、session 小頁：**留 Web**，用 Vite React（DOM）或者暫時留舊頁。
- 已有 Apple、Google developer 帳戶同 EAS 方案。
- 後端唔郁：`/api/*`、`/api/room/:code/ws`、room event、D1、R2。
- Web build 用 `expo export -p web`，放 Worker assets，URL 唔變（QR、分享連結照用）。

## 2. Repo 結構（npm workspaces）

```
packages/core/       TS，冇 UI：API client、roomSocket（由 room-ws.js 轉）、
                     useHostRoom / usePlayerRoom reducer、room event types、
                     i18n 字典、exercise-utils、auth / token
packages/ui/         RN 共用 component：計時器、排行榜、按鈕、variant 主題
packages/ui-tokens/  顏色、字級、spacing、default / hk-elderly
packages/join/       Join module（畫面 + usePlayerRoom），俾 Lango 3.0 同 guest web 用
apps/host/           Expo（tvOS、Android TV、iPad、Android tablet、web）
apps/join-web/       細 Expo web shell，只係包住 packages/join（guest 用）
web/                 Vite React（CMS 等，之後先做）
worker/              唔郁
```

## 3. 要做嘅嘢

### Phase 0 — 地基（約 1–1.5 週）
1. 開 monorepo、TS、ESLint、Vitest / Jest。
2. `packages/core`：搬 `common.js`、`room-ws.js`（帶埋 `tests/room-ws.test.js`）、`i18n*.js`、`exercise-utils.js` 做 ES module。
3. `apps/host` 開 Expo + expo-router + `react-native-tvos`；`apps/join-web` 開 Expo web。
4. `packages/join` 用 Lango 3.0 一樣嘅版本（見第 5 節），喺 Lango 3.0 試裝一次。
5. 所有 target 跑到空白頁，連 room WS 收到 ping/pong。
6. **效能關卡**：react-native-web 喺學校舊 iPad Safari、長者平價 Android Chrome 量 bundle size 同 FPS。
   Join web 目標 < 200KB gz。唔過就 Join web 退返 Vite DOM，只共用 `packages/core`。
7. Worker：Web build 部署到 preview 路徑（`/host-next/`、`/join-next/`），`wrangler.jsonc` assets 配合。

### Phase 0 進度（2026-11-30）

已做（全部喺 `rn/`，自己一個 npm workspace，唔影響 root 同 Worker 嘅 deploy）：
- `rn/packages/core`：`roomSocket.ts`（由 `room-ws.js` 轉，加咗 `pong` event、app 用嘅 wake source）、
  房號、join link、server clock、i18n。13 個 test 過（包括 `tests/room-ws.test.js` 全部 case）。
- i18n：`npm run sync:i18n` 由 `public/i18n*.js` 生成 `src/i18n/messages/<locale>.ts`，舊頁同新 app 共用同一份字串。
- `rn/packages/ui`：design token（default、hk-elderly 7:1）、`ThemeProvider`、`useRoomConnection`、連線測試畫面。
- `rn/packages/join`：`<JoinRoom />` 入口（暫時只係連線測試）。
- `rn/apps/host`：Expo SDK 57 + expo-router + `@react-native-tvos/config-tv`，名 Lango Class。
- `rn/apps/join-web`：guest web shell。
- 成個 workspace 用 `react-native-tvos@0.86.3-0`（即係 RN 0.86.3 加 TV），用 npm `overrides` 統一一份 React Native。
  `packages/join` 只係 peer-depend `react-native 0.86.x`，Lango 3.0 照用正常 react-native。
- Worker：`/host-next/*`、`/join-next/*` 返 app 頁（`worker/index.js` `rnPreviewPage`）；
  `npm run build:web`（喺 `rn/`）build 完 copy 去 `public/host-next`、`public/join-next`（gitignore 咗）。
- 本機 `wrangler dev` 驗證：host web 同 guest join web 都連到 room WS，收到 pong；舊 `/host.html`、`/join.html` 照常。
- Bundle（gzip）：guest join web 112 KB（目標 < 200 KB），host web 297 KB。

未做：
- iPad native：EAS project `@lango.hk/lango-class` 開咗；iOS simulator build（profile `simulator`）**build 成功**，
  但未喺 simulator 行過（呢部 Mac 冇 Xcode）。`.easignore` 令 EAS 只上傳 `rn/`（138 KB）。
- Android tablet / tvOS / Android TV native build 未做。
- 喺 Lango 3.0 試裝 `packages/join`。
- 舊 iPad Safari、平價 Android 實機效能測試。
- 部署 preview 路徑上 production（要你講 yes）。

### Phase 1 — Join module（約 2–3 週）
- 寫喺 `packages/join`，對外只出一個 `<JoinRoom code? token? guest? />` 入口同 callback（入房、完結、出錯）。
- Guest：只要 PIN 同名；登入學生：Lango 3.0 傳 token，名同頭像自動帶入，分數可以入學生紀錄。
- `usePlayerRoom` reducer：phase、題目、timer、分數、重連。
- 畫面：入房（PIN / 名）、候場、MC / Fast MC / Buzz In / 開放題 / 投票 / 反應 / tutor / spell、
  答完 / 對 / 錯、排行榜、完結（`join.js`、`join-room-quiz.js`、`join-*.js`）。
- `/react-components/Player*.jsx` 做設計參考，DOM 唔用得，要改寫做 RN。
- hk-elderly 用 variant 主題，**先讀 `docs/autoclass-lesson-rules.md`**；7:1 對比、觸控 ≥ 64px、reduced motion。
- Lango 3.0 專有：深層連結（QR → 有 Lango 3.0 就開 app 入房，冇就開 guest web）、
  螢幕常亮（`expo-keep-awake`，取代 `join-awake.js`）、推送通知（之後）。
- Guest web：唔使登入；完結畫面可以加「下載 Lango 3.0」入口。

### Phase 1 進度（2026-11-30）

已做（第 1、2 步：狀態層 + MC 主線）：
- `packages/core/src/room/`：room event type、exercise 類型、`playerReducer`（跟 `join.js` + `join-room-quiz.js`），9 個 test。
- `packages/join/src/usePlayerRoom.ts`：同舊頁一樣用兩條 room socket（session 同 quiz，因為每條 socket 喺 server 得一個 role），
  quiz 座位每 2.5 秒重試、斷線自動重新入房、按 server 時間計倒數。
- 畫面：入房（房號 + 名，QR 冇名會建議一個）、等候、睇大屏、MC / Fast MC 題目（讀題時只睇唔撳）、答啱 / 差少少 / 時間到、
  排行榜（前 5 + 自己）、本輪完成（答對 n / 總數、全班總分）、Fast MC 逐題結果、課堂完咗。
- 長者模式跟房間（host 揀 elderly 就自動轉）：廣東話、7:1 對比、64pt、一欄答案、冇 A/B 字母、頂部「你係：名」唔遮內容。
- `rn/scripts/fake-host.mjs`：本機扮老師開房跑 MC（要 `worker-dev-login`）。
- 本機 Worker 實測：elderly 房 MC 三題（答啱、冇答、答錯）同 default 房 Fast MC 三題，由入房到課堂完咗都啱。
- Guest join web bundle 142 KB gzip。

已做（第 3 步：其他題型）：
- 錄音：`packages/join/src/audio/`。Web 用 AudioWorklet（舊瀏覽器用 ScriptProcessor）；iOS / Android 用 expo-audio 嘅
  `useAudioStream` 攞 PCM。兩邊都轉做 16 kHz 單聲道 WAV（同舊頁一樣），所以 Android 都可以評「跟住讀」。
  `JoinRoom` 有 `useRecorder` prop，Lango 3.0 可以傳自己個錄音。
- `activities/`：搶答（搶、等 Tommy 講完先開錄音、最多等 30 秒、交答案、再試）、全班作答（窗口倒數、冇聲提示、
  結果同評分；熱身同跟住讀只講多謝）、投票、串字比賽、反應（一粒圓掣）、問 Tommy（只喺睇大屏時出）。
- `rn/scripts/fake-host-activities.mjs`：本機扮老師跑睇片（反應、問 Tommy、投票、串字）、搶答、全班作答。
- 本機 Worker 實測（elderly 房，用假咪聲）：反應、投票、串字（啱、錯、時間到、答案）、搶答錄音交到 server 並評分、
  全班作答錄音交到 server、轉文字、評分同 Tommy 回饋都出到。問 Tommy 喺 browser pane 冇咪，只試到「用唔到咪」。

已做（第 4 步之一：裝置）：
- 入房後客氣咁問一次咪（`activities/useMicCard.ts`、`MicCard`）：只喺等候、睇大屏、結果頁出，唔會遮住題目。
  封咗咪嘅話，Web 叫佢去瀏覽器設定，app 有「去設定」掣（返嚟會再查）。Recorder 多咗 optional 嘅
  `permission()` / `requestPermission()`；Lango 3.0 自己個 recorder 冇呢兩個就唔出卡。
- 記住座位（`device/seatStore.ts`）：Web 用舊頁同一個 localStorage key，重新載入（唔帶名都得）自動返同一個座位，
  唔會再「名已經有人用」；完堂或者入唔到就清走。App 預設只記喺 memory，Lango 3.0 可以傳 `seatStore`。
- 螢幕常亮（`device/useKeepAwake`）：Web 用 Wake Lock（tab 返嚟或者撳一下再攞），app 用 `expo-keep-awake`；入咗房先開，完堂就收。
- Guest 完堂頁「下載 Lango 3.0」卡：`appDownloadUrl` prop，join web 用 `EXPO_PUBLIC_LANGO_APP_URL`，未設定就唔出。
- Host app 加咗 `/join` 測試頁、expo-audio、expo-updates；iOS TestFlight build 4 上咗，Android preview APK 有。
- 本機 Worker 實測（elderly 房，390px）：咪卡（封咗、問、搞掂）、重新載入返座位、完堂清座位同下載卡。

未做：
- Native 錄音、咪卡、常亮未喺真機試（TestFlight / APK 已經有）。
- QR 開 app：要喺 class.lango.ai 放 `apple-app-site-association` 同 `assetlinks.json`（要 Lango 3.0 嘅 bundle ID / package、
  SHA256），Lango 3.0 加 associated domains 同處理 `/join` link；冇裝 app 就照開 guest web。
- 喺 Lango 3.0 試裝 `packages/join`。
- App Store / Play Store 下載 link（`EXPO_PUBLIC_LANGO_APP_URL`）。
- 音效、動畫、題目圖片實測、舊 iPad / 平價 Android 實機。

### Phase 2 — Host（約 3–4 週，跟 host-app-plan）
- Layout shell：sidebar、課程 grid、課程詳情、設定；TV D-pad focus。
- 課堂：等候室（QR、PIN）、章節旅程、MC / Fast MC / Buzz In / Video、結果、排行榜、開放題、投票。
  由 `host.js`（4.8k）+ `host-room-quiz.js`（2.6k）+ `host-open-answer.js` + `host-session.js` 拆。
- 播放：`lecture-player.js`、`slides-player.js` 轉 component；影片用 `expo-video`，TTS 用 `expo-av` / `expo-audio`。
- Autoclass 頁（`autoclass.js` 2.3k）入 host app，跟 lesson rules。
- 驗收：`stress:20x20` 通過；新舊 host 同一間房結果一樣。

### Phase 2 進度（2026-12-01）

已做（第 1 步：登入到等候室，iPad 先）：
- `packages/core/src/host/`：`api.ts`（登入、班表、開房 / 關房、課程、host 進度，同 `host.js api()` 一樣帶 token 同 teacher id）、
  `course.ts`（章節排序、上一節做完先開、揀開始嗰節）、`lobby.ts`（名單：已入房 → 訪客 → 未入），4 個 test。
- `packages/ui/src/QrCode.tsx`：用 `qrcode` 嘅純 JS 核心、用 View 畫，iPad / Android / TV / web 都得。
- `apps/host`：登入 → 揀班（即開房）→ 等候室（大 QR、房號、學生即時入房）→ 揀課程 → 章節（鎖住 / 做完 / 練習列表）。
  頂部有語言（廣東話、繁中、简中、English）同長者模式（會叫學生頁轉長者模式）。離開等候室要確認「結束課堂」。
  登入、設定同開緊嘅房會記住（web 用 localStorage，app 暫時只記喺 memory），重新載入返返同一間房。等候室保持螢幕常亮。
- QR 條 link 用 `EXPO_PUBLIC_LANGO_JOIN_PATH`（預設 `/join.html`，本機試用 `/join-next/`）；本機 Worker 會用 LAN 地址。
- `rn/scripts/seed-host-course.mjs`：本機開發帳戶整一個有 3 個章節嘅測試課程。
- 本機 Worker 實測（1180×820）：登入、班表、開房、學生入房即時出名（名單學生同訪客）、長者模式傳到學生頁、
  重新載入返同一間房、揀課程、章節鎖住、結束課堂（學生見到「課堂已結束」）。iOS bundle 砌到。

已做（第 2 步：MC / Fast MC）：
- `packages/core/src/host/quiz.ts`：由練習整題目（同 `mcQuizPayloadFromExercise` 一樣）、host 題目狀態（讀題 → 作答 → 結果兩步 → 排行），4 個 test。
- `apps/host`：章節入面揀練習 → 開始；大畫面顯示題目、倒數、答咗幾多人、答案分布、答對嘅同學、今輪同全班排行；
  Fast MC 自動跳題，最後出正確率榜。做完會記進度（`/api/host/progress`）。中途「停止」要確認，分數保留。
- 讀題：收到 `question_tts` 就播（web 用 Audio、app 用 expo-file-system + expo-audio），播完先發 `question_tts_done`。
- 其他練習（Buzz In、開放題、影片…）暫時鎖住，寫明要用網頁版 host。
- 本機 Worker 實測：MC 兩題（答啱 / 答錯）、Fast MC 兩題、停止、進度記低。本機冇 TTS，所以讀題聲未試。

已做（第 3 步：Buzz In、全班作答、影片）：
- 舊網頁 host 本身只有 MC、Fast MC、Buzz In、全班作答、影片（同 slides）；投票、串字、問 Tommy 只喺 autoclass 用，
  所以跟 autoclass 擺去第 4 步。
- `packages/core/src/host/activity.ts`：邊類練習 app 開到（`hostModeOf`）、Buzz In 大屏階段、全班作答嘅評分標籤，3 個 test。
- `apps/host/src/useExerciseRun.ts`：所有練習共用嘅開始（`start_next_exercise`）、完結（`end_room_exercise` 攞排行榜）同記進度。
- Buzz In（`app/buzz.tsx`）：Tommy 讀題 → 「準備好」→ 20 秒搶答 → Tommy 點名（播完先發 `buzzin_announcement_done`）
  → 學生錄音 → 播學生錄音同 Tommy 回饋 → 再試 / 跳過 → 顯示答案 → 下一題；冇人搶就 Lucky Draw。
- 全班作答（`app/open.tsx`）：讀題 → 開放作答（倒數）→ 結束作答 → 逐個評分同分數出現，可以播學生錄音 → 顯示答案 → 下一題。
- 影片（`app/video.tsx`）：`expo-video`（要重新 build），播放 / 暫停 / 完成；lecture.json 同 slides 仲係用網頁版 host。
- 完成後出今輪同全班排行榜（全班作答伺服器冇今輪榜，就只出全班榜）。
- 本機 Worker 實測（用 socket 扮學生交文字答案）：Buzz In 兩題、全班作答兩題（評分、+300 分）、影片（+200 分）、
  排行榜、Fruit 5/5 完成之後 Numbers 開咗。

- App 記住登入（`src/storage.native.ts`）：老師登入（有 token）放 Keychain / Keystore（`expo-secure-store`），
  語言、長者模式同開緊嘅房放 app 自己嘅檔案。iOS build 5 已送 TestFlight，Android preview APK 已 build。

- 第 4 步第 1 部分，autoclass 影片同 MC 題（`app/autoclass.tsx`、`src/useAutoclass.ts`，核心喺
  `packages/core/src/autoclass/`，3 個 test）：等候室撳「自動課堂」→ 輸入課堂 id → 由出片嘅伺服器攞 cues
  （`EXPO_PUBLIC_LANGO_LESSON_ORIGIN`，預設 app 自己個 origin）→ 播片；`previewAt` 起手機睇到題目，
  `at` 停片開放作答（每個答案「啪」一聲，全部答晒有 fanfare）→ 手機返「睇大屏」，片播到 `result.at`
  → 結果頁（第 1 頁每個選項嘅棒形圖，第 2 頁答啱嘅名同 Tommy 嘅句子、`result_cheer` 讀名、掌聲）→ 繼續；
  完咗出全班分數。投票、串字、跟讀、問 Tommy 暫時照播片跳過。
- 本機實測：kids-trivia-1-animals（class.lango.ai 出嘅片，經本機 CORS proxy），May 答啱 → 結果頁有 May
  同 Tommy 句子 → 片繼續 → 跳過其餘題 → 「課堂完成！」排行榜 May 300 分；手機見到題目、睇大屏同完結榜。
  網頁版讀 class.lango.ai 嘅 cues 要 CORS（而家冇），iPad / Android app 冇呢個問題。

- 第 4 步第 2 部分，開放題（`cue.ask`，核心喺 `packages/core/src/autoclass/ask.ts`，1 個 test）：停片 →
  全班作答（`start_openanswer_round`、`open_openanswer_window`）→ 每個答案「啪」一聲 → 收答案、等評分
  （「Tommy 睇緊大家嘅答案…」，最多 20 秒）→ 片繼續 → 結果頁：第 1 頁答案同「答到 / 答到少少 / 下次再嚟」
  棒形圖，第 2 頁答啱嘅名、Tommy 句子、讀名，再讀幾個學生嘅答案（`openanswer_highlights`）。
  熱身同分享（`warmup` / `open`）唔評分：學生講嘢時名彈出嚟，結果頁只有 Tommy 讀幾個答案；冇人講就唔出頁。
- 本機實測（用 socket 扮學生交文字答案）：熱身、章魚心臟題（Pat 答啱 → 第 2 頁有 Pat、讀名、讀答案）、
  分享題，三種都行到；手機之後返「睇大屏」。

- 第 4 步第 3 部分（核心喺 `packages/core/src/autoclass/race.ts` 同 `ask.ts`，2 個 test）：
  - 跟讀（`cue.speak`）：同開放題同一個流程，練習模式（「好叻 / 差少少 / 有試過」），用 `speakAnalysis` 嘅句子，
    第 2 頁「🌟 講得好好」。
  - 投票（`cue.poll`）：停片，片上面畫投票（`start_poll` → `poll_votes` → `end_poll`），棒係佔全班嘅比例，
    Tommy 嘅問題同多謝係另外嘅 mp3；全部人投完或者夠鐘就收，留 4 秒，冇結果頁。
  - 串字比賽（`cue.spell`）：`start_spellrace` → `spell_progress`（數串啱幾多個字）→ `end_spellrace`，
    分數加入全班總分；結果頁第 1 頁有最難嘅字，第 2 頁「🏆 串字高手」同每人串啱幾多個。
- 本機實測 animal-homes（扮學生 Pat）：投票、串字（Pat 串啱 2 個，最難係 burrow）都行到；跟讀嘅結果頁
  （冇人講）行到，但跟讀一定要真錄音，文字答案伺服器唔收，所以「有人講」嗰種未試到。

- 第 4 步第 4 部分，問 Tommy（核心喺 `packages/core/src/autoclass/tutor.ts`，1 個 test）：開堂 `set_tutor`
  開手機嘅舉手掣（最多 `maxAnswers` 條，數埋等緊嘅），大屏顯示「✋ 某某有問題想問」；`tutor_answer` 到咗就排隊，
  等靜嘅位先播：`tutor.breaks`、題目停片之前、結果頁完咗之後。播嘅時候片停，卡出「某某問」→ 開場白 →
  Tommy 讀問題 → 答案逐字亮（跟住聲）→ 收尾白 → 片繼續；可以跳過，最長 75 秒。分組（其他地方嘅答案）未做。
- 原生 `playUrl` 而家播到 `data:` 聲音（先寫入 cache 檔）：之前 iPad 上 Tommy 讀名多謝同讀學生答案會冇聲。
- 本機實測 animal-homes（扮學生交文字問題）：Lee 嘅答案喺熱身結果頁之後播，Joy 嘅喺 57.4 秒嘅靜位播，
  Kim 嘅喺跟讀題停片之前播、按跳過即收，之後跟讀照開。
- 第 4 步外觀同聲音（核心喺 `packages/core/src/autoclass/look.ts`，1 個 test；app 喺 `src/useLessonLook.ts`、
  `src/audio/loop*.ts`）：背景音樂（隨機 BGM_1/BGM_2，Tommy 講嘢時降到 4 成，播片時靜，🎵/🔇 掣）；
  可揀背景色或相（課室、草地，可模糊）；設定記喺本機。透明底片（`videoAlpha`）只係 web（非 Safari）先播到，
  iPad 同 Android 播唔到 WebM，所以 native 照播普通片、背景只喺片外見到。Tommy 表情（neutral/happy/excited）
  轉咗做有透明嘅動態 WebP（`assets/tommy/`，每個約 1 MB），用 expo-image 顯示；結果頁圓餅圖用 react-native-svg。
  expo-image 同 react-native-svg 係 native module，要出新 build 先用到。

- 第 4 步分組，即係幾個地方同時上同一課（核心喺 `packages/core/src/autoclass/group.ts`，1 個 test）：
  開課時可以打組號，留空就用同 `public/autoclass-group-code.js` 一樣嘅計法，自動連今日上同一課嘅地方，
  打 off 就唔連。連到之後台上顯示「已連 N 個地方 · 組 1234」，連唔到就顯示原因同「再試」，上堂照上。
  斷線重連會返返同一組。自己冇答案等緊嘅時候，每 20 秒問一次組（`group_pull`），揀到其他地方嘅答案就喺下一個
  靜位播，最多 `tutor.watchMax`（預設 3）個，等超過 3 分鐘就唔播；其他地方嘅答案唔計入自己嘅 `maxAnswers`。
- 本機實測：扮老師開 B 房連組 5026，扮學生 Mei 喺 B 房問 Tommy；A 房（新 app web）留空組號，自動連到
  「已連 2 個地方 · 組 5026」，開課後喺暖身題停片之前播咗 Mei 嘅問題同答案，播完照開暖身題。

- 等候室（`app/waiting.tsx`，核心喺 `packages/core/src/host/lobby.ts`，1 個 test）：「倒數開始 05 : 00」鐘，
  有圈慢慢減，最後 10 秒每秒跳一下；開房就有背景音樂（音量 0.2，同 `public/host.js` 一樣），🎵/🔇 掣喺底；
  學生入房嗰陣個名彈出嚟，上面出「某某加入咗」4 秒；系統開咗減少動態就唔彈。音樂抽咗做 `src/useBgm.ts`，
  等候室同自動課堂共用，開定熄記喺本機同一個設定。

- Slides 同 lecture（核心喺 `packages/core/src/host/activity.ts`，1 個 test）：
  - Slides（`app/slides.tsx`）用原生重寫，同 `public/slides-player.js` 一樣：撳「下一頁」或者撳張 slide 出下一點，
    出晒先轉頁；有旁白嗰頁一入就出晒啲點，讀完等 1.5 秒自動轉頁；圓點跳頁、「第 n / total 頁」；到尾「完成」變主掣。
    張 slide 嘅大細跟畫面高度，iPad 橫向放得落。
  - Lecture（`app/lecture.tsx`）：lecture.json 係 HTML 加 GSAP，原生行唔到，所以照用網站嘅
    `lecture.html?src=…`：web 用 iframe，iPad 用 `react-native-webview`（native module，要出新 build）。
  - 本機實測：喺 dev 課程 -5 加咗一節「Slides test」（只係本機資料）。slides 逐點出、旁白頁自動去到尾、完成後出總分；
    lecture 喺框入面播到。本機用正式網站嘅 lecture.json 會「Failed to fetch」，因為 uploads 冇 CORS；
    正式網站上 lecture 同 lecture.html 喺同一個網站，所以冇呢個問題（本機用 8792 proxy 試過播到）。

- TV focus（`src/kit.tsx`、`src/exerciseKit.tsx`）：所有掣、卡、chip 都 focus 得；TV 上 focus 時有 4px 框、
  放大 8% 同陰影；TV 四邊留安全邊（左右 5%、上下 3%）；每頁主掣用 `hasTVPreferredFocus`（等候室「開始」、
  章節「開始練習」、自動課堂「開始上堂」、slides「下一頁」）；遙控器 Back（Android TV）同 Menu（Apple TV）
  經 `useBackButton` 去返頁面自己嘅返回：練習入面彈「停止？」確認，等候室彈「結束呢堂？」。Apple TV 嘅 Menu
  只喺有返回嘅頁先截，第一頁照返主畫面（Apple 規定）。web 用鍵盤 Tab 都見到 focus 框。
- QR 配對登入（Worker `worker/pairing.js` + `migrations/0004_device_pairings.sql`，2 個 test；app
  `src/PairPanel.tsx`、`app/pair.tsx`、`src/LoginForm.tsx`，core 1 個 test）：TV 登入頁直接出 QR 同 8 位配對碼
  （冇 0/O、1/I），唔使用遙控打字；其他機喺登入頁撳「用手機登入」都得。手機掃 QR 開 `/host-next/pair?code=…`，
  未登入就喺度登入，撳「確認」；TV 每 2 秒問一次，收到就自己登入。配對碼 10 分鐘過期；
  TV 靠自己先知嘅 pairId 收登入資料，只收得一次；伺服器用驗過嘅帳戶同 token，唔信手機傳嚟嘅。
  本機實測兩個方向都得（假 TV + 瀏覽器手機；瀏覽器 TV + 假手機，TV 自動去咗揀班頁）。
  **正式網站要用，要喺 D1 跑 migration 0004 再 deploy Worker**，要你話得先做。

- 學生手機外觀（主題），同 web 一樣有三種：「普通」有 `Quick Questions - question.png` 相做底加暖色；
  「mist」淨淺藍底；「長者」淺藍底加大字（`hk-elderly` 嘅 page 由白色改咗做 #EAF1FF，卡照白，7:1 對比冇變）。
  Lango 3.0 傳 `variant` 強制外觀時唔出相。自動課堂頁加咗「學生手機：課堂預設／普通／淺藍底／長者」
  （core `phonesTheme`，1 個 test），記喺本機；揀咗即刻用 `host_session` 通知手機，斷線重連後再講一次，
  離開自動課堂就變返老師平時嘅外觀。本機實測：學生頁跟住轉普通 → 淺藍底 → 長者，離開後變返普通。

未做：
- Android tablet、tvOS、Android TV native build。
- 正式網站 lesson cues 嘅 CORS header：代碼改咗（`worker/autoclass-api.js` publishedCues 加 `access-control-allow-origin: *`，
  cues 本身係公開嘅），未 deploy。

### Phase 3 — 動畫同媒體（同 Phase 1–2 並行）
- GSAP（`lango-gsap.js` 1.9k）native 用唔到 → Reanimated；Lottie → `lottie-react-native`。
- Uncle Tommy sprite / webm loop：native 用 `expo-video` 或 sprite sheet，web 照用 webm。
- 音效（掌聲等）→ `expo-audio`。
- 先做等候室同排行榜試，對時序。

### Phase 4 — 上線
- Web：`/join.html`（guest）、`/host.html` 用 Worker flag / % rollout，舊頁留 `legacy/` 做 fallback。
- Host app（Lango Class）：EAS Build；先出 iPad TestFlight → App Store；之後 Android tablet、tvOS、Android TV。
- Lango 3.0：Join module 跟 Lango 3.0 自己嘅 release 出。
- QR 深層連結：iOS Universal Links（`apple-app-site-association`）、Android App Links（`assetlinks.json`），由 Worker serve。
- OTA 更新用 EAS Update（JS 改動唔使重新審核）。
- 上架資料：私隱政策、截圖、年齡分級；tvOS 登入用 QR 配對。
- B2C 收費（如有）：IAP / Play Billing，建議 RevenueCat。

### Phase 4 進度（2026-12-01）
- **Join web 換咗**：`/join.html` 而家係 React Native web（`worker/join-page.js`）。
  - 舊頁留喺 `/legacy/join.html`；喺舊頁離開再入，都係留喺舊頁。
  - `?legacy=1` 開一次舊頁；`?preview=…`（舊頁嘅版面預覽）照開舊頁。
  - 要成個轉返舊頁：Worker var `JOIN_PAGE=legacy`，唔使改 code。
  - Deploy 嗰陣冇 React build（`public/join-next/` 唔喺 git），會自動用舊頁，唔會 404。
    所以 deploy 之前喺 `rn/` 跑 `npm run build:web`。
  - 舊連結嘅參數名（`roomId`、`token`、`userId`、`nickname`、`username`、`displayName`）React 版都讀到。
- **Host web 換咗**（branch `host-react-page`）：`/host.html` 轉去 `/host-next/`（`worker/host-page.js`）。
  - React host 有自己嘅路徑（`/host-next/classes` 等），所以係 302，條 link 嘅參數照帶過去。
  - 舊頁留喺 `/legacy/host.html`；`?legacy=1`、`?preview=…`（CMS 嘅 Host preview）照開舊頁。
  - 要成個轉返舊頁：Worker var `HOST_PAGE=legacy`。冇 React build 都係用舊頁。
  - 登入同舊頁、CMS、autoclass 頁共用（`lango_host_prefs`）：一邊登入或者登出，另一邊都係。
  - 舊頁嘅 link 照用得：`?class=5&course=12`（CMS 首頁，開班，撳開始就揀咗課程）、`?course=&section=`、
    `?theme=elderly|standard`（`/hk`）。長者外觀同舊頁共用 `lango_host_theme`。
- 未做：分批（例如先長者班）。

### 外觀同舊頁一樣（2026-12-02，PR 83 已 deploy）
- Host（`/host-next/`）：
  - 影片播放器跟舊版：字幕用 WebVTT，可以揀語言同開關，可以調速度。
  - 新增設定頁同聲音選單。
  - 每頁都有背景音樂，影片同 Tommy 講嘢時降低音量；按掣、登入、開始都有音效。
  - 地圖、清單、班表、等候室、Buzz In、全班作答、MC 嘅大細同位置跟足舊 host。
- 學生頁，普通（相做底）外觀：
  - Nunito 字體。
  - MC：題目卡加金色鐘，底部 bar 顯示「先聽題目」。
  - 結果卡。
  - 搶答：白卡；「搶答！」掣未開放時係灰色；倒數 pill；輪到你時寫「某某，到你啦！」。
  - 全班作答：錄音掣放喺底部 bar。
  - 「你的成績」有兩個 tab。
  - 快問快答逐題結果、等候室。
  - 長者同 mist 外觀冇變。
- 跟住（branch `join-leftovers`）：
  - 睇大屏時「問 Tommy」掣喺底部 bar，同舊頁一樣；反應掣喺 bar 上面。
  - 結果頁重新載入之後，照有題目同正確答案：`question_results` 加咗 `text` 同 `options`，要 deploy Worker。
  - 快問快答結果頁喺 browser 試過。
- 只係 web：
  - 聲音、背景音樂同 Lottie。
  - Native 要用 `expo-audio` 同 `lottie-react-native`。
- 冇做：舊頁 tab 同卡嘅彩虹流動邊框。

### Phase 5 — CMS 同小頁（之後）
- `cms.js` 12.7k 行，按功能切去 `web/`（Vite React），可以長期同舊頁並存。
- 預覽功能重用 `packages/ui`（react-native-web 喺 DOM app 入面渲染）。

### Phase 6 — 收尾
刪 `legacy/`、全域腳本、CDN 引用；更新 CLAUDE.md、docs。

## 4. 風險

| 風險 | 對策 |
|---|---|
| RN web 喺舊 iPad / 平價 Android 慢 | Phase 0 效能關卡；唔過 Join web 改 Vite DOM |
| 長者無障礙回歸 | 舊畫面 baseline 截圖；ui-tokens variant；每個 target 檢查 |
| 動畫時序唔同 | Reanimated 先試兩個畫面，對 spec |
| App 審核（tvOS 遙控器、登入） | QR 配對登入；Back 掣統一確認 |
| 新舊並行維護 | 新版上線後舊頁只修 bug |
| 學校 wifi / WS 重連 | `roomSocket` 保留心跳 + 重連 test；app 背景 / 前景切換要重連 |

## 5. 已決定（2026-11-30）

- Host app 名：**Lango Class**，B2B 同 B2C 同一個 app，用登入身份分。
- Host 第一個上架 target：**iPad**；之後 Android tablet，再到 Apple TV、Android TV。
- TV 登入：**QR 配對**（TV 出 QR，用手機登入完成配對）。
- Lango 3.0（`~/Lango3.0`，main）stack：
  - Expo SDK **57**（`expo ~57.0.30`）、React Native **0.86.3**、React **19.2.3**、TypeScript ~6.0
  - react-native-web 0.21、Reanimated 4.5、expo-audio / expo-video 57、expo-updates（runtimeVersion 用 fingerprint）
  - 冇用 expo-router 或者 React Navigation，自己喺 `App.tsx` 做導航
- 所以：
  - `packages/join`、`packages/ui`、`apps/host` 全部用 **Expo SDK 57 / RN 0.86 / React 19.2**，版本要同 Lango 3.0 一致。
  - `packages/join` 唔可以依賴 router，用一個 component 加 props / callback 做入口，Lango 3.0 自己決定點開。
  - `packages/join` 唔好引入新 native module（用 Lango 3.0 已有嘅），咁加 Join 落 Lango 3.0 可以 OTA 出，唔使重新打包。
  - 引入方式：Lango 3.0 係另一個 repo，建議 `packages/join` 出 private npm package（或者 git dependency）。
  - Phase 0 要確認 `react-native-tvos` 有冇對應 RN 0.86 嘅版本；冇嘅話 TV build 遲啲做，iPad 唔受影響。
