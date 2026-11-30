// What a student's phone shows during a Buzz In round, from the room's
// buzzin_* payload (worker/room-events.js buzzPayload). Follows
// join-room-quiz.js updateStudentBuzzinUi / updateStudentBuzzinTurnUi.

export type BuzzEntry = { playerId: string; displayName: string; rank?: number };
export type BuzzResponse = {
  playerId: string;
  displayName?: string;
  text?: string;
  analysisStatus?: "pending" | "done" | "error";
  answerVerdict?: "correct" | "partial" | "incorrect" | null;
  spokenFeedback?: string | null;
};
export type BuzzPayload = {
  roundId?: string | number;
  phase?: "ready" | "join" | "typing" | "done";
  status?: string;
  buzzes?: BuzzEntry[];
  currentTurn?: BuzzEntry | null;
  responses?: BuzzResponse[];
  typingComplete?: boolean;
  joinEndsAt?: number;
  serverNow?: number;
  topic?: string;
  image?: string;
  questionIndex?: number;
  totalQuestions?: number;
  announcementPending?: boolean;
  pendingRetryPlayerId?: string | null;
  retryActivePlayerId?: string | null;
  answerAnnouncement?: { playerId: string; displayName?: string } | null;
  active?: boolean;
};

export type BuzzView =
  | { kind: "wait" }
  | { kind: "canBuzz"; joinEndsAt: number }
  // Someone else buzzed first.
  | { kind: "tooLate"; name: string }
  // Someone else was picked and is answering.
  | { kind: "watching"; name: string }
  | { kind: "noOne" }
  // The student's turn. Record stays locked while Uncle Tommy still speaks.
  | { kind: "myTurn"; waitingForTommy: boolean; retry: boolean; announced: boolean }
  | { kind: "analyzing" }
  | { kind: "retryWait"; partial: boolean }
  | { kind: "submitted" }
  | { kind: "roundComplete" };

// How long a student waits for the host to say Uncle Tommy has finished
// before Record unlocks anyway (host closed the tab, lost connection...).
export const BUZZ_ANNOUNCE_WAIT_MAX_MS = 30000;

const same = (a: unknown, b: unknown) => a != null && b != null && String(a) === String(b);

function latestResponse(payload: BuzzPayload, playerId: string): BuzzResponse | null {
  const mine = (payload.responses || []).filter((item) => same(item.playerId, playerId));
  return mine.length ? mine[mine.length - 1] : null;
}

function activeStudent(payload: BuzzPayload): BuzzEntry | null {
  if (payload.answerAnnouncement?.playerId) {
    const named = (payload.buzzes || []).find((item) => same(item.playerId, payload.answerAnnouncement!.playerId));
    return named || { playerId: payload.answerAnnouncement.playerId, displayName: payload.answerAnnouncement.displayName || "" };
  }
  return payload.currentTurn || (payload.buzzes || [])[0] || null;
}

// announceWaitOver: the hook has waited BUZZ_ANNOUNCE_WAIT_MAX_MS for Tommy.
export function buzzView(payload: BuzzPayload | null, playerId: string, { announceWaitOver = false } = {}): BuzzView {
  if (!payload || payload.active === false) return { kind: "wait" };
  const phase = payload.phase || "join";
  if (phase === "ready") return { kind: "wait" };
  const buzzes = payload.buzzes || [];
  const myBuzz = buzzes.find((item) => same(item.playerId, playerId));
  const first = buzzes[0] || null;
  const isMyTurn = same(payload.currentTurn?.playerId, playerId) || (!payload.currentTurn && same(first?.playerId, playerId));
  const other = activeStudent(payload);
  const otherName = other?.displayName || "";

  if (phase === "join") {
    if (myBuzz) return { kind: "myTurn", waitingForTommy: true, retry: false, announced: false };
    if (buzzes.length) return { kind: "tooLate", name: otherName };
    return { kind: "canBuzz", joinEndsAt: Number(payload.joinEndsAt) || 0 };
  }

  if (!myBuzz) {
    if (!buzzes.length) return phase === "done" ? { kind: "noOne" } : { kind: "wait" };
    const announcedOther = payload.answerAnnouncement && !same(payload.answerAnnouncement.playerId, playerId);
    return announcedOther ? { kind: "watching", name: otherName } : { kind: "tooLate", name: otherName };
  }

  const mine = latestResponse(payload, playerId);
  if (same(payload.pendingRetryPlayerId, playerId)) return { kind: "retryWait", partial: mine?.answerVerdict === "partial" };
  const announced = same(payload.answerAnnouncement?.playerId, playerId);
  if (same(payload.retryActivePlayerId, playerId)) return { kind: "myTurn", waitingForTommy: false, retry: true, announced };
  if (mine?.analysisStatus === "pending") return { kind: "analyzing" };
  if (mine && payload.typingComplete) return { kind: "submitted" };
  if (mine) return { kind: "analyzing" };
  if (payload.typingComplete) return { kind: "roundComplete" };
  if (isMyTurn) {
    const waitingForTommy = !!payload.announcementPending && !announceWaitOver;
    return { kind: "myTurn", waitingForTommy, retry: false, announced };
  }
  return { kind: "watching", name: otherName };
}
