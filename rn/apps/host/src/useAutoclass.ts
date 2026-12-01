// Runs an autoclass lesson on the big screen (public/autoclass.js), first part: the lesson video
// and its multiple-choice questions.
//   The video plays; from a question's previewAt the phones see it (view only) while Tommy reads it
//   on the video; at `at` the video pauses and answers open; when they are in, the phones go back
//   to "watch the big screen" and the video plays on into the reveal; at result.at it pauses once
//   more for the results page (how the class answered, then who got it right) while Tommy says a
//   few recorded lines; then the lesson goes on. At the end: the class's points.
// Polls, spelling races, "say it with me", warm-ups and Ask Tommy come in later parts: for now the
// video simply plays on through them.
import { useCallback, useEffect, useRef, useState } from "react";
import type { VideoPlayer } from "expo-video";
import { Autoclass, createServerClock, quizFromExercise, type LeaderboardRow, type RoomSocket } from "@lango/core";
import { playEffect, playUrl, stopSpeech } from "./audio/playSpeech";

const RESULT_HOLD_MS = 1500;
const CLOSE_WAIT_MS = 3000;
const CHEER_WAIT_MS = 6000;
const RESULT_MAX_MS = 60_000;
const TICK_MS = 100;
const POP_SOUND = "/assets/soundeffect/user_click.mp3";

export type Live = { answered: number; total: number; endsAt: number | null; everyone: boolean };
export type ResultView = {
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
const ABORT = new Error("aborted");

export function useAutoclass({
  socket,
  roomId,
  lessonOrigin,
  lessonId,
  player,
}: {
  socket: RoomSocket;
  roomId: string;
  lessonOrigin: string;
  lessonId: string;
  player: VideoPlayer;
}) {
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
    quiz: null as null | { cue: Autoclass.Cue; done: boolean; answered: number; everyone: boolean },
    preview: null as null | { cue: Autoclass.Cue; speaking: any; failed: boolean; starting: Promise<void> },
    pendingResult: null as null | { cue: Autoclass.Cue; payload: any },
    result: null as null | Run,
    totals: new Map<string, { name: string; score: number }>(),
    started: false,
    ended: false,
    picker: Autoclass.makePicker(),
    cheer: null as null | { ready: Promise<void>; resolve: () => void; data: any },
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

  const finishCue = useCallback(
    (payload: any) => {
      const cue = s.quiz?.cue;
      if (!cue) return;
      s.quiz = null;
      s.cueIndex += 1;
      const results = payload?.results || [];
      s.pendingResult = cue.result && results.length ? { cue, payload } : null;
      void watch();
      setStatus("playing");
      setLive((prev) => (prev ? { ...prev, endsAt: null } : prev));
      setTimeout(() => {
        if (s.ended) return;
        player.currentTime = cue.resumeAt ?? cue.at;
        player.play();
        setTimeout(() => {
          if (!s.quiz) setLive(null);
        }, 6000);
      }, RESULT_HOLD_MS);
    },
    [player, watch]
  );

  const runCue = useCallback(
    async (cue: Autoclass.Cue) => {
      if (Autoclass.cueKind(cue) !== "mc") {
        // Not in the app yet: the lesson plays on.
        s.cueIndex += 1;
        player.play();
        return;
      }
      const pre = s.preview?.cue === cue && !s.preview.failed ? s.preview : null;
      s.preview = null;
      s.quiz = { cue, done: false, answered: 0, everyone: false };
      setStatus("question");
      setLive({ answered: 0, total: 0, endsAt: null, everyone: false });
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
    [player, socket, roomId, startGame, finishCue]
  );

  useEffect(() => {
    // The video already shows the question, so answers open without waiting for a reading; a
    // question the phones already see waits for the page to pause.
    const onSpeaking = (data: any) => {
      if (s.preview && !s.quiz) {
        s.preview.speaking = data;
        return;
      }
      if (s.quiz) socket.emit("question_tts_done", { roomId, questionIndex: data?.questionIndex }, () => {});
    };
    const onStart = (data: any) => {
      if (!s.quiz) return;
      clock.note(data?.serverNow);
      setLive((prev) => ({ answered: 0, total: prev?.total || 0, everyone: false, endsAt: clock.deadline(data?.endsAt, data?.timeLimit || 15) }));
    };
    const onCount = ({ answered = 0, total = 0 }: any = {}) => {
      const run = s.quiz;
      if (!run || !total) return;
      // A pop for each answer; a fanfare when the last one is in.
      const everyone = answered >= total;
      if (everyone && !run.everyone) for (const sound of Autoclass.resultSounds("everyoneIn")) playEffect(media(sound.src), sound.volume);
      else if (!everyone && answered > run.answered) playEffect(media(POP_SOUND), 0.6);
      run.answered = answered;
      run.everyone = everyone;
      setLive((prev) => ({ answered, total, everyone, endsAt: prev?.endsAt ?? null }));
    };
    const onResults = (payload: any) => {
      const run = s.quiz;
      if (!run || run.done) return;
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
    return () => {
      socket.off("question_speaking", onSpeaking);
      socket.off("question_start", onStart);
      socket.off("answer_count", onCount);
      socket.off("question_results", onResults);
      socket.off("result_cheer", onCheer);
    };
  }, [socket, roomId, emit, clock, finishCue, media]);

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
    const { cue, payload } = pending;
    const run: Run = { aborted: false, wake: null };
    s.result = run;
    setStatus("result");
    setLive(null);
    const limit = setTimeout(() => {
      run.aborted = true;
      run.wake?.();
    }, RESULT_MAX_MS);
    try {
      player.pause();
      const resultAt = (cue.result as Autoclass.CueResult).at;
      if (player.currentTime > resultAt) player.currentTime = resultAt;
      const item = cue.exercise?.items?.[0] || {};
      const options: string[] = (item.options || []).map((o: any) => String(o?.text || ""));
      const correctIndex = Number(payload.correctIndex) || 0;
      const summary = Autoclass.summarize(payload.results, options.length, correctIndex);
      const lines = Autoclass.plan(summary, lesson.analysis || {}, (cue.result as Autoclass.CueResult).wrong || {}, s.picker, { questionKey: (cue.result as Autoclass.CueResult).key }).lines;
      // Only the ones who got it right are named: nobody is named for a mistake or a silence.
      const names: string[] = (payload.results || []).filter((r: any) => r?.correct && r.name).map((r: any) => String(r.name));
      const board = names.length > 0;
      if (board) askCheer(payload);
      setResult({ page: 1, question: String(item.title || ""), options, correctIndex, summary, names, caption: "", mood: "neutral" });
      await wait(run, 900);
      const sound = (situation: string) => Autoclass.resultSounds(situation).forEach((f) => playEffect(media(f.src), f.volume));
      if (!board) {
        sound(summary.situation);
        await wait(run, 1100);
        for (const line of lines) await sayLine(run, line, "happy");
        if (!lines.length) await wait(run, 5000);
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
  }, [lesson, player, askCheer, sayLine, media]);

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
    if (s.quiz) {
      emit("end_room_exercise", { exerciseId: s.quiz.cue.exercise?.id, exerciseType: "mcquiz" }).catch(() => {});
      finishCue(null);
    }
  }, [emit, finishCue]);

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
    player.pause();
    stopSpeech();
    if (s.started) await emit("end_room_exercise", { exerciseId: Autoclass.watchExercise(lesson).id, exerciseType: "video" }).catch(() => {});
  }, [player, emit, lesson]);

  return { lesson, error, status, live, result, totals, paused, start, skip, togglePause, stop };
}
