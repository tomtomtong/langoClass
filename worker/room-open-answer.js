// "Everyone Answers": like Buzz In, the teacher asks a spoken question, but
// there is no buzzing or lucky draw. Every student in the room records an
// answer at the same time and each answer is marked on its own.
//
// Privacy: a student only ever receives their own answer and feedback. The
// host gets every answer (and the answer key) through `hostData`; the frames
// a student receives carry counts only, and `openanswer_result` is addressed
// to the one student it belongs to (`toPlayer`).
//
// Practice (exercise.practice, only the autoclass page sends it): the students say a sentence
// after Uncle Tommy. It is only encouragement, so it is kept apart from real answers:
//   - no points and no semester scores, not even zeros (openAnswerExerciseId stays empty);
//   - the recording is marked and dropped, never kept for replay (room.js);
//   - it is not transcribed and no model marks it: the room sends the recording to Suntone (through
//     the router, ai.js evaluatePronunciation) and the pronunciation score becomes the verdict
//     (practiceVerdict), so thirty students cost thirty pronunciation scores and nothing else;
//   - a score that fails or never comes still counts as having a go ("tried");
//   - the room does not read the sentence aloud: the lesson video already did.
//
// Autoclass questions (exercise.autoclass, also only from the autoclass page): a real open question
// the lesson video has just asked. Each answer is marked by the model as usual, but the room does
// not read the question aloud again (the video did) and no points or semester scores are saved.
import { audioRef, clip, done, isHost, isStudent, languageOf } from "./room-core.js";
import { queueAnswerRecord } from "./room-answers.js";
import { queuePracticeRecord } from "./room-practice.js";
import { awardOpenAnswer, openAnswerPoints } from "./room-scores.js";
import { PRACTICE_ALMOST, PRACTICE_GREAT, practiceDetail, recordPronunciation } from "./room-report.js";

const DEFAULT_ANSWER_SECONDS = 30;
const MIN_ANSWER_SECONDS = 10;
const MAX_ANSWER_SECONDS = 120;
// A recording that was running when the clock hit zero still has to be
// transcribed and sent; it counts if it arrives this soon after the close.
const LATE_GRACE_MS = 8000;
// A question started this long before the answer window opened still counts as the answer (askIsLateAnswer).
const ASK_AS_ANSWER_LEEWAY_MS = 3000;
const RESPONSE_MAX = 500;
// The pronunciation score (0 to 100) a practice go needs for each verdict.


export function openAnswerTopics(exercise) {
  const items = Array.isArray(exercise?.items) ? exercise.items : [];
  return items
    .map((item) => {
      const topic = clip(item?.topic || item?.title || item?.question || item?.text, 300);
      if (!topic) return null;
      return {
        topic,
        image: String(item?.image || item?.imageUrl || "").trim(),
        correctAnswer: clip(item?.correctAnswer || item?.answer || item?.expectedAnswer, 500),
        sttLanguage: languageOf(item?.sttLanguage),
        answerSeconds: secondsOf(item?.timeLimit ?? item?.answerSeconds),
        practice: exercise?.practice === true,
        warmup: exercise?.warmup === true,
        quiet: exercise?.practice === true || exercise?.autoclass === true || exercise?.warmup === true,
        // One student answers, picked by lot (a role-play turn): `pickExclude` are those who had a turn already.
        pickOne: exercise?.pickOne === true,
        pickExclude: Array.isArray(exercise?.pickExclude) ? exercise.pickExclude.slice(0, 200).map(String) : [],
      };
    })
    .filter(Boolean);
}

function secondsOf(value) {
  const seconds = Math.round(Number(value));
  if (!Number.isFinite(seconds) || seconds <= 0) return DEFAULT_ANSWER_SECONDS;
  return Math.min(MAX_ANSWER_SECONDS, Math.max(MIN_ANSWER_SECONDS, seconds));
}

function newRound(topics, index, now) {
  const current = topics[index] || topics[0];
  return {
    roundId: now,
    phase: "ready",
    topic: current.topic,
    image: current.image || "",
    correctAnswer: current.correctAnswer || "",
    sttLanguage: current.sttLanguage || "",
    answerSeconds: current.answerSeconds || DEFAULT_ANSWER_SECONDS,
    topics,
    questionIndex: index,
    totalQuestions: topics.length,
    openedAt: 0,
    endsAt: 0,
    closedAt: 0,
    closeReason: "",
    practice: !!current.practice,
    warmup: !!current.warmup,
    quiet: !!current.quiet,
    // The one student whose turn it is ({ playerId, displayName }), or null when everyone answers.
    target: null,
    responses: [],
  };
}

// A role-play turn: one online student by lot, someone who has not had a turn yet when there is one.
// Nobody online means nobody is picked and the round is open to all, as any round is.
function pickTarget(state, topic, ctx) {
  if (!topic?.pickOne) return null;
  const online = onlineParticipants(state);
  const fresh = online.filter((item) => !(topic.pickExclude || []).includes(String(item.userId)));
  const pool = fresh.length ? fresh : online;
  if (!pool.length) return null;
  const chosen = pool[Math.min(pool.length - 1, Math.max(0, ctx.pick ? ctx.pick(pool.length) : 0))];
  return { playerId: chosen.userId, displayName: chosen.displayName || "Student" };
}

export function startOpenAnswer(state, ctx) {
  if (!isHost(ctx)) return done(state, { ack: { ok: false, error: "Only the host can start an Everyone Answers round." } });
  const topics = openAnswerTopics(state.session.exercise);
  if (!topics.length) return done(state, { ack: { ok: false, error: "This Everyone Answers exercise has no questions." } });
  // A fresh start is a fresh attempt: points from an earlier run are dropped. Practice and
  // autoclass questions save no scores at all, so they leave no exercise for queueOpenScores to save.
  const exercise = state.session.exercise;
  const unscored = exercise?.practice === true || exercise?.autoclass === true || exercise?.warmup === true;
  state.session.openAnswerExerciseId = unscored ? null : exercise?.id ?? null;
  state.session.openAnswerPoints = {};
  state.open = newRound(topics, 0, ctx.now);
  state.open.target = pickTarget(state, topics[0], ctx);
  return roundStarted(state, ctx);
}

export function nextOpenAnswer(state, ctx) {
  if (!isHost(ctx)) return done(state, { ack: { ok: false, error: "Only the host can advance Everyone Answers questions." } });
  const round = state.open;
  if (!round) return done(state, { ack: { ok: false, error: "Everyone Answers round not prepared." } });
  const nextIndex = round.questionIndex + 1;
  if (nextIndex >= round.topics.length) return done(state, { ack: { ok: false, error: "No more Everyone Answers questions." } });
  state.open = newRound(round.topics, nextIndex, ctx.now);
  state.open.target = pickTarget(state, round.topics[nextIndex], ctx);
  return roundStarted(state, ctx);
}

// Uncle Tommy reads the question to the class before the host opens the
// window; the host's ack waits for the audio, as Buzz In does.
function roundStarted(state, ctx) {
  const round = state.open;
  const broadcasts = [frame("openanswer_round_started", state, round, ctx.now)];
  if (!ctx.caps?.speech || !round.topic || round.quiet) {
    return done(state, { ack: { ok: true, ...payload(state, round, ctx.now, true) }, broadcasts, clearTimer: true });
  }
  return done(state, {
    broadcasts,
    clearTimer: true,
    deferAck: true,
    jobs: [{
      kind: "open-topic",
      roundId: round.roundId,
      text: round.topic,
      language: speakLang(state),
      variant: state.session.variant || "",
    }],
  });
}

export function openAnswerWindow(state, ctx) {
  if (!isHost(ctx)) return done(state, { ack: { ok: false, error: "Only the host can open the answer window." } });
  const round = state.open;
  if (!round) return done(state, { ack: { ok: false, error: "Everyone Answers round not prepared." } });
  if (round.phase !== "ready") return done(state, { ack: { ok: false, error: "Answers are already open." } });
  round.phase = "answering";
  round.openedAt = ctx.now;
  round.endsAt = ctx.now + round.answerSeconds * 1000;
  return done(state, {
    ack: { ok: true, ...payload(state, round, ctx.now, true) },
    broadcasts: [frame("openanswer_opened", state, round, ctx.now)],
    timer: { kind: "open", at: round.endsAt },
  });
}

export function closeOpenAnswerEarly(state, ctx) {
  if (!isHost(ctx)) return done(state, { ack: { ok: false, error: "Only the host can close the answer window." } });
  const round = state.open;
  if (!round || round.phase !== "answering") return done(state, { ack: { ok: false, error: "Answers are not open." } });
  const closed = closeWindow(state, ctx.now, "host");
  closed.ack = { ok: true, ...payload(state, round, ctx.now, true) };
  return closed;
}

// A student has left the class. Stop waiting on them: close once everyone still
// here has answered (or the picked student, or the whole class, has gone).
export function departStudent(state, userId, now) {
  const round = state.open;
  if (!round || round.phase !== "answering" || !userId) return done(state);
  const targetGone = round.target?.playerId === userId;
  const stillHere = onlineParticipants(state);
  if (targetGone || stillHere.length === 0 || everyoneAnswered(state, round)) {
    return closeWindow(state, now, "all");
  }
  return done(state, { broadcasts: [frame("openanswer_update", state, round, now)] });
}

export function closeOpenAnswerTimer(state, now) {
  const round = state.open;
  if (!round || round.phase !== "answering") return done(state, { clearTimer: true });
  return closeWindow(state, now, "timeout");
}

function closeWindow(state, now, reason) {
  const round = state.open;
  round.phase = "done";
  round.closedAt = now;
  round.closeReason = reason;
  return done(state, {
    // Only the answer clock is cleared; a host-grace timer must survive.
    clearTimer: state.timer?.kind === "open",
    broadcasts: [frame("openanswer_closed", state, round, now)],
  });
}

export function getOpenAnswer(state, ctx) {
  const round = state.open;
  if (!round) return done(state, { ack: { ok: true, active: false } });
  const body = isHost(ctx)
    ? payload(state, round, ctx.now, true)
    : payload(state, round, ctx.now, false, ctx.playerId);
  return done(state, { ack: { ok: true, active: true, ...body } });
}

// Checked before the recording is transcribed, so a student who cannot
// answer does not cost a speech-to-text call.
export function openAnswerSubmitCheck(state, ctx) {
  const round = state?.open;
  const playerId = ctx.playerId;
  if (!isStudent(ctx) || !participantOf(state, playerId)) {
    return { ok: false, error: "Join the class waiting room first." };
  }
  if (!round) return { ok: false, error: "There is no question to answer right now." };
  if (round.target && String(round.target.playerId) !== String(playerId)) return { ok: false, error: "It is another student's turn." };
  if (round.phase === "ready") return { ok: false, error: "The question has not opened yet." };
  if (!accepting(round, ctx.now)) return { ok: false, error: "Time is up for this question." };
  if (responseOf(round, playerId)) return { ok: false, error: "You already submitted an answer." };
  // For a practice round `sttLanguage` is the language the sentence is in, and `sentence` is what the recording is marked against.
  return { ok: true, sttLanguage: round.sttLanguage || "", practice: !!round.practice, warmup: !!round.warmup, sentence: round.correctAnswer || round.topic || "" };
}

// A student's phone shows one round button that is Ask Tommy most of the time and Record an answer
// while answers are open. A slow phone can still show Ask when the big screen already asks for
// answers, so a "question" the student started speaking after this window opened (data.heldMs: how
// long ago they started, at sending) is their answer, if they could still answer. room.js then
// sends it on as submit_openanswer_response.
export function askIsLateAnswer(state, data, ctx) {
  const round = state?.open;
  const heldMs = Number(data?.heldMs);
  if (!round?.openedAt || !Number.isFinite(heldMs) || heldMs < 0) return false;
  if (!openAnswerSubmitCheck(state, ctx).ok) return false;
  return ctx.now - heldMs >= round.openedAt - ASK_AS_ANSWER_LEEWAY_MS;
}

// A student has stopped recording and the recording is on its way (it is written down before the host sees it): the
// host is told at once, so the big screen can show that someone is done and is being listened to.
export function openAnswerSending(state, data, ctx) {
  const round = state?.open;
  const playerId = ctx.playerId;
  if (!round || round.phase !== "answering" || !isStudent(ctx) || !participantOf(state, playerId)) return done(state, { ack: { ok: false } });
  if (round.target && String(round.target.playerId) !== String(playerId)) return done(state, { ack: { ok: false } });
  return done(state, {
    ack: { ok: true },
    broadcasts: [{ event: "openanswer_sending", hostOnly: true, data: { playerId, displayName: participantOf(state, playerId).displayName || "" } }],
  });
}

export function submitOpenAnswer(state, data, ctx) {
  const check = openAnswerSubmitCheck(state, ctx);
  if (!check.ok) return done(state, { ack: check });
  const round = state.open;
  const playerId = ctx.playerId;
  const text = String(data.text || "").trim();
  if (round.practice) return submitPractice(state, data, ctx, text);
  if (round.warmup) return submitWarmup(state, data, ctx, text);
  if (!text) return done(state, { ack: { ok: false, error: "Record your answer before submitting." } });
  if (text.length > RESPONSE_MAX) {
    return done(state, { ack: { ok: false, error: `Answer must be ${RESPONSE_MAX} characters or fewer.` } });
  }
  const name = participantOf(state, playerId).displayName || "Student";
  const audioId = clip(data.responseAudioId, 80);
  const entry = {
    playerId,
    displayName: name,
    text,
    at: ctx.now,
    responseAudio: audioId ? audioRef(audioId) : null,
    responseAudioFormat: audioId ? clip(data.responseAudioFormat, 16) || "webm" : null,
    analysis: null,
    spokenFeedback: null,
    answerVerdict: null,
    isCorrect: null,
    points: 0,
    analysisStatus: "pending",
  };
  round.responses.push(entry);
  queueAnswerRecord(state, round, entry);

  const broadcasts = [frame("openanswer_update", state, round, ctx.now)];
  const jobs = [];
  if (!ctx.caps?.text) {
    // No marking model: keep the answer, award nothing.
    entry.analysis = "";
    entry.analysisStatus = "done";
  } else {
    jobs.push({
      kind: "open-analyze",
      roundId: round.roundId,
      exerciseId: state.session.exercise?.id ?? null,
      playerId,
      at: entry.at,
      topic: round.topic,
      correctAnswer: round.correctAnswer || "",
      studentName: name,
      responseText: text,
      hasAudio: !!audioId || !!data.hadAudio,
      language: round.sttLanguage || speakLang(state),
      speakLanguage: round.sttLanguage || speakLang(state),
      variant: state.session.variant || "",
      speech: false,
    });
  }
  const result = done(state, { jobs, broadcasts });
  // Everyone who is online has answered: no reason to keep the class waiting.
  if (round.phase === "answering" && everyoneAnswered(state, round)) {
    const closed = closeWindow(state, ctx.now, "all");
    result.broadcasts.push(...closed.broadcasts);
    result.clearTimer = closed.clearTimer;
  }
  result.ack = { ok: true, ...payload(state, round, ctx.now, false, playerId) };
  return result;
}

// A warm-up ("say good morning and your name") has nothing to mark: every go counts, nobody is
// scored, and no model is asked. The words are kept only so Uncle Tommy can read a few names out.
function submitWarmup(state, data, ctx, text) {
  const round = state.open;
  const playerId = ctx.playerId;
  if (!text && !data.hadAudio) return done(state, { ack: { ok: false, error: "Record your answer before submitting." } });
  round.responses.push({
    playerId,
    displayName: participantOf(state, playerId).displayName || "Student",
    text: text.slice(0, RESPONSE_MAX),
    at: ctx.now,
    responseAudio: null,
    responseAudioFormat: null,
    analysis: "",
    spokenFeedback: null,
    answerVerdict: null,
    warmup: true,
    isCorrect: null,
    points: 0,
    analysisStatus: "done",
  });
  const result = done(state, { broadcasts: [frame("openanswer_update", state, round, ctx.now)] });
  if (round.phase === "answering" && everyoneAnswered(state, round)) {
    const closed = closeWindow(state, ctx.now, "all");
    result.broadcasts.push(...closed.broadcasts);
    result.clearTimer = closed.clearTimer;
  }
  result.ack = { ok: true, ...payload(state, round, ctx.now, false, playerId) };
  return result;
}

// A practice answer is marked on the spot, so the student and the host hear back at once.
function submitPractice(state, data, ctx, text) {
  const round = state.open;
  const playerId = ctx.playerId;
  // No score (the marking failed, or it does not cover this language): still a go, as long as they recorded.
  if (!text && !data.hadAudio) return done(state, { ack: { ok: false, error: "Record your answer before submitting." } });
  const entry = {
    playerId,
    displayName: participantOf(state, playerId).displayName || "Student",
    text: text.slice(0, RESPONSE_MAX),
    at: ctx.now,
    responseAudio: null,
    responseAudioFormat: null,
    analysis: "",
    spokenFeedback: null,
    answerVerdict: null,
    practiceVerdict: practiceVerdict(data.score),
    // The number only goes back to this student, for their own report (mineOf; room-report.js).
    practiceScore: practiceScore(data.score),
    practiceDetail: practiceDetail(data.detail),
    isCorrect: null,
    points: 0,
    analysisStatus: "done",
  };
  round.responses.push(entry);
  queuePracticeRecord(state, round, entry);
  // The number also goes to the student's own report at the end of the class (room-report.js).
  recordPronunciation(state, playerId, data.score, data.detail);
  const result = done(state, { broadcasts: [frame("openanswer_update", state, round, ctx.now)] });
  if (round.phase === "answering" && everyoneAnswered(state, round)) {
    const closed = closeWindow(state, ctx.now, "all");
    result.broadcasts.push(...closed.broadcasts);
    result.clearTimer = closed.clearTimer;
  }
  result.ack = { ok: true, ...payload(state, round, ctx.now, false, playerId) };
  return result;
}

// "great", "almost" or "tried" from the pronunciation score. Kind on purpose: a score that is low
// or missing is "tried", and a student is never told they were wrong (young and older voices are
// often marked low).
export function practiceScore(score) {
  const value = Number(score);
  if (score == null || !Number.isFinite(value)) return null;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function practiceVerdict(score) {
  const value = Number(score);
  if (score == null || !Number.isFinite(value)) return "tried";
  if (value >= PRACTICE_GREAT) return "great";
  if (value >= PRACTICE_ALMOST) return "almost";
  return "tried";
}

export function applyOpenAnswerJob(state, job, outcome, now) {
  if (job.kind === "open-topic") return topicSpoken(state, job, outcome, now);
  if (job.kind === "open-analyze") return analyzed(state, job, outcome, now);
  return done(state);
}

function topicSpoken(state, job, outcome, now) {
  const round = state.open;
  if (!round || round.roundId !== job.roundId) return done(state, { ack: { ok: false, error: "Everyone Answers round changed." } });
  return done(state, {
    ack: {
      ok: true,
      ...payload(state, round, now, true),
      topicAudio: outcome?.audioId ? audioRef(outcome.audioId) : null,
      topicAudioFormat: outcome?.audioId ? outcome.format || "mp3" : null,
    },
  });
}

function analyzed(state, job, outcome, now) {
  // An unscored round (practice, autoclass) has no exercise id here, so it earns nothing.
  const scored = state.session.openAnswerExerciseId != null && String(state.session.openAnswerExerciseId) === String(job.exerciseId);
  const points = outcome?.ok && scored ? openAnswerPoints(outcome.answerVerdict) : 0;
  // The host may have moved to the next question while the model worked; the
  // points still count for the exercise even though the round is gone.
  if (points) {
    awardOpenAnswer(state, job.playerId, job.studentName, points);
  }
  const round = state.open;
  if (!round || round.roundId !== job.roundId) return done(state);
  const entry = responseOf(round, job.playerId);
  if (!entry || entry.at !== job.at || entry.analysisStatus !== "pending") return done(state);
  if (outcome?.ok) {
    entry.analysis = outcome.analysis;
    entry.spokenFeedback = outcome.spokenFeedback;
    entry.answerVerdict = outcome.answerVerdict || null;
    entry.isCorrect = outcome.isCorrect === true;
    entry.points = points;
    entry.analysisStatus = "done";
  } else {
    entry.analysis = outcome?.error || "Analysis failed.";
    entry.analysisStatus = "error";
  }
  return done(state, {
    broadcasts: [
      frame("openanswer_update", state, round, now),
      { event: "openanswer_result", toPlayer: job.playerId, data: payload(state, round, now, false, job.playerId) },
    ],
  });
}

// Back from a host disconnect: the answer clock was replaced by the grace
// timer, so it is rebuilt from the stored deadline.
export function openAnswerTimer(state, now) {
  const round = state?.open;
  if (!round || round.phase !== "answering") return null;
  return { kind: "open", at: Math.max(round.endsAt, now + 250) };
}

function accepting(round, now) {
  if (round.phase === "answering") return true;
  return round.phase === "done" && round.closeReason === "timeout" && now <= round.endsAt + LATE_GRACE_MS;
}

function participantOf(state, playerId) {
  return (state.session.participants || []).find((item) => item.userId === playerId) || null;
}

function responseOf(round, playerId) {
  return (round.responses || []).find((item) => item.playerId === playerId) || null;
}

function onlineParticipants(state) {
  return (state.session.participants || []).filter((item) => item.online !== false);
}

function everyoneAnswered(state, round) {
  if (round.target) return Boolean(responseOf(round, round.target.playerId));
  const online = onlineParticipants(state);
  return online.length > 0 && online.every((item) => responseOf(round, item.userId));
}

function speakLang(state) {
  return (
    languageOf(state.session.exercise?.speakLangCode) ||
    languageOf(state.session.courseLangCode) ||
    (state.session.variant === "hk-elderly" ? "yue" : "en")
  );
}

// What one student may see of their own answer: no audio references.
function mineOf(round, playerId) {
  const entry = playerId ? responseOf(round, playerId) : null;
  if (!entry) return null;
  return {
    text: entry.text,
    at: entry.at,
    analysis: entry.analysis,
    spokenFeedback: entry.spokenFeedback,
    answerVerdict: entry.answerVerdict,
    isCorrect: entry.isCorrect,
    points: entry.points,
    analysisStatus: entry.analysisStatus,
    hasResponseAudio: Boolean(entry.responseAudio),
    practiceVerdict: entry.practiceVerdict || null,
    practiceScore: entry.practiceScore ?? null,
    practiceDetail: entry.practiceDetail ?? null,
    warmup: entry.warmup === true,
  };
}

// The host sees every answer and the answer key; a student gets counts, plus
// their own answer when `viewerId` is given.
function payload(state, round, now, forHost, viewerId = null) {
  const remaining = round.phase === "answering" ? Math.max(0, round.endsAt - now) : 0;
  const body = {
    roundId: round.roundId,
    phase: round.phase,
    topic: round.topic || "",
    image: round.image || "",
    questionIndex: round.questionIndex,
    totalQuestions: round.totalQuestions,
    hasNextQuestion: round.questionIndex + 1 < round.totalQuestions,
    answerSeconds: round.answerSeconds,
    openedAt: round.openedAt || 0,
    endsAt: round.endsAt || 0,
    serverNow: now,
    secondsRemaining: Math.ceil(remaining / 1000),
    closeReason: round.closeReason || "",
    submittedCount: round.responses.length,
    practice: !!round.practice,
    target: round.target ? { playerId: round.target.playerId, displayName: round.target.displayName } : null,
    totalStudents: round.target ? 1 : Math.max(onlineParticipants(state).length, round.responses.length),
  };
  if (forHost) {
    return {
      ...body,
      correctAnswer: round.correctAnswer || "",
      responses: round.responses.map((entry) => ({ ...entry })),
    };
  }
  const mine = mineOf(round, viewerId);
  return mine ? { ...body, mine } : body;
}

function frame(event, state, round, now) {
  return { event, data: payload(state, round, now, false), hostData: payload(state, round, now, true) };
}
