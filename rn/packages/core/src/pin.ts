// Room codes are 6 digits (public/common.js normalizePin / formatRoomCode).

export function normalizePin(pin: unknown): string {
  return String(pin || "").replace(/\D/g, "").slice(0, 6);
}

// A full 6-digit code, or "" when it is not one.
export function pinOf(value: unknown): string {
  const pin = normalizePin(value);
  return pin.length === 6 ? pin : "";
}

// "123456" -> "123 456", easier to read off a big screen.
export function formatRoomCode(roomId: unknown): string {
  const digits = normalizePin(roomId);
  if (digits.length <= 3) return digits;
  return `${digits.slice(0, 3)} ${digits.slice(3)}`;
}
