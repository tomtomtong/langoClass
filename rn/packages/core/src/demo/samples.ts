// The made-up class the preview shows (public/preview.html): one teacher, one class, one short
// course, in the four languages the teacher pages speak. Nothing here is a real person or course.

export type DemoLocale = "en" | "yue" | "zh-TW" | "zh-CN";

export type DemoSamples = {
  me: string;
  teacher: string;
  className: string;
  course: string;
  sections: string[];
  names: string[];
  videoTitle: string;
  quizTitle: string;
  questions: { text: string; options: string[]; correct: number }[];
  buzzTitle: string;
  buzzTopic: string;
  buzzAnswer: string;
  buzzFeedback: string;
  openTitle: string;
  openTopic: string;
  openAnswers: string[];
  openFeedback: string;
  poll: { question: string; options: string[] };
  spellHints: string[];
  slidesTitle: string;
  slides: { title: string; bullets: string[] }[];
};

const ZH_NAMES = ["陳大文", "黃小明", "李美儀", "張志強", "何嘉欣", "林子朗", "周慧敏", "吳家樂", "鄭詠詩", "梁國輝", "許思敏", "馮偉倫"];

const yue: DemoSamples = {
  me: "陳大文",
  teacher: "示範老師",
  className: "示範班",
  course: "去街市買嘢",
  sections: ["認識生果", "問價錢", "自己試吓"],
  names: ZH_NAMES,
  videoTitle: "睇片：街市",
  quizTitle: "生果小測",
  questions: [
    { text: "邊一種生果係紅色、又爽又甜？", options: ["蘋果", "香蕉", "西瓜", "提子"], correct: 0 },
    { text: "想知幾錢，可以點問？", options: ["呢個幾多錢？", "你叫咩名？", "而家幾點？", "你去邊度？"], correct: 0 },
    { text: "買完嘢，會同檔主講咩？", options: ["早晨", "唔該", "對唔住", "生日快樂"], correct: 1 },
  ],
  buzzTitle: "搶答題",
  buzzTopic: "講一種你鍾意食嘅生果，同埋點解。",
  buzzAnswer: "我鍾意食蘋果，因為好甜。",
  buzzFeedback: "講得好清楚！下次可以講埋你喺邊度買。",
  openTitle: "全班作答",
  openTopic: "你會點樣同檔主買三個橙？",
  openAnswers: ["唔該，我想要三個橙。", "三個橙幾多錢？", "我要三個橙，唔該晒。", "呢啲橙甜唔甜？我要三個。"],
  openFeedback: "好自然！講多句「唔該」就更加有禮貌。",
  poll: { question: "你最鍾意去邊度買餸？", options: ["街市", "超級市場", "網上買", "屋企人買"] },
  spellHints: ["紅色嘅生果", "會吠嘅寵物"],
  slidesTitle: "街市常用句",
  slides: [
    { title: "三句最有用", bullets: ["呢個幾多錢？", "可唔可以平啲？", "唔該，我要三個。"] },
    { title: "記住", bullets: ["先打招呼", "講清楚要幾多", "最後講聲唔該"] },
  ],
};

const zhTW: DemoSamples = {
  me: "陳大文",
  teacher: "示範老師",
  className: "示範班",
  course: "去市場買東西",
  sections: ["認識水果", "問價錢", "自己試試看"],
  names: ZH_NAMES,
  videoTitle: "看影片：市場",
  quizTitle: "水果小測驗",
  questions: [
    { text: "哪一種水果是紅色的，又脆又甜？", options: ["蘋果", "香蕉", "西瓜", "葡萄"], correct: 0 },
    { text: "想知道價錢，可以怎麼問？", options: ["這個多少錢？", "你叫什麼名字？", "現在幾點？", "你要去哪裡？"], correct: 0 },
    { text: "買完東西，會跟老闆說什麼？", options: ["早安", "謝謝", "對不起", "生日快樂"], correct: 1 },
  ],
  buzzTitle: "搶答題",
  buzzTopic: "說一種你喜歡吃的水果，還有為什麼。",
  buzzAnswer: "我喜歡吃蘋果，因為很甜。",
  buzzFeedback: "說得很清楚！下次可以加上你在哪裡買。",
  openTitle: "全班作答",
  openTopic: "你會怎麼跟老闆買三個柳丁？",
  openAnswers: ["你好，我想要三個柳丁。", "三個柳丁多少錢？", "我要三個柳丁，謝謝。", "這些柳丁甜嗎？我要三個。"],
  openFeedback: "很自然！多說一句「謝謝」就更有禮貌。",
  poll: { question: "你最喜歡去哪裡買菜？", options: ["市場", "超市", "網路購物", "家人去買"] },
  spellHints: ["紅色的水果", "會汪汪叫的寵物"],
  slidesTitle: "市場常用句",
  slides: [
    { title: "三句最有用", bullets: ["這個多少錢？", "可以便宜一點嗎？", "你好，我要三個。"] },
    { title: "記住", bullets: ["先打招呼", "說清楚要幾個", "最後說聲謝謝"] },
  ],
};

const zhCN: DemoSamples = {
  me: "陈大文",
  teacher: "示范老师",
  className: "示范班",
  course: "去市场买东西",
  sections: ["认识水果", "问价钱", "自己试试看"],
  names: ["陈大文", "黄小明", "李美仪", "张志强", "何嘉欣", "林子朗", "周慧敏", "吴家乐", "郑咏诗", "梁国辉", "许思敏", "冯伟伦"],
  videoTitle: "看视频：市场",
  quizTitle: "水果小测验",
  questions: [
    { text: "哪一种水果是红色的，又脆又甜？", options: ["苹果", "香蕉", "西瓜", "葡萄"], correct: 0 },
    { text: "想知道价钱，可以怎么问？", options: ["这个多少钱？", "你叫什么名字？", "现在几点？", "你要去哪里？"], correct: 0 },
    { text: "买完东西，会跟老板说什么？", options: ["早上好", "谢谢", "对不起", "生日快乐"], correct: 1 },
  ],
  buzzTitle: "抢答题",
  buzzTopic: "说一种你喜欢吃的水果，还有为什么。",
  buzzAnswer: "我喜欢吃苹果，因为很甜。",
  buzzFeedback: "说得很清楚！下次可以加上你在哪里买。",
  openTitle: "全班作答",
  openTopic: "你会怎么跟老板买三个橙子？",
  openAnswers: ["你好，我想要三个橙子。", "三个橙子多少钱？", "我要三个橙子，谢谢。", "这些橙子甜吗？我要三个。"],
  openFeedback: "很自然！多说一句“谢谢”就更有礼貌。",
  poll: { question: "你最喜欢去哪里买菜？", options: ["市场", "超市", "网上买", "家人去买"] },
  spellHints: ["红色的水果", "会汪汪叫的宠物"],
  slidesTitle: "市场常用句",
  slides: [
    { title: "三句最有用", bullets: ["这个多少钱？", "可以便宜一点吗？", "你好，我要三个。"] },
    { title: "记住", bullets: ["先打招呼", "说清楚要几个", "最后说声谢谢"] },
  ],
};

const en: DemoSamples = {
  me: "Sam Lee",
  teacher: "Sample Teacher",
  className: "Sample class",
  course: "Shopping at the market",
  sections: ["Know your fruit", "Ask the price", "Try it yourself"],
  names: ["Sam Lee", "Maria Lopez", "Ben Carter", "Aisha Khan", "Tom Wilson", "Nina Petrova", "Leo Martin", "Grace Kim", "Omar Aziz", "Ella Brown", "Kenji Mori", "Lucy Green"],
  videoTitle: "Watch: the market",
  quizTitle: "Fruit quiz",
  questions: [
    { text: "Which fruit is red, crisp and sweet?", options: ["An apple", "A banana", "A watermelon", "A grape"], correct: 0 },
    { text: "How do you ask for the price?", options: ["How much is this?", "What's your name?", "What time is it?", "Where are you going?"], correct: 0 },
    { text: "What do you say after you buy something?", options: ["Good morning", "Thank you", "I'm sorry", "Happy birthday"], correct: 1 },
  ],
  buzzTitle: "Buzz In",
  buzzTopic: "Say one fruit you like, and why.",
  buzzAnswer: "I like apples because they are sweet.",
  buzzFeedback: "Good reason! Next time, add where you buy them.",
  openTitle: "Everyone answers",
  openTopic: "How would you ask for three oranges?",
  openAnswers: ["Can I have three oranges, please?", "How much are three oranges?", "Three oranges, please. Thank you!", "Are these sweet? I'd like three."],
  openFeedback: "Very natural! Saying please makes it polite.",
  poll: { question: "Where do you like to buy food?", options: ["The market", "The supermarket", "Online", "My family buys it"] },
  spellHints: ["a red fruit", "a pet that barks"],
  slidesTitle: "Useful market phrases",
  slides: [
    { title: "Three useful lines", bullets: ["How much is this?", "Can you do a better price?", "I'd like three, please."] },
    { title: "Remember", bullets: ["Say hello first", "Say how many you want", "Finish with thank you"] },
  ],
};

export const DEMO_SAMPLES: Record<DemoLocale, DemoSamples> = { en, yue, "zh-TW": zhTW, "zh-CN": zhCN };

export function demoLocaleOf(value: unknown): DemoLocale {
  const code = String(value || "").trim();
  return code in DEMO_SAMPLES ? (code as DemoLocale) : "en";
}
