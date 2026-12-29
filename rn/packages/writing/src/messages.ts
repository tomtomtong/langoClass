// Copy for the writing practice. English, Cantonese and Traditional Chinese only: a Cantonese
// writing tool is better with three complete languages than with eight half-translated ones.
// It lives here, not in @lango/core's generated dictionaries (those come from public/i18n*.js).
// `{name}` marks a value filled in by the caller.

const en = {
  title: "Write Chinese",
  tagline: "Watch each stroke, then trace it in order and see how you did.",
  entry: "Writing practice",
  back: "Back",
  choose: "Pick a word",
  typeWord: "Or type your own word",
  typePlaceholder: "e.g. 學校",
  start: "Start practising",
  undo: "Undo",
  check: "Submit",
  tryAgain: "Try again",
  finish: "Finish",
  nextCharacter: "Next character",
  strokeProgress: "Stroke {current} of {total}",
  watching: "Watch stroke {current} of {total}",
  watchDone: "That's the whole character — your turn",
  watchAgain: "Show me",
  startWriting: "I'll write it",
  characterOf: "Character {index} of {total}",
  stepTrace: "Trace it",
  stepOwn: "On my own",
  headlinePerfect: "Beautifully written",
  headlineGreat: "Nicely done",
  headlineAlmost: "Almost there",
  headlineRetry: "Let's try that again",
  ledePerfect: "Every stroke landed where it should.",
  problemMissing: "You skipped {count} stroke(s).",
  problemExtra: "There are {count} extra stroke(s).",
  problemReversed: "One stroke was drawn backwards.",
  problemOrder: "The strokes were drawn out of order.",
  problemShape: "One stroke went off the guide.",
  problemShapeOwn: "One stroke is not quite the right shape.",
  problemSmall: "One stroke was too short.",
  problemStart: "A stroke started in the wrong place.",
  problemEnd: "A stroke ended in the wrong place.",
  problemWeakStroke: "One stroke needs another go — watch the demo again.",
  unsupported: "“{character}” is not available for practice yet.",
  notChinese: "Writing practice works for Chinese characters only.",
  noSvg: "Writing practice needs a newer version of the app.",
} as const;

export type WritingKey = keyof typeof en;

const yue: Record<WritingKey, string> = {
  title: "寫字練習",
  tagline: "睇住示範，再順序描出每一筆，即時知道寫成點。",
  entry: "寫字練習",
  back: "返回",
  choose: "揀一個詞語",
  typeWord: "或者自己打一個詞語",
  typePlaceholder: "例如：學校",
  start: "開始練習",
  undo: "撤銷",
  check: "提交",
  tryAgain: "再試一次",
  finish: "完成",
  nextCharacter: "下一個字",
  strokeProgress: "第 {current} / {total} 筆",
  watching: "睇住第 {current} / {total} 筆",
  watchDone: "成個字寫完喇 — 到你",
  watchAgain: "再示範",
  startWriting: "我嚟寫",
  characterOf: "第 {index} 個，共 {total} 個字",
  stepTrace: "跟住寫",
  stepOwn: "自己寫",
  headlinePerfect: "寫得非常靚",
  headlineGreat: "寫得好",
  headlineAlmost: "差少少",
  headlineRetry: "再試一次",
  ledePerfect: "每一筆都落喺正確位置。",
  problemMissing: "漏咗 {count} 筆。",
  problemExtra: "多咗 {count} 筆。",
  problemReversed: "有一筆倒轉咗方向。",
  problemOrder: "筆順錯咗。",
  problemShape: "有一筆偏離咗字帖。",
  problemShapeOwn: "有一筆嘅樣唔係好啱。",
  problemSmall: "有一筆太短。",
  problemStart: "有一筆嘅起筆位置唔啱。",
  problemEnd: "有一筆嘅收筆位置唔啱。",
  problemWeakStroke: "有一筆要再練 — 睇多次示範。",
  unsupported: "「{character}」暫時未有寫字練習。",
  notChinese: "寫字練習只支援中文字。",
  noSvg: "寫字練習需要較新版本嘅 app。",
};

const zhTW: Record<WritingKey, string> = {
  ...yue,
  tagline: "看著示範，再依序描出每一筆，立刻知道寫得如何。",
  choose: "選一個詞語",
  typeWord: "或自己輸入一個詞語",
  typePlaceholder: "例如：學校",
  back: "返回",
  check: "提交",
  watchDone: "整個字寫完了 — 換你",
  startWriting: "我來寫",
  watching: "看著第 {current} / {total} 筆",
  stepTrace: "跟著寫",
  watchAgain: "再示範",
  ledePerfect: "每一筆都落在正確位置。",
  problemMissing: "漏了 {count} 筆。",
  problemExtra: "多了 {count} 筆。",
  problemReversed: "有一筆倒轉了方向。",
  problemOrder: "筆順錯了。",
  problemShape: "有一筆偏離了字帖。",
  problemShapeOwn: "有一筆的形狀不太對。",
  problemStart: "有一筆的起筆位置不對。",
  problemEnd: "有一筆的收筆位置不對。",
  problemWeakStroke: "有一筆要再練 — 再看一次示範。",
  unsupported: "「{character}」暫時還沒有寫字練習。",
  noSvg: "寫字練習需要較新版本的 app。",
};

export type WritingT = (key: WritingKey, vars?: Record<string, string | number>) => string;

// The same locale mapping as normalizeLocale in @lango/core: yue, zh-TW and zh-CN use Chinese
// copy (the strokes are Traditional characters), everything else English.
export function writingT(locale: string | undefined): WritingT {
  const code = (locale || "en").toLowerCase();
  const table: Record<WritingKey, string> = code.startsWith("yue") || code === "zh-hk" ? yue : code.startsWith("zh") ? zhTW : en;
  return (key, vars) => {
    const text = table[key] ?? en[key];
    if (!vars) return text;
    return text.replace(/\{(\w+)\}/g, (_, name) => (name in vars ? String(vars[name]) : `{${name}}`));
  };
}

export function isChineseLocale(locale: string | undefined): boolean {
  return /^(yue|zh)/i.test(locale || "");
}
