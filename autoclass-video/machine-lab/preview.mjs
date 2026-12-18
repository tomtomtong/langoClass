import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { mkdtemp, readFile, readdir, stat, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { spokenLines, validateLessonScript } from "../../lib/autoclass-script.mjs";

const run = promisify(execFile);
const folder = fileURLToPath(new URL(".", import.meta.url));
const lessonDir = resolve(folder, "../lessons");
const publicDir = resolve(folder, "../../public");
const audioDir = join(folder, "audio");
const cacheDir = await mkdtemp(join(tmpdir(), "machine-lab-voices-"));
const lessons = new Map();
for (const name of (await readdir(lessonDir)).filter((file) => /^machine-lab-.*\.json$/.test(file)).sort()) {
  const validated = validateLessonScript(JSON.parse(await readFile(join(lessonDir, name), "utf8")));
  if (!validated.ok) throw new Error(JSON.stringify(validated.errors));
  lessons.set(validated.script.id, validated.script);
}

const voiceJobs = new Map();
const lines = new Map([...lessons].map(([id, script]) => [id, new Set(spokenLines(script).map((line) => line.trim()))]));
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript",
  ".json": "application/json", ".png": "image/png", ".webp": "image/webp",
  ".woff2": "font/woff2", ".webm": "video/webm", ".mp3": "audio/mpeg", ".wav": "audio/wav",
};

function json(res, data, status = 200) {
  res.writeHead(status, { "Content-Type": types[".json"] }).end(JSON.stringify(data));
}

async function localVoice(text) {
  const key = createHash("sha256").update(text).digest("hex");
  if (!voiceJobs.has(key)) {
    const original = join(cacheDir, `${key}.aiff`);
    const wav = join(cacheDir, `${key}.wav`);
    const job = (async () => {
      await run("say", ["-v", "Sinji", "-o", original, text], { timeout: 20000 });
      await run("afconvert", ["-f", "WAVE", "-d", "LEI16", original, wav], { timeout: 10000 });
      await unlink(original).catch(() => {});
      if ((await stat(wav)).size < 1000) throw new Error("Empty local voice sample.");
    })();
    voiceJobs.set(key, job);
    job.catch(() => voiceJobs.delete(key));
  }
  await voiceJobs.get(key);
  return `/preview-voice/${key}.wav`;
}

async function sendFile(req, res, root, name) {
  const file = resolve(root, name);
  if (!file.startsWith(root.endsWith(sep) ? root : root + sep)) return json(res, { error: "Not found" }, 404);
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return json(res, { error: "Not found" }, 404);
  const headers = { "Content-Type": types[extname(file)] || "application/octet-stream", "Accept-Ranges": "bytes" };
  const match = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
  const start = match ? Number(match[1]) : 0;
  const end = match && match[2] ? Math.min(Number(match[2]), info.size - 1) : info.size - 1;
  if (start > end) return res.writeHead(416, { "Content-Range": `bytes */${info.size}` }).end();
  if (match) headers["Content-Range"] = `bytes ${start}-${end}/${info.size}`;
  res.writeHead(match ? 206 : 200, { ...headers, "Content-Length": end - start + 1 });
  if (req.method === "HEAD") return res.end();
  const stream = createReadStream(file, { start, end });
  res.on("close", () => stream.destroy());
  stream.pipe(res);
}

async function route(req, res) {
  const path = new URL(req.url, "http://localhost").pathname;
  if (path === "/preview-lessons") return json(res, [...lessons.values()]);
  if (req.method === "POST") {
    const voice = /^\/api\/autoclass\/lessons\/(machine-lab-[a-z0-9-]+)\/voice$/.exec(path);
    if (!voice) return json(res, {}, 404);
    let body = "";
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 4096) return json(res, {}, 413);
    }
    const { text } = JSON.parse(body);
    if (!lines.get(voice[1])?.has(text)) return json(res, {}, 404);
    return json(res, { url: await localVoice(text) });
  }
  if (path === "/") return sendFile(req, res, folder, "preview.html");
  if (path === "/harness.html") return sendFile(req, res, folder, "harness.html");
  if (path === "/preview.js") return sendFile(req, res, folder, "preview.js");
  if (path.startsWith("/preview-voice/")) return sendFile(req, res, cacheDir, path.split("/").pop());
  if (path.startsWith("/uploads/autoclass/_media/")) return sendFile(req, res, audioDir, path.split("/").pop());
  return sendFile(req, res, publicDir, decodeURIComponent(path.slice(1)));
}

const port = Number(process.env.PORT || process.env.MACHINE_LAB_PORT || 4189);
createServer((req, res) => void route(req, res).catch((err) => {
  console.warn(err.message);
  if (!res.headersSent) json(res, { error: "Local preview request failed" }, 503);
  else res.end();
})).listen(port, "127.0.0.1", () => {
  console.log(`日常機械研究所 http://127.0.0.1:${port}/`);
});
