// Buzz In: one student buzzes first, then answers out loud
// (worker/room-events.js buzz_in, submit_buzzin_response; join-room-quiz.js).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BUZZ_ANNOUNCE_WAIT_MAX_MS, buzzView, type AckResult, type BuzzPayload, type PlayerState, type RoomSocket } from "@lango/core";
import type { Recorder } from "../audio/types.ts";
import { emitAck, recordErrorKey, useRecording } from "./common.ts";

const BUZZ_EVENTS = ["buzzin_join_opened", "buzzin_update", "buzzin_join_closed", "buzzin_response_analyzed"];
const BUZZ_ACK_MS = 8000;
const SUBMIT_ACK_MS = 60000;

// join-room-quiz.js studentBuzzPayloadFromAck: a bare ack still puts the student on their turn.
function payloadFromAck(res: AckResult, base: BuzzPayload | null, me: { userId: string; displayName: string }): BuzzPayload {
  if (res.phase || Array.isArray(res.buzzes)) return res as BuzzPayload;
  const mine = { playerId: me.userId, displayName: me.displayName, rank: Number(res.rank) || 1 };
  return {
    ...(base || {}),
    roundId: (res.roundId as string) ?? base?.roundId,
    phase: "typing",
    status: "closed",
    buzzes: [mine],
    currentTurn: mine,
    answerAnnouncement: { playerId: me.userId, displayName: me.displayName },
  };
}

export function useBuzzIn(session: RoomSocket, state: PlayerState, recorder: Recorder) {
  const active = state.screen.name === "activity" && state.screen.kind === "buzzin";
  const seat = state.seat;
  const playerId = seat?.userId || "";
  const [payload, setPayload] = useState<BuzzPayload | null>(null);
  const [buzzing, setBuzzing] = useState(false);
  const [messageKey, setMessageKey] = useState("");
  const [announceWaitOver, setAnnounceWaitOver] = useState(false);
  const rec = useRecording(recorder, { minMs: 600, maxMs: 30000 });
  const payloadRef = useRef(payload);
  payloadRef.current = payload;

  useEffect(() => {
    const onStart = (data: BuzzPayload) => {
      rec.cancel();
      setMessageKey("");
      setPayload(data);
    };
    const onUpdate = (data: BuzzPayload) => setPayload((prev) => ({ ...(prev || {}), ...data }));
    session.on("buzzin_round_started", onStart);
    BUZZ_EVENTS.forEach((event) => session.on(event, onUpdate));
    return () => {
      session.off("buzzin_round_started", onStart);
      BUZZ_EVENTS.forEach((event) => session.off(event, onUpdate));
    };
  }, [session, rec.cancel]);

  // On the Buzz In screen (also after a reconnect) ask where the round is.
  useEffect(() => {
    if (!active || !seat) {
      if (!active) setPayload(null);
      return;
    }
    const ask = () =>
      session.emit("get_buzzin_state", { roomId: seat.roomId }, (res) => {
        if (!res?.ok) return;
        setPayload(res.active === false ? null : (res as BuzzPayload));
      });
    ask();
    session.on("reconnect", ask);
    return () => {
      session.off("reconnect", ask);
    };
  }, [active, seat, session]);

  // Record unlocks after Uncle Tommy has called the student, or 30 s at most.
  const roundId = payload?.roundId;
  const pending = !!payload?.announcementPending;
  useEffect(() => {
    setAnnounceWaitOver(false);
    if (!pending) return;
    const timer = setTimeout(() => setAnnounceWaitOver(true), BUZZ_ANNOUNCE_WAIT_MAX_MS);
    return () => clearTimeout(timer);
  }, [roundId, pending]);

  const view = useMemo(() => buzzView(payload, playerId, { announceWaitOver }), [payload, playerId, announceWaitOver]);

  const buzz = useCallback(async () => {
    if (buzzing || !seat) return;
    setBuzzing(true);
    setMessageKey("");
    const res = await emitAck(session, "buzz_in", {}, BUZZ_ACK_MS);
    setBuzzing(false);
    if (!res.ok) {
      setMessageKey("buzzin.buzzError");
      return;
    }
    setPayload(payloadFromAck(res, payloadRef.current, seat));
  }, [buzzing, seat, session]);

  const submit = useCallback(
    async (timedOut = false) => {
      const result = await rec.finish(timedOut);
      if (!result.ok) {
        setMessageKey(recordErrorKey(result));
        return;
      }
      setMessageKey(timedOut ? "buzzin.timeLimitSubmit" : "buzzin.submitting");
      const res = await emitAck(session, "submit_buzzin_response", { audioBase64: result.recording.base64, format: result.recording.format }, SUBMIT_ACK_MS);
      rec.sent();
      if (!res.ok) {
        setMessageKey("buzzin.submitError");
        return;
      }
      setMessageKey("");
      setPayload((prev) => ({ ...(prev || {}), ...(res as BuzzPayload) }));
    },
    [rec.finish, rec.sent, session]
  );

  const submitRef = useRef(submit);
  submitRef.current = submit;
  const toggleRecord = useCallback(async () => {
    if (rec.phase === "recording") {
      await submitRef.current(false);
      return;
    }
    setMessageKey("");
    const failed = await rec.start(() => void submitRef.current(true));
    if (failed && !failed.ok) setMessageKey(recordErrorKey(failed));
  }, [rec.phase, rec.start]);

  // The screen went away (next exercise, class ended): drop the recording.
  useEffect(() => {
    if (!active) rec.cancel();
  }, [active, rec.cancel]);

  return { active, payload, view, buzzing, messageKey, record: rec, buzz, toggleRecord };
}
export type BuzzInRoom = ReturnType<typeof useBuzzIn>;
