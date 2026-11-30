// The link a QR code opens (public/common.js studentJoinQuery / studentJoinUrl).
// Lango 3.0 and the guest join web both read it, so keep the same params.
import { normalizePin } from "./pin.ts";

export type JoinLinkOptions = { roomId?: string; studentId?: string; name?: string; path?: string };

export function studentJoinQuery({ roomId = "", studentId = "", name = "", path = "/join.html" }: JoinLinkOptions = {}): string {
  const params = new URLSearchParams();
  const sid = String(studentId || "").trim();
  if (sid) params.set("studentId", sid);
  const displayName = String(name || "").trim();
  if (displayName) params.set("name", displayName.slice(0, 40));
  const room = normalizePin(roomId);
  if (room) params.set("room", room);
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

export function studentJoinUrl(origin: string, options?: JoinLinkOptions): string {
  return `${String(origin).replace(/\/$/, "")}${studentJoinQuery(options)}`;
}

// Reads a join link back: { roomId, studentId, name }.
export function parseJoinLink(link: string): { roomId: string; studentId: string; name: string } {
  let params: URLSearchParams;
  try {
    params = new URL(link, "https://lango.invalid").searchParams;
  } catch {
    params = new URLSearchParams();
  }
  return {
    roomId: normalizePin(params.get("room") || params.get("pin")),
    studentId: (params.get("studentId") || "").trim(),
    name: (params.get("name") || "").trim().slice(0, 40),
  };
}
