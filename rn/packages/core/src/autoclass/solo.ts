// One player on one screen: an autoclass lesson with no phones. The player taps the answers on the lesson's own
// screen, and says the spoken ones out loud (this screen does not record yet). What cannot be done that way is
// left out, and so are the sentences that send the player to a phone or a microphone.

// Questions to Tommy need a microphone; the writing pad and the play-along machines are on the phones.
const LEFT_OUT = ["qa", "write", "appliance"];
export function soloScenes(scenes: any[] | undefined): any[] {
  return (scenes || []).filter((scene) => !LEFT_OUT.includes(scene?.kind));
}

// "Tap your answer!" stays: here it is true.
const NOT_HERE = [
  /手[機机]|咪高峰|麦克风|麥克風/u,
  /スマホ|マイク/u,
  /\b(on|at|to|keep|with) your phone\b|\bmicrophone\b|\bask button\b/iu,
  // Tommy reads out names and answers only when they were recorded.
  /名前を読んで|たくさん聞こえ|[讀读]幾?几?個?个?.{0,4}(名|答案)/u,
  /\b(say hi to|read) a few of you/iu,
  // After "Look at your phone."
  /^it shows what was clear\b/iu,
];
export function isPhoneOnly(sentence: string): boolean {
  const text = String(sentence || "").replace(/<\/?(zh|yue|en)>|⏸/g, "").trim();
  // A question or an option may be about a phone.
  if (/[?？]$/u.test(text) || /^[A-DＡ-Ｄ]\s*[,，、.．:：]/u.test(text)) return false;
  return NOT_HERE.some((task) => task.test(text));
}

// "Yes, B!" opens the explanation in many lessons. It is not said to a player who has just picked another one.
export function isPraise(sentence: string): boolean {
  const text = String(sentence || "").replace(/<\/?(zh|yue|en)>|⏸/g, "").trim();
  return /^(yes|correct|that['’]s right)\b[^.?？]{0,14}[!！]$/iu.test(text);
}

// What one player got right: each question is one, and so is each word of a spelling race.
export type SoloTally = { right: number; total: number };
// Three stars for nearly all of it, two for half, and one for playing to the end.
export function soloStars({ right, total }: SoloTally): 1 | 2 | 3 {
  const share = total > 0 ? right / total : 0;
  return share >= 0.8 ? 3 : share >= 0.5 ? 2 : 1;
}
