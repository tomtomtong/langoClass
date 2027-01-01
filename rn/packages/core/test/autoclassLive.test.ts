import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { Autoclass } from "../src/index.ts";
// The site saves a lesson through this check, which fills in the default poll lines.
// @ts-expect-error plain JS module, no types
import { validateLessonScript } from "../../../../lib/autoclass-script.mjs";

const dir = new URL("../../../../autoclass-video/lessons/", import.meta.url);
const lessons = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")))
  .map((raw) => validateLessonScript(raw).script ?? raw);

for (const script of lessons) {
  test(`liveLesson plays ${script.id} from its script`, () => {
    const live = Autoclass.liveLesson({ id: script.id, script, voices: {} });
    const { lesson, beats, lines } = live;
    assert.equal(lesson.liveMode, true);
    assert.ok(lesson.cues.length > 0, "has cues");
    // Beats run forward and the lesson ends once.
    for (let i = 1; i < beats.length; i++) assert.ok(beats[i].t >= beats[i - 1].t, `beat ${i} in order`);
    assert.equal(beats.filter((b) => b.end).length, 1);
    assert.ok(beats[beats.length - 1].end, "ends last");
    // Every question stops the lesson at its cue, and the results come after it.
    for (const cue of lesson.cues) {
      assert.ok(beats.some((b) => b.stop && b.t === cue.at), `stop at ${cue.at}`);
      if (cue.resumeAt != null) assert.ok(cue.resumeAt >= cue.at);
      if (cue.result) assert.ok(cue.result.at > cue.at);
      const poll = cue.poll as any;
      if (poll?.explain?.length) {
        assert.ok(poll.tieLine, "tie line");
        for (const part of poll.explain) {
          assert.ok(part.at > cue.at && part.end > part.at && part.end <= (cue.resumeAt ?? Infinity));
          assert.ok(part.winLine, "win line");
        }
      }
    }
    // Every said line is in the prefetch list.
    for (const beat of beats) if (beat.say) assert.ok(lines.includes(beat.say));
  });
}

test("liveLesson uses cached voices", () => {
  const script = lessons[0];
  const first = Autoclass.liveLesson({ id: script.id, script, voices: {} }).lines[0];
  const live = Autoclass.liveLesson({ id: script.id, script, voices: { [first]: { url: "/v/1.mp3", cached: true } } });
  assert.equal(live.lines[0], first);
});

test("liveLesson plays speak, spell and fact scenes, and says repeats", () => {
  const byId = (id: string) => lessons.find((l) => l.id === id);
  const mandarin = Autoclass.liveLesson({ id: "m", script: byId("mandarin-1-hello"), voices: {} });
  assert.ok(mandarin.lesson.cues.some((c) => c.speak), "speak cue");
  assert.ok(mandarin.beats.some((b) => b.view && b.view.kind === "speak"));
  assert.ok(mandarin.beats.some((b) => b.view && "sayWith" in b.view && b.view.sayWith), "say it with me");
  assert.ok(mandarin.lines.some((l) => l.includes("<zh>")), "a repeat line is said");
  const trivia = Autoclass.liveLesson({ id: "k", script: byId("kids-trivia-1-animals"), voices: {} });
  const steps = trivia.beats.filter((b) => b.view && b.view.kind === "fact").map((b) => (b.view as any).step);
  assert.deepEqual([...new Set(steps)].sort(), [0, 1, 2, 3, 4]);
  const spellScript = { ...byId("animal-homes"), scenes: [{ kind: "spell", ask: "Spell!", reveal: "Done!", seconds: 30, words: [{ emoji: "🐱", word: "cat" }, { emoji: "🐶", word: "dog" }, { emoji: "🐟", word: "fish" }] }] };
  const spell = Autoclass.liveLesson({ id: "s", script: spellScript, voices: {} });
  const cue = spell.lesson.cues[0];
  assert.equal((cue.spell as any).words.length, 3);
  assert.ok(spell.beats.some((b) => b.stop && b.t === cue.at));
});

test("liveLesson keeps every part of a line in several voices for the results pages", () => {
  const script = lessons.find((l) => l.id === "animal-homes");
  const line = (Object.values(script.analysis) as string[][])[0][0];
  const live = Autoclass.liveLesson({ id: "a", script, voices: { [line]: { parts: [{ url: "/a.mp3" }, { url: "/b.mp3" }], cached: true } } });
  assert.ok(Object.values(live.lesson.analysis!).flat().some((l) => l.urls?.join() === "/a.mp3,/b.mp3"));
});

test("liveLesson plays an appliance scene: a cue with the steps, a machine view, its lines said", () => {
  const base = lessons.find((l) => l.id === "animal-homes");
  const script = {
    ...base,
    scenes: [{ kind: "appliance", figure: "washer", title: "Use the washing machine", ask: "Let's wash!", reveal: "Clean!", seconds: 90, steps: [{ id: "load", text: "Put clothes in", say: "Clothes first." }, { id: "soap", text: "Add soap" }, { id: "start", text: "Start" }] }],
  };
  const live = Autoclass.liveLesson({ id: "w", script, voices: {} });
  const cue = live.lesson.cues[0];
  assert.equal(Autoclass.cueKind(cue), "appliance");
  const machine = cue.appliance as any;
  assert.equal(machine.figure, "washer");
  assert.equal(machine.seconds, 90);
  assert.deepEqual(machine.steps.map((s: any) => s.id), ["load", "soap", "start"]);
  assert.ok(live.beats.some((b) => b.stop && b.t === cue.at), "stops at the cue while the class works");
  const views = live.beats.map((b) => b.view).filter(Boolean) as any[];
  assert.ok(views.some((v) => v.kind === "appliance" && v.answering), "machine view while answering");
  assert.ok(views.some((v) => v.kind === "appliance" && v.revealed), "machine view while Tommy reveals");
  assert.ok(live.lines.includes("Let's wash!") && live.lines.includes("Clean!"));
});

test("liveLesson plays a write scene as an appliance one: a step per character, the pad's page in the view", () => {
  const base = lessons.find((l) => l.id === "animal-homes");
  const script = { ...base, scenes: [{ kind: "write", title: "Write ming", characters: "明休", ask: "Trace it!", reveal: "Well done!", seconds: 120 }] };
  const live = Autoclass.liveLesson({ id: "wr", script, voices: {} });
  const cue = live.lesson.cues[0];
  assert.equal(Autoclass.cueKind(cue), "appliance");
  const machine = cue.appliance as any;
  assert.equal(machine.figure, "write");
  assert.equal(machine.seconds, 120);
  assert.deepEqual(machine.steps, [{ id: "c1", text: "明" }, { id: "c2", text: "休" }]);
  const views = live.beats.map((b) => b.view).filter(Boolean) as any[];
  const answering = views.find((v) => v.kind === "appliance" && v.answering);
  assert.equal(answering.figure, "write");
  assert.equal(answering.query, `chars=${encodeURIComponent("明休")}`);
  assert.ok(live.lines.includes("Trace it!") && live.lines.includes("Well done!"));
});

test("liveLesson plays a city scene: the street, a dive that starts while Tommy talks, then landed", () => {
  const base = lessons.find((l) => l.id === "animal-homes");
  const script = { ...base, scenes: [{ kind: "city", spot: "cha-chaan-teng", title: ["第二组：", "茶餐厅点餐"], say: "你看，这里有一家茶餐厅！", arrive: "到了！" }] };
  const live = Autoclass.liveLesson({ id: "c", script, voices: {} });
  assert.equal(live.lesson.cues.length, 0, "nothing is asked");
  const steps = live.beats.map((b) => b.view).filter((v: any) => v?.kind === "city").map((v: any) => v.step);
  assert.deepEqual(steps, [0, 1, 2]);
  const first = live.beats.find((b) => (b.view as any)?.kind === "city") as any;
  assert.equal(first.view.spot, "cha-chaan-teng");
  assert.equal(first.view.title, "第二组：茶餐厅点餐");
  const said = live.beats.find((b) => b.say === "你看，这里有一家茶餐厅！");
  assert.equal((said?.marks?.[0].view as any).step, 1, "the dive starts as he talks");
  assert.ok(live.lines.includes("到了！"));
  assert.ok(live.beats.find((b) => b.say === "到了！")!.t > said!.t, "arrive comes after the line");
});

test("liveLesson plays a qa scene: Tommy opens it, the class is held at a qa cue, and the tutor only asks inside it", () => {
  const base = lessons.find((l) => l.id === "animal-homes");
  const script = { ...base, scenes: [{ kind: "qa", title: "問答時間", say: "有咩想問我？", close: "多謝大家！", seconds: 60 }] };
  const live = Autoclass.liveLesson({ id: "q", script, voices: {} });
  assert.equal(live.lesson.cues.length, 1);
  const cue = live.lesson.cues[0];
  assert.equal(Autoclass.cueKind(cue), "qa");
  assert.deepEqual(cue.qa, { seconds: 60 });
  assert.ok(live.beats.some((b) => b.stop && b.t === cue.at), "the class is held at the cue");
  const view = live.beats.map((b) => b.view).find((v: any) => v?.kind === "qa") as any;
  assert.equal(view.tag, "問答時間");
  assert.ok(live.beats.find((b) => b.say === "多謝大家！")!.t > cue.at, "the closing line comes after the hold");
  assert.equal((live.lesson.tutor as any).qa, true);
  const without = Autoclass.liveLesson({ id: "n", script: { ...base, scenes: [] }, voices: {} });
  assert.notEqual((without.lesson.tutor as any)?.qa, true, "a lesson with no qa scene keeps the old way");
});

test("liveLesson gives the class time to say a phrase back, more for a longer one, stretched by pace", () => {
  assert.ok(Autoclass.sayBackMs("早晨") < Autoclass.sayBackMs("唔該，一杯凍檸茶，少甜"));
  assert.ok(Autoclass.sayBackMs("<zh>你好</zh>！") >= 2500);
  assert.ok(Autoclass.sayBackMs("Good morning") > Autoclass.sayBackMs("Hi"));
  assert.equal(Autoclass.sayBackMs("一".repeat(100)), 8000);
  const script = lessons.find((l) => l.id === "cantonese-trial-daily-life");
  const waits = (pace?: number) => Autoclass.liveLesson({ id: "c", script: { ...script, pace }, voices: {} });
  const usual = waits();
  const slow = waits(1.5);
  assert.equal(usual.pace, 1);
  assert.equal(slow.pace, 1.5);
  const total = (l: typeof usual) => l.beats.reduce((n, b) => n + (b.wait || 0), 0);
  assert.ok(Math.abs(total(slow) - total(usual) * 1.5) < usual.beats.length, "every wait stretched");
  assert.equal(waits(9).pace, 2);
});

test("a lesson's pace.point is the whole quiet after a teaching point; without it nothing changes", () => {
  const script = lessons.find((l) => l.id === "cantonese-trial-daily-life");
  const beats = (pace?: unknown) => Autoclass.liveLesson({ id: "c", script: { ...script, pace }, voices: {} }).beats;
  const usual = beats();
  const quick = beats({ point: 0.5 });
  assert.ok(usual.every((b) => b.gap === undefined));
  const points = (script.scenes as any[]).filter((s) => s.kind === "teach").flatMap((s) => s.pairs.map((p: any) => p.say));
  assert.ok(points.length && points.every((line) => quick.some((b) => b.say === line.trim() && b.gap === 500)));
  const holds = (list: typeof usual) => list.filter((b) => b.wait === 1200).length;
  assert.equal(holds(usual) - holds(quick), points.length, "no second hold before the next card");
});

test("liveLesson hands a drawn scene to the stage: on a story card and on an Animal Homes pair", () => {
  const byId = (id: string) => lessons.find((l) => l.id === id);
  const trivia = Autoclass.liveLesson({ id: "k", script: byId("kids-trivia-1-animals"), voices: {} });
  const facts = trivia.beats.map((b) => b.view).filter((v: any) => v && v.kind === "fact") as any[];
  assert.ok(facts.some((v) => v.scene === "octopus-hearts"), "the octopus card names its scene");
  assert.ok(facts.every((v) => !v.scene || !/^(\/|https?:)/.test(v.scene)));
  const homes = Autoclass.liveLesson({ id: "h", script: byId("animal-homes"), voices: {} });
  const pairs = homes.beats.map((b) => b.view).filter((v: any) => v && v.kind === "teach" && v.pair) as any[];
  assert.deepEqual([...new Set(pairs.filter((v) => v.pair.scene).map((v) => v.pair.scene))].sort(), ["home-burrow", "home-cave", "home-hive", "home-nest", "home-pond", "home-river"]);
  assert.ok(pairs.every((v) => v.pair.media), "the emoji is still there to stand in");
});

test("a lesson with its own audio and shots tells the stage at the start of each scene", () => {
  const raw = structuredClone(lessons[0]);
  raw.audio = { bgm: { "tram-main": { src: "/uploads/autoclass/_media/t.mp3", trim: 0.7 }, lobby: { src: "/uploads/autoclass/_media/l.mp3" } }, sfx: { enter: { src: "/uploads/autoclass/_media/bell.mp3" } } };
  // Only the first scene names a track and a shot, whatever the lesson file itself asks for.
  for (const scene of raw.scenes) {
    delete scene.bgm;
    delete scene.tommy;
  }
  raw.scenes[0].bgm = "tram-main";
  raw.scenes[0].tommy = "side";
  const { beats } = Autoclass.liveLesson({ id: raw.id, script: raw, voices: {} });
  const starts = beats.filter((b) => b.tommy !== undefined);
  assert.equal(starts.length, raw.scenes.length, "one start beat per scene");
  assert.deepEqual({ bgm: starts[0].bgm, tommy: starts[0].tommy, cue: starts[0].cue, t: starts[0].t }, { bgm: "tram-main", tommy: "side", cue: "enter", t: Autoclass.SCENE });
  assert.equal(starts[1].bgm, "", "a scene that names none goes back to the usual track");
  assert.equal(starts[1].tommy, "");
  // The shared sounds are the fallback for the lesson's own cues.
  assert.equal(beats.find((b) => b.sfx?.endsWith("Start.mp3"))?.cue, "enter");
  assert.equal(beats.find((b) => b.sfx?.endsWith("applause-mid.mp3"))?.cue, "done");
});

test("a scene that names no music or shot gets its kind's music and the corner bust, never what the scene before had", () => {
  const raw = lessons.find((l) => l.id === "kids-trivia-1-animals");
  const { beats } = Autoclass.liveLesson({ id: raw.id, script: raw, voices: {} });
  const starts = beats.filter((b) => b.tommy !== undefined);
  assert.equal(starts.length, raw.scenes.length);
  const usual: Record<string, string> = { speak: "soft:energy", fact: "playful", poll: "playful", quiz: "energy", ask: "warm", qa: "warm" };
  raw.scenes.forEach((s: any, i: number) => {
    assert.equal(starts[i].bgm, usual[s.kind], `music of scene ${i + 1}`);
    assert.equal(starts[i].tommy, s.tommy || "", `Tommy in scene ${i + 1}`);
  });
  assert.equal(raw.scenes[2].bgm, "silent", "a scene marked silent still has its music, very soft");
  assert.equal(starts[3].bgm, "playful");
  // The opening and the ending.
  assert.equal(beats.find((b) => (b.view as any)?.kind === "intro")?.bgm, "warm");
  assert.equal(beats.find((b) => (b.view as any)?.kind === "outro")?.bgm, "warm");
});

test("Q&A time has its clock on the page until it closes", () => {
  const { beats } = Autoclass.liveLesson({ id: "x", script: { voice: { language: "yue-HK" }, scenes: [{ kind: "qa", say: "問我", close: "拜拜", seconds: 60 }] }, voices: {} });
  const views = beats.map((b) => b.view as any).filter((v) => v?.kind === "qa");
  assert.deepEqual(views.map((v) => [v.seconds, v.closed]), [[60, false], [60, true]]);
  assert.ok(views[0].last.startsWith("夠鐘"));
});

test("bgmChoice: own track, mood, silent, lobby as the usual track, unknown names", () => {
  const audio = { bgm: { "tram-main": { src: "/m/t.mp3", trim: 0.7 }, lobby: { src: "/m/l.mp3" }, broken: { trim: 1 } } };
  assert.deepEqual(Autoclass.bgmChoice(audio, "tram-main"), { src: "/m/t.mp3", trim: 0.7 });
  assert.deepEqual(Autoclass.bgmChoice(audio, "energy"), Autoclass.BGM_MOODS.energy);
  assert.equal(Autoclass.bgmChoice(audio, "silent"), "silent");
  assert.deepEqual(Autoclass.bgmChoice(audio, "soft:"), { src: "/m/l.mp3", trim: 0.85, soft: true }, "a soft bed is the lesson's own usual track");
  assert.deepEqual(Autoclass.bgmChoice(undefined, "soft:energy"), { ...Autoclass.BGM_MOODS.energy, soft: true });
  assert.deepEqual(Autoclass.bgmChoice(undefined, "soft:"), { ...Autoclass.BGM_MOODS.warm, soft: true });
  assert.deepEqual(Autoclass.bgmChoice(audio, ""), { src: "/m/l.mp3", trim: 0.85 }, "the lesson's lobby track is the usual one");
  assert.deepEqual(Autoclass.bgmChoice(audio, "nope"), { src: "/m/l.mp3", trim: 0.85 });
  assert.deepEqual(Autoclass.bgmChoice(audio, "broken"), Autoclass.bgmChoice(audio, ""));
  assert.equal(Autoclass.bgmChoice(undefined, "tram-main"), null);
  assert.equal(Autoclass.bgmChoice({}, ""), null);
});

test("liveLesson hands the closing recap's drawn animals to the stage as icon scenes", () => {
  const homes = Autoclass.liveLesson({ id: "h", script: lessons.find((l) => l.id === "animal-homes"), voices: {} });
  const outro = homes.beats.map((b) => b.view).find((v: any) => v && v.kind === "outro") as any;
  assert.deepEqual(outro.rows.map((r: any) => r.scene), ["icon-nest", "icon-hive", "icon-burrow", "icon-cave"]);
  assert.ok(outro.rows.every((r: any) => r.media), "the emoji is still there to stand in");
});

test("liveLesson hands a poll's teaching cards their drawn scenes", () => {
  const trivia = Autoclass.liveLesson({ id: "k", script: lessons.find((l) => l.id === "kids-trivia-1-animals"), voices: {} });
  const explains = trivia.beats.map((b) => b.view).filter((v: any) => v && v.kind === "explain") as any[];
  assert.deepEqual([...new Set(explains.map((v) => v.scene))].sort(), ["butterfly-flutter", "elephant-jump", "octopus-hearts", "seahorse-dad"]);
  assert.ok(explains.every((v) => v.media), "the emoji is still there to stand in");
});

test("sceneAt counts the scenes, and none in the opening or the ending", () => {
  const S = Autoclass.SCENE;
  assert.deepEqual([0, 2, S, S + 95, 3 * S + 1, 4 * S + 2].map((t) => Autoclass.sceneAt(t, 3)), [0, 0, 1, 1, 3, 0]);
  for (const script of lessons) {
    const live = Autoclass.liveLesson({ id: script.id, script, voices: {} });
    assert.equal(live.scenes, script.scenes.length);
    const seen = new Set(live.beats.map((b) => Autoclass.sceneAt(b.t, live.scenes)));
    assert.equal(seen.size, live.scenes + 1, `${script.id}: every scene is counted`);
    // A scene's first beat is not a line, so the number changes as the scene opens, not after Tommy's first line.
    for (let n = 1; n <= live.scenes; n += 1) assert.ok(!live.beats.find((b) => Autoclass.sceneAt(b.t, live.scenes) === n)?.say, `${script.id} scene ${n}`);
  }
});

test("captionText shows the words only", () => {
  const caption = (text: string, speaker?: string) => Autoclass.captionText({ text, speaker });
  assert.equal(caption("跟我講：<zh>早上好</zh>⏸！"), "跟我講：早上好！");
  assert.equal(caption("**Listen** first."), "Listen first.");
  assert.equal(caption("[Ari] Can I  try?", "Ari"), "Can I try?");
  assert.equal(caption("[Ari] Can I try?"), "[Ari] Can I try?");
});

test("captionText keeps back what a listening question asks the class to hear", () => {
  const quiz = (revealed: boolean) => ({ kind: "quiz", tag: "", q: "「多謝」係咩意思？", media: "", options: [{ letter: "A", text: "早晨" }], correct: 0, revealed, line: "" }) as Autoclass.LiveView;
  const line = { text: "听好：<yue>早唞呀，聽日見</yue>。……" };
  assert.equal(Autoclass.captionText(line, quiz(false)), "听好：🎧。");
  assert.equal(Autoclass.captionText(line, quiz(true)), "听好：早唞呀，聽日見。");
  assert.equal(Autoclass.captionText({ text: "<yue>多謝！</yue>點解？" }, quiz(false)), "多謝！點解？");
  assert.equal(Autoclass.captionText({ text: "A，<yue>早晨</yue>。" }, quiz(false)), "A，早晨。");
});

test("speechRateOf takes only the speeds on offer", () => {
  assert.deepEqual([0.8, 1, 1.2, "0.8", 3, undefined, null].map(Autoclass.speechRateOf), [0.8, 1, 1.2, 0.8, 1, 1, 1]);
});

test("a lecture leaves out what needs phones, and keeps the rest of the lesson", () => {
  for (const script of lessons) {
    const usual = Autoclass.liveLesson({ id: script.id, script });
    const { lesson, beats, scenes } = Autoclass.liveLesson({ id: script.id, script }, { lecture: true });
    const kept = script.scenes.filter((x: any) => !["spell", "write", "appliance"].includes(x.kind));
    assert.equal(scenes, kept.length, script.id);
    assert.ok(!lesson.cues.some((c) => c.spell || c.appliance), `${script.id}: no races or machines`);
    for (const cue of lesson.cues) {
      assert.ok(beats.some((b) => b.stop && b.t === cue.at), `${script.id}: stops at ${cue.at}`);
      if (Autoclass.cueKind(cue) === "mc") assert.ok(!cue.previewAt && !cue.result, `${script.id}: nothing for the phones, no results page`);
    }
    assert.equal(beats.filter((b) => b.end).length, 1);
    // Tommy can always be asked, and Q&A time takes more.
    const tutor = Autoclass.tutorOf(lesson);
    assert.equal(Autoclass.tutorNow(tutor, true)?.maxAnswers, Autoclass.QA_MAX_ANSWERS);
    assert.equal(Autoclass.tutorNow(tutor, false)?.maxAnswers, tutor?.maxAnswers);
    assert.equal(lesson.cues.filter((c) => c.qa).length, usual.lesson.cues.filter((c) => c.qa).length, `${script.id}: every Q&A time`);
  }
});

test("isPhoneTask finds the sentences that send the class to its phones, not the lesson's own words", () => {
  for (const task of ["用手機揀！", "冇啱唔啱，用手機撳一個啦！", "大家撳個咪高峰，同我講聲早晨，再講埋你個名！", "Answer on your phone now.", "Tap the microphone and say: How much is this?", "スマホで答えてね！", "マイクを押して教えてね！", "点一下手机麦克风，报上你的名字。"])
    assert.ok(Autoclass.isPhoneTask(task), task);
  for (const own of ["收到「朋友」電話叫你買禮品卡，最好點做？", "A，撳廣告條 link。", "C，睇、撳、俾。", "片入面有人話「撳掣登入就送大獎」，你會點做？", "What is on your phone?", "你部手機一入房，就會彈出一張卡，教你開咪高峰。", "A，早上八点。"])
    assert.ok(!Autoclass.isPhoneTask(own), own);
});

test("a solo player's lesson has only what one screen can do, and its questions stay questions", () => {
  for (const script of lessons) {
    const { lesson, beats, scenes } = Autoclass.liveLesson({ id: script.id, script }, { solo: true });
    assert.equal(scenes, script.scenes.filter((x: any) => !["qa", "appliance"].includes(x.kind)).length, script.id);
    assert.ok(!lesson.cues.some((c) => c.qa || (c.appliance && (c.appliance as any).figure !== "write")), script.id);
    assert.equal(Autoclass.tutorOf(lesson), null, `${script.id}: nothing to ask Tommy with`);
    for (const cue of lesson.cues) {
      assert.ok(beats.some((b) => b.stop && b.t === cue.at), `${script.id}: stops at ${cue.at}`);
      if (Autoclass.cueKind(cue) === "mc") assert.ok(cue.previewAt, `${script.id}: the room has the question before it opens`);
    }
    const hints = beats.map((b) => b.view).filter((v: any) => ["spell", "speak", "appliance"].includes(v?.kind)) as any[];
    for (const view of hints) assert.doesNotMatch(view.hint, /phone|手機|手机|スマホ|📱/i, script.id);
  }
});

test("isPhoneOnly drops the sentences about phones and microphones, and keeps tapping an answer", () => {
  for (const line of ["スマホで答えてね！", "スマホの文字をタップして、英語の単語をつくってね。", "マイクを押して言ってね。", "何人かの名前を読んでみるね！", "Keep your phone ready.", "Tap the microphone, say hello, and tell us your name.", "Read each one aloud on your phone.", "Look at your phone.", "It shows what was clear, and what to work on next.", "Let me say hi to a few of you.", "Let me read a few of your answers.", "大家撳個咪高峰，同我講聲早晨！"])
    assert.ok(Autoclass.isPhoneOnly(line), line);
  for (const line of ["Tap your answer!", "Tap your choice!", "Now compare it with your first try.", "つづりレースです！", "What is on your phone?", "A，手機。", "The first gives your answer and your reason."])
    assert.ok(!Autoclass.isPhoneOnly(line), line);
});

test("with a microphone a solo player is still sent to one, never to a phone", () => {
  for (const line of ["マイクを押して言ってね。", "Tap the microphone, say hello, and tell us your name.", "大家撳個咪高峰，同我講聲早晨！"]) assert.ok(!Autoclass.isPhoneOnly(line, true), line);
  for (const line of ["スマホで答えてね！", "Read each one aloud on your phone.", "It shows what was clear, and what to work on next.", "Let me say hi to a few of you.", "用手機撳咪高峰！", "Tap the ask button and use the microphone."]) assert.ok(Autoclass.isPhoneOnly(line, true), line);
});

test("a solo player gets twice the class's time to speak or write, within what the room takes", () => {
  assert.deepEqual([5, 15, 45, 100].map((n) => Autoclass.soloSeconds(n)), [20, 30, 90, 120]);
  assert.equal(Autoclass.soloSeconds(180, 300), 300);
});

test("soundOrder lists what a lesson plays, in order and once, from the opening to the ending", () => {
  for (const script of lessons) {
    const live = Autoclass.liveLesson({ id: script.id, script }, { solo: true });
    const line = live.beats.find((b) => b.say && !b.greetings)!.say!;
    const chunks = { [line]: [{ text: "One.", pause: 450 }, { text: "Two.", pause: 0 }] };
    const sounds = Autoclass.soundOrder(live, chunks, "Good evening!");
    const texts = sounds.map((x) => x.text);
    assert.equal(sounds.length, new Set(sounds.map((x) => x.text ?? x.src)).size, script.id);
    assert.deepEqual(sounds.map((x) => x.scene), sounds.map((x) => x.scene).sort((a, b) => a - b), `${script.id}: in order`);
    assert.ok(texts.includes("One.") && texts.includes("Two.") && !texts.includes(line), `${script.id}: a line in chunks is fetched by its chunks`);
    for (const beat of live.beats) {
      if (beat.greetings) assert.ok(texts.includes("Good evening!") && !beat.greetings.some((g) => texts.includes(g)), script.id);
      else if (beat.say && beat.say !== line && !beat.recorded) assert.ok(texts.includes(beat.say.trim()), `${script.id}: ${beat.say}`);
      if (beat.clip) assert.ok(sounds.some((x) => x.src === beat.clip!.src), script.id);
      for (const part of (beat.readyPoll?.poll as any)?.explain || []) assert.ok(texts.includes(part.winLine.trim()), script.id);
    }
  }
});

test("isPraise finds the praise that a player who picked wrong does not hear, and nothing else", () => {
  for (const line of ["Yes, A!", "<en>Yes, B!</en>", "Correct!", "That's right!"]) assert.ok(Autoclass.isPraise(line), line);
  for (const line of ["正解はB、mittens！", "Yesterday tells us it is over!", "Yes, you can always control your effort.", "Try again!"]) assert.ok(!Autoclass.isPraise(line), line);
  // Every question's explanation still has something to say without it.
  for (const script of lessons) for (const scene of script.scenes) if (scene.kind === "quiz") assert.ok(String(scene.reveal).split(/(?<=[.!?。！？])\s*/u).filter(Boolean).some((x) => !Autoclass.isPraise(x)), String(scene.reveal));
});

test("stars for a solo player: always one, three for nearly all of it", () => {
  assert.deepEqual([[0, 0], [0, 5], [2, 4], [4, 5], [5, 5]].map(([right, total]) => Autoclass.soloStars({ right: right!, total: total! })), [1, 1, 2, 3, 3]);
});

test("Q&A time takes everyone's questions, not just three", () => {
  const tutor = { enabled: true, language: "yue", maxAnswers: 3 } as unknown as Autoclass.Tutor;
  assert.equal(Autoclass.wantAsking(Autoclass.tutorNow(tutor, false), 2, 1), false);
  assert.equal(Autoclass.wantAsking(Autoclass.tutorNow(tutor, true), 1, 10), true);
  assert.equal(Autoclass.wantAsking(Autoclass.tutorNow(tutor, true), 1, 11), false);
  assert.equal(Autoclass.wantAsking(Autoclass.tutorNow({ ...tutor, maxAnswers: 0 }, true), 0, 0), false);
});

test("Q&A time stays until every question has had its answer", () => {
  const at = { now: 61_000, endsAt: 60_000, newsAt: 0, waiting: 0, full: false };
  assert.equal(Autoclass.qaDone(at), true);
  assert.equal(Autoclass.qaDone({ ...at, now: 30_000 }), false, "the clock still runs");
  assert.equal(Autoclass.qaDone({ ...at, now: 30_000, full: true }), true);
  assert.equal(Autoclass.qaDone({ ...at, waiting: 4 }), false);
  // Two minutes of answers later the rest are still coming; only silence ends it.
  assert.equal(Autoclass.qaDone({ ...at, now: 180_000, newsAt: 175_000, waiting: 2 }), false);
  assert.equal(Autoclass.qaDone({ ...at, now: 221_000, newsAt: 175_000, waiting: 2 }), true);
});

test("a story page has no trivia number, no guess veil and no right-answer sound", () => {
  const live = (id: string) => Autoclass.liveLesson({ id, script: lessons.find((l) => l.id === id), voices: {} });
  const facts = (id: string) => live(id).beats.map((b) => b.view).filter((v: any) => v && v.kind === "fact") as any[];
  const stories = facts("hanzi-p1-01-ren");
  assert.ok(stories.length > 0 && stories.every((v) => v.story === true && v.badge === "故事" && v.card.tag === "故事卡"));
  assert.ok(stories.every((v) => v.bubble === ""), "the characters' own words are on the strip");
  assert.ok(live("hanzi-p1-01-ren").beats.filter((b: any) => b.view?.kind === "fact" && b.view.step === 1).every((b) => !b.sfx));
  assert.ok(facts("little-gita-1-courage-to-try").some((v) => v.story && v.bubble), "a story the guide tells shows its short line");
  const trivia = facts("kids-trivia-1-animals");
  assert.ok(trivia.every((v) => v.story === false && /1|2|3|4|5|6|7|8|9/.test(v.badge)), "a trivia card keeps its number");
});

test("a hanzi-p1 lesson shows its drawn cards and quiz pictures big, and other lessons keep theirs", () => {
  const views = (id: string) => Autoclass.liveLesson({ id, script: lessons.find((l) => l.id === id), voices: {} }).beats.map((b) => b.view).filter((v: any) => v && (v.kind === "teach" || v.kind === "quiz")) as any[];
  for (const id of ["hanzi-p1-01-ren", "hanzi-p1-02-ri-yue", "hanzi-p1-03-shui", "hanzi-p1-04-mu", "hanzi-p1-05-kou-shou"]) {
    const drawn = views(id).filter((v) => v.scene || v.pair?.scene);
    assert.ok(drawn.some((v) => v.kind === "teach") && drawn.some((v) => v.kind === "quiz"));
    assert.ok(drawn.every((v) => v.big === true), id);
    // Tommy is only a voice on the questions; he still welcomes the class and takes its questions.
    const script = lessons.find((l) => l.id === id)!;
    const shots = Autoclass.liveLesson({ id, script, voices: {} }).beats.filter((b) => b.cue === "enter" && b.tommy !== undefined).map((b) => b.tommy);
    script.scenes.forEach((s: any, i: number) => assert.equal(shots[i], s.kind === "quiz" ? "off" : s.tommy || "", `${id} scene ${i + 1}`));
  }
  for (const id of lessons.map((l) => l.id).filter((id) => !id.startsWith("hanzi-p1-"))) assert.ok(views(id).every((v) => !("big" in v)), id);
});

test("a trivia card between story pages is counted on its own", () => {
  const script = structuredClone(lessons.find((l) => l.id === "hanzi-story-writing"));
  const told = script.scenes.find((s: any) => s.kind === "fact" && !s.dialogue);
  delete told.story;
  const badges = Autoclass.liveLesson({ id: script.id, script, voices: {} }).beats.map((b: any) => b.view).filter((v: any) => v?.kind === "fact" && !v.story).map((v: any) => v.badge);
  assert.deepEqual([...new Set(badges)], ["冷知識 #1"]);
});

test("a quiz with a clip: Tommy's intro, the clip with no music, then the question", () => {
  const script = {
    id: "songs", title: "Songs", scenes: [
      { kind: "quiz", bgm: "warm", intro: "Listen to this song.", clip: { src: "/s.mp3", from: 3, seconds: 12 }, q: "Which song?", ask: "Which song was it?", options: ["A", "B"], correct: 1, reveal: "It was B." },
      { kind: "quiz", q: "And this?", ask: "What is this?", options: ["A", "B"], correct: 0, reveal: "A." },
    ],
  };
  const live = Autoclass.liveLesson({ id: "songs", script, voices: {} });
  const scene = live.beats.filter((b) => b.t >= 100 && b.t < 150);
  const at = (find: (b: Autoclass.LiveBeat) => unknown) => scene.findIndex(find);
  const intro = at((b) => b.say === "Listen to this song.");
  const clip = at((b) => b.clip);
  const back = at((b) => b.t > scene[clip].t && b.bgm !== undefined);
  const ask = at((b) => b.say === "Which song was it?");
  assert.ok(intro >= 0 && intro < clip && clip < back && back < ask);
  assert.deepEqual(scene[clip].clip, { src: "/s.mp3", from: 3, seconds: 12, fade: 0.4 });
  assert.equal(scene[clip].bgm, "silent");
  assert.equal(scene[back].bgm, "warm");
  assert.equal((scene[clip].view as any).clip.step, "playing");
  // The phones get the question only once the clip is over.
  const [heard, plain] = live.lesson.cues;
  assert.ok(heard.previewAt! > scene[clip].t && heard.previewAt! < scene[ask].t);
  assert.equal(plain.previewAt, 201);
  assert.ok(live.beats.filter((b) => b.t >= 200).every((b) => !b.clip));
  assert.ok(live.lines.includes("Listen to this song."));
});

test("the IELTS lesson: two voices in each clip, and Jessica asks her own questions", () => {
  const script = lessons.find((l) => l.id === "ielts-adults-01");
  assert.ok(Autoclass.isAdultLesson(script.id));
  assert.ok(!Autoclass.isAdultLesson("kids-trivia-1-animals"));
  const { beats } = Autoclass.liveLesson({ id: script.id, script, voices: {} });
  const names = beats.filter((b) => b.clip).map((b) => (b.view as any).clip.cast.map((c: any) => c.name).join("+"));
  assert.deepEqual(names, ["Jessica+Dan", "Ryan+Chris"]);
  assert.ok(beats.filter((b) => b.clip).every((b) => b.clip!.fade === 0));
  const recorded = beats.filter((b) => b.recorded);
  assert.equal(recorded.length, 3);
  // The recording stands in for the end of the line, so the words must be there.
  for (const beat of recorded) assert.ok(beat.say!.endsWith(beat.recorded!.text));
  const files = [...recorded.map((b) => b.recorded!.url), ...["suit", "smart-casual"].map((look) => Autoclass.castArt("tommy", look as Autoclass.CastLook))];
  for (const file of files) assert.ok(readFileSync(new URL(`../../../../public${file}`, import.meta.url)).length > 1000, file);
  const [jessica] = beats.filter((b) => b.view?.kind === "ask" && b.view.interviewer);
  assert.equal((jessica.view as any).badge, "Jessica · Speaking Part 1");
});

test("liveLesson ends on the practice page when the lesson has one, after the recap", () => {
  const ielts = Autoclass.liveLesson({ id: "i", script: lessons.find((l) => l.id === "ielts-adults-01"), voices: {} });
  const kinds = ielts.beats.map((b) => b.view?.kind).filter(Boolean);
  assert.deepEqual(kinds.slice(-2), ["outro", "practice"]);
  const page = ielts.beats.find((b) => b.view?.kind === "practice")!.view as any;
  assert.equal(page.steps.length, 3);
  assert.equal(ielts.lesson.practice?.url, page.url);
  assert.ok(ielts.beats.some((b) => b.wait === Autoclass.PRACTICE_HOLD_MS));
  const plain = Autoclass.liveLesson({ id: "h", script: lessons.find((l) => l.id === "animal-homes"), voices: {} });
  assert.equal(plain.lesson.practice, undefined);
  assert.ok(!plain.beats.some((b) => b.view?.kind === "practice"));
});

test("no lesson leaves a scene without music", () => {
  for (const raw of lessons) {
    const { beats } = Autoclass.liveLesson({ id: raw.id, script: raw, voices: {} });
    for (const b of beats) {
      if (b.bgm === undefined || b.clip) continue;
      assert.notEqual(Autoclass.bgmChoice(raw.audio, b.bgm), "silent", `${raw.id} at ${b.t}`);
    }
  }
});

test("Tommy's results lines carry their recordings, or the results page would be silent", () => {
  const script = {
    voice: { language: "yue-HK" },
    analysis: { leadIn: ["一齊睇下！"], mostRight: ["好嘢！<en>Great!</en>"], mixed: ["冇錄音"] },
    speakAnalysis: { leadIn: ["多謝大家！"] },
    scenes: [{ kind: "quiz", q: "?", ask: "?", options: ["a", "b"], correct: 0, reveal: "a", wrongLines: { b: ["好多人揀咗 B。"] } }],
  };
  const voices = {
    "一齊睇下！": { url: "/v/1.mp3", cached: true },
    "好嘢！<en>Great!</en>": { parts: [{ url: "/v/2a.mp3" }, { url: "/v/2b.mp3" }], cached: true },
    "多謝大家！": { url: "/v/3.mp3", cached: true },
    "好多人揀咗 B。": { url: "/v/4.mp3", cached: true },
  };
  const { lesson } = Autoclass.liveLesson({ id: "x", script, voices } as any);
  assert.deepEqual(lesson.analysis!.leadIn, [{ text: "一齊睇下！", urls: ["/v/1.mp3"] }]);
  assert.deepEqual(lesson.analysis!.mostRight![0].urls, ["/v/2a.mp3", "/v/2b.mp3"], "every voice of the line, in order");
  assert.deepEqual(lesson.analysis!.mixed, [], "a line with no recording is left out");
  const wrong = (lesson.cues[0].result as any).wrong;
  const { lines } = Autoclass.plan(Autoclass.summarize([{ answerIndex: 1 }, { answerIndex: 0 }] as any, 2, 0), lesson.analysis, wrong);
  assert.ok(lines.length >= 2);
  for (const line of lines) assert.ok(line.urls?.length, line.text);
  assert.deepEqual(lesson.speakAnalysis!.leadIn![0].urls, ["/v/3.mp3"]);
});
