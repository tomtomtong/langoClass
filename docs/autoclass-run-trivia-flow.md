# 運動冷知識：跑步 第 1 課「跑步係咪飛緊？」

廣東話，小學，9 頁，估算約 8 分半至 9 分半鐘（按每秒 4 至 5 個字，未有真配音）。
課程：`autoclass-video/lessons/run-trivia-1-flying.json`；場景：`public/autoclass-scenes/run-trivia-1.js`；識跑識行嘅角色：`public/autoclass-scenes/runner.js`（之後幾課共用）。

## 冷知識同出處

- 行路成日都有一隻腳掂地，跑步有一刻兩隻腳都離地：healthline.com/health/fitness/running-gait
- 頂尖短跑手全速時約六成時間離地：Murphy 等 2021（PMC8580521），19 個美國頂尖男子短跑手，每步著地 0.090 秒、騰空 0.124 秒，58% 係計出嚟
- 1878 年 Muybridge 用 24 部相機影馬：ebsco.com/research-starters/visual-arts/muybridge-photographs-galloping-horse

## 流程

1. 打招呼：Ryan 跑入嚟，留低腳印
2. 故事：Ryan 張海報相，Dan 兩隻腳都冇掂地；Jessica：「你改圖呀？」
3. 估一估：跑步有冇一刻，兩隻腳都離地
4. 故事：24 部相機影馬，Chris 影慢鏡，第二格兩隻腳都喺空中；Jessica 道歉
5. 一齊試：原地行，再原地細步跑，坐低
6. 學原理：踩、彈、飛
7. 小測：三格慢鏡，邊格一定係跑緊
8. 故事：四個人一齊跑，搵到四個人都離地嗰格，做海報「我哋識飛」；再有人問「你哋改圖呀？」，今次係 Jessica 答
9. 問答

## 做法

- 跑步姿勢由幾個關鍵角度計出嚟：`run` 每步 42% 著地、58% 騰空；`walk` 永遠有一隻腳掂地（有測試）。
- 跑步、雲同跑道用 CSS 郁，所以 Uncle Tommy 問問題、場景未開始嗰陣，畫面都係郁緊。減少動態效果時會停。
- 故事場景跟對白嘅估算時間行（`beats`）；改對白長短，要改返場景入面嗰行數字。
- 動作只係原地做，唔賽跑、唔合埋眼郁。

合併、deploy 同存入 CMS 都要 Kobe 話得先做。

# 第 2 至 5 課

同第 1 課一樣：廣東話，小學，每課 9 頁，冇真配音，場景喺 `public/autoclass-scenes/run-trivia-2.js` 至 `run-trivia-5.js`，共用小道具喺 `run-trivia-props.js`。長度係按每秒 4 至 5 個字估算。

| 課 | 課程檔案 | 估算 | 故事 | 開頭嘅疑問，結尾點答返 |
|---|---|---|---|---|
| 2 對手唔郁，跑步會點？ | `run-trivia-2-arms.json` | 8:18 至 9:11 | Jessica 著大菠蘿衣服跑步，對手郁唔到 | 點解跑到左搖右擺；喺衣服開兩個窿，伸返對手出嚟 |
| 3 聽到聲先跑，都會犯規？ | `run-trivia-3-start.json` | 8:24 至 9:17 | Dan 同機械人嘟嘟鬥起跑 | 機械人話快過 0.1 秒就係偷步；Dan 學識望前面，用耳仔聽 |
| 4 人同馬跑，邊個贏？ | `run-trivia-4-horse.json` | 8:06 至 8:57 | Chris 想同小馬棉花糖鬥長跑 | 馬快，但係會熱親；最後大家一齊行返去，等棉花糖涼返 |
| 5 點解要跑 42.195 公里？ | `run-trivia-5-marathon.json` | 8:37 至 9:34 | Ryan 睇舊電影，追查 0.195 嚟自邊度 | 1908 年由城堡草地跑到運動場皇室包廂 |

## 冷知識同出處

- 第 2 課：13 個跑手喺跑步機試，對手放背後多用約 3% 力，放頭頂多用約 13%（Arellano 同 Kram 2014；phys.org 報道）。
- 第 3 課：起跑反應快過 0.1 秒當偷步：World Athletics 網站一篇講起跑系統嘅舊新聞，同 2022 年 Devon Allen 0.099 秒被取消資格（arXiv 2506.11460）。嗰篇論文亦話人可能真係做到快過 0.1 秒，所以對白只講「規則」，唔講「人冇可能」。現行規則書 PDF 開唔到，未直接核對。每條線道後面都有喇叭：Smithsonian。
- 第 4 課：威爾斯 Man v Horse 由 1980 年開始，人贏過 2004、2007、2022、2023、2025 年，2026 年係馬贏（Visit Wales、Wikipedia）；馬熱得比人快 3 至 10 倍（University of Guelph）。
- 第 5 課：1896 年約 40 公里；1908 年由溫莎堡草地跑到皇室包廂，42.195 公里；1921 年先定做標準，點解揀呢個數冇記錄（Olympic Museum）。Dorando Pietri 行錯方向、跌低五次、畀人扶過終點，所以被取消資格，第二日收到皇后嘅金杯（Olympics.com、St George's Windsor）。Sabastian Sawe 2026 年倫敦 1:59:30。世界紀錄會變，上線前再查一次。

## 安全

- 活動全部原地做，冇賽跑，冇人合埋眼跑。第 4 課提要飲水同抖涼。
- 第 2 課「對手放頭頂」只係原地慢跑十秒。

## 做法

- `runner()` 多咗 `hold`（手放背後、頭頂、兩邊）、`costume` 同 `wobble`。
- 對白長短同場景時間有測試對住（`worker/autoclass-scenes.test.js`）；改對白要一齊改場景嗰行數字。
