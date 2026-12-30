// This site and the parent app (parent.lango.ai) talk server to server with FAMILY_LINK_SECRET, which only the two
// of them have (CLASS_LINK_SECRET over there). Without it set, nobody can sign in or buy, and the rest works as before.
const PARENT_APP = "https://parent.lango.ai";
const TIMEOUT_MS = 6000;

export const FAMILY_ID = /^[A-Za-z0-9_-]{16,64}$/;

export async function sha256(text) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text))));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

const secretOf = (env) => String(env?.FAMILY_LINK_SECRET || "").trim();

export function signInReady(env) {
  return !!secretOf(env);
}

export function parentApp(env) {
  return String(env.PARENT_APP_ORIGIN || PARENT_APP).replace(/\/+$/, "");
}

// The two hashes are the same length, so comparing them tells nothing about the secret.
export async function fromParentApp(request, env) {
  if (!signInReady(env)) return false;
  const [given, wanted] = await Promise.all([sha256(request.headers.get("x-family-link-secret") || ""), sha256(secretOf(env))]);
  let different = 0;
  for (let i = 0; i < wanted.length; i += 1) different |= given.charCodeAt(i) ^ wanted.charCodeAt(i);
  return different === 0;
}

// Asks the parent app's server. { ok, status, body }; status 0 when it did not answer.
export async function askParentApp(env, step, body) {
  if (!signInReady(env)) return { ok: false, status: 0, body: null };
  try {
    const res = await fetch(`${parentApp(env)}/api/internal/class/${step}`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-family-link-secret": secretOf(env) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return { ok: res.ok, status: res.status, body: await res.json().catch(() => null) };
  } catch {
    return { ok: false, status: 0, body: null };
  }
}
