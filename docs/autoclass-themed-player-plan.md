# 每課自己嘅 BGM、音效同 Tommy 分鏡：player 實作計劃

目標：[課程生成規則](autoclass-lesson-rules.md#generation-rules-for-a-course)寫嘅「每個 course 有自己嘅 BGM、音效同 Tommy 鏡頭」，要播得出，唔使每次改 player 程式。

## 而家嘅限制（2026-12-15 睇過 code）

| 範圍 | 現況 | 位置 |
| --- | --- | --- |
| BGM | 5 個共用 mood（`warm` `playful` `energy` `boss` `stand`），`scene.bgm` 只可以揀呢 5 個 | `BGM_MOODS`（lib/autoclass-script.mjs），`BGM_MOODS` 檔案表（public/autoclass.js） |
| 音效 | 寫死幾個共用檔（Start、correct、Page_nextbutton、login_success、applause） | `public/autoclass-live.js` 頂部 `*_SFX`；React host 喺 `rn/packages/core/src/autoclass/live.ts` 嘅 beat 度寫死 `sfx` |
| Tommy | 角落半身（idle／talking 兩條 clip），全身只喺開場同結尾用 | `placeTommy()`、`useFullBodyTommy()` |
| 素材 | `public/assets/` 要 deploy 先上線；lesson 存 D1，唔使 deploy | CLAUDE.md |

最後一行係關鍵：課程自己嘅音檔如果放 repo，每出一課都要 deploy。**已決定（2026-12-15）：音檔放 R2**，用現有嘅共用媒體資料夾 `/uploads/autoclass/_media/`（`PUT /api/autoclass/media/:name` 上載，mp3／m4a，每個 20 MB 以內），lesson 用路徑引用，唔使新增資料夾或者 deploy。

## 設計

### 1. Script 欄位（加落 lib/autoclass-script.mjs，向後相容）**A 期已做**

```jsonc
{
  "audio": {
    "bgm": { "tram-main": { "src": "/uploads/autoclass/_media/tram-main.mp3", "trim": 0.8, "loop": true } },
    "sfx": { "enter": { "src": "…/tram-bell.mp3", "volume": 0.7 }, "reveal": { "src": "…" }, "done": { "src": "…" } },
    "credit": [{ "file": "tram-main.mp3", "source": "https://…", "creator": "…", "license": "…", "downloaded": "2026-12-15" }]
  },
  "scenes": [{ "kind": "teach", "bgm": "tram-main", "tommy": "side" }]
}
```

- `scene.bgm`：內置 5 個 mood，或者 `audio.bgm` 入面嘅 key，或者 `"silent"`。
- `audio.sfx`：只有 `enter`（新活動開始）、`reveal`（揭曉線索或答案）、`done`（完成、慶祝）三個位，跟規則「少而精」。由 player 決定每個位喺邊個時刻播，所以 scene 上面冇 `sfx` 欄位。冇設就用現有共用音效。
- `scene.tommy`：`full` `bust` `side` `off`。冇寫就同而家一樣（開場／結尾 `full`，其他 `bust`）。
- 驗證（已實作）：`src` 只准 `/uploads/autoclass/_media/<name>.mp3|m4a`；BGM 名唔可以同內置 mood 或 `silent` 撞名，最多 6 條；scene 引用嘅 bgm 一定要喺 `audio.bgm` 度；`credit` 格式有檢查。每個自訂音檔都要有 `credit` 嘅提醒留到 D 期（`lessonWarnings`，唔擋儲存）。

### 2. Web player（public/autoclass-live.js、public/autoclass.js）

1. `onMood` 收到 key 時查 `script.audio.bgm`，搵唔到或者載入失敗就跌返 `moodForScene()`。保留現有 duck、Music 掣、聽 clip／錄音靜音。
2. `playSfx` 包一層 `cue(name)`：先睇 `script.audio.sfx[name]`，冇就用共用檔。計時器依然靜音。
3. `placeTommy(shot)`：
   - `bust`：現有。
   - `full`：用現有 `FULL_TOMMY`，中途 scene 都用得。**缺 idle 全身 clip**（而家只有 talking），閒時要用 `tommy-full-talking` 第一格或者新做一條。
   - `side`：同一條 bust，CSS 放大，放內容旁邊。要揀有留位嘅 layout。
   - `off`：`visibility: hidden`（現有 CSS 已有）。
   - 只喺 scene 邊界換，reduced motion 直接切。
4. 預載：開課前 `preloadPictures()` 同時預載 `audio` 入面所有檔（現有 `files` 集合入面加）。

### 3. React host（rn/packages/core、rn/packages/ui）

- `live.ts` 嘅 beat 已經有 `sfx`：改成由 `cue(name)` 出路徑。
- beat 加 `bgm` 同 `tommy`，host 畫面照做。React host 播 BGM 嘅位置要先查清楚（`lobby.ts` 有 bgm 字眼，live player 未見），查完再定工作量。
- 注意 worktree 同 `rn/node_modules` 嘅陷阱（見 memory）。

### 4. 生成器同檢查

- 生成 prompt 要求先出 course brief、scene plan（每幕有 Tommy 鏡頭）、asset list，再寫 script。
- `lessonWarnings()` 新加：
  - 同一鏡頭連續超過 3 幕。
  - 整課全部 scene 用同一個 bgm（冇變化）。
  - 自訂 bgm 喺聽 clip／錄音 scene 冇設 `silent`。
  - 自訂音檔冇 `credit`。
  - 同最近課堂用完全一樣嘅 bgm 同 sfx 組合。

### 5. 音檔來源流程（每課）

1. 生成器出 asset list，每個音效有 earshot 指令（例如 `earshot make "a tram bell, two soft dings, 1 second"`）。
2. 用戶行 earshot；BGM 先睇媒體庫，唔夠先去 Pixabay 揀。用戶下載。
3. 音檔上載 R2 `_media/`，我寫 `audio.credit`，之後先儲存 lesson。
4. 用戶明確話好，先會儲存去站上。

## 分期

| 期 | 內容 | 驗收 |
| --- | --- | --- |
| A（已做） | schema 同驗證、`audio`／`scene.bgm`／`scene.tommy` 欄位、測試 | `validateLessonScript` 新舊 lesson 都過，舊課冇 warning 變化 |
| B（已做） | web player：自訂 BGM、`cue`、四種 Tommy 鏡頭、預載、fallback | 本地行完整堂，靜音、聽 clip、錄音、reduced motion 都啱 |
| C（已做，未跑過真畫面） | React host 對應 | 同一份 script 兩個 player 效果一致 |
| D（已做） | `lessonWarnings` 新檢查同生成 prompt | 故意寫壞嘅 lesson 觸發對應 warning |
| E（草稿已做，等音檔） | 試點：電車同街市各一堂 | 主題連貫，用 390px 手機同大屏行完 |

素材缺口：全身 idle clip、side 鏡頭用嘅 layout 留位，兩樣要喺 B 期前定好。

## 要用戶決定

- 全身 idle clip 由用戶出新片，定我用現有 talking clip 凍結一格頂住。
- 試點用電車＋街市，定用其他兩個主題。

## B 期實作紀錄（web player）

- BGM（`public/autoclass.js`）：lesson 載入後 `useLessonAudio()` 登記 `audio.bgm`；名叫 `lobby` 嘅 track 會代替等候室歌；`silent` 淡出冇聲；自訂 track 載入失敗就跌返 `warm`。
- 音效（`public/autoclass-live.js`）：`playCue(name)`。`enter` 喺每個 scene 開始同開場播（之後 0.9 秒內唔播翻頁聲，避免疊音），`reveal` 喺 quiz／拼字／機器揭曉，`done` 喺結尾代替號角同掌聲。冇設就用共用音效。
- Tommy（`placeTommy(shot)` 同 `public/autoclass-live.css`）：`full`（較細嘅全身，貼右邊）、`side`（較大半身，scene 右邊留 27cqw）、`off`（隱藏）。開場同結尾一律 `full`。閒時全身 clip 暫時停喺當前格（即係現有做法），未出新 idle 片。
- 已用臨時頁喺 1280×720 行完四個鏡頭同三個音效位，截圖睇過；`side` 時內容會縮窄。未驗證：真實 lesson 嘅其他 scene 類型（quiz、speak、city）配 `side`／`full` 嘅版面，要喺 E 期試點逐個睇。
- Cache 版本號已加（`autoclass.html`）。

## C 期實作紀錄（React host）

- 原本 React host 嘅 BGM 係成堂一首隨機歌，冇 per-scene mood。而家 `scene.bgm` 都生效：自訂 track、內置 5 個 mood（`BGM_MOODS`，同 web 一份表）、`silent`；冇寫 `bgm` 嘅 scene 用返「常用歌」（lesson 有 `lobby` track 就用佢，否則原本嘅隨機歌）。換歌時舊歌淡出、新歌淡入，載入失敗就用常用歌。
- Core（`packages/core/src/autoclass/live.ts`、`look.ts`）：每個 scene 開頭多一個 beat `{ bgm, tommy, cue: "enter" }`（只有 lesson 有 `audio`／`scene.bgm`／`scene.tommy` 先加，舊課冇變）；原本嘅 Start／correct／applause 音效 beat 帶 `cue`（enter／reveal／done）。`bgmChoice()` 將名轉成 track。
- Host：`LiveLessonPlayer` 讀 `script.audio.sfx` 播自訂 cue（enter 後 0.9 秒內唔播翻頁聲），並發出 `bgm`、`tommy` 事件；`useBgm` 多 track 淡入淡出；`LiveScene` 畫 `full`（只限 web，原生用角落半身）、`side`（較大半身，`pad` 式 scene 右邊留 27u）、`off`。
- 驗證：core 測試 112 個全過，core 同 host 嘅 typecheck 過。**未喺真 host 畫面跑過**（要登入同 pairing），所以 `side` 對 quiz、speak 等非 `pad` 版面嘅留位未驗證。

## D 期實作紀錄

- `lessonWarnings(script, { recent })`（lib/autoclass-script.mjs）新增四個檢查，只喺有 `audio`、`scene.bgm` 或 `scene.tommy` 嘅 lesson 觸發，舊課冇變：自訂音檔冇 `credit`、同一鏡頭連續超過 3 幕（冇寫 `tommy` 當 `bust`，Q&A scene 唔計）、有自訂 BGM 但全課同一首（4 幕或以上）、同最近儲存嘅 5 個課堂用同一批音檔。儲存 API（worker/autoclass-api.js `saveLesson`）會傳最近 5 課。
- 原計劃嘅「自訂 bgm 喺聽 clip／錄音 scene 冇設 `silent`」冇做：兩個 player 本身已經喺 clip 同錄音時靜音（`audioHold`），再提醒反而多餘。
- 「生成 prompt」：AI 草稿 API（`POST /api/autoclass/drafts`）只喺 `autoclass-ai-draft` 分支，未入 main，所以 main 冇 prompt 可改。生成 prompt 要嘅規則已經寫喺 docs/autoclass-lesson-rules.md（欄位同檢查都更新咗），草稿 API 合併時直接引用即可；而家用 Claude 生成課堂就跟 CLAUDE.md 指向嘅同一份文件。

## E 期實作紀錄

- 兩堂草稿：`autoclass-video/lessons/hk-tram-english.json`、`hk-market-english.json`，brief、scene plan、素材清單同 earshot 指令見 [autoclass-pilot-tram-market.md](autoclass-pilot-tram-market.md)。兩堂過 `validateLessonScript`，`lessonWarnings` 只剩六首 BGM 未有 credit（等 Pixabay 來源）。
- web player 補一個細位：lesson 有 `lobby` track 時，冇寫 `bgm` 嘅 scene 用 `lobby`，同 React host 一致。
- 未做：音檔（要用戶出）、真畫面預覽、儲存去站上（要明確 yes）。
