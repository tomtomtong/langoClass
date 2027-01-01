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
