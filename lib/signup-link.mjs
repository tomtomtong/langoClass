// The page where a guest makes a Lango App account after a class: a school's own invite link, set on
// the lesson (`signUpUrl`). The host passes it to the room and the room to every phone, so only an
// https link on lango.ai (or one of its sub-domains) is let through: a script can never send students
// to another site.
const MAX_LENGTH = 300;

export function signUpLink(value) {
  const text = String(value ?? "").trim();
  if (!text || text.length > MAX_LENGTH) return "";
  try {
    const url = new URL(text);
    const host = url.hostname.toLowerCase();
    const ours = host === "lango.ai" || host.endsWith(".lango.ai");
    return url.protocol === "https:" && ours && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}
