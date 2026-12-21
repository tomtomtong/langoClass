// A poll: one question with no right answer, asked in the middle of a lesson. It gives no
// points and never reaches a leaderboard. It is not a game; it lives on the session.
//
//   start_poll { id, question, options }   host only; options are 2 to 4 strings.
//                                          Told to everyone as "poll_state".
//   send_poll_vote { id, index }           student; one vote each, and it stays.
//   end_poll { lesson? }                   host only; told to everyone as "poll_state" { open: false }.
//                                          When `lesson` is given and at least one student voted,
//                                          queues a "poll-summary" job so Uncle Tommy speaks out the
//                                          result and elaborates before the lesson resumes.
//
// After every vote the host gets "poll_votes" with a count for each option. Nobody is told
// who chose what.
import { audioRef, clip, done, dropRomanisation, isHost, isStudent, languageOf, NO_ROMANISATION } from "./room-core.js";

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 4;
const SAY_MAX = 360;

export function startPoll(state, data, ctx) {
  if (!isHost(ctx)) return done(state, { ack: { ok: false, error: "Only the host can start a poll." } });
  const question = clip(data.question, 200);
  const options = (Array.isArray(data.options) ? data.options : [])
    .map((option) => clip(option, 60))
    .filter(Boolean)
    .slice(0, MAX_OPTIONS);
  if (!question || options.length < MIN_OPTIONS) {
    return done(state, { ack: { ok: false, error: "A poll needs a question and at least two options." } });
  }
  state.session.poll = { id: clip(data.id, 64) || `poll-${ctx.now}`, question, options, votes: {} };
  return done(state, {
    ack: { ok: true, id: state.session.poll.id },
    broadcasts: [pollStateEvent(state.session.poll), pollVotesEvent(state.session.poll)],
  });
}

export function sendPollVote(state, data, ctx) {
  const poll = state.session.poll;
  if (!poll || (data.id && data.id !== poll.id)) return done(null, { ack: { ok: false, error: "This poll has closed." } });
  if (!isStudent(ctx)) return done(null, { ack: { ok: false, error: "Join the class first." } });
  if (ctx.playerId in poll.votes) return done(null, { ack: { ok: true, index: poll.votes[ctx.playerId] } });
  const index = Number(data.index);
  if (!Number.isInteger(index) || index < 0 || index >= poll.options.length) {
    return done(null, { ack: { ok: false, error: "Pick one of the options." } });
  }
  poll.votes[ctx.playerId] = index;
  return done(state, { ack: { ok: true, index }, broadcasts: [pollVotesEvent(poll)] });
}

export function endPoll(state, data, ctx) {
  if (!isHost(ctx)) return done(state, { ack: { ok: false, error: "Only the host can end a poll." } });
  const poll = state.session.poll;
  if (!poll) return done(null, { ack: { ok: true } });
  const summary = tally(poll);
  const lesson = data?.lesson && typeof data.lesson === "object" ? data.lesson : null;
  const wantSummary = Boolean(lesson && summary.voters > 0 && ctx.caps?.text);
  const broadcasts = closePoll(state);
  if (!wantSummary) {
    return done(state, { ack: { ok: true, ...summary }, broadcasts });
  }
  return done(state, {
    ack: { ok: true, ...summary, summaryPending: true },
    broadcasts,
    jobs: [{
      kind: "poll-summary",
      pollId: poll.id,
      question: poll.question,
      options: poll.options,
      counts: summary.counts,
      voters: summary.voters,
      lesson: {
        ...(lesson.id ? { id: clip(lesson.id, 60) } : {}),
        title: clip(lesson.title, 120),
        outline: clip(lesson.outline, 1200),
        audience: clip(lesson.audience, 200),
      },
      language: languageOf(lesson.language) || "en",
    }],
  });
}

export function applyPollSummaryJob(state, job, outcome) {
  const say = outcome?.ok && outcome.say ? outcome.say : "";
  return done(state, {
    broadcasts: [{
      event: "poll_summary",
      hostOnly: true,
      data: {
        id: job.pollId,
        say,
        audioContent: outcome?.audioId ? audioRef(outcome.audioId) : null,
      },
    }],
  });
}

export function pollSummaryPrompt(job) {
  const reply = job.language === "yue"
    ? `Cantonese, in Traditional Chinese characters, the way people speak in Hong Kong. ${NO_ROMANISATION}`
    : job.language === "zh"
      ? `natural spoken Mandarin in Simplified Chinese characters ONLY (普通话口语、简体中文) — NEVER switch into Cantonese words or particles (such as 係、嘅、話、唔、咗、啲、咁、咩). ${NO_ROMANISATION}`
      : "clear, natural English";
  const audience = job.lesson?.audience || "a class";
  const rows = (job.options || []).map((option, i) => {
    const count = Number(job.counts?.[i]) || 0;
    const pct = job.voters ? Math.round((count / job.voters) * 100) : 0;
    return { option: cleanLabel(option), votes: count, percent: pct };
  });
  return [
    `You are Uncle Tommy — a playful, witty, slightly cheeky, charismatic teacher who knows how to keep a room smiling and hooked. The class: ${audience}.`,
    "Bring lively energy, light-hearted humor, and a fun spark so people stay glued to the screen. If they are grown-ups, talk to them as sharp, fun grown-ups with respect: never call them children or little ones (小朋友), and never blame or mock anyone.",
    `Lesson: "${job.lesson?.title || "today's lesson"}".`,
    job.lesson?.outline ? `Lesson context: ${job.lesson.outline}` : "",
    `You just ran a class poll (no right or wrong answer) asking: ${JSON.stringify(String(job.question || ""))}`,
    `Results (${job.voters} total vote${job.voters === 1 ? "" : "s"}): ${JSON.stringify(rows)}`,
    "",
    "Write what you say out loud right after the poll closes:",
    "1. Clearly speak out the poll result with playful energy — name the top-voted option (or playfully call out a close tie / split) and give a quick cheeky nod to the other choices if votes are spread.",
    "2. Elaborate in 1 to 2 punchy, insightful sentences with a light witty twist, connecting why the class's choice matters to this lesson.",
    'Reply with ONE JSON object and nothing else: {"say": "..."}',
    `- Keep it to 2 or 3 natural spoken sentences (about 35 to 60 words in English, or 60 to 110 characters in Chinese). No emojis, no markdown, no bullet points, no stage directions. Write in ${reply}.`,
  ].filter(Boolean).join("\n");
}

export function parsePollSummary(text, job) {
  const found = String(text || "").match(/\{[\s\S]*\}/);
  if (found) {
    try {
      const data = JSON.parse(found[0]);
      const say = cleanSpoken(data?.say, SAY_MAX);
      if (say) return say;
    } catch {
      /* fall back below */
    }
  }
  return fallbackPollSummary(job);
}

export function fallbackPollSummary(job) {
  const options = Array.isArray(job?.options) ? job.options.map(cleanLabel) : [];
  const counts = Array.isArray(job?.counts) ? job.counts.map((n) => Number(n) || 0) : [];
  const max = Math.max(0, ...counts);
  if (!options.length || !max) return "";
  const winners = options.filter((_, i) => counts[i] === max);
  if (job?.language === "yue") {
    if (winners.length === 1) return `結果出爐喇！今次「${winners[0]}」跑出做大贏家，大家眼光都幾一致喎！我哋即刻睇下佢同今日主題點樣扣埋一齊！`;
    return `嘩，鬥得咁激烈，「${winners.join("」同「")}」打成平手！睇嚟大家各有心水，我哋即刻繼續揭曉！`;
  }
  if (job?.language === "zh") {
    if (winners.length === 1) return `结果出炉啦！这次“${winners[0]}”成功突围，大家眼光很默契嘛！我们马上看看它和今天主题怎么连在一起！`;
    return `哇，竞争真激烈，“${winners.join("”和“")}”打成平手！看来大家各有想法，我们继续往下看！`;
  }
  if (winners.length === 1) {
    return `Ooh, look at that — ${winners[0]} takes the crown! Clearly this room knows where the action is, so let's see how it ties right into what's next!`;
  }
  return `Whoa, a photo finish between ${winners.join(" and ")}! I love a room with strong opinions — let's dive right in and see how both fit together.`;
}

function cleanLabel(value) {
  return String(value || "").replace(/\p{Extended_Pictographic}/gu, "").replace(/\s+/g, " ").trim();
}

function cleanSpoken(value, max) {
  return clip(
    dropRomanisation(String(value || ""))
      .replace(/[*_#`>~]+/g, "")
      .replace(/\p{Extended_Pictographic}/gu, "")
      .replace(/\s+/g, " ")
      .trim(),
    max
  );
}

// Closes the open poll, if there is one, and returns what to tell the room. Starting the
// next exercise calls this too, so a poll can never sit on top of a question.
export function closePoll(state) {
  const poll = state.session.poll;
  if (!poll) return [];
  delete state.session.poll;
  // Each voter hears what they chose and how the class voted (counts only, never who chose what),
  // for their own class report (useClassReport).
  const { counts } = tally(poll);
  const mine = Object.entries(poll.votes || {}).map(([playerId, index]) => ({
    event: "poll_mine",
    toPlayer: playerId,
    data: { id: poll.id, question: poll.question, options: poll.options, index, counts },
  }));
  return [{ event: "poll_state", data: { id: poll.id, open: false } }, ...mine];
}

// What a student who joins (or reloads) during a poll needs to show it.
export function pollForStudent(state, playerId) {
  const poll = state.session.poll;
  if (!poll) return null;
  return { ...pollStateEvent(poll).data, myVote: poll.votes[playerId] ?? null };
}

function pollStateEvent(poll) {
  return { event: "poll_state", data: { id: poll.id, question: poll.question, options: poll.options, open: true } };
}

function pollVotesEvent(poll) {
  return { event: "poll_votes", hostOnly: true, data: tally(poll) };
}

function tally(poll) {
  const counts = poll.options.map(() => 0);
  for (const index of Object.values(poll.votes)) counts[index] += 1;
  return { id: poll.id, counts, voters: Object.keys(poll.votes).length };
}
