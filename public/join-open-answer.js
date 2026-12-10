/**
 * Student side of "Everyone Answers": every student records a spoken answer
 * while the window is open, then sees their own feedback. Unlike Buzz In
 * there is no buzzing and no turn; the room only sends a student their own
 * answer (see worker/room-open-answer.js).
 */
let openAnswerRoundId = null;
let openAnswerState = null;
let openAnswerMine = null;
let openAnswerRecorder = null;
let openAnswerRecordStartedAt = 0;
let openAnswerRecordTimeout = null;
let openAnswerSubmitting = false;
let openAnswerTicker = null;
let openAnswerRecordTicker = null;
let openAnswerRecordEndsAt = 0;
const OPEN_ANSWER_MAX_RECORD_MS = 30000;
const OPEN_ANSWER_MIN_RECORD_MS = 600;
const OPEN_ANSWER_SUBMIT_WAIT_MS = 60000;

function openAnswerEl(id) {
  return $(`#room-openanswer-${id}`);
}

function openAnswerRemainingMs() {
  if (!openAnswerState || openAnswerState.phase !== "answering") return 0;
  return Math.max(0, serverTimeToLocal(openAnswerState.endsAt) - Date.now());
}

function openAnswerBusy() {
  return openAnswerSubmitting || Boolean(openAnswerRecorder?.isRecording());
}

function formatOpenAnswerRecordTime(ms) {
  return `00 : ${String(Math.max(0, Math.ceil(ms / 1000))).padStart(2, "0")} s`;
}

let openAnswerMeterTimer = null;

function stopOpenAnswerRecordTicker() {
  if (openAnswerRecordTicker) clearInterval(openAnswerRecordTicker);
  openAnswerRecordTicker = null;
  if (openAnswerMeterTimer) clearInterval(openAnswerMeterTimer);
  openAnswerMeterTimer = null;
  openAnswerEl("recording-panel")
    ?.querySelectorAll(".openanswer-waveform span")
    .forEach((bar) => {
      bar.style.animation = "";
      bar.style.transform = "";
    });
}

// The waveform follows the real voice, so a student can see the phone is hearing them; if nothing
// is heard for three seconds, a kind line says to speak up or move closer.
function startOpenAnswerMeter(recorder) {
  const bars = [...(openAnswerEl("recording-panel")?.querySelectorAll(".openanswer-waveform span") || [])];
  if (!bars.length || typeof recorder?.level !== "function") return;
  bars.forEach((bar) => {
    bar.style.animation = "none";
  });
  const startedAt = Date.now();
  let heard = false;
  let warned = false;
  openAnswerMeterTimer = setInterval(() => {
    const level = recorder.level();
    if (level > 0.012) heard = true;
    const height = Math.min(1, 0.12 + level * 9);
    bars.forEach((bar, index) => {
      const wobble = 0.65 + 0.35 * Math.sin(Date.now() / 90 + index * 1.7);
      bar.style.transform = `scaleY(${Math.max(0.12, height * wobble).toFixed(2)})`;
    });
    if (!heard && !warned && Date.now() - startedAt > 3000) {
      warned = true;
      setOpenAnswerRecordStatus(uiT("openAnswer.noSound"));
    }
  }, 90);
}

function cancelOpenAnswerRecording() {
  if (openAnswerRecordTimeout) clearTimeout(openAnswerRecordTimeout);
  openAnswerRecordTimeout = null;
  stopOpenAnswerRecordTicker();
  openAnswerRecordStartedAt = 0;
  openAnswerRecordEndsAt = 0;
  if (openAnswerRecorder?.cancel) openAnswerRecorder.cancel();
  openAnswerRecorder = null;
}

function setOpenAnswerRecordStatus(message) {
  const el = openAnswerEl("record-status");
  if (!el) return;
  el.hidden = !message;
  el.textContent = message || "";
}

// After "stop" the recording is sent and turned into text, which takes a few seconds. Instead of one grey line the
// student sees the steps going by, so the phone never looks stuck; the steps are only a guess at the wait (the room
// answers when it is done), and after a while it asks them kindly to keep the screen open.
let openAnswerProcTimers = [];
function setOpenAnswerProcStage(box, stage) {
  box.querySelectorAll("li").forEach((li) => {
    const n = Number(li.dataset.step);
    li.classList.toggle("is-done", n < stage);
    li.classList.toggle("is-now", n === stage);
  });
}
function showOpenAnswerProcessing() {
  hideOpenAnswerProcessing();
  let box = openAnswerEl("processing");
  if (!box) {
    box = document.createElement("div");
    box.id = "room-openanswer-processing";
    box.className = "openanswer-processing";
    box.setAttribute("aria-live", "polite");
    box.innerHTML =
      '<ol class="oa-proc-steps">' +
      ["procSend", "procListen", "procSoon"].map((key, i) => `<li data-step="${i + 1}"><span class="oa-proc-mark" aria-hidden="true"></span><span>${uiT(`openAnswer.${key}`)}</span></li>`).join("") +
      '</ol><p class="oa-proc-slow" hidden></p>';
    openAnswerEl("record-status")?.after(box);
  }
  box.querySelector(".oa-proc-slow").textContent = uiT("openAnswer.procSlow");
  box.querySelector(".oa-proc-slow").hidden = true;
  box.hidden = false;
  $("#screen-room-openanswer")?.classList.add("is-processing");
  setOpenAnswerProcStage(box, 1);
  openAnswerProcTimers = [
    setTimeout(() => setOpenAnswerProcStage(box, 2), 1500),
    setTimeout(() => setOpenAnswerProcStage(box, 3), 6000),
    setTimeout(() => (box.querySelector(".oa-proc-slow").hidden = false), 9000),
  ];
}
function hideOpenAnswerProcessing() {
  openAnswerProcTimers.forEach(clearTimeout);
  openAnswerProcTimers = [];
  const box = openAnswerEl("processing");
  if (box) box.hidden = true;
  $("#screen-room-openanswer")?.classList.remove("is-processing");
}

function setOpenAnswerRecordingMode(active) {
  openAnswerEl("recording-panel")?.toggleAttribute("hidden", !active);
  $("#screen-room-openanswer")?.classList.toggle("is-recording", !!active);
  const btn = openAnswerEl("record-btn");
  if (btn) {
    btn.textContent = uiT(active ? "buzzin.stop" : "buzzin.record");
    btn.classList.toggle("is-recording", !!active);
  }
}

function resetStudentOpenAnswerUi() {
  cancelOpenAnswerRecording();
  hideOpenAnswerProcessing();
  openAnswerSubmitting = false;
  openAnswerMine = null;
  openAnswerState = null;
  openAnswerRoundId = null;
  setOpenAnswerRecordingMode(false);
  setOpenAnswerRecordStatus("");
  const topic = openAnswerEl("topic");
  if (topic) topic.textContent = "";
  renderStudentOpenAnswer();
}

// The marking model sends three lines like "✅ Correctness (70): Mostly right".
// They are shown as labelled scores; text that does not fit the pattern is
// shown as it came.
const OPEN_ANSWER_SCORE_LABELS = {
  correctness: "openAnswer.scoreCorrectness",
  completeness: "openAnswer.scoreCompleteness",
  fluency: "openAnswer.scoreFluency",
};

function parseOpenAnswerScores(analysis) {
  const rows = [];
  for (const line of String(analysis || "").split("\n")) {
    const match = line.match(/([A-Za-z]+)\s*[(（]\s*(\d{1,3})\s*[)）]\s*[:：]\s*(.*)$/);
    if (!match || !OPEN_ANSWER_SCORE_LABELS[match[1].toLowerCase()]) continue;
    const note = match[3].trim();
    // "Fluency (0): Not assessed" means no score, not a score of zero.
    const unscored = Number(match[2]) === 0 && /not assessed|未能評估|未能评估/i.test(note);
    rows.push({
      metric: match[1].toLowerCase(),
      key: OPEN_ANSWER_SCORE_LABELS[match[1].toLowerCase()],
      score: unscored ? null : Math.min(100, Number(match[2])),
      note,
    });
  }
  return rows;
}

function renderOpenAnswerScores(list, rows) {
  list.replaceChildren(
    ...rows.map((row) => {
      const item = document.createElement("li");
      item.className = "openanswer-score";
      item.dataset.metric = row.metric;
      const label = document.createElement("span");
      label.className = "openanswer-score-label";
      label.textContent = uiT(row.key);
      const value = document.createElement("span");
      value.className = "openanswer-score-value";
      value.textContent = row.score == null ? "—" : String(row.score);
      item.append(label, value);
      if (row.score != null) {
        const bar = document.createElement("span");
        bar.className = "openanswer-score-bar";
        bar.setAttribute("role", "img");
        bar.setAttribute("aria-label", `${uiT(row.key)} ${row.score}/100`);
        const fill = document.createElement("span");
        fill.style.width = `${row.score}%`;
        bar.append(fill);
        item.append(bar);
      }
      if (row.note) {
        const note = document.createElement("span");
        note.className = "openanswer-score-note";
        note.textContent = row.note;
        item.append(note);
      }
      return item;
    })
  );
}

function showStudentOpenAnswerResult(mine) {
  const box = openAnswerEl("result");
  if (!box) return;
  const done = mine && mine.analysisStatus !== "pending";
  box.hidden = !mine;
  box.closest(".openanswer-card")?.classList.toggle("has-result", Boolean(mine));
  if (!mine) return;
  box.classList.toggle("is-practice", Boolean(mine.practiceVerdict || mine.warmup));
  if (mine.warmup) {
    showStudentWarmupResult(box);
    return;
  }
  if (mine.practiceVerdict) {
    showStudentPracticeResult(box, mine.practiceVerdict);
    return;
  }
  box.dataset.verdict = done ? mine.answerVerdict || (mine.analysisStatus === "error" ? "error" : "none") : "pending";
  const verdictKey = {
    correct: "openAnswer.verdictCorrect",
    partial: "openAnswer.verdictPartial",
    incorrect: "openAnswer.verdictIncorrect",
  }[mine.answerVerdict];
  openAnswerEl("verdict").textContent = !done
    ? uiT("openAnswer.checking")
    : mine.analysisStatus === "error"
      ? uiT("openAnswer.checkFailed")
      : verdictKey
        ? uiT(verdictKey)
        : uiT("openAnswer.submitted");
  const points = openAnswerEl("points");
  points.hidden = !(done && mine.points > 0);
  points.textContent = uiT("openAnswer.points", { n: mine.points || 0 });
  openAnswerEl("said").textContent = mine.text || "";
  const feedback = openAnswerEl("feedback");
  feedback.hidden = !(done && mine.spokenFeedback);
  feedback.textContent = mine.spokenFeedback || "";

  const marked = done && mine.analysisStatus === "done" && mine.analysis;
  const rows = marked ? parseOpenAnswerScores(mine.analysis) : [];
  const scores = openAnswerEl("scores");
  scores.hidden = !rows.length;
  if (rows.length) renderOpenAnswerScores(scores, rows);
  else scores.replaceChildren();
  const analysis = openAnswerEl("analysis");
  analysis.hidden = !(marked && !rows.length);
  analysis.textContent = marked && !rows.length ? mine.analysis : "";
}

// "Say it with me" practice (autoclass): only a kind word, never a score, and not what the
// transcription heard, since it often mishears young voices (worker/room-open-answer.js).
const PRACTICE_STYLE = { great: "correct", almost: "partial", tried: "none" };

// A warm-up has no marks at all: just a thank you.
function showStudentWarmupResult(box) {
  box.dataset.verdict = "correct";
  openAnswerEl("verdict").textContent = uiT("openAnswer.warmupThanks");
  const feedback = openAnswerEl("feedback");
  feedback.hidden = false;
  feedback.textContent = uiT("openAnswer.warmupNote");
  openAnswerEl("points").hidden = true;
  openAnswerEl("said").textContent = "";
  openAnswerEl("scores").hidden = true;
  openAnswerEl("scores").replaceChildren();
  openAnswerEl("analysis").hidden = true;
}

function showStudentPracticeResult(box, verdict) {
  const key = PRACTICE_STYLE[verdict] ? verdict : "tried";
  box.dataset.verdict = PRACTICE_STYLE[key];
  const cap = key[0].toUpperCase() + key.slice(1);
  openAnswerEl("verdict").textContent = uiT(`openAnswer.practice${cap}`);
  const feedback = openAnswerEl("feedback");
  feedback.hidden = false;
  feedback.textContent = uiT(`openAnswer.practice${cap}Note`);
  openAnswerEl("points").hidden = true;
  openAnswerEl("said").textContent = "";
  openAnswerEl("scores").hidden = true;
  openAnswerEl("scores").replaceChildren();
  openAnswerEl("analysis").hidden = true;
}

function renderStudentOpenAnswer() {
  const state = openAnswerState;
  const status = openAnswerEl("status");
  if (!status) return;
  const phase = state?.phase || "ready";
  const answering = phase === "answering";
  const mine = openAnswerMine;
  const timerWrap = openAnswerEl("timer-wrap");
  const area = openAnswerEl("record-area");
  const btn = openAnswerEl("record-btn");

  const topic = openAnswerEl("topic");
  if (topic && state?.topic != null && topic.textContent !== state.topic) topic.textContent = state.topic;
  const progress = openAnswerEl("progress");
  if (progress) {
    progress.hidden = !state || !(state.totalQuestions > 1);
    if (state) progress.textContent = uiT("openAnswer.questionOf", { n: state.questionIndex + 1, total: state.totalQuestions });
  }
  const image = openAnswerEl("image");
  if (image) {
    const src = state?.image && typeof resolvedMediaUrl === "function" ? resolvedMediaUrl(state.image) : state?.image || "";
    image.hidden = !src;
    if (src && image.getAttribute("src") !== src) image.setAttribute("src", src);
  }

  // A role-play turn: the room named one student, and only their phone records (worker/room-open-answer.js).
  const target = state?.target || null;
  const myId = typeof roomParticipant !== "undefined" ? roomParticipant?.userId : "";
  const notMyTurn = Boolean(target) && String(target.playerId) !== String(myId);
  const myTurn = Boolean(target) && !notMyTurn;

  timerWrap.hidden = !answering || notMyTurn;
  area.hidden = (!(answering && !mine) || notMyTurn) && !openAnswerBusy();
  if (btn) btn.disabled = openAnswerSubmitting || !answering || notMyTurn || openAnswerRemainingMs() <= 0;

  if (openAnswerBusy()) {
    // The record and submit handlers own the status line while they run.
  } else if (mine) {
    status.textContent = answering && state.totalStudents
      ? uiT("openAnswer.waitingOthers", { n: state.submittedCount, total: state.totalStudents })
      : phase === "done"
        ? uiT("openAnswer.waitNext")
        : uiT("openAnswer.submitted");
  } else if (notMyTurn) {
    status.textContent = uiT("openAnswer.listenTo", { name: target.displayName || "" });
  } else if (phase === "ready") {
    status.textContent = uiT(myTurn ? "openAnswer.yourTurnReady" : "openAnswer.waitTeacher");
  } else if (answering) {
    status.textContent = uiT(myTurn ? "openAnswer.yourTurnNow" : "openAnswer.answerNow");
  } else {
    status.textContent = uiT("openAnswer.noAnswer");
  }
  showStudentOpenAnswerResult(mine);
  updateStudentOpenAnswerTimer();
}

function updateStudentOpenAnswerTimer() {
  const timer = openAnswerEl("timer");
  if (!timer) return;
  const remaining = openAnswerRemainingMs();
  timer.textContent = String(Math.ceil(remaining / 1000));
  openAnswerEl("timer-wrap")?.classList.toggle("is-urgent", remaining > 0 && remaining <= 5000);
  if (remaining <= 0 && openAnswerState?.phase === "answering") {
    const btn = openAnswerEl("record-btn");
    if (btn && !openAnswerBusy()) btn.disabled = true;
  }
}

function startOpenAnswerTicker() {
  if (openAnswerTicker) return;
  openAnswerTicker = setInterval(updateStudentOpenAnswerTimer, 250);
}

function applyStudentOpenAnswerPayload(payload) {
  if (!payload || payload.roundId == null) return;
  if (openAnswerRoundId !== payload.roundId) {
    // A new question: whatever was recorded for the last one is gone.
    if (openAnswerRoundId != null) cancelOpenAnswerRecording();
    openAnswerSubmitting = false;
    setOpenAnswerRecordingMode(false);
    setOpenAnswerRecordStatus("");
    openAnswerRoundId = payload.roundId;
    openAnswerMine = null;
  }
  noteServerClock(payload.serverNow);
  openAnswerState = { ...(openAnswerState || {}), ...payload };
  delete openAnswerState.mine;
  if (payload.mine) openAnswerMine = payload.mine;
  renderStudentOpenAnswer();
}

async function startOpenAnswerRecording() {
  cancelOpenAnswerRecording();
  setOpenAnswerRecordStatus("");
  openAnswerRecorder = createBuzzinPcmRecorder();
  await openAnswerRecorder.start();
  openAnswerRecordStartedAt = Date.now();
  // Stop when the window closes, or after 30 seconds, whichever comes first.
  const limit = Math.max(OPEN_ANSWER_MIN_RECORD_MS, Math.min(OPEN_ANSWER_MAX_RECORD_MS, openAnswerRemainingMs()));
  openAnswerRecordEndsAt = Date.now() + limit;
  const timeEl = openAnswerEl("recording-time");
  const tick = () => {
    if (timeEl) timeEl.textContent = formatOpenAnswerRecordTime(openAnswerRecordEndsAt - Date.now());
  };
  tick();
  openAnswerRecordTicker = setInterval(tick, 250);
  setOpenAnswerRecordingMode(true);
  startOpenAnswerMeter(openAnswerRecorder);
  openAnswerRecordTimeout = setTimeout(() => {
    openAnswerRecordTimeout = null;
    if (openAnswerRecorder?.isRecording()) void finishOpenAnswerRecording({ timedOut: true });
  }, limit);
  setOpenAnswerRecordingMode(true);
  openAnswerEl("status").textContent = uiT("buzzin.recordingTitle");
}

async function finishOpenAnswerRecording({ timedOut = false } = {}) {
  if (openAnswerSubmitting) return;
  const recorder = openAnswerRecorder;
  const btn = openAnswerEl("record-btn");
  const status = openAnswerEl("status");
  const say = (message) => {
    setOpenAnswerRecordStatus(message);
    if (status) status.textContent = message;
  };
  if (openAnswerRecordTimeout) clearTimeout(openAnswerRecordTimeout);
  openAnswerRecordTimeout = null;
  stopOpenAnswerRecordTicker();
  setOpenAnswerRecordingMode(false);

  if (!recorder?.isRecording()) {
    say(uiT("buzzin.noAudio"));
    return;
  }
  if (Date.now() - openAnswerRecordStartedAt < OPEN_ANSWER_MIN_RECORD_MS) {
    cancelOpenAnswerRecording();
    say(uiT("buzzin.holdLonger"));
    return;
  }

  openAnswerSubmitting = true;
  if (btn) btn.disabled = true;
  say(timedOut ? uiT("buzzin.timeLimitSubmit") : uiT("buzzin.submitting"));
  showOpenAnswerProcessing();
  const fail = (message) => {
    openAnswerSubmitting = false;
    hideOpenAnswerProcessing();
    // The answer can be sent again until the window shuts.
    renderStudentOpenAnswer();
    say(message || uiT("buzzin.submitError"));
  };

  try {
    const wavBlob = await recorder.stop();
    // Tell the big screen this recording is on its way (the words reach it only after they are written down).
    try {
      getRoomSessionSocket()?.emit("openanswer_sending", {});
    } catch {}
    openAnswerRecorder = null;
    openAnswerRecordStartedAt = 0;
    openAnswerRecordEndsAt = 0;
    setOpenAnswerRecordStatus(uiT("buzzin.uploading"));
    const audioBase64 = await blobToWavBase64(wavBlob);
    const socket = getRoomSessionSocket();
    if (!socket?.connected) {
      fail(uiT("buzzin.submitError"));
      return;
    }
    let settled = false;
    const watchdog = setTimeout(() => {
      if (settled) return;
      settled = true;
      fail(uiT("buzzin.submitError"));
    }, OPEN_ANSWER_SUBMIT_WAIT_MS);
    socket.emit("submit_openanswer_response", { audioBase64, format: "wav" }, (res) => {
      if (settled) return;
      settled = true;
      clearTimeout(watchdog);
      if (!res?.ok) {
        fail(res?.error || uiT("buzzin.submitError"));
        return;
      }
      openAnswerSubmitting = false;
      hideOpenAnswerProcessing();
      setOpenAnswerRecordStatus("");
      applyStudentOpenAnswerPayload(res);
    });
  } catch (err) {
    openAnswerRecorder = null;
    openAnswerRecordStartedAt = 0;
    fail(err?.message || uiT("buzzin.submitError"));
  }
}

function requestStudentOpenAnswerState(roomId) {
  if (!roomId) return;
  getRoomSessionSocket().emit("get_openanswer_state", { roomId }, (res) => {
    if (res?.ok && res.active) applyStudentOpenAnswerPayload(res);
  });
}

function ensureStudentOpenAnswerSocket() {
  const socket = getRoomSessionSocket();
  if (socket.__openAnswerBound) return socket;
  socket.__openAnswerBound = true;

  socket.on("openanswer_round_started", (payload) => {
    resetStudentOpenAnswerUi();
    openStudentOpenAnswerScreen();
    applyStudentOpenAnswerPayload(payload);
  });
  for (const event of ["openanswer_opened", "openanswer_update", "openanswer_closed", "openanswer_result"]) {
    socket.on(event, applyStudentOpenAnswerPayload);
  }
  // After a dropped connection the room may have moved on.
  socket.on("connect", () => {
    if ($("#screen-room-openanswer")?.classList.contains("active")) {
      requestStudentOpenAnswerState(roomParticipant?.roomId);
    }
  });

  openAnswerEl("record-btn")?.addEventListener("click", async () => {
    const btn = openAnswerEl("record-btn");
    if (!btn || btn.disabled) return;
    if (openAnswerRecorder?.isRecording()) {
      await finishOpenAnswerRecording();
      return;
    }
    try {
      btn.disabled = true;
      await startOpenAnswerRecording();
      btn.disabled = false;
    } catch (err) {
      btn.disabled = false;
      const message = err?.message || uiT("buzzin.micError");
      setOpenAnswerRecordStatus(message);
      openAnswerEl("status").textContent = message;
    }
  });
  startOpenAnswerTicker();
  return socket;
}

function openStudentOpenAnswerScreen() {
  leaveStudentLiveQuizUi();
  revealStudentScreen("room-openanswer");
}

function showStudentOpenAnswerExercise(exercisePayload) {
  stopRoomStatusPoll();
  stopRoomQuizJoinRetry();
  leaveStudentLiveQuizUi();
  const exercise = exerciseFromSessionRecord(exercisePayload);
  resetStudentOpenAnswerUi();
  const topic = openAnswerEl("topic");
  if (topic) topic.textContent = collectBuzzinQuestions(exercise)[0] || exercise?.title || "";
  revealStudentScreen("room-openanswer");
  const socket = ensureStudentOpenAnswerSocket();
  const roomId = roomParticipant?.roomId;
  if (socket.connected) requestStudentOpenAnswerState(roomId);
  else if (roomId) {
    socket.once("connect", () => requestStudentOpenAnswerState(roomId));
    socket.connect(roomId);
  }
}
