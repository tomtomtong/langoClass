// The one player of a solo game: this page takes a seat in its own room and answers there as a phone would
// (packages/join), so the room keeps marking the answers and running the lesson as in any other game.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAppliance, useOpenAnswer, usePlayerRoom, usePoll, useRecorder, useSpell, type ApplianceRoom, type OpenAnswerRoom, type PollRoom, type SpellRoom } from "@lango/join";
import { loadJson, saveJson } from "./storage";

const SEAT_KEY = "lango_play_seat";
const AGAIN_MS = 3000;

// This screen's microphone: "ask" shows a kind card before the lesson (the browser's own box would otherwise come up
// with a question open), "refused" says it is fine without one. "off": the player says the answers out loud.
export type SoloMic = "checking" | "ask" | "refused" | "on" | "off";

export type SoloSeat = {
  // The room knows the player: the lesson can start.
  ready: boolean;
  // The question's answers are open and none is picked yet.
  open: boolean;
  // The option picked, with the question it was for: it stays marked while the answer shows.
  chosen: { q: string; index: number } | null;
  answer(q: string, index: number): void;
  poll: PollRoom;
  spell: SpellRoom;
  // A spoken answer, recorded here, and what the room made of it.
  talk: OpenAnswerRoom;
  // The characters of a writing scene.
  pad: ApplianceRoom;
  mic: SoloMic;
  // The card's answers: ask the browser for the microphone, or play without it.
  allowMic(): Promise<void>;
  noMic(): void;
};

export function useSoloSeat({ origin, roomId, name, on }: { origin: string; roomId: string; name: string; on: boolean }): SoloSeat {
  const { state, join, answer: send, leave, session, serverClock } = usePlayerRoom({ origin });
  const poll = usePoll(session, state);
  const spell = useSpell(session, state);
  const pad = useAppliance(session, state);
  const recorder = useRecorder();
  const talk = useOpenAnswer(session, state, recorder, serverClock);
  const [mic, setMic] = useState<SoloMic>("checking");
  const [chosen, setChosen] = useState<SoloSeat["chosen"]>(null);

  const sit = useCallback(() => {
    // After a reload the same seat, not a second player.
    const saved = loadJson<{ roomId?: string; userId?: string }>(SEAT_KEY, {});
    join(roomId, name, saved.roomId === roomId ? saved.userId || "" : "");
  }, [join, roomId, name]);
  useEffect(() => {
    if (!on || !roomId) return;
    sit();
    return leave;
  }, [on, roomId, sit, leave]);

  const userId = state.seat?.userId || "";
  useEffect(() => {
    if (on && userId) saveJson(SEAT_KEY, { roomId, userId });
  }, [on, roomId, userId]);

  // The room did not answer (no internet for a moment): ask again.
  const screen = state.screen;
  const failed = on && screen.name === "join" && !!(screen.errorKey || screen.error);
  useEffect(() => {
    if (!failed) return;
    const timer = setTimeout(sit, AGAIN_MS);
    return () => clearTimeout(timer);
  }, [failed, sit]);

  const open = screen.name === "question" && screen.phase === "open" && screen.answerIndex === null && !screen.closed;
  // A new question starts with nothing picked, also when the same one comes back.
  const asked = screen.name === "question" ? state.exerciseEpoch : 0;
  useEffect(() => {
    if (asked) setChosen(null);
  }, [asked]);
  const answer = useCallback(
    (q: string, index: number) => {
      if (!open) return;
      setChosen({ q, index });
      send(index);
    },
    [open, send]
  );

  useEffect(() => {
    if (!on) return;
    let alive = true;
    Promise.resolve(recorder.permission?.() ?? "prompt")
      .catch(() => "prompt" as const)
      .then((permission) => alive && setMic(permission === "granted" ? "on" : permission === "denied" ? "off" : "ask"));
    return () => {
      alive = false;
    };
  }, [on, recorder]);
  const allowMic = useCallback(async () => {
    const ok = await (recorder.requestPermission?.() ?? Promise.resolve(true)).catch(() => false);
    setMic(ok ? "on" : "refused");
  }, [recorder]);
  const noMic = useCallback(() => setMic("off"), []);
  // It was taken away, or another app has it: the lesson goes on without it.
  const lost = talk.messageKey === "buzzin.micError";
  useEffect(() => {
    if (lost) setMic("off");
  }, [lost]);

  return useMemo(() => ({ ready: !!userId, open, chosen, answer, poll, spell, talk, pad, mic, allowMic, noMic }), [userId, open, chosen, answer, poll, spell, talk, pad, mic, allowMic, noMic]);
}
