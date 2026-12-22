// "Everyone answers": every student records a spoken answer while the window
// is open (worker/room-open-answer.js; join-open-answer.js).
import { useCallback, useEffect, useRef, useState } from "react";
import { openAnswerTurn, type OpenAnswerMine, type OpenAnswerPayload, type PlayerState, type RoomSocket } from "@lango/core";
import type { Recorder } from "../audio/types.ts";
import { emitAck, recordErrorKey, useRecording } from "./common.ts";

const EVENTS = ["openanswer_opened", "openanswer_update", "openanswer_closed", "openanswer_result"];
const SUBMIT_ACK_MS = 60000;

type ServerClock = { note(serverNow: unknown): void; toLocal(serverTime: unknown): number };

export function useOpenAnswer(session: RoomSocket, state: PlayerState, recorder: Recorder, clock: ServerClock) {
  const active = state.screen.name === "activity" && state.screen.kind === "openAnswer";
  const seat = state.seat;
  const [round, setRound] = useState<OpenAnswerPayload | null>(null);
  const [mine, setMine] = useState<OpenAnswerMine | null>(null);
  const [messageKey, setMessageKey] = useState("");
  const [now, setNow] = useState(Date.now());
  const rec = useRecording(recorder, { minMs: 600, maxMs: 30000 });
  const roundRef = useRef<OpenAnswerPayload | null>(null);

  const apply = useCallback(
    (payload: OpenAnswerPayload | null) => {
      if (!payload || payload.roundId == null) return;
      clock.note(payload.serverNow);
      const fresh = roundRef.current?.roundId !== payload.roundId;
      if (fresh) {
        // A new question: whatever was recorded for the last one is gone.
        rec.cancel();
        setMessageKey("");
        setMine(null);
      }
      const { mine: nextMine, ...rest } = payload;
      const merged = { ...(fresh ? {} : roundRef.current || {}), ...rest };
      roundRef.current = merged;
      setRound(merged);
      if (nextMine) setMine(nextMine);
    },
    [clock, rec.cancel]
  );

  useEffect(() => {
    session.on("openanswer_round_started", apply);
    EVENTS.forEach((event) => session.on(event, apply));
    return () => {
      session.off("openanswer_round_started", apply);
      EVENTS.forEach((event) => session.off(event, apply));
    };
  }, [session, apply]);

  const submitLater = useRef<(timedOut?: boolean) => Promise<void>>(async () => {});
  useEffect(() => {
    if (!active || !seat) {
      if (!active) {
        // The screen moved on while the student was still speaking (a slow phone, a quick class):
        // send what they said, the room takes it a few seconds after time is up.
        if (rec.phaseRef.current === "recording") void submitLater.current(true);
        else rec.cancel();
        roundRef.current = null;
        setRound(null);
        setMine(null);
      }
      return;
    }
    const ask = () =>
      session.emit("get_openanswer_state", { roomId: seat.roomId }, (res) => {
        if (res?.ok && res.active) apply(res as OpenAnswerPayload);
      });
    ask();
    session.on("reconnect", ask);
    return () => {
      session.off("reconnect", ask);
    };
  }, [active, seat, session, apply, rec.cancel]);

  const answering = round?.phase === "answering";
  // A role-play turn: only the picked student records, the others listen (worker/room-open-answer.js).
  const myId = seat?.userId ?? null;
  const turn = openAnswerTurn(round, myId);
  useEffect(() => {
    if (!answering) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [answering]);
  const remainingMs = answering ? Math.max(0, clock.toLocal(round?.endsAt) - now) : 0;

  const submit = useCallback(
    async (timedOut = false) => {
      const result = await rec.finish(timedOut);
      if (!result.ok) {
        setMessageKey(recordErrorKey(result));
        return;
      }
      setMessageKey(timedOut ? "buzzin.timeLimitSubmit" : "buzzin.submitting");
      // Tell the big screen this recording is on its way (its words reach the host only after they are written down).
      session.emit("openanswer_sending", {}, () => {});
      const res = await emitAck(session, "submit_openanswer_response", { audioBase64: result.recording.base64, format: result.recording.format }, SUBMIT_ACK_MS);
      rec.sent();
      if (!res.ok) {
        // It can be sent again until the window shuts.
        setMessageKey("buzzin.submitError");
        return;
      }
      setMessageKey("");
      apply(res as OpenAnswerPayload);
    },
    [rec.finish, rec.sent, session, apply]
  );
  const submitRef = useRef(submit);
  submitRef.current = submit;
  submitLater.current = submit;

  const toggleRecord = useCallback(async () => {
    if (rec.phase === "recording") {
      await submitRef.current(false);
      return;
    }
    if (!answering || remainingMs <= 0 || turn === "other") return;
    setMessageKey("");
    const failed = await rec.start(() => void submitRef.current(true), remainingMs);
    if (failed && !failed.ok) setMessageKey(recordErrorKey(failed));
  }, [rec.phase, rec.start, answering, remainingMs, turn]);

  return { active, round, mine, myId, turn, messageKey, remainingMs, record: rec, toggleRecord, apply };
}
export type OpenAnswerRoom = ReturnType<typeof useOpenAnswer>;
