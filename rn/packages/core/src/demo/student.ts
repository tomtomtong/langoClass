// The student's phone in the preview: opens on one scene, and the room answers what the teacher
// taps (an answer is marked, a buzz is called on, a recording gets Tommy's reply).
import { DEMO_PIN, demoBoard, type DemoRoom, type DemoScript } from "./room.ts";

export const STUDENT_SCENES = ["join", "waiting", "video", "quiz", "result", "podium", "buzz", "turn", "open", "poll", "spell", "ended"] as const;
export type StudentScene = (typeof STUDENT_SCENES)[number];

export function studentSceneOf(value: string): StudentScene {
  return (STUDENT_SCENES as readonly string[]).includes(value) ? (value as StudentScene) : "waiting";
}

const ME = "me";
const WORDS = [
  { word: "APPLE", emoji: "🍎", letters: ["P", "L", "E", "A", "P"] },
  { word: "DOG", emoji: "🐶", letters: ["G", "O", "D"] },
];
const QUESTION_MS = 20_000;

export function studentScript(room: DemoRoom): DemoScript {
  const { link, samples: s, fire, later } = room;
  const scene = studentSceneOf(link.scene);
  const others = s.names.filter((name) => name !== s.me);
  let myName = s.me;
  let asked = 0;
  let points = 0;

  const idOf = (index: number) => (index === 0 ? ME : `p${index}`);
  const board = (mine: number) => demoBoard([myName, ...others.slice(0, 5)], [mine, 900, 600, 600, 300, 150], idOf);
  const start = (type: string, title: string) => fire("session_started", { exercise: { id: `demo-${type}`, type, title, items: [] } });

  function ask(index: number) {
    asked = index;
    const q = s.questions[index];
    const now = Date.now();
    fire("question_start", { questionIndex: index, totalQuestions: s.questions.length, text: q.text, options: q.options, points: 300, timeLimit: QUESTION_MS / 1000, serverNow: now, endsAt: now + QUESTION_MS });
    later("quiz", QUESTION_MS + 400, () => results(null));
  }
  function results(answerIndex: number | null) {
    const q = s.questions[asked];
    const correct = answerIndex === q.correct;
    points += correct ? 300 : 0;
    fire("question_results", {
      questionIndex: asked,
      totalQuestions: s.questions.length,
      text: q.text,
      options: q.options,
      correctIndex: q.correct,
      results: [{ playerId: ME, name: myName, correct, points: correct ? 300 : 0, answerIndex }],
      leaderboard: board(points),
    });
    later("quiz", 6000, () => (asked + 1 < s.questions.length ? ask(asked + 1) : podium(points)));
  }
  function podium(mine: number) {
    fire("game_finished", {
      exerciseLeaderboard: board(mine),
      semesterLeaderboard: board(mine + 1200),
      accuracyLeaderboard: [{ id: ME, name: myName, correctAnswers: Math.round(mine / 300), accuracyPercent: 100 }],
      answerReview: s.questions.map((q, questionIndex) => ({ questionIndex, text: q.text, options: q.options, correctIndex: q.correct })),
    });
  }

  const meBuzzed = () => ({ playerId: ME, displayName: myName, rank: 1 });
  const buzz = (patch: Record<string, unknown>) => ({ roundId: 1, active: true, topic: s.buzzTopic, questionIndex: 0, totalQuestions: 2, buzzes: [], responses: [], serverNow: Date.now(), ...patch });
  const myTurn = () => buzz({ phase: "typing", buzzes: [meBuzzed()], currentTurn: meBuzzed(), answerAnnouncement: meBuzzed() });
  const buzzReply = (done: boolean) =>
    buzz({
      phase: done ? "done" : "typing",
      typingComplete: done,
      buzzes: [meBuzzed()],
      currentTurn: meBuzzed(),
      responses: [{ playerId: ME, displayName: myName, text: s.buzzAnswer, analysisStatus: done ? "done" : "pending", answerVerdict: done ? "correct" : null, spokenFeedback: done ? s.buzzFeedback : null }],
    });

  const openEnds = Date.now() + 60_000;
  const open = (patch: Record<string, unknown>) => ({ roundId: 1, active: true, topic: s.openTopic, questionIndex: 0, totalQuestions: 2, totalStudents: 12, submittedCount: 5, serverNow: Date.now(), endsAt: openEnds, phase: "answering", ...patch });

  function play() {
    switch (scene) {
      case "video":
        return start("video", s.videoTitle);
      case "quiz":
        start("mcquiz", s.quizTitle);
        return later("quiz", 60, () => ask(0));
      case "result":
        start("mcquiz", s.quizTitle);
        return later("quiz", 60, () => {
          ask(0);
          results(s.questions[0].correct);
          room.cancel("quiz");
        });
      case "podium":
        start("mcquiz", s.quizTitle);
        return later("quiz", 60, () => podium(900));
      case "buzz":
        start("buzzin", s.buzzTitle);
        return fire("buzzin_round_started", buzz({ phase: "join", joinEndsAt: Date.now() + 60_000 }));
      case "turn":
        start("buzzin", s.buzzTitle);
        return fire("buzzin_round_started", myTurn());
      case "open":
        start("openanswer", s.openTitle);
        return fire("openanswer_round_started", open({}));
      case "poll":
        start("video", s.videoTitle);
        return fire("poll_state", { open: true, id: 1, question: s.poll.question, options: s.poll.options });
      case "spell":
        start("video", s.videoTitle);
        return fire("spell_state", { open: true, id: 1, seconds: 120, msLeft: 120_000, puzzles: WORDS.map((item, index) => ({ emoji: item.emoji, hint: s.spellHints[index], letters: item.letters })) });
      case "ended":
        return fire("session_ended", {});
    }
  }

  return {
    answer(event, data) {
      switch (event) {
        case "join_session":
          myName = String(data.displayName || s.me);
          later("play", 150, play);
          return { roomId: DEMO_PIN, userId: ME, displayName: myName, theme: link.elderly ? "elderly" : "", uiLocale: link.locale, sessionStatus: "waiting", reactions: true, reactionEmojis: ["👍", "❤️", "😂", "👏", "🎉"], reactionEmojiOpen: true };
        case "join_room_game":
          return { playerId: ME };
        case "submit_answer":
          later("quiz", 1500, () => results(Number(data.answerIndex)));
          return;
        case "get_buzzin_state":
        case "get_openanswer_state":
          return { ok: false };
        case "buzz_in":
          later("buzz", 1200, () => fire("buzzin_update", myTurn()));
          return buzz({ phase: "join", buzzes: [meBuzzed()] });
        case "submit_buzzin_response":
          later("buzz", 1800, () => fire("buzzin_response_analyzed", buzzReply(true)));
          return buzzReply(false);
        case "submit_openanswer_response":
          later("open", 1800, () => fire("openanswer_update", open({ submittedCount: 6, mine: { analysisStatus: "done", answerVerdict: "correct", points: 150, text: s.openAnswers[0], spokenFeedback: s.openFeedback } })));
          return open({ submittedCount: 6, mine: { analysisStatus: "pending", text: s.openAnswers[0] } });
        case "send_poll_vote":
          return { index: data.index };
        case "send_spell":
          return { correct: String(data.answer).toUpperCase() === WORDS[Number(data.index)]?.word, points: 100 };
      }
    },
  };
}
