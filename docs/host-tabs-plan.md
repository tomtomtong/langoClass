# Host app 加 tab plan

狀態：Phase 1、2、2b、2c、3 都已上 live；長者模式減到 3 個 tab。日期：2026-12-10
相關：[host-app-plan.md](host-app-plan.md)、[rewards-integration-design.md](rewards-integration-design.md)、[autoclass-lesson-rules.md](autoclass-lesson-rules.md)

## 1. 而家點行

登入 → 揀班（一揀就開房）→ 等候室 → 揀課程 → 揀章節 → 上堂。

- 成條路一直向前行，冇 tab，用 `nav.replace` 換頁（`rn/apps/host/app/`）。
- 課程 list 要開咗房先睇到（`courses.tsx` 要有 `room.roomId` 同 `classItem`）。
- 想睇下有咩課程、或者睇進度，都要先開一間房。

## 2. 參考：Lango 3.0

`~/Lango3.0/src/screens/SchoolHomeScreen.tsx`：底部 `LiquidGlassTabBar`，五個 tab（today / learn / buddy / game / profile），用一個 `activeTab` state 切換。

## 3. Tab（只喺未開堂時出現）

| Tab | 內容 | 資料 |
|---|---|---|
| 主頁 | 「繼續上次」card（班、課程、上次教到邊節）；「返回課堂」（有房仲開緊時）；我嘅班，一撳開堂 | `/api/host/progress`（`lastSectionId`）、`api.classes()` |
| 課程 | 唔使開房都睇到所有課程，連 autoclass lesson library；揀課程 → 揀班 → 開堂；可以預覽題目、試播 autoclass | `/api/cms/courses`、`/api/autoclass/library` |
| 班別 | 班 list；撳入去睇學生名單、出席、分數，標出要跟進嘅學生；「開堂」掣 | `api.classes()`、`/api/scores` |
| 進度 | 每班每課程完成 %；上堂紀錄（日期、人數、平均分、邊個冇嚟） | `/api/cms/dashboard/progress?classIds=`、`/api/scores` |
| 設定 | 搬而家嘅 `settings.tsx`：長者模式、聲音、帳戶、登出 | 現有 |

實際做咗 5 個 tab：主頁、課程、班別、進度、設定（`/home`、`/library`、`/classes`、`/progress`、`/account`）。長者模式得 3 個：主頁、課程、設定。

開咗堂之後（等候室、quiz、slides、video、autoclass 等）照舊全屏，冇 tab；離開照舊經「End this class?」。

## 4. Layout

- 標準畫面：底部一條玻璃 tab bar（似 Lango 3.0），畫喺 1920 x 1080 stage 上面，所以手機、平板、web、TV 都係同一條，跟 stage 一齊縮放（`src/HomeTabs.tsx` StageTabBar）。原本諗 web 同 TV 用 sidebar，但 host 成個畫面係一個縮放 stage，一條 bar 已經夠用。
- TV：tab 同卡都可以 D-pad focus；主頁嘅主要掣（繼續上次／返回課堂）係 preferred focus，撳 OK 即開堂。
- 長者模式：tab 減到 3 個（主頁、課程、設定，`HomeTabs.tsx` `ELDERLY_TABS`）；班喺主頁嘅「我的班級」list 一撳開堂。上次停喺班別或進度嘅話，重開 app 會返主頁。頂部語言、長者模式、登出掣跟 `minTouch`（長者 64px）。字同掣再大，每頁一個主要按鈕。改之前要讀 `docs/autoclass-lesson-rules.md`。

## 5. 主要改動

- **開房時間**：由「揀班即開」改成撳「開堂」先開。`courses` 唔再需要 `roomId`；`listCourses` 本身已接受冇 `classId`。
- **路由**：tab 係普通 route：`/home`、`/classes`、`/account`（設定 tab；`/settings` 留返畀上堂時個設定掣用）。每頁自己畫 tab bar，標準畫面切 tab 會播過場（見第 9 節），長者模式唔播；上堂頁照舊。冇用 `(tabs)` group，因為 host 用自己嘅 stage 同 `nav` 轉場。
- **記住上次**：記低上次個 tab、班、課程，重開 app 揀返。
- **返回課堂**：有房仲開緊就顯示「返回課堂」，唔好開多一間。
- **開房快啲**：揀咗課程同班之後，背後先準備，撳「開堂」即開。
- `?class=`、`?course=` link（CMS 首頁用緊，`oldHost.ts`）要照舊得。

## 6. 唔做

CMS 嘅編輯（改課程、出題）留喺 CMS。Host 只做「準備同上堂」。

## 7. 分階段

1. **Phase 1（做好）**：tab bar + 主頁 + 班別 + 設定；撳班睇學生名單，撳「開堂」先開房；記住上次個 tab、班、課程（`lango_host_next_last`）；返回課堂；結束課堂返主頁。
2. **Phase 2（做好）**：課程 tab（`/library`，因為 `/courses` 係開咗房之後揀課程嗰頁）。唔使開房就睇到所有課程同已發佈嘅 autoclass lesson；撳課程睇單元同練習（備課預覽），揀班（預設上次個班，只列課程啱用嘅班），撳「開堂」→ 等候室已經揀好課程，撳開始直接入單元；autoclass lesson 開堂直接入 lesson 畫面。未做：唔開房試播 autoclass（要有房同 socket，留返之後）；長者模式仍然係 4 個 tab，未減到 3 個。
2b. **自動課堂當課程（做好，PR #125）**：自動課堂同課程放埋一個 list，自動課堂 card 有「自動課堂」標籤；詳情頁顯示幾多幕，組號收埋喺「進階」；開堂入等候室，撳「開始」直接播（`/autoclass?lesson=…&go=1`）；刪走等候室嘅「自動課堂」掣；開咗房之後揀課程嗰頁都列埋自動課堂。封面圖（PR #126）：後端揀 lesson 第一張網站圖做封面，冇圖就用第一個 emoji（唔計熱身），`src/stage/Poster.tsx`。
2c. **Netflix 款課程 list（做好，PR #129）**：課程 tab 頂部大 banner（上次用過嘅課程，冇就第一個），下面一行行橫向卡：繼續上次／最近用過、我的課程、自動課堂、全部（`src/stage/CourseRows.tsx`）。記住最近 12 個課程（`lango_host_next_last.recent`）。長者模式照舊一個簡單 list。
   另外：班別 tab 改成左右兩格（班 list + 學生同「開始上課」，PR #128）；等候室倒數改成 Tommy 嘅對話氣泡（PR #127）。
3. **Phase 3（做好，PR #130）**：進度 tab（`/progress`）。揀班睇每個課程完成 %、最近 4 堂（由分數紀錄計，一間房當一堂：日期、課程、幾多學生、平均分），同「上一堂冇嚟」（班表上面喺上一堂冇分數嘅學生，先對 ID 再對名）。邏輯喺 `@lango/core` `host/progress.ts`，有測試。冇分數嘅堂唔會出現。長者模式冇呢個 tab。
4. **之後**：接 Lango 3.0 rewards，主頁顯示班嘅每週 XP 榜。

## 8. 未決定

- 手機直向：host 成個 1920 x 1080 stage 縮到好細，用唔到。要決定支唔支援手機（唔支援就叫人打橫部機）。
- 長者模式要唔要睇到進度？

## 9. 靚版同過場（2026-12-25，標準畫面；長者模式見第 10 節）

- **五個 tab 係同一片天空嘅五個位**：切 tab 時天空平移，內容跟方向滑走再滑入，tab bar 粒藥丸滑過去，icon 郁一下。觸控屏可以左右掃。動畫值放喺 module 度（`src/tabs/travel.tsx`），換 route 都唔會斷；`_layout` 嘅 `TravelKeeper` 唔可以拆，拆咗動畫會停喺半路。系統開咗「減少動態效果」就唔播。
- **資料圖**（`src/stage/charts.tsx`）：完成度圓環、每堂平均分柱（撳一條睇嗰堂）、出席座位（空心虛線＝冇嚟，唔靠顏色分）。數由 `@lango/core` `host/progress.ts` 計。
- **課程**：向下碌時 tab bar 縮細；撳封面會飛入詳情頁（`src/stage/CourseDetail.tsx`），返回時飛返原位。
- **資料**：`src/tabs/data.ts` 喺記憶體記住每位老師睇過嘅嘢，返嚟唔使再等。

## 10. 長者模式新樣（2026-12-25）

- 同標準畫面一樣嘅天空、奶白卡同紫色 tab bar，但靜止：頁面只淡入，冇滑動、冇飛封面。組件喺 `src/tabs/elderly.tsx`，tab bar 係 `HomeTabs.tsx` 嘅 `ElderlyTabBar`。
- 頁面唔畫喺縮放 stage 上面，所以細窗都係原本字號：內文 24 起、掣最少 64、文字對比最少 7:1。每頁最多一個金色主要掣，其他都係框線掣。
- 主頁：上次個班同課程一張大卡，下面每班一行，成行都撳得。課程：有封面嘅大卡，直向碌，冇橫向碌。詳情：封面旁邊揀班同開堂；組號收喺「進階」。
- 設定：語言、長者模式同登出由每頁頂部搬咗入嚟；開關係大掣，寫明「開」或「熄」。
- 上堂畫面都係同一個樣：等候室、揀課程、章節、選擇題、搶答、全班作答、投影片、影片、講課同上堂入面嘅設定。版面係 `src/tabs/elderly.tsx` 嘅 `ElderlyPage`（頂排、碌嘅內容、底部掣），上堂用嘅組件（時鐘、答案、名次、房號）喺 `src/elderlyRoom.tsx`。
- 手機闊度（600 以下）：時鐘放喺題目上面，名次表嘅分數放喺名下面，投影片跟住字數變高，房號只喺等候室同練習入面顯示。
- 自動課堂：掣同設定面板跟新樣，課堂內容同背景跟返課堂自己。
- `src/tabs/elderly.tsx` 會用 `src/stage/Poster.tsx`，所以 Poster 唔可以 import `exerciseKit.tsx`／`kit.tsx`，否則兜圈，直接開 tab 會白畫面（`mediaUrl` 因此獨立一個檔）。

## 11. 標準版練習畫面新樣（2026-12-25）

- 選擇題、搶答、全班作答、投影片、影片同名次表都喺同一個**深紫舞台**上面（`src/stage/show.tsx` 嘅 `ShowStage`）：題目喺奶白板，底排左邊「主頁」、中間全班狀態、右邊一個金色主要掣。長者模式唔用呢啲組件（見第 10 節）。
- **選擇題**（`QuizStage.tsx`）：答案格就係圖表。收題後每格按人數填色，出學生座位同人數，之後正確嗰格先出框同剔號；時鐘位變「全班正確率」圓環。格仔矮過 140 就唔畫座位，留位俾字。
- **搶答**（`BuzzStage.tsx`）、**全班作答**（`OpenStage.tsx`：已答人數、評分統計、答案卡，跟住最新嗰張）、**投影片**（`SlideStage.tsx`）、**影片**（`VideoStage.tsx`）。
- **名次表**（`Podium.tsx`）：頒獎台由第 3 升到第 1，淨係有分嘅學生先上台；呢一輪冇人有分就直接開「全班總分」。
- 題目未完，淨係「主頁」離得開練習，而且會問清楚先停；以前搶答嘅「下一頁」唔問就走，已拎走。
- 系統開咗「減少動態效果」就直接出最後畫面。

## 12. 開咗房之後揀課程同章節（2026-12-25，標準畫面）

- **揀課程**（`CoursesStage.tsx`）：同課程 tab 一樣嘅夜空同一行行封面（共用 `CourseRows.tsx`）。最大嗰張係呢班上次用嘅課程，撳「開始」就入；封面底條線係呢班做咗幾多（`api.classProgress`，等最多 2.5 秒，攞唔到就唔畫）。
- **章節**（`SectionsStage.tsx`）：一條路，每個單元一個站。站外圈係做咗幾多練習，行過嘅路係金色，Tommy 企喺而家嗰站。長課程可以左右碌，開頁自動去到而家嗰站。
- 右下角金色掣一撳就開始下一個未做嘅練習；撳個站，練習表由右邊滑入，仲睇到條路。未支援嘅練習類型就只開練習表，唔會直接開始。
- 做完一個單元，下一站嘅鎖會打開。系統開咗「減少動態效果」就直接出最後畫面。長者模式兩頁冇改（第 10 節）。

## 13. 等候室同今日預告（2026-12-25）

- **今日預告**（`src/stage/LessonReel.tsx`）：等學生入嚟時，大銀幕循環播嗰堂嘅片段。片段由課程本身自動揀（`@lango/core` `host/preview.ts`，有測試），唔使人手整：下一個未做完嘅單元嘅封面、開場片、練習影片同題目圖片；自動課堂就用開場、熱身問題同每部分個名。冇相嘅幕會播返課堂嗰幅動畫（`autoclass-scene-frame.html`，下一幅喺後面預先畫好先轉）；唔夠圖就加故事幕嘅開場定格。冇動畫、或者喺 iPad / TV app，就用課程封面做底加字。最多 9 段，只用題目，唔會攞答案或者揭曉畫面。
- 圖片每張 5.5 秒，影片最多播 15 秒，開頭冇聲，可以撳掣開聲（背景音樂會自動細聲）同暫停。播唔到嘅影片會跳過；載入唔到嘅圖片改出題目名。
- 未揀課程就播呢班上次嗰個課程，標籤寫「繼續上次」；撳「開始」照舊去揀課程。乜課程都未用過就淨係出班名。資料攞唔到都唔會阻住開堂（`src/useLessonPreview.ts`，6 秒後先出標題卡）。
- **標準畫面**（`WaitingStage.tsx`）：右邊係學生框，保持舊版尺寸（1000 × 780），圓頭像，學生入咗就著色；24 個以內唔使碌。左邊上面播預告，下面係 QR code、網址同房號（撳房號放大），同 Tommy 倒數。
- **長者模式**：版面照舊，加咗一格預告，圖片唔郁，只會淡入淡出；闊畫面時鐘放喺預告旁邊，等「邊個入咗」唔使碌都見到。底排會寫入咗幾多人。
- 系統開咗「減少動態效果」：直接轉圖，唔播影片（除非淨係得影片）。

## 14. 學生手機新樣（2026-12-26）

- 程式喺 `rn/packages/join`（join page 同將來 Lango 3.0 app 共用）。以前標準版同長者版係兩套排版，而家得一套，只係顏色同大細唔同。
- **標準版**：同大芒一樣嘅夜空、紫色同奶白卡；答案顏色照舊跟大芒。**長者版**：淺色底、大字、64px 以上嘅掣，加返 A、B、C、D。
- 等候頁見到自己個彩色頭像，同大芒學生框嗰個同色（`studentHue`）。搶答掣放到最大，錄音掣喺正中間，音量喺上面。
- 長者模式嘅 QR code 帶住 `theme=elderly`，一掃就係長者樣。自動課堂嘅 QR code 冇帶，因為嗰邊用自己嘅淺色樣。
- 「問 Tommy」喺題目畫面有自己一行，唔會再遮住答案；轉畫面會自動返去最頂。
