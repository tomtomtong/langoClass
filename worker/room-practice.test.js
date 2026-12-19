// "Say it with me" practice on the autoclass page: Everyone Answers with exercise.practice.
import assert from "node:assert/strict";
import test from "node:test";
import { createRoomState } from "./room-state.js";
import { applyRoomEvent, applyRoomTimer, openAnswerSubmitCheck } from "./room-events.js";
import { practiceVerdict } from "./room-open-answer.js";

const SPEECH = { speech: true, text: true };
const SENTENCE = "A bird lives in a nest.";

function room() {
  const state = createRoomState({ roomId: "123456", teacherId: 835, classItem: { id: 62, name: "5A" }, now: 1000 });
  state.sockets = { "host-1": { role: "host", playerId: null } };
  state.session.exercise = {
    id: "autoclass-animal-homes-say1",
    type: "openanswer",
    practice: true,
    items: [{ topic: SENTENCE, correctAnswer: SENTENCE, sttLanguage: "en", timeLimit: 15 }],
  };
  state.session.participants = [
    { userId: "ada", displayName: "Ada", online: true, joinedAt: 1 },
    { userId: "bo", displayName: "Bo", online: true, joinedAt: 2 },
    { userId: "cy", displayName: "Cy", online: true, joinedAt: 3 },
  ];
  return state;
}

const host = (state, event, data, now) => applyRoomEvent(state, { event, data }, { socketId: "host-1", role: "host", now, pick: () => 0, caps: SPEECH });
const student = (state, playerId, data, now) =>
  applyRoomEvent(state, { event: "submit_openanswer_response", data }, { socketId: `${playerId}-s`, role: "session_player", playerId, now, pick: () => 0, caps: SPEECH });

function opened() {
  const started = host(room(), "start_openanswer_round", {}, 2000);
  return host(started.state, "open_openanswer_window", {}, 3000).state;
}

test("the sentence is not read aloud by the room: the video already said it", () => {
  const started = host(room(), "start_openanswer_round", {}, 2000);
  assert.equal(started.jobs.length, 0);
  assert.notEqual(started.deferAck, true);
  assert.equal(started.ack.ok, true);
  assert.equal(started.ack.practice, true);
  assert.equal(started.state.open.answerSeconds, 15);
});

test("the recording check tells the room not to keep the recording", () => {
  const check = openAnswerSubmitCheck(opened(), { role: "session_player", playerId: "ada", now: 4000 });
  assert.deepEqual(check, { ok: true, sttLanguage: "en", practice: true, warmup: false, sentence: SENTENCE });
});

test("an answer is marked at once, with no model call and no points", () => {
  const sent = student(opened(), "ada", { hadAudio: true, score: 92 }, 4000);
  assert.equal(sent.ack.ok, true);
  assert.equal(sent.jobs.length, 0, "no marking model");
  assert.equal(sent.ack.mine.practiceVerdict, "great");
  assert.equal(sent.ack.mine.practiceScore, 92, "the student's own number, for their report");
  assert.equal(sent.ack.mine.points, 0);
  assert.equal(sent.ack.mine.analysisStatus, "done");
  assert.equal(sent.ack.mine.hasResponseAudio, false);
  const update = sent.broadcasts.find((frame) => frame.event === "openanswer_update");
  assert.equal(update.hostData.responses[0].practiceVerdict, "great");
  assert.equal(update.hostData.responses[0].responseAudio, null);
  assert.equal(update.data.responses, undefined, "the other phones see counts only");
  assert.deepEqual(sent.state.session.openAnswerPoints, {});
});

test("a missing score (marking failed or not covered) still counts as a go", () => {
  const sent = student(opened(), "bo", { hadAudio: true }, 4000);
  assert.equal(sent.ack.ok, true);
  assert.equal(sent.ack.mine.practiceVerdict, "tried");
  assert.equal(sent.ack.mine.practiceScore, null);
  const empty = student(opened(), "bo", {}, 4000);
  assert.equal(empty.ack.ok, false, "but something must have been recorded");
});

test("the window closes as soon as everyone has had a go", () => {
  let state = opened();
  state = student(state, "ada", { hadAudio: true, score: 95 }, 4000).state;
  state = student(state, "bo", { hadAudio: true, score: 40 }, 4100).state;
  const last = student(state, "cy", { hadAudio: true }, 4200);
  assert.equal(last.state.open.phase, "done");
  assert.equal(last.state.open.closeReason, "all");
  assert.ok(last.broadcasts.some((frame) => frame.event === "openanswer_closed"));
});

test("practice never saves scores, not even zeros", () => {
  let state = student(opened(), "ada", { hadAudio: true, score: 90 }, 4000).state;
  assert.equal(state.session.openAnswerExerciseId, null);
  const next = host(state, "start_next_exercise", { exercise: { id: "watch", type: "video", items: [] } }, 5000);
  assert.deepEqual(next.state.pendingScores || [], []);

  state = student(opened(), "ada", { hadAudio: true, score: 90 }, 4000).state;
  const ended = host(state, "end_room_exercise", { exerciseId: "autoclass-animal-homes-say1", exerciseType: "openanswer" }, 9000);
  assert.equal(ended.ack.ok, true);
  assert.deepEqual(ended.state.pendingScores || [], []);

  state = student(opened(), "ada", { hadAudio: true, score: 90 }, 4000).state;
  const away = applyRoomTimer({ ...state, sockets: {}, timer: { kind: "host-grace", at: 1 } }, 10, SPEECH);
  assert.deepEqual(away.state.pendingScores || [], []);
});

test("a normal Everyone Answers round is unchanged: the topic is read and answers are marked", () => {
  const state = room();
  delete state.session.exercise.practice;
  const started = host(state, "start_openanswer_round", {}, 2000);
  assert.deepEqual(started.jobs.map((job) => job.kind), ["open-topic"]);
  const open = host(started.state, "open_openanswer_window", {}, 3000).state;
  assert.equal(openAnswerSubmitCheck(open, { role: "session_player", playerId: "ada", now: 4000 }).practice, false);
  const sent = student(open, "ada", { text: SENTENCE }, 4000);
  assert.deepEqual(sent.jobs.map((job) => job.kind), ["open-analyze"]);
  assert.equal(sent.ack.mine.practiceVerdict, null);
  assert.equal(open.session.openAnswerExerciseId, "autoclass-animal-homes-say1");
});

test("the verdict is kind: it comes from the pronunciation score, and a missing score is a go", () => {
  assert.equal(practiceVerdict(100), "great");
  assert.equal(practiceVerdict(80), "great");
  assert.equal(practiceVerdict(79), "almost");
  assert.equal(practiceVerdict(50), "almost");
  assert.equal(practiceVerdict(49), "tried");
  assert.equal(practiceVerdict(0), "tried");
  assert.equal(practiceVerdict(undefined), "tried");
  assert.equal(practiceVerdict(null), "tried");
  assert.equal(practiceVerdict("n/a"), "tried");
});

// A role-play turn: exercise.pickOne picks one online student by lot and only they may answer.
function pickedRoom(exclude = [], pick = () => 1) {
  const state = room();
  state.session.exercise = { ...state.session.exercise, pickOne: true, pickExclude: exclude };
  const started = applyRoomEvent(state, { event: "start_openanswer_round", data: {} }, { socketId: "host-1", role: "host", now: 2000, pick, caps: SPEECH });
  return started;
}

test("a picked turn names one student, and the host and phones are told who", () => {
  const started = pickedRoom();
  assert.deepEqual(started.ack.target, { playerId: "bo", displayName: "Bo" });
  assert.equal(started.ack.totalStudents, 1);
  const frame = started.broadcasts.find((item) => item.event === "openanswer_round_started");
  assert.equal(frame.data.target.playerId, "bo", "the phones see whose turn it is");
});

test("a picked turn skips students who already had one, until all have", () => {
  assert.equal(pickedRoom(["ada"], () => 0).ack.target.playerId, "bo");
  assert.equal(pickedRoom(["ada", "bo", "cy"], () => 2).ack.target.playerId, "cy", "everyone had a turn: the pool starts again");
});

test("only the picked student may answer, and the round closes after their go", () => {
  let state = host(pickedRoom().state, "open_openanswer_window", {}, 3000).state;
  const other = student(state, "ada", { hadAudio: true, score: 90 }, 4000);
  assert.equal(other.ack.ok, false);
  assert.equal(openAnswerSubmitCheck(state, { role: "session_player", playerId: "ada", now: 4000 }).ok, false);
  assert.equal(openAnswerSubmitCheck(state, { role: "session_player", playerId: "bo", now: 4000 }).ok, true);
  const mine = student(state, "bo", { hadAudio: true, score: 90 }, 4000);
  assert.equal(mine.ack.ok, true);
  assert.equal(mine.state.open.phase, "done");
  assert.equal(mine.state.open.closeReason, "all");
});

test("a round with nobody online is open to all, as any round is", () => {
  const state = room();
  state.session.participants.forEach((item) => (item.online = false));
  state.session.exercise = { ...state.session.exercise, pickOne: true };
  const started = applyRoomEvent(state, { event: "start_openanswer_round", data: {} }, { socketId: "host-1", role: "host", now: 2000, pick: () => 0, caps: SPEECH });
  assert.equal(started.ack.target, null);
});

// The class report: each student's own pronunciation level, and a comparison only when it is good news.
import { reportFrames } from "./room-report.js";

function reportRoom(scores) {
  const state = room();
  state.session.participants = Object.keys(scores).map((userId, i) => ({ userId, displayName: userId, online: true, joinedAt: i }));
  state.session.pron = scores;
  return state;
}

test("a practice go keeps its number for the student's own report", () => {
  const sent = student(opened(), "ada", { hadAudio: true, score: 92 }, 4000);
  assert.deepEqual(sent.state.session.pron, { ada: [92] });
  const none = student(opened(), "bo", { hadAudio: true }, 4000);
  assert.equal(none.state.session.pron, undefined, "no score, nothing kept");
});

test("the report is one frame for each student, with a level and no raw mark", () => {
  const frames = reportFrames(reportRoom({ ada: [90, 70], bo: [40], cy: [60], di: [30] }));
  assert.equal(frames.length, 4);
  const ada = frames.find((f) => f.toPlayer === "ada");
  assert.equal(ada.event, "class_report");
  assert.equal(ada.data.pronunciation.goes, 2);
  assert.equal(ada.data.pronunciation.level, "great");
  assert.equal(ada.data.pronunciation.beatPercent, 100);
  assert.equal(JSON.stringify(ada).includes("scores"), false);
});

test("a comparison is sent only when at least half the others are behind", () => {
  const frames = reportRoom({ ada: [90], bo: [85], cy: [40], di: [20] });
  const byId = Object.fromEntries(reportFrames(frames).map((f) => [f.toPlayer, f.data.pronunciation]));
  assert.equal(byId.ada.beatPercent, 100);
  assert.equal(byId.bo.beatPercent, 67);
  assert.equal(byId.cy.beatPercent, undefined, "one of three is behind: not shown");
  assert.equal(byId.di.beatPercent, undefined);
  assert.equal(byId.di.level, "tried");
});

test("a small class gets no comparison at all", () => {
  const byId = Object.fromEntries(reportFrames(reportRoom({ ada: [95], bo: [10] })).map((f) => [f.toPlayer, f.data.pronunciation]));
  assert.equal(byId.ada.beatPercent, undefined);
  assert.equal(byId.ada.level, "great");
});

test("nobody scored: no report frames", () => {
  assert.deepEqual(reportFrames(room()), []);
});

const DETAIL = { overall: 80, pronunciation: 85, fluency: 70, rhythm: 60, words: [{ word: "奶", overall: 40 }, { word: "茶", overall: 55 }, { word: "冰", overall: 90 }] };

test("a go keeps Suntone's dimensions and the weakest words, for that student only", () => {
  const sent = student(opened(), "ada", { hadAudio: true, score: 80, detail: DETAIL }, 4000);
  assert.deepEqual(sent.ack.mine.practiceDetail, { pronunciation: 85, fluency: 70, rhythm: 60, weak: ["奶", "茶"] });
  assert.equal(sent.ack.mine.practiceVerdict, "great");
  const none = student(opened(), "bo", { hadAudio: true, score: 80 }, 4000);
  assert.equal(none.ack.mine.practiceDetail, null);
});

test("the class report carries the student's average on each dimension", () => {
  const state = reportRoom({ ada: [90, 70], bo: [40], cy: [60], di: [30] });
  state.session.pronDims = { ada: [{ pronunciation: 90, fluency: 80 }, { pronunciation: 70 }] };
  const ada = reportFrames(state).find((f) => f.toPlayer === "ada").data.pronunciation;
  assert.deepEqual(ada.dimensions, { pronunciation: 80, fluency: 80 });
  const bo = reportFrames(state).find((f) => f.toPlayer === "bo").data.pronunciation;
  assert.equal(bo.dimensions, undefined, "no dimensions came back: none shown");
});

// The class summary at the top of each student's report: the lesson's recap, the class size and time stayed.
import { summaryFrames } from "./room-report.js";
import { lessonSummaryOf } from "./room-events.js";

test("each student gets the lesson summary with their own time in the class", () => {
  const state = room();
  state.session.lessonTitle = "Animal homes";
  state.session.lessonSummary = lessonSummaryOf([{ emoji: "🐦", label: "Bird", text: "lives in a nest" }, { nonsense: true }, "x"]);
  state.session.participants = [
    { userId: "ada", displayName: "Ada", joinedAt: 0 },
    { userId: "bo", displayName: "Bo", joinedAt: 20 * 60000 },
  ];
  const frames = summaryFrames(state, 30 * 60000);
  assert.deepEqual(frames.map((f) => [f.event, f.toPlayer, f.data.minutes, f.data.students]), [["class_summary", "ada", 30, 2], ["class_summary", "bo", 10, 2]]);
  assert.deepEqual(frames[0].data.summary, [{ emoji: "🐦", label: "Bird", text: "lives in a nest" }]);
  assert.equal(frames[0].data.title, "Animal homes");
  assert.equal(frames[0].data.language, "", "the host page did not say");
  state.session.lessonLanguage = "en";
  assert.equal(summaryFrames(state, 30 * 60000)[0].data.language, "en");
  state.session.participants = [];
  assert.deepEqual(summaryFrames(state, 1), [], "no students, no frames");
});

test("the host's lesson summary is clipped to eight short rows", () => {
  const rows = lessonSummaryOf(Array.from({ length: 12 }, (_, i) => ({ label: `L${i}`, text: "t".repeat(500) })));
  assert.equal(rows.length, 8);
  assert.equal(rows[0].text.length <= 120, true);
  assert.deepEqual(lessonSummaryOf("nope"), []);
});

import { practiceDetail } from "./room-report.js";

test("a go keeps its few weakest sounds and tones, lowest first, each once", () => {
  const detail = practiceDetail({
    words: [
      { word: "coffee,", overall: 70, sounds: [{ sound: "k", score: 98 }, { sound: "ɑ", score: 42 }] },
      { word: "一", overall: 90, sounds: [{ sound: "y", score: 100 }], tone: 30, pinyin: "yi1" },
      { word: "please", overall: 50, sounds: [{ sound: "z", score: 55 }, { sound: "l", score: 59 }] },
    ],
  });
  assert.deepEqual(detail.sounds, [
    { word: "一", sound: "yi1", score: 30, tone: true },
    { word: "coffee", sound: "ɑ", score: 42 },
    { word: "please", sound: "z", score: 55 },
  ]);
  assert.equal(practiceDetail({ words: [{ word: "ok", overall: 99, sounds: [{ sound: "o", score: 99 }] }] }), null, "nothing weak, nothing kept");
});
