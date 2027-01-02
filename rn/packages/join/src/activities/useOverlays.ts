// The panels a host can open over any screen: a poll, a spelling race,
// emoji reactions, and Ask Tommy. They come on the class socket and in the
// join ack (join-poll.js, join-spell.js, join-reactions.js, join-tutor.js).
import { useCallback, useEffect, useRef, useState } from "react";
import {
  applySpellState,
  initialSpellState,
  skipWord,
  spellAnswered,
  spellWord,
  tapSlot,
  tapTile,
  type PlayerState,
  type RoomSocket,
  type SpellState,
} from "@lango/core";
import type { Recorder } from "../audio/types.ts";
import { emitAck, useRecording } from "./common.ts";
import { stepsToReport } from "./applianceSteps.ts";

export type Poll = { id: string | number; question: string; options: string[] };

export function usePoll(session: RoomSocket, state: PlayerState) {
  const [poll, setPoll] = useState<Poll | null>(null);
  const [myVote, setMyVote] = useState<number | null>(null);
  const pollRef = useRef(poll);
  pollRef.current = poll;

  const show = useCallback((data: any) => {
    if (!data?.open || !Array.isArray(data.options)) {
      setPoll(null);
      setMyVote(null);
      return;
    }
    if (pollRef.current?.id !== data.id) setMyVote(null);
    if (data.myVote !== null && data.myVote !== undefined) setMyVote(Number(data.myVote));
    setPoll({ id: data.id, question: String(data.question || ""), options: data.options.map(String) });
  }, []);

  useEffect(() => {
    session.on("poll_state", show);
    return () => {
      session.off("poll_state", show);
    };
  }, [session, show]);
  useEffect(() => {
    if (state.joinAck) show(state.joinAck.poll);
  }, [state.joinAck, show]);
  const ended = state.screen.name === "ended" || !state.seat;
  useEffect(() => {
    if (ended) setPoll(null);
  }, [ended]);

  const vote = useCallback(
    (index: number) => {
      const current = pollRef.current;
      if (!current || myVote !== null || !state.seat) return;
      setMyVote(index);
      session.emit("send_poll_vote", { roomId: state.seat.roomId, id: current.id, index }, (res) => {
        if (pollRef.current?.id !== current.id) return;
        setMyVote(res?.ok ? Number(res.index) : null);
      });
    },
    [myVote, session, state.seat]
  );

  return { poll, myVote, vote };
}

const NEXT_WORD_MS = 650;
const WRONG_MS = 600;
const SHOW_ANSWERS_MS = 12000;

export function useSpell(session: RoomSocket, state: PlayerState) {
  const [spell, setSpell] = useState<SpellState>(initialSpellState);
  const [flash, setFlash] = useState<"" | "right" | "wrong">("");
  const [now, setNow] = useState(Date.now());
  const spellRef = useRef(spell);
  spellRef.current = spell;

  const onState = useCallback((data: any) => setSpell((prev) => applySpellState(prev, data, Date.now())), []);
  useEffect(() => {
    session.on("spell_state", onState);
    return () => {
      session.off("spell_state", onState);
    };
  }, [session, onState]);
  useEffect(() => {
    if (state.joinAck?.spell) onState(state.joinAck.spell);
  }, [state.joinAck, onState]);
  const ended = state.screen.name === "ended" || !state.seat;
  useEffect(() => {
    if (ended) setSpell(initialSpellState());
  }, [ended]);

  // The answers stay up a little, then the panel goes.
  const answers = spell.answers;
  useEffect(() => {
    if (!answers) return;
    const timer = setTimeout(() => setSpell(initialSpellState()), SHOW_ANSWERS_MS);
    return () => clearTimeout(timer);
  }, [answers]);

  const racing = !!spell.race && !spell.answers;
  useEffect(() => {
    if (!racing) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [racing]);

  const submit = useCallback(
    (next: SpellState) => {
      const race = next.race;
      const answer = spellWord(next);
      if (!race || !answer || !state.seat) return;
      const index = next.current;
      setSpell({ ...next, busy: true });
      session.emit("send_spell", { roomId: state.seat.roomId, id: race.id, index, answer }, (res) => {
        if (spellRef.current.race?.id !== race.id) return;
        if (res?.ok && res.correct) {
          setFlash("right");
          setTimeout(() => {
            setFlash("");
            setSpell((prev) => (prev.race?.id === race.id ? spellAnswered(prev, index, true, res.points as number | undefined) : prev));
          }, NEXT_WORD_MS);
          return;
        }
        if (res && !res.ok) {
          // The race closed meanwhile; the spell_state that follows shows the words.
          setSpell((prev) => ({ ...prev, busy: false }));
          return;
        }
        setFlash("wrong");
        setTimeout(() => {
          setFlash("");
          setSpell((prev) => spellAnswered(prev, index, false));
        }, WRONG_MS);
      });
    },
    [session, state.seat]
  );

  const tile = useCallback(
    (index: number) => {
      const next = tapTile(spellRef.current, index);
      if (next === spellRef.current) return;
      if (spellWord(next)) submit(next);
      else setSpell(next);
    },
    [submit]
  );
  const slot = useCallback((index: number) => setSpell((prev) => tapSlot(prev, index)), []);
  const skip = useCallback(() => setSpell((prev) => skipWord(prev)), []);
  const msLeft = spell.race ? Math.max(0, spell.race.deadline - now) : 0;

  return { spell, flash, msLeft, tile, slot, skip };
}

// A play-along machine (worker/room-appliance.js): the page of the machine (public/figures) runs in a
// frame on this phone, view only; the big step buttons below it tell it what to do by postMessage
// ({ cf: "do", step }) and it answers { cf: "step", step } once the machine has done it. Only then
// does the step count in the room, and only the next step in order can be pressed, so nothing can
// go "wrong": the other buttons simply wait.
export type ApplianceRun = { id: string | number; figure: string; title: string; steps: { id: string; text: string }[]; deadline: number; done: number; startedAt: number };
const STEP_WAIT_MS = 9000;
const waitsForMachine = (figure: string) => ["claw", "vending", "fridge", "microwave", "washer"].includes(figure);
const applianceKey = (run: ApplianceRun) => `${run.id}@${run.startedAt}`;

export function useAppliance(session: RoomSocket, state: PlayerState) {
  const [run, setRun] = useState<ApplianceRun | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const runRef = useRef(run);
  runRef.current = run;
  const frame = useRef<{ contentWindow: Window | null } | null>(null);
  const readyRef = useRef<string | null>(null);
  const [readyKey, setReadyKey] = useState<string | null>(null);
  const waitRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onState = useCallback((data: any) => {
    if (!data?.open || !Array.isArray(data.steps)) {
      setRun(null);
      setBusy(false);
      return;
    }
    setRun((prev) =>
      prev?.id === data.id && prev?.startedAt === (Number(data.startedAt) || 0)
        ? prev
        : { id: data.id, figure: String(data.figure), title: String(data.title || ""), steps: data.steps, deadline: Date.now() + (Number(data.msLeft) || 0), done: Number(data.done) || 0, startedAt: Number(data.startedAt) || 0 }
    );
  }, []);
  useEffect(() => {
    session.on("appliance_state", onState);
    return () => {
      session.off("appliance_state", onState);
    };
  }, [session, onState]);
  useEffect(() => {
    if (state.joinAck?.appliance) onState(state.joinAck.appliance);
  }, [state.joinAck, onState]);
  const ended = state.screen.name === "ended" || !state.seat;
  useEffect(() => {
    if (ended) setRun(null);
  }, [ended]);

  const open = !!run;
  useEffect(() => {
    if (!open) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [open]);

  // The machine says a step is done: tell the room.
  useEffect(() => {
    if (typeof addEventListener !== "function") return;
    const onMessage = (e: MessageEvent) => {
      const current = runRef.current;
      const win = frame.current?.contentWindow;
      if (current && win && e.source === win && (e.data?.cf === "ready" || e.data?.cf === "replayed")) {
        if (e.data.cf === "ready" && current.done > 0) {
          win.postMessage({ cf: "replay", steps: current.steps.slice(0, current.done).map((step) => step.id) }, "*");
          return;
        }
        if (waitsForMachine(current.figure)) {
          const key = applianceKey(current);
          readyRef.current = key;
          setReadyKey(key);
        }
        return;
      }
      if (!current || !win || e.source !== win || e.data?.cf !== "step" || !state.seat) return;
      if (waitRef.current) clearTimeout(waitRef.current);
      session.emit("send_appliance_step", { roomId: state.seat.roomId, id: current.id, step: e.data.step }, (res) => {
        setBusy(false);
        if (res?.ok && typeof res.done === "number") setRun((prev) => (prev?.id === current.id ? { ...prev, done: Math.max(prev.done, res.done as number) } : prev));
      });
    };
    addEventListener("message", onMessage);
    return () => removeEventListener("message", onMessage);
  }, [session, state.seat]);

  const setFrame = useCallback((el: { contentWindow: Window | null } | null) => {
    frame.current = el;
    readyRef.current = null;
    setReadyKey(null);
  }, []);
  const press = useCallback((step: string) => {
    const current = runRef.current;
    const win = frame.current?.contentWindow;
    if (!current || !win || current.steps[current.done]?.id !== step) return;
    if (waitsForMachine(current.figure) && readyRef.current !== applianceKey(current)) return;
    setBusy(true);
    waitRef.current = setTimeout(() => setBusy(false), STEP_WAIT_MS); // a page that never answers does not lock the phone
    win.postMessage({ cf: "do", step }, "*");
  }, []);
  // A step this phone did itself, with no machine page to confirm it: the writing pad
  // (public/figures/write.html is the big screen's side of the same scene). The room still counts
  // steps in order, including any earlier characters still awaiting confirmation.
  const finish = useCallback(
    (index: number) => {
      const current = runRef.current;
      if (!current || !state.seat) return;
      // Every step from the one the room has counted up to this character, in order: a student on to the
      // next character before the last answer came back (or after a dropped message) is still counted.
      for (const step of stepsToReport(current.steps, current.done, index)) {
        session.emit("send_appliance_step", { roomId: state.seat.roomId, id: current.id, step }, (res) => {
          const done = res?.done;
          if (!res?.ok || typeof done !== "number") return;
          // A replay can reuse the exercise ID while an earlier acknowledgement is still in flight.
          setRun((prev) => prev && applianceKey(prev) === applianceKey(current) && done > prev.done
            ? { ...prev, done } : prev);
        });
      }
    },
    [session, state.seat]
  );
  const msLeft = run ? Math.max(0, run.deadline - now) : 0;

  const machineReady = !run || !waitsForMachine(run.figure) || readyKey === applianceKey(run);
  return { run, busy, machineReady, msLeft, setFrame, press, finish };
}

const REACTION_GAP_MS = 700;

export function useReactions(session: RoomSocket, state: PlayerState) {
  const [emojis, setEmojis] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const lastSent = useRef(0);

  const apply = useCallback((data: any) => {
    if (data && "reactions" in data) data = { enabled: data.reactions, emojis: data.reactionEmojis, emojiOpen: data.reactionEmojiOpen };
    const list = data?.enabled && data.emojiOpen && Array.isArray(data.emojis) ? data.emojis.map(String) : [];
    setEmojis(list);
    if (!list.length) setOpen(false);
  }, []);
  useEffect(() => {
    session.on("reactions_state", apply);
    return () => {
      session.off("reactions_state", apply);
    };
  }, [session, apply]);
  useEffect(() => {
    if (state.joinAck) apply(state.joinAck);
  }, [state.joinAck, apply]);

  // The tray tucks itself away, so it never stays over the screen.
  const [openedAt, setOpenedAt] = useState(0);
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setOpen(false), openedAt ? 2500 : 8000);
    return () => clearTimeout(timer);
  }, [open, openedAt]);

  const toggle = useCallback(() => {
    setOpenedAt(0);
    setOpen((value) => !value);
  }, []);
  const send = useCallback(
    (emoji: string) => {
      const now = Date.now();
      if (now - lastSent.current < REACTION_GAP_MS || !state.seat) return;
      lastSent.current = now;
      session.emit("send_reaction", { roomId: state.seat.roomId, emoji }, () => {});
      setOpenedAt(now);
    },
    [session, state.seat]
  );
  // Only on the waiting and watch screens, never over a question.
  const screen = state.screen.name;
  const shown = emojis.length > 0 && (screen === "waiting" || screen === "watch");
  return { shown, emojis, open: shown && open, toggle, send };
}

export type TutorStatus =
  | "join.askIdle"
  | "join.askRecording"
  | "join.askSending"
  | "join.askWait"
  | "join.askAgainLater"
  | "join.askNotHeard"
  | "join.askFailed"
  | "join.askTooShort"
  | "join.askMic"
  | "join.askAnswering"
  | "join.askDeclined"
  | "join.askQueued"
  | "join.askLater"
  | "join.askAsAnswer";

const vivanaStatus = {
  "join.askAnswering": "join.askVivanaAnswering",
  "join.askDeclined": "join.askVivanaDeclined",
  "join.askQueued": "join.askVivanaQueued",
  "join.askWait": "join.askVivanaWait",
} as Partial<Record<TutorStatus, string>>;

// How long the line beside the round button stays up after a question is sent or answered.
const STATUS_SHOWN_MS = 7000;

// Asking Tommy from the one round button at the bottom left (Overlays.tsx DockButton): tap it and
// speak, tap again to send, with no pop-up in between, so it works the same way as recording an
// answer. What happens next shows in a line beside the button. A question started after the big
// screen opened answers is taken as the answer by the room (worker/room-open-answer.js
// askIsLateAnswer); onAnswered then gets the answer's ack, as if it had been sent as one.
export function useTutor(session: RoomSocket, state: PlayerState, recorder: Recorder, { onAnswered }: { onAnswered?: (ack: any) => void } = {}) {
  const enabled = !!state.tutor?.enabled;
  const vivana = state.tutor?.presenter === "vivana";
  const uncleTommy = state.tutor?.presenter === "uncle-tommy";
  const [lockedUntil, setLockedUntil] = useState(0);
  // The line beside the button is up (a question is being recorded, sent, or has news).
  const [bubble, setBubble] = useState(false);
  const [status, setStatus] = useState<TutorStatus>("join.askIdle");
  const [heard, setHeard] = useState("");
  const [now, setNow] = useState(Date.now());
  const rec = useRecording(recorder, { minMs: 800, maxMs: 12000 });
  const bubbleRef = useRef(bubble);
  bubbleRef.current = bubble;
  const startedAt = useRef(0);
  const answeredRef = useRef(onAnswered);
  answeredRef.current = onAnswered;

  const lockFor = (ms: number) => setLockedUntil(ms > 0 ? Date.now() + ms : 0);
  const onStatus = useCallback((data: any) => {
    if (!data) return;
    if (data.state === "later") lockFor(0);
    if (!bubbleRef.current) return;
    if (data.state === "answering") setStatus("join.askAnswering");
    else if (data.state === "declined") setStatus("join.askDeclined");
    else if (data.state === "failed") setStatus("join.askFailed");
    else if (data.state === "queued") setStatus("join.askQueued");
    else if (data.state === "later") {
      setStatus("join.askLater");
      setHeard("");
    }
  }, []);
  useEffect(() => {
    session.on("ask_status", onStatus);
    return () => {
      session.off("ask_status", onStatus);
    };
  }, [session, onStatus]);
  useEffect(() => {
    const tutor = state.tutor;
    if (tutor?.enabled) {
      lockFor(tutor.full ? 1e12 : Number(tutor.waitMs) || 0);
      if (tutor.presenter === "uncle-tommy") setNow(Date.now());
    }
  }, [state.tutor]);

  const locked = !enabled || lockedUntil > now;
  useEffect(() => {
    if (!lockedUntil || lockedUntil > Date.now() + 1e11) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, lockedUntil - Date.now()) + 50);
    return () => clearTimeout(timer);
  }, [lockedUntil]);

  // Any time a student is in the class, so a question never has to wait for a screen change. A question being
  // recorded is dropped when the student leaves the room. When questions are turned off (others asked first) it is
  // finished and sent as usual, and the room still takes it (worker/room-tutor.js TUTOR_LATE_MS).
  const inClass = !["join", "joining", "ended"].includes(state.screen.name);
  const shown = inClass && (enabled || bubble || rec.phase !== "idle");
  const close = useCallback(() => {
    rec.cancel();
    setBubble(false);
  }, [rec.cancel]);
  useEffect(() => {
    if (!shown) close();
  }, [shown, close]);

  // The news goes away by itself; never while recording or sending.
  const busy = rec.phase !== "idle";
  useEffect(() => {
    if (!bubble || busy) return;
    const timer = setTimeout(() => setBubble(false), STATUS_SHOWN_MS);
    return () => clearTimeout(timer);
  }, [bubble, busy, status, heard]);

  const send = useCallback(async () => {
    const result = await rec.finish();
    if (!result.ok) {
      setStatus(result.reason === "tooShort" ? "join.askTooShort" : "join.askFailed");
      return;
    }
    if (!session.connected || !state.seat) {
      rec.sent();
      setStatus("join.askFailed");
      return;
    }
    setStatus("join.askSending");
    const res = await emitAck(
      session,
      "ask_question",
      { roomId: state.seat.roomId, audioBase64: result.recording.base64, format: result.recording.format, heldMs: Math.max(0, Date.now() - startedAt.current) },
      60000
    );
    rec.sent();
    setBubble(true);
    if (res.ok && res.asAnswer) {
      setHeard("");
      setStatus("join.askAsAnswer");
      answeredRef.current?.(res);
      return;
    }
    if (res.ok) {
      setHeard(String(res.text || ""));
      setStatus("join.askWait");
      lockFor(Number(res.waitMs) || 0);
      return;
    }
    if (res.waitMs) {
      lockFor(Number(res.waitMs));
      setStatus("join.askAgainLater");
    } else setStatus(/hear/i.test(String(res.error || "")) ? "join.askNotHeard" : "join.askFailed");
  }, [rec.finish, rec.sent, session, state.seat]);
  const sendRef = useRef(send);
  sendRef.current = send;

  // The round button: tap to start asking, tap again to send.
  const toggleMic = useCallback(async () => {
    if (rec.phase === "recording") {
      await sendRef.current();
      return;
    }
    if (!shown || !enabled || rec.phase !== "idle" || lockedUntil > Date.now()) return;
    setHeard("");
    setBubble(true);
    const failed = await rec.start(() => void sendRef.current());
    startedAt.current = Date.now();
    if (failed && !failed.ok) setStatus("join.askMic");
    else setStatus("join.askRecording");
  }, [rec.phase, rec.start, shown, enabled, lockedUntil]);

  return {
    shown, locked, bubble, busy, status, heard, record: rec, close, toggleMic,
    askButtonKey: vivana ? "join.askVivana" : uncleTommy ? "join.askUncleTommy" : "join.askButton",
    askTitleKey: vivana ? "join.askVivana" : uncleTommy ? "join.askUncleTommy" : "join.askTitle",
    statusKey: vivana ? vivanaStatus[status] || status : uncleTommy && !locked && status === "join.askAgainLater" ? "join.askIdle" : status,
  };
}
export type TutorRoom = ReturnType<typeof useTutor>;
export type SpellRoom = ReturnType<typeof useSpell>;
export type ApplianceRoom = ReturnType<typeof useAppliance>;
export type PollRoom = ReturnType<typeof usePoll>;
export type ReactionsRoom = ReturnType<typeof useReactions>;
