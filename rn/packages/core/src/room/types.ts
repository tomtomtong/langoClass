// Payloads of the room events a student's phone gets (worker/room-events.js).

export type LeaderboardRow = { id: string; name: string; score: number; playerId?: string };
export type AccuracyRow = { id: string; name: string; correctAnswers: number; accuracyPercent: number };

export type QuestionPayload = {
  questionIndex: number;
  totalQuestions: number;
  text: string;
  options?: string[];
  image?: string | null;
  points?: number;
  fastMode?: boolean;
  serverNow?: number;
  // question_preview
  previewSeconds?: number;
  previewEndsAt?: number;
  // question_start
  timeLimit?: number;
  endsAt?: number;
};

export type QuestionResult = {
  playerId: string;
  name: string;
  correct: boolean;
  points: number;
  answerIndex: number | null;
};

export type QuestionResultsPayload = {
  questionIndex: number;
  totalQuestions?: number;
  // The question itself, for a phone that came back on the results.
  text?: string;
  options?: string[];
  correctIndex: number;
  answerCounts?: number[];
  results: QuestionResult[];
  leaderboard: LeaderboardRow[];
};

export type AnswerReview = { questionIndex: number; text: string; options: string[]; correctIndex: number };
export type AnswerHistoryEntry = { playerId: string; answerIndex: number | null; correct: boolean };

export type GameFinishedPayload = {
  leaderboard: LeaderboardRow[];
  accuracyLeaderboard?: AccuracyRow[];
  answerReview?: AnswerReview[];
  answerHistory?: AnswerHistoryEntry[][];
  exerciseLeaderboard?: LeaderboardRow[];
  semesterLeaderboard?: LeaderboardRow[];
};

export type RoomTutorState = {
  enabled?: boolean;
  presenter?: "vivana" | "uncle-tommy";
  full?: boolean;
  waitMs?: number;
};

export type JoinSessionAck = {
  ok: boolean;
  error?: string;
  errorCode?: string;
  roomId?: string;
  userId?: string;
  displayName?: string;
  sessionStatus?: string;
  tutor?: RoomTutorState;
  uiLocale?: string;
  theme?: string;
  [key: string]: unknown;
};

export type Seat = { roomId: string; userId: string; displayName: string };
