# AI 呃人偵探隊（AI 防騙故事課程，五課）

## 課程簡介

香港小四至小六課室，廣東話，稱學生做「同學」。五課都係故事課：每課一個 Lango 角色差啲俾 AI 呃，
偵探隊（Chris、Dan、Jessica、Ryan 同 Uncle Tommy，加 Chris 隻鸚鵡波波）一齊查案。每課教一種 AI 騙案，
最後都收喺同一個三步法：停、查、問。角色性格跟 Lango 人設：Chris 懂科技又調皮，Dan 樂觀心地好，
Jessica 成績好，Ryan 好勝但學識合作，Uncle Tommy 風趣、有少少孤寒同易心急，但係學生嘅英雄。

| 課 | 檔案 | 騙案 | 主角 | 重點 |
| --- | --- | --- | --- | --- |
| 1 | `ai-scam-story-1-voice.json` | AI 假聲求救電話 | Dan | 把聲似唔代表係本人；收線，打返本人；定暗號 |
| 2 | `ai-scam-story-2-deepfake.json` | AI 假片（deepfake）送禮 | Ryan | 嘴形、眼、手指、邊位；唔撳唔登入；問官方 |
| 3 | `ai-scam-story-3-fake-site.json` | AI 假網站平機票 | Chris | 太平、倒數、怪網址；自己開官方 app；問大人 |
| 4 | `ai-scam-story-4-ai-bot.json` | 「AI 師傅」保證贏、要密碼 | Ryan | 保證就係警號；密碼驗證碼邊個都唔俾；一齊睇 |
| 5 | `ai-scam-story-5-video-call.json` | AI 假視像通話（假校長） | Uncle Tommy | 視像都可以係假；打返辦公室；全課溫習停查問 |

故事入面嘅 lango-air.com 係虛構航空公司。第五課提到 2024 年香港有公司職員喺 AI 假視像會議俾人呃咗大約二億港元。
有懷疑可以叫大人打警方防騙易熱線 18222。

## 視覺同聲音

- **畫風**：跟 lango30 Book A 課程片（Kobe 12 月 21 日要求）。`visualStyle: "paper-collage"`，`theme: "mist"`。故事卡用 SVG 加 GSAP
  （`public/autoclass-scenes/ai-scam.js`，15 個 `scam-*` 場景）：用正式角色圖（`public/assets/characters` 四個學生，
  Uncle Tommy 用 transitions 嘅三個姿勢），經 Book A 嘅 paperF 濾鏡變成剪紙公仔（輕微扭曲、紙紋、奶白剪邊、細陰影）；
  背景係 Book A 嘅六張紙藝場景（屋企、課室、走廊、睡房、遊戲室、公園），慢慢推近；講解卡用 Book A 嘅米色紙頁。
  對白用奶白對話框，重點字用白邊彩色膠囊，加 Book A 嘅星星同彩紙碎。素材放喺 `public/assets/autoclass/ai-scam/`（webp）。
  紫色聲波代表 AI 假聲，紅圈虛線代表破綻，綠剔代表核實咗，黃色三角代表危險訊號。
- **固定元素**：波波每課都出現，最後一課飛過「停、查、問」三張卡。每課故事卡分三幕：出事、AI 點樣呃、點樣破案。
- **音樂**：未有本課專屬音檔，用共用氣氛：故事卡 `playful`，教學卡 `warm`，計分題 `energy`，投票、開口同問答 `silent`。
  日後如製作專屬聲音，建議：入場用短促「叮咚」來電聲，揭曉用放大鏡「嚓」一聲，完課用三粒上升音。要用 earshot 整，
  或者由用戶喺音樂庫揀，記錄來源同授權後先加入 `audio`。
- **Tommy 鏡頭**：熱身 `side`，故事卡 `bust`，投票同計分題 `side`，教學卡 `bust`，最後問答 `full`；同一鏡頭最多連續三幕。

## 場景計劃（每課相同結構）

| 幕 | 種類 | 學員做咩 | 畫面、Tommy、音樂 |
| --- | --- | --- | --- |
| 開場 | intro | 聽 Tommy 介紹今日主角 | 全身 Tommy，標題「AI 呃人偵探隊」加今課案件名 |
| 1 | ask 熱身 | 打招呼、講名 | 側邊 Tommy，靜音，15 秒 |
| 2 | fact 故事一 | 估「發生咩事」，跟住做動作 | 出事場景（例如 Dan 接電話），角落 Tommy，playful |
| 3 | fact 故事二 | 估「點解係假」，跟住做動作 | AI 點樣呃（假聲、假片破綻、假網址、AI 師傅、假校長），角落 Tommy |
| 4 | poll | 投票「你會點做」 | 每個選項有教學解說，側邊 Tommy，靜音 |
| 5 | teach | 學危險訊號 | emoji 卡逐張揭示，角落 Tommy，warm |
| 6 | quiz | 手機答計分題 | 側邊 Tommy 逐個讀選項，energy |
| 7 | qa | 問 Tommy | 60 秒，靜音 |
| 8 | fact 故事三 | 估「點樣破案」，跟住做動作 | 破案場景，角落 Tommy |
| 9 | teach | 學三步（停、查、問） | emoji 卡，角落 Tommy |
| 10 | quiz | 手機答計分題 | 側邊 Tommy，energy |
| 11 | ask | 開口分享或答題（第二、四課計分，其餘分享） | 側邊 Tommy，30 秒，靜音 |
| 12 | qa | 最後問答 | 90 秒，全身 Tommy，靜音 |
| 結尾 | outro | 重溫四行重點、預告下一課 | 全身 Tommy，偵探徽章 |

## 素材清單

| 素材 | 用途 | 狀態 |
| --- | --- | --- |
| `scam-dan-call`, `scam-voice-clone`, `scam-call-back` | 第一課三幕 | ready（手繪 SVG） |
| `scam-tommy-video`, `scam-deepfake-clues`, `scam-real-tommy` | 第二課三幕 | ready |
| `scam-cheap-ticket`, `scam-fake-url`, `scam-official-app` | 第三課三幕 | ready |
| `scam-game-rank`, `scam-ai-master`, `scam-team-help` | 第四課三幕 | ready |
| `scam-principal-call`, `scam-kids-rescue`, `scam-stop-check-ask` | 第五課三幕 | ready |
| 專屬 BGM 同三個提示聲 | 全課程 | needs sourcing（暫用共用氣氛） |
| 角色把聲 | 角色對白 | 暫時全部由 Tommy 讀；如要每個角色一把聲，要另外揀 ElevenLabs voice |

上線次序：先部署（新場景要喺 live worker 先畫到），再逐課儲存去 D1。部署、合併同儲存都要用戶講好先做。

## 新動畫版（第 1 課樣板）

第 1 課改成同跑步冷知識、寫字課一樣嘅新格式：每頁都有手畫動畫，角色自己講對白。第 2 至 5 課見下一節。

- **場景**：`public/autoclass-scenes/ai-scam-1.js`，18 個 `scam1-*` 場景加 4 個圖示。舊嘅 `scam-*` 場景仍然保留，因為 CMS 入面未更新嘅課仲用緊。
- **聲音**：Dan、Ryan、Chris、Jessica 用自己把聲。「電話把聲」特登用 Jessica 把聲，「波波」用 Dan 把聲，
  等同學親耳聽到「把聲似，未必係本人」。
- **流程**（13 頁，估計約 12 分鐘）：打招呼；故事「電話響喇！」；投票連三段講解；故事「波波學人講嘢」；三個危險訊號；
  動作遊戲「停唔停？」；小測；故事「打返去！」；停、查、問；小測；故事「假 Jessica 又嚟喇！」；諗暗號；最後問答。
  舊版中段嘅 60 秒問答已經拎走。
- **資料來源**：美國 FTC（短短一段網上聲音就可以仿製；用自己知道嘅號碼打返去；禮品卡號碼係警號）、
  McAfee（幾秒錄音往往已經夠；同屋企人定暗號）、醫管局防騙單張（防騙易熱線 18222）。

## 新動畫版（第 2 至 5 課）

每課 13 頁，估計約 12 分鐘，做法同第 1 課一樣。共用嘅圖喺 `public/autoclass-scenes/ai-scam-props.js`，每課 18 或 19 個場景加 4 個圖示（`ai-scam-2.js` 至 `ai-scam-5.js`）。

| 課 | 主角 | 故事 | 結局 |
| --- | --- | --- | --- |
| 2 Uncle Tommy 派錢？ | Ryan | 手機片入面嘅 Uncle Tommy 派錢；嘴形、眼、手指、耳仔四個破綻 | 接力賽贏咗，四隻手指嘅假 Tommy 又嚟頒獎，四個人一齊嗌停 |
| 3 平機票去探 Jessica？ | Chris | $380 機票，網址尾多咗一截狐狸尾，倒數數完又由頭數 | 門鐘響，Chris 先打返 Jessica 本身個號碼，原來佢真係返咗嚟 |
| 4 AI 師傅保證贏？ | Jessica | 考試第一、打機包尾；俾咗 $100 點數卡，Ryan 及時擋住驗證碼 | 同 Ryan 練習，由包尾變第二 |
| 5 Uncle Tommy 中伏？ | Uncle Tommy | 假校長視像通話，要佢過 $8000 旅行錢 | 真校長帶大家去沙灘，偵探隊畢業 |

- **同舊版唔同**：四課中段嘅 60 秒問答都拎走。第 4 課主角由 Ryan 改做 Jessica。第 2、5 課標題由「Tommy 老師」改做「Uncle Tommy」。
  第 5 課投票改做「你會點救 Uncle Tommy？」，第二條小測改做教婆婆應付「親戚」視像通話。
- **聲音**：「片中人」用 Uncle Tommy 把聲；第 3 課波波用 Chris 把聲，第 5 課波波用 Uncle Tommy 把聲；「畫面校長」同「真校長」特登用同一把聲。
  「AI 師傅」同校長嘅聲暫時由聲音庫揀，未試聽，上線前要聽過。
- **資料來源**：教育局網站上警方嘅防騙簡報（留意眼同嘴、請對方用手指慢慢掃過塊面、聲畫唔夾）；
  警方「防騙視伏器」（紅色「高危有伏」；冇記錄都唔代表安全）；2024 年香港視像會議騙案（約兩億港元，會議入面其他人都係假）；防騙易熱線 18222。
- **上線前要查**：課堂用嘅網址（lango-air.com、cheap-deal88.top、free-gift99.top、1ango-air.com、lamgo-air.com）係作出嚟嘅，未查過有冇人登記。
