// Runs an MC / Fast MC exercise from the big screen (public/host.js
// launchHostExercise + public/host-room-quiz.js):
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
  type AckResult,
  type ClassItem,
  type CmsExercise,
  type CourseSummary,
  type HostApi,
  type HostQuizState,
  type RoomSocket,
} from "@lango/core";
import { playSpeech, stopSpeech } from "./audio/playSpeech";

// Students see the section card for about this long before the quiz begins (host.js transitionWaitMs).
const START_GAP_MS = 1200;

export type RunningExercise = { exercise: CmsExercise; sectionId: number | null };

export type HostQuiz = {
  state: HostQuizState;
  running: RunningExercise | null;
  busy: boolean;
  error: string;
  clock: ReturnType<typeof createServerClock>;
  start(exercise: CmsExercise, sectionId: number | null): Promise<boolean>;
  next(): void;
  // End the exercise for everyone (also when it finished) and go back to the sections.
  close(): Promise<void>;
};

export function useHostQuiz({
  socket,
  roomId,
  api,
  classItem,
  course,
  onProgress,
}: {
  socket: RoomSocket;
  roomId: string;
  api: HostApi;
  classItem: ClassItem | null;
  course: CourseSummary | null;
  onProgress?: () => void;
}): HostQuiz {
  const [state, dispatch] = useReducer(hostQuizReducer, undefined, initialHostQuizState);
  const [running, setRunning] = useState<RunningExercise | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const clock = useMemo(() => createServerClock(), []);
  const ttsToken = useRef(0);
  const ctx = useRef({ running, classItem, course });
  ctx.current = { running, classItem, course };

  const emit = useCallback(
    (event: string, data: Record<string, unknown> = {}) =>
      new Promise<AckResult>((resolve) => socket.emit(event, { roomId, ...data }, (res: AckResult) => resolve(res))),
    [socket, roomId]
  );

  // Room events -> reducer; Tommy's voice -> speakers -> question_tts_done.
  useEffect(() => {
    const off: (() => void)[] = [];
    for (const event of HOST_QUIZ_EVENTS) {
      const fn = (data: any) => {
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

  // A finished exercise counts in the host's progress (host.js markHostExerciseCompleted).
  const savedFor = useRef<string>("");
  useEffect(() => {
    const { running: now, classItem: cls, course: crs } = ctx.current;
    if (state.phase !== "finished" || !now || !cls || !crs) return;
    const key = `${roomId}:${now.exercise.id}`;
    if (savedFor.current === key) return;
    savedFor.current = key;
    api
      .saveProgress(cls.id, crs.id, {
        completedExerciseIds: [Number(now.exercise.id)],
        lastExerciseId: Number(now.exercise.id),
        ...(now.sectionId != null ? { lastSectionId: now.sectionId, visitedSectionIds: [now.sectionId] } : {}),
      })
      .then(() => onProgress?.(), () => {});
  }, [state.phase, roomId, api, onProgress]);

  const start = useCallback(
    async (exercise: CmsExercise, sectionId: number | null) => {
      const quiz = quizFromExercise(exercise);
      if (!quiz?.questions.length) {
        setError("No quiz questions in this exercise.");
        return false;
      }
      setBusy(true);
      setError("");
      try {
        if (ctx.current.running) await emit("end_room_exercise", { exerciseId: ctx.current.running.exercise.id, exerciseType: ctx.current.running.exercise.type });
        const next = await emit("start_next_exercise", { exercise, course: ctx.current.course });
        if (!next?.ok) throw new Error(String(next?.error || "Could not start the exercise."));
        savedFor.current = "";
        setRunning({ exercise, sectionId });
        dispatch({ type: "started", fastMode: quiz.fastMode, total: quiz.questions.length });
        await new Promise((r) => setTimeout(r, START_GAP_MS));
        const created = await emit("create_room_game", { quiz });
        if (!created?.ok) throw new Error(String(created?.error || "Could not start the quiz."));
        const started = await emit("start_room_game");
        if (!started?.ok) throw new Error(String(started?.error || "Could not start the quiz."));
        return true;
      } catch (err: any) {
        setError(String(err?.message || err));
        setRunning(null);
        dispatch({ type: "reset" });
        return false;
      } finally {
        setBusy(false);
      }
    },
    [emit]
  );

  const next = useCallback(() => {
    if (state.phase !== "results") return;
    if (state.resultsStep === 1) {
      dispatch({ type: "revealBoard" });
      return;
    }
    socket.emit("next_question", { roomId }, () => {});
  }, [state.phase, state.resultsStep, socket, roomId]);

  const close = useCallback(async () => {
    ttsToken.current += 1;
    stopSpeech();
    const now = ctx.current.running;
    if (now) await emit("end_room_exercise", { exerciseId: now.exercise.id, exerciseType: now.exercise.type });
    setRunning(null);
    dispatch({ type: "reset" });
  }, [emit]);

  // A new room (another class) starts clean.
  useEffect(() => {
    stopSpeech();
    setRunning(null);
    dispatch({ type: "reset" });
  }, [roomId]);

  return { state, running, busy, error, clock, start, next, close };
}
