// Buzz In from the big screen (public/host-room-quiz.js):
//   start_buzzin_round -> Tommy reads the topic (audio in the ack) ->
//   the teacher taps Get ready (open_buzzin_join) -> the first student to buzz
//   is called on (Tommy's announcement, then buzzin_announcement_done) ->
//   the student records, the room marks it, the host plays the recording and
//   Tommy's feedback -> the teacher lets them try again or not ->
//   next question, Lucky Draw when nobody buzzed, or Finish.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  HOST_BUZZ_EVENTS,
  createServerClock,
  hostBuzzStage,
  latestBuzzResponse,
  responseKey,
  type CmsExercise,
  type HostBuzzPayload,
  type HostBuzzStage,
} from "@lango/core";
import { playSpeech, stopSpeech } from "./audio/playSpeech";
import type { ExerciseRun } from "./useExerciseRun.ts";

export type HostBuzz = {
  payload: HostBuzzPayload | null;
  stage: HostBuzzStage;
  busy: boolean;
  error: string;
  answerShown: boolean;
  clock: ReturnType<typeof createServerClock>;
  // Resolves to "" when it started, or what went wrong.
  start(exercise: CmsExercise, sectionId: number | null): Promise<string>;
  openJoin(): Promise<void>;
  luckyDraw(): Promise<void>;
  retry(accept: boolean): Promise<void>;
  nextQuestion(): Promise<void>;
  showAnswer(): void;
  replay(): void;
};

export function useHostBuzz(run: ExerciseRun): HostBuzz {
  const { socket } = run;
  const [payload, setPayload] = useState<HostBuzzPayload | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [answerShown, setAnswerShown] = useState(false);
  const [reviewed, setReviewed] = useState<Set<string>>(() => new Set());
  const clock = useMemo(() => createServerClock(), []);
  const roundRef = useRef<HostBuzzPayload["roundId"]>(undefined);
  const announced = useRef(new Set<string>());
  const reviewing = useRef(new Set<string>());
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
    announced.current.clear();
    reviewing.current.clear();
    setReviewed(new Set());
    setPayload(null);
    setSpeaking(false);
    setBusy(false);
    setError("");
    setAnswerShown(false);
  }, []);
  useEffect(() => run.onReset(reset), [run.onReset, reset]);

  useEffect(() => {
    const off = HOST_BUZZ_EVENTS.map((event) => {
      socket.on(event, apply);
      return () => socket.off(event, apply);
    });
    return () => off.forEach((fn) => fn());
  }, [socket, apply]);

  // Tommy calls on the student; their Record button waits until he is done.
  useEffect(() => {
    const a = payload?.answerAnnouncement;
    if (!payload?.announcementPending || !a?.audio) return;
    const key = `${payload.roundId}:${a.playerId}`;
    if (announced.current.has(key)) return;
    announced.current.add(key);
    const mine = token.current;
    playSpeech(a.audio, a.format || "mp3")
      .catch(() => {})
      .then(() => {
        if (mine === token.current) socket.emit("buzzin_announcement_done", { roomId: run.roomId }, () => {});
      });
  }, [payload, socket, run.roomId]);

  // A marked answer: play what the student said, then Tommy's feedback.
  const review = useCallback(async (entry: any, force = false) => {
    const key = responseKey(entry);
    if (!force && reviewing.current.has(key)) return;
    reviewing.current.add(key);
    const mine = token.current;
    try {
      if (entry.responseAudio) await playSpeech(entry.responseAudio, entry.responseAudioFormat || "webm");
      if (mine !== token.current) return;
      if (entry.analysisAudio) await playSpeech(entry.analysisAudio, entry.analysisAudioFormat || "mp3");
    } catch {
      /* the screen still moves on */
    }
    if (mine === token.current) setReviewed((prev) => new Set(prev).add(key));
  }, []);
  useEffect(() => {
    const latest = latestBuzzResponse(payload);
    if (latest && latest.analysisStatus && latest.analysisStatus !== "pending") void review(latest);
  }, [payload, review]);

  const speakTopic = useCallback(async (ack: any) => {
    apply(ack);
    const mine = token.current;
    if (ack?.topicAudio) await playSpeech(ack.topicAudio, ack.topicAudioFormat || "mp3").catch(() => {});
    if (mine === token.current) setSpeaking(false);
  }, [apply]);

  const call = useCallback(
    async (event: string, data: Record<string, unknown> = {}) => {
      setBusy(true);
      setError("");
      try {
        const res: any = await run.emit(event, data);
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
        const res: any = await run.emit("start_buzzin_round");
        if (!res?.ok) throw new Error(String(res?.error || "Could not start Buzz In."));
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

  const openJoin = useCallback(async () => {
    const res = await call("open_buzzin_join");
    if (res) apply(res);
  }, [call, apply]);

  const luckyDraw = useCallback(async () => {
    const res = await call("buzzin_lucky_draw");
    if (!res) return;
    apply(res);
    // Tommy's "you're up" for the drawn student comes in the ack.
    if (res.announcementAudio && res.winner?.playerId) {
      const key = `${res.roundId}:${res.winner.playerId}`;
      if (!announced.current.has(key)) {
        announced.current.add(key);
        const mine = token.current;
        await playSpeech(res.announcementAudio, res.announcementAudioFormat || "mp3").catch(() => {});
        if (mine === token.current) socket.emit("buzzin_announcement_done", { roomId: run.roomId }, () => {});
      }
    }
  }, [call, apply, socket, run.roomId]);

  const retry = useCallback(async (accept: boolean) => {
    const res = await call("buzzin_retry_choice", { accept });
    if (res) apply(res);
  }, [call, apply]);

  const nextQuestion = useCallback(async () => {
    token.current += 1;
    stopSpeech();
    setSpeaking(true);
    const res = await call("next_buzzin_question");
    if (res) void speakTopic(res);
    else setSpeaking(false);
  }, [call, speakTopic]);

  const replay = useCallback(() => {
    const latest = latestBuzzResponse(payload);
    if (latest) void review(latest, true);
  }, [payload, review]);

  const stage = hostBuzzStage(payload, { speaking, reviewed: (k) => reviewed.has(k) });
  return { payload, stage, busy, error, answerShown, clock, start, openJoin, luckyDraw, retry, nextQuestion, showAnswer: () => setAnswerShown(true), replay };
}
