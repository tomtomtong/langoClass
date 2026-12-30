// More ways for Tommy to say how the class did. A Cantonese lesson often brings one to four lines per
// situation, so a class with several questions kept hearing the same one. These shared lines join the
// lesson's own when it is played (worker/autoclass-api.js); the saved lesson is not changed.
//
// The wording rules of lib/autoclass-defaults.mjs hold, and as every lesson shares them: they fit a
// child and a grandparent alike (never 小朋友), and say nothing about the lesson's topic.
const YUE = {
  analysis: {
    leadIn: ["揭曉時間到！睇下大家答成點。", "答案出爐喇，新鮮滾熱辣！", "好緊張呀，一齊睇下結果！", "鏘鏘鏘鏘！結果嚟喇！"],
    allRight: ["全部答啱！我都想企起身拍手！", "一個都冇走漏眼，犀利！", "全中！你哋係咪偷偷溫過書呀？", "滿分！今日大家狀態好勁呀！"],
    mostRight: ["大部分人都答啱，好醒目呀！", "唔錯唔錯，大部分人都捉到重點！", "好多人都難唔到，下題要出難啲先得！", "大部分人都中咗，繼續保持呀！"],
    mixed: ["大家各有各諗法，咁先有趣嘛！", "呢題有啲得意，答案分開咗幾邊。", "有人中，有人差少少，下題再嚟過！", "睇嚟呢題引起咗少少爭論喎！"],
    mostWrong: ["呢題有啲蠱惑，下題再嚟過！", "唔使灰心，記住咗就係賺咗！", "呢題考起咗好多人，下次就難唔到你哋喇！", "估錯先記得最實，信我！"],
    noneRight: ["嘩，呢題考起晒全場！記住答案就得喇。", "全場都估佢唔到，呢題真係狡猾！", "冇人估中都唔緊要，知道答案就係收穫！", "呢題贏咗一次，下題我哋贏返佢！"],
    noAnswers: ["咦，好靜喎！下一題記得答呀。", "未收到答案呀，下一題俾我睇下你哋點諗！", "大家係咪仲諗緊？下一題大膽啲答！", "冇人答唔緊要，下一題一齊嚟！"],
    singleRight: ["答啱喇，好醒目！", "一擊即中，犀利！", "冇錯，就係呢個答案！", "啱晒！我都想同你擊掌！"],
    singleWrong: ["差少少咋，下題再嚟過！", "肯試就已經好好，記住呢個答案呀！", "呢題好易中伏，下次就識喇！", "唔使灰心，下一題等緊你！"],
    someSilent: ["仲有啲答案未到，下一題記得答呀！", "有啲人諗得好仔細，下一題大膽啲答啦！", "唔肯定都可以估，下一題一齊答！", "下一題等埋你嘅答案呀！"],
  },
  speakAnalysis: {
    leadIn: ["我聽到好多把聲呀，睇下點！", "大家開咗金口喇，一齊睇下！", "好，等我睇下大家講成點！", "把聲收到晒，結果嚟喇！"],
    allRight: ["個個都講得咁靚，好好聽呀！", "全部人都講得好準，拍手！", "嘩，把把聲都咁清楚，犀利！", "全場都過關，講得真係好！"],
    mostRight: ["大部分人都講得好準，好嘢！", "好多把聲都又清楚又響亮！", "大部分人都過關，越講越好喇！", "聽落好舒服，大部分人都講得好靚！"],
    mixed: ["有啲已經好準，有啲好接近喇！", "多講幾次就會順口，加油！", "開到口就係好開始，繼續！", "唔錯呀，再講多次會更加好！"],
    mostWrong: ["呢句唔易講，大家肯開口已經好好！", "慢慢嚟，講多幾次就順口喇！", "呢句有啲考口齒，我都要練㗎！", "多謝大家肯試，下一句再嚟過！"],
    noneRight: ["電話有時聽得唔清楚，下次再試過！", "呢句真係唔易講，肯試就好值得讚！", "唔緊要，慢慢講，下次會更加順！", "多謝大家開口，我哋一齊再練！"],
    noAnswers: ["咦，好靜喎！下次撳咪高峰講俾我聽呀。", "未聽到大家把聲，下次大聲啲呀！", "唔使怕醜，下次撳咪高峰試下啦！", "我隻耳仔準備好喇，下次等你哋開口！"],
    singleRight: ["講得好準呀，好好聽！", "嘩，字字清楚，犀利！", "完美過關！把聲好靚呀！", "就係咁講喇，好嘢！"],
    singleWrong: ["肯開口就好好，下次再嚟過！", "好接近喇，慢慢講多次就得！", "電話可能聽得唔清楚，下次再試呀！", "多謝你開口，越講會越順㗎！"],
    someSilent: ["仲想聽多幾把聲，下次一齊講呀！", "下次撳咪高峰，等我聽埋你把聲！", "未開口嘅，下次試下啦，好好玩㗎！", "唔使怕講錯，下次一齊開口！"],
  },
};

const QUIZ_SCENES = ["quiz", "ask", "spell"];

// { analysis, speakAnalysis } of extra lines for this lesson: only for Cantonese, only for the kinds of
// question it asks, and never a line it already has.
export function moreResultLines(script) {
  const out = { analysis: {}, speakAnalysis: {} };
  if (!/^(yue|zh-hk)/i.test(script?.voice?.language || "")) return out;
  const kinds = new Set((script.scenes || []).map((scene) => scene?.kind));
  const wanted = { analysis: QUIZ_SCENES.some((kind) => kinds.has(kind)), speakAnalysis: kinds.has("speak") };
  for (const group of Object.keys(out)) {
    if (!wanted[group]) continue;
    for (const [bank, lines] of Object.entries(YUE[group])) {
      out[group][bank] = lines.filter((line) => !(script[group]?.[bank] || []).includes(line));
    }
  }
  return out;
}

export function moreResultLineTexts(script) {
  return Object.values(moreResultLines(script)).flatMap((banks) => Object.values(banks).flat());
}

// The script with the extra lines `has(line)` says are recorded. One not recorded yet is left out, so a
// class never waits at Start for a line it does not need.
export function withMoreResultLines(script, has) {
  const out = { ...script };
  for (const [group, banks] of Object.entries(moreResultLines(script))) {
    out[group] = { ...script[group] };
    for (const [bank, lines] of Object.entries(banks)) out[group][bank] = [...(script[group]?.[bank] || []), ...lines.filter(has)];
  }
  return out;
}
