# 用 AI 寫自動課堂（Gamma 式）

2026-12-15 起草。接 `docs/autoclass-cms-design.md` 第 6 步（AI 草稿）。規則跟 `docs/autoclass-lesson-rules.md`。

## 流程

1. **輸入**：題目、教材（貼文字）、語言、手機外觀、長短。
2. **大綱**：AI 每個環節出一行（種類、標題、一句內容）。老師改字、換種類、搬位、刪、加。
3. **寫成堂課**：先寫開場同結尾（shell），再逐個環節寫，同時 3 個一齊。每個環節都過 `validateLessonScript()` 同 `lessonWarnings()`，唔過就將問題交返俾 model 再寫，最多 3 次。
4. **儲存**：用現成 `PUT /api/autoclass/lessons/:id`，之後入現有編輯器逐個改。

大綱一定以暖身開始、問答時間（`qa`）結尾（`normalizeOutline`，client 同 Worker 一樣）。

## 做咗（第 1 階段）

- `lib/autoclass-ai.mjs`：prompt、解析、檢查同重試，唔掂網絡；model call 由外面傳入。
- `worker/autoclass-ai.js`：`POST /api/autoclass/ai/outline`、`/ai/shell`、`/ai/scene`。
  - Model 答咗、檢查過先扣 token，失敗唔收錢。
  - 價錢喺 `AI_PRICES`（`autoclass-tokens.js`）：大綱 2、開場結尾 1、每個環節 1。十個環節約 13 個 token。
  - 扣數記入 ledger，種類 `ai`。
- `public/autoclass-studio-ai.js`：課堂列表嘅「✨ 用 AI 寫」（`#ai`）。
- 圖：第一版只用 emoji；環節種類只寫 warmup、teach、speak、quiz、ask（分享題）、poll、qa。
- 試過廣東話同英文：真 model 出嘅課堂過晒檢查，無警告。

## 做咗（第 2 階段）

- **場景計劃**（跟 `CLAUDE.md` 同 lesson-rules 嘅 course generation 規則）：
  - 大綱除咗每行嘅種類同內容，仲有 Tommy 鏡頭（`tommy`：full、bust、side、off）同音樂（`bgm`：五種 mood 或 silent），再加一段「計劃」（對象、目標、音樂、畫面感覺）。
  - 鏡頭同一種唔會連續用多過 3 個環節（`planShots`）。
  - 寫每個環節時，開場結尾同每個環節都會參考計劃，環節會帶住大綱定嘅 `tommy`、`bgm`。
  - 未做：自訂音樂檔（`audio.bgm`）、音效（`audio.sfx`）同 credit、資產清單。
- **用 AI 改**：每個環節有「✨ 用 AI 改」，講一句（短啲、加選項…）就改，1 token。環節種類唔可以變，鏡頭、音樂、圖都保留。
- **圖**：
  - 寫環節時（可以剔走）model 會建議英文關鍵字，Worker 喺圖庫搵最啱嗰張，搵到先加，免費。teach 嘅 pair 有圖會變成知識卡版面。
  - 揀圖視窗有「🎨 用 AI 整一張」（5 token）：統一扁平插畫風格，放入 R2 同圖庫，檔名帶關鍵字，即時搵得到。
- **編輯器**：加咗問 Tommy 時間（`qa`）嘅欄位，同每個環節嘅鏡頭、音樂選項。之前 `qa` 淨係可以用 JSON 改。

## 做咗（第 3 階段）

- **環節列**（編輯器左邊）：開場、每個環節、結尾各一格，顯示種類同內容；撳一格就只開嗰個環節（好似一張 slide）。可以拖來改次序、底部揀種類加環節（會加喺最後嘅問答之前）。有錯嘅環節會喺列表標紅，撳檢查欄嘅錯誤會跳去嗰個環節。
- **大畫面示意**（`public/autoclass-studio-preview.js`）：由 script 畫出嗰個環節喺大畫面嘅樣（題目、選項同正確答案、教學卡、圖、Tommy 鏡頭同音樂標籤）。字可以直接撳落去改，改咗即時寫入 script 同下面嘅表單；Tommy 要講嘅每一句都列喺下面，同樣可以直接改。表單改字，示意畫面即時更新。
- 示意只係輪廓，唔係真播放器（冇動畫同計時）。要睇真實效果，用「播放」。
- 未做：由指定環節開始試播、拖動圖片位置。要做就要將 `autoclass-live.js` 拆出「畫單個環節」，風險較大。

## 做咗（第 4 階段）

- **教材來源**（用 AI 寫嘅輸入頁）：
  - 揀檔案（PDF、Word、PowerPoint、文字、相）：用現有嘅 `POST /api/cms/extract-material` 讀成文字，加入教材欄。
  - 貼網址：`POST /api/autoclass/ai/page`（`worker/autoclass-reader.js`），免費。Worker 代老師去讀，所以有防護：只准 https、唔准數字 IP / localhost / 內部名稱 / 特別 port、最多跳 3 次（每次都再檢查）、8 秒、1.5 MB、淨係文字頁。有 `<main>` 或 `<article>` 就只讀嗰部分；成串短連結（選單、語言列表）會剔走。
  - 教材欄上限 12,000 字；多個來源會一個接一個加落去，超出會提示。
- **每日上限**：每個老師每日（香港時間）最多 200 次收費 AI 呼叫（ledger 種類 `ai` 嘅筆數；環境變數 `AUTOCLASS_AI_DAILY_LIMIT` 可以改）。超出回 429，唔收錢，畫面講明聽日再用。讀網址唔計。
- **全課一齊改**：編輯器右邊「✨ 用 AI 改成個課堂」，講一句，每個環節（問答時間除外，開場結尾唔郁）逐個行一次「用 AI 改」，3 個同時，每個 1 token，按鈕顯示總數。改唔到嗰個保持原樣，冇扣錢；冇 token 或到達上限會即時停。改完要自己撳「儲存」。
- 未做：自訂音樂、音效同 credit、資產清單、由指定環節試播。PDF 上載喺本機只試咗文字檔（PDF 解析係現有 `extract-material`）。

