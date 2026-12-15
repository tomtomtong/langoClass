# Autoclass 入 CMS：老師自己整自動課堂（設計）

2026-12-01 起草。屬於 `docs/cms-admin-roles-plan.md` 第 4 階段。規則跟 `docs/autoclass-lesson-rules.md`（學員係 60 至 80 歲），成本跟 `docs/autoclass-cost.md`。

## 而家有咩

- **課堂 script**（`lib/autoclass-script.mjs`）：
  - 6 種 scene：teach、speak、ask、quiz、poll、spell。
  - 一堂最多 20 個 scene、250 句對白。
  - `validateLessonScript()` 會擋住錯嘅 script。`lessonWarnings()` 會提出違反長者規則嘅地方，但唔會擋住儲存。
- **API**（`worker/autoclass-api.js`，正式網站已經開咗 `AUTOCLASS=1`）：
  - 儲存 script、render、睇 job 狀態、上載圖同聲（每個最大 20 MB）、出 cues。
- **審批**（main 嘅 7be10f0）：
  - 新嘅或者改過嘅 script 都係「待批」，admin 批咗先 render 到同發佈到。
  - 審批頁 `autoclass-approval.html` 而家掛喺老師嘅 CMS nav（「Autoclass 審批」），但只有 admin 用得到。
- **Render**：
  - Cloudflare container，大約 20 分鐘。
  - 配音會 cache 喺 R2，冇改過嘅句子唔會再收錢。
- **課程連結**：
  - section 已經有 `{ type: "autoclass", items: [{ lessonId }] }` 呢種 item。
  - 但 CMS 同 host 都未識顯示佢，RN app 嘅課堂 id 仲係由 build 時嘅 env 決定。
- **一堂嘅成本**：
  - 英文或者普通話大約 US$0.2–0.9。
  - 廣東話大約 US$0.65–2.55。
  - 最貴係廣東話配音同開口題。

## 老師嘅流程

1. **喺課程嘅一個 section 入面㩒「加自動課堂」**，揀一種開始方法：
   - **用 AI 寫**：根據 section 嘅標題、教材（PDF、文字）同語言出一份草稿。
   - **由範本開始**：複製一堂已經批咗嘅課堂，例如 Animal Homes。
   - **自己由空白開始**。
2. **編輯**：每個 scene 一張卡。
   - 改 Tommy 嘅對白、選項、答案；可以排次序、刪除、新增。
   - 揀圖同聲（上載，或者由媒體庫揀）。
   - 旁邊有「檢查」欄，將 `lessonWarnings()` 嘅提示寫成老師睇得明嘅話，例如「開放題要俾至少 20 秒」「普通話要用 `<zh>` 標記」。
   - 隨時儲存（`PUT /api/autoclass/lessons/:id`）。
   - 可以試聽一句對白，用返 render 嘅配音同 cache。
3. **送審**：
   - 顯示大約成本：按對白句數同語言計，廣東話會標明貴啲。
   - 狀態變做「等 admin 批」。
4. **Admin 審批**（搬去 `admin.html` 嘅 Courses 組，老師嘅 CMS nav 唔再見到）：
   - admin 睇到 script、未處理嘅提示同成本估算。
   - 批准後自動 render。
5. **Render 同發佈**：
   - CMS 顯示「製作中（約 20 分鐘）」，完成就變「可以上堂」。
   - 失敗會講原因，可以再試。
6. **上堂**：
   - host 頁同 RN app 見到呢個 section item，會顯示「開始自動課堂」。
   - 撳落去會開 `autoclass.html?lesson=<id>`，或者 RN 嘅 `/autoclass`，課堂 id 由 item 帶入。

## AI 寫草稿

- 新 API `POST /api/autoclass/drafts`（老師用）：
  - 輸入：section 標題、教材文字、語言、程度、想要幾多個 scene。
  - 用 `completeText`（`worker/ai.js`）。prompt 包括 script 格式、[課程生成規則](autoclass-lesson-rules.md#generation-rules-for-a-course)同一份範例課堂。先定課程嘅視聽方向同逐幕安排，再寫 script。
  - 出嚟嘅 JSON 先過 `validateLessonScript()`；唔過就將錯誤交返俾 model 再試，最多 3 次。
  - 回傳草稿同 `lessonWarnings()`。
- 草稿唔會自動儲存，老師睇過、改過先存。
- 一定要有 warm-up（開場打招呼）同結尾；開放題至少 20 秒；Tommy 唔可以叫學員做「小朋友」。prompt 會寫明，check 亦會再檢查一次。
- 圖：先由媒體庫揀，欠缺嘅圖可以由老師上載或者用 AI 生成。用返課程 brief 定好嘅圖片方向。

### 主題化生成同播放

1. **生成草稿。** 收到課程主題、對象同教學目標後，先出一份成個課程共用嘅設計 brief，同埋逐幕安排。每幕寫清楚圖片、動作、聲音提示、學員要做嘅事同完成後點樣帶去下一步。生成器用現有 script 欄位出可預覽嘅課堂，並列出要補嘅素材。
2. **配對素材。** 用媒體庫搵啱主題同有使用權嘅圖、BGM 同短音效，欠缺嘅素材就安排錄製、生成或上載。用現有 R2 素材儲存，擴充媒體索引記錄音檔用途、主題、情緒、長度、可否循環同授權來源。草稿引用已核准素材 ID。Studio 顯示素材狀態同試聽。需要付費生成嘅素材沿用 token 流程，先報價再確認。外部素材跟[音訊來源規則](autoclass-lesson-rules.md#sourcing-course-audio)。
3. **接入 live player。** 增加經驗證嘅課程外觀、BGM 同音效設定，逐幕引用確認可用嘅素材同播放器有支援嘅動畫。Web 同 React host 讀同一份設定。學生手機只套用支援嘅配色同圖示，保留一致嘅互動狀態。預覽可以用共用 BGM 或無聲頂住缺檔。舊課堂冇新設定時沿用現有預設。
4. **試兩個差異明顯嘅主題。** 用電車同街市各做一堂，確認由等候室到完堂都有主題連貫性。用大屏幕同 390px 手機行完整堂，檢查配音、播片、錄音、靜音、reduced motion、答題同結果。Studio 將未有素材同未支援嘅效果列為待完成。

## 成本同限制

- **審批就係主要閘口**：未批唔會 render，所以唔會有意外支出。
- 每個老師每日最多出 10 份 AI 草稿，每月最多送審 N 堂（N 由 admin 喺設定度改）。
- 送審同審批頁都會顯示成本估算。render 完喺 admin 記低真實嘅配音字數，方便日後對賬。
- 改完再 render，配音 cache 會令冇改過嘅句子唔使再收錢。

## 分步做（每步都可以獨立上線）

1. **上堂用到現有課堂**：
   - CMS 同 host 識顯示 `autoclass` section item。
   - RN app 嘅課堂 id 由 item 嚟，唔再靠 env。
   - CMS 可以喺 section 加一個「現有課堂」。
2. **審批搬入 admin**：
   - 喺 Courses 組加「Autoclass 審批」，顯示提示同成本，批完自動 render。
   - 拎走老師 CMS 嘅審批連結。
3. **CMS 編輯器**：scene 卡、媒體上載、檢查欄、試聽、送審、render 狀態。
4. **AI 草稿**：新 API、prompt、驗證後重試。
5. **限制同成本記錄**：每日、每月上限，真實用量記錄。

## 你嘅決定（2026-12-01）

1. **全部老師都可以整。**
2. **取消審批**（同意，理由見下面）。
3. **老師自己揀語言**。第一版就做 AI 生圖，但會**先喺 Lango 嘅 R2 搵有冇現成嘅圖用**，搵唔到先生。
4. **每個老師有 token 制度。**

### 點解取消審批係啱嘅，同埋用咩代替

審批原本有兩個用途：控制成本，同埋把關內容質素。全部老師都整得嘅話，每堂都要等 admin 批，就會塞住（老師送審之後要等 admin 有空，再等 20 分鐘 render）。所以兩個用途改用其他方法：

- **成本** → 用 token。冇 token 就 render 唔到，唔使人手批。
- **質素** → `validateLessonScript()` 照舊擋住錯嘅 script。`lessonWarnings()` 喺編輯器入面顯示，render 之前要老師逐條睇過、撳「我明白」。
- **安全網** → admin 嘅 Courses 組有「所有自動課堂」列表（邊個整、幾時、用咗幾多 token），可以**下架**有問題嘅課堂（拎走 `published`，學生就睇唔到）。

要改嘅 code：`worker/autoclass-api.js` 唔再用 `approvalStatus` 擋住 render 同 publish；`autoclass-approval.html/js` 改做 admin 嘅「所有自動課堂」列表（有下架掣），搬入 `admin.html`；舊嘅 `approval` 記錄保留但唔再用。

### 語言

- 建立課堂時揀語言：廣東話、英文、普通話、日文等等，即係 render 識讀嘅語言。
- 揀嘅時候顯示大約 token 價錢，廣東話配音貴啲，老師一眼睇到。
- 一堂入面可以夾普通話，用 `<zh>` 標記（規則照舊）。

### 圖：先搵 R2，搵唔到先生

- **媒體庫**：R2（`langoclass-uploads`）入面已經有嘅圖，包括 `uploads/autoclass/_media`、課程圖、之前 AI 生過嘅圖，起一個索引放喺 D1：每張圖有路徑、尺寸，同 AI 寫嘅一句描述同關鍵字（每張圖只做一次，新圖上載時順手做）。
- **搵圖**：老師或者 AI 草稿需要一張圖（例如「蜂巢」），先用關鍵字同描述喺索引搵，出幾張俾老師揀。**用現成嘅圖唔使 token。**
- **生圖**：搵唔到，或者老師唔啱用，先用 AI 生，要扣 token。生完嘅圖會放入 R2 同索引，下一個老師就搵得到，越用越慳。
- 每個課程按主題定一套連貫嘅圖片風格，可以用插畫、圖解或者合適嘅相片。生圖 prompt 帶入該課程嘅圖片方向，Tommy 用返原有角色設計。

### Token 制度

- **每個老師一個 token 戶口**（D1 新 table）：每月自動補到 admin 設定嘅額度，admin 可以幫個別老師加減。
- **一 token 大約等於 US$0.01 嘅成本**（數字可以喺 admin 改），用嘅時候先扣：
  | 動作 | 大約 token |
  |---|---|
  | AI 寫一份草稿 | 10 |
  | AI 生一張圖 | 5 |
  | 用現成嘅圖 | 0 |
  | Render 一堂（英文／普通話） | 20–40 |
  | Render 一堂（廣東話） | 60–150，按冇 cache 嘅對白字數計 |
- 先估、後扣：render 之前按冇 cache 嘅句子估價，俾老師確認先扣；render 失敗就退返。
- 有一條記錄（ledger）：邊個、幾時、做咗咩、扣咗幾多。老師喺 CMS 見到自己嘅餘額同記錄，admin 見到全部人嘅。
- 上堂時嘅 Tutor 同開口題（隨學生人數增加，有上限）第一版唔扣老師 token，照舊由平台負責。

### 更新咗嘅分步

1. **上堂用到現有課堂**（同之前一樣）。
2. **取消審批，admin 改做「所有自動課堂」同下架**。
3. **Token 戶口同 ledger**：D1 table、每月補額、admin 設額度、CMS 顯示餘額。
4. **CMS 編輯器**：揀語言、scene 卡、檢查欄、試聽、估價、render 狀態。
5. **媒體庫**：R2 圖索引同搜尋。
6. **AI 草稿同 AI 生圖**（扣 token）。

## Token 額度（2026-12-01 決定）

- **由 admin 派**：admin 喺 `admin.html` 設一個新老師嘅預設每月額度（可以係 0），再幫個別老師設自己嘅每月額度。冇自動派一個固定數。
- **用完**：停咗，等下個月自動補返每月額度；或者 admin 隨時派額外 token（一次性，記入 ledger，寫低原因）。
- 每月補額係「補到額度」，唔係累積：上個月用剩嘅唔會疊上去，admin 派嘅額外 token 就照計。
- 老師喺 CMS 見到餘額、下次補額日期，同埋「用完可以搵 admin」嘅提示。
- 日後如果要俾學校或者老師自己買，喺同一個 ledger 加「購買」一種記錄就得，唔使改設計。

## 第 3 步做咗咩（2026-12-01，branch rn-app）

- **D1**：`migrations/0005_autoclass_tokens.sql` 開咗兩個 table，`token_accounts` 同 `token_ledger`。**上線前要先跑 migration**（`wrangler d1 migrations apply langoclass --remote`）。
- **戶口**（`worker/autoclass-tokens.js`）：
  - 每個老師有「今個月額度剩低」同「額外」兩格。
  - 每個月（按香港時間）第一次用嗰陣補返額度，唔會疊加；額外嘅唔會過期。
  - 用嘅時候先扣額度，唔夠先扣額外。
  - 預設每月額度係 0，admin 改咗先有。
- **Render 收費**：
  - 開始 render 嗰陣，用 R2 配音 cache 估價，只計未 cache 過嘅句子，然後扣 token。
  - 而家嘅價錢：render 本身 15 個；廣東話每 50 個字 1 個；其他語言每 1,000 個字 1 個。價錢寫喺 code 入面（`TOKEN_PRICES`），未搬去 admin 改得到。
  - 唔夠 token 會俾 402；CMS 可以帶 `maxTokens`，價錢比佢高就俾 409，唔會扣。
  - Render 失敗、開唔到或者 job 唔見咗，會自動退返一次。
  - 新 API `GET /api/autoclass/lessons/:id/estimate` 俾編輯器（第 4 步）喺 render 之前顯示價錢。
- **Admin**：Courses 組加咗「Autoclass tokens」頁。
  - 可以設預設每月額度。
  - 可以逐個老師設每月額度（留空就用預設）；改咗即刻計埋今個月。
  - 可以派額外 token（要寫原因，負數係收返），同睇每個老師嘅記錄。
- **CMS 首頁**：有額度或者有記錄嘅老師會見到「自動課堂 token」卡，顯示餘額、今個月剩幾多、下次補額日期、「用完搵 Lango 管理員」，同最近 10 條記錄。
- 未做：Tutor 同開口題照舊唔扣老師 token。

## 第 4、5 步做咗咩（2026-12-01，branch autoclass-editor）

- **第 4 步：課堂編輯器** `public/autoclass-studio.html`（CMS 側欄「自動課堂」入去）。
  - 用 CMS 嘅登入（包括 admin 嘅「以老師身份睇」）。
  - **列表**：自己嘅課堂，每堂顯示語言、環節數同狀態：未製作、製作中、可以上堂、可以上堂但有改動未製作、已被下架。
  - **開新課堂**：
    - 填標題，揀語言（廣東話、英文、普通話、日文；廣東話會提你貴啲）同學生手機嘅樣。
    - 可以由一個短範例開始，或者複製一堂已上架嘅課堂（`GET /api/autoclass/lessons/:id/template`）。
    - 範例跟規則：開頭有暖身，開口題 20 秒。
  - **編輯**：
    - 每種環節（教學、跟我講、開口題、選擇題、投票、串字、趣味知識）都有自己嘅欄位，連同開場同結尾。
    - Tommy 會讀出嚟嘅欄位有 🔊。
    - 可以加、上下移、刪除環節；每個環節有「進階（JSON）」。
    - 未儲存嘅改動會暫存喺部電腦，下次打開會問要唔要用返。
  - **檢查**：
    - 儲存時 Worker 檢查；錯咗嘅欄位會變紅，㩒一下會跳過去。
    - `lessonWarnings()` 嘅提示用老師嘅語言顯示，每條要剔「我明白」先可以製作。
  - **製作**：
    - 顯示價錢（已有配音嘅句子唔使錢）同餘額，帶 `maxTokens` 開始 render。
    - 每 15 秒更新進度；失敗會講 token 已退返。
  - **揀圖**：搜尋媒體庫（免費），或者上載新圖。
  - 未做：逐句試聽。
- **第 5 步：媒體庫**（`worker/autoclass-media.js`）
  - D1 `media_index` table（`migrations/0006_media_index.sql`）。**上線前要先跑 migration**。
  - 只索引 `uploads/autoclass/_media/` 入面嘅圖；課程上載嘅相（可能有學校自己嘅相）唔會俾其他學校搵到。
  - 每張圖由 Inworld 嘅 vision model（gemini-2.5-flash）寫一句描述同中英文關鍵字，一張圖只寫一次。
  - 上載嗰陣即刻描述；每小時 cron 會補索引舊圖，同描述最多 10 張未描述嘅。描述失敗會隔一日再試。
  - 搜尋：每個字都要中，關鍵字中得多嘅排先。`GET /api/autoclass/media?q=`。
  - Admin 可以用 `POST /api/autoclass/media/index` 即刻跑。
  - 描述圖片唔扣老師 token（成本好細）。
