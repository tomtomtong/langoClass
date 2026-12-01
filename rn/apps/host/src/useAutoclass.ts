// Runs an autoclass lesson on the big screen (public/autoclass.js): the lesson video, its
// multiple-choice questions and its open questions (cue.ask: warm-ups, sharing and marked ones).
//   The video plays; from a question's previewAt the phones see it (view only) while Tommy reads it
//   on the video; at `at` the video pauses and answers open; when they are in, the phones go back
//   to "watch the big screen" and the video plays on into the reveal; at result.at it pauses once
//   more for the results page (how the class answered, then who got it right) while Tommy says a
//   few recorded lines; then the lesson goes on. At the end: the class's points.
//   An open question records every phone at once (Everyone Answers); the room marks the answers,
//   and the results page reads a few of them out by name. A warm-up or sharing question is not
//   marked: names pop up as students speak, and only the answers Tommy reads out are shown.
// Polls, spelling races, "say it with me" and Ask Tommy come in later parts: for now the video
// simply plays on through them.
import { useCallback, useEffect, useRef, useState } from "react";
import type { VideoPlayer } from "expo-video";
import { Autoclass, createServerClock, quizFromExercise, type LeaderboardRow, type Participant, type RoomSocket } from "@lango/core";
import { playEffect, playUrl, stopSpeech } from "./audio/playSpeech";

const RESULT_HOLD_MS = 1500;
const CLOSE_WAIT_MS = 3000;
const CHEER_WAIT_MS = 6000;
const RESULT_MAX_MS = 60_000;
// An open question also reads out the best answers.
const ASK_RESULT_EXTRA_MS = 45_000;
const HIGHLIGHTS_WAIT_MS = 12_000;
const TICK_MS = 100;
const POP_SOUND = "/assets/soundeffect/user_click.mp3";

// `phase`: a quiz question, an open question being answered, or its answers being marked.
export type Live = { answered: number; total: number; endsAt: number | null; everyone: boolean; phase: "mc" | "ask" | "marking"; names: string[] };
export type ResultView = {
  // mc: a quiz; ask: a marked open question (options are its verdicts); warm: a warm-up or sharing
  // question (no marks: only the answers Tommy reads out).
  kind: "mc" | "ask" | "warm";
  tag: string;
  answer: string;
  page: 1 | 2;
  question: string;
  options: string[];
  correctIndex: number;
  summary: Autoclass.Summary;
  names: string[];
  caption: string;
  mood: "neutral" | "happy" | "excited";
};
export type AutoclassStatus = "loading" | "error" | "ready" | "playing" | "question" | "result" | "ended";

type Run = { aborted: boolean; wake: (() => void) | null };
type McRun = { kind: "mc"; cue: Autoclass.Cue; done: boolean; answered: number; everyone: boolean };
type AskRun = {
  kind: "ask";
  cue: Autoclass.Cue;
  responses: Autoclass.AskResponse[];
  seen: Set<string>;
  closing: boolean;
  settled: boolean;
  endsAt: number;
  timer: ReturnType<typeof setInterval> | null;
  finishTimer: ReturnType<typeof setTimeout> | null;
  capTimer: ReturnType<typeof setTimeout> | null;
};
type Pick = { name?: string; quote: string; say: string; audioContent?: string };
const ABORT = new Error("aborted");

export function useAutoclass({
  socket,
  roomId,
  lessonOrigin,
  lessonId,
  player,
  participants,
}: {
  socket: RoomSocket;
  roomId: string;
  lessonOrigin: string;
  lessonId: string;
  player: VideoPlayer;
  participants: Participant[];
}) {
  const people = useRef(participants);
  people.current = participants;
  const online = () => people.current.filter((p) => p && p.online !== false).length;
  const [lesson, setLesson] = useState<Autoclass.Lesson | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<AutoclassStatus>("loading");
  const [live, setLive] = useState<Live | null>(null);
  const [result, setResult] = useState<ResultView | null>(null);
  const [totals, setTotals] = useState<LeaderboardRow[]>([]);
  const [paused, setPaused] = useState(false);
  const clock = useRef(createServerClock()).current;

  // The class as the page's `state` object: refs, since the video loop reads them every tick.
  const s = useRef({
    cueIndex: 0,
    quiz: null as null | McRun | AskRun,
    preview: null as null | { cue: Autoclass.Cue; speaking: any; failed: boolean; starting: Promise<void> },
    pendingResult: null as null | { cue: Autoclass.Cue; payload: any; watchLater?: boolean },
    result: null as null | Run,
    totals: new Map<string, { name: string; score: number }>(),
    started: false,
    ended: false,
    picker: Autoclass.makePicker(),
    cheer: null as null | { ready: Promise<void>; resolve: () => void; data: any },
    highlights: null as null | { cue: Autoclass.Cue; picks: Pick[] | null; ready: Promise<void>; resolve: () => void },
  }).current;

  const emit = useCallback(
    (event: string, data: Record<string, unknown> = {}) =>
      new Promise<any>((resolve, reject) =>
        socket.emit(event, { roomId, ...data }, (res: any) => (res && res.ok === false ? reject(new Error(res.error || `${event} failed.`)) : resolve(res || {})))
      ),
    [socket, roomId]
  );

  // ---- The lesson ----
  useEffect(() => {
    let alive = true;
    setStatus("loading");
    fetch(`${lessonOrigin.replace(/\/$/, "")}/api/autoclass/lessons/${encodeURIComponent(lessonId)}/cues`, { cache: "no-store" } as RequestInit)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.message || `No lesson "${lessonId}".`);
        if (!alive) return;
        setLesson(data);
        player.replace({ uri: Autoclass.lessonMediaUrl(lessonOrigin, data.video) });
        setStatus("ready");
      })
      .catch((err) => {
        if (!alive) return;
        setError(String(err?.message || err));
        setStatus("error");
      });
    return () => {
      alive = false;
    };
  }, [lessonOrigin, lessonId, player]);

  const watch = useCallback(() => emit("start_next_exercise", { exercise: Autoclass.watchExercise(lesson) }).catch(() => {}), [emit, lesson]);
  const media = useCallback((path?: string) => Autoclass.lessonMediaUrl(lessonOrigin, path), [lessonOrigin]);

  // ---- Questions ----
  const startGame = useCallback(
    async (cue: Autoclass.Cue) => {
      await emit("start_next_exercise", { exercise: cue.exercise });
      await emit("create_room_game", { quiz: quizFromExercise(cue.exercise!) });
      await emit("start_room_game");
    },
    [emit]
  );

  const startPreview = useCallback(
    (cue: Autoclass.Cue) => {
      const pre = { cue, speaking: null as any, failed: false, starting: Promise.resolve() };
      s.preview = pre;
      pre.starting = startGame(cue).catch(() => {
        pre.failed = true;
      });
    },
    [startGame]
  );

  // After a question: the video plays on from resumeAt into the reveal; the strip stays a moment.
  const resume = useCallback(
    (cue: Autoclass.Cue) => {
      setStatus("playing");
      setTimeout(() => {
        if (s.ended) return;
        player.currentTime = cue.resumeAt ?? cue.at;
        player.play();
        setTimeout(() => {
          if (!s.quiz) setLive(null);
        }, 6000);
      }, RESULT_HOLD_MS);
    },
    [player]
  );

  const finishCue = useCallback(
    (payload: any) => {
      const run = s.quiz;
      if (!run || run.kind !== "mc") return;
      const cue = run.cue;
      s.quiz = null;
      s.cueIndex += 1;
      const results = payload?.results || [];
      s.pendingResult = cue.result && results.length ? { cue, payload } : null;
      void watch();
      setLive((prev) => (prev ? { ...prev, endsAt: null } : prev));
      resume(cue);
    },
    [watch, resume]
  );

  // ---- Open questions (cue.ask) ----
  // The best answers: asked for as soon as the answers are in, read out on the results page.
  const askHighlights = useCallback(
    (cue: Autoclass.Cue) => {
      let resolve = () => {};
      const ready = new Promise<void>((r) => (resolve = r));
      const h = { cue, picks: null as Pick[] | null, ready, resolve };
      s.highlights = h;
      const done = (picks: any) => {
        if (h.picks) return;
        h.picks = Array.isArray(picks) ? picks.filter((p: any) => p?.quote && p?.say) : [];
        h.resolve();
      };
      const tutor = lesson?.tutor || {};
      emit("openanswer_highlights", {
        question: Autoclass.askOf(cue)?.question || "",
        lesson: { title: lesson?.title || "", audience: (tutor as any).audience || "", language: tutor.language || "en" },
      })
        .then((res) => {
          if (res?.pending === false) done(res.picks || []);
        })
        .catch(() => done([]));
    },
    [emit, lesson]
  );

  // `heard` is false for a skipped or failed round: no results page then.
  const finishAsk = useCallback(
    (cue: Autoclass.Cue, heard: boolean) => {
      const run = s.quiz;
      if (!run || run.kind !== "ask" || run.cue !== cue) return;
      if (run.timer) clearInterval(run.timer);
      if (run.finishTimer) clearTimeout(run.finishTimer);
      if (run.capTimer) clearTimeout(run.capTimer);
      s.quiz = null;
      s.cueIndex += 1;
      const results = Autoclass.askResults(run.responses, people.current);
      const spoke = results.filter((r) => r.answerIndex !== null).length;
      const warm = Autoclass.unmarked(cue);
      // A warm-up shows only the answers Tommy reads out, so nobody spoke means no page.
      s.pendingResult = heard && results.length && cue.result && (!warm || spoke) ? { cue, payload: { results, correctIndex: 0 }, watchLater: true } : null;
      if (!run.closing) emit("close_openanswer_window").catch(() => {}); // skipped: stop the phones recording
      if (s.pendingResult && spoke) askHighlights(cue);
      // The phones keep their "thank you" until the results page opens.
      if (!s.pendingResult) void watch();
      setLive((prev) => (prev ? { ...prev, endsAt: null, names: [], answered: spoke, total: results.length } : prev));
      resume(cue);
    },
    [emit, askHighlights, watch, resume]
  );

  const scheduleAskFinish = (run: AskRun, ms: number) => {
    if (run.finishTimer) clearTimeout(run.finishTimer);
    run.finishTimer = setTimeout(() => finishAsk(run.cue, true), ms);
  };

  // After the close: wait for any answer still being marked, then for latecomers a little while.
  const settleAsk = (run: AskRun, closeReason: string) => {
    if (!Autoclass.allMarked(run.responses)) return;
    if (closeReason === "all" || run.responses.length >= online()) scheduleAskFinish(run, Autoclass.ASK_ALL_IN_MS);
    else if (!run.settled) scheduleAskFinish(run, Autoclass.ASK_LATE_MS);
    run.settled = true;
  };

  const runAsk = useCallback(
    async (cue: Autoclass.Cue) => {
      const run: AskRun = { kind: "ask", cue, responses: [], seen: new Set(), closing: false, settled: false, endsAt: 0, timer: null, finishTimer: null, capTimer: null };
      s.quiz = run;
      setStatus("question");
      setLive({ answered: 0, total: online(), endsAt: null, everyone: false, phase: "ask", names: [] });
      try {
        await emit("start_next_exercise", { exercise: Autoclass.askExercise(cue) });
        await emit("start_openanswer_round");
        const opened = await emit("open_openanswer_window");
        if (s.quiz !== run) return; // skipped meanwhile
        clock.note(opened?.serverNow);
        run.endsAt = clock.deadline(opened?.endsAt, Autoclass.askSeconds(cue));
      } catch {
        setTimeout(() => finishAsk(cue, false), 2500);
        return;
      }
      setLive((prev) => (prev ? { ...prev, endsAt: run.endsAt } : prev));
      // Never wait on the room's close: if it is lost, the class still goes on.
      run.timer = setInterval(() => {
        if (Date.now() >= run.endsAt && !run.finishTimer) scheduleAskFinish(run, Autoclass.ASK_MARK_MAX_MS + 1500);
      }, 250);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [emit, clock, finishAsk]
  );

  const runCue = useCallback(
    async (cue: Autoclass.Cue) => {
      const kind = Autoclass.cueKind(cue);
      if (kind === "ask") return runAsk(cue);
      if (kind !== "mc") {
        // Not in the app yet: the lesson plays on.
        s.cueIndex += 1;
        player.play();
        return;
      }
      const pre = s.preview?.cue === cue && !s.preview.failed ? s.preview : null;
      s.preview = null;
      s.quiz = { kind: "mc", cue, done: false, answered: 0, everyone: false };
      setStatus("question");
      setLive({ answered: 0, total: 0, endsAt: null, everyone: false, phase: "mc", names: [] });
      try {
        if (pre) {
          await pre.starting;
          if (pre.speaking) socket.emit("question_tts_done", { roomId, questionIndex: pre.speaking.questionIndex }, () => {});
          return;
        }
        await startGame(cue);
      } catch {
        setTimeout(() => finishCue(null), 2500);
      }
    },
    [player, socket, roomId, startGame, finishCue, runAsk]
  );

  useEffect(() => {
    // The video already shows the question, so answers open without waiting for a reading; a
    // question the phones already see waits for the page to pause.
    const onSpeaking = (data: any) => {
      if (s.preview && !s.quiz) {
        s.preview.speaking = data;
        return;
      }
      if (s.quiz?.kind === "mc") socket.emit("question_tts_done", { roomId, questionIndex: data?.questionIndex }, () => {});
    };
    const onStart = (data: any) => {
      if (s.quiz?.kind !== "mc") return;
      clock.note(data?.serverNow);
      setLive((prev) => ({ answered: 0, total: prev?.total || 0, everyone: false, endsAt: clock.deadline(data?.endsAt, data?.timeLimit || 15), phase: "mc", names: [] }));
    };
    const onCount = ({ answered = 0, total = 0 }: any = {}) => {
      const run = s.quiz;
      if (run?.kind !== "mc" || !total) return;
      // A pop for each answer; a fanfare when the last one is in.
      const everyone = answered >= total;
      if (everyone && !run.everyone) for (const sound of Autoclass.resultSounds("everyoneIn")) playEffect(media(sound.src), sound.volume);
      else if (!everyone && answered > run.answered) playEffect(media(POP_SOUND), 0.6);
      run.answered = answered;
      run.everyone = everyone;
      setLive((prev) => ({ answered, total, everyone, endsAt: prev?.endsAt ?? null, phase: "mc", names: [] }));
    };
    const onResults = (payload: any) => {
      const run = s.quiz;
      if (run?.kind !== "mc" || run.done) return;
      run.done = true;
      for (const r of payload?.results || []) {
        const entry = s.totals.get(r.playerId) || { name: r.name, score: 0 };
        entry.name = r.name || entry.name;
        entry.score += Number(r.points) || 0;
        s.totals.set(r.playerId, entry);
      }
      setTotals([...s.totals.entries()].map(([id, e]) => ({ id, name: e.name, score: e.score })).sort((a, b) => b.score - a.score));
      const answered = (payload?.results || []).filter((r: any) => r.answerIndex != null).length;
      setLive((prev) => (prev ? { ...prev, answered, total: (payload?.results || []).length, endsAt: null } : prev));
      // Close the one-question game so its scores are saved, then back to "watch"; never wait long.
      const closed = new Promise((resolve) => socket.once("game_finished", resolve));
      emit("next_question").catch(() => {});
      Promise.race([closed, new Promise((r) => setTimeout(r, CLOSE_WAIT_MS))]).then(() => {
        if (s.quiz === run) finishCue(payload);
      });
    };
    // Open questions: the answers as they come in, then the close.
    const askRun = (data: any) => (s.quiz?.kind === "ask" && Autoclass.isAskFrame(data) ? s.quiz : null);
    const takeResponses = (run: AskRun, data: any) => {
      if (!Array.isArray(data?.responses)) return;
      run.responses = data.responses;
      const fresh = Autoclass.newSpeakers(run.responses, run.seen);
      // A pop for each new answer; a warm-up or sharing question also shows the name.
      if (fresh.length) playEffect(media(POP_SOUND), 0.4);
      const warm = Autoclass.unmarked(run.cue);
      setLive((prev) =>
        prev
          ? {
              ...prev,
              answered: run.responses.length,
              total: Math.max(online(), run.responses.length),
              everyone: run.responses.length >= online() && online() > 0,
              names: warm ? [...prev.names, ...fresh] : prev.names,
            }
          : prev
      );
    };
    const onOpenUpdate = (data: any) => {
      const run = askRun(data);
      if (!run) return;
      takeResponses(run, data);
      // Late recordings and late marks: once everything is in, there is nothing left to wait for.
      if (run.closing) settleAsk(run, "");
    };
    const onOpenClosed = (data: any = {}) => {
      const run = askRun(data);
      if (!run || run.closing) return;
      takeResponses(run, data);
      run.closing = true;
      setLive((prev) => (prev ? { ...prev, endsAt: null, phase: Autoclass.unmarked(run.cue) ? "ask" : "marking" } : prev));
      run.capTimer = setTimeout(() => finishAsk(run.cue, true), Autoclass.ASK_MARK_MAX_MS);
      settleAsk(run, data.closeReason || "");
    };
    const onHighlights = (data: any) => {
      const h = s.highlights;
      if (!h || h.picks) return;
      h.picks = Array.isArray(data?.picks) ? data.picks.filter((p: any) => p?.quote && p?.say) : [];
      h.resolve();
    };
    const onCheer = (data: any) => {
      const c = s.cheer;
      if (!c || c.data) return;
      c.data = data?.say ? data : null;
      c.resolve();
    };
    socket.on("question_speaking", onSpeaking);
    socket.on("question_start", onStart);
    socket.on("answer_count", onCount);
    socket.on("question_results", onResults);
    socket.on("result_cheer", onCheer);
    socket.on("openanswer_update", onOpenUpdate);
    socket.on("openanswer_closed", onOpenClosed);
    socket.on("openanswer_highlights", onHighlights);
    return () => {
      socket.off("openanswer_update", onOpenUpdate);
      socket.off("openanswer_closed", onOpenClosed);
      socket.off("openanswer_highlights", onHighlights);
      socket.off("question_speaking", onSpeaking);
      socket.off("question_start", onStart);
      socket.off("answer_count", onCount);
      socket.off("question_results", onResults);
      socket.off("result_cheer", onCheer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, roomId, emit, clock, finishCue, finishAsk, media]);

  // ---- Results ----
  const wait = (run: Run, ms: number) =>
    new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, ms);
      run.wake = () => {
        clearTimeout(timer);
        resolve();
      };
    }).then(() => {
      if (run.aborted) throw ABORT;
    });

  const sayLine = useCallback(async (run: Run, line: { text: string; url?: string }, mood: ResultView["mood"]) => {
    setResult((prev) => (prev ? { ...prev, caption: line.text, mood } : prev));
    const started = Date.now();
    run.wake = () => stopSpeech();
    await playUrl(line.url || "");
    setResult((prev) => (prev ? { ...prev, mood: "neutral" } : prev));
    if (run.aborted) throw ABORT;
    // A missing recording still leaves the words up long enough to read.
    const left = Math.max(1800, line.text.length * 55) - (Date.now() - started);
    if (left > 0) await wait(run, left);
    await wait(run, 250);
  }, []);

  // A few of the class's answers, by name: the answer on screen, Tommy's line about it in his voice.
  const sayHighlights = useCallback(
    async (run: Run, cue: Autoclass.Cue, mood: ResultView["mood"]) => {
      const h = s.highlights;
      if (!h || h.cue !== cue) return;
      s.highlights = null;
      await Promise.race([h.ready, wait(run, HIGHLIGHTS_WAIT_MS)]);
      for (const pick of h.picks || []) {
        setResult((prev) => (prev ? { ...prev, caption: `💬 ${pick.name ? `${pick.name}：` : ""}「${pick.quote}」`, mood: "neutral" } : prev));
        await wait(run, 900); // time to read whose answer it is
        const started = Date.now();
        setResult((prev) => (prev ? { ...prev, mood } : prev));
        run.wake = () => stopSpeech();
        if (pick.audioContent) await playUrl(`data:audio/mpeg;base64,${pick.audioContent}`);
        setResult((prev) => (prev ? { ...prev, mood: "neutral" } : prev));
        if (run.aborted) throw ABORT;
        const left = Math.max(2500, pick.say.length * 120) - (Date.now() - started);
        if (!pick.audioContent && left > 0) await wait(run, left);
        await wait(run, 500);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const askCheer = useCallback(
    (payload: any) => {
      const names = (payload?.results || [])
        .filter((r: any) => r?.correct && r.name)
        .sort((a: any, b: any) => (b.points || 0) - (a.points || 0))
        .map((r: any) => String(r.name))
        .slice(0, 3);
      let resolve = () => {};
      const ready = new Promise<void>((r) => (resolve = r));
      s.cheer = { ready, resolve, data: null };
      if (!names.length) return resolve();
      emit("result_cheer", { names, lesson: { language: lesson?.tutor?.language || "en" } })
        .then((res) => {
          if (res?.pending === false) resolve();
        })
        .catch(() => resolve());
    },
    [emit, lesson]
  );

  const runResult = useCallback(async () => {
    const pending = s.pendingResult;
    if (!pending || !lesson) return;
    s.pendingResult = null;
    const { cue, payload, watchLater } = pending;
    if (watchLater) void watch();
    const ask = Autoclass.askOf(cue);
    const warm = Autoclass.unmarked(cue);
    const run: Run = { aborted: false, wake: null };
    s.result = run;
    setStatus("result");
    setLive(null);
    const limit = setTimeout(() => {
      run.aborted = true;
      run.wake?.();
    }, RESULT_MAX_MS + (ask ? ASK_RESULT_EXTRA_MS : 0));
    try {
      player.pause();
      const resultAt = (cue.result as Autoclass.CueResult).at;
      if (player.currentTime > resultAt) player.currentTime = resultAt;
      // A warm-up shows only the answers Tommy reads out by name; with none picked it just plays on.
      if (warm) {
        const h = s.highlights;
        if (h?.cue === cue) await Promise.race([h.ready, wait(run, HIGHLIGHTS_WAIT_MS)]);
        if (!h || h.cue !== cue || !h.picks?.length) {
          s.highlights = null;
          throw ABORT;
        }
      }
      const item = cue.exercise?.items?.[0] || {};
      // An open question's options are its verdicts: got it, partly, not yet.
      const options: string[] = ask ? ["correct", "partial", "incorrect"] : (item.options || []).map((o: any) => String(o?.text || ""));
      const correctIndex = Number(payload.correctIndex) || 0;
      const summary = Autoclass.summarize(payload.results, options.length, correctIndex);
      const lines = warm ? [] : Autoclass.plan(summary, lesson.analysis || {}, (cue.result as Autoclass.CueResult).wrong || {}, s.picker, { questionKey: (cue.result as Autoclass.CueResult).key }).lines;
      // Only the ones who got it right are named: nobody is named for a mistake or a silence.
      const names: string[] = warm ? [] : (payload.results || []).filter((r: any) => r?.correct && r.name).map((r: any) => String(r.name));
      const board = names.length > 0;
      if (board) askCheer(payload);
      setResult({
        kind: warm ? "warm" : ask ? "ask" : "mc",
        tag: warm ? `${ask?.open ? "💬" : "👋"} ${ask?.tag || ""}`.trim() : "",
        answer: ask && !warm ? String(ask.answer || "") : "",
        page: 1,
        question: ask ? ask.question : String(item.title || ""),
        options,
        correctIndex,
        summary,
        names,
        caption: "",
        mood: "neutral",
      });
      await wait(run, 900);
      const sound = (situation: string) => Autoclass.resultSounds(situation).forEach((f) => playEffect(media(f.src), f.volume));
      if (!board) {
        sound(warm ? "warmup" : summary.situation);
        await wait(run, 1100);
        for (const line of lines) await sayLine(run, line, "happy");
        if (ask) await sayHighlights(run, cue, "happy");
        if (!lines.length && !warm) await wait(run, 5000);
      } else {
        // Page 1: how the class answered; the line about how it went waits for page 2.
        const cheer = lines.find((line) => line.kind === summary.situation);
        const first = lines.filter((line) => line !== cheer);
        for (const line of first) await sayLine(run, line, "happy");
        if (!first.length) await wait(run, 4000);
        await wait(run, 500);
        const mood = ["allRight", "singleRight", "mostRight"].includes(summary.situation) ? "excited" : "happy";
        setResult((prev) => (prev ? { ...prev, page: 2, caption: "", mood } : prev));
        sound(summary.situation);
        await wait(run, 1300);
        if (cheer) await sayLine(run, cheer, mood);
        const c = s.cheer;
        s.cheer = null;
        if (c) {
          await Promise.race([c.ready, wait(run, CHEER_WAIT_MS)]);
          if (c.data) await sayLine(run, { text: c.data.say, url: c.data.audioContent ? `data:audio/mpeg;base64,${c.data.audioContent}` : "" }, mood);
        }
        if (ask) await sayHighlights(run, cue, mood);
        if (!cheer) await wait(run, 3500);
        await wait(run, 2200); // time to find your own name
      }
      await wait(run, 600);
    } catch (err) {
      if (err !== ABORT) console.warn("autoclass: results", err);
    }
    clearTimeout(limit);
    stopSpeech();
    s.result = null;
    setResult(null);
    if (!s.ended) {
      setStatus("playing");
      player.play();
    }
  }, [lesson, player, askCheer, sayLine, sayHighlights, media, watch]);

  // ---- The video loop (watchForCue) ----
  useEffect(() => {
    if (!lesson) return;
    const timer = setInterval(() => {
      if (!s.started || s.ended) return;
      const cue = lesson.cues[s.cueIndex];
      const step = Autoclass.classStep({
        time: player.currentTime,
        playing: player.playing,
        cue,
        busy: !!s.quiz || !!s.result,
        previewing: !!s.preview,
        resultAt: s.pendingResult ? (s.pendingResult.cue.result as Autoclass.CueResult).at : null,
      });
      if (step.kind === "preview") startPreview(step.cue);
      else if (step.kind === "dropResult") s.pendingResult = null;
      else if (step.kind === "result") void runResult();
      else if (step.kind === "pause") {
        player.pause();
        player.currentTime = step.cue.at;
        void runCue(step.cue);
      }
    }, TICK_MS);
    const sub = player.addListener("playToEnd", () => {
      if (s.ended || !s.started) return;
      s.ended = true;
      setStatus("ended");
      setLive(null);
      emit("end_room_exercise", { exerciseId: Autoclass.watchExercise(lesson).id, exerciseType: "video" }).catch(() => {});
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [lesson, player, startPreview, runResult, runCue, emit]);

  const start = useCallback(async () => {
    if (!lesson || s.started) return;
    try {
      await emit("start_next_exercise", { exercise: Autoclass.watchExercise(lesson) });
    } catch (err: any) {
      setError(String(err?.message || err));
      return;
    }
    s.started = true;
    s.cueIndex = 0;
    player.currentTime = 0;
    player.play();
    setStatus("playing");
  }, [lesson, emit, player]);

  // "Skip": a results page ends now; a question closes with what is in.
  const skip = useCallback(() => {
    if (s.result) {
      s.result.aborted = true;
      s.result.wake?.();
      return;
    }
    const run = s.quiz;
    if (run?.kind === "ask") finishAsk(run.cue, false);
    else if (run) {
      emit("end_room_exercise", { exerciseId: run.cue.exercise?.id, exerciseType: "mcquiz" }).catch(() => {});
      finishCue(null);
    }
  }, [emit, finishCue, finishAsk]);

  const togglePause = useCallback(() => {
    if (s.quiz || s.result || !s.started || s.ended) return;
    if (player.playing) player.pause();
    else player.play();
    setPaused(!player.playing);
  }, [player]);

  // Leaving the screen: the video and Tommy stop, the phones go back to waiting.
  const stop = useCallback(async () => {
    s.ended = true;
    if (s.result) {
      s.result.aborted = true;
      s.result.wake?.();
    }
    const run = s.quiz;
    if (run?.kind === "ask") {
      if (run.timer) clearInterval(run.timer);
      if (run.finishTimer) clearTimeout(run.finishTimer);
      if (run.capTimer) clearTimeout(run.capTimer);
      if (!run.closing) emit("close_openanswer_window").catch(() => {});
    }
    s.quiz = null;
    player.pause();
    stopSpeech();
    if (s.started) await emit("end_room_exercise", { exerciseId: Autoclass.watchExercise(lesson).id, exerciseType: "video" }).catch(() => {});
  }, [player, emit, lesson]);

  return { lesson, error, status, live, result, totals, paused, start, skip, togglePause, stop };
}
