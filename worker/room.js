import { DurableObject } from "cloudflare:workers";
import { applyRoomEvent, applyRoomJob, applyRoomTimer, askIsLateAnswer, buzzSubmitCheck, markSocketClosed, openAnswerSubmitCheck, tutorAskCheck } from "./room-events.js";
import { parseRoleplayReply, roleplayPrompt } from "./room-roleplay.js";
import { parseTutorReply, tutorDropped, tutorJobFor, tutorLanguage, tutorPrompt, tutorQuestionLine } from "./room-tutor.js";
import { clearRoomGroup, hostCheck, joinCheck, roomGroupCode, setRoomGroup } from "./room-group.js";
import { TUTOR_AUDIO_PREFIX } from "./group.js";
import { highlightsPrompt, parseHighlights } from "./room-highlights.js";
import { parsePollSummary, pollSummaryPrompt } from "./room-poll.js";
import { completeText, evaluatePronunciationDetail, speak, speakAsTommy, speakLangCode, speechReady, textModelReady, transcribe } from "./ai.js";
import { withSettings } from "./app-settings.js";
import { buzzFeedbackPrompt, parseBuzzFeedback } from "./buzz-feedback.js";
import { semesterLeaderboard } from "./d1-api.js";
import { speakQuestion } from "./question-tts.js";
import { createRoomState, emptyRoomState, syncRoomRoster } from "./room-state.js";
import { resolveAudioRefs } from "./room-core.js";
import { queueOpenScores } from "./room-scores.js";
import { saveAnswers } from "./answer-store.js";
import { savePractice } from "./practice-store.js";
import { saveScoreBatch } from "./score-store.js";
import { recordBatchRewards, rewardsShown, sendPendingGrants } from "./reward-grants.js";
import { reportTicketFrames } from "./report-whatsapp.js";
import { reportFrames, summaryFrames } from "./room-report.js";
import { logClassActivity, logRuntime, noteHost, roomEventUsage } from "./lango-log.js";
import { activityEntries, liveRoom, presenceOf } from "./class-activity.js";
import { readLesson } from "./autoclass-lessons.js";
import { isLessonId } from "../lib/autoclass-script.mjs";
import { endPlay, takeAi } from "./family-usage.js";
import { publicRoomRefusal } from "./public-autoclass-room.js";
import { removeRoom } from "./room-index.js";

async function lessonVoiceOptions(env, job, language = job.language) {
  const lessonId = job.lesson?.id;
  if (!isLessonId(lessonId)) return { language };
  const lesson = await readLesson(env, lessonId);
  const voice = lesson?.takenDown ? null : lesson?.script?.voice;
  if (!voice?.inworldVoiceId || speakLangCode(language) === "yue") return { language };
  return { language, voice: voice.inworldVoiceId, reasoningContext: voice.reasoningContext, speakingRate: voice.speakingRate };
}

const SCORE_RETRY_MS = 60 * 1000;
// A batch whose wallet rewards cannot be worked out (the 3.0 rates cannot be read) is tried this
// many times, a minute apart, then dropped with an error log, so a closed room does not wait for ever.
const REWARD_MAX_ATTEMPTS = 10;
// A SQLite row in a Durable Object holds at most 2 MB; longer recordings are
// marked but not kept for replay.
const AUDIO_MAX_CHARS = 1_900_000;

export class RoomDurableObject extends DurableObject {
  // Last saved presence (class-activity.js); undefined until first read.
  #presence = undefined;

  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS room (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          body TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )
      `);
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS audio (
          id TEXT PRIMARY KEY,
          body TEXT NOT NULL
        )
      `);
    });
  }

  open(input) {
    const state = createRoomState(input);
    const unsaved = this.#read()?.pendingScores;
    if (unsaved?.length) state.pendingScores = unsaved;
    const unsavedAnswers = this.#read()?.pendingAnswers;
    if (unsavedAnswers?.length) state.pendingAnswers = unsavedAnswers;
    const unsavedPractice = this.#read()?.pendingPractice;
    if (unsavedPractice?.length) state.pendingPractice = unsavedPractice;
    this.ctx.storage.sql.exec("DELETE FROM audio");
    this.#write(state);
    return summarize(state);
  }

  // A no-login room for one lesson (public-autoclass-room.js): no teacher or class, the phones in the lesson's
  // language, and a host key the big screen must show to run it.
  openPublic({ roomId, hostKey, lessonId, playId, title, uiLocale }) {
    const state = createRoomState({ roomId, teacherId: "", classItem: { name: title }, uiLocale });
    state.publicRoom = { hostKey: String(hostKey), lessonId: String(lessonId), playId };
    this.ctx.storage.sql.exec("DELETE FROM audio");
    this.#write(state);
    return summarize(state);
  }

  // What a public room plays now and how many are in it, for the big screen that opened it. playId: its row in
  // family_plays (family-usage.js).
  publicPlay(hostKey) {
    const state = this.#read();
    if (!state?.publicRoom || state.closed || state.publicRoom.hostKey !== String(hostKey)) return { ok: false };
    return { ok: true, playId: state.publicRoom.playId, players: state.session?.participants?.length || 0 };
  }

  // That screen plays another lesson in the same room.
  async nextPublic({ hostKey, lessonId, playId }) {
    const before = this.publicPlay(hostKey);
    if (!before.ok) return before;
    await this.#endPlay(before);
    const state = this.#read();
    if (!state?.publicRoom || state.closed) return { ok: false };
    state.publicRoom = { ...state.publicRoom, lessonId: String(lessonId), playId };
    this.#write(state);
    return { ok: true };
  }

  // And it ends the room.
  async closePublic(hostKey) {
    const play = this.publicPlay(hostKey);
    if (!play.ok) return play;
    await this.#endPlay(play);
    return this.close("Session ended");
  }

  // Nobody ended it: the hourly clean-up does, so no recording stays behind (family-usage.js).
  async expirePublic() {
    const state = this.#read();
    if (!state?.publicRoom) return { ok: true };
    return this.close("Session ended");
  }

  async #endPlay({ playId, players }) {
    await endPlay(this.env, playId, { players }).catch((error) => logRuntime(this.env, this.ctx, "family_usage_failed", error));
  }

  // A public room's use of the AI has limits (family-usage.js); a teacher's class has none here.
  async #mayUseAi(kind) {
    const pub = this.#read()?.publicRoom;
    return !pub || takeAi(this.env, pub.playId, kind);
  }

  syncRoster(classItem) {
    const state = this.#read();
    if (!state?.session) return { ok: false };
    const next = syncRoomRoster(state, classItem);
    this.#write(next);
    return { ok: true, studentCount: next.session.studentList.length };
  }

  // The group this room is linked to (worker/group.js) asks for a waiting question's answer to be made.
  // The answer is made inside this call, which is how the group knows the room could do it.
  async startTutorAnswer(askId) {
    const state = this.#read();
    if (!state?.session || state.closed) return { ok: false };
    const job = tutorJobFor(state, askId);
    if (!job) return { ok: false };
    await this.#deliver({ jobs: [job] }, {});
    return { ok: true };
  }

  // A question waited for its turn too long: the host's hand comes down and the student may ask again.
  async groupNotChosen(askId) {
    const state = this.#read();
    if (!state?.session || state.closed) return { ok: false };
    const result = tutorDropped(state, askId, Date.now());
    if (result.state) this.#write(result.state);
    await this.#deliver(result, {});
    return { ok: true };
  }

  // The places playing in step (worker/group-sync.js): the group's news, for this room's big screen.
  async groupSync(data) {
    this.#broadcast([{ event: "group_sync", hostOnly: true, data }]);
  }

  // Scores earned before the session ended go to D1 first, then the phones are told it ended. If
  // D1 refuses them, the room stays as a closed shell and its alarm retries the save.
  async close(reason = "Session ended") {
    const state = this.#read();
    if (state?.session && !state.closed) {
      await this.#leaveGroup(state);
      queueOpenScores(state, Date.now());
      state.game = null;
      state.buzz = null;
      state.open = null;
      delete state.timer;
      state.session.status = "ended";
      state.closed = true;
      this.#write(state);
      // Scores first, so the phones hear about the last exercise's corn before the class ends.
      await this.#flushScores();
      // Each phone gets its own class report (and, in a demo-page class, its ticket to have it sent by
      // WhatsApp: report-whatsapp.js) just before it hears the class ended.
      const tickets = await reportTicketFrames(this.env, state).catch(() => []);
      this.#broadcast([...summaryFrames(state), ...reportFrames(state), ...tickets, { event: "session_ended", data: { reason } }]);
    }
    return { ok: true, scoresPending: await this.#finishClose() };
  }

  read() {
    return summarize(this.#read());
  }

  // This room in log.lango.ai's live classes view; null once it has ended.
  live() {
    return liveRoom(this.#read());
  }

  async fetch(request) {
    noteHost(new URL(request.url).hostname);
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("Expected websocket", { status: 426 });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id: crypto.randomUUID(), role: null, playerId: null });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    let incoming;
    try {
      const text = typeof message === "string" ? message : new TextDecoder().decode(message);
      incoming = JSON.parse(text);
    } catch {
      return;
    }
    if (incoming?.t !== "emit" || !incoming.event) return;
    const attachment = ws.deserializeAttachment() || {};
    let state = this.#read();
    if (state?.closed) {
      send(ws, { t: "ack", id: incoming.id, data: { ok: false, error: "This class session has ended." } });
      return;
    }
    const refused = publicRoomRefusal(state, incoming);
    if (refused) {
      send(ws, { t: "ack", id: incoming.id, data: refused });
      return;
    }
    const ctx = () => ({
      socketId: attachment.id || crypto.randomUUID(),
      role: attachment.role || null,
      playerId: attachment.playerId || null,
      now: Date.now(),
      pick: (count) => (count > 0 ? crypto.getRandomValues(new Uint32Array(1))[0] % count : 0),
      caps: this.#caps(state),
    });

    if (["join_group", "leave_group", "group_pull", "group_sync"].includes(incoming.event)) {
      await this.#groupEvent(ws, incoming, ctx());
      return;
    }

    // A question started after the answer window opened is the student's answer (room-open-answer.js
    // askIsLateAnswer): their phone had not yet turned the round button from Ask into Record.
    const askAsAnswer = incoming.event === "ask_question" && askIsLateAnswer(state, incoming.data, ctx());
    if (askAsAnswer) incoming = { ...incoming, event: "submit_openanswer_response" };

    if (["submit_buzzin_response", "submit_openanswer_response", "ask_question"].includes(incoming.event)) {
      const checks = { submit_buzzin_response: buzzSubmitCheck, submit_openanswer_response: openAnswerSubmitCheck, ask_question: tutorAskCheck };
      const check = checks[incoming.event](state, ctx());
      if (!check.ok) {
        send(ws, { t: "ack", id: incoming.id, data: check });
        return;
      }
      // Linked rooms share a cap on recordings turned into text, so a refused one costs nothing.
      if (incoming.event === "ask_question" && roomGroupCode(state)) {
        const allowed = await this.#groupCall(roomGroupCode(state), (group) => group.canAsk(state.session.roomId));
        if (allowed?.ok === false) {
          send(ws, { t: "ack", id: incoming.id, data: { ok: false, error: "Lots of questions are coming in just now. Try again in a moment!" } });
          return;
        }
      }
      const hears = !String(incoming.data?.audioBase64 || "").trim() || (await this.#mayUseAi("recordings"));
      if (!hears && (check.practice || check.warmup)) {
        // It still counts as a go, as when the marking fails.
        incoming = { ...incoming, data: { text: "", hadAudio: true } };
      } else if (!hears) {
        send(ws, { t: "ack", id: incoming.id, data: { ok: false, errorCode: "limit", error: "Tommy has listened a lot today. He can listen again tomorrow." } });
        return;
      } else if (check.practice) {
        // "Say it with me" is marked on pronunciation, not transcribed, and the recording is not kept.
        incoming = { ...incoming, data: await this.#practiceScore(incoming.data, check) };
      } else {
        // A question for Tommy is only read, so its recording is not kept for replay.
        const keep = incoming.event !== "ask_question";
        const spoken = await this.#spokenAnswer(incoming.data, check.sttLanguage, { keep });
        if (spoken.error && check.warmup) {
          // A warm-up go still counts when the transcription fails (room-open-answer.js).
          incoming = { ...incoming, data: { text: "", hadAudio: true } };
        } else if (spoken.error) {
          send(ws, { t: "ack", id: incoming.id, data: { ok: false, error: spoken.error } });
          return;
        } else {
          incoming = { ...incoming, data: spoken.data };
        }
      }
      state = this.#read();
      if (state?.closed) return;
    }

    const result = applyRoomEvent(state, incoming, ctx());
    if (askAsAnswer && result.ack) result.ack = { ...result.ack, asAnswer: true };
    roomEventUsage(this.env, this.ctx, incoming.event, result.ack);
    if (result.state) this.#write(result.state);
    if (result.attachment) {
      ws.serializeAttachment({ ...attachment, ...result.attachment });
    }
    await this.#deliver(result, { ws, ackId: incoming.id });
  }

  async webSocketClose(ws) {
    const attachment = ws.deserializeAttachment() || {};
    const state = this.#read();
    if (state?.closed) return;
    const code = attachment.role === "host" ? roomGroupCode(state) : "";
    const otherHost = this.ctx.getWebSockets().some((other) => other !== ws && other.deserializeAttachment()?.role === "host");
    if (code && !otherHost) this.ctx.waitUntil(this.#groupCall(code, (group) => group.syncOffline(state.session.roomId)));
    const result = markSocketClosed(state, { socketId: attachment.id, now: Date.now() });
    if (result.state) this.#write(result.state);
    if (result.timer?.kind === "host-grace") {
      console.log(
        JSON.stringify({
          message: "host_offline_grace",
          roomId: result.state?.session?.roomId || null,
          graceMs: 60000,
        })
      );
    }
    await this.#deliver(result, {});
  }

  async alarm() {
    const state = this.#read();
    if (state?.closed) {
      await this.#flushScores();
      await this.#finishClose();
      return;
    }
    if (!state?.timer) return;
    const result = applyRoomTimer(state, Date.now(), this.#caps(state));
    if (result.state?.publicRoom && result.state.session?.status === "ended") {
      // The big screen has gone. Nobody comes back to a room at home, so its recordings go now.
      await this.#endPlay({ playId: state.publicRoom.playId, players: state.session.participants?.length || 0 });
      const roomId = state.session.roomId;
      await this.close("Host connection lost");
      await removeRoom(this.env, roomId).catch(() => {});
      return;
    }
    if (result.state?.session?.status === "ended") await this.#leaveGroup(result.state);
    if (result.state) this.#write(result.state);
    await this.#deliver(result, {});
  }

  // Sends what an event, timer or job produced, then runs the model calls it
  // asked for. A deferred ack is answered by the job that finishes the event.
  async #deliver(result, { ws, ackId }) {
    const frames = result.broadcasts || [];
    let semester = null;
    if (result.ackSemester || frames.some((frame) => frame.semester)) {
      await this.#flushScores();
      semester = await this.#semester();
    }
    if (ws && result.ack !== undefined && !result.deferAck) {
      const ack = result.ackSemester && semester ? { ...result.ack, semesterLeaderboard: semester } : result.ack;
      send(ws, { t: "ack", id: ackId, data: this.#forSocket(ws, ack) });
    }
    if (ws) {
      for (const frame of result.direct || []) send(ws, { t: "event", event: frame.event, data: frame.data });
    }
    this.#broadcast(frames, semester);
    await this.#arm(result);
    await this.#flushScores();
    const groupJobs = await this.#groupOps(result.groupOps);
    for (const job of [...(result.jobs || []), ...groupJobs]) {
      const outcome = await this.#runJob(job);
      const latest = this.#read();
      if (!latest || latest.closed) {
        if (result.deferAck && ws) send(ws, { t: "ack", id: ackId, data: { ok: false, error: "This class session has ended." } });
        return;
      }
      const applied = applyRoomJob(latest, job, outcome, Date.now());
      if (applied.state) this.#write(applied.state);
      await this.#deliver(applied, result.deferAck ? { ws, ackId } : {});
    }
  }

  async #runJob(job) {
    // Every kind of answer has a way to go on without it, as when the model does not reply.
    if (!(await this.#mayUseAi("replies"))) return { ok: false, error: "Not available just now." };
    try {
      const env = await withSettings(this.env);
      if (["question-tts", "buzz-topic", "buzz-announce", "open-topic"].includes(job.kind)) {
        const purposes = { "question-tts": "question", "buzz-topic": "topic", "buzz-announce": "announcement", "open-topic": "topic" };
        const options = { language: job.language, variant: job.variant };
        // Question lines are the same in every room that plays the quiz, so they are shared through R2.
        const speech =
          job.kind === "question-tts"
            ? await speakQuestion(env, job.text, options)
            : await speak(env, job.text, { ...options, purpose: purposes[job.kind] });
        return { audioId: this.#saveAudio(speech.audioContent), format: speech.format };
      }
      if (job.kind === "tutor-answer") return await this.#tutorAnswer(env, job);
      if (job.kind === "roleplay-voice") {
        const speech = await speakAsTommy(env, job.text, { language: job.language, voice: job.voice });
        return { audioId: this.#saveAudio(speech.audioContent), format: speech.format };
      }
      if (job.kind === "roleplay-reply") return await this.#roleplayReply(env, job);
      if (job.kind === "open-highlights") return await this.#highlights(env, job);
      if (job.kind === "result-cheer") return await this.#cheer(env, job);
      if (job.kind === "poll-summary") return await this.#pollSummary(env, job);
      if (job.kind === "buzz-analyze" || job.kind === "open-analyze") {
        const reply = await completeText(
          env,
          [{ role: "user", content: buzzFeedbackPrompt(job) }],
          220,
          { title: job.kind === "open-analyze" ? "Lango Everyone Answers" : "Lango Buzz In" }
        );
        const feedback = parseBuzzFeedback(reply, job.studentName, job.language);
        if (!job.speech) return { ok: true, ...feedback };
        try {
          const speech = await speak(env, feedback.spokenFeedback, {
            language: job.speakLanguage,
            purpose: "feedback",
            variant: job.variant,
          });
          return { ok: true, ...feedback, audioId: this.#saveAudio(speech.audioContent), format: speech.format };
        } catch (error) {
          logJobError(job, error, "speech");
          return { ok: true, ...feedback };
        }
      }
    } catch (error) {
      logJobError(job, error);
      logRuntime(this.env, this.ctx, `job_${String(job.kind).replace(/[^a-z0-9]+/g, "_")}_failed`, error);
      return { ok: false, error: error instanceof Error ? error.message : "Model request failed." };
    }
    return {};
  }

  // What a role-play character says back to a student: a model writes it, then that character's voice
  // reads it (job.voice, the same ElevenLabs voice as the recorded cue). With no voice, Tommy reads it.
  // No voice audio means no reply: the lesson plays its scripted line instead (a text-only reply would be silent).
  async #roleplayReply(env, job) {
    const reply = parseRoleplayReply(
      await completeText(env, [{ role: "user", content: roleplayPrompt(job) }], 200, { title: "Lango Autoclass", timeoutMs: 12000 })
    );
    if (!reply.ok) return { ok: false, error: "No reply." };
    const speech = await speakAsTommy(env, reply.reply, { language: job.language, voice: job.voice });
    return { ok: true, reply: reply.reply, audioId: this.#saveAudio(speech.audioContent), format: speech.format };
  }

  // Uncle Tommy's answer to a student's question: a model writes it, his voice reads it.
  // If the voice fails the host still gets the text.
  async #tutorAnswer(env, job) {
    const reply = parseTutorReply(
      await completeText(env, [{ role: "user", content: tutorPrompt(job) }], 300, { title: "Lango Autoclass" }),
      job.question
    );
    if (!reply.ok) return { ok: true, declined: true };
    // The same language the prompt asked for (room-tutor.js tutorLanguage).
    const language = job.language || tutorLanguage(job.question, job.lesson);
    const outcome = { ok: true, question: reply.question, answer: reply.answer, language };
    try {
      // His voice in the lesson video, so the answer sounds like the same Tommy. He says who asked
      // and repeats the question first, so the room hears what was asked before the answer comes.
      // If only the question's voice fails, the answer is still read.
      const spokenQuestion = tutorQuestionLine(job.name, reply.question, language);
      const voice = await lessonVoiceOptions(env, job, language);
      const [speech, asked] = await Promise.all([
        speakAsTommy(env, reply.answer, voice),
        spokenQuestion
          ? speakAsTommy(env, spokenQuestion, voice).catch((error) => {
              logJobError(job, error, "question speech");
              return null;
            })
          : null,
      ]);
      // Linked to a group: the voice goes to R2 so every room can fetch it, and the answer carries
      // addresses. If R2 will not take it, the asking room still has it the usual way.
      const answerUrl = await this.#shareAudio(env, job, speech);
      const questionUrl = asked ? await this.#shareAudio(env, job, asked) : null;
      return {
        ...outcome,
        format: speech.format,
        ...(answerUrl ? { audioUrl: answerUrl } : { audioId: this.#saveAudio(speech.audioContent) }),
        ...(asked ? (questionUrl ? { questionAudioUrl: questionUrl } : { questionAudioId: this.#saveAudio(asked.audioContent) }) : {}),
      };
    } catch (error) {
      logJobError(job, error, "speech");
      return outcome;
    }
  }

  // A sound kept in R2 under the group's folder; its address, or null if this is not a linked room
  // or R2 would not take it. The group deletes the folder when it ends (worker/group.js).
  async #shareAudio(env, job, speech) {
    if (!job.group || !env.UPLOADS || !speech?.audioContent) return null;
    try {
      const format = String(speech.format || "mp3").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp3";
      const name = `${crypto.randomUUID()}.${format}`;
      const bytes = Uint8Array.from(atob(String(speech.audioContent)), (char) => char.charCodeAt(0));
      await env.UPLOADS.put(`${TUTOR_AUDIO_PREFIX}/${job.group}/${name}`, bytes, {
        httpMetadata: { contentType: format === "mp3" ? "audio/mpeg" : `audio/${format}` },
      });
      return `/${TUTOR_AUDIO_PREFIX}/${job.group}/${name}`;
    } catch (error) {
      logJobError(job, error, "audio upload");
      return null;
    }
  }

  // The host's group events: link this room to others, leave, or ask for another room's answer.
  async #groupEvent(ws, incoming, ctx) {
    const reply = (data) => send(ws, { t: "ack", id: incoming.id, data });
    const state = this.#read();
    const roomId = state?.session?.roomId;
    if (incoming.event === "join_group") {
      const check = joinCheck(state, incoming.data, ctx);
      if (!check.ok) return reply(check);
      if (check.previous && check.previous !== check.code) await this.#leaveGroup(state);
      const joined = await this.#groupCall(check.code, (group) =>
        group.join({ roomId, code: check.code, lessonId: check.lessonId, lessonTitle: check.lessonTitle, rate: check.rate })
      );
      if (!joined) return reply({ ok: false, error: "Could not reach the group. Try again." });
      if (!joined.ok) return reply(joined);
      const latest = this.#read();
      setRoomGroup(latest, check.code);
      this.#write(latest);
      return reply({ ok: true, members: joined.members, lessonTitle: joined.lessonTitle });
    }
    const check = hostCheck(state, ctx);
    if (!check.ok) return reply(check);
    if (incoming.event === "leave_group") {
      await this.#leaveGroup(state);
      const latest = this.#read();
      clearRoomGroup(latest);
      this.#write(latest);
      return reply({ ok: true });
    }
    if (incoming.event === "group_sync") {
      const { op, step, steps, paused } = incoming.data || {};
      const res = await this.#groupCall(check.code, (group) => group.sync({ roomId, op, step, steps, paused }));
      return reply(res || { ok: false, error: "Could not reach the group." });
    }
    const picked = await this.#groupCall(check.code, (group) => group.pick(roomId));
    if (!picked) return reply({ ok: false, error: "Could not reach the group." });
    return reply({ ok: true, answer: picked.answer, members: picked.members });
  }

  // Calls the group of `code`; null if there is no group service or it did not answer, so a room is never
  // held up by it.
  async #groupCall(code, call) {
    if (!this.env.GROUP || !code) return null;
    try {
      return await call(this.env.GROUP.getByName(code));
    } catch (error) {
      console.error(JSON.stringify({ message: "group_call_failed", code, error: error instanceof Error ? error.message : String(error) }));
      return null;
    }
  }

  async #leaveGroup(state) {
    const code = roomGroupCode(state);
    if (!code) return;
    await this.#groupCall(code, (group) => group.leave(state.session.roomId));
    clearRoomGroup(state);
  }

  // What the room's events asked of its group. A question that may start comes back as a job.
  async #groupOps(ops) {
    const jobs = [];
    for (const op of ops || []) {
      const state = this.#read();
      const code = roomGroupCode(state);
      const roomId = state?.session?.roomId;
      if (op.op === "submit") {
        const job = tutorJobFor(state, op.askId);
        if (!job) continue;
        const result = code ? await this.#groupCall(code, (group) => group.submit({ roomId, askId: op.askId, name: op.name })) : null;
        if (result?.queued) {
          this.#broadcast([{ event: "ask_status", toPlayer: job.playerId, data: { id: op.askId, state: "queued" } }]);
          continue;
        }
        // Started, or the group is not there any more: the room carries on by itself.
        if (!result || result.gone) {
          delete job.group;
          if (result?.gone) {
            // Read again: another student may have asked while the group was being called.
            const latest = this.#read();
            clearRoomGroup(latest);
            this.#write(latest);
          }
        }
        jobs.push(job);
      } else if (op.op === "publish" && code) {
        await this.#groupCall(code, (group) => group.publish({ roomId, askId: op.askId, payload: op.payload }));
      }
    }
    return jobs;
  }

  // Uncle Tommy thanks the students who got it right, by name (room-cheer.js). No voice, no audio:
  // the page still shows the line.
  async #cheer(env, job) {
    try {
      const speech = await speakAsTommy(env, job.say, await lessonVoiceOptions(env, job));
      return { ok: true, audioId: this.#saveAudio(speech.audioContent) };
    } catch (error) {
      logJobError(job, error, "speech");
      return { ok: true };
    }
  }

  // After a poll closes, Uncle Tommy speaks out the result and elaborates briefly (room-poll.js).
  // If voice fails, the page still shows the spoken line as a caption.
  async #pollSummary(env, job) {
    const say = parsePollSummary(
      await completeText(env, [{ role: "user", content: pollSummaryPrompt(job) }], 240, { title: "Lango Autoclass" }),
      job
    );
    if (!say) return { ok: true, say: "" };
    try {
      const speech = await speakAsTommy(env, say, await lessonVoiceOptions(env, job));
      return { ok: true, say, audioId: this.#saveAudio(speech.audioContent) };
    } catch (error) {
      logJobError(job, error, "speech");
      return { ok: true, say };
    }
  }

  // The class's best answers to an open question: a model picks them and writes Tommy's line for
  // each, then his voice reads the lines (all at once). A line whose voice fails is still shown.
  async #highlights(env, job) {
    const picks = parseHighlights(
      await completeText(env, [{ role: "user", content: highlightsPrompt(job) }], 600, { title: "Lango Autoclass" }),
      job
    );
    const voice = picks.length ? await lessonVoiceOptions(env, job) : null;
    const voiced = await Promise.all(picks.map(async (pick) => {
      try {
        const speech = await speakAsTommy(env, pick.say, voice);
        return { ...pick, audioId: this.#saveAudio(speech.audioContent) };
      } catch (error) {
        logJobError(job, error, "speech");
        return pick;
      }
    }));
    return { ok: true, picks: voiced };
  }

  // A practice go ("say it with me") becomes a pronunciation score (Suntone) before the room sees
  // it; the recording is dropped. A score that fails still counts as a go (room-open-answer.js).
  async #practiceScore(data, check) {
    const audio = String(data?.audioBase64 || "").trim();
    if (!audio) return { hadAudio: false };
    try {
      const detail = await evaluatePronunciationDetail(await withSettings(this.env), {
        audioBase64: audio,
        format: data?.format,
        text: check.sentence,
        language: check.sttLanguage,
      });
      return { hadAudio: true, score: detail.overall, detail };
    } catch (error) {
      console.error(JSON.stringify({ message: "practice_score_failed", error: error instanceof Error ? error.message : String(error) }));
      return { hadAudio: true };
    }
  }

  // A spoken answer becomes text before the room sees it; the recording is
  // kept for the host to replay.
  async #spokenAnswer(data, language, { keep = true } = {}) {
    const next = { ...(data || {}) };
    const audio = String(next.audioBase64 || "").trim();
    delete next.audioBase64;
    if (audio) {
      next.hadAudio = true;
      const base64 = audio.startsWith("data:") ? audio.slice(audio.indexOf(",") + 1) : audio;
      if (keep && base64.length <= AUDIO_MAX_CHARS) {
        next.responseAudioId = this.#saveAudio(base64);
        next.responseAudioFormat = String(next.format || "webm").trim().toLowerCase().replace(/^\./, "") || "webm";
      }
    }
    if (String(next.text || "").trim() || !audio) return { data: next };
    try {
      next.text = await transcribe(await withSettings(this.env), { audioBase64: audio, format: next.format, language });
      return { data: next };
    } catch (error) {
      return { error: error instanceof Error ? error.message : "Transcription failed." };
    }
  }

  #caps(state) {
    const variant = state?.session?.variant || "";
    return { speech: speechReady(this.env, variant), text: textModelReady(this.env) };
  }

  async #semester() {
    const session = this.#read()?.session;
    if (!session) return [];
    try {
      return await semesterLeaderboard(this.env, session.teacherId, session.classId);
    } catch (error) {
      console.error(
        JSON.stringify({
          message: "semester_leaderboard_failed",
          roomId: session.roomId,
          error: error instanceof Error ? error.message : String(error),
        })
      );
      return [];
    }
  }

  #saveAudio(base64) {
    const body = String(base64 || "");
    if (!body || body.length > AUDIO_MAX_CHARS) return null;
    const id = crypto.randomUUID();
    this.ctx.storage.sql.exec("INSERT INTO audio (id, body) VALUES (?, ?)", id, body);
    return id;
  }

  #loadAudio(ref) {
    if (typeof ref !== "string" || !ref.startsWith("audio:")) return ref ?? null;
    const row = this.ctx.storage.sql.exec("SELECT body FROM audio WHERE id = ?", ref.slice(6)).toArray()[0];
    return row?.body || null;
  }

  // Hosts get audio filled in; students never receive host-only frames.
  #forSocket(ws, data) {
    const role = ws.deserializeAttachment()?.role;
    if (role !== "host" || !data || typeof data !== "object") return data;
    const next = resolveAudioRefs(data, (ref) => this.#loadAudio(ref));
    if (next.answerAnnouncement?.audio) {
      next.answerAnnouncement = { ...next.answerAnnouncement, audio: this.#loadAudio(next.answerAnnouncement.audio) };
    }
    if (Array.isArray(next.picks)) {
      next.picks = next.picks.map((item) => ({ ...item, audioContent: this.#loadAudio(item.audioContent) }));
    }
    if (Array.isArray(next.responses)) {
      next.responses = next.responses.map((item) => ({
        ...item,
        responseAudio: this.#loadAudio(item.responseAudio),
        analysisAudio: this.#loadAudio(item.analysisAudio),
      }));
    }
    return next;
  }

  // Saves queued score batches and their Lango 3.0 wallet grants (worker/reward-grants.js), then
  // drops the finished ones from the latest stored state; other events may have queued more while
  // D1 was writing. A batch stays until both are saved: saving its scores again changes nothing.
  // Open-question answers (room-answers.js) go to D1 along with the scores, at the same moments.
  async #flushAnswers() {
    const pending = this.#read()?.pendingAnswers;
    if (!pending?.length) return;
    if (!this.env.DB) {
      console.error(JSON.stringify({ message: "answers_save_failed", error: "DB binding missing", answers: pending.length }));
      return;
    }
    try {
      await saveAnswers(this.env.DB, pending);
    } catch (error) {
      logRuntime(this.env, this.ctx, "answers_save_failed", error);
      return;
    }
    const keys = new Set(pending.map((item) => item.key));
    const latest = this.#read();
    if (!latest) return;
    latest.pendingAnswers = (latest.pendingAnswers || []).filter((item) => !keys.has(item.key));
    this.#write(latest);
  }

  // Pronunciation goes (room-practice.js) are saved the same way. A table that does not exist yet is not
  // worth keeping the room alive for, so those goes are dropped and logged.
  async #flushPractice() {
    const pending = this.#read()?.pendingPractice;
    if (!pending?.length) return;
    if (!this.env.DB) {
      console.error(JSON.stringify({ message: "practice_save_failed", error: "DB binding missing", goes: pending.length }));
      return;
    }
    try {
      await savePractice(this.env.DB, pending);
    } catch (error) {
      logRuntime(this.env, this.ctx, "practice_save_failed", error);
      if (!/no such table/i.test(error instanceof Error ? error.message : String(error))) return;
    }
    const keys = new Set(pending.map((item) => item.key));
    const latest = this.#read();
    if (!latest) return;
    latest.pendingPractice = (latest.pendingPractice || []).filter((item) => !keys.has(item.key));
    this.#write(latest);
  }

  async #flushScores() {
    await this.#flushAnswers();
    await this.#flushPractice();
    const pending = this.#read()?.pendingScores;
    if (!pending?.length) return;
    if (!this.env.DB) {
      console.error(JSON.stringify({ message: "scores_save_failed", error: "DB binding missing", batches: pending.length }));
      return;
    }
    const saved = new Set();
    const rewardTries = new Set();
    const earned = [];
    for (const batch of pending) {
      try {
        const result = await saveScoreBatch(this.env.DB, batch);
        if (!result.rejected) {
          // Scores save again on every flush (nothing changes); the rewards wait for their retry.
          if ((batch.rewardRetryAt || 0) > Date.now()) continue;
          const rewards = await this.#recordRewards(batch);
          for (const item of rewards.earned) earned.push({ ...item, exerciseId: batch.exerciseId, exerciseType: batch.exerciseType || "" });
          if (!rewards.finished) {
            rewardTries.add(batch.id);
            continue;
          }
        }
        saved.add(batch.id);
        // A rejected batch can never save, so it is dropped but logged as an error.
        (result.rejected ? console.error : console.log)(
          JSON.stringify({
            message: result.rejected ? "scores_rejected" : "scores_saved",
            reason: result.rejected,
            roomId: batch.roomId,
            classId: batch.classId,
            exerciseId: batch.exerciseId,
            exerciseType: batch.exerciseType,
            saved: result.saved,
            skipped: result.skipped,
          })
        );
      } catch (error) {
        logRuntime(this.env, this.ctx, "scores_save_failed", error);
        console.error(
          JSON.stringify({
            message: "scores_save_failed",
            roomId: batch.roomId,
            exerciseId: batch.exerciseId,
            error: error instanceof Error ? error.message : String(error),
          })
        );
      }
    }
    if (!saved.size && !rewardTries.size) return;
    const latest = this.#read();
    if (!latest) return;
    latest.pendingScores = (latest.pendingScores || [])
      .filter((batch) => !saved.has(batch.id))
      .map((batch) => (rewardTries.has(batch.id)
        ? { ...batch, rewardAttempts: (batch.rewardAttempts || 0) + 1, rewardRetryAt: Date.now() + SCORE_RETRY_MS }
        : batch));
    const frames = this.#rewardFrames(latest, earned);
    this.#write(latest);
    this.#broadcast(frames);
  }

  // "+N corn" on each student's phone (docs/rewards-integration-design.md §5.5), with the class
  // total so far, which the room keeps for a phone that joins again.
  #rewardFrames(state, earned) {
    if (!earned.length || !state.session || !rewardsShown(this.env)) return [];
    const totals = state.session.rewardCorn && typeof state.session.rewardCorn === "object" ? state.session.rewardCorn : {};
    state.session.rewardCorn = totals;
    return earned.map((item) => {
      totals[item.studentId] = (Number(totals[item.studentId]) || 0) + item.corn;
      return {
        event: "reward_earned",
        toPlayer: item.studentId,
        data: { exerciseId: item.exerciseId, exerciseType: item.exerciseType || "", corn: item.corn, sessionCorn: totals[item.studentId] },
      };
    });
  }

  // A batch's wallet grants. finished once they are saved, or given up on; else tried again. A grant
  // that fails never blocks the class or its points for long. earned: whose phone to tell.
  async #recordRewards(batch) {
    let outcome;
    try {
      outcome = await recordBatchRewards(this.env, batch);
    } catch (error) {
      outcome = { done: false, reason: error instanceof Error ? error.message : String(error) };
    }
    const log = { roomId: batch.roomId, classId: batch.classId, exerciseId: batch.exerciseId, run: batch.run };
    if (outcome.done) {
      if (outcome.reason === "not_rewarded") return { finished: true, earned: [] };
      if (outcome.saved) {
        console.log(JSON.stringify({ message: "rewards_recorded", ...log, live: outcome.live, saved: outcome.saved, granted: outcome.granted, skipped: outcome.skipped, xp: outcome.xp, corn: outcome.corn }));
      }
      // The phones hear about the corn now; sending it to the wallet may take retries.
      const earned = outcome.earned || [];
      if (!outcome.live) return { finished: true, earned };
      let sent;
      try {
        sent = await sendPendingGrants(this.env, { roomId: batch.rewardRoomId, exerciseId: String(batch.exerciseId), run: batch.run });
      } catch (error) {
        sent = { done: false, error: error instanceof Error ? error.message : String(error) };
      }
      if (sent.applied || sent.failed) console.log(JSON.stringify({ message: "rewards_sent", ...log, applied: sent.applied, failed: sent.failed, pending: sent.pending }));
      if (sent.done) return { finished: true, earned };
      // Still pending: the room tries again a minute apart, then leaves the rest to the hourly sweep.
      const tries = (batch.rewardAttempts || 0) + 1;
      const leave = tries >= REWARD_MAX_ATTEMPTS;
      console.error(JSON.stringify({ message: leave ? "rewards_left_to_sweep" : "rewards_send_retry", ...log, attempts: tries, pending: sent.pending, error: sent.error }));
      return { finished: leave, earned };
    }
    const attempts = (batch.rewardAttempts || 0) + 1;
    const givenUp = attempts >= REWARD_MAX_ATTEMPTS;
    console.error(JSON.stringify({ message: givenUp ? "rewards_given_up" : "rewards_retry", ...log, attempts, reason: outcome.reason }));
    if (givenUp) logRuntime(this.env, this.ctx, "rewards_given_up", new Error(String(outcome.reason)));
    return { finished: givenUp, earned: [] };
  }

  async #finishClose() {
    const state = this.#read();
    if (!state?.closed) return 0;
    const left = (state.pendingScores?.length || 0) + (state.pendingAnswers?.length || 0) + (state.pendingPractice?.length || 0);
    if (left) {
      await this.ctx.storage.setAlarm(Date.now() + SCORE_RETRY_MS);
      return left;
    }
    await this.ctx.storage.deleteAlarm();
    this.ctx.storage.sql.exec("DELETE FROM room");
    this.ctx.storage.sql.exec("DELETE FROM audio");
    return 0;
  }

  #broadcast(frames, semester) {
    if (!frames?.length) return;
    for (const ws of this.ctx.getWebSockets()) {
      const host = ws.deserializeAttachment()?.role === "host";
      for (const frame of frames) {
        if (frame.hostOnly && !host) continue;
        // A frame addressed to one student goes to that student alone.
        if (frame.toPlayer && (host || ws.deserializeAttachment()?.playerId !== frame.toPlayer)) continue;
        let data = host && frame.hostData ? frame.hostData : frame.data;
        if (frame.semester && semester) data = { ...data, semesterLeaderboard: semester };
        send(ws, { t: "event", event: frame.event, data: this.#forSocket(ws, data) });
      }
    }
  }

  async #arm(result) {
    if (result.clearTimer) {
      await this.ctx.storage.deleteAlarm();
      return;
    }
    if (result.timer?.at) await this.ctx.storage.setAlarm(result.timer.at);
  }

  #read() {
    const row = this.ctx.storage.sql.exec("SELECT body FROM room WHERE id = 1").toArray()[0];
    if (!row?.body) return null;
    try {
      return JSON.parse(row.body);
    } catch {
      return null;
    }
  }

  // Sent in the background to log.lango.ai; never holds up or breaks the class.
  #logActivity(before, after, state) {
    try {
      logClassActivity(this.env, this.ctx, activityEntries(before, after, state));
    } catch {
      /* logging must never break a room */
    }
  }

  #write(state) {
    // After hibernation the last presence is read back from the saved row.
    const before = this.#presence !== undefined ? this.#presence : presenceOf(this.#read());
    const after = presenceOf(state);
    this.#presence = after;
    this.#logActivity(before, after, state);
    const body = JSON.stringify(state || emptyRoomState());
    this.ctx.storage.sql.exec(
      "INSERT INTO room (id, body, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET body = excluded.body, updated_at = excluded.updated_at",
      body,
      new Date().toISOString()
    );
  }
}

function logJobError(job, error, step = "") {
  console.error(
    JSON.stringify({
      message: "room_model_job_failed",
      kind: job.kind,
      step: step || undefined,
      error: error instanceof Error ? error.message : String(error),
    })
  );
}

function send(ws, message) {
  try {
    ws.send(JSON.stringify(message));
  } catch {
    /* the socket may already be closing */
  }
}

function summarize(state) {
  if (!state?.session) return null;
  return {
    roomId: state.session.roomId,
    teacherId: state.session.teacherId,
    classId: state.session.classId,
    className: state.session.className,
    status: state.session.status,
    studentCount: Array.isArray(state.session.studentList) ? state.session.studentList.length : 0,
    participantCount: Array.isArray(state.session.participants) ? state.session.participants.length : 0,
    hasGame: state.game != null,
    hasBuzz: state.buzz != null,
    hasOpenAnswer: state.open != null,
    socketCount: state.sockets && typeof state.sockets === "object" ? Object.keys(state.sockets).length : 0,
  };
}
