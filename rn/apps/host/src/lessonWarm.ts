// Gets a lesson ready before its page opens: the waiting room knows which lesson comes next, so its script and sounds
// are fetched while the class is still scanning in. The lesson page (useAutoclass.ts) then takes over what is here,
// and with everything in it shows Start at once. One lesson at a time; nothing here ever fails aloud.
import { Autoclass, type Teacher } from "@lango/core";
import { fetchLessonScript } from "./lessonScript.ts";
import { LiveLessonPlayer } from "./liveLessonPlayer.ts";

// How many scenes after the opening are ready before Start; the rest comes in while they play.
export const SOON_SCENES = 2;
// A lesson may be saved again while its waiting room is open, so an older script is read anew.
const FRESH_MS = 10 * 60 * 1000;

type Warm = { key: string; at: number; script: Promise<Autoclass.LivePayload>; player: LiveLessonPlayer; stopped: boolean };
let warm: Warm | null = null;
const keyOf = (origin: string, lessonId: string) => `${origin.replace(/\/$/, "")}|${lessonId}`;

async function readScript(origin: string, lessonId: string, teacher: Teacher | null): Promise<Autoclass.LivePayload> {
  const res = await fetchLessonScript(origin, lessonId, teacher);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || `No lesson "${lessonId}".`);
  return data;
}

// `from`: the scene it will start at. `results`: also what only a results page may say (see LiveLessonPlayer.prepare).
export function warmLesson({ origin, lessonId, teacher, from = 0, results }: { origin: string; lessonId: string; teacher: Teacher | null; from?: number; results: "recorded" | "all" }): void {
  const key = keyOf(origin, lessonId);
  if (warm?.key === key && !warm.stopped && Date.now() - warm.at < FRESH_MS) return;
  coolLesson();
  const mine: Warm = { key, at: Date.now(), script: readScript(origin, lessonId, teacher), player: new LiveLessonPlayer(), stopped: false };
  warm = mine;
  mine.script
    .then((data) => {
      if (mine.stopped) return;
      mine.player.load(origin, data, Autoclass.liveLesson(data));
      return mine.player.prepare({ from: Autoclass.playingScene(data.script?.scenes, from, false), scenes: SOON_SCENES, results }, undefined, () => mine.stopped);
    })
    .catch(() => {
      if (warm === mine) warm = null; // the lesson page asks again, and says what is wrong
    });
}

// Stops fetching. What is here stays for the lesson page.
export function coolLesson(): void {
  if (warm) warm.stopped = true;
}

// The lesson as the page opens it: from the waiting room when that is recent, else read now. `player` holds the sounds
// got ready so far.
export async function openLesson(origin: string, lessonId: string, teacher: Teacher | null): Promise<{ data: Autoclass.LivePayload; player: LiveLessonPlayer | null }> {
  const early = warm?.key === keyOf(origin, lessonId) ? warm : null;
  coolLesson(); // the page goes on with the rest itself
  const ready = early && Date.now() - early.at < FRESH_MS ? await early.script.catch(() => null) : null;
  return { data: ready || (await readScript(origin, lessonId, teacher)), player: early?.player ?? null };
}
