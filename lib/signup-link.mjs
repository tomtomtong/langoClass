// The page where a guest makes a Lango App account after a class: a school's own invite link, set on
// the lesson (`signUpUrl`). The host passes it to the room and the room to every phone, so only an
// https link on lango.ai (or one of its sub-domains) is let through: a script can never send students
// to another site.
const MAX_LENGTH = 300;

export function signUpLink(value) {
  return langoLink(value);
}

// Where a lesson's practice in the Lango app may be (`practice.url`): lango.ai, and the open IELTS demo, which has
// no lango.ai address yet.
const PRACTICE_HOSTS = ["lango-ielts-demo.langolearningapp.workers.dev"];

export function practiceLink(value) {
  return langoLink(value, PRACTICE_HOSTS);
}

// What the phones get of a lesson's practice: { url, title, note, open }, or null. `open` is true from the moment the
// big screen shows the practice page; until then the phones keep it for the end of the class.
export function practiceForRoom(value) {
  if (!value || typeof value !== "object") return null;
  const url = practiceLink(value.url);
  const text = (v, max) => String(v ?? "").trim().slice(0, max);
  const title = text(value.title, 60);
  return url && title ? { url, title, note: text(value.note, 80), open: value.open === true } : null;
}

function langoLink(value, others = []) {
  const text = String(value ?? "").trim();
  if (!text || text.length > MAX_LENGTH) return "";
  try {
    const url = new URL(text);
    const host = url.hostname.toLowerCase();
    const ours = host === "lango.ai" || host.endsWith(".lango.ai") || others.includes(host);
    return url.protocol === "https:" && ours && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}
