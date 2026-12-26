// The teacher's big screen in the preview: a signed-in sample teacher with a class, a course and an
// open room. The sample students answer by themselves, so the teacher can press through a whole
// exercise. Scenes that need an exercise start one of DEMO_EXERCISE_OF (rn/apps/host/src/demo.tsx).
import type { ClassItem, CmsExercise, CmsSection, CourseSummary } from "../host/api.ts";
import { DEMO_PIN, demoBoard, type DemoRoom, type DemoScript } from "./room.ts";
import type { DemoSamples } from "./samples.ts";

export const HOST_SCENES = ["home", "waiting", "sections", "slides", "quiz", "result", "podium", "buzz", "open"] as const;
export type HostScene = (typeof HOST_SCENES)[number];

export function hostSceneOf(value: string): HostScene {
  return (HOST_SCENES as readonly string[]).includes(value) ? (value as HostScene) : "waiting";
}

const CLASS_ID = 1;
const COURSE_ID = 1;
const QUESTION_MS = 20_000;
const idOf = (index: number) => `s${index + 1}`;

export function demoSections(s: DemoSamples): CmsSection[] {
  const quiz = {
    id: 12,
    type: "mcquiz",
    title: s.quizTitle,
    order: 2,
    items: s.questions.map((q) => ({ title: q.text, timeLimit: QUESTION_MS / 1000, options: q.options.map((text, index) => ({ text, isCorrect: index === q.correct })) })),
  };
  return [
    { id: 1, title: s.sections[0], order: 1, exercises: [{ id: 11, type: "slides", title: s.slidesTitle, order: 1, items: s.slides }, quiz] },
    { id: 2, title: s.sections[1], order: 2, exercises: [{ id: 21, type: "buzzin", title: s.buzzTitle, order: 1, items: [{ topic: s.buzzTopic }, { topic: s.questions[1].text }] }] },
    { id: 3, title: s.sections[2], order: 3, exercises: [{ id: 31, type: "openanswer", title: s.openTitle, order: 1, items: [{ topic: s.openTopic }, { topic: s.buzzTopic }] }] },
  ];
}

// The exercise a scene opens on, or null for a scene that is only a screen.
export function demoExerciseOf(scene: HostScene, s: DemoSamples): { exercise: CmsExercise; sectionId: number } | null {
  const id = { slides: 11, quiz: 12, result: 12, podium: 12, buzz: 21, open: 31, home: 0, waiting: 0, sections: 0 }[scene];
  for (const section of demoSections(s)) {
    const exercise = section.exercises?.find((item) => item.id === id);
    if (exercise) return { exercise, sectionId: section.id };
  }
  return null;
}

export function hostScript(room: DemoRoom): DemoScript {
  const { link, samples: s, fire, later, cancel } = room;
  const scene = hostSceneOf(link.scene);
  const sections = demoSections(s);
  const students = s.names.map((fullName, index) => ({ id: idOf(index), studentCode: idOf(index), fullName }));
  const classItem: ClassItem = { id: CLASS_ID, name: s.className, studentCount: students.length, studentList: students };
  const exerciseCount = sections.reduce((sum, section) => sum + (section.exercises?.length || 0), 0);
  const course: CourseSummary = { id: COURSE_ID, name: s.course, description: "", banner: null, langCode: "en", exerciseCount, sectionCount: sections.length, classIds: [CLASS_ID] };
  let progress = { completedExerciseIds: [11], visitedSectionIds: [1], lastSectionId: 1 as number | null, lastExerciseId: 11 as number | null };

  // The students come in one by one while the waiting room is open.
  let joined = scene === "waiting" ? 5 : 10;
  const participants = () => students.slice(0, joined).map((student) => ({ id: student.id, userId: student.id, displayName: student.fullName, online: true, isReady: true }));
  function arrive() {
    if (joined >= students.length - 1) return;
    joined += 1;
    fire("session_lobby_update", { roomId: DEMO_PIN, status: "waiting", participants: participants() });
    later("arrive", 3500, arrive);
  }

  // The quiz.
  let asked = 0;
  let round = 0;
  const board = () => demoBoard(s.names, [600, 900, 300, 600, 900, 0, 300, 600, 300, 0], idOf);
  function ask(index: number) {
    asked = index;
    const q = s.questions[index];
    const now = Date.now();
    fire("question_start", { questionIndex: index, totalQuestions: s.questions.length, text: q.text, options: q.options, points: 300, timeLimit: QUESTION_MS / 1000, serverNow: now, endsAt: now + QUESTION_MS });
    count(0);
  }
  function count(answered: number) {
    fire("answer_count", { questionIndex: asked, answered, total: joined });
    later("quiz", 1400, () => (answered < joined ? count(answered + 1) : results()));
  }
  function results() {
    cancel("quiz");
    const q = s.questions[asked];
    const picks = students.slice(0, joined).map((_, index) => (index % 3 === 2 ? (q.correct + 1 + (index % 2)) % q.options.length : q.correct));
    fire("question_results", {
      questionIndex: asked,
      totalQuestions: s.questions.length,
      correctIndex: q.correct,
      answerCounts: q.options.map((_, option) => picks.filter((pick) => pick === option).length),
      results: picks.map((pick, index) => ({ playerId: idOf(index), name: s.names[index], correct: pick === q.correct, points: pick === q.correct ? 300 : 0, answerIndex: pick })),
      leaderboard: board(),
    });
  }
  function finish() {
    fire("game_finished", {
      exerciseLeaderboard: board(),
      semesterLeaderboard: board().map((row) => ({ ...row, score: row.score + 1200 })),
      accuracyLeaderboard: board().map((row) => ({ id: row.id, name: row.name, correctAnswers: row.score / 300, accuracyPercent: Math.round(row.score / 9) })),
      answerReview: s.questions.map((q, questionIndex) => ({ questionIndex, text: q.text, options: q.options, correctIndex: q.correct })),
    });
  }
  // Only the scene's first quiz jumps ahead; one started after it plays from the first question.
  let jump: HostScene | "" = scene;
  function startQuiz() {
    const to = jump;
    jump = "";
    later("quiz", 80, () => {
      ask(to === "podium" ? s.questions.length - 1 : 0);
      if (to === "podium") {
        cancel("quiz");
        return finish();
      }
      if (to === "result") results();
    });
  }

  // Buzz In: the class opens by itself, one student buzzes, answers and is marked.
  let topicIndex = 0;
  let topics: string[] = [];
  let buzzState: Record<string, unknown> = {};
  const buzzTopics = [s.buzzTopic, s.questions[1].text];
  const buzz = (patch: Record<string, unknown>) => {
    buzzState = { ...buzzState, active: true, serverNow: Date.now(), ...patch };
    return buzzState;
  };
  function buzzRound(index: number) {
    topicIndex = index;
    topics = buzzTopics;
    round += 1;
    later("buzz", 2500, () => fire("buzzin_join_opened", buzzOpen()));
    return buzz({ roundId: round, phase: "ready", topic: topics[index], questionIndex: index, totalQuestions: topics.length, hasNextQuestion: index + 1 < topics.length, buzzes: [], responses: [], currentTurn: null, typingComplete: false });
  }
  function buzzOpen() {
    later("buzz", 3500, () => {
      const student = { playerId: idOf(1), displayName: s.names[1], rank: 1 };
      fire("buzzin_update", buzz({ phase: "typing", buzzes: [student], currentTurn: student }));
      later("buzz", 4500, () => {
        const response = { playerId: idOf(1), displayName: s.names[1], text: s.buzzAnswer, at: 1 };
        fire("buzzin_update", buzz({ responses: [{ ...response, analysisStatus: "pending" }] }));
        later("buzz", 1800, () => fire("buzzin_response_analyzed", buzz({ phase: "done", typingComplete: true, responses: [{ ...response, analysisStatus: "done", answerVerdict: "correct", isCorrect: true, spokenFeedback: s.buzzFeedback, analysis: s.buzzFeedback }] })));
      });
    });
    return buzz({ phase: "join", joinEndsAt: Date.now() + 15_000, joinSecondsRemaining: 15 });
  }

  // Everyone answers: the window opens by itself and the answers come in.
  let openState: Record<string, unknown> = {};
  const openTopics = [s.openTopic, s.buzzTopic];
  const open = (patch: Record<string, unknown>) => {
    openState = { ...openState, active: true, serverNow: Date.now(), ...patch };
    return openState;
  };
  function openRound(index: number) {
    topicIndex = index;
    topics = openTopics;
    round += 1;
    later("open", 2500, () => fire("openanswer_opened", openWindow()));
    return open({ roundId: round, phase: "ready", topic: topics[index], questionIndex: index, totalQuestions: topics.length, hasNextQuestion: index + 1 < topics.length, answerSeconds: 45, submittedCount: 0, totalStudents: joined, responses: [], closeReason: "" });
  }
  function openAnswers(count: number) {
    return students.slice(0, count).map((student, index) => ({
      playerId: student.id,
      displayName: student.fullName,
      text: s.openAnswers[index % s.openAnswers.length],
      at: index + 1,
      // The last one in is still being marked.
      ...(index === count - 1 && count < joined ? { analysisStatus: "pending" } : { analysisStatus: "done", answerVerdict: index % 4 === 1 ? "partial" : "correct", points: index % 4 === 1 ? 75 : 150, spokenFeedback: s.openFeedback }),
    }));
  }
  function openWindow() {
    const arriveAnswer = (count: number) => {
      later("open", 1300, () => {
        fire("openanswer_update", open({ submittedCount: count, responses: openAnswers(count) }));
        if (count < joined) arriveAnswer(count + 1);
        else later("open", 900, () => fire("openanswer_closed", closeWindow("all")));
      });
    };
    arriveAnswer(1);
    return open({ phase: "answering", endsAt: Date.now() + 45_000 });
  }
  function closeWindow(closeReason: string) {
    cancel("open");
    return open({ phase: "done", closeReason });
  }

  const courseProgress = () => {
    const completedCount = progress.completedExerciseIds.length;
    return { courseId: COURSE_ID, name: s.course, banner: null, totalExercises: exerciseCount, completedCount, percent: Math.round((completedCount / exerciseCount) * 100), lastSectionTitle: s.sections[0], updatedAt: new Date().toISOString(), status: completedCount >= exerciseCount ? "completed" : "in_progress" };
  };

  return {
    saved: {
      lango_host_next_auth: { id: 1, username: "sample", firstName: s.teacher, token: "preview" },
      lango_host_next_prefs: { locale: link.locale, elderly: link.elderly, username: "sample", schoolCode: "", audioIsolation: true, upNextCards: true },
      lango_host_next_last: { tab: "home", classItem, course, recent: [String(COURSE_ID)] },
      ...(scene === "home" ? {} : { lango_host_next_room: { roomId: DEMO_PIN, classItem, course } }),
    },
    answer(event) {
      switch (event) {
        case "host_session":
          if (scene === "waiting") later("arrive", 3500, arrive);
          return { status: "waiting", participants: participants() };
        case "start_next_exercise":
          cancel("quiz");
          cancel("buzz");
          cancel("open");
          return;
        case "end_room_exercise":
          cancel("quiz");
          cancel("buzz");
          cancel("open");
          return { exerciseLeaderboard: board(), semesterLeaderboard: board().map((row) => ({ ...row, score: row.score + 1200 })) };
        case "start_room_game":
          return startQuiz();
        case "next_question":
          later("quiz", 80, () => (asked + 1 < s.questions.length ? ask(asked + 1) : finish()));
          return;
        case "start_buzzin_round":
          return buzzRound(0);
        case "next_buzzin_question":
          return buzzRound(Math.min(topicIndex + 1, buzzTopics.length - 1));
        case "open_buzzin_join":
          return buzzOpen();
        case "buzzin_lucky_draw":
        case "buzzin_retry_choice":
          return buzzState;
        case "start_openanswer_round":
          return openRound(0);
        case "next_openanswer_question":
          return openRound(Math.min(topicIndex + 1, openTopics.length - 1));
        case "open_openanswer_window":
          return openWindow();
        case "close_openanswer_window":
          return closeWindow("host");
      }
    },
    api(path, method, body) {
      const { pathname, searchParams } = new URL(path, "http://preview.localhost");
      switch (pathname) {
        case "/api/lango/classList":
          return { classList: [classItem] };
        case "/api/session/start":
          return { roomId: DEMO_PIN };
        case "/api/session/end":
          return { ok: true };
        case "/api/cms/courses":
          return { courses: [course] };
        case `/api/cms/courses/${COURSE_ID}`:
          return { course, sections };
        case "/api/host/progress":
          if (method === "PUT") {
            progress = {
              ...progress,
              ...body,
              completedExerciseIds: [...new Set([...progress.completedExerciseIds, ...(body?.completedExerciseIds || [])])],
              visitedSectionIds: [...new Set([...progress.visitedSectionIds, ...(body?.visitedSectionIds || [])])],
            };
          }
          return { progress };
        case "/api/cms/dashboard/progress":
          return searchParams.has("classIds") ? { classes: [{ classId: CLASS_ID, courses: [courseProgress()] }] } : { courses: [courseProgress()] };
        case "/api/scores":
          return { scores: [] };
        case "/api/autoclass/library":
          return { lessons: [] };
        case "/api/network-urls":
          return {};
      }
    },
  };
}
