// The host's side of the other exercise types: Buzz In
// (public/host-room-quiz.js), Everyone Answers (public/host-open-answer.js)
// and videos (showHostVideoExercise). The room payloads come from
// worker/room-events.js buzzPayload and worker/room-open-answer.js payload;
// a host socket gets the answer key and the audio filled in as base64.
import type { CmsExercise } from "./api.ts";
import { normalizeExerciseType } from "../room/exercise.ts";
import type { BuzzEntry, BuzzPayload, BuzzResponse } from "../room/buzzView.ts";

export type HostMode = "quiz" | "buzzin" | "openAnswer" | "video";

function items(exercise: CmsExercise | null | undefined): any[] {
  return Array.isArray(exercise?.items) ? exercise!.items! : [];
}

// worker/room-events.js buzzTopics / room-open-answer.js openAnswerTopics.
export function topicCount(exercise: CmsExercise | null | undefined): number {
  return items(exercise).filter((item) => String(item?.topic || item?.title || item?.question || item?.text || "").trim()).length;
}

// public/exercise-utils.js videoUrlFromExercise. A lecture.json is played by
// the web lecture player, which the app does not have yet.
export function videoUrlOf(exercise: CmsExercise | null | undefined): string {
  if (normalizeExerciseType(exercise?.type) !== "video") return "";
  const item = items(exercise)[0];
  if (String(item?.lectureUrl || "").trim()) return "";
  const url = String(item?.videoUrl || item?.video_url || "").trim();
  return /\.json(?:[?#]|$)/i.test(url) ? "" : url;
}

// The screen the app runs an exercise on, or null when it stays on the web host for now.
export function hostModeOf(exercise: CmsExercise | null | undefined): HostMode | null {
  switch (normalizeExerciseType(exercise?.type)) {
    case "mcquiz":
    case "fastmcquiz":
      return "quiz";
    case "buzzin":
      return topicCount(exercise) ? "buzzin" : null;
    case "openanswer":
      return topicCount(exercise) ? "openAnswer" : null;
    case "video":
      return videoUrlOf(exercise) ? "video" : null;
    default:
      return null;
  }
}

// ---- Buzz In ----

export type HostBuzzResponse = BuzzResponse & {
  at?: number;
  isCorrect?: boolean | null;
  analysis?: string | null;
  responseAudio?: string | null;
  responseAudioFormat?: string | null;
  analysisAudio?: string | null;
  analysisAudioFormat?: string | null;
};

export type HostBuzzPayload = Omit<BuzzPayload, "responses" | "answerAnnouncement"> & {
  correctAnswer?: string;
  hasNextQuestion?: boolean;
  joinSecondsRemaining?: number;
  canOfferRetry?: boolean;
  responses?: HostBuzzResponse[];
  answerAnnouncement?: { playerId: string; displayName?: string; text?: string; audio?: string | null; format?: string | null } | null;
  topicAudio?: string | null;
  topicAudioFormat?: string | null;
  winner?: BuzzEntry;
};

// What the big screen shows. `reviewed` holds the responses whose recording
// and Tommy's feedback have been played (host-room-quiz.js review sequence),
// so the retry choice waits for them.
export type HostBuzzStage =
  | { kind: "reading" }
  | { kind: "ready" }
  | { kind: "join" }
  | { kind: "empty" }
  | { kind: "calling"; name: string }
  | { kind: "recording"; name: string; retry: boolean }
  | { kind: "checking"; name: string }
  | { kind: "retryChoice"; name: string }
  | { kind: "answered"; name: string };

export function responseKey(response: HostBuzzResponse | null | undefined): string {
  return response ? `${response.playerId}:${response.at ?? ""}` : "";
}

export function latestBuzzResponse(payload: HostBuzzPayload | null): HostBuzzResponse | null {
  const list = payload?.responses || [];
  return list.length ? list[list.length - 1] : null;
}

function nameOf(payload: HostBuzzPayload, playerId: string | null | undefined): string {
  if (!playerId) return "";
  return (payload.buzzes || []).find((b) => b.playerId === playerId)?.displayName || "Student";
}

export function hostBuzzStage(payload: HostBuzzPayload | null, opts: { speaking: boolean; reviewed: (key: string) => boolean }): HostBuzzStage {
  if (!payload || opts.speaking) return { kind: "reading" };
  if (payload.phase === "ready") return { kind: "ready" };
  if (payload.phase === "join") return { kind: "join" };
  if (!(payload.buzzes || []).length) return { kind: "empty" };
  const latest = latestBuzzResponse(payload);
  const student = payload.currentTurn || (payload.buzzes || [])[0];
  const name = student?.displayName || "Student";
  if (latest && (latest.analysisStatus === "pending" || (latest.analysisStatus && !opts.reviewed(responseKey(latest))))) {
    return { kind: "checking", name: latest.displayName || nameOf(payload, latest.playerId) };
  }
  if (payload.pendingRetryPlayerId) return { kind: "retryChoice", name: nameOf(payload, payload.pendingRetryPlayerId) };
  if (payload.phase === "done" || payload.typingComplete) return { kind: "answered", name: latest?.displayName || name };
  if (payload.announcementPending) return { kind: "calling", name };
  return { kind: "recording", name, retry: !!payload.retryActivePlayerId };
}

// ---- Everyone Answers ----

export type HostOpenResponse = HostBuzzResponse & { points?: number };
export type HostOpenPayload = {
  roundId?: string | number;
  phase?: "ready" | "answering" | "done";
  topic?: string;
  image?: string;
  questionIndex?: number;
  totalQuestions?: number;
  hasNextQuestion?: boolean;
  answerSeconds?: number;
  endsAt?: number;
  serverNow?: number;
  closeReason?: string;
  submittedCount?: number;
  totalStudents?: number;
  correctAnswer?: string;
  responses?: HostOpenResponse[];
  topicAudio?: string | null;
  topicAudioFormat?: string | null;
};

// public/host-open-answer.js hostOpenAnswerVerdictLabel.
export function openVerdictKey(entry: HostOpenResponse): string {
  if (entry.analysisStatus === "pending") return "openAnswer.checking";
  if (entry.analysisStatus === "error") return "openAnswer.checkFailed";
  if (entry.answerVerdict === "correct") return "openAnswer.verdictCorrect";
  if (entry.answerVerdict === "partial") return "openAnswer.verdictPartial";
  if (entry.answerVerdict === "incorrect") return "openAnswer.verdictIncorrect";
  return "openAnswer.submitted";
}

export function openRows(payload: HostOpenPayload | null): HostOpenResponse[] {
  return [...(payload?.responses || [])].sort((a, b) => (a.at || 0) - (b.at || 0));
}

export function openStatusKey(payload: HostOpenPayload | null, speaking: boolean): string {
  if (!payload || speaking) return "buzzin.uncleReading";
  if (payload.phase === "ready") return "openAnswer.hostReady";
  if (payload.phase === "answering") return "openAnswer.hostAnswering";
  return payload.closeReason === "all" ? "openAnswer.everyoneAnswered" : "openAnswer.hostClosed";
}

// Room events each screen listens to.
export const HOST_BUZZ_EVENTS = ["buzzin_round_started", "buzzin_join_opened", "buzzin_join_closed", "buzzin_update", "buzzin_response_analyzed"] as const;
export const HOST_OPEN_EVENTS = ["openanswer_round_started", "openanswer_opened", "openanswer_update", "openanswer_closed"] as const;
