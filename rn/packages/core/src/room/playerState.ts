// What a student's phone shows, as a pure reducer over room events. Follows
// public/join.js (class session) and public/join-room-quiz.js (MC quiz), so
// the same events lead to the same screen as the old join page.
// No timers or sockets here: usePlayerRoom (packages/join) feeds it.

import { exerciseFromSessionRecord, exerciseKind, type ExerciseKind } from "./exercise.ts";
import { quizEntry, type ReportQuiz } from "./classReport.ts";
import type {
  AccuracyRow,
  AnswerHistoryEntry,
  AnswerReview,
  GameFinishedPayload,
  JoinSessionAck,
  RoomTutorState,
  LeaderboardRow,
  QuestionPayload,
  QuestionResult,
  QuestionResultsPayload,
  Seat,
} from "./types.ts";

export type QuestionPhase = "preview" | "speaking" | "open";

type GuestDraft = { pin: string; name: string };

export type PlayerScreen =
  | { name: "join"; draft?: GuestDraft; errorKey?: string; error?: string }
  | { name: "joining"; draft?: GuestDraft }
  | { name: "waiting"; statusKey: string }
  | { name: "watch"; title: string }
  // Buzz In and open answer: usePlayerRoom keeps the round's payload.
  | { name: "activity"; kind: ExerciseKind; title: string }
  | {
      name: "question";
      phase: QuestionPhase;
      question: QuestionPayload;
      answerIndex: number | null;
      // An i18n key for the line under the options.
      feedbackKey: string;
      // Fast mode: the question is over, the next one is coming; the timer stops.
      closed?: boolean;
    }
  | {
      name: "results";
      question: QuestionPayload | null;
      // Unknown on the local "time's up" card, before the server reveals it.
      correctIndex: number | null;
      mine: Pick<QuestionResult, "correct" | "points" | "answerIndex">;
      leaderboard: LeaderboardRow[];
    }
  | {
      name: "fastResults";
      answerReview: AnswerReview[];
      answerHistory: AnswerHistoryEntry[][];
      leaderboard: LeaderboardRow[];
    }
  | {
      name: "finished";
      exerciseLeaderboard: LeaderboardRow[];
      semesterLeaderboard: LeaderboardRow[];
      accuracyLeaderboard: AccuracyRow[];
      totalQuestions: number;
    }
  | { name: "ended"; statusKey: string };

export type RoomLook = { theme: "" | "elderly" | "mist" | "workplace"; uiLocale: string; signUp: string; practice: RoomPractice | null; family: boolean };
// The lesson's practice in the Lango app. `open` once the big screen shows it; before that it waits for the end of the class.
export type RoomPractice = { url: string; title: string; note: string; open: boolean };
const LOOKS = ["elderly", "mist", "workplace"] as const;

export type PlayerState = {
  screen: PlayerScreen;
  seat: Seat | null;
  // The quiz seat id from join_room_game (same as seat.userId in a class room).
  quizPlayerId: string;
  fastMode: boolean;
  fastQuizCompleted: boolean;
  // Set while the current exercise is a live MC quiz: the hook keeps the quiz
  // socket joined until it gets a seat.
  quizWanted: boolean;
  look: RoomLook;
  connected: boolean;
  // Bumped on each new exercise, so late events of the old one are ignored.
  exerciseEpoch: number;
  lastQuestion: QuestionPayload | null;
  // The quiz socket can deliver results after the session socket has already
  // moved on. Keep the originating quiz identity until the next quiz starts.
  autoClassMc: { epoch: number; title: string } | null;
  autoClassAnswer: ReportQuiz | null;
  // Keep the join snapshot and later tutor events in socket order.
  tutor: RoomTutorState | null;
  // The last join_session ack carries the poll, spell race and reactions.
  joinAck: JoinSessionAck | null;
};

export type PlayerAction =
  | { type: "event"; event: string; data?: any }
  | { type: "joining"; draft?: GuestDraft }
  | { type: "joined"; ack: JoinSessionAck }
  | { type: "joinFailed"; ack?: JoinSessionAck; errorKey?: string }
  | { type: "quizJoined"; playerId: string; fastMode?: boolean }
  | { type: "answer"; index: number }
  | { type: "timeUp" }
  | { type: "connection"; connected: boolean }
  | { type: "leave" };

export function initialPlayerState(): PlayerState {
  return {
    screen: { name: "join" },
    seat: null,
    quizPlayerId: "",
    fastMode: false,
    fastQuizCompleted: false,
    quizWanted: false,
    look: { theme: "", uiLocale: "", signUp: "", practice: null, family: false },
    connected: false,
    exerciseEpoch: 0,
    lastQuestion: null,
    autoClassMc: null,
    autoClassAnswer: null,
    joinAck: null,
    tutor: null,
  };
}

function missingRoom(ack: JoinSessionAck | undefined): boolean {
  return ack?.errorCode === "room_not_found" || /room not found/i.test(ack?.error || "");
}

// join.js isClosedRoomJoinError
export function isClosedRoomJoinError(ack: JoinSessionAck | undefined): boolean {
  return missingRoom(ack) || ack?.errorCode === "session_ended" || /session has ended/i.test(ack?.error || "");
}

function applyLook(look: RoomLook, data: any): RoomLook {
  if (!data || typeof data !== "object") return look;
  const next = { ...look };
  if (data.theme != null) next.theme = LOOKS.find((look) => look === data.theme) || "";
  if (typeof data.uiLocale === "string" && data.uiLocale) next.uiLocale = data.uiLocale;
  // The lesson's own sign-up link for guests (the room only passes on an https lango.ai link).
  if (typeof data.signUp === "string") next.signUp = data.signUp;
  // The room has already checked the link (lib/signup-link.mjs).
  if (data.practice !== undefined) next.practice = data.practice?.url ? data.practice : null;
  // A room opened with no login (worker/public-autoclass-room.js): nobody there is a teacher.
  if (typeof data.family === "boolean") next.family = data.family;
  return next;
}

// The room's language, with elderly rooms in Cantonese unless the host picked one.
export function lookLocale(look: RoomLook): string {
  if (look.theme === "elderly" && (!look.uiLocale || look.uiLocale === "en")) return "yue";
  return look.uiLocale || "en";
}

function seatedOnly(state: PlayerState): boolean {
  return !!state.seat;
}

function waiting(state: PlayerState, statusKey: string): PlayerState {
  return { ...state, screen: { name: "waiting", statusKey } };
}

function onWaiting(state: PlayerState): boolean {
  return state.screen.name === "waiting";
}

function questionScreen(state: PlayerState, phase: QuestionPhase, question: QuestionPayload, feedbackKey: string): PlayerState {
  return {
    ...state,
    fastMode: question.fastMode != null ? !!question.fastMode : state.fastMode,
    lastQuestion: question,
    screen: { name: "question", phase, question, answerIndex: null, feedbackKey },
  };
}

// AutoClass reveals the answer on the big screen. Each question is a whole
// game, so showing the normal results and leaderboard here would flash both.
function watchAfterMc(state: PlayerState): PlayerState {
  if (!state.autoClassMc || !state.quizWanted) return state;
  return { ...state, quizWanted: false, screen: { name: "watch", title: state.autoClassMc.title } };
}

function onEvent(state: PlayerState, event: string, data: any): PlayerState {
  switch (event) {
    case "session_locale":
    case "session_lobby_update":
      return { ...state, look: applyLook(state.look, data) };

    case "tutor_state":
      return state.seat ? { ...state, tutor: data || null } : state;

    case "session_started": {
      if (!seatedOnly(state)) return state;
      const exercise = exerciseFromSessionRecord(data?.exercise);
      const look = state.look.practice?.open ? { ...state.look, practice: { ...state.look.practice, open: false } } : state.look;
      const next: PlayerState = { ...state, look, exerciseEpoch: state.exerciseEpoch + 1, fastQuizCompleted: false, quizWanted: false };
      if (!exercise) return waiting(next, "join.classStarting");
      const kind = exerciseKind(exercise);
      if (kind === "mc" || kind === "fastMc") {
        // Both live players and rendered lessons use autoclass-<lesson>-qN.
        const autoClassMc = kind === "mc" && /^autoclass-.+-q\d+$/.test(String(exercise.id))
          ? { epoch: next.exerciseEpoch, title: exercise.title?.replace(/ · [^·]+$/, "") || "" }
          : null;
        return { ...waiting(next, "status.getReady"), autoClassMc, lastQuestion: null, quizWanted: true, quizPlayerId: "", fastMode: kind === "fastMc" };
      }
      if (kind === "watch") return { ...next, screen: { name: "watch", title: exercise.title || "" } };
      if (kind === "buzzin" || kind === "openAnswer") {
        return { ...next, screen: { name: "activity", kind, title: exercise.title || "" } };
      }
      return waiting(next, "join.classStarting");
    }

    // A Buzz In or open answer question starts (also each next question).
    case "buzzin_round_started":
    case "openanswer_round_started": {
      if (!seatedOnly(state)) return state;
      const kind: ExerciseKind = event === "buzzin_round_started" ? "buzzin" : "openAnswer";
      return { ...state, quizWanted: false, screen: { name: "activity", kind, title: String(data?.topic || "") } };
    }

    case "session_ended":
    case "game_ended":
      return { ...state, quizWanted: false, screen: { name: "ended", statusKey: "join.endedStatus" } };

    case "room_exercise_wrap_up": {
      if (!seatedOnly(state)) return state;
      const next = { ...state, quizWanted: false };
      if (state.fastQuizCompleted) {
        if (state.screen.name === "fastResults") return next;
        return { ...next, screen: { name: "watch", title: "" } };
      }
      const exerciseLeaderboard: LeaderboardRow[] = data?.exerciseLeaderboard || [];
      const semesterLeaderboard: LeaderboardRow[] = data?.semesterLeaderboard || [];
      if (exerciseLeaderboard.length || semesterLeaderboard.length) {
        const previous = state.screen.name === "finished" ? state.screen : null;
        return {
          ...next,
          screen: {
            name: "finished",
            exerciseLeaderboard,
            semesterLeaderboard,
            accuracyLeaderboard: previous?.accuracyLeaderboard || [],
            totalQuestions: previous?.totalQuestions || 0,
          },
        };
      }
      return waiting(next, "join.inClassWaiting");
    }

    case "game_starting": {
      const fastMode = !!data?.fastMode;
      const next = { ...state, fastMode, fastQuizCompleted: fastMode ? false : state.fastQuizCompleted };
      return onWaiting(next) ? waiting(next, "status.getReady") : next;
    }

    case "question_preview":
      return questionScreen(state, "preview", data, "mcq.getReadyAnswer");

    case "question_speaking":
      return questionScreen(state, "speaking", data, "buzzin.uncleReading");

    case "question_start":
      return questionScreen(state, "open", data, "");

    case "answer_received": {
      if (state.screen.name !== "question") return state;
      return { ...state, screen: { ...state.screen, feedbackKey: state.fastMode ? "fast.answerSaved" : "mcq.waitingOthers" } };
    }

    case "question_between": {
      if (!state.fastMode || state.screen.name !== "question") return state;
      return { ...state, screen: { ...state.screen, closed: true, feedbackKey: data?.isLast ? "mcq.calculatingScore" : "mcq.nextComing" } };
    }

    case "question_results": {
      if (state.fastMode) return state;
      const payload = data as QuestionResultsPayload;
      const seatId = state.quizPlayerId || state.seat?.userId || "";
      const mine = (payload?.results || []).find((row) => row.playerId === seatId);
      const question = state.lastQuestion && state.lastQuestion.questionIndex === payload?.questionIndex
        ? state.lastQuestion
        : payload?.text
          ? { questionIndex: payload.questionIndex, totalQuestions: payload.totalQuestions ?? 0, text: payload.text, options: payload.options || [] }
          : state.lastQuestion;
      const correctIndex = Number.isInteger(payload?.correctIndex) ? payload.correctIndex : null;
      const answer = { correct: !!mine?.correct, points: mine?.points || 0, answerIndex: mine?.answerIndex ?? null };
      if (state.autoClassMc) {
        const entry = quizEntry(state.autoClassMc.epoch, question, correctIndex, answer);
        return { ...watchAfterMc(state), autoClassAnswer: entry ?? state.autoClassAnswer };
      }
      return { ...state, screen: { name: "results", question, correctIndex, mine: answer, leaderboard: payload?.leaderboard || [] } };
    }

    case "game_finished": {
      if (state.autoClassMc) return watchAfterMc(state);
      const payload = (data || {}) as GameFinishedPayload;
      const wasFast = state.fastMode;
      const next = { ...state, fastMode: false, quizWanted: false };
      if (wasFast) {
        return {
          ...next,
          fastQuizCompleted: true,
          screen: {
            name: "fastResults",
            answerReview: payload.answerReview || [],
            answerHistory: payload.answerHistory || [],
            leaderboard: payload.exerciseLeaderboard || payload.leaderboard || [],
          },
        };
      }
      return {
        ...next,
        screen: {
          name: "finished",
          exerciseLeaderboard: payload.exerciseLeaderboard || payload.leaderboard || [],
          semesterLeaderboard: payload.semesterLeaderboard || [],
          accuracyLeaderboard: payload.accuracyLeaderboard || [],
          totalQuestions: payload.answerReview?.length || 0,
        },
      };
    }

    case "room_quiz_cleared":
      if (state.screen.name !== "question") return state;
      if (state.autoClassMc) return watchAfterMc(state);
      return waiting(state, "status.getReady");

    default:
      return state;
  }
}

export function playerReducer(state: PlayerState, action: PlayerAction): PlayerState {
  switch (action.type) {
    case "event":
      return onEvent(state, action.event, action.data);

    case "joining":
      return { ...state, screen: { name: "joining", draft: action.draft } };

    case "joined": {
      const ack = action.ack;
      const seat: Seat = { roomId: ack.roomId || "", userId: ack.userId || "", displayName: ack.displayName || "" };
      const next = { ...state, seat, joinAck: ack, tutor: ack.tutor || null, look: applyLook(state.look, ack) };
      // A reconnect re-join keeps the student where they are, as join.js does
      // unless they were not on the waiting screen at all.
      const statusKey = ack.sessionStatus === "start" ? "join.classStarting" : "join.inClassWaiting";
      if (state.seat && state.screen.name !== "join" && state.screen.name !== "joining" && state.screen.name !== "ended") {
        return onWaiting(next) ? waiting(next, statusKey) : next;
      }
      return waiting(next, statusKey);
    }

    case "joinFailed": {
      // A guest may have mistyped the PIN. An expired saved seat or an
      // explicitly ended session still goes to the end-of-class screen.
      const draft = state.screen.name === "joining" ? state.screen.draft : undefined;
      if (draft && missingRoom(action.ack)) {
        return { ...state, screen: { name: "join", draft, errorKey: "join.checkRoom" } };
      }
      if (isClosedRoomJoinError(action.ack)) {
        const statusKey = action.ack?.errorCode === "session_ended" ? "join.endedStatus" : "join.roomGone";
        return { ...state, screen: { name: "ended", statusKey } };
      }
      if (/name already taken/i.test(action.ack?.error || "")) {
        return { ...state, screen: { name: "join", draft, errorKey: "join.nameInUse" } };
      }
      return {
        ...state,
        screen: { name: "join", draft, errorKey: action.errorKey || (action.ack?.error ? undefined : "join.failedRoom"), error: action.ack?.error },
      };
    }

    case "quizJoined": {
      const next = { ...state, quizPlayerId: action.playerId, fastMode: action.fastMode ?? state.fastMode };
      return onWaiting(next) ? waiting(next, "status.waitNextQ") : next;
    }

    case "answer": {
      const screen = state.screen;
      if (screen.name !== "question" || screen.phase !== "open" || screen.answerIndex !== null || screen.closed) return state;
      const count = screen.question.options?.length || 0;
      if (!Number.isInteger(action.index) || action.index < 0 || action.index >= count) return state;
      return { ...state, screen: { ...screen, answerIndex: action.index, feedbackKey: "mcq.answerLocked" } };
    }

    case "timeUp": {
      const screen = state.screen;
      // join-room-quiz.js: an unanswered question shows "time's up" before the
      // server's results arrive. Fast mode moves on by itself.
      if (screen.name !== "question" || screen.phase !== "open" || screen.answerIndex !== null || state.fastMode) return state;
      if (state.autoClassMc) return watchAfterMc(state);
      return {
        ...state,
        screen: { name: "results", question: screen.question, correctIndex: null, mine: { correct: false, points: 0, answerIndex: null }, leaderboard: [] },
      };
    }

    case "connection":
      return { ...state, connected: action.connected };

    case "leave":
      return { ...initialPlayerState(), look: state.look };

    default:
      return state;
  }
}
