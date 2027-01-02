// What the waiting room shows while the class comes in: a short preview of the lesson about to
// start, made from what is already in the course. Only what gives nothing away: titles, the opening
// films and the pictures that come with a question, never an answer or a reveal.
import { courseKey, type CmsExercise, type CmsSection, type CourseSummary, type HostProgress } from "./api.ts";
import { slidesOf, videoUrlOf } from "./activity.ts";
import { sectionCards, sectionExercises } from "./course.ts";
import type { CourseProgress } from "./progress.ts";
import { normalizeExerciseType } from "../room/exercise.ts";

export type PreviewClip = {
  // "film" plays the start of `url`; "still" shows the picture at `url`, or with none a title card.
  kind: "film" | "still";
  url: string;
  // With no picture: the part's own animated drawing (public/autoclass-scenes), and the course's
  // picture, which goes behind the title card where the drawing cannot be shown.
  scene?: string;
  // The drawing stays at its opening: what it goes on to show is the lesson's to tell.
  held?: boolean;
  behind?: string;
  title: string;
  sub?: string;
  emojis?: string[];
};

const MOST = 9;
// Fewer than this from the lesson itself, and the units after it come in too.
const ENOUGH = 4;
const PER_EXERCISE = 3;

const text = (value: unknown) => String(value || "").trim();
const pictureOf = (value: unknown) => {
  const x = (value || {}) as Record<string, unknown>;
  return text(x.banner || x.bannerUrl || x.thumbnail || x.image);
};

// Nothing is shown twice: the same picture or film, or the same words on a card without one.
function unique(clips: PreviewClip[]): PreviewClip[] {
  const seen = new Set<string>();
  return clips.filter((clip) => {
    const key = clip.url || (clip.scene ? `scene:${clip.scene}` : `card:${clip.title}`);
    if ((!clip.url && !clip.title) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function exerciseClips(exercise: CmsExercise): PreviewClip[] {
  const title = text(exercise.title);
  const film = videoUrlOf(exercise);
  if (film) return [{ kind: "film", url: film, title }];
  const type = normalizeExerciseType(exercise.type);
  const pictures =
    type === "slides"
      ? slidesOf(exercise).map((slide) => ({ url: slide.image, title: slide.title || title }))
      : (exercise.items || []).map((item: any) => ({ url: text(item?.image || item?.imageUrl), title }));
  return pictures
    .filter((picture) => picture.url)
    .slice(0, PER_EXERCISE)
    .map((picture) => ({ kind: "still", ...picture }));
}

// A course: the unit the class is at (its opening film, films and pictures), then the units after it
// when that is not much.
export function coursePreview(course: CourseSummary, sections: CmsSection[], progress: HostProgress): PreviewClip[] {
  const cards = sectionCards(sections, progress);
  const at = Math.max(0, cards.findIndex((card) => card.unlocked && !card.complete));
  const here = cards[at]?.section;
  const lead = text(here?.title) || course.name;
  const clips: PreviewClip[] = [{ kind: "still", url: pictureOf(here) || text(course.banner), title: lead, sub: lead === course.name ? "" : course.name }];
  if (here) {
    const intro = text(here.introVideoUrl);
    if (intro) clips.push({ kind: "film", url: intro, title: lead });
    for (const exercise of sectionExercises(here)) clips.push(...exerciseClips(exercise));
  }
  const found = unique(clips);
  if (found.length >= ENOUGH) return found.slice(0, MOST);
  const later = cards.slice(at + 1).map(({ section }): PreviewClip => {
    const picture = pictureOf(section) || sectionExercises(section).flatMap(exerciseClips).find((clip) => clip.kind === "still")?.url || "";
    return { kind: "still", url: picture, title: text(section.title) };
  });
  return unique([...found, ...later]).slice(0, Math.max(ENOUGH, found.length));
}

// Titles are lists of words for the lesson's own type setting; Chinese and Japanese run together.
function joinWords(value: unknown): string {
  if (!Array.isArray(value)) return text(value);
  return value.map(text).filter(Boolean).reduce((line, word) => (line && /[\x21-\u02ff]$/.test(line) && /^[\x21-\u02ff]/.test(word) ? `${line} ${word}` : line + word), "");
}
const isPicture = (value: string) => /\.(?:jpe?g|png|webp|gif|avif|svg)(?:[?#]|$)/i.test(value);

// Stories that open on an almost empty page.
const BARE = new Set(["gita-effort"]);

// An autoclass lesson: its title and opening line, the warm-up question, then the name of each part.
// Where those have nothing to show but words, its stories (the cards whose people talk) come in too, each
// at its opening. A fact card with no story does not: its drawing has the answer in it from the start, and
// the lesson covers it until then.
export function autoclassPreview(course: CourseSummary, script: any): PreviewClip[] {
  const marks: string[] = (Array.isArray(script?.intro?.emojis) ? script.intro.emojis : []).map(text).filter(Boolean);
  const pictures = marks.filter(isPicture);
  const emojis = marks.filter((mark) => !isPicture(mark));
  // A cover made for the lesson has its name lettered on it (worker/lesson-covers.js): no words over it.
  const lettered = text(course.banner).includes("/assets/autoclass/covers/");
  const clips: PreviewClip[] = [
    {
      kind: "still",
      url: text(course.banner) || pictures[0] || "",
      title: lettered ? "" : joinWords(script?.intro?.title) || course.name,
      sub: lettered ? "" : text(script?.intro?.sub),
      emojis: emojis.length ? emojis : course.emoji ? [course.emoji] : [],
    },
  ];
  const behind = clips[0].url;
  const art = (url: string, scene: string) => ({ url, ...(!url && scene ? { scene } : {}), ...(!url && behind ? { behind } : {}) });
  for (const scene of Array.isArray(script?.scenes) ? script.scenes : []) {
    const emoji = text(scene?.emoji);
    if (scene?.kind === "ask" && scene.warmup) clips.push({ kind: "still", ...art(text(scene.image), text(scene.scene)), title: joinWords(scene.q), emojis: emoji ? [emoji] : [] });
    else if (scene?.kind === "fact" && scene.dialogue?.length && text(scene.art?.scene) && !BARE.has(text(scene.art.scene))) clips.push({ kind: "still", ...art("", text(scene.art.scene)), held: true, title: joinWords(scene.hook) });
    else if (scene?.kind === "teach") {
      const pairs: any[] = Array.isArray(scene.pairs) ? scene.pairs : [];
      clips.push({ kind: "still", ...art(text(pairs.find((pair) => pair?.image)?.image), text(pairs.find((pair) => pair?.stage?.scene)?.stage.scene)), title: joinWords(scene.title), emojis: pairs.map((pair) => text(pair?.emoji)).filter(Boolean).slice(0, 4) });
    }
  }
  const all = unique(clips);
  const shown = (clip: PreviewClip) => !!(clip.url || clip.scene);
  const asked = all.filter((clip) => !clip.held);
  const drawn = all.filter(shown);
  const found = asked.every(shown) && asked.length >= ENOUGH ? asked : drawn.length >= ENOUGH ? drawn : all;
  // A lesson with few parts still has the pictures of its opening.
  return (found.length >= ENOUGH ? found : unique([...found, ...pictures.map((url): PreviewClip => ({ kind: "still", url, title: "" }))])).slice(0, MOST);
}

// The course a class goes on with when none is chosen yet: what it did last, whoever taught it, else
// what this teacher used last.
export function courseToContinue(courses: CourseSummary[], progress: CourseProgress[], recentKeys: string[]): CourseSummary | null {
  const when = (course: CourseSummary) => (course.lessonId ? "" : progress.find((item) => Number(item.courseId) === Number(course.id))?.updatedAt || "");
  const latest = courses.filter(when).sort((a, b) => (when(a) < when(b) ? 1 : -1))[0];
  return latest || recentKeys.map((key) => courses.find((course) => courseKey(course) === key)).find((course) => !!course) || null;
}
