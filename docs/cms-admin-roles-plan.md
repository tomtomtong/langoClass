# CMS 同 Admin：邊個用、做咩

2026-12-01 起草。目的：老師同 admin 一入去就知道自己應該喺邊度做咩。

## 而家有咩

| 頁面 | 邊個入 | 而家有咩 |
| --- | --- | --- |
| `cms.html` | 老師（newcms 帳號） | 首頁、「Courses in progress」、「Templates」、「Live class insights」、編輯課程、AI 精靈、Host 掣、Previews 選單 |
| `admin.html` | newcms role = admin | Overview、Schools、Teachers、Course assignment、Settings（語音、AI 模型、影片 API、刪學生資料）、View as |
| `log.html` | 另一個 log 帳號（LOG_ADMIN_*） | 系統 log |
| `host.html` / RN Lango Class app | 老師 | 上堂（web 版同 iPad/TV app 兩套並存） |
| `autoclass.html` | 內部（AUTOCLASS=1 先開） | 自動課堂測試、生成課堂 |
| `join.html` / Lango 3.0 | 學生 | 入課室 |

## 點解覺得亂

1. **同一樣嘢有幾個名**：
   - nav 寫「Courses in progress」，其實係成個課程庫，連未開始嘅課程都喺度。
   - nav 寫「Templates」，入到去標題變咗「Community」。
   - 首頁掣又寫「Browse templates」。
2. **CMS 首頁塞太多嘢**：上載區、四個快捷掣、「Today & this week」（永遠空）、統計、課程狀態、班別、「Courses for sale」（永遠空）、Templates 兩排。老師唔知應該由邊度開始。
3. **進度散開三個地方**：首頁「Course status」、首頁「Your classes」、「Live class insights」頁，三個都係講班嘅進度。
4. **Admin 撈埋兩種完全唔同嘅工作**：
   - 學校管理：學校、老師、派課程。
   - 平台設定：語音引擎、AI 模型、影片 API、刪晒學生分數。
   - 登入頁寫「Manage your school」，但入到去見到嘅係全部學校。
5. **老師見到佢入唔到嘅連結**：AI、語音、影片出錯時，CMS 會俾條 `/admin.html#…` 連結老師，但老師根本入唔到 admin。
6. **三套登入**：CMS、admin、log 各有一套。log 用獨立帳號，code 入面仲有預設密碼（`worker/app-logs.js`）。上線一定要設 secret，或者乾脆併入 admin。
7. **上堂有幾個入口**：CMS 嘅 Host 掣（web `host.html`）、Previews 選單、RN app、內部 autoclass 頁。

## 建議：三種人，各自一個家

### 1. 老師：`cms.html`，只做三件事：備課、上堂、睇進度

Nav 改做：

- **首頁**：今日做咩。
  - 每個班一張卡，寫住「下一節係咩」，有一粒「上堂」掣。
  - 下面一行統計，加一個「開新課程」掣。
  - 拎走空板塊（Today strip、Courses for sale），Templates 兩排搬去課程庫。
- **我的課程**：取代「Courses in progress」。用篩選分「進行中 / 未開始 / 完成」。
- **社群**：統一用「社群 / Community」，因為 80 幾句已經係咁叫，唔再出「Templates」。自己分享出去嘅課程叫「我分享嘅」。日後有得買課程，都擺喺呢度。
- **班別進度**：合併「Live class insights」同首頁嘅「Your classes」。每班一頁，有進度、最近幾堂、學生分數。
- 右上角保留「上堂」同「預覽」兩粒掣。

出錯訊息唔再俾 admin 連結，改做寫「請通知管理員」。

### 2. 學校管理員：`admin.html` 學校部分

- **總覽**：自己學校嘅老師、班、學生、今個禮拜上過堂嘅班。
- **老師**：睇老師同佢哋嘅班，可以用「以老師身份檢視」（唯讀，CMS 頂部要有清楚嘅橫額）。
- **派課程**：而家嘅 3 步流程保留。
- 只睇到自己間學校。

### 3. Lango 平台（內部同事）：`admin.html` 平台部分，按 role 先顯示

- **全部學校**。
- **系統設定**：語音、AI 模型、影片 API。
- **學生資料**：刪分數呢類危險操作，要再確認多次。
- **系統 log**：將 `log.html` 併入嚟，用同一個 admin 登入，唔再要獨立帳號密碼。
- **Autoclass 工作室**：內部生成課堂，仍然要 AUTOCLASS 開關先見到。

### 上堂

- iPad / TV 用 RN Lango Class app，web 版 `host.html` 做後備。
- CMS 嘅「上堂」掣會帶埋班同課程。
- TV 用 QR 配對登入。

## 分階段

1. **快、低風險**（唔郁結構）：
   - 統一名稱。
   - 拎走空板塊。
   - 改走老師出錯時見到嘅 admin 連結。
   - View-as 橫額。
   - admin 登入頁文字。
   - 上線設 log secret。
2. **CMS nav 重整**：首頁做成「今日做咩」，合併「班別進度」頁，Templates 改名做「課程庫」。
3. **Admin 按角色分開**：學校 / 平台兩部分，log 頁併入。（要先確認 newcms 有冇學校管理員 role。）
4. **上堂入口收窄**：RN app 穩定之後，web Host 只做後備。

## 第 1 階段做咗咩（2026-12-01）

- 名稱：英文 nav 改做「My courses」，同中文一樣；「即時課堂洞察」改做「班別進度 / Class progress」；HTML 嘅預設字唔再寫「Templates」；「My templates」改做「我分享嘅」。
- 首頁收埋兩個永遠空嘅板塊（Today & this week、Courses for sale），加咗 `hidden`，有數據之後再拎走 `hidden` 就得。
- 老師出錯唔再見到 `/admin.html` 連結，改做寫「請通知 Lango 管理員」；本身已經有親切訊息嘅錯誤，就唔再重覆。
- View-as 橫額本身已經有，冇改。
- admin 登入頁改做「Lango admin · Schools, teachers and settings」。
- 未做：上線設 `LOG_ADMIN_USERNAME` / `LOG_ADMIN_PASSWORD` secret（要你自己喺 Cloudflare 設）。

## 第 2 階段做咗咩（2026-12-01）

- CMS 首頁改做「今日嘅班」：每班一張卡，有學生人數、下一堂（繼續邊個課程邊一節，或者開始邊個課程）、上次上堂日期、進度條、「上堂」同「睇進度」兩粒掣。
- 「上堂」開 `/host.html?class=…&course=…`。`host.js` 而家識讀呢兩個參數：直接開嗰個班嘅等候室，㩒開始之後揀好課程，節數照舊用返上次停低嗰度。參數讀完就由網址拎走。
- 首頁拎走咗「課程狀態」（My courses 已經有進行中 / 完成 tab）同社群兩排（社群頁有最新 / 最多人加入排序），快捷掣淨低「開新課程」，上載區搬咗去統計下面。
- 「睇進度」帶埋個班去「班別進度」頁，即係首頁同進度頁連埋。
- 「班別進度」頁加咗「最近嘅堂」（每個 Host 房一行：時間、課程、學生數、練習數、平均分，最多 5 行）同學生分數表（全班名單連冇分數嘅學生，由高到低，有上次玩嘅日期）。數據用返 `/api/scores?classId=`，冇新 API。

## 你嘅答案（2026-12-01）同之後點做

1. **admin 係 Lango 內部用**：newcms 只有一個 `admin` role，係上帝視角，乜都做得。冇「學校管理員」。
   → 上面「學校管理員」嗰部份暫時唔做；如果日後 newcms 加呢個 role，先再分。`admin.html` 就係平台後台。
2. **有計劃賣課程，係 B2C**：即係賣俾學生或者家長，唔係賣俾老師。
   → 「Courses for sale」唔應該擺喺老師嘅 CMS 首頁（而家已經收埋）。上架同定價喺 admin 做，賣嘅地方係 Lango 3.0 同 guest web。
3. **老師可以自己整 autoclass 課堂**。
   → 整課堂要搬入 CMS，喺課程入面整，用 `lessonWarnings()` 檢查（規則見 `docs/autoclass-lesson-rules.md`）。render 排隊同成本喺 admin 睇。

### 新嘅分階段（取代上面嘅 3、4）

3. **Admin 整理**（上帝視角，唔使分角色）：
   - nav 分四組：**總覽 · 學校同老師 · 課程 · 系統**。
   - 學校同老師：Schools 同 Teachers 合埋一頁，學校 → 老師 → 以老師身份檢視。
   - 課程：派課程（而家嘅 3 步）；日後 B2C 上架都喺度。
   - 系統：設定分開幾頁（語音、AI 模型、影片）；刪學生資料獨立做「危險區」，要打字確認；系統 log 併入，用返 admin 登入，`log.html` 轉去 admin，唔再要獨立帳號密碼。
   - 登入頁同總覽唔再寫「你嘅學校」。
4. **Autoclass 入 CMS**：老師喺課程入面「整自動課堂」，生成、檢查、render、放入課程。要另外出詳細設計，因為牽涉成本同長者學員規則。
5. **B2C 商店**：admin 上架定價，Lango 3.0 同 guest web 賣，要揀支付方案。屬於另一個項目。
6. **上堂入口收窄**：RN app 穩定之後，web Host 只做後備。

## 第 3 階段做咗咩（2026-12-01）

- admin nav 分四組：總覽 · People（學校同老師）· Courses（派課程）· System（設定、系統 log、危險區）。
- 學校同老師合埋一頁：㩒學校，下面嘅老師表會篩選嗰間學校，仲會捲落去。
- 刪學生資料搬去「Danger zone」，要打 `DELETE` 先解鎖個掣，唔再用瀏覽器嘅 confirm。
- 系統 log 併入 admin（System logs）：可以按類別、級別、關鍵字篩選，睇 details，載入更舊嘅 log。`log.html` 會轉去 `/admin.html#logs`；`log.js`、`log.css` 已經刪除。
- Worker `/api/logs*` 接受 admin 嘅 newcms token（要 role `admin`）。**拎走咗預設帳號密碼**：正式網站冇設 `LOG_ADMIN_*` secret，之前任何人用 repo 入面嘅預設密碼都睇到同清到 log。而家冇 secret 就冇獨立登入。
- 總覽唔再寫「School X」，改做「Lango admin · every school」。
- 未做：設定頁未拆開幾頁（語音、AI、影片仍然喺同一頁，三個 panel）。

