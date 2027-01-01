// Covers made for our own lessons (public/assets/autoclass/covers/<lesson id>.webp, 16:9, with the
// hook lettered on the picture), so the course list shows them without saving each lesson again.
// A lesson's own `cover` comes before these (lessonCover in autoclass-api.js).
export const COVERS = new Set([
  "ai-scam-story-1-voice",
  "ai-scam-story-2-deepfake",
  "animal-homes",
  "christmas-japanese-english",
  "dont-get-fooled-by-ai",
  "hanzi-p1-01-ren",
  "hanzi-p1-02-ri-yue",
  "hanzi-p1-03-shui",
  "hanzi-p1-04-mu",
  "hanzi-story-writing",
  "hk-nostalgia",
  "ielts-adults-01",
  "japanese-1-hello",
  "japanese-3-animals-colors",
  "japanese-4-food",
  "japanese-6-anime-classics",
  "kids-trivia-1-animals",
  "kids-trivia-2-body",
  "kids-trivia-3-space-earth",
  "little-gita-1-courage-to-try",
  "machine-lab-1-claw",
  "pocket-money-smart-spending",
  "run-trivia-1-flying",
  "run-trivia-2-arms",
  "run-trivia-3-start",
  "run-trivia-4-horse",
  "run-trivia-5-marathon",
  "unsdg-workplace-demo",
]);

export function madeCover(lessonId) {
  return COVERS.has(lessonId) ? `/assets/autoclass/covers/${lessonId}.webp` : "";
}
