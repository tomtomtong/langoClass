// Everyone Answers from the big screen (public/host-open-answer.js):
// Tommy reads the question, the teacher opens a timed window, every student
// records an answer, and the board fills in as each answer is marked.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HOST_OPEN_EVENTS, createServerClock, type CmsExercise, type HostOpenPayload, type HostOpenResponse } from "@lango/core";
import { playSpeech, stopSpeech } from "./audio/playSpeech";
import type { ExerciseRun } from "./useExerciseRun.ts";

export type HostOpen = {
  payload: HostOpenPayload | null;
  speaking: boolean;
  busy: boolean;
  error: string;
  answerShown: boolean;
  clock: ReturnType<typeof createServerClock>;
  // Resolves to "" when it started, or what went wrong.
  start(exercise: CmsExercise, sectionId: number | null): Promise<string>;
  openWindow(): Promise<void>;
  closeWindow(): Promise<void>;
  nextQuestion(): Promise<void>;
  showAnswer(): void;
  play(entry: HostOpenResponse): void;
};

export function useHostOpen(run: ExerciseRun): HostOpen {
  const { socket } = run;
  const [payload, setPayload] = useState<HostOpenPayload | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [answerShown, setAnswerShown] = useState(false);
  const clock = useMemo(() => createServerClock(), []);
  const roundRef = useRef<HostOpenPayload["roundId"]>(undefined);
  const token = useRef(0);

  const apply = useCallback((next: any) => {
    if (!next || next.roundId == null) return;
    if (next.serverNow) clock.note(next.serverNow);
    if (next.roundId !== roundRef.current) {
      roundRef.current = next.roundId;
      setAnswerShown(false);
    }
    setPayload(next);
  }, [clock]);

  const reset = useCallback(() => {
    token.current += 1;
    roundRef.current = undefined;
    setPayload(null);
    setSpeaking(false);
    setBusy(false);
    setError("");
    setAnswerShown(false);
  }, []);
  useEffect(() => run.onReset(reset), [run.onReset, reset]);

  useEffect(() => {
    const off = HOST_OPEN_EVENTS.map((event) => {
      socket.on(event, apply);
      return () => socket.off(event, apply);
    });
    return () => off.forEach((fn) => fn());
  }, [socket, apply]);

  const speakTopic = useCallback(async (ack: any) => {
    apply(ack);
    const mine = token.current;
    if (ack?.topicAudio) await playSpeech(ack.topicAudio, ack.topicAudioFormat || "mp3").catch(() => {});
    if (mine === token.current) setSpeaking(false);
  }, [apply]);

  const call = useCallback(
    async (event: string) => {
      setBusy(true);
      setError("");
      try {
        const res: any = await run.emit(event);
        if (!res?.ok) throw new Error(String(res?.error || "Request failed."));
        return res;
      } catch (err: any) {
        setError(String(err?.message || err));
        return null;
      } finally {
        setBusy(false);
      }
    },
    [run.emit]
  );

  const start = useCallback(
    async (exercise: CmsExercise, sectionId: number | null) => {
      setBusy(true);
      setError("");
      try {
        await run.begin(exercise, sectionId);
        setSpeaking(true);
        const res: any = await run.emit("start_openanswer_round");
        if (!res?.ok) throw new Error(String(res?.error || "Could not start the question."));
        void speakTopic(res);
        return "";
      } catch (err: any) {
        await run.end().catch(() => null);
        return String(err?.message || err);
      } finally {
        setBusy(false);
      }
    },
    [run.begin, run.emit, run.end, speakTopic]
  );

  const openWindow = useCallback(async () => {
    const res = await call("open_openanswer_window");
    if (res) apply(res);
  }, [call, apply]);

  const closeWindow = useCallback(async () => {
    const res = await call("close_openanswer_window");
    if (res) apply(res);
  }, [call, apply]);

  const nextQuestion = useCallback(async () => {
    token.current += 1;
    stopSpeech();
    setSpeaking(true);
    const res = await call("next_openanswer_question");
    if (res) void speakTopic(res);
    else setSpeaking(false);
  }, [call, speakTopic]);

  const play = useCallback((entry: HostOpenResponse) => {
    if (entry.responseAudio) void playSpeech(entry.responseAudio, entry.responseAudioFormat || "webm").catch(() => {});
  }, []);

  return { payload, speaking, busy, error, answerShown, clock, start, openWindow, closeWindow, nextQuestion, showAnswer: () => setAnswerShown(true), play };
}
