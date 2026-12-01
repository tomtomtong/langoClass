// Plays the teacher for the non-MC exercises, against a local Worker with
// DEV_LOGIN=1 (see fake-host.mjs):
//   node scripts/fake-host-activities.mjs --origin http://localhost:8791 [--theme elderly]
// 1. A watch exercise with reactions, Ask Tommy, a poll, then a spelling race.
// 2. A Buzz In question: Tommy reads it, buzzing opens, the first one answers.
// 3. An "everyone answers" question with a 40 s window.
// Each step waits for --step-seconds (default 25) or for the students to act.
import { parseArgs } from "node:util";
import { createRoomSocket } from "../packages/core/src/roomSocket.ts";

const { values } = parseArgs({
  options: {
    origin: { type: "string", default: "http://localhost:8791" },
    theme: { type: "string", default: "" },
    locale: { type: "string", default: "en" },
    students: { type: "string", default: "1" },
    "step-seconds": { type: "string", default: "25" },
    only: { type: "string", default: "" },
  },
});
const origin = values.origin;
const step = (Number(values["step-seconds"]) || 25) * 1000;
const only = values.only ? values.only.split(",") : ["watch", "buzzin", "openanswer"];
const log = (...args) => console.log(new Date().toISOString().slice(11, 19), ...args);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const short = (value) => JSON.stringify(value).slice(0, 300);

async function api(path, body, token) {
  const res = await fetch(new URL(path, origin), {
    method: "POST",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${path} ${res.status} ${JSON.stringify(data)}`);
  return data;
}

const exercises = {
  watch: { id: "rn-test-watch", type: "video", title: "Watch and react", items: [] },
  buzzin: {
    id: "rn-test-buzz",
    type: "buzzin",
    title: "Buzz In test",
    items: [{ topic: "Name a fruit that is yellow.", correctAnswer: "banana" }],
  },
  openanswer: {
    id: "rn-test-open",
    type: "open_answer",
    title: "Everyone answers test",
    items: [{ topic: "What did you eat for breakfast?", correctAnswer: "Any food" }],
  },
};

const login = await api("/api/lango/login", { login: "lango-developer-alex", password: "lango123" });
const token = login.token;
const first = exercises[only[0]];
const started = await api("/api/session/start", { class: { id: 62, name: "5A", studentList: [] }, user: { id: 835 }, exercise: first, uiLocale: values.locale }, token);
const roomId = started.roomId;
log(`room ${roomId}  join: ${origin}/join-next/?room=${roomId}`);

const host = createRoomSocket({ origin, wakeSource: () => () => {} });
const emit = (event, data = {}) => new Promise((resolve) => host.emit(event, { roomId, ...data }, (res) => resolve(res)));

let participants = 0;
host.on("session_lobby_update", (data) => {
  if (data?.count !== participants) {
    participants = data.count;
    log(`students in room: ${participants}`);
  }
});
let lastBuzz = null;
let lastOpen = null;
for (const event of ["poll_state", "spell_state", "reaction", "ask_status", "tutor_state", "buzzin_update", "buzzin_join_closed", "buzzin_response_analyzed", "openanswer_update", "openanswer_closed", "openanswer_result"]) {
  host.on(event, (data) => {
    if (event.startsWith("buzzin")) lastBuzz = data;
    if (event.startsWith("openanswer")) lastOpen = data;
    log(`<- ${event}`, short(data));
  });
}

const hostData = { uiLocale: values.locale, ...(values.theme ? { theme: values.theme } : {}) };
const hosted = await emit("host_session", hostData);
// A new socket has no role: host again (wrangler dev restarts on file changes).
host.on("reconnect", () => host.emit("host_session", { roomId, ...hostData }, (res) => log("re-hosted", short(res))));
if (!hosted?.ok) throw new Error(`host_session ${JSON.stringify(hosted)}`);
await emit("select_session_exercise", { exercise: first });
log(`waiting for ${values.students} student(s)...`);
while (participants < Number(values.students)) await wait(500);
log("start class", short(await emit("start_session")));

async function until(test, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end && !test()) await wait(300);
}

let index = 0;
for (const name of only) {
  const exercise = exercises[name];
  if (index++ > 0) log("next exercise", name, short(await emit("start_next_exercise", { exercise })));
  await wait(2000);
  if (name === "watch") {
    log("reactions", short(await emit("set_reactions", { enabled: true })), short(await emit("set_emoji", { open: true })));
    log("tutor", short(await emit("set_tutor", { enabled: true, lesson: { title: "RN test" } })));
    await wait(step);
    let votes = 0;
    host.on("poll_state", (data) => (votes = Object.keys(data?.votes || {}).length || data?.total || votes));
    log("poll", short(await emit("start_poll", { question: "How are you today?", options: ["Very good", "OK", "A bit tired"] })));
    await wait(step);
    log("end poll", short(await emit("end_poll")));
    await wait(2000);
    log("spell", short(await emit("start_spellrace", { words: [{ word: "cat", emoji: "🐱" }, { word: "sun", emoji: "☀️" }], seconds: 40 })));
    await wait(42000);
    log("end spell", short(await emit("end_spellrace")));
    await wait(5000);
    await emit("set_tutor", { enabled: false });
  }
  if (name === "buzzin") {
    log("start buzz", short(await emit("start_buzzin_round")));
    await wait(4000);
    log("open buzz", short(await emit("open_buzzin_join")));
    await until(() => lastBuzz?.buzzes?.length, step);
    // The host page plays "X, your turn" once the room has it, then says Tommy has finished.
    await until(() => lastBuzz?.answerAnnouncement?.text, 10000);
    await wait(3000);
    log("announcement done", short(await emit("buzzin_announcement_done")));
    await until(() => (lastBuzz?.responses || []).some((r) => r.analysisStatus && r.analysisStatus !== "pending"), 120000);
    if (lastBuzz?.pendingRetryPlayerId) log("retry choice", short(await emit("buzzin_retry_choice", { accept: false })));
    await wait(8000);
  }
  if (name === "openanswer") {
    log("start open answer", short(await emit("start_openanswer_round")));
    await wait(4000);
    log("open window", short(await emit("open_openanswer_window")));
    await until(() => lastOpen?.phase === "closed" || lastOpen?.phase === "done", 60000);
    await wait(15000);
  }
  log("wrap up", short(await emit("end_room_exercise", { exercise })));
  await wait(5000);
}
log("end class", short(await api("/api/session/end", { roomId }, token).catch((e) => e.message)));
await wait(1000);
host.destroy();
process.exit(0);
