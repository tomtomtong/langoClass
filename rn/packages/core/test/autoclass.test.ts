import { test } from "node:test";
import assert from "node:assert/strict";
import { Autoclass } from "../src/index.ts";

const { summarize, plan, makePicker, classStep, cueKind, resultSounds } = Autoclass;

test("results are summed up from the answers, silence is not a wrong answer", () => {
  const s = summarize([{ answerIndex: 1 }, { answerIndex: 1 }, { answerIndex: 0 }, { answerIndex: null }], 4, 1);
  assert.deepEqual([s.total, s.answered, s.right, s.silent, s.wrongTop, s.situation], [4, 3, 2, 1, 0, "mixed"]);
  assert.equal(summarize([], 4, 0).situation, "noAnswers");
  assert.equal(summarize([{ answerIndex: 2 }], 4, 2).situation, "singleRight");
  assert.equal(summarize([{ answerIndex: 2 }, { answerIndex: 2 }, { answerIndex: 2 }, { answerIndex: 2 }], 3, 2).situation, "allRight");
});

test("Tommy leads in, says how it went, then one more thing at most", () => {
  const banks = { leadIn: [{ text: "Let's see" }], mixed: [{ text: "Half and half" }], someSilent: [{ text: "Take your time" }] };
  const wrong = { 0: [{ text: "Not the octopus" }] };
  const s = summarize([{ answerIndex: 0 }, { answerIndex: 0 }, { answerIndex: 1 }, { answerIndex: 1 }], 4, 1);
  assert.deepEqual(plan(s, banks, wrong, makePicker(), { questionKey: "q1" }).lines.map((l) => l.kind), ["leadIn", "mixed", "wrong"]);
  const silent = summarize([{ answerIndex: 1 }, { answerIndex: null }, { answerIndex: null }], 4, 1);
  assert.deepEqual(plan(silent, { ...banks, singleRight: [{ text: "One!" }] }).lines.map((l) => l.text), ["Let's see", "One!", "Take your time"]);
  const picker = makePicker(() => 0.5);
  const bank = [{ text: "a" }, { text: "b" }, { text: "c" }];
  const seen = [picker.next("k", bank), picker.next("k", bank), picker.next("k", bank)].map((l) => l!.text).sort();
  assert.deepEqual(seen, ["a", "b", "c"]);
});

test("the class clock previews, pauses on a question and shows the results when due", () => {
  const mc = { at: 118, previewAt: 107, result: { at: 126 }, exercise: { id: 1, type: "mcquiz" } };
  const base = { playing: true, busy: false, previewing: false, resultAt: null, cue: mc };
  assert.equal(cueKind(mc), "mc");
  assert.equal(cueKind({ at: 3, poll: {} }), "poll");
  assert.equal(classStep({ ...base, time: 100 }).kind, "none");
  assert.equal(classStep({ ...base, time: 108 }).kind, "preview");
  assert.equal(classStep({ ...base, time: 108, previewing: true }).kind, "none");
  assert.equal(classStep({ ...base, time: 118.05 }).kind, "pause");
  assert.equal(classStep({ ...base, time: 118.05, busy: true }).kind, "none");
  assert.equal(classStep({ ...base, time: 126.1, resultAt: 126, cue: undefined }).kind, "result");
  assert.equal(classStep({ ...base, time: 140, resultAt: 126, cue: undefined }).kind, "dropResult");
  assert.equal(resultSounds("allRight").length, 2);
  assert.equal(resultSounds("noneRight").length, 0);
  assert.match(resultSounds("podium").at(-1)!.src, /applause-big/);
  assert.match(resultSounds("thanks")[0]!.src, /applause-mid/);
});

test("an open question: verdicts are the options, silence and unmarked answers are never right", () => {
  const { askResults, unmarked, askExercise, newSpeakers, allMarked, isAskFrame } = Autoclass;
  const people = [
    { userId: "a", displayName: "May" },
    { userId: "b", displayName: "Sam" },
    { userId: "c", displayName: "Ann" },
    { userId: "d", displayName: "Bo", online: false },
  ];
  const responses = [
    { playerId: "a", displayName: "May", analysisStatus: "done", answerVerdict: "correct" },
    { playerId: "b", displayName: "Sam", analysisStatus: "failed" },
    { playerId: "e", displayName: "Kit", analysisStatus: "done", answerVerdict: "partial" },
  ];
  assert.deepEqual(
    askResults(responses, people).map((r) => [r.name, r.answerIndex, r.correct]),
    [["May", 0, true], ["Sam", 2, false], ["Ann", null, false], ["Kit", 1, false]]
  );
  assert.equal(allMarked(responses), true);
  assert.equal(allMarked([{ playerId: "a", analysisStatus: "pending" }]), false);
  const warm = { at: 30, ask: { question: "Hi!", warmup: true }, exercise: { id: 9, type: "openanswer", items: [] } };
  assert.equal(unmarked(warm), true);
  assert.equal((askExercise(warm) as any).warmup, true);
  assert.equal(unmarked({ at: 1, ask: { question: "How many hearts?" } }), false);
  assert.equal(cueKind(warm), "ask");
  const seen = new Set<string>();
  assert.deepEqual(newSpeakers(responses, seen), ["May", "Sam", "Kit"]);
  assert.deepEqual(newSpeakers(responses, seen), []);
  assert.equal(isAskFrame({ practice: true }), false);
  assert.equal(isAskFrame({}), true);
});

test("say it with me: practice verdicts are the options, and nothing waits for marking", () => {
  const { askResults, allMarked, isAskFrame, askSeconds } = Autoclass;
  const responses = [
    { playerId: "a", displayName: "May", practiceVerdict: "great", analysisStatus: "pending" },
    { playerId: "b", displayName: "Sam", practiceVerdict: "almost" },
  ];
  assert.deepEqual(askResults(responses, [{ userId: "c", displayName: "Ann" }], true).map((r) => [r.name, r.answerIndex, r.correct]), [["Ann", null, false], ["May", 0, true], ["Sam", 1, false]]);
  assert.equal(allMarked(responses, true), true);
  assert.equal(isAskFrame({ practice: true }, true), true);
  assert.equal(isAskFrame({}, true), false);
  assert.equal(askSeconds({ at: 1, speak: { sentence: "Hi" } }), 15);
  assert.equal(cueKind({ at: 1, speak: { sentence: "Hi" } }), "speak");
});

test("polls grow as a share of the class; a race counts who spelled them all and the hardest word", () => {
  const { pollShares, spellResults, hardestWord, topSpellers } = Autoclass;
  assert.deepEqual(pollShares([1, 0], 1, 4, 3), [0.25, 0, 0]);
  assert.deepEqual(pollShares([3], 3, 2, 1), [1]);
  const players = [
    { id: "a", name: "May", solved: 4, tried: true },
    { id: "b", name: "Sam", solved: 1, tried: true },
    { id: "c", name: "Ann", solved: 0, tried: true },
    { id: "d", name: "Bo", solved: 0 },
    { id: "e", name: "Kit", solved: 0 },
  ];
  const results = spellResults(players, 4, new Set(["d"]));
  assert.deepEqual(results.map((r) => [r.name, r.answerIndex, r.correct]), [["May", 0, true], ["Sam", 1, false], ["Ann", 2, false], ["Bo", null, false]]);
  const words = [
    { word: "nest", right: 3, misses: 0 },
    { word: "burrow", right: 1, misses: 2 },
    { word: "cave", right: 1, misses: 0 },
  ];
  assert.equal(hardestWord(results, words)?.word, "burrow");
  assert.equal(hardestWord([{ answerIndex: 0 }], [{ word: "nest", right: 1, misses: 0 }]), null);
  assert.deepEqual(topSpellers(results), [{ name: "May", solved: 4 }, { name: "Sam", solved: 1 }]);
});

test("Ask Tommy: hands while there is room, words light up", () => {
  const { wantAsking, answerPieces, litCount, tutorOf, audioSource } = Autoclass;
  const tutor = { enabled: true, maxAnswers: 3 };
  assert.equal(tutorOf({ title: "", lessonId: "x", video: "", cues: [], tutor } as any), tutor);
  assert.equal(tutorOf({ title: "", lessonId: "x", video: "", cues: [], tutor: { enabled: false } } as any), null);
  assert.equal(wantAsking(tutor, 1, 1), true);
  assert.equal(wantAsking(tutor, 2, 1), false);
  assert.equal(wantAsking(null, 0, 0), false);
  assert.deepEqual(answerPieces("A bee lives"), ["A", " ", "bee", " ", "lives"]);
  assert.deepEqual(answerPieces("蜜蜂住喺蜂巢度"), ["蜜蜂住", "喺蜂巢", "度"]);
  assert.equal(litCount(0, 3), 0);
  assert.equal(litCount(0.5, 3), 2);
  assert.equal(litCount(1, 3), 3);
  assert.equal(audioSource("", "QUJD"), "data:audio/mpeg;base64,QUJD");
  assert.equal(audioSource("/a.mp3", "QUJD"), "/a.mp3");
});

test("the results donut, the music level and its fade", () => {
  const { donutSlices, bgmTarget, bgmStep, SILENT_COLOR } = Autoclass;
  assert.deepEqual(donutSlices([{ count: 1, color: "a" }, { count: 0, color: "b" }, { count: 3, color: "c" }]), [
    { color: "a", start: 0, end: 0.25 },
    { color: "c", start: 0.25, end: 1 },
  ]);
  assert.deepEqual(donutSlices([{ count: 0, color: "a" }]), [{ color: SILENT_COLOR, start: 0, end: 1 }]);
  const base = { muted: false, ended: false, videoPlaying: false, talking: false };
  assert.equal(bgmTarget(base), 0.5);
  assert.equal(bgmTarget({ ...base, videoPlaying: true }), 0);
  assert.equal(bgmTarget({ ...base, muted: true }), 0);
  assert.equal(bgmTarget({ ...base, talking: true, trim: 0.5 }), 0.1);
  // The last page keeps its music, lower than a class at work; the Music button still mutes it.
  assert.equal(bgmTarget({ ...base, ended: true }), 0.3);
  assert.equal(bgmTarget({ ...base, ended: true, muted: true }), 0);
  assert.equal(bgmStep(0, 0.5), 0.04);
  assert.equal(bgmStep(0.49, 0.5), 0.5);
  assert.equal(bgmStep(0.02, 0), 0);
});

test("group codes match the web page, and when to pull another place's answer", () => {
  const { groupCodeFor, groupCandidates, groupPlan, groupInputOk, hkDate, wantPull, foreignFresh, foreignAnswer, GROUP_PULL_EVERY_MS } = Autoclass;
  // The same as public/autoclass-group-code.js, so the web page and the app link up.
  assert.equal(groupCodeFor("animal-homes", "2026-12-01"), "5026");
  assert.deepEqual(groupCandidates("kids-trivia-1-animals", "2026-11-27"), ["2475", "2476", "2477", "2478", "2479"]);
  assert.equal(hkDate(Date.UTC(2026, 10, 26, 17, 0)), "2026-11-27");
  const now = Date.UTC(2026, 11, 1, 2, 0);
  assert.deepEqual(groupPlan("", "animal-homes", now), { codes: groupCandidates("animal-homes", "2026-12-01"), auto: true });
  assert.deepEqual(groupPlan(" 1234 ", "animal-homes", now), { codes: ["1234"], auto: false });
  assert.deepEqual(groupPlan("OFF", "animal-homes", now), { codes: [], auto: false });
  assert.ok(groupInputOk("") && groupInputOk("0420") && groupInputOk("off"));
  assert.ok(!groupInputOk("12") && !groupInputOk("abcd"));
  const base = { linked: true, busy: false, own: 0, picked: false, watched: 0, lastPull: 0, now: GROUP_PULL_EVERY_MS };
  assert.equal(wantPull(base), true);
  assert.equal(wantPull({ ...base, linked: false }), false);
  assert.equal(wantPull({ ...base, own: 1 }), false, "our own answer first");
  assert.equal(wantPull({ ...base, picked: true }), false);
  assert.equal(wantPull({ ...base, watched: 3 }), false);
  assert.equal(wantPull({ ...base, watched: 3, watchMax: 5 }), true);
  assert.equal(wantPull({ ...base, lastPull: 1 }), false, "a pause between asks");
  assert.ok(foreignFresh(0, 179_000) && !foreignFresh(0, 180_000));
  assert.deepEqual(foreignAnswer({ askId: "r1:a", answer: "Bees.", audioUrl: "/x.mp3" }), { id: "r1:a", name: "", question: "", answer: "Bees.", audioUrl: "/x.mp3", questionAudioUrl: undefined, foreign: true });
});

test("the phones' look: the teacher's choice, else the lesson's", () => {
  const { phonesTheme } = Autoclass;
  assert.equal(phonesTheme("", "elderly"), "elderly", "the lesson's own look");
  assert.equal(phonesTheme("standard", "elderly"), "", "standard is no theme");
  assert.equal(phonesTheme("mist", "elderly"), "mist");
  assert.equal(phonesTheme("", undefined), "");
  assert.equal(phonesTheme("", "neon"), "", "an unknown look is the default");
  assert.equal(phonesTheme("", "mist", "ielts-adults-01"), "workplace", "a lesson for adults has its own look");
  assert.equal(phonesTheme("elderly", "mist", "ielts-adults-01"), "elderly", "the teacher can still pick another");
  assert.equal(phonesTheme("", "mist", "hk-nostalgia"), "mist");
});

test("a poll's teaching scenes play for the top choice, or the first two on a tie, and none with no votes", () => {
  assert.deepEqual(Autoclass.pollPicks([1, 3, 0]), [1]);
  assert.deepEqual(Autoclass.pollPicks([2, 0, 2, 2]), [0, 2]);
  assert.deepEqual(Autoclass.pollPicks([0, 0, 0]), []);
  assert.deepEqual(Autoclass.pollPicks([]), []);
});

test("the adult cast act with the words: a sentence picks Tommy's pose, and the one heard in a clip gestures", () => {
  const { coachPose, clipTurn, clipCast } = Autoclass;
  assert.equal(coachPose("Welcome to Life and Work.", 0), "wave");
  assert.equal(coachPose("What would you like to ask?", 3), "think");
  assert.equal(coachPose("Step two.", 1), "point");
  assert.equal(coachPose("Thank you.", 2), "thumbsUp");
  assert.ok(new Set([0, 1, 2, 3].map((n) => coachPose("It lasts four minutes.", n))).size > 1, "he does not stand still");
  const clip = "/uploads/autoclass/_media/ielts-01-interview.mp3";
  assert.deepEqual([0, 5, 9, 14].map((s) => clipTurn(clip, s)?.who), ["jessica", "dan", "jessica", "dan"]);
  assert.equal(clipTurn("/other.mp3", 3), null);
  assert.deepEqual(clipCast("ielts-adults-01", clip).map((c) => c.who), ["jessica", "dan"]);
});
