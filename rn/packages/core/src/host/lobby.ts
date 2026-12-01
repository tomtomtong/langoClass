// The waiting room's student list (public/host.js renderParticipants): the
// class roster with who has joined, then guests who are not on the roster.
// Only students online right now are shown as joined.
import type { ClassStudent } from "./api.ts";

export type Participant = { id?: string; userId: string; displayName: string; isReady?: boolean; online?: boolean; joinedAt?: number };

export type LobbyRow = { key: string; name: string; joined: boolean; guest: boolean };

export type Lobby = { rows: LobbyRow[]; rosterJoined: number; rosterTotal: number; online: number; guests: number };

function normalizeName(name: unknown): string {
  return String(name || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function studentName(student: ClassStudent): string {
  return String(student.fullName || student.firstName || "Student").trim() || "Student";
}

export function studentJoinId(student: ClassStudent): string {
  return String(student.studentCode ?? (student as any).student_id ?? student.id ?? (student as any).username ?? "").trim();
}

export function participantMatchesStudent(participant: Participant, student: ClassStudent): boolean {
  const userId = participant.userId != null ? String(participant.userId) : "";
  const joinId = studentJoinId(student);
  if (userId && joinId && userId === joinId) return true;
  if (userId && student.id != null && userId === String(student.id)) return true;
  const name = normalizeName(participant.displayName);
  if (!name) return false;
  if (name === normalizeName(student.fullName)) return true;
  return name === normalizeName(`${student.firstName || ""} ${student.lastName || ""}`);
}

export function lobbyRows(roster: ClassStudent[], participants: Participant[]): Lobby {
  const online = (participants || []).filter((p) => p && p.online !== false);
  const matched = new Set<string>();
  const rosterRows: LobbyRow[] = (roster || []).map((student, index) => {
    const participant = online.find((p) => !matched.has(String(p.userId)) && participantMatchesStudent(p, student));
    if (participant) matched.add(String(participant.userId));
    return {
      key: `s:${student.id ?? studentJoinId(student) ?? index}`,
      name: participant?.displayName || studentName(student),
      joined: !!participant,
      guest: false,
    };
  });
  const guestRows: LobbyRow[] = online
    .filter((p) => !matched.has(String(p.userId)))
    .map((p) => ({ key: `p:${p.userId}`, name: p.displayName || "Student", joined: true, guest: true }));
  // Joined students first, so the names that matter are at the top.
  const rows = [...rosterRows.filter((r) => r.joined), ...guestRows, ...rosterRows.filter((r) => !r.joined)];
  return {
    rows,
    rosterJoined: rosterRows.filter((r) => r.joined).length,
    rosterTotal: rosterRows.length,
    online: online.length,
    guests: guestRows.length,
  };
}


// ---- The waiting room's clock and music (public/host.js startWaitingTimer, HOST_BGM_*) ----
export const WAITING_SECONDS = 300; // "Start in 05 : 00"
export const WAITING_URGENT_SECONDS = 10; // the last seconds pulse on each tick
export const HOST_BGM_VOLUME = 0.2; // under the sound effects

// Whole seconds left, by the wall clock, so a slow screen never falls behind.
export function waitingLeft(endsAt: number, now: number): number {
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}

// "04 : 07"
export function formatWaitingTimer(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")} : ${String(s % 60).padStart(2, "0")}`;
}

// The rows that have just joined (not in `seen`), and `seen` updated. The first call only learns
// who is there, so a full room does not all pop at once.
export function newlyJoined(rows: LobbyRow[], seen: Set<string> | null): { keys: string[]; seen: Set<string> } {
  const joined = rows.filter((r) => r.joined).map((r) => r.key);
  if (!seen) return { keys: [], seen: new Set(joined) };
  return { keys: joined.filter((k) => !seen.has(k)), seen: new Set(joined) };
}
