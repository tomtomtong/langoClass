// A picture, voice or film a course names, as a full address. On its own so the poster can use it
// without the exercise screens (which draw posters themselves).
export function mediaUrl(origin: string, url: string | null | undefined): string {
  const u = String(url || "").trim();
  if (!u) return "";
  return /^(https?:|data:|blob:)/i.test(u) ? u : `${origin.replace(/\/$/, "")}/${u.replace(/^\//, "")}`;
}
