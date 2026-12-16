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

## 之後

2. 每個環節加一句指示就改（`/ai/revise`）、自動配圖（先搵圖庫，搵唔到先生圖，扣 token）。
3. Gamma 式編輯器：環節列、真畫面預覽、直接改字。要將 `autoclass-live.js` 畫單個環節嘅部分抽出嚟。
4. 上載 PDF 同網址、每日上限、風格主題。
