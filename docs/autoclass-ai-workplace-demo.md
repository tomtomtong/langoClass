# AI in the Workplace：45 分鐘現場示範課（主題化生成）

來源：`Corporate_Training_Demo_AI_in_the_Workplace_CourseBrief.pdf`。課堂草稿：`autoclass-video/lessons/ai-workplace-demo-v2.json`（id `ai-workplace-demo-v2`）。**未儲存去站上**，音檔未有。
舊草稿 `ai-in-the-workplace-demo.json`（未追蹤，冇音效同分鏡）原封不動。

## Course brief

- **主題／對象**：AI in the Workplace；香港公司職員同經理，冇 AI 經驗；英文。唔係長者課，所以用預設 `mist` 外觀，唔係 `elderly`。
- **學習目標**：識得 3 類日常工作可以用 AI 慳時間；記住一條安全用 AI 嘅規則（乜嘢唔可以貼入去）；體驗 AI 主持嘅現場課；帶走個人報告。
- **BGM 方向**：現代、乾淨、專注嘅輕電子加鋼琴，一個柔和琶音動機。四首：`lobby`（歡迎）、`ai-main`（教學，穩定）、`ai-focus`（試做同出口票，疏落、俾人思考）、`ai-lively`（quiz，明亮啲）。開場、結尾同聽／錄音位靜音。
- **招牌音效**：`enter` 通知輕鳴、`reveal` 鍵盤急速打字後一聲叮、`done` 完成鈴加辦公室輕掌聲。同電車（鐘）、街市（紙袋、收銀）完全唔同。
- **視覺方向**：mist 外觀，乾淨 emoji 圖標（📧 📊 🔒 ✅），冇新圖。逐項砌出嚟嘅 `build` 版面做「幾時用 AI」、前後對比同機密分類。
- **按鈕**：用現有 mist 外觀，題目同結果用文字加形狀，唔單靠顏色。
- **Tommy 語氣**：專業但有少少 `調皮`（「AI 就似個好勤力嘅實習生：快，永不疲倦，有時好有自信咁錯」）。

## Scene plan（對應 brief 嘅 10 節）

| # | Scene | brief 節 | 鏡頭 | BGM | 學員做嘅嘢 |
| --- | --- | --- | --- | --- | --- |
| 1 | warm-up | 01 開場 | side | lobby | 講名 |
| 2 | poll 幾耐用一次 AI | 01 Warm-Up Poll | bust | ai-main | 投票，Tommy 逐項講 |
| 3 | teach build 四個幫到手嘅位 | 02 Where AI helps | full | ai-main | 睇同聽 |
| 4 | teach build 前後對比 | 03 Before and After | bust | ai-main | 睇同聽 |
| 5 | quiz 邊個 prompt 好啲 | 03 | bust | ai-lively | 揀答案 |
| 6 | speak Can you summarise this? | 04 Say It | off | silent | 錄音 |
| 7 | speak Please draft an email… | 04 Say It | off | silent | 錄音 |
| 8 | ask（開放）試寫 prompt | 05 Try It | side | ai-focus | 錄音講 prompt |
| 9 | qa 60 秒 | — | — | 沿用 | 問 Tommy |
| 10 | teach build 機密／內部／公開 | 06 | bust | ai-main | 睇同聽 |
| 11–13 | quiz 三個個案 | 06 Confidential or Not? | bust／full／bust | ai-lively | 揀答案 |
| 14 | quiz 邊個做最後決定 | 07 Human or AI | bust | ai-main | 揀答案 |
| 15 | qa 300 秒 | 08 Live Q&A | — | 沿用 | 問 Tommy |
| 16–20 | quiz 五題 | 09 MC Quiz | full／bust／bust／full／bust | ai-lively | 揀答案 |
| 21 | ask（開放）出口票 | 10 Exit Ticket | side | ai-focus | 講一條自己嘅規則 |

結尾「Your personal report」由課後報告頁負責（學員手機 PDF）。brief 嘅 matching 題型冇對應 scene，用三個 quiz 代替。

## 素材清單

### 音效（earshot，你行指令）

| 檔名 | 用途 | 指令 | 狀態 |
| --- | --- | --- | --- |
| `aiwork-chime.mp3` | enter | `earshot make "a soft two-note notification chime, 0.8 seconds" -o aiwork-chime.mp3` | needs production |
| `aiwork-type.mp3` | reveal | `earshot make "a quick keyboard typing burst ending in one soft ding, 1 second" -o aiwork-type.mp3` | needs production |
| `aiwork-done.mp3` | done | `earshot make "a warm completion chime with light office applause, 3 seconds" -o aiwork-done.mp3` | needs production |

### BGM（建議 Pixabay，你下載）

| 檔名 | 用途 | 建議搜尋 | 狀態 |
| --- | --- | --- | --- |
| `aiwork-lobby.mp3` | 等候室、開場、Q&A 後段 | `calm corporate piano soft` | needs sourcing |
| `aiwork-main.mp3` | 教學、投票 | `minimal electronic light focus` | needs sourcing |
| `aiwork-focus.mp3` | 試做、出口票 | `ambient lo-fi concentration sparse` | needs sourcing |
| `aiwork-lively.mp3` | 測驗 | `upbeat corporate bright light` | needs sourcing |

揀歌時要同電車（爵士）、街市（木結他）有明顯分別，四首用同一個柔和琶音動機。下載後將來源頁、作者、license、日期俾我，我寫入 `audio.credit`。

### 圖

冇新圖。全部 emoji 同文字。

## 注意

- 全課用虛構例子（Tuesday 日曆測試），Tommy 同 Q&A 開場都提醒唔好貼真客戶或員工資料。
- 全課 163 句 Tommy 台詞，21 個 scene（Q&A 另計），喺上限入面。
- 預覽前未驗證：`side` 配開放題嘅版面、React host 嘅 `full`／`off`。
