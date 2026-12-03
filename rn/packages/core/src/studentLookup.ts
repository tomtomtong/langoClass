// The class open for a student right now (GET /api/join/lookup, worker/room-api.js).
// Lango 3.0 opens /join.html?studentId=… without a room code; the old join page
// (public/join.js initStudentIdJoin) asked this to find the room.
import { normalizePin } from "./pin.ts";

export type StudentRoom = { roomId: string; userId: string; displayName: string };

// null: no class open for this student. Throws when the server can't be reached.
export async function lookupStudentRoom(
  origin: string,
  studentId: string,
  { fetcher = fetch, signal }: { fetcher?: typeof fetch; signal?: AbortSignal } = {}
): Promise<StudentRoom | null> {
  const sid = String(studentId || "").trim();
  if (!sid) return null;
  const url = `${String(origin).replace(/\/+$/, "")}/api/join/lookup?studentId=${encodeURIComponent(sid)}`;
  const res = await fetcher(url, { headers: { Accept: "application/json" }, cache: "no-store", signal });
  if (res.status === 404) return null;
  const data = (await res.json().catch(() => null)) as { ok?: boolean; roomId?: string; userId?: string; displayName?: string } | null;
  if (!res.ok || !data?.ok) throw new Error(`lookup failed (${res.status})`);
  const roomId = normalizePin(data.roomId || "");
  if (roomId.length !== 6) return null;
  return { roomId, userId: String(data.userId || sid), displayName: String(data.displayName || "") };
}
