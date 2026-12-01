// A course as the host walks it (public/host.js): sections in order, a section
// opens once the one before it is done, the host may pick any exercise inside.
import type { CmsExercise, CmsSection, HostProgress } from "./api.ts";

export function sortedSections(sections: CmsSection[]): CmsSection[] {
  return [...(sections || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
}

export function sectionExercises(section: CmsSection | null | undefined): CmsExercise[] {
  return [...(section?.exercises || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
}

export function playableSections(sections: CmsSection[]): CmsSection[] {
  return sortedSections(sections).filter((section) => (section.exercises || []).length > 0);
}

export function exerciseDone(progress: HostProgress, exerciseId: number | string): boolean {
  return progress.completedExerciseIds.some((id) => String(id) === String(exerciseId));
}

export function sectionComplete(section: CmsSection, progress: HostProgress): boolean {
  const exercises = sectionExercises(section);
  return exercises.length > 0 && exercises.every((exercise) => exerciseDone(progress, exercise.id));
}

export function sectionUnlocked(section: CmsSection, playable: CmsSection[], progress: HostProgress): boolean {
  const index = playable.findIndex((entry) => Number(entry.id) === Number(section.id));
  if (index <= 0) return index === 0;
  return sectionComplete(playable[index - 1], progress);
}

export type SectionCard = {
  section: CmsSection;
  number: number;
  exerciseCount: number;
  doneCount: number;
  unlocked: boolean;
  complete: boolean;
};

export function sectionCards(sections: CmsSection[], progress: HostProgress): SectionCard[] {
  const playable = playableSections(sections);
  return playable.map((section, index) => {
    const exercises = sectionExercises(section);
    return {
      section,
      number: index + 1,
      exerciseCount: exercises.length,
      doneCount: exercises.filter((exercise) => exerciseDone(progress, exercise.id)).length,
      unlocked: sectionUnlocked(section, playable, progress),
      complete: sectionComplete(section, progress),
    };
  });
}

// The section to open first: the last one the host used if it is still open,
// else the first open section that is not finished, else the first.
export function startingSection(cards: SectionCard[], progress: HostProgress): SectionCard | null {
  const last = cards.find((card) => Number(card.section.id) === Number(progress.lastSectionId));
  if (last?.unlocked) return last;
  return cards.find((card) => card.unlocked && !card.complete) || cards[0] || null;
}

// The one-line subtitle under an exercise (host.js exerciseSubtitle), as an i18n key when there is no text.
export function exerciseSubtitleKey(exercise: CmsExercise): { text?: string; key?: string } {
  const text = String(exercise.subTitle || "").trim();
  if (text) return { text };
  const type = String(exercise.type || "").toLowerCase().replace(/[_\s-]/g, "");
  if (type === "video") return { key: "exercise.videoFallback" };
  if (type === "slides") return { key: "exercise.slidesFallback" };
  if (type === "autoclass") return { key: "host.autoclass" };
  if (type === "buzzin") return { key: "exercise.buzzinFallback" };
  if (type === "openanswer") return { key: "exercise.openAnswerFallback" };
  if (type === "fastmcquiz") return { key: "exercise.fastFallback" };
  if (type === "mcquiz") return { key: (exercise.items || []).length >= 5 ? "exercise.mcqMany" : "exercise.mcqChoose" };
  return {};
}
