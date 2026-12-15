# 試點：電車同街市（E 期）

兩堂英文入門課，對象係 60 至 80 歲香港學員，Tommy 用英文慢慢講（`speakingRate` 0.9，`pace` 1.2，`theme: elderly`）。課堂草稿喺 `autoclass-video/lessons/`，**未儲存去站上**（要你明確話好先儲存）。音檔未有，所以兩堂而家只可以靜音預覽；player 會用共用音效頂住。

| | 電車 `hk-tram-english` | 街市 `hk-market-english` |
| --- | --- | --- |
| 主題 | 問路線、報站名、落車、付錢同坐位 | 問價、講數量、有禮貌地買嘢 |
| 聲音性格 | 懷舊、輕快、慢板爵士／拉格泰姆，鐘聲 | 暖、有生活感、木結他或尤克里里，紙袋同收銀聲 |
| 招牌動畫 | 路線逐站砌出嚟（`teach.layout: "build"`） | 先睇成條街，鏡頭推入街市（`city` scene） |
| 圖像方向 | 全用 emoji 同大字，暫時冇新圖 | 街市相片場景（現有 `city` 場景），其餘 emoji |
| Tommy 鏡頭 | side → bust → full（路線）→ bust → off（錄音）→ side → bust → bust | side → off（街景）→ bust → full（問價 quiz）→ side → off（錄音）→ bust → bust → full（收尾錄音） |

## Scene plan

### 電車（10 個 scene，兩個 Q&A）

| # | Scene | 目的 | 鏡頭 | BGM | 學員做嘅嘢 |
| --- | --- | --- | --- | --- | --- |
| 1 | warm-up | 打招呼、講名 | side（近鏡，個人化） | lobby | 講 good morning 同名 |
| 2 | teach 路線問答 | Excuse me, does this tram go to Central? | bust | tram-main | 跟讀 |
| 3 | teach build 逐站 | Kennedy Town → Central → Wan Chai → Causeway Bay | full（指住路線） | tram-main | 睇同聽 |
| 4 | quiz 落車 | I'd like to get off here. | bust | tram-lively | 揀答案 |
| 5 | speak | Does this tram go to Central? | off | silent | 錄音 |
| 6 | qa 60 秒 | 前半堂問答 | （Q&A 版面） | 沿用 | 問 Tommy |
| 7 | teach 付錢坐位 | Tap your card；Let's go upstairs | side | tram-main | 跟讀 |
| 8 | poll 坐邊度 | 輕鬆分享，冇對錯 | bust | tram-lively | 投票，Tommy 逐項教 |
| 9 | spell | tram, stop, seat, bell, card | bust | tram-lively | 串字 |
| 10 | qa 90 秒 | 收尾問答 | （Q&A 版面） | 沿用 | 問 Tommy |

### 街市（11 個 scene，兩個 Q&A）

| # | Scene | 目的 | 鏡頭 | BGM | 學員做嘅嘢 |
| --- | --- | --- | --- | --- | --- |
| 1 | warm-up | 打招呼、講名 | side | lobby | 講 good morning 同名 |
| 2 | city 街市 | 先睇成條街，再推入街市 | off（畫面要成個 frame） | market-main | 睇 |
| 3 | teach 問價 | How much is this? | bust | market-main | 跟讀 |
| 4 | quiz 問價 | 揀正確問法 | full | market-busy | 揀答案 |
| 5 | teach 數量 | One kilo, please；That's all | side | market-main | 跟讀 |
| 6 | speak | How much is this? | off | silent | 錄音 |
| 7 | qa 60 秒 | 前半堂問答 | （Q&A 版面） | 沿用 | 問 Tommy |
| 8 | poll 先買乜 | 輕鬆分享 | bust | market-busy | 投票 |
| 9 | spell | fish, fruit, beef, egg, pear | bust | market-busy | 串字 |
| 10 | speak 收尾 | That's all, thank you. | full（慶祝） | market-busy | 錄音 |
| 11 | qa 90 秒 | 收尾問答 | （Q&A 版面） | 沿用 | 問 Tommy |

開場同結尾 Tommy 自動全身。冇寫 `bgm` 嘅位（intro、outro）用 `lobby` 曲。

## 素材清單

狀態：ready＝已經喺倉庫或者 R2；needs production＝要做；needs sourcing＝要揀同下載。檔案全部上載到 R2 共用媒體資料夾（`PUT /api/autoclass/media/:name`），lesson 已經用 `/uploads/autoclass/_media/<名>` 引用。

### 音效（earshot 生成，你行指令）

| 檔名 | 用途 | earshot 指令 | 狀態 |
| --- | --- | --- | --- |
| `tram-bell.mp3` | enter（每個新活動） | `earshot make "a tram bell, two soft dings, 1 second" -o tram-bell.mp3` | needs production |
| `tram-tap.mp3` | reveal（揭曉答案） | `earshot make "a short cheerful Octopus card tap beep, 0.7 seconds" -o tram-tap.mp3` | needs production |
| `tram-done.mp3` | done（完堂） | `earshot make "a tram bell ringing three times with a few people clapping softly, 3 seconds" -o tram-done.mp3` | needs production |
| `market-bag.mp3` | enter | `earshot make "a paper bag rustle, soft and short, 0.8 seconds" -o market-bag.mp3` | needs production |
| `market-till.mp3` | reveal | `earshot make "a soft cash register ka-ching, 0.8 seconds" -o market-till.mp3` | needs production |
| `market-done.mp3` | done | `earshot make "a market stall bell and a small happy crowd saying yay, 3 seconds" -o market-done.mp3` | needs production |

生成後先聽，太大聲或者太尖就重做。音量細位：lesson 已設 0.55 至 0.7，仍然太大再調 `audio.sfx.*.volume`。

### BGM（建議由 Pixabay 揀，你下載）

兩堂各三首，同一個動機，唔同編排。要乾淨、冇人聲、可循環（或者結尾可以淡出）、長度 2 至 4 分鐘。

| 檔名 | 用途 | 建議搜尋關鍵字 | 狀態 |
| --- | --- | --- | --- |
| `tram-lobby.mp3` | 等候室、開場、結尾 | `nostalgic vintage jazz piano slow` | needs sourcing |
| `tram-main.mp3` | 教學 | `ragtime waltz gentle acoustic` | needs sourcing |
| `tram-lively.mp3` | 練習、quiz、投票 | `light swing upbeat cheerful` | needs sourcing |
| `market-lobby.mp3` | 等候室、開場、結尾 | `warm acoustic guitar morning` | needs sourcing |
| `market-main.mp3` | 教學、街景 | `ukulele happy light` | needs sourcing |
| `market-busy.mp3` | 練習、quiz、投票 | `upbeat acoustic bouncy` | needs sourcing |

揀歌時留意：電車三首同街市三首聽落要明顯唔同（電車偏爵士，街市偏木結他），唔好用同一首嘅變奏。下載後記低每首嘅來源頁、作者、license 同日期，我會寫入 `audio.credit`。呢六首未有 credit 之前，儲存 lesson 會有警告（唔擋儲存）。

### 圖

兩堂都用 emoji 同大字，冇新圖要做。街市用現有 `city` 街景（`public/autoclass-city.js`）。想加主題圖再另外議。

## 你接落嚟做

1. 行六條 earshot 指令，聽過，覺得 OK 就上載。
2. 揀六首 BGM，下載，將來源資料俾我。
3. 我寫 `audio.credit`，再一齊喺大屏幕同 390px 手機預覽兩堂（靜音、聽 clip、錄音、reduced motion）。
4. 你話好，我先將兩堂儲存去站上。

## 預覽注意

- 音檔未上載前，自訂 BGM 載入失敗，web 會跌返 `warm`，React host 會用返常用歌；自訂音效會靜音。
- 未驗證項（要喺真 host 睇）：`side` 配 quiz、spell、poll 嘅版面；React host 嘅 `full` 同 `off`。
