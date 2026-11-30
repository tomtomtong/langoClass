// The host's side of an MC / Fast MC quiz in a class room
// (public/host-room-quiz.js), as a reducer over the room's quiz events.
// The big screen shows: Tommy reading the question (or a silent read),
// the question with its countdown and the answers coming in, then the
// results in two steps (answer and spread, then who got it right), and at
// the end the leaderboards. Fast MC shows no results between questions.
import type { CmsExercise } from "./api.ts";
import { normalizeExerciseType } from "../room/exercise.ts";
import type { AccuracyRow, LeaderboardRow, QuestionResult } from "../room/types.ts";

export type QuizQuestionPayload = { text: string; options: string[]; correctIndex: number; timeLimit: number; image: string | null };
export type QuizPayload = { title: string; questions: QuizQuestionPayload[]; fastMode: boolean; speakLangCode?: string };

export function isLiveQuiz(exercise: CmsExercise | null | undefined): boolean {
  const type = normalizeExerciseType(exercise?.type);
  return type === "mcquiz" || type === "fastmcquiz";
}

// public/exercise-utils.js mcQuizPayloadFromExercise: one right answer per
// question, empty options dropped, questions with fewer than two options dropped.
export function quizFromExercise(exercise: CmsExercise): QuizPayload | null {
  if (!isLiveQuiz(exercise)) return null;
  const questions = (exercise.items || [])
    .map((item: any) => {
      const options = (item?.options || [])
        .map((o: any) => ({ text: String(o?.text || "").trim(), isCorrect: !!o?.isCorrect }))
        .filter((o: { text: string }) => o.text);
      const firstCorrect = options.findIndex((o: { isCorrect: boolean }) => o.isCorrect);
      const image = String(item?.image || item?.imageUrl || "").trim();
      return {
        text: String(item?.title || item?.question || "").trim(),
        options: options.map((o: { text: string }) => o.text),
        correctIndex: firstCorrect >= 0 ? firstCorrect : 0,
        timeLimit: Number(item?.timeLimit ?? item?.duration_seconds ?? 15) || 15,
        image: image || null,
      };
    })
    .filter((q: QuizQuestionPayload) => q.text && q.options.length >= 2);
  const speakLangCode = String((exercise as any).speakLangCode || "").trim().toLowerCase().split(/[-_]/)[0].slice(0, 8);
  return {
    title: String(exercise.title || exercise.subTitle || "Class quiz"),
    questions,
    fastMode: normalizeExerciseType(exercise.type) === "fastmcquiz",
    ...(speakLangCode ? { speakLangCode } : {}),
  };
}

export type HostQuestion = {
  index: number;
  total: number;
  text: string;
  options: string[];
  image: string | null;
  points: number;
  timeLimit: number;
  // Server times (ms); the screen turns them into local time with the server clock.
  endsAt: number | null;
  previewEndsAt: number | null;
  previewSeconds: number;
};


export type HostQuizPhase = "idle" | "starting" | "speaking" | "preview" | "question" | "between" | "results" | "finished";

export type HostQuizState = {
  phase: HostQuizPhase;
  fastMode: boolean;
  question: HostQuestion | null;
  answered: number;
  players: number;
  // Results come in two steps: 1 the answer and spread, 2 who got it right.
  resultsStep: 1 | 2;
  results: { correctIndex: number; answerCounts: number[]; results: QuestionResult[]; leaderboard: LeaderboardRow[] } | null;
  isLastBetween: boolean;
  finished: { exerciseLeaderboard: LeaderboardRow[]; semesterLeaderboard: LeaderboardRow[]; accuracyLeaderboard: AccuracyRow[]; totalQuestions: number } | null;
  endedReason: string;
};

export type HostQuizAction =
  | { type: "event"; event: string; data?: any }
  | { type: "started"; fastMode: boolean; total: number }
  | { type: "revealBoard" }
  | { type: "reset" };

export function initialHostQuizState(): HostQuizState {
  return { phase: "idle", fastMode: false, question: null, answered: 0, players: 0, resultsStep: 1, results: null, isLastBetween: false, finished: null, endedReason: "" };
}

function questionFrom(data: any, prev: HostQuestion | null, fastMode: boolean): HostQuestion {
  const index = Number(data?.questionIndex ?? prev?.index ?? 0);
  const same = prev && prev.index === index;
  return {
    index,
    total: Number(data?.totalQuestions ?? prev?.total ?? 1),
    text: String(data?.text ?? (same ? prev!.text : "")),
    options: Array.isArray(data?.options) ? data.options.map(String) : same ? prev!.options : [],
    image: data?.image ?? (same ? prev!.image : null) ?? null,
    points: Number(data?.points || (same && prev!.points) || (fastMode ? 500 : 300)),
    timeLimit: Number(data?.timeLimit || (same && prev!.timeLimit) || 15),
    endsAt: data?.endsAt ? Number(data.endsAt) : null,
    previewEndsAt: data?.previewEndsAt ? Number(data.previewEndsAt) : null,
    previewSeconds: Number(data?.previewSeconds || 5),
  };
}

export function hostQuizReducer(state: HostQuizState, action: HostQuizAction): HostQuizState {
  switch (action.type) {
    case "reset":
      return initialHostQuizState();
    case "started":
      return { ...initialHostQuizState(), phase: "starting", fastMode: action.fastMode, question: null, players: 0 };
    case "revealBoard":
      return state.phase === "results" ? { ...state, resultsStep: 2 } : state;
    case "event":
      break;
    default:
      return state;
  }
  const { event, data } = action;
  switch (event) {
    case "game_starting":
      return { ...state, phase: state.phase === "idle" || state.phase === "starting" ? "starting" : state.phase, fastMode: !!data?.fastMode };
    case "question_speaking": {
      const fastMode = data?.fastMode ?? state.fastMode;
      return { ...state, phase: "speaking", fastMode: !!fastMode, question: questionFrom(data, state.question, !!fastMode), answered: 0, results: null, resultsStep: 1 };
    }
    case "question_preview":
      return { ...state, phase: "preview", question: questionFrom(data, state.question, state.fastMode), answered: 0, results: null, resultsStep: 1 };
    case "question_start": {
      const fastMode = data?.fastMode ?? state.fastMode;
      return { ...state, phase: "question", fastMode: !!fastMode, question: questionFrom(data, state.question, !!fastMode), answered: 0, results: null, resultsStep: 1 };
    }
    case "answer_count":
      if (state.question && Number(data?.questionIndex) !== state.question.index) return state;
      return { ...state, answered: Number(data?.answered || 0), players: Number(data?.total || state.players) };
    case "question_between":
      return { ...state, phase: "between", isLastBetween: !!data?.isLast };
    case "question_results":
      if (state.fastMode) return state;
      return {
        ...state,
        phase: "results",
        resultsStep: 1,
        results: {
          correctIndex: Number(data?.correctIndex ?? 0),
          answerCounts: Array.isArray(data?.answerCounts) ? data.answerCounts.map(Number) : [],
          results: Array.isArray(data?.results) ? data.results : [],
          leaderboard: Array.isArray(data?.leaderboard) ? data.leaderboard : [],
        },
      };
    case "game_finished":
      return {
        ...state,
        phase: "finished",
        finished: {
          exerciseLeaderboard: data?.exerciseLeaderboard || data?.leaderboard || [],
          semesterLeaderboard: data?.semesterLeaderboard || [],
          accuracyLeaderboard: data?.accuracyLeaderboard || [],
          totalQuestions: Array.isArray(data?.answerReview) ? data.answerReview.length : state.question?.total || 0,
        },
      };
    case "game_ended":
      return { ...initialHostQuizState(), endedReason: String(data?.reason || "ended") };
    case "room_quiz_cleared":
      return state.phase === "finished" ? state : initialHostQuizState();
    default:
      return state;
  }
}

export const HOST_QUIZ_EVENTS = [
  "game_starting",
  "question_speaking",
  "question_preview",
  "question_start",
  "answer_count",
  "question_between",
  "question_results",
  "game_finished",
  "game_ended",
  "room_quiz_cleared",
];

// The bars under the results: count and share per option, with the right one marked.
export function answerSpread(options: string[], answerCounts: number[], correctIndex: number) {
  const total = answerCounts.reduce((sum, n) => sum + (Number(n) || 0), 0);
  return options.map((text, index) => {
    const count = Number(answerCounts[index] || 0);
    return { index, text, count, share: total ? count / total : 0, correct: index === correctIndex };
  });
}
