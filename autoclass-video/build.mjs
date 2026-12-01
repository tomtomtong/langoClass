// Laptop preview of an autoclass lesson. Lessons are rendered by the video container now
// (docs/autoclass-step2-plan.md: save the script with PUT /api/autoclass/lessons/<id>, then
// POST .../render); this only writes the same HyperFrames project here so you can look at it:
//
//   node build.mjs [lessons/<id>.json]     then   npm run dev   (or npm run check)
//
// The scenes come from ../video-container/autoclass/lesson.mjs, the same code the container runs,
// and the script is checked with ../lib/autoclass-script.mjs, as the Worker does before saving.
// Tommy's lines are voiced with the router's Inworld TTS and cached in assets/voice/ by text.
// Quiz pictures and sound clips (/uploads/autoclass/_media/<name>) are read from media/<name> here
// (not in git: upload the same files with PUT /api/autoclass/media/<name> for the real render).
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { validateLessonScript } from "../lib/autoclass-script.mjs";
import { buildLesson } from "../video-container/autoclass/lesson.mjs";
import { makeVoice } from "../video-container/autoclass/job.mjs";
import { speak } from "../video-container/voice.mjs";

const ROUTER = (process.env.ROUTER_BASE || "https://newcms.lango.ai/api/router").replace(/\/$/, "");
const file = process.argv[2] || "lessons/animal-homes.json";

const checked = validateLessonScript(JSON.parse(readFileSync(file, "utf8")));
if (!checked.ok) {
  for (const e of checked.errors) console.error(`${e.path || "(script)"}: ${e.message}`);
  process.exit(1);
}
const lesson = checked.script;
const { language, speakingRate } = lesson.voice;

// The same voicing as the container (makeVoice in video-container/autoclass/job.mjs): lines with
// <zh>/<yue> tags are cut at the tags and every piece is voiced on its own. Pieces are kept in
// assets/voice/ by voiceKey, so a second build only voices what changed.
const localVoiceCache = async (url) => {
  const name = url.split("/").pop();
  return existsSync(`assets/voice/${name}`) ? new Response(readFileSync(`assets/voice/${name}`)) : new Response("", { status: 404 });
};
const voice = makeVoice({
  dir: ".",
  language,
  rate: speakingRate,
  cacheUrl: "local://voice",
  fetchImpl: localVoiceCache,
  speakLine: (text, lang, rate, voiceId) => {
    console.log(`voiced (${lang}): ${text}`);
    return speak(ROUTER, text, lang, rate, voiceId);
  },
});

function media(url) {
  const name = url.split("/").pop();
  if (!existsSync(`media/${name}`)) throw new Error(`The lesson uses ${url}: put the file at autoclass-video/media/${name}.`);
  mkdirSync("assets/media", { recursive: true });
  copyFileSync(`media/${name}`, `assets/media/${name}`);
  return `assets/media/${name}`;
}

mkdirSync("assets/voice", { recursive: true });
const built = await buildLesson(".", lesson, { voice, mediaUrl: `/uploads/autoclass/${lesson.id}/local`, media });
console.log(`total ${built.total}s`);
for (const s of built.scenes) console.log(`  ${s.id.padEnd(7)} ${String(s.start).padStart(7)}  +${s.duration}${s.pauseAt ? `   pause at ${s.pauseAt}` : ""}`);
console.log(`  tutor breaks: ${built.cues.tutor.breaks.join(", ")}`);
for (const c of built.cues.cues.filter((c) => c.poll)) console.log(`  ${c.poll.id}  ${c.at}  (page only; the video does not change)`);
