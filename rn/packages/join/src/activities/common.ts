// Shared by the activity hooks: acks with a time limit, and one recording at a time.
import { useCallback, useEffect, useRef, useState } from "react";
import type { AckResult, RoomSocket } from "@lango/core";
import type { Recorder } from "../audio/types.ts";
import type { Recording } from "../audio/wav.ts";

export function emitAck(socket: RoomSocket, event: string, data: Record<string, unknown>, timeoutMs: number): Promise<AckResult> {
  return new Promise((resolve) => {
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      resolve({ ok: false, errorCode: "timeout" });
    }, timeoutMs);
    socket.emit(event, data, (res) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(res || { ok: false });
    });
  });
}

export type RecordPhase = "idle" | "starting" | "recording" | "sending";
export type RecordFinish =
  | { ok: true; recording: Recording; timedOut: boolean }
  | { ok: false; reason: "tooShort" | "noAudio" | "micError"; message?: string };

// A level above this means the phone hears a voice.
const HEARD_LEVEL = 0.012;

// Start/stop around a Recorder, with the shortest and longest answer each
// exercise allows. onLimit runs when the longest is reached.
export function useRecording(recorder: Recorder, { minMs, maxMs }: { minMs: number; maxMs: number }) {
  const [phase, setPhase] = useState<RecordPhase>("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [limitMs, setLimitMs] = useState(maxMs);
  const [level, setLevel] = useState(0);
  // Nothing heard for three seconds: the screen asks to speak up.
  const [quiet, setQuiet] = useState(false);
  const startedAt = useRef(0);
  const heard = useRef(false);
  const timers = useRef<{ tick?: ReturnType<typeof setInterval>; limit?: ReturnType<typeof setTimeout> }>({});
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const clear = () => {
    clearInterval(timers.current.tick);
    clearTimeout(timers.current.limit);
    timers.current = {};
  };

  const cancel = useCallback(() => {
    clear();
    // The microphone is shared (asking Tommy, answering): only stop it if this one is using it.
    if (phaseRef.current !== "idle" && recorder.isRecording()) recorder.cancel();
    setPhase("idle");
    setLevel(0);
    setQuiet(false);
  }, [recorder]);

  useEffect(() => cancel, [cancel]);

  const finish = useCallback(
    async (timedOut = false): Promise<RecordFinish> => {
      clear();
      setLevel(0);
      setQuiet(false);
      if (!recorder.isRecording()) {
        setPhase("idle");
        return { ok: false, reason: "noAudio" };
      }
      if (Date.now() - startedAt.current < minMs) {
        recorder.cancel();
        setPhase("idle");
        return { ok: false, reason: "tooShort" };
      }
      setPhase("sending");
      try {
        const recording = await recorder.stop();
        return { ok: true, recording, timedOut };
      } catch (err: any) {
        setPhase("idle");
        return { ok: false, reason: "noAudio", message: err?.message };
      }
    },
    [recorder, minMs]
  );

  const start = useCallback(
    async (onLimit: () => void, limit = maxMs): Promise<RecordFinish | null> => {
      if (phaseRef.current !== "idle") return null;
      setPhase("starting");
      try {
        await recorder.start();
      } catch (err: any) {
        setPhase("idle");
        return { ok: false, reason: "micError", message: err?.message };
      }
      const cap = Math.max(minMs, Math.min(maxMs, limit));
      startedAt.current = Date.now();
      heard.current = false;
      setLimitMs(cap);
      setElapsedMs(0);
      setPhase("recording");
      timers.current.tick = setInterval(() => {
        const elapsed = Date.now() - startedAt.current;
        const now = recorder.level();
        if (now > HEARD_LEVEL) heard.current = true;
        setElapsedMs(elapsed);
        setLevel(now);
        setQuiet(!heard.current && elapsed > 3000);
      }, 120);
      timers.current.limit = setTimeout(onLimit, cap);
      return null;
    },
    [recorder, minMs, maxMs]
  );

  // The caller sets idle once the server has the answer (or turned it down).
  const sent = useCallback(() => setPhase("idle"), []);

  return { phase, phaseRef, elapsedMs, limitMs, level, quiet, start, finish, cancel, sent };
}

export function recordErrorKey(result: Extract<RecordFinish, { ok: false }>): string {
  if (result.reason === "tooShort") return "buzzin.holdLonger";
  if (result.reason === "micError") return "buzzin.micError";
  return "buzzin.noAudio";
}
