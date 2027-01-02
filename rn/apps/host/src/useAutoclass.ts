// Runs an autoclass lesson on the big screen (public/autoclass.js): the lesson, its
// multiple-choice questions and its open questions (cue.ask: warm-ups, sharing and marked ones).
//   The lesson plays from its script (GET .../live): Autoclass.liveLesson turns it into cues and
// beats, and LiveLessonPlayer walks the beats like a video, so "the video" below is that player.
//   The video plays; from a question's previewAt the phones see it (view only) while Tommy reads it
//   on the video; at `at` the video pauses and answers open; when they are in, the phones go back
//   to "watch the big screen" and the video plays on into the reveal; at result.at it pauses once
//   more for the results page (how the class answered, then who got it right) while Tommy says a
//   few recorded lines; then the lesson goes on. At the end: the class's points.
//   An open question records every phone at once (Everyone Answers); the room marks the answers,
//   and the results page reads a few of them out by name. A warm-up or sharing question is not
//   marked: names pop up as students speak, and only the answers Tommy reads out are shown.
//   "Say it with me" is the same round in practice mode. A poll is drawn over the paused video and
// its bars grow as the phones vote; a spelling race counts words as the phones spell them, then the
// results page shows who spelled them all and the hardest word.
//   Ask Tommy: a student raises a hand on the phone and asks a question; the room makes the answer,
// and it plays when the scene on screen is over (never in the middle of one), or at once in Q&A time: lead-in, the question read out, the answer lighting up, lead-out.
//   Several places at once: rooms on the same lesson link up by a group code (by themselves, on the
// same lesson and day); a place with no answer of its own now and then plays another place's.
//   Solo: one player, who answers on this screen (useSoloSeat.ts sends the answers, as a phone would). The room
// marks them as usual, but there are no results pages: the lesson goes straight on to Tommy's answer. A marked
// spoken answer waits for the player to read what was good in it. Without a microphone (`voice` is false) the spoken
// answers are only said out loud.
import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveLessonPlayer } from "./liveLessonPlayer.ts";
import { Autoclass, createServerClock, quizFromExercise, type LeaderboardRow, type Participant, type RoomSocket } from "@lango/core";
import { playEffect, playUrl, stopSpeech } from "./audio/playSpeech";
import { speechLimit } from "./audio/speechRate.ts";
import { playCountdownTick, playGoChime, playHandBell } from "./audio/sfx";
import { doApplianceStep } from "./applianceFrame.ts";
import { FAMILY } from "./family.ts";
import { useHostSession } from "./HostSession.tsx";
import { openLesson, SOON_SCENES } from "./lessonWarm.ts";

const RESULT_HOLD_MS = 1500;
// Solo: "heard you!" or how the sentence went, before the lesson goes on.
const SOLO_HEARD_MS = 2200;
const CLOSE_WAIT_MS = 3000;
const CHEER_WAIT_MS = 6000;
const RESULT_MAX_MS = 60_000;
// An open question also reads out the best answers.
const ASK_RESULT_EXTRA_MS = 45_000;
const HIGHLIGHTS_WAIT_MS = 12_000;
const TICK_MS = 100;
const POP_SOUND = "/assets/soundeffect/user_click.mp3";

// `phase`: a quiz question; an open question being answered, its answers being marked; "say it
// with me" and its thank-you; solo, the marked answer to read ("heard"); a poll and its thank-you; a spelling race and its end.
export type Live = {
  answered: number;
  total: number;
  endsAt: number | null;
  everyone: boolean;
  // A lecture (nobody answers on a phone): time to think, to talk about it, to say it together, or hands up.
  phase: "think" | "talk" | "together" | "hands" | "mc" | "ask" | "marking" | "heard" | "speak" | "spoken" | "poll" | "voted" | "spell" | "machine" | "qa" | "timeUp";
  names: string[];
  // A spelling race: words spelled so far, and how many spelled them all.
  spelled?: number;
  finished?: number;
  // A play-along machine: how far the class has got (the big machine follows), of how many steps.
  lead?: number;
  steps?: number;
  // Solo: how the player's answer went.
  mine?: "right" | "wrong" | "written";
};
// A poll on screen: the bars are each option's share of the class.
export type PollView = { question: string; options: string[]; counts: number[]; shares: number[]; voters: number; phase?: "vote" | "result" | "hands"; summary?: string; picked?: number };
export type ResultView = {
  // mc: a quiz; ask: a marked open question (options are its verdicts); warm: a warm-up or sharing
  // question (no marks: only the answers Tommy reads out); speak: "say it with me" (great, almost,
  // good try); spell: a spelling race (all, some, none yet; `answer` is the hardest word).
  kind: "mc" | "ask" | "warm" | "speak" | "spell";
  tag: string;
  answer: string;
  page: 1 | 2;
  question: string;
  options: string[];
  correctIndex: number;
  summary: Autoclass.Summary;
  names: string[];
  caption: string;
  mood: "neutral" | "happy" | "excited";
};
export type AutoclassStatus = "loading" | "error" | "ready" | "playing" | "question" | "result" | "tutor" | "ended";
// Ask Tommy's card: who asked, the question, and the answer in pieces that light up as he says it.
export type TutorView = { name: string; question: string; pieces: string[]; lit: number; showText: boolean };
// Students waiting for Tommy's answer.
export type HandsView = { count: number; first: string };
// Linked to other places running this lesson, or why not.
export type GroupView = { code: string; members: number; title: string } | { error: string };

type Run = { aborted: boolean; wake: (() => void) | null };
type McRun = { kind: "mc"; cue: Autoclass.Cue; done: boolean; answered: number; everyone: boolean };
type AskRun = {
  kind: "ask";
  speak: boolean;
  cue: Autoclass.Cue;
  responses: Autoclass.AskResponse[];
  seen: Set<string>;
  closing: boolean;
  settled: boolean;
  // Solo: the recording has left, and its words are being written down.
  sending: boolean;
  endsAt: number;
  timer: ReturnType<typeof setInterval> | null;
  finishTimer: ReturnType<typeof setTimeout> | null;
  capTimer: ReturnType<typeof setTimeout> | null;
};
type PollSummaryData = { id?: string; say?: string; audioContent?: string | null };
type PollRun = {
  kind: "poll";
  cue: Autoclass.Cue;
  endsAt: number;
  closing: boolean;
  aborted: boolean;
  voters: number;
  counts: number[];
  timer: ReturnType<typeof setInterval> | null;
  allIn: boolean;
  wake: (() => void) | null;
  summary: PollSummaryData | null;
  summaryReady: Promise<void> | null;
  resolveSummary: (() => void) | null;
  // A lecture's: hands up, no phones, and the teacher taps the option most people chose.
  hands: boolean;
};
// A question in a lecture: it holds the lesson until the time to think is up, or the teacher goes on.
type LectureRun = { kind: "lecture"; cue: Autoclass.Cue; timer: ReturnType<typeof setTimeout> | null };
type SpellRun = {
  kind: "spell";
  cue: Autoclass.Cue;
  endsAt: number;
  closing: boolean;
  timer: ReturnType<typeof setInterval> | null;
  allInTimer: ReturnType<typeof setTimeout> | null;
};
type ApplianceRun = {
  kind: "appliance";
  cue: Autoclass.Cue;
  endsAt: number;
  closing: boolean;
  timer: ReturnType<typeof setInterval> | null;
  allInTimer: ReturnType<typeof setTimeout> | null;
  // How many steps the big machine has done, and the chain that does them one after another.
  applied: number;
  chain: Promise<void>;
};
// Q&A time (a `qa` scene): holds the class while questions are taken and answered.
type QaRun = {
  kind: "qa";
  cue: Autoclass.Cue;
  endsAt: number;
  timer: ReturnType<typeof setInterval> | null;
};
type Pick = { name?: string; quote: string; say: string; audioContent?: string };
const ABORT = new Error("aborted");

export function useAutoclass({
  socket,
  roomId,
  lessonOrigin,
  lessonId,
  player,
  participants,
  groupCode = "",
  solo = false,
  voice = false,
  from = 0,
}: {
  socket: RoomSocket;
  roomId: string;
  lessonOrigin: string;
  lessonId: string;
  player: LiveLessonPlayer;
  participants: Participant[];
  // Typed by the teacher: four digits, "off", or nothing to link up with the same lesson today.
  groupCode?: string;
  // One player, on this screen. It stays the same while the lesson is open.
  solo?: boolean;
  // Solo: this screen has a microphone to answer with. It can be lost while the lesson is open.
  voice?: boolean;
  // The scene of its script a family goes on from (0: the beginning).
  from?: number;
}) {
  // Where it starts, as the scene of its script: read when the lesson loads, since the place moves as it plays.
  const place = useRef(from);
  place.current = from;
  const firstScene = useRef(0);
  const canSpeak = useRef(voice);
  canSpeak.current = voice;
  const people = useRef(participants);
  people.current = participants;
  const online = () => people.current.filter((p) => p && p.online !== false).length;
  const [lesson, setLesson] = useState<Autoclass.Lesson | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<AutoclassStatus>("loading");
  // Getting the lesson ready (its voice lines made and downloaded): a percent while that runs, null once done.
  const [prepare, setPrepare] = useState<number | null>(null);
  const [live, setLive] = useState<Live | null>(null);
  const [result, setResult] = useState<ResultView | null>(null);
  const [totals, setTotals] = useState<LeaderboardRow[]>([]);
  const [tally, setTally] = useState<Autoclass.SoloTally>({ right: 0, total: 0 });
  const [paused, setPaused] = useState(false);
  const [poll, setPoll] = useState<PollView | null>(null);
  const [tutorCard, setTutorCard] = useState<TutorView | null>(null);
  const [hands, setHands] = useState<HandsView | null>(null);
  const [group, setGroup] = useState<GroupView | null>(null);
  const [lecture, setLecture] = useState(false);
  const [reading, setReading] = useState(false); // Tommy is saying one of a poll's lines
  const payload = useRef<Autoclass.LivePayload | null>(null);
  const clock = useRef(createServerClock()).current;

  // The class as the page's `state` object: refs, since the video loop reads them every tick.
  const s = useRef({
    cueIndex: 0,
    quiz: null as null | McRun | AskRun | PollRun | SpellRun | ApplianceRun | QaRun | LectureRun,
    preview: null as null | { cue: Autoclass.Cue; speaking: any; failed: boolean; starting: Promise<void> },
    pendingResult: null as null | { cue: Autoclass.Cue; payload: any; watchLater?: boolean },
    result: null as null | Run,
    totals: new Map<string, { name: string; score: number }>(),
    cheered: new Set<string>(), // students Tommy has already thanked by name this lesson
    started: false,
    ended: false,
    picker: Autoclass.makePicker(),
    cheer: null as null | { ready: Promise<void>; resolve: () => void; data: any },
    highlights: null as null | { cue: Autoclass.Cue; picks: Pick[] | null; ready: Promise<void>; resolve: () => void },
    // Ask Tommy: hands up, answers ready to play, and answers played.
    hands: new Map<string, { name: string }>(),
    answers: [] as Autoclass.TutorAnswer[],
    answered: 0,
    asking: false,
    qaOpen: false, // a Q&A scene is on
    qaUp: false, // its time is up: no new questions while the last ones are answered
    askNews: 0, // when a question last came in, was made ready, was let go or was answered
    answerEnded: 0, // when the last answer went off the screen
    finishing: false, // the lesson is over, but a question still waits for its answer
    qaBase: 0, // how many answers were played before the allowance last started again (a Q&A scene opening or closing)
    tutor: null as null | Run,
    // Several places: the group this room is in, another place's answer picked for a quiet moment,
    // how many of those were played, when the group was last asked, and the ones already seen.
    group: null as null | { code: string; members: number; title: string },
    watchSlot: null as null | { item: Autoclass.TutorAnswer; receivedAt: number },
    watched: 0,
    lastPull: 0,
    seenAsks: new Set<string>(),
  }).current;

  const emit = useCallback(
    (event: string, data: Record<string, unknown> = {}) =>
      new Promise<any>((resolve, reject) =>
        socket.emit(event, { roomId, ...data }, (res: any) =>
          res && res.ok === false ? reject(Object.assign(new Error(res.error || `${event} failed.`), { code: res.errorCode })) : resolve(res || {})
        )
      ),
    [socket, roomId]
  );

  // ---- The lesson ----
  const { user, origin } = useHostSession();
  const teacher = useRef(user);
  teacher.current = lessonOrigin === origin ? user : null;
  // Start waits for the opening and the first scenes; the rest comes in while they play. A failure never blocks it.
  // A class also gets every line its results pages may say; at home only those already recorded.
  const readying = useRef(0);
  const getReady = useCallback(() => {
    const run = ++readying.current;
    const current = () => run === readying.current;
    setPrepare(0);
    void player
      .prepare(
        { from: firstScene.current, scenes: SOON_SCENES, results: !FAMILY ? "all" : solo ? undefined : "recorded" },
        (done, total) => current() && setPrepare(Math.min(99, Math.floor((done / Math.max(1, total)) * 100))),
        () => !current()
      )
      .catch(() => {})
      .finally(() => current() && setPrepare(null));
  }, [player, solo]);
  useEffect(() => {
    let alive = true;
    setStatus("loading");
    // The lesson plays from its script (no video): the virtual player walks its scenes.
    openLesson(lessonOrigin, lessonId, teacher.current)
      .then(({ data, player: early }) => {
        if (!alive) return;
        const live = Autoclass.liveLesson(data, { solo });
        player.load(lessonOrigin, data, live, early);
        if (solo) player.setTimeline(live, (sentence) => Autoclass.isPhoneOnly(sentence, canSpeak.current));
        payload.current = data;
        firstScene.current = Autoclass.playingScene(data.script?.scenes, place.current, solo);
        setLecture(false);
        setLesson(live.lesson);
        setStatus("ready");
        getReady();
      })
      .catch((err) => {
        if (!alive) return;
        setError(String(err?.message || err));
        setStatus("error");
      });
    return () => {
      alive = false;
      readying.current += 1;
    };
  }, [lessonOrigin, lessonId, player, solo, getReady]);

  // Interactive, or a lecture: chosen before Start, for this class only.
  const chooseLecture = useCallback(
    (on: boolean) => {
      if (s.started || !payload.current) return;
      const live = Autoclass.liveLesson(payload.current, { lecture: on });
      player.setTimeline(live, on ? Autoclass.isPhoneTask : null);
      setLesson(live.lesson);
      setLecture(on);
      getReady(); // other lines may come first now; what is here already is not fetched again
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [player, getReady]
  );

  const watch = useCallback(() => emit("start_next_exercise", { exercise: Autoclass.watchExercise(lesson) }).catch(() => {}), [emit, lesson]);
  const media = useCallback((path?: string) => Autoclass.lessonMediaUrl(lessonOrigin, path), [lessonOrigin]);

  // ---- Questions ----
  const startGame = useCallback(
    async (cue: Autoclass.Cue) => {
      await emit("start_next_exercise", { exercise: cue.exercise });
      await emit("create_room_game", { quiz: quizFromExercise(cue.exercise!) });
      await emit("start_room_game");
    },
    [emit]
  );

  const startPreview = useCallback(
    (cue: Autoclass.Cue) => {
      const pre = { cue, speaking: null as any, failed: false, starting: Promise.resolve() };
      s.preview = pre;
      pre.starting = startGame(cue).catch(() => {
        pre.failed = true;
      });
    },
    [startGame]
  );

  // After a question: the video plays on from resumeAt into the reveal; the strip stays a moment.
  const resume = useCallback(
    (cue: Autoclass.Cue, holdMs = RESULT_HOLD_MS) => {
      setStatus("playing");
      setTimeout(() => {
        if (s.ended) return;
        player.currentTime = cue.resumeAt ?? cue.at;
        player.play();
        setTimeout(() => {
          if (!s.quiz) setLive(null);
        }, 6000);
      }, holdMs);
    },
    [player]
  );

  const finishCue = useCallback(
    (payload: any) => {
      const run = s.quiz;
      if (!run || run.kind !== "mc") return;
      const cue = run.cue;
      s.quiz = null;
      s.cueIndex += 1;
      const results = payload?.results || [];
      s.pendingResult = cue.result && results.length && !solo ? { cue, payload } : null;
      void watch();
      setLive((prev) => (prev ? { ...prev, endsAt: null } : prev));
      resume(cue);
    },
    [watch, resume, solo]
  );

  // ---- Open questions (cue.ask) ----
  // The best answers: asked for as soon as the answers are in, read out on the results page.
  const askHighlights = useCallback(
    (cue: Autoclass.Cue) => {
      let resolve = () => {};
      const ready = new Promise<void>((r) => (resolve = r));
      const h = { cue, picks: null as Pick[] | null, ready, resolve };
      s.highlights = h;
      const done = (picks: any) => {
        if (h.picks) return;
        h.picks = Array.isArray(picks) ? picks.filter((p: any) => p?.quote && p?.say) : [];
        h.resolve();
      };
      const tutor = lesson?.tutor || {};
      emit("openanswer_highlights", {
        question: Autoclass.askOf(cue)?.question || "",
        lesson: { title: lesson?.title || "", audience: (tutor as any).audience || "", language: tutor.language || "en" },
      })
        .then((res) => {
          if (res?.pending === false) done(res.picks || []);
        })
        .catch(() => done([]));
    },
    [emit, lesson]
  );

  // `heard` is false for a skipped or failed round: no results page then.
  const finishAsk = useCallback(
    (cue: Autoclass.Cue, heard: boolean) => {
      const run = s.quiz;
      if (!run || run.kind !== "ask" || run.cue !== cue) return;
      if (run.timer) clearInterval(run.timer);
      if (run.finishTimer) clearTimeout(run.finishTimer);
      if (run.capTimer) clearTimeout(run.capTimer);
      s.quiz = null;
      s.cueIndex += 1;
      const results = Autoclass.askResults(run.responses, people.current, run.speak);
      const spoke = results.filter((r) => r.answerIndex !== null).length;
      const warm = Autoclass.unmarked(cue);
      // A warm-up shows only the answers Tommy reads out, so nobody spoke means no page.
      s.pendingResult = !solo && heard && results.length && cue.result && (!warm || spoke) ? { cue, payload: { results, correctIndex: 0 }, watchLater: true } : null;
      if (!run.closing) emit("close_openanswer_window").catch(() => {}); // skipped: stop the phones recording
      if (s.pendingResult && spoke && !run.speak) askHighlights(cue);
      // The phones keep their "thank you" until the results page opens.
      if (!s.pendingResult) void watch();
      setLive((prev) => (prev ? { ...prev, endsAt: null, names: [], answered: spoke, total: results.length } : prev));
      if (solo) setLive(null);
      resume(cue, solo ? 0 : undefined); // solo: what the room made of it has been on screen already
    },
    [emit, askHighlights, watch, resume, solo]
  );

  const scheduleAskFinish = (run: AskRun, ms: number) => {
    if (run.finishTimer) clearTimeout(run.finishTimer);
    run.finishTimer = setTimeout(() => finishAsk(run.cue, true), ms);
  };

  // After the close: wait for any answer still being marked, then for latecomers a little while.
  const settleAsk = (run: AskRun, closeReason: string) => {
    if (!Autoclass.allMarked(run.responses, run.speak)) return;
    if (solo) return settleSolo(run);
    if (closeReason === "all" || run.responses.length >= online()) scheduleAskFinish(run, Autoclass.ASK_ALL_IN_MS);
    else if (!run.settled) scheduleAskFinish(run, Autoclass.ASK_LATE_MS);
    run.settled = true;
  };

  // One player: a marked answer stays up until they go on, any other a moment. Time ran out without one: a recording
  // that is on its way is waited for.
  const settleSolo = (run: AskRun) => {
    if (!run.responses.length) return scheduleAskFinish(run, run.sending ? Autoclass.ASK_MARK_MAX_MS : Autoclass.ASK_LATE_MS);
    if (run.speak || Autoclass.unmarked(run.cue)) return scheduleAskFinish(run, SOLO_HEARD_MS);
    for (const timer of [run.finishTimer, run.capTimer]) if (timer) clearTimeout(timer);
    if (run.timer) clearInterval(run.timer);
    setLive((prev) => (prev ? { ...prev, endsAt: null, phase: "heard" } : prev));
  };

  const runAsk = useCallback(
    async (cue: Autoclass.Cue) => {
      const ask = Autoclass.askOf(cue);
      const greeting = ask?.warmup ? player.getGreeting() : "";
      if (greeting && cue.exercise && ask) {
        const question = `${greeting} ${ask.question}`;
        cue = { ...cue, ask: { ...ask, question }, exercise: {
          ...cue.exercise, items: (cue.exercise.items || []).map((item) => ({ ...item, topic: question })),
        } };
      }
      const speak = !!Autoclass.speakOf(cue);
      const run: AskRun = { kind: "ask", speak, cue, responses: [], seen: new Set(), closing: false, settled: false, sending: false, endsAt: 0, timer: null, finishTimer: null, capTimer: null };
      s.quiz = run;
      setStatus("question");
      setLive({ answered: 0, total: online(), endsAt: null, everyone: false, phase: speak ? "speak" : "ask", names: [] });
      try {
        const exercise = { ...Autoclass.askExercise(cue) };
        if (solo) exercise.items = (exercise.items || []).map((item) => ({ ...item, timeLimit: Autoclass.soloSeconds(Autoclass.askSeconds(cue)) }));
        await emit("start_next_exercise", { exercise });
        await emit("start_openanswer_round");
        const opened = await emit("open_openanswer_window");
        if (s.quiz !== run) return; // skipped meanwhile
        clock.note(opened?.serverNow);
        run.endsAt = clock.deadline(opened?.endsAt, Autoclass.askSeconds(cue));
      } catch {
        setTimeout(() => finishAsk(cue, false), 2500);
        return;
      }
      setLive((prev) => (prev ? { ...prev, endsAt: run.endsAt } : prev));
      // Never wait on the room's close: if it is lost, the class still goes on.
      run.timer = setInterval(() => {
        if (Date.now() >= run.endsAt && !run.finishTimer) scheduleAskFinish(run, (speak ? Autoclass.ASK_LATE_MS : Autoclass.ASK_MARK_MAX_MS) + 1500);
      }, 250);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [emit, clock, finishAsk, player, solo]
  );

  // ---- Polls ----
  // One of the poll's own lines. A new one, or stopSpeech, ends the one before, so two never talk at once.
  const readings = useRef(0);
  const readPollLine = useCallback(async (url: string) => {
    if (!url) return;
    const mine = ++readings.current;
    setReading(true);
    await playUrl(url);
    if (mine === readings.current) setReading(false);
  }, []);

  const finishPoll = useCallback(
    (cue: Autoclass.Cue) => {
      const run = s.quiz;
      if (!run || run.kind !== "poll" || run.cue !== cue) return;
      run.aborted = true;
      if (run.timer) clearInterval(run.timer);
      run.resolveSummary?.();
      run.wake?.();
      stopSpeech();
      if (!run.closing && !run.hands) emit("end_poll").catch(() => {}); // skipped
      s.quiz = null;
      s.cueIndex += 1;
      setPoll(null);
      setLive(null);
      if (s.ended) return;
      setStatus("playing");
      player.currentTime = cue.resumeAt ?? cue.at;
      player.play();
    },
    [emit, player]
  );

  // Time is up, or everyone has voted: stop taking votes, then have Tommy speak out the result
  // and elaborate before the video resumes.
  const closePoll = useCallback(
    async (cue: Autoclass.Cue) => {
      const run = s.quiz;
      if (!run || run.kind !== "poll" || run.cue !== cue || run.closing) return;
      run.closing = true;
      if (run.timer) clearInterval(run.timer);
      stopSpeech(); // a quick class has voted while he is still reading the question
      run.summaryReady = new Promise<void>((resolve) => {
        run.resolveSummary = resolve;
      });
      const tutor = lesson?.tutor;
      const p = Autoclass.pollOf(cue)!;
      // A poll with teaching scenes (`explain`) needs no live AI comment: Tommy teaches the pick.
      const teaches = !!p.explain?.length;
      const ended = run.hands ? null : await emit(
        "end_poll",
        teaches || solo
          ? {}
          : {
              lesson: {
                title: lesson?.title || "",
                outline: tutor?.outline || "",
                audience: tutor?.audience || "",
                language: tutor?.language || "en",
              },
            }
      ).catch(() => null);
      if (run.aborted || s.quiz !== run) return;
      if (ended && Array.isArray(ended.counts)) {
        run.voters = Number(ended.voters) || run.voters;
        run.counts = ended.counts;
      }
      // Solo: no results page and no line about what most people chose, only the teaching scene of the pick.
      if (!solo) setPoll({
        question: p.question,
        options: p.options,
        counts: run.counts,
        voters: run.voters,
        shares: Autoclass.pollShares(run.counts, run.voters, online(), p.options.length),
        phase: run.hands ? "hands" : "result",
        picked: run.hands ? run.counts.indexOf(1) : undefined,
      });
      setLive(null);
      const hold = (ms: number) =>
        new Promise<void>((resolve) => {
          const id = setTimeout(resolve, ms);
          run.wake = () => {
            clearTimeout(id);
            resolve();
          };
        });
      const picks = teaches && run.voters ? Autoclass.pollPicks(run.counts) : [];
      if (picks.length) {
        // The results page with Tommy's line on the top choice (or the tie), then each pick's
        // teaching scene in the video; finishPoll jumps past the others.
        const tie = picks.length > 1;
        const line = solo ? {} as { text?: string; audio?: string } : tie ? { text: p.tieText, audio: p.tieAudio } : { text: p.explain![picks[0]].winText, audio: p.explain![picks[0]].winAudio };
        if (line.text) setPoll((prev) => (prev ? { ...prev, summary: line.text } : prev));
        if (line.audio) await readPollLine(media(line.audio));
        if (run.aborted || s.quiz !== run) return;
        if (!solo) await hold(700);
        if (run.aborted || s.quiz !== run) return;
        setPoll(null);
        setStatus("playing");
        for (const index of picks) {
          const part = p.explain![index];
          player.currentTime = part.at;
          player.play();
          await new Promise<void>((resolve) => {
            const id = setInterval(() => {
              if (run.aborted || player.currentTime >= part.end - 0.05) {
                clearInterval(id);
                resolve();
              }
            }, 40);
            run.wake = () => {
              clearInterval(id);
              resolve();
            };
          });
          if (run.aborted || s.quiz !== run) return;
        }
        player.pause();
        finishPoll(cue);
        return;
      }
      if (solo) {
        finishPoll(cue);
        return;
      }
      if (run.voters && ended?.summaryPending) {
        await Promise.race([run.summaryReady, hold(12000)]);
        if (run.aborted || s.quiz !== run) return;
        const summary = run.summary;
        if (summary?.say) {
          setPoll((prev) => (prev ? { ...prev, summary: summary.say } : prev));
          const started = Date.now();
          if (summary.audioContent) await readPollLine(`data:audio/mpeg;base64,${summary.audioContent}`);
          if (run.aborted || s.quiz !== run) return;
          const left = Math.max(3000, summary.say.length * 90) - (Date.now() - started);
          if (!summary.audioContent && left > 0) await hold(left);
          if (run.aborted || s.quiz !== run) return;
          await hold(1200);
          finishPoll(cue);
          return;
        }
      }
      // Fallback: Tommy's recorded thank-you line (or a short pause if none).
      const done = p.doneAudio;
      if (done) await readPollLine(media(done));
      if (run.aborted || s.quiz !== run) return;
      await hold(done ? 800 : Autoclass.POLL_HOLD_MS);
      finishPoll(cue);
    },
    [emit, lesson, media, finishPoll, readPollLine, solo]
  );

  const runPoll = useCallback(
    (cue: Autoclass.Cue) => {
      const p = Autoclass.pollOf(cue)!;
      const run: PollRun = {
        kind: "poll",
        cue,
        endsAt: Date.now() + (p.seconds || Autoclass.POLL_SECONDS) * 1000,
        closing: false,
        aborted: false,
        voters: 0,
        counts: p.options.map(() => 0),
        timer: null,
        allIn: false,
        wake: null,
        summary: null,
        summaryReady: null,
        resolveSummary: null,
        hands: lecture,
      };
      s.quiz = run; // a poll holds the video the same way a question does
      setStatus("question");
      setPoll({ question: p.question, options: p.options, counts: [], shares: p.options.map(() => 0), voters: 0 });
      if (lecture) {
        // Hands up: it waits for the teacher (pickHands), or Skip.
        setPoll({ question: p.question, options: p.options, counts: [], shares: [], voters: 0, phase: "hands" });
        setLive({ answered: 0, total: 0, endsAt: null, everyone: false, phase: "hands", names: [] });
        void player.sayHeld(p.askLine || "");
        return;
      }
      setLive({ answered: 0, total: online(), endsAt: run.endsAt, everyone: false, phase: "poll", names: [] });
      if (p.askAudio) void readPollLine(media(p.askAudio));
      emit("start_poll", { id: p.id, question: p.question, options: p.options }).catch(() => setTimeout(() => finishPoll(cue), 2500));
      run.timer = setInterval(() => {
        if (Date.now() >= run.endsAt) closePoll(cue);
      }, 250);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [emit, media, finishPoll, closePoll, readPollLine, lecture, player]
  );

  // The option most hands went up for: Tommy talks about that one.
  const pickHands = useCallback(
    (index: number) => {
      const run = s.quiz;
      if (run?.kind !== "poll" || !run.hands || run.closing) return;
      player.pause(); // he may still be reading the question
      run.voters = 1;
      run.counts = run.counts.map((_, i) => (i === index ? 1 : 0));
      void closePoll(run.cue);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [player, closePoll]
  );

  // ---- A lecture's questions ----
  const finishLecture = useCallback(
    (cue: Autoclass.Cue) => {
      const run = s.quiz;
      if (run?.kind !== "lecture" || run.cue !== cue) return;
      if (run.timer) clearTimeout(run.timer);
      s.quiz = null;
      s.cueIndex += 1;
      setLive(null);
      if (s.ended) return;
      setStatus("playing");
      player.currentTime = cue.resumeAt ?? cue.at;
      player.play();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [player]
  );

  // A question gets time to think; a sentence is said together; an open question waits for the teacher.
  const runLecture = useCallback(
    (cue: Autoclass.Cue) => {
      const speak = Autoclass.speakOf(cue);
      const phase = Autoclass.askOf(cue) ? "talk" : speak ? "together" : "think";
      const ms = phase === "talk" ? 0 : speak ? Autoclass.togetherMs(speak.sentence) : Autoclass.LECTURE_THINK_MS;
      s.quiz = { kind: "lecture", cue, timer: ms ? setTimeout(() => finishLecture(cue), ms) : null };
      setStatus("question");
      setLive({ answered: 0, total: 0, endsAt: phase === "think" ? Date.now() + ms : null, everyone: false, phase, names: [] });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [finishLecture]
  );

  // The microphone was lost with a question open: the player says the answer out loud instead.
  useEffect(() => {
    const run = s.quiz;
    if (!solo || voice || run?.kind !== "ask" || run.closing) return;
    if (run.timer) clearInterval(run.timer);
    for (const timer of [run.finishTimer, run.capTimer]) if (timer) clearTimeout(timer);
    s.quiz = null;
    emit("close_openanswer_window").catch(() => {}).then(() => watch());
    runLecture(run.cue);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voice]);

  // ---- Spelling races ----
  // `ended` is the room's results ({ players, words }), or null for a skipped or failed race.
  const finishSpell = useCallback(
    (cue: Autoclass.Cue, ended: any) => {
      const run = s.quiz;
      if (!run || run.kind !== "spell" || run.cue !== cue) return;
      if (run.timer) clearInterval(run.timer);
      if (run.allInTimer) clearTimeout(run.allInTimer);
      if (!run.closing) emit("end_spellrace").catch(() => {}); // skipped: stop the phones
      s.quiz = null;
      s.cueIndex += 1;
      const players: Autoclass.SpellPlayer[] = ended?.players || [];
      for (const p of players) {
        if (!p.score) continue;
        const entry = s.totals.get(p.id) || { name: p.name, score: 0 };
        entry.name = p.name || entry.name;
        entry.score += p.score;
        s.totals.set(p.id, entry);
      }
      setTotals([...s.totals.entries()].map(([id, e]) => ({ id, name: e.name, score: e.score })).sort((a, b) => b.score - a.score));
      const here = new Set(people.current.filter((p) => p.online !== false).map((p) => p.userId));
      const results = Autoclass.spellResults(players, Autoclass.spellOf(cue)!.words.length, here);
      if (solo && ended) {
        const words = Autoclass.spellOf(cue)!.words.length;
        const right = Math.max(0, ...players.map((p) => p.solved));
        setTally((prev) => ({ right: prev.right + right, total: prev.total + words }));
        setLive((prev) => (prev ? { ...prev, mine: right >= words ? "right" : undefined } : prev));
      }
      s.pendingResult = ended && results.length && cue.result && !solo ? { cue, payload: { results, correctIndex: 0, words: ended.words || [] } } : null;
      setLive((prev) => (prev ? { ...prev, endsAt: null, phase: "timeUp", answered: results.filter((r) => r.correct).length, total: results.length } : prev));
      resume(cue);
    },
    [emit, resume, solo]
  );

  // Time is up, or everyone has spelled every word: end the race and keep its results.
  const closeSpell = useCallback(
    async (cue: Autoclass.Cue) => {
      const run = s.quiz;
      if (!run || run.kind !== "spell" || run.cue !== cue || run.closing) return;
      run.closing = true;
      if (run.timer) clearInterval(run.timer);
      if (run.allInTimer) clearTimeout(run.allInTimer);
      setLive((prev) => (prev ? { ...prev, endsAt: null, phase: "timeUp" } : prev));
      const results = await emit("end_spellrace").catch(() => null);
      finishSpell(cue, results);
    },
    [emit, finishSpell]
  );

  const runSpell = useCallback(
    async (cue: Autoclass.Cue) => {
      const sp = Autoclass.spellOf(cue)!;
      const run: SpellRun = { kind: "spell", cue, endsAt: Date.now() + (sp.seconds || 60) * 1000, closing: false, timer: null, allInTimer: null };
      s.quiz = run;
      setStatus("question");
      setLive({ answered: 0, total: online(), endsAt: null, everyone: false, phase: "spell", names: [], spelled: 0, finished: 0 });
      try {
        const started = await emit("start_spellrace", { id: sp.id, title: cue.exercise?.title || "Spelling race", seconds: sp.seconds, words: sp.words });
        if (s.quiz !== run) return; // skipped meanwhile
        // The time left, not the room's clock: this device's clock may be off.
        run.endsAt = Date.now() + (Number(started?.msLeft) || (sp.seconds || 60) * 1000);
      } catch {
        setTimeout(() => finishSpell(cue, null), 2500);
        return;
      }
      setLive((prev) => (prev ? { ...prev, endsAt: run.endsAt } : prev));
      run.timer = setInterval(() => {
        if (Date.now() >= run.endsAt && !run.closing && !run.allInTimer) run.allInTimer = setTimeout(() => closeSpell(cue), Autoclass.SPELL_LATE_MS);
      }, 250);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [emit, finishSpell, closeSpell]
  );

  // ---- Play-along machines (worker/room-appliance.js) ----
  // Nobody is marked. The big machine follows the class: each step is done on it as soon as the first
  // student has done it. The scene ends when the time is up or everyone online has finished.
  const finishAppliance = useCallback(
    (cue: Autoclass.Cue) => {
      const run = s.quiz;
      if (!run || run.kind !== "appliance" || run.cue !== cue) return;
      if (run.timer) clearInterval(run.timer);
      if (run.allInTimer) clearTimeout(run.allInTimer);
      if (!run.closing) emit("end_appliance").catch(() => {}); // skipped: stop the phones
      s.quiz = null;
      s.cueIndex += 1;
      setLive((prev) => (prev ? { ...prev, endsAt: null, phase: "timeUp" } : prev));
      resume(cue);
    },
    [emit, resume]
  );

  const closeAppliance = useCallback(
    async (cue: Autoclass.Cue) => {
      const run = s.quiz;
      if (!run || run.kind !== "appliance" || run.cue !== cue || run.closing) return;
      run.closing = true;
      if (run.timer) clearInterval(run.timer);
      if (run.allInTimer) clearTimeout(run.allInTimer);
      setLive((prev) => (prev ? { ...prev, endsAt: null, phase: "timeUp" } : prev));
      await run.chain; // the machine catches up with the class before Tommy talks about it
      await emit("end_appliance").catch(() => null);
      finishAppliance(cue);
    },
    [emit, finishAppliance]
  );

  // Someone left. Polls, races and play-alongs were waiting on the old class size;
  // once everyone still here is done, stop waiting. Quiz totals come from the room.
  const onlineNow = participants.filter((p) => p && p.online !== false).length;
  useEffect(() => {
    const run = s.quiz;
    if (!run || !("closing" in run) || run.closing) return;
    const finished = live?.finished || 0;
    if (run.kind === "poll" && !run.allIn && onlineNow > 0 && run.voters >= onlineNow) {
      run.allIn = true;
      const cue = run.cue;
      setTimeout(() => closePoll(cue), Autoclass.POLL_ALL_IN_MS);
    }
    if (run.kind === "spell" && !run.allInTimer && onlineNow > 0 && finished > 0 && finished >= onlineNow) {
      const cue = run.cue;
      run.allInTimer = setTimeout(() => closeSpell(cue), Autoclass.SPELL_ALL_IN_MS);
    }
    if (run.kind === "appliance" && !solo && !run.allInTimer && onlineNow > 0 && finished > 0 && finished >= onlineNow) {
      const cue = run.cue;
      run.allInTimer = setTimeout(() => closeAppliance(cue), 1500);
    }
    if (!onlineNow) return;
    setLive((prev) => {
      if (!prev || prev.everyone || prev.phase === "mc") return prev;
      if (prev.phase !== "poll" && prev.phase !== "ask" && prev.phase !== "speak") return prev;
      const total = Math.max(onlineNow, prev.answered);
      if (total === prev.total) return prev;
      return { ...prev, total };
    });
  }, [onlineNow, live?.finished, closePoll, closeSpell, closeAppliance, solo]);

  const runAppliance = useCallback(
    async (cue: Autoclass.Cue) => {
      const asked = cue.appliance as { id: string; figure: string; title: string; seconds: number; steps: { id: string; text: string }[] };
      const machine = solo ? { ...asked, seconds: Autoclass.soloSeconds(asked.seconds || 120, 300) } : asked;
      const run: ApplianceRun = { kind: "appliance", cue, endsAt: Date.now() + (machine.seconds || 120) * 1000, closing: false, timer: null, allInTimer: null, applied: 0, chain: Promise.resolve() };
      s.quiz = run;
      setStatus("question");
      setLive({ answered: 0, total: online(), endsAt: null, everyone: false, phase: "machine", names: [], finished: 0, lead: 0, steps: machine.steps.length });
      try {
        const started = await emit("start_appliance", { id: machine.id, figure: machine.figure, title: machine.title, seconds: machine.seconds, steps: machine.steps });
        if (s.quiz !== run) return; // skipped meanwhile
        run.endsAt = Date.now() + (Number(started?.msLeft) || (machine.seconds || 120) * 1000);
      } catch {
        setTimeout(() => finishAppliance(cue), 2500);
        return;
      }
      setLive((prev) => (prev ? { ...prev, endsAt: run.endsAt } : prev));
      run.timer = setInterval(() => {
        if (Date.now() >= run.endsAt && !run.closing) closeAppliance(cue);
      }, 250);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [emit, finishAppliance, closeAppliance, solo]
  );

  // Solo: the player has read the score of the last character and pressed "Finish".
  const finishWriting = useCallback(() => {
    if (s.quiz?.kind !== "appliance") return;
    setLive((prev) => (prev ? { ...prev, mine: "written" } : prev));
    void closeAppliance(s.quiz.cue);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closeAppliance]);

  // runQa (Q&A time) is defined further down, after the answers it plays.
  const runQaRef = useRef<(cue: Autoclass.Cue) => void>(() => {});

  const runCue = useCallback(
    async (cue: Autoclass.Cue) => {
      const kind = Autoclass.cueKind(cue);
      if (kind === "qa") return runQaRef.current(cue);
      if (lecture && kind !== "poll" && kind !== "other") return runLecture(cue);
      if (solo && !canSpeak.current && (kind === "ask" || kind === "speak")) return runLecture(cue);
      if (kind === "appliance") return runAppliance(cue);
      if (kind === "ask" || kind === "speak") return runAsk(cue);
      if (kind === "poll") return runPoll(cue);
      if (kind === "spell") return runSpell(cue);
      if (kind !== "mc") {
        // Not in the app yet: the lesson plays on.
        s.cueIndex += 1;
        player.play();
        return;
      }
      const pre = s.preview?.cue === cue && !s.preview.failed ? s.preview : null;
      s.preview = null;
      s.quiz = { kind: "mc", cue, done: false, answered: 0, everyone: false };
      setStatus("question");
      setLive({ answered: 0, total: 0, endsAt: null, everyone: false, phase: "mc", names: [] });
      try {
        if (pre) {
          await pre.starting;
          if (pre.speaking) socket.emit("question_tts_done", { roomId, questionIndex: pre.speaking.questionIndex }, () => {});
          return;
        }
        await startGame(cue);
      } catch {
        setTimeout(() => finishCue(null), 2500);
      }
    },
    [player, socket, roomId, startGame, finishCue, runAsk, runPoll, runSpell, lecture, runLecture, solo]
  );

  useEffect(() => {
    // The video already shows the question, so answers open without waiting for a reading; a
    // question the phones already see waits for the page to pause.
    const onSpeaking = (data: any) => {
      if (s.preview && !s.quiz) {
        s.preview.speaking = data;
        return;
      }
      if (s.quiz?.kind === "mc") socket.emit("question_tts_done", { roomId, questionIndex: data?.questionIndex }, () => {});
    };
    const onStart = (data: any) => {
      if (s.quiz?.kind !== "mc") return;
      clock.note(data?.serverNow);
      setLive((prev) => ({ answered: 0, total: prev?.total || online(), everyone: false, endsAt: clock.deadline(data?.endsAt, data?.timeLimit || 15), phase: "mc", names: [] }));
    };
    const onCount = ({ answered = 0, total = 0 }: any = {}) => {
      const run = s.quiz;
      if (run?.kind !== "mc" || !total) return;
      // A pop for each answer; a fanfare when the last one is in (not for one player, whose answer may be wrong).
      const everyone = answered >= total;
      if (everyone && !run.everyone && !solo) for (const sound of Autoclass.resultSounds("everyoneIn")) playEffect(media(sound.src), sound.volume);
      else if ((!everyone || solo) && answered > run.answered) playEffect(media(POP_SOUND), 0.6);
      run.answered = answered;
      run.everyone = everyone;
      setLive((prev) => ({ answered, total, everyone, endsAt: prev?.endsAt ?? null, phase: "mc", names: [] }));
    };
    const onResults = (payload: any) => {
      const run = s.quiz;
      if (run?.kind !== "mc" || run.done) return;
      run.done = true;
      for (const r of payload?.results || []) {
        const entry = s.totals.get(r.playerId) || { name: r.name, score: 0 };
        entry.name = r.name || entry.name;
        entry.score += Number(r.points) || 0;
        s.totals.set(r.playerId, entry);
      }
      setTotals([...s.totals.entries()].map(([id, e]) => ({ id, name: e.name, score: e.score })).sort((a, b) => b.score - a.score));
      const answered = (payload?.results || []).filter((r: any) => r.answerIndex != null).length;
      setLive((prev) => (prev ? { ...prev, answered, total: (payload?.results || []).length, endsAt: null } : prev));
      if (solo) {
        const right = (payload?.results || []).some((r: any) => r.correct);
        player.missed = !right;
        setTally((prev) => ({ right: prev.right + (right ? 1 : 0), total: prev.total + 1 }));
        setLive((prev) => (prev ? { ...prev, mine: right ? "right" : answered ? "wrong" : undefined } : prev));
      }
      // Close the one-question game so its scores are saved, then back to "watch"; never wait long.
      const closed = new Promise((resolve) => socket.once("game_finished", resolve));
      emit("next_question").catch(() => {});
      Promise.race([closed, new Promise((r) => setTimeout(r, CLOSE_WAIT_MS))]).then(() => {
        if (s.quiz === run) finishCue(payload);
      });
    };
    // Open questions: the answers as they come in, then the close.
    const askRun = (data: any) => (s.quiz?.kind === "ask" && Autoclass.isAskFrame(data, s.quiz.speak) ? s.quiz : null);
    const takeResponses = (run: AskRun, data: any) => {
      if (!Array.isArray(data?.responses)) return;
      run.responses = data.responses;
      const fresh = Autoclass.newSpeakers(run.responses, run.seen);
      // A pop for each new answer; a warm-up or sharing question also shows the name.
      if (fresh.length) playEffect(media(POP_SOUND), 0.4);
      const warm = Autoclass.unmarked(run.cue);
      setLive((prev) =>
        prev
          ? {
              ...prev,
              answered: run.responses.length,
              total: Math.max(online(), run.responses.length),
              everyone: run.responses.length >= online() && online() > 0,
              names: warm ? [...prev.names, ...fresh] : prev.names,
            }
          : prev
      );
    };
    const onOpenUpdate = (data: any) => {
      const run = askRun(data);
      if (!run) return;
      takeResponses(run, data);
      // Late recordings and late marks: once everything is in, there is nothing left to wait for.
      if (run.closing) settleAsk(run, "");
    };
    const onOpenClosed = (data: any = {}) => {
      const run = askRun(data);
      if (!run || run.closing) return;
      takeResponses(run, data);
      run.closing = true;
      setLive((prev) => (prev ? { ...prev, endsAt: null, phase: run.speak ? "spoken" : Autoclass.unmarked(run.cue) ? "ask" : "marking" } : prev));
      if (!run.speak) run.capTimer = setTimeout(() => finishAsk(run.cue, true), Autoclass.ASK_MARK_MAX_MS);
      settleAsk(run, data.closeReason || "");
    };
    const onOpenSending = () => {
      if (s.quiz?.kind === "ask") s.quiz.sending = true;
    };
    const onPollVotes = (data: any = {}) => {
      const run = s.quiz;
      if (run?.kind !== "poll" || run.closing) return;
      const p = Autoclass.pollOf(run.cue)!;
      if (data.id !== p.id) return;
      const voters = Number(data.voters) || 0;
      if (voters > run.voters) playEffect(media(POP_SOUND), 0.4);
      run.voters = voters;
      const counts: number[] = Array.isArray(data.counts) ? data.counts : [];
      run.counts = counts;
      setPoll({ question: p.question, options: p.options, counts, voters, shares: Autoclass.pollShares(counts, voters, online(), p.options.length) });
      setLive((prev) => (prev ? { ...prev, answered: voters, total: Math.max(online(), voters) } : prev));
      if (online() && voters >= online() && !run.allIn) {
        run.allIn = true;
        setTimeout(() => closePoll(run.cue), Autoclass.POLL_ALL_IN_MS);
      }
    };
    const onPollSummary = (data: PollSummaryData = {}) => {
      const run = s.quiz;
      if (run?.kind !== "poll" || run.summary) return;
      const p = Autoclass.pollOf(run.cue);
      if (!p || (data.id && data.id !== p.id)) return;
      run.summary = data;
      run.resolveSummary?.();
    };
    const onSpellProgress = (data: any = {}) => {
      const run = s.quiz;
      if (run?.kind !== "spell" || data.id !== Autoclass.spellOf(run.cue)!.id) return;
      setLive((prev) => {
        if (prev && (Number(data.spelled) || 0) > (prev.spelled || 0)) playEffect(media(POP_SOUND), 0.4);
        return prev ? { ...prev, spelled: Number(data.spelled) || 0, finished: Number(data.finished) || 0 } : prev;
      });
      if (online() && data.finished >= online() && !run.allInTimer && !run.closing) run.allInTimer = setTimeout(() => closeSpell(run.cue), Autoclass.SPELL_ALL_IN_MS);
    };
    const onApplianceProgress = (data: any = {}) => {
      const run = s.quiz;
      const machine = run?.kind === "appliance" ? (run.cue.appliance as { id: string; steps: { id: string }[] }) : null;
      if (!run || run.kind !== "appliance" || !machine || data.id !== machine.id) return;
      const lead = Math.min(Number(data.lead) || 0, machine.steps.length);
      setLive((prev) => (prev ? { ...prev, lead, finished: Number(data.finished) || 0 } : prev));
      while (run.applied < lead) {
        const step = machine.steps[run.applied++];
        run.chain = run.chain.then(() => doApplianceStep(step.id));
      }
      if (!solo && online() && data.finished >= online() && !run.allInTimer && !run.closing) run.allInTimer = setTimeout(() => closeAppliance(run.cue), 1500);
    };
    const onHighlights = (data: any) => {
      const h = s.highlights;
      if (!h || h.picks) return;
      h.picks = Array.isArray(data?.picks) ? data.picks.filter((p: any) => p?.quote && p?.say) : [];
      h.resolve();
    };
    const onCheer = (data: any) => {
      const c = s.cheer;
      if (!c || c.data) return;
      c.data = data?.say ? data : null;
      c.resolve();
    };
    socket.on("question_speaking", onSpeaking);
    socket.on("question_start", onStart);
    socket.on("answer_count", onCount);
    socket.on("question_results", onResults);
    socket.on("result_cheer", onCheer);
    socket.on("openanswer_update", onOpenUpdate);
    socket.on("openanswer_closed", onOpenClosed);
    socket.on("openanswer_sending", onOpenSending);
    socket.on("openanswer_highlights", onHighlights);
    socket.on("poll_votes", onPollVotes);
    socket.on("poll_summary", onPollSummary);
    socket.on("spell_progress", onSpellProgress);
    socket.on("appliance_progress", onApplianceProgress);
    return () => {
      socket.off("appliance_progress", onApplianceProgress);
      socket.off("poll_votes", onPollVotes);
      socket.off("poll_summary", onPollSummary);
      socket.off("spell_progress", onSpellProgress);
      socket.off("openanswer_update", onOpenUpdate);
      socket.off("openanswer_closed", onOpenClosed);
      socket.off("openanswer_sending", onOpenSending);
      socket.off("openanswer_highlights", onHighlights);
      socket.off("question_speaking", onSpeaking);
      socket.off("question_start", onStart);
      socket.off("answer_count", onCount);
      socket.off("question_results", onResults);
      socket.off("result_cheer", onCheer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, roomId, emit, clock, finishCue, finishAsk, closePoll, closeSpell, closeAppliance, media, solo]);

  // ---- Results ----
  const wait = (run: Run, ms: number) =>
    new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, ms);
      run.wake = () => {
        clearTimeout(timer);
        resolve();
      };
    }).then(() => {
      if (run.aborted) throw ABORT;
    });

  const sayLine = useCallback(async (run: Run, line: Autoclass.Line, mood: ResultView["mood"]) => {
    setResult((prev) => (prev ? { ...prev, caption: line.text, mood } : prev));
    const started = Date.now();
    run.wake = () => stopSpeech();
    for (const url of line.urls || []) if (!run.aborted) await playUrl(media(url));
    setResult((prev) => (prev ? { ...prev, mood: "neutral" } : prev));
    if (run.aborted) throw ABORT;
    // A missing recording still leaves the words up long enough to read.
    const left = Math.max(1800, line.text.length * 55) - (Date.now() - started);
    if (left > 0) await wait(run, left);
    await wait(run, 250);
  }, [media]);

  // A few of the class's answers, by name: the answer on screen, Tommy's line about it in his voice.
  const sayHighlights = useCallback(
    async (run: Run, cue: Autoclass.Cue, mood: ResultView["mood"]) => {
      const h = s.highlights;
      if (!h || h.cue !== cue) return;
      s.highlights = null;
      await Promise.race([h.ready, wait(run, HIGHLIGHTS_WAIT_MS)]);
      for (const pick of h.picks || []) {
        setResult((prev) => (prev ? { ...prev, caption: `💬 ${pick.name ? `${pick.name}：` : ""}「${pick.quote}」`, mood: "neutral" } : prev));
        await wait(run, 900); // time to read whose answer it is
        const started = Date.now();
        setResult((prev) => (prev ? { ...prev, mood } : prev));
        run.wake = () => stopSpeech();
        if (pick.audioContent) await playUrl(`data:audio/mpeg;base64,${pick.audioContent}`);
        setResult((prev) => (prev ? { ...prev, mood: "neutral" } : prev));
        if (run.aborted) throw ABORT;
        const left = Math.max(2500, pick.say.length * 120) - (Date.now() - started);
        if (!pick.audioContent && left > 0) await wait(run, left);
        await wait(run, 500);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const askCheer = useCallback(
    (payload: any) => {
      // Random, not always the same top three. Students not yet thanked this lesson come first; each is
      // drawn with a weight of 1 plus their running score, so steady performers come up more but anyone
      // can. Only when fewer than three are unthanked do thanked ones fill the rest.
      const right = (payload?.results || [])
        .filter((r: any) => r?.correct && r.name)
        .map((r: any) => ({ id: String(r.playerId ?? r.name), name: String(r.name), weight: 1 + Math.max(0, s.totals.get(r.playerId)?.score || 0) }));
      const picked: { id: string; name: string }[] = [];
      for (const fresh of [true, false]) {
        const pool = right.filter((p: any) => s.cheered.has(p.id) !== fresh);
        while (picked.length < 3 && pool.length) {
          let roll = Math.random() * pool.reduce((sum: number, p: any) => sum + p.weight, 0);
          let i = pool.findIndex((p: any) => (roll -= p.weight) < 0);
          if (i < 0) i = pool.length - 1;
          picked.push(pool.splice(i, 1)[0]);
        }
      }
      picked.forEach((p) => s.cheered.add(p.id));
      const names = picked.map((p) => p.name);
      let resolve = () => {};
      const ready = new Promise<void>((r) => (resolve = r));
      s.cheer = { ready, resolve, data: null };
      if (!names.length) return resolve();
      emit("result_cheer", { names, lesson: { language: lesson?.tutor?.language || "en" } })
        .then((res) => {
          if (res?.pending === false) resolve();
        })
        .catch(() => resolve());
    },
    [emit, lesson]
  );

  // ---- Ask Tommy ----
  const showHands = () => {
    const [first] = s.hands.values();
    setHands(s.hands.size ? { count: s.hands.size, first: first?.name || "" } : null);
  };

  // The hand is on the phones the whole lesson (students ask any time); an answer plays when the scene
  // is over, and a Q&A scene is the time set aside for them. In a lesson with Q&A scenes the
  // allowance (`maxAnswers`) starts again when one opens and when it closes.
  // Answers played so far against the allowance.
  const answeredNow = (tutor: Autoclass.Tutor | null) => s.answered - (tutor?.qa ? s.qaBase : 0);

  // The phones show the hand button only while Tommy can still take questions.
  const syncAsking = useCallback(
    async (off = false) => {
      const tutor = Autoclass.tutorOf(lesson);
      if (!tutor || !lesson) return;
      const machineLab = /^machine-lab-[1-4]-/.test(lesson.lessonId || "");
      const want = !off && !s.finishing && !s.qaUp && Autoclass.wantAsking(Autoclass.tutorNow(tutor, s.qaOpen), answeredNow(tutor), s.hands.size);
      if (want === s.asking) return;
      s.asking = want;
      await emit("set_tutor", {
        enabled: want,
        lesson: {
          ...(machineLab || lesson.lessonId === "little-gita-1-courage-to-try" ? { id: lesson.lessonId } : {}),
          title: lesson.title,
          outline: tutor.outline,
          audience: tutor.audience || "",
          language: tutor.language,
          sttLanguage: tutor.sttLanguage,
        },
      }).catch(() => {
        s.asking = !want;
      });
    },
    [emit, lesson]
  );

  // Another place's answer that has not waited too long.
  const watchReady = () => {
    if (s.watchSlot && !Autoclass.foreignFresh(s.watchSlot.receivedAt, Date.now())) s.watchSlot = null;
    return !!s.watchSlot;
  };

  // An answer is ready and nothing is holding the class.
  const answerWaiting = () => {
    const tutor = Autoclass.tutorOf(lesson);
    return Boolean(tutor && (s.answers.length || watchReady()) && !s.tutor && !s.ended);
  };

  // This room's own answer first, else another place's.
  const nextAnswer = () => {
    if (s.answers.length) return s.answers.shift();
    if (!watchReady()) return undefined;
    const { item } = s.watchSlot!;
    s.watchSlot = null;
    s.watched += 1;
    s.lastPull = Date.now(); // the next one is picked after a pause
    return item;
  };

  const runTutor = useCallback(async () => {
    const tutor = Autoclass.tutorOf(lesson);
    const item = nextAnswer();
    if (!tutor || !item) return;
    const run: Run = { aborted: false, wake: null };
    s.tutor = run; // like a question, this holds the video
    setStatus("tutor");
    const limit = setTimeout(() => {
      run.aborted = true;
      run.wake?.();
    }, speechLimit(Autoclass.TUTOR_MAX_MS));
    const pieces = Autoclass.answerPieces(item.answer);
    const words = pieces.filter((p) => /\S/.test(p)).length;
    const light = (progress: number) => setTutorCard((prev) => (prev ? { ...prev, lit: Autoclass.litCount(progress, words) } : prev));
    const pick = (list?: string[]) => (list?.length ? list[Math.floor(Math.random() * list.length)] : "");
    const clip = async (url: string, onTime?: (progress: number) => void) => {
      if (!url) return;
      run.wake = () => stopSpeech();
      await playUrl(url, 1, onTime);
      if (run.aborted) throw ABORT;
    };
    try {
      player.pause();
      setTutorCard({ name: item.name || "", question: item.question || "", pieces, lit: 0, showText: false });
      // One answer straight after another needs no new opening line.
      const leadIn = clip(Date.now() - s.answerEnded < 2500 ? "" : media(pick(tutor.leadIns)));
      await wait(run, 450).catch(() => {});
      setTutorCard((prev) => (prev ? { ...prev, showText: true } : prev));
      await leadIn;
      // Tommy says the question again, so the whole room hears what was asked.
      await clip(Autoclass.audioSource(item.questionAudioUrl, item.questionAudioContent));
      await wait(run, 700); // time to read the question
      const answer = Autoclass.audioSource(item.audioUrl, item.audioContent);
      if (answer) await clip(answer, light);
      else {
        // The voice failed: the words still light up, at reading speed.
        for (let i = 1; i <= words; i += 1) {
          light(i / words);
          await wait(run, 380);
        }
        await wait(run, 1500);
      }
      light(1);
      await wait(run, 500);
      // "Back to our lesson" is for the last one: not with another answer ready, or still being made in Q&A time.
      const more = s.answers.length > 0 || (s.qaOpen && [...s.hands.keys()].some((id) => id !== item.id));
      if (!more) await clip(media(pick(tutor.leadOuts)));
    } catch (err) {
      if (err !== ABORT) console.warn("autoclass: answer", err);
    }
    clearTimeout(limit);
    stopSpeech();
    setTutorCard(null);
    s.tutor = null;
    s.answerEnded = s.askNews = Date.now();
    if (!item.foreign) s.answered += 1; // another place's answer does not use up this room's questions
    s.hands.delete(item.id);
    showHands();
    void syncAsking();
    if (!s.ended) {
      // During Q&A time the class stays held: the Q&A run lets go (finishQa), not the end of an answer.
      if (s.quiz?.kind === "qa") setStatus("question");
      else {
        setStatus("playing");
        player.play();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson, player, media, syncAsking]);

  // ---- Q&A time (a `qa` scene) ----
  // Everyone who asks before the time is up gets an answer, one after another (Autoclass.QA_MAX_ANSWERS). Then no
  // new questions are taken, and it ends once the last one is answered (Autoclass.qaDone).
  const finishQa = useCallback(
    (cue: Autoclass.Cue) => {
      const run = s.quiz;
      if (!run || run.kind !== "qa" || run.cue !== cue) return;
      if (run.timer) clearInterval(run.timer);
      s.quiz = null;
      s.qaOpen = false;
      s.qaUp = false;
      s.qaBase = s.answered; // the class asks again after this, with a fresh allowance
      setLive(null);
      void syncAsking();
      s.cueIndex += 1;
      if (s.ended) return;
      setStatus("playing");
      player.currentTime = cue.resumeAt ?? cue.at;
      player.play();
    },
    [player, syncAsking]
  );

  const runQa = useCallback(
    (cue: Autoclass.Cue) => {
      const seconds = Number((cue.qa as { seconds?: number } | undefined)?.seconds) || 90;
      const run: QaRun = { kind: "qa", cue, endsAt: Date.now() + seconds * 1000, timer: null };
      s.quiz = run;
      s.qaBase = s.answered;
      s.qaOpen = true;
      s.qaUp = false;
      setStatus("question");
      // The strip shows the clock, so the class knows how long is left to ask.
      setLive({ answered: 0, total: 0, endsAt: run.endsAt, everyone: false, phase: "qa", names: [] });
      let timeUp = false;
      // The room counts questions too (12 until asking is turned on again): Q&A time starts it over.
      s.asking = false;
      void syncAsking();
      run.timer = setInterval(() => {
        if (s.quiz !== run || s.ended) return;
        if (Date.now() >= run.endsAt && !timeUp) {
          timeUp = true;
          setLive((prev) => (prev ? { ...prev, endsAt: null, phase: "timeUp" } : prev));
          if (s.hands.size) {
            s.qaUp = true;
            void syncAsking();
          }
        }
        if (s.tutor) return;
        if (answerWaiting()) {
          void runTutor();
          return;
        }
        const tutor = Autoclass.tutorOf(lesson);
        const now = Date.now();
        const full = !tutor || !Autoclass.wantAsking(Autoclass.tutorNow(tutor, true), answeredNow(tutor), s.hands.size);
        if (Autoclass.qaDone({ now, endsAt: run.endsAt, newsAt: s.askNews, waiting: s.hands.size, full })) finishQa(cue);
      }, 400);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lesson, syncAsking, finishQa]
  );
  runQaRef.current = runQa;


  useEffect(() => {
    const onAsk = ({ id, name }: any = {}) => {
      if (!id) return;
      s.hands.set(id, { name: name || "" });
      s.askNews = Date.now();
      playHandBell();
      showHands();
      void syncAsking();
    };
    const onAnswer = (data: any = {}) => {
      const entry = s.hands.get(data.id);
      if (!entry || !data.answer) return;
      s.answers.push({ ...data, name: data.name || entry.name });
      s.askNews = Date.now();
    };
    const onDeclined = ({ id }: any = {}) => {
      s.hands.delete(id);
      s.askNews = Date.now();
      showHands();
      void syncAsking();
    };
    socket.on("ask_received", onAsk);
    socket.on("tutor_answer", onAnswer);
    socket.on("tutor_declined", onDeclined);
    return () => {
      socket.off("ask_received", onAsk);
      socket.off("tutor_answer", onAnswer);
      socket.off("tutor_declined", onDeclined);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, syncAsking]);

  // ---- Several places: link up, and now and then pick another place's answer ----
  const groupView = () => {
    const g = s.group;
    if (g) setGroup({ code: g.code, members: g.members, title: g.title });
  };

  // Links this room to the others with the same code. Failing is allowed: the class goes on alone.
  const joinGroup = useCallback(async () => {
    const tutor = Autoclass.tutorOf(lesson);
    if (!tutor || !lesson) return;
    const plan = Autoclass.groupPlan(groupCode, lessonId);
    // Already linked (the socket came back): go back to the same group.
    const codes = s.group ? [s.group.code] : plan.codes;
    if (!codes.length) return;
    let failure: any = null;
    for (const code of codes) {
      try {
        const res = await emit("join_group", { code, lessonId, lessonTitle: lesson.title || "", rate: tutor.groupRate });
        s.group = { code, members: res.members || 1, title: res.lessonTitle || lesson.title || "" };
        groupView();
        return;
      } catch (err: any) {
        failure = err;
        if (err?.code !== "lesson") break; // only "another lesson has this code" is worth trying the next code for
      }
    }
    s.group = null;
    setGroup({ error: String(failure?.message || "Could not link.") });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emit, lesson, lessonId, groupCode]);

  useEffect(() => {
    if (!lesson) return;
    void joinGroup();
    // After a reconnect the room hears host_session first, then this room goes back to its group.
    let again: ReturnType<typeof setTimeout> | null = null;
    const onConnect = () => {
      if (again) clearTimeout(again);
      again = setTimeout(() => void joinGroup(), 1500);
    };
    socket.on("connect", onConnect);
    return () => {
      socket.off("connect", onConnect);
      if (again) clearTimeout(again);
    };
  }, [lesson, socket, joinGroup]);

  useEffect(() => {
    const tutor = Autoclass.tutorOf(lesson);
    if (!tutor) return;
    const pull = async () => {
      const now = Date.now();
      const ok = Autoclass.wantPull({
        linked: !!s.group && s.started && !s.ended,
        busy: !!s.tutor,
        own: s.answers.length,
        picked: !!s.watchSlot,
        watched: s.watched,
        watchMax: tutor.watchMax,
        lastPull: s.lastPull,
        now,
      });
      if (!ok) return;
      s.lastPull = now;
      try {
        const res = await emit("group_pull");
        if (s.group && res.members) {
          s.group.members = res.members;
          groupView();
        }
        const answer = res.answer as Autoclass.GroupAnswer | null;
        if (!answer?.answer || s.seenAsks.has(answer.askId) || s.watchSlot) return;
        s.seenAsks.add(answer.askId);
        s.watchSlot = { item: Autoclass.foreignAnswer(answer), receivedAt: Date.now() };
      } catch (err) {
        console.warn("autoclass: could not pick another place's answer", err);
      }
    };
    const timer = setInterval(() => void pull(), Autoclass.GROUP_CHECK_EVERY_MS);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson, emit]);

  const runResult = useCallback(async () => {
    const pending = s.pendingResult;
    if (!pending || !lesson) return;
    s.pendingResult = null;
    const { cue, payload, watchLater } = pending;
    if (watchLater) void watch();
    const ask = Autoclass.askOf(cue);
    const speak = Autoclass.speakOf(cue);
    const spell = Autoclass.spellOf(cue);
    const warm = Autoclass.unmarked(cue);
    const run: Run = { aborted: false, wake: null };
    s.result = run;
    setStatus("result");
    setLive(null);
    const limit = setTimeout(() => {
      run.aborted = true;
      run.wake?.();
    }, speechLimit(RESULT_MAX_MS + (ask ? ASK_RESULT_EXTRA_MS : 0)));
    try {
      player.pause();
      const resultAt = (cue.result as Autoclass.CueResult).at;
      if (player.currentTime > resultAt) player.currentTime = resultAt;
      // A warm-up shows only the answers Tommy reads out by name; with none picked it just plays on.
      if (warm) {
        const h = s.highlights;
        if (h?.cue === cue) await Promise.race([h.ready, wait(run, HIGHLIGHTS_WAIT_MS)]);
        if (!h || h.cue !== cue || !h.picks?.length) {
          s.highlights = null;
          throw ABORT;
        }
      }
      const item = cue.exercise?.items?.[0] || {};
      // An open question, a speaking round and a race have three options of their own (the screen
      // names them): how each student did.
      const options: string[] = ask || speak || spell ? ["0", "1", "2"] : (item.options || []).map((o: any) => String(o?.text || ""));
      const correctIndex = Number(payload.correctIndex) || 0;
      const summary = Autoclass.summarize(payload.results, options.length, correctIndex);
      // Speaking has its own lines: nothing there may sound like a mistake.
      const banks = (speak ? lesson.speakAnalysis : lesson.analysis) || {};
      const lines = warm ? [] : Autoclass.plan(summary, banks, (cue.result as Autoclass.CueResult).wrong || {}, s.picker, { questionKey: (cue.result as Autoclass.CueResult).key }).lines;
      // Only the ones who got it right are named: nobody is named for a mistake or a silence. A race
      // names its top spellers, most words first, with how many each spelled.
      const names: string[] = warm
        ? []
        : spell
          ? Autoclass.topSpellers(payload.results || []).map((r) => `${r.name} · ${r.solved}`)
          : (payload.results || []).filter((r: any) => r?.correct && r.name).map((r: any) => String(r.name));
      const hardest = spell ? Autoclass.hardestWord(payload.results || [], payload.words || []) : null;
      const board = names.length > 0;
      if (board) askCheer(payload);
      setResult({
        kind: warm ? "warm" : ask ? "ask" : speak ? "speak" : spell ? "spell" : "mc",
        tag: warm ? `${ask?.open ? "💬" : "👋"} ${ask?.tag || ""}`.trim() : "",
        answer: ask && !warm ? String(ask.answer || "") : hardest ? `${hardest.emoji || ""} ${hardest.word}`.trim() : "",
        page: 1,
        question: ask ? ask.question : speak ? `“${speak.sentence}”` : spell ? spell.words.map((w) => `${w.emoji || ""} ${w.word}`.trim()).join("  ·  ") : String(item.title || ""),
        options,
        correctIndex,
        summary,
        names,
        caption: "",
        mood: "neutral",
      });
      await wait(run, 900);
      const sound = (situation: string) => Autoclass.resultSounds(situation).forEach((f) => playEffect(media(f.src), f.volume));
      if (!board) {
        sound(warm ? "warmup" : summary.situation);
        await wait(run, 1100);
        for (const line of lines) await sayLine(run, line, "happy");
        if (ask) await sayHighlights(run, cue, "happy");
        if (!lines.length && !warm) await wait(run, 5000);
      } else {
        // Page 1: how the class answered; the line about how it went waits for page 2.
        const cheer = lines.find((line) => line.kind === summary.situation);
        const first = lines.filter((line) => line !== cheer);
        for (const line of first) await sayLine(run, line, "happy");
        if (!first.length) await wait(run, 4000);
        await wait(run, 500);
        const mood = ["allRight", "singleRight", "mostRight"].includes(summary.situation) ? "excited" : "happy";
        setResult((prev) => (prev ? { ...prev, page: 2, caption: "", mood } : prev));
        sound(summary.situation);
        await wait(run, 1300);
        if (cheer) await sayLine(run, cheer, mood);
        const c = s.cheer;
        s.cheer = null;
        if (c) {
          await Promise.race([c.ready, wait(run, CHEER_WAIT_MS)]);
          if (c.data) await sayLine(run, { text: c.data.say, urls: c.data.audioContent ? [`data:audio/mpeg;base64,${c.data.audioContent}`] : [] }, mood);
        }
        if (ask) await sayHighlights(run, cue, mood);
        if (!cheer) await wait(run, 3500);
        await wait(run, 2200); // time to find your own name
      }
      await wait(run, 600);
    } catch (err) {
      if (err !== ABORT) console.warn("autoclass: results", err);
    }
    clearTimeout(limit);
    stopSpeech();
    s.result = null;
    setResult(null);
    if (!s.ended) {
      // A scene change: a waiting answer plays now, then the lesson goes on.
      if (answerWaiting()) void runTutor();
      else {
        setStatus("playing");
        player.play();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson, player, askCheer, sayLine, sayHighlights, media, watch, runTutor]);

  // ---- The video loop (watchForCue) ----
  // A student's question is answered between two scenes, never in the middle of one.
  useEffect(() => {
    if (!lesson) return;
    player.onSceneDone = () => {
      if (!s.started || s.ended || s.quiz || s.result || s.pendingResult || s.preview || s.tutor || !answerWaiting()) return false;
      void runTutor(); // pauses the player at once, so the lesson does not run on
      return !player.playing;
    };
    return () => {
      player.onSceneDone = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson, player, runTutor]);

  useEffect(() => {
    if (!lesson) return;
    const timer = setInterval(() => {
      if (!s.started || s.ended) return;
      const cue = lesson.cues[s.cueIndex];
      const step = Autoclass.classStep({
        time: player.currentTime,
        playing: player.playing,
        cue,
        busy: !!s.quiz || !!s.result || !!s.tutor,
        previewing: !!s.preview,
        resultAt: s.pendingResult ? (s.pendingResult.cue.result as Autoclass.CueResult).at : null,
      });
      if (step.kind === "preview") startPreview(step.cue);
      else if (step.kind === "dropResult") s.pendingResult = null;
      else if (step.kind === "result") void runResult();
      else if (step.kind === "pause") {
        player.pause();
        player.currentTime = step.cue.at;
        void runCue(step.cue);
      }
    }, TICK_MS);
    const end = () => {
      s.ended = true;
      setStatus("ended");
      setLive(null);
      void syncAsking(true);
      emit("end_room_exercise", { exerciseId: Autoclass.watchExercise(lesson).id, exerciseType: "video" }).catch(() => {});
    };
    // A question asked in the last scenes still gets its answer before the lesson ends. No new ones are taken, and
    // one that never comes back holds the end for FINISH_WAIT_MS at most.
    const finish = async () => {
      s.finishing = true;
      void syncAsking();
      const until = Date.now() + Autoclass.FINISH_WAIT_MS;
      while (!s.ended) {
        if (answerWaiting()) await runTutor();
        else if (s.tutor || (s.hands.size && Date.now() < until)) await new Promise((resolve) => setTimeout(resolve, 400));
        else return end();
      }
    };
    const sub = player.addListener("playToEnd", () => {
      if (!s.ended && s.started && !s.finishing) void finish();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson, player, startPreview, runResult, runCue, runTutor, syncAsking, emit]);

  const start = useCallback(async () => {
    if (!lesson || s.started) return;
    try {
      await emit("start_next_exercise", { exercise: Autoclass.watchExercise(lesson) });
    } catch (err: any) {
      setError(String(err?.message || err));
      return;
    }
    s.started = true;
    // A lesson left halfway goes on from the start of that scene.
    const time = firstScene.current ? firstScene.current * Autoclass.SCENE - 1 : 0;
    const cue = lesson.cues.findIndex((item) => item.at >= time);
    s.cueIndex = cue < 0 ? lesson.cues.length : cue;
    player.currentTime = time;
    player.play();
    setStatus("playing");
    void syncAsking();
  }, [lesson, emit, player, syncAsking]);

  // "Skip": an answer or a results page ends now; a question closes with what is in.
  const skip = useCallback(() => {
    if (s.tutor) {
      s.tutor.aborted = true;
      s.tutor.wake?.();
      stopSpeech();
      return;
    }
    if (s.result) {
      s.result.aborted = true;
      s.result.wake?.();
      return;
    }
    const run = s.quiz;
    if (run?.kind === "ask") finishAsk(run.cue, false);
    else if (run?.kind === "poll") finishPoll(run.cue);
    else if (run?.kind === "spell") finishSpell(run.cue, null);
    else if (run?.kind === "appliance") finishAppliance(run.cue);
    else if (run?.kind === "qa") finishQa(run.cue);
    else if (run?.kind === "lecture") finishLecture(run.cue);
    else if (run) {
      emit("end_room_exercise", { exerciseId: run.cue.exercise?.id, exerciseType: "mcquiz" }).catch(() => {});
      finishCue(null);
    }
  }, [emit, finishCue, finishAsk, finishPoll, finishSpell, finishAppliance, finishQa, finishLecture]);

  // Answering countdown sound effects: "go" chime when an answering timer opens, gentle tick-tock
  // each second, rising urgent beeps on 5..1, and a warm double-chime when time runs out.
  // Q&A time shows its clock but stays quiet: a minute of ticking would pull the eye from the questions.
  // Neither does it tick into the microphone of a player answering on this screen.
  const hushed = solo && (live?.phase === "ask" || live?.phase === "speak");
  const endsAt = live?.phase === "qa" ? null : (live?.endsAt ?? null);
  useEffect(() => {
    if (!endsAt) return;
    playGoChime();
    if (hushed) return;
    let lastLeft: number | null = null;
    const step = () => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      if (left !== lastLeft) {
        if (lastLeft !== null) playCountdownTick(left);
        lastLeft = left;
      }
    };
    step();
    const id = setInterval(step, 200);
    return () => clearInterval(id);
  }, [endsAt, hushed]);

  const togglePause = useCallback(() => {
    if (s.quiz || s.result || s.tutor || !s.started || s.ended) return;
    if (player.playing) player.pause();
    else player.play();
    setPaused(!player.playing);
  }, [player]);

  // Leaving the screen: the video and Tommy stop, the phones go back to waiting.
  const stop = useCallback(async () => {
    s.ended = true;
    if (s.tutor) {
      s.tutor.aborted = true;
      s.tutor.wake?.();
    }
    void syncAsking(true);
    if (s.result) {
      s.result.aborted = true;
      s.result.wake?.();
    }
    const run = s.quiz;
    if (run?.kind === "ask") {
      if (run.timer) clearInterval(run.timer);
      if (run.finishTimer) clearTimeout(run.finishTimer);
      if (run.capTimer) clearTimeout(run.capTimer);
      if (!run.closing) emit("close_openanswer_window").catch(() => {});
    } else if (run?.kind === "poll") {
      run.aborted = true;
      if (run.timer) clearInterval(run.timer);
      run.resolveSummary?.();
      run.wake?.();
      if (!run.closing && !run.hands) emit("end_poll").catch(() => {});
    } else if (run?.kind === "lecture") {
      if (run.timer) clearTimeout(run.timer);
    } else if (run?.kind === "spell") {
      if (run.timer) clearInterval(run.timer);
      if (run.allInTimer) clearTimeout(run.allInTimer);
      if (!run.closing) emit("end_spellrace").catch(() => {});
    } else if (run?.kind === "appliance") {
      if (run.timer) clearInterval(run.timer);
      if (run.allInTimer) clearTimeout(run.allInTimer);
      if (!run.closing) emit("end_appliance").catch(() => {});
    } else if (run?.kind === "qa") {
      if (run.timer) clearInterval(run.timer);
    }
    s.quiz = null;
    player.pause();
    stopSpeech();
    if (s.started) await emit("end_room_exercise", { exerciseId: Autoclass.watchExercise(lesson).id, exerciseType: "video" }).catch(() => {});
  }, [player, emit, lesson, syncAsking]);

  // The scene of the script that is on, from how the player counts them.
  const placeAt = useCallback((scene: number) => (scene < firstScene.current ? -1 : Autoclass.scriptScene(payload.current?.script?.scenes, scene, solo)), [solo]);

  return { cover: payload.current?.cover || "", placeAt, fromStart: () => !firstScene.current, lesson, error, status, prepare, reading, live, result, totals, tally, paused, poll, tutor: tutorCard, hands, group, retryGroup: joinGroup, lecture, chooseLecture, pickHands, finishWriting, start, skip, togglePause, stop };
}
