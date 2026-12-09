# LangoClass × Lango 3.0 Rewards 接駁設計

狀態：設計草稿（2026-11-10），2026-12-07 加入 autoclass 同 Spell race，未實作。
資料來源：`~/Lango3.0` 的 `REWARDS_API.md`、`REWARDS_RULES_PLAN_ZH.md`、`shared/rewardRules.ts`、`workers/results/rewards.ts`、`Lango-rewards-payout.xlsx`（「Lango Class」頁）。

## 1. 目標

學生喺 LangoClass 完成練習（老師課堂同 autoclass 兩邊都計，因為係同一個 Lango ecosystem），除咗課堂分數（pts），亦要拎到 Lango 3.0 錢包嘅 **XP 同粟米**，同 App、Buddy 加埋同一個學生錢包，並出現喺 3.0 嘅 Level、首頁同每週班 XP 榜。

不在範圍：寶石（目前全部上限 0）、錢包扣數／商店、App 端改動、langomon／langoparent。

## 2. 現狀

| | LangoClass | Lango 3.0 |
|---|---|---|
| 分數 | 課堂 pts（MC 300、Fast 500、Video 200、Buzz In 300、Open answer 300／150） | XP、粟米、寶石、Level（每級 700 XP） |
| 儲存 | D1 `score_records`（per teacher + class + room + exercise + student） | D1 `student_reward_ledger`，每筆一個 entry，餘額 = 總和 |
| 計算 | Room Durable Object，練習完 `queue*Scores` | results Worker 按作答紀錄計，App 只預覽 |
| 學生身份 | `studentUserId` = newcms user id | `student_id` = CMS user id（同一個 id） |
| 連接 | 只共用 `log.lango.ai`（診斷、class activity，無分數） | 平台 API 已開，`langoclass` key 已發 |

3.0 已於 2026-10-16 切換，D1 ledger 係唯一餘額；Class 未接，所以 Class 練習而家完全冇獎勵。

## 3. 原則

1. **兩套分數分開。** 課堂 pts 繼續只做 room／學期排行，**唔入錢包**（派獎表決定）。錢包 XP／粟米另外按 App 費率組計。
2. **Class 自己計，3.0 只記帳。** 平台 API 只收 delta，唔會替 Class 計。費率由 `GET /api/platform/rewards/rates` 讀，唔寫死。
3. **每個學生每個 room 每個練習每一輪最多一筆。** 靠 idempotency key（含輪次）保證。同一個 room 重開同一個練習係新一輪（§9 決定 4）。
4. **獎勵失敗唔影響上課同課堂分數。** 全部喺 Durable Object 背景 outbox 做，同分數存檔一樣可重試。

## 4. 費率與對應

Class 練習類型 → 3.0 費率組（見 `REWARD_RATES`，以 `rates` endpoint 為準）：

| Class 類型 | 費率組 | 計法 | XP／粟米 |
|---|---|---|---|
| `mcquiz` | MC | 每題第一次答啱（Class 每題只答一次） | 20／3 |
| `fastmcquiz` | LIGHTNING | 每題答啱，唔另加速度獎 | 20／3 |
| `video` | VIDEO | 參加者睇完 1 次 | 40／6 |
| `buzzin` | SENT | 得勝者（搶到或被抽中）1 次，其他人 0 | 32／4 |
| `openanswer` | SENT | 見 §9 決定 1 | 32／4 |
| `spellrace` | TYPED（建議） | 每個串啱嘅字 | 24／3 |
| image／voice assignment | VIDEO／PARAGRAPH | 本 Worker 暫時冇呢兩種 | — |

通用規則（派獎表）：
- 答錯、冇答、中途退出：該題 0，唔另加出席 XP。
- **重做**：同一 teacher + class + exercise 已經獎過，今次 XP 四捨五入減半，粟米 0。
- 寶石：不派。

例子：5 題 MC 全啱 = 100 XP／15 粟米；Fast 8 題啱 7 = 140 XP／21 粟米。

### 4.1 Autoclass

Autoclass 同老師課堂行同一個 Room DO，派獎走同一條路（§5），唔另起。分別：

- **有對錯嘅 quiz／spell**（文字 id，例如 `autoclass-animal-homes-q1`）：已經存入 `score_records`，照 §4 表派。
- **Warm-up、open 題、poll**（`autoclass: true` 或 `warmup: true`）：而家唔存分數。課堂規則（`docs/autoclass-lesson-rules.md`）講明呢啲「冇分、部機只講多謝」。**唔派粟米**（§9 決定 5，2026-12-07）：只有有對錯嘅題先派。
- **重做**：autoclass 同一課好可能重播俾同一班，`exercise_id` 由課堂 id 組成，所以跨 room 重玩會減半（同老師課堂一致）。
- **學生身份**：見 §5.4 名單檢查。長者班如果冇 CMS 帳戶，就自然全部 skip，唔會出錯。

## 5. 資料流

```
Room DO（練習完）
  queue*Scores ──▶ pendingScores（已有）
        │
        ▼ #flushScores（已有，每次 flush／alarm 重試）
  1. saveScoreBatch → score_records            （課堂分，已有）
  2. 計獎勵：reward_grants 內查重做 → 算 xp／corn   （新）
  3. POST results.lango.ai/api/platform/rewards/adjustments  （新）
        │
        ▼
  Lango 3.0 D1 ledger ──▶ App 餘額／Level／每週班 XP 榜
```

### 5.1 Batch 需要多帶的資料

現時 batch 只有每人一個 `score`。要補每人：
- `correctCount`、`totalQuestions`（quiz：`player.correctAnswers` 已有，題數 = `game.quiz.questions.length`）
- `unit`：video／buzzin 係「完成／得勝」旗標

`score_records` 嘅 body 唔動，舊資料同 `/api/scores` 唔受影響。

### 5.2 新表 `reward_grants`（migration 0007）

一個學生一個 room 一個練習一行，同時做 **outbox 狀態、重做判斷、審計**：

```
room_id, exercise_id, run, student_id       -- 主鍵（run：同 room 同練習第幾輪，由 1 起）
teacher_id, class_id, exercise_type, rate_group
units, xp, corn, is_redo
status          -- dry_run | pending | applied | skipped | failed
attempts, last_error, created_at, applied_at
```

- **重做判斷**：同 `teacher_id + class_id + exercise_id + student_id`、`room_id` **唔同**、而且 `status = applied` 且 `xp > 0`，就係重做。同一個 room 重開（`run` ≥ 2）**唔當重做**，全額派（決定 4）。用「真係獎過」而唔係「參加過」，否則 Buzz In 輸家（0 分）會令之後第一次得勝被當重做。
- 為咗查重做，`reward_grants` 加索引 `(teacher_id, class_id, exercise_id, student_id)`。
- 切換前已經喺 `score_records` 有紀錄但冇 `reward_grants` 嘅舊練習：**唔當做過**（§9 決定 2）。

**實作補充（2026-12-07，第 3 步）**
- `room_id` 用 `<roomId>-<session createdAt base36>`：room id 關咗之後會再派俾第二班，加埋開堂時間先唔會撞 key。
- `run`：host 揀練習、開下一個練習、開 quiz、開 Spell race 都算一個新回合；同一個回合入面同一練習排咗兩次分（例如 end 兩次）都係同一個 `run`，唔會雙計。
- `REWARDS_ENABLED` 唔係 `"true"`：grant 照計照存，狀態係 `dry_run`，永遠唔送出；冇 key 都用內置費率計（只用嚟對數）。重做判斷都計埋 `dry_run`，咁對數睇到嘅就係真實數字。開啟之後先用 3.0 rates endpoint，`dry_run` 唔計入真重做。
- 讀唔到費率：batch 留低，每分鐘試一次，最多 10 次，之後 `rewards_given_up` log 並放棄；讀費率失敗後一分鐘內唔再問 3.0，堂上嘅 event 唔會等。

### 5.3 Adjustment 請求

```
POST https://results.lango.ai/api/platform/rewards/adjustments
Authorization: Bearer <langoclass platform key>

{
  "student_id": "<studentUserId>",
  "idempotency_key": "room:<roomId>-<createdAt36>:exercise:<exerciseId>:run:<n>",
  "xp_delta": 100,
  "corn_delta": 15,
  "note": "class mcquiz 5/5"
}
```

**Idempotency key 唔使加學生 id。** 3.0 ledger 嘅唯一性係 `(student_id, entry_key)`，同一個 key 喺唔同學生係各自一筆。（要留意 `roomId` 要符合 `A-Z a-z 0-9 . _ : -`，總長 ≤ 128。）

回應處理：
- `200 applied:true / false` → `status = applied`（`false` 即係重送，安全）。
- `409 idempotency_key_conflict` → 同 key 但數字唔同，標 `failed` 並寫 error log，**唔自動重試**（代表重做判斷或計算有 bug）。
- `400` → 標 `failed`，唔重試。
- `401`／網絡錯誤／`5xx` → 保持 `pending`，下次 flush／alarm 用**同一個 key** 重試，沿用 `SCORE_RETRY_MS`。

Batch 只可以喺分數存檔**同**獎勵全部 `applied`／`skipped`／`failed`（終局）之後，先從 `pendingScores` 移走。獎勵一直重試失敗唔應該阻止 room 關閉太耐：設上限（例如 10 次或 24 小時），之後標 `failed` 並留 log 俾人手補。

**實作（2026-12-07，第 5 步）**：`REWARDS_ENABLED=true` 時，Room 存咗 grant 就即刻送（`sendPendingGrants`），部機照樣即刻顯示「+N 粟米」，唔等 3.0。送唔到嘅留 `pending`，room 每分鐘再試，最多 10 次；之後交俾每個鐘嘅 cron（`sweepPendingGrants`，只送 10 分鐘前整嘅），超過一日仍然 `pending` 就標 `failed`（`last_error` 寫「gave up after a day」）。room 同 cron 同時送同一筆都安全：3.0 用 idempotency key，第二次回 `applied:false`。

### 5.4 跳過條件（`status = skipped`）

- `rate = 0`（答錯、冇完成、非得勝者）。
- Demo／dev 班（`classId` 非數字、或 dev account）：學生唔係 CMS user。
- **學生唔喺班名單**：`join_session` 嘅 `userId` 由學生部機自己報，server 冇核實（`worker/room-events.js` `joinSession`），冇填就變 `web_…`。所以只派俾 `userId` 喺 host 帶入嘅 `studentList`（CMS 班名單）入面嘅人；`web_…` 同名單以外一律 skip。同班同學冒認對方嘅風險仍在（課堂分已經係咁），如要再收緊，join link 要帶 server 簽嘅 token（另一項工程）。

**錢包 id（2026-12-07，3.0 團隊確認 ledger 嘅 `student_id` = CMS 登入嘅 `user.id`，即 3.0 App 嘅 `student.id`；一定唔可以用學校編號 `student.student_id`）**：3.0 App 入課堂用 `student.student_id`（學校學生編號）先，冇先用 `student.id`；lookup 連結用 user id。所以 room 用班名單嘅 `id`／`studentCode`／`username`（唔分大細楷）搵返學生，grant 一律用名單嘅 `id` 入錢包，部機通知就照用學生入房用嘅 id。

**未證實**：CMS 班學生 endpoint（`/api/schools/{school}/classes/{class}/students`）嘅 `id` 係咪等於 `user.id`，3.0 嗰邊冇證據。開派之前，用名單上一個學生嘅 `id` 打 `GET /api/platform/rewards/students/{id}`：`imported: true` 即係同 CMS export 一致（只讀，唔改餘額）。

`REWARDS_ENABLED` 關閉或者冇 platform key **唔係** skip 原因：grant 照計照記（`dry_run`），只係唔送去 3.0，方便第 3 步對數。

### 5.5 部機顯示「+N 粟米」

- 練習完 Room DO 計 grant（包括 D1 查重做）時，就即刻發 `reward_earned { exerciseId, corn, xp }` 俾嗰個學生部機。顯示嘅數字同入帳嘅一樣，因為係同一筆 grant；入帳就喺 outbox 背景做。
- 只顯示粟米，唔顯示 XP（長者學生睇唔明 XP，小朋友喺 3.0 App 睇到 Level）。
- `corn = 0`（答錯、重做、唔喺名單、`REWARDS_ENABLED` 關閉）就**乜都唔顯示**，唔可以出「+0」，避免答錯嘅人覺得被罰。
- 位置：答啱嘅結果畫面底，一粒粟米圖示加「+3 粟米」，字最少同結果字一樣大（390px 闊都清楚）。一節完嘅 finished 頁可以加總「今堂共 +15 粟米」。
- Autoclass：只喺 quiz／spell 結果出；warm-up、open 題、poll 仍然只講多謝。實作時要將呢條加入 `docs/autoclass-lesson-rules.md` 嘅 join 頁規則。
- 3.0 入帳失敗唔會收返部機上嘅字；`failed` 由補發處理（待決定 9）。

## 6. 設定

| 名稱 | 類型 | 說明 |
|---|---|---|
| `REWARDS_PLATFORM_KEY` | Worker secret | `langoclass` platform key，由 Lango 3.0 團隊提供，**唔入 repo** |
| `REWARDS_API_URL` | var | `https://results.lango.ai` |
| `REWARDS_ENABLED` | var | `"true"` 先派獎；關住時只記 `dry_run` |

費率：Worker 啟動後第一次用時讀 `GET /api/platform/rewards/rates`，快取（例如 10 分鐘）。讀唔到就用上一次快取；從未讀過就 `pending` 重試，**唔用寫死數字亂派**。

## 7. 對 3.0 的影響

- 每週班 XP 榜只排除 `cms-import`、`lango3-local-xp`，所以 Class 派出嘅 XP 會自動計入。老師用 Class 做練習，學生喺 App 睇到自己排名升。
- Class 粟米會令每個學生嘅粟米增加；派獎表有估算每課約 100 粟米，Class 一堂幾個練習會同一個量級，需要同 3.0 團隊確認冇問題（§9 決定 3：第一版唔設上限，上線後睇數據）。
- 平台 ledger entry 嘅 `source` 係 `platform:langoclass`，可以喺 3.0 後台用嚟區分來源。
- 3.0 冇每日／每平台上限（單次 ±1,000,000 先係硬限），防濫發靠 Class 自己同 idempotency key。開 `REWARDS_ENABLED` 之前先睇 `dry_run` 嘅總量。
- 重做規則同 3.0 一樣（半 XP、冇粟米），但兩邊唔知對方：3.0 按「學生做過同一練習」計，Class 按同 class 同練習。同一學生喺 App 同課堂做同一題可能各拎一次全額，接受（2026-12-07）。

## 8. 測試

- 單元：每種 `exerciseType` 嘅 XP／粟米（用派獎表「試算」例子：5 題 MC 全啱 = 100／15，8 題 Fast 啱 8 = 160／24）、重做減半、輸家 0 分唔建 grant。
- Room DO：batch flush 時 3.0 回 `5xx`／網絡錯誤 → 仍然 `pending`，下次同 key 重試；`applied:false` 唔重複計。
- 重做：同 class 同 exercise 另開 room 重玩 → XP 減半、粟米 0；Buzz In 先前輸、之後贏 → 唔係重做。
- 隔離：獎勵失敗唔影響 `score_records` 存檔，唔影響 room 關閉流程（只受 §5.3 上限影響）。
- 對接：3.0 冇獨立 UAT，只有 `results.lango.ai` 同一條 langoclass key。`adjustments` 直接寫入真 ledger，Class 只會加唔會減，所以扣唔返：第一次真派只可以用用戶指定嘅測試學生（要喺某班 CMS 名單入面），唔好用真學生。先用 `GET /rates` 試 key，再用 `GET /students/{id}` 讀餘額，上一堂之後再讀一次對數。

## 9. 決定與待決定

### 已決定（2026-11-10）

1. **Open answer（Everyone Answers）**：對應 SENT（3.0 嘅 PRON_SENT），每題判啱 32 XP／4 粟米，部分啱 XP 減半（16）、粟米照 4 減半為 2。3.0 冇對應規則，技術上冇問題；用戶 2026-12-07 批准。
2. **切換前舊練習**：**唔算**做過。接駁之日起先有 `reward_grants`，之前 `score_records` 唔用嚟判斷重做。
3. **粟米上限**：第一版**唔設上限**，上線後睇數據（估算一堂 3–4 個練習約 50–60 粟米）。
4. **同 room 重開同練習**：**每輪全額照派**。`run` 由 Room state 記每個 exercise 開咗幾多次，key 為 `room:<roomId>:exercise:<exerciseId>:run:<n>`。課堂 pts 仍然只存第一輪（`score_records` 現有 `INSERT OR IGNORE`），所以錢包同 pts 會有分別，接受。

> 風險：決定 3 加決定 4 即老師同一個 room 不斷重開同一練習，每輪都全額派 XP／粟米，而跨 room 重玩先減半，規則唔一致，亦係最易被刷嘅位置。上線後重點睇每個 room 每個學生嘅 `run` 數同粟米總量；如有濫用，先加每 room 每練習最多 N 輪，或將 `run` ≥ 2 當重做。

5. **Autoclass 參與（2026-12-07）**：warm-up、open 題、poll 唔派粟米，只派有對錯嘅 quiz／spell。
6. **部機顯示粟米（2026-12-07）**：學生嘅 join 頁（老師課堂同 autoclass）喺練習結果顯示「+N 粟米」。做法見 §5.5。
7. **Spell race 費率組（2026-12-07）**：TYPED，每個串啱嘅字 24 XP／3 粟米，同 3.0 嘅 spelling（typed）一樣。
8. **Platform key（2026-12-07）**：3.0 已重發所有平台 key（舊 key 失效，會回 401）。langoclass 只有一條 key，冇獨立 UAT；由用戶經安全渠道收，自己 `wrangler secret put REWARDS_PLATFORM_KEY` 放入 Class Worker，唔貼喺任何 chat。

### 待決定

9. **失敗補發**：`failed` 嘅 grant 由邊個、用咩介面補（admin 頁？腳本？）。
10. **Image／voice assignment**：呢個 Worker 未有，等有再定。
11. **測試學生**：用戶指定一個喺某班 CMS 名單入面嘅測試學生，用嚟第一次真派。

## 10. 分階段

1. ~~申請 key、確認待決定、知會 3.0 團隊~~（2026-12-07 已確認，等新 key）。
2. Migration 0007 + `worker/reward-grants.js`（費率 → grant 計算，純函數 + 單元測試）。
3. 接入 `#flushScores`，`REWARDS_ENABLED=false` 部署，只寫 `reward_grants`（status `dry_run`，唔 call API），對數。
4. 部機「+N 粟米」（§5.5）：join 頁（舊版同 join-next）加 `reward_earned`，`REWARDS_ENABLED=false` 時唔會出現。
5. 放好 key，`GET /rates` 試通，用 `GET /students/{id}` 核對班名單 `id`（`imported: true`）；打開 `REWARDS_ENABLED`，用測試學生上一堂，對 3.0 餘額同部機顯示一致（冇 UAT，係 production）。
6. Production 打開，觀察 `scores_saved`／reward error log 一個星期。
