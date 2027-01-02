import { test } from "node:test";
import assert from "node:assert/strict";
import { autoclassPreview, courseToContinue, coursePreview, emptyHostProgress, type CmsSection, type CourseSummary } from "../src/index.ts";

const course = { id: 5, name: "Fruit and health", description: "", banner: "/uploads/c.jpg", langCode: "en", exerciseCount: 3, sectionCount: 3, classIds: [] } as CourseSummary;
const quiz = (id: number, ...images: string[]) => ({ id, order: id, type: "mc_quiz", title: `Quiz ${id}`, items: images.map((image) => ({ title: "Which one?", image, options: [{ text: "a", image: "/answer.jpg", isCorrect: true }] })) });

test("the preview is of the unit the class is at: its opening film, then its films and pictures", () => {
  const sections: CmsSection[] = [
    { id: 1, order: 0, title: "Done", exercises: [quiz(1, "/done.jpg")] },
    { id: 2, order: 1, title: "At the market", introVideoUrl: "/intro.mp4", exercises: [quiz(2, "/q1.jpg", "/q1.jpg", "/q2.jpg"), { id: 3, order: 3, type: "video", title: "Watch", items: [{ videoUrl: "/watch.mp4" }] }, { id: 4, order: 4, type: "video", title: "Lecture", items: [{ videoUrl: "/lecture.json" }] }] },
  ];
  const clips = coursePreview(course, sections, { ...emptyHostProgress(), completedExerciseIds: [1] });
  assert.deepEqual(clips.map((clip) => [clip.kind, clip.url, clip.title]), [
    ["still", "/uploads/c.jpg", "At the market"],
    ["film", "/intro.mp4", "At the market"],
    ["still", "/q1.jpg", "Quiz 2"],
    ["still", "/q2.jpg", "Quiz 2"],
    ["film", "/watch.mp4", "Watch"],
  ]);
  assert.equal(clips[0].sub, "Fruit and health");
});

test("a unit with little to show is filled up with the ones after it; an empty course has its name", () => {
  const sections: CmsSection[] = [1, 2, 3, 4, 5, 6].map((id) => ({ id, order: id, title: `Unit ${id}`, exercises: [quiz(id)] }));
  assert.deepEqual(coursePreview(course, sections, emptyHostProgress()).map((clip) => clip.title), ["Unit 1", "Unit 2", "Unit 3", "Unit 4"]);
  assert.deepEqual(coursePreview(course, [], emptyHostProgress()).map((clip) => clip.title), ["Fruit and health"]);
  const many: CmsSection[] = [{ id: 1, title: "Big", exercises: [1, 2, 3, 4, 5].map((id) => quiz(id, `/${id}a.jpg`, `/${id}b.jpg`, `/${id}c.jpg`, `/${id}d.jpg`)) }];
  assert.equal(coursePreview(course, many, emptyHostProgress()).length, 9);
});

test("an autoclass lesson is previewed by its title, warm-up and parts, never by an answer", () => {
  const clips = autoclassPreview({ ...course, banner: null, lessonId: "x" }, {
    intro: { title: ["香港", "老友記"], sub: "一齊估", emojis: ["📺", "/p1.jpg"] },
    scenes: [
      { kind: "ask", warmup: true, q: "你睇過未？", emoji: "🤔", answer: "secret" },
      { kind: "teach", title: ["Part 1:", "Where", "to?"], pairs: [{ emoji: "🚏", image: "/a.jpg" }, { emoji: "🚋" }] },
      { kind: "quiz", q: "邊個？", image: "/quiz.jpg", revealVideo: { src: "/reveal.mp4" } },
      { kind: "ask", q: "估下", image: "/riddle.jpg", answer: "secret" },
    ],
  });
  assert.deepEqual(clips.map((clip) => [clip.url, clip.title]), [["/p1.jpg", "香港老友記"], ["", "你睇過未？"], ["/a.jpg", "Part 1: Where to?"]]);
  assert.deepEqual(clips[0].emojis, ["📺"]);
  assert.equal(autoclassPreview({ ...course, banner: null, emoji: "🐙" }, null)[0].title, "Fruit and health");
  const made = autoclassPreview({ ...course, banner: "/assets/autoclass/covers/x.webp", lessonId: "x" }, { intro: { title: "Homes", sub: "Animals" } })[0];
  assert.deepEqual([made.url, made.title, made.sub], ["/assets/autoclass/covers/x.webp", "", ""], "a lettered cover has its own title");
});

test("a part with no picture shows its own drawing, and has the course's picture behind its title card", () => {
  const clips = autoclassPreview({ ...course, lessonId: "x" }, {
    intro: { title: "Sea otters" },
    scenes: [
      { kind: "ask", warmup: true, q: "Hello!", scene: "sci-hello" },
      { kind: "fact", hook: "Why?", art: { scene: "sci-why" }, dialogue: [{ speaker: "Dan", say: "Look!" }] },
      { kind: "fact", hook: "How many hearts?", art: { scene: "octopus-hearts" } },
      { kind: "teach", title: "Part 1", pairs: [{ emoji: "🦦" }, { emoji: "🌊", stage: { scene: "sci-sea" } }] },
      { kind: "teach", title: "Part 2", pairs: [{ image: "/a.jpg", stage: { scene: "sci-hand" } }] },
      { kind: "teach", title: "Part 3", pairs: [{ emoji: "🐚" }] },
      { kind: "quiz", q: "Which?", scene: "sci-quiz" },
    ],
  });
  // Enough to look at, so Part 3, which has only its name, is left out.
  assert.deepEqual(clips.map((clip) => [clip.title, clip.url, clip.scene || "", !!clip.held]), [
    ["Sea otters", "/uploads/c.jpg", "", false],
    ["Hello!", "", "sci-hello", false],
    ["Why?", "", "sci-why", true],
    ["Part 1", "", "sci-sea", false],
    ["Part 2", "/a.jpg", "", false],
  ]);
  assert.equal(clips[1].behind, "/uploads/c.jpg");
  const words = autoclassPreview({ ...course, lessonId: "x" }, { intro: { title: "Homes" }, scenes: [{ kind: "teach", title: "Part 1", pairs: [] }] });
  assert.deepEqual(words.map((clip) => [clip.title, clip.url, clip.behind || ""]), [["Homes", "/uploads/c.jpg", ""], ["Part 1", "", "/uploads/c.jpg"]]);
});

test("with no course chosen, the class goes on with what it did last", () => {
  const other = { ...course, id: 6 };
  const row = (courseId: number, updatedAt: string | null) => ({ courseId, name: "", banner: null, totalExercises: 1, completedCount: 1, percent: 1, lastSectionTitle: null, updatedAt, status: "in_progress" as const });
  assert.equal(courseToContinue([course, other], [row(5, "2026-01-01"), row(6, "2026-02-01")], ["5"])?.id, 6);
  assert.equal(courseToContinue([course, other], [], ["99", "5"])?.id, 5);
  assert.equal(courseToContinue([course, other], [], []), null);
});
