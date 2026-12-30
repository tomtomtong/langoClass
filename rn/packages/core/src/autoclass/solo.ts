// One player on one screen: an autoclass lesson with no phones. The player taps the answers on the lesson's own
// screen, records the spoken ones (or just says them out loud, without a microphone) and writes on it too. What
// cannot be done that way is left out, and so are the sentences that send the player to a phone.

// Questions to Tommy are for a class; the play-along machines are on the phones.
const LEFT_OUT = ["qa", "appliance"];
export function soloScenes(scenes: any[] | undefined): any[] {
  return (scenes || []).filter((scene) => !LEFT_OUT.includes(scene?.kind));
}

// A lesson's scenes are counted from 1 as they play; a place in it is kept as the scene of its script, from 0, so it
// is the same place when the lesson goes on alone or together. One that is left out here gives way to the next.
export function scriptScene(scenes: any[] | undefined, playing: number, solo: boolean): number {
  const all = scenes || [];
  return all.indexOf((solo ? soloScenes(all) : all)[playing - 1]);
}
export function playingScene(scenes: any[] | undefined, place: number, solo: boolean): number {
  const all = scenes || [];
  if (!(place > 0) || place >= all.length) return 0;
  const played = solo ? soloScenes(all) : all;
  const next = all.slice(place).find((scene) => played.includes(scene));
  return next ? played.indexOf(next) + 1 : 0;
}

// "Tap your answer!" stays: here it is true. So is "tap the microphone", when this screen has one (`mic`).
const MICROPHONE = /咪高峰|麦克风|麥克風|マイク|\bmicrophone\b/iu;
const NOT_HERE = [
  /手[機机]|スマホ/u,
  /\b(on|at|to|keep|with) your phone\b|\bask button\b/iu,
  // Tommy reads out names and answers only when they were recorded.
  /名前を読んで|たくさん聞こえ|[讀读]幾?几?個?个?.{0,4}(名|答案)/u,
  /\b(say hi to|read) a few of you/iu,
  // After "Look at your phone."
  /^it shows what was clear\b/iu,
];
export function isPhoneOnly(sentence: string, mic = false): boolean {
  const text = String(sentence || "").replace(/<\/?(zh|yue|en)>|⏸/g, "").trim();
  // A question or an option may be about a phone.
  if (/[?？]$/u.test(text) || /^[A-DＡ-Ｄ]\s*[,，、.．:：]/u.test(text)) return false;
  return (!mic && MICROPHONE.test(text)) || NOT_HERE.some((task) => task.test(text));
}

// "Yes, B!" opens the explanation in many lessons. It is not said to a player who has just picked another one.
export function isPraise(sentence: string): boolean {
  const text = String(sentence || "").replace(/<\/?(zh|yue|en)>|⏸/g, "").trim();
  return /^(yes|correct|that['’]s right)\b[^.?？]{0,14}[!！]$/iu.test(text);
}

// How long one player gets to answer out loud, in seconds: twice the class's time, as nobody else is waiting and the
// round ends as soon as the answer is in. The room takes no more than two minutes.
export function soloSeconds(seconds: number, most = 120): number {
  return Math.min(most, Math.max(20, Math.round(seconds * 2)));
}

// What one player got right: each question is one, and so is each word of a spelling race.
export type SoloTally = { right: number; total: number };
// Three stars for nearly all of it, two for half, and one for playing to the end.
export function soloStars({ right, total }: SoloTally): 1 | 2 | 3 {
  const share = total > 0 ? right / total : 0;
  return share >= 0.8 ? 3 : share >= 0.5 ? 2 : 1;
}
