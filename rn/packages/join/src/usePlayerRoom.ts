// A student's seat in a class room: the two room sockets of the old join page
// (public/join.js, public/join-room-quiz.js) driving playerReducer.
// - The session socket joins the class (join_session) and follows it.
// - The quiz socket takes a quiz seat (join_room_game) while an MC quiz runs,
//   retrying every 2.5 s as the old page does, and sends the answers.
// The server sends broadcasts to every socket in the room, so each socket
// only passes on the events it owns.
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import {
  createRoomSocket,
  createServerClock,
  initialPlayerState,
  pinOf,
  playerReducer,
  secondsLeft,
  type AckResult,
  type JoinSessionAck,
  type PlayerState,
  type RoomSocket,
} from "@lango/core";
import { defaultOrigin, platformWakeSource } from "@lango/ui";

const SESSION_EVENTS = [
  "session_locale",
  "session_lobby_update",
  "tutor_state",
  "session_started",
  "session_ended",
  "room_exercise_wrap_up",
  "buzzin_round_started",
  "openanswer_round_started",
];
const QUIZ_EVENTS = [
  "game_starting",
  "question_preview",
  "question_speaking",
  "question_start",
  "answer_received",
  "question_between",
  "question_results",
  "game_finished",
  "room_quiz_cleared",
  "game_ended",
];
const QUIZ_JOIN_RETRY_MS = 2500;

export type PlayerRoom = {
  state: PlayerState;
  // Seconds left on the question (or the read preview); null when no timer runs.
  secondsLeft: number | null;
  join(roomId: string, displayName: string, userId?: string): void;
  answer(index: number): void;
  leave(): void;
  // The class socket: Buzz In, open answer, poll, spell, reactions and Ask
  // Tommy (activities/) talk to the room on it.
  session: RoomSocket;
  serverClock: ReturnType<typeof createServerClock>;
  // The "Up next" or new-section card the host puts up before an exercise; null when none shows.
  upNext: UpNextInfo | null;
};

export type UpNextInfo = { kind: "exercise" | "section"; title: string; index?: number | null; exerciseTitle?: string };
// How long the card stays when the host gives no time (common.js showSectionTransitionCard).
const UP_NEXT_HOLD_MS = 2400;

export function usePlayerRoom({ origin = defaultOrigin() }: { origin?: string } = {}): PlayerRoom {
  const [state, dispatch] = useReducer(playerReducer, undefined, initialPlayerState);
  const stateRef = useRef(state);
  stateRef.current = state;
  const clock = useMemo(() => createServerClock(), []);
  const [upNext, setUpNext] = useState<UpNextInfo | null>(null);

  const sockets = useMemo(() => {
    const session = createRoomSocket({ origin, wakeSource: platformWakeSource });
    const quiz = createRoomSocket({ origin, wakeSource: platformWakeSource });
    return { session, quiz };
  }, [origin]);

  // Room events -> reducer.
  useEffect(() => {
    const { session, quiz } = sockets;
    const off: (() => void)[] = [];
    // public/join.js session_started: when the host sends a card with the exercise, the student
    // sees it for its time and then the exercise starts (the host starts it a moment later). The
    // same card is not shown twice, so a reconnect does not bring it back.
    let held: ReturnType<typeof setTimeout> | null = null;
    let lastCard = "";
    const dropHeld = () => {
      if (held) clearTimeout(held);
      held = null;
      setUpNext(null);
    };
    off.push(dropHeld);
    const forward = (socket: RoomSocket, event: string) => {
      const fn = (data: any) => {
        if (data?.serverNow) clock.note(data.serverNow);
        if (event === "session_started" || event === "session_ended" || event === "game_ended") dropHeld();
        const card = event === "session_started" ? data?.exercise?.sectionTransition : null;
        const key = card ? `${card.kind || "section"}:${card.id}:${data.exercise.id}` : "";
        if (card && (card.title || card.kind === "exercise") && key !== lastCard && stateRef.current.seat) {
          lastCard = key;
          setUpNext({
            kind: card.kind === "exercise" ? "exercise" : "section",
            title: String(card.title || ""),
            index: card.index ?? null,
            exerciseTitle: String(card.exerciseTitle || ""),
          });
          held = setTimeout(() => {
            held = null;
            setUpNext(null);
            dispatch({ type: "event", event, data });
          }, Number(card.holdMs) || UP_NEXT_HOLD_MS);
          return;
        }
        dispatch({ type: "event", event, data });
      };
      socket.on(event, fn);
      off.push(() => socket.off(event, fn));
    };
    SESSION_EVENTS.forEach((event) => forward(session, event));
    QUIZ_EVENTS.forEach((event) => forward(quiz, event));

    const onConnect = () => dispatch({ type: "connection", connected: true });
    const onDisconnect = () => dispatch({ type: "connection", connected: false });
    session.on("connect", onConnect).on("disconnect", onDisconnect);
    off.push(() => session.off("connect", onConnect).off("disconnect", onDisconnect));

    // Screen lock, wifi switch: send join_session again with the seat the
    // server last gave, so the student keeps it without a refresh.
    const onReconnect = () => {
      const seat = stateRef.current.seat;
      if (!seat?.roomId || !seat.displayName) return;
      session.emit("join_session", { roomId: seat.roomId, displayName: seat.displayName, userId: seat.userId }, (res: AckResult) => {
        const ack = res as JoinSessionAck;
        if (ack?.ok) dispatch({ type: "joined", ack });
        else if (ack?.errorCode === "session_ended") dispatch({ type: "event", event: "session_ended" });
      });
    };
    session.on("reconnect", onReconnect);
    off.push(() => session.off("reconnect", onReconnect));

    return () => off.forEach((fn) => fn());
  }, [sockets, clock]);

  useEffect(
    () => () => {
      sockets.session.destroy();
      sockets.quiz.destroy();
    },
    [sockets]
  );

  // The quiz seat: keep asking until the server gives one, and again after a reconnect.
  const quizSeated = useRef(false);
  useEffect(() => {
    const { quiz } = sockets;
    const seat = state.seat;
    if (!state.quizWanted || !seat) {
      quizSeated.current = false;
      return;
    }
    if (state.quizPlayerId) quizSeated.current = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    const attempt = () => {
      if (quizSeated.current) return;
      if (!quiz.connected) {
        quiz.connect(seat.roomId);
        return;
      }
      quiz.emit("join_room_game", { roomId: seat.roomId, nickname: seat.displayName, userId: seat.userId }, (res: AckResult) => {
        if (!res?.ok || quizSeated.current) return;
        quizSeated.current = true;
        dispatch({ type: "quizJoined", playerId: String(res.playerId || seat.userId), fastMode: res.fastMode as boolean | undefined });
      });
    };
    const start = () => {
      clearInterval(timer);
      attempt();
      timer = setInterval(attempt, QUIZ_JOIN_RETRY_MS);
    };
    const onReconnect = () => {
      quizSeated.current = false;
      start();
    };
    quiz.on("connect", attempt).on("reconnect", onReconnect);
    start();
    return () => {
      clearInterval(timer);
      quiz.off("connect", attempt).off("reconnect", onReconnect);
    };
  }, [sockets, state.quizWanted, state.seat, state.quizPlayerId]);

  const join = useCallback(
    (roomId: string, displayName: string, userId = "") => {
      const { session } = sockets;
      const room = pinOf(roomId);
      const name = displayName.trim().slice(0, 40);
      if (!room) {
        dispatch({ type: "joinFailed", errorKey: "join.invalidRoomCode" });
        return;
      }
      if (!name && !userId) {
        dispatch({ type: "joinFailed", errorKey: "join.enterNickname" });
        return;
      }
      dispatch({ type: "joining", draft: userId ? undefined : { pin: room, name } });
      const attemptJoin = () => {
        session.emit("join_session", { roomId: room, displayName: name, userId }, (res: AckResult) => {
          const ack = res as JoinSessionAck;
          if (ack?.errorCode === "disconnected") {
            // The socket died mid-join; it reconnects on its own, so try again.
            session.once("connect", attemptJoin);
            return;
          }
          if (ack?.ok) dispatch({ type: "joined", ack });
          else dispatch({ type: "joinFailed", ack });
        });
      };
      if (session.connected && session.roomId === room) {
        attemptJoin();
        return;
      }
      const onError = () => {
        session.off("connect", onConnect);
        dispatch({ type: "joinFailed", errorKey: "join.connectFail" });
      };
      const onConnect = () => {
        session.off("connect_error", onError);
        attemptJoin();
      };
      session.once("connect", onConnect).once("connect_error", onError);
      session.connect(room);
    },
    [sockets]
  );

  const answer = useCallback(
    (index: number) => {
      const current = stateRef.current;
      const screen = current.screen;
      if (screen.name !== "question" || screen.phase !== "open" || screen.answerIndex !== null) return;
      dispatch({ type: "answer", index });
      sockets.quiz.emit("submit_answer", { answerIndex: index, userId: current.quizPlayerId || current.seat?.userId || "" });
    },
    [sockets]
  );

  const leave = useCallback(() => {
    sockets.session.disconnect();
    sockets.quiz.disconnect();
    dispatch({ type: "leave" });
  }, [sockets]);

  // The question countdown, from the server's deadline.
  const deadline = useMemo(() => {
    const screen = state.screen;
    if (screen.name !== "question" || screen.closed) return null;
    const q = screen.question;
    if (screen.phase === "open") return clock.deadline(q.endsAt, q.timeLimit || 15);
    if (screen.phase === "preview") return clock.deadline(q.previewEndsAt, q.previewSeconds || 5);
    return null;
  }, [state.screen, clock]);
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (deadline === null) {
      setLeft(null);
      return;
    }
    const phase = stateRef.current.screen.name === "question" ? stateRef.current.screen.phase : null;
    const tick = () => {
      const remaining = secondsLeft(deadline);
      setLeft(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
        if (phase === "open") dispatch({ type: "timeUp" });
      }
    };
    const timer = setInterval(tick, 200);
    tick();
    return () => clearInterval(timer);
  }, [deadline]);

  return { state, secondsLeft: left, join, answer, leave, session: sockets.session, serverClock: clock, upNext };
}
