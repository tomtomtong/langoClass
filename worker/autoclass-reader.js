// Reads a web page as plain text, for the AI lesson writer's "teaching material" (POST /api/autoclass/ai/page).
// The Worker fetches the address for the teacher, so it is guarded: https only, no addresses written as
// numbers, no local or internal names, no odd ports, a few redirects (each one checked again), a short wait,
// a size cap, and text pages only. Free to the teacher; the daily limit does not count it.
import { MAX_MATERIAL } from "../lib/autoclass-ai.mjs";

const MAX_BYTES = 1_500_000;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 8000;

// "" when the address may be read, else why not.
export function pageAddressProblem(value) {
  let url;
  try {
    url = new URL(String(value || "").trim());
  } catch {
    return "That is not a web address.";
  }
  if (url.protocol !== "https:") return "Only https:// addresses can be read.";
  if (url.username || url.password) return "The address must not contain a login.";
  if (url.port && url.port !== "443") return "That address uses an unusual port.";
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!host.includes(".") || host.startsWith("[") || /^[\d.]+$/.test(host) || /^\d+$/.test(host.split(".").pop())) return "Use a website name, not a number.";
  if (/(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|invalid)$/.test(host)) return "That address is not a public website.";
  return "";
}

// A tag, even when an attribute value holds a ">" (Wikipedia's data-mw does).
const ANY_TAG = /<(?:[^>"']|"[^"]*"|'[^']*')*>/g;
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", hellip: "…", ndash: "–", mdash: "—" };
function decode(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, name) => {
    if (name[0] === "#") {
      const code = name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : " ";
    }
    return ENTITIES[name.toLowerCase()] ?? m;
  });
}

// The words of an HTML page: no scripts, styles, menus or footers, one line per block.
export function htmlToText(html) {
  const source = String(html || "");
  const title = decode((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(source)?.[1] || "").replace(/\s+/g, " ").trim()).slice(0, 160);
  // The article itself when the page marks it (<main>, else <article>), not the menus around it.
  const body = /<main\b[\s\S]*?<\/main\s*>/i.exec(source)?.[0] || /<article\b[\s\S]*?<\/article\s*>/i.exec(source)?.[0] || source;
  const text = body
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|template|head|title|nav|aside|footer|form|iframe|button|select)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<\/(p|div|section|article|li|ul|ol|h[1-6]|tr|table|blockquote|pre)\s*>|<br\s*\/?>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "\n- ")
    .replace(/<h[1-6]\b[^>]*>/gi, "\n\n## ")
    .replace(ANY_TAG, " ");
  const lines = decode(text)
    .split("\n")
    .map((line) => line.replace(/[ \t ]+/g, " ").trim())
    .filter(Boolean);
  return { title, text: dropLinkLists(lines).join("\n") };
}

// A long run of tiny list items is a menu or a language list, not material (a real list is shorter).
function dropLinkLists(lines) {
  const out = [];
  for (let i = 0; i < lines.length; ) {
    let j = i;
    while (j < lines.length && lines[j].startsWith("- ") && lines[j].length < 40) j++;
    if (j - i >= 12) i = j;
    else out.push(lines[i++]);
  }
  return out;
}

async function readCapped(response) {
  const reader = response.body?.getReader?.();
  if (!reader) return (await response.text()).slice(0, MAX_BYTES);
  const decoder = new TextDecoder();
  let out = "";
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    out += decoder.decode(value, { stream: true });
    if (size >= MAX_BYTES) {
      await reader.cancel().catch(() => {});
      break;
    }
  }
  return out;
}

// → { ok: true, title, text, truncated, url } or { ok: false, message }
export async function readPage(address, { fetcher = fetch } = {}) {
  let url = String(address || "").trim();
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const problem = pageAddressProblem(url);
    if (problem) return { ok: false, message: problem };
    let response;
    try {
      response = await fetcher(url, {
        redirect: "manual",
        headers: { accept: "text/html,text/plain;q=0.9", "user-agent": "LangoAutoclassReader/1.0" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      return { ok: false, message: "That page could not be reached." };
    }
    if (response.status >= 300 && response.status < 400) {
      const next = response.headers.get("location");
      if (!next) return { ok: false, message: "That page could not be read." };
      try {
        url = new URL(next, url).href;
      } catch {
        return { ok: false, message: "That page could not be read." };
      }
      continue;
    }
    if (!response.ok) return { ok: false, message: `That page answered ${response.status}.` };
    const type = String(response.headers.get("content-type") || "").toLowerCase();
    if (type && !/^(text\/(html|plain)|application\/xhtml)/.test(type)) return { ok: false, message: "That address is not a web page with text." };
    const raw = await readCapped(response);
    const { title, text } = /html/.test(type) || /^\s*</.test(raw) ? htmlToText(raw) : { title: "", text: raw.replace(/\r/g, "").trim() };
    if (text.length < 40) return { ok: false, message: "That page has hardly any text to read." };
    return { ok: true, url, title, text: text.slice(0, MAX_MATERIAL), truncated: text.length > MAX_MATERIAL };
  }
  return { ok: false, message: "That address redirects too many times." };
}
