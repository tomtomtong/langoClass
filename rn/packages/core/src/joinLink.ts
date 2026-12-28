// The link a QR code opens (public/common.js studentJoinQuery / studentJoinUrl).
// Lango 3.0 and the guest join web both read it, so keep the same params.
import { normalizePin } from "./pin.ts";

export type JoinLinkOptions = { roomId?: string; studentId?: string; name?: string; path?: string; lang?: string; theme?: string };

export function studentJoinQuery({ roomId = "", studentId = "", name = "", path = "/join.html", lang = "", theme = "" }: JoinLinkOptions = {}): string {
  const params = new URLSearchParams();
  const sid = String(studentId || "").trim();
  if (sid) params.set("studentId", sid);
  const displayName = String(name || "").trim();
  if (displayName) params.set("name", displayName.slice(0, 40));
  const room = normalizePin(roomId);
  if (room) params.set("room", room);
  // The class language, so the join page speaks it before the student is in the room.
  const language = String(lang || "").trim();
  if (language) params.set("lang", language.slice(0, 16));
  // Elderly mode: the big type from the first screen, not only once the room has been joined.
  // The lessons for adult learners ("workplace") have their look from the first screen too.
  if (theme === "elderly" || theme === "workplace") params.set("theme", theme);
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
  // The old join page (public/join.js) also took these names; links made for it still work.
  const first = (...keys: string[]) => keys.map((key) => (params.get(key) || "").trim()).find(Boolean) || "";
  return {
    roomId: normalizePin(first("room", "roomId", "pin")),
    studentId: first("studentId", "token", "userId"),
    name: first("name", "nickname", "username", "displayName").slice(0, 40),
  };
}
