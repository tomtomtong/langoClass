// Runs an MC / Fast MC exercise from the big screen (public/host-room-quiz.js):
//   start_next_exercise -> create_room_game -> start_room_game,
//   Tommy reads each question (question_tts) and the host says when he is done,
//   Next shows who got it right, then the next question, and at the end the
//   exercise is marked done in the host's progress so the next section opens.
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import {
  HOST_QUIZ_EVENTS,
  createServerClock,
  hostQuizReducer,
  initialHostQuizState,
  quizFromExercise,
  type CmsExercise,
  type HostQuizState,
} from "@lango/core";
import { playSpeech, stopSpeech } from "./audio/playSpeech";
import type { ExerciseRun } from "./useExerciseRun.ts";

export type HostQuiz = {
  state: HostQuizState;
  busy: boolean;
  clock: ReturnType<typeof createServerClock>;
  // Resolves to "" when it started, or what went wrong.
  start(exercise: CmsExercise, sectionId: number | null): Promise<string>;
  next(): void;
};

export function useHostQuiz(run: ExerciseRun): HostQuiz {
  const { socket, roomId } = run;
  const [state, dispatch] = useReducer(hostQuizReducer, undefined, initialHostQuizState);
  const [busy, setBusy] = useState(false);
  const clock = useMemo(() => createServerClock(), []);
  const ttsToken = useRef(0);
  // Only a quiz started here listens: an autoclass lesson runs its own questions in the same room.
  const active = useRef(false);

  useEffect(
    () =>
      run.onReset(() => {
        ttsToken.current += 1;
        active.current = false;
        dispatch({ type: "reset" });
      }),
    [run.onReset]
  );

  // Room events -> reducer; Tommy's voice -> speakers -> question_tts_done.
  useEffect(() => {
    const off: (() => void)[] = [];
    for (const event of HOST_QUIZ_EVENTS) {
      const fn = (data: any) => {
        if (!active.current) return;
        if (data?.serverNow) clock.note(data.serverNow);
        if (event === "question_speaking" || event === "question_start") {
          ttsToken.current += 1;
          if (event === "question_start") stopSpeech();
        }
        dispatch({ type: "event", event, data });
      };
      socket.on(event, fn);
      off.push(() => socket.off(event, fn));
    }
    const onTts = async (data: any) => {
      if (!active.current) return;
      const token = ++ttsToken.current;
      try {
        await playSpeech(String(data?.audioContent || ""), String(data?.format || "mp3"));
      } catch {
        /* the room opens answers by itself after a wait */
      }
      if (token !== ttsToken.current) return;
      socket.emit("question_tts_done", { roomId, questionIndex: data?.questionIndex }, () => {});
    };
    socket.on("question_tts", onTts);
    off.push(() => socket.off("question_tts", onTts));
    return () => off.forEach((fn) => fn());
  }, [socket, roomId, clock]);

  // A finished quiz counts in the host's progress.
  useEffect(() => {
    if (state.phase === "finished") run.markDone();
  }, [state.phase, run.markDone]);

  const start = useCallback(
    async (exercise: CmsExercise, sectionId: number | null) => {
      const quiz = quizFromExercise(exercise);
      if (!quiz?.questions.length) {
        return "No quiz questions in this exercise.";
      }
      setBusy(true);
      try {
        await run.begin(exercise, sectionId);
        active.current = true;
        dispatch({ type: "started", fastMode: quiz.fastMode, total: quiz.questions.length });
        const created = await run.emit("create_room_game", { quiz });
        if (!created?.ok) throw new Error(String(created?.error || "Could not start the quiz."));
        const started = await run.emit("start_room_game");
        if (!started?.ok) throw new Error(String(started?.error || "Could not start the quiz."));
        return "";
      } catch (err: any) {
        await run.end().catch(() => null);
        return String(err?.message || err);
      } finally {
        setBusy(false);
      }
    },
    [run.begin, run.emit, run.end]
  );

  const next = useCallback(() => {
    if (state.phase !== "results") return;
    if (state.resultsStep === 1) {
      dispatch({ type: "revealBoard" });
      return;
    }
    socket.emit("next_question", { roomId }, () => {});
  }, [state.phase, state.resultsStep, socket, roomId]);

  return { state, busy, clock, start, next };
}
