// Plays the teacher against a local Worker started with DEV_LOGIN=1, so the
// join screens can be tried end to end without the host page:
//   node scripts/fake-host.mjs --origin http://localhost:8791 [--theme elderly] [--fast] [--students 1]
// Opens a room, waits for the students, runs a 3-question MC quiz, then
// wraps the exercise up and ends the class. Local development only: the dev
// account exists only when the Worker runs with DEV_LOGIN=1.
import { parseArgs } from "node:util";
import { createRoomSocket } from "../packages/core/src/roomSocket.ts";

const { values } = parseArgs({
  options: {
    origin: { type: "string", default: "http://localhost:8791" },
    theme: { type: "string", default: "" },
    locale: { type: "string", default: "en" },
    fast: { type: "boolean", default: false },
    students: { type: "string", default: "1" },
    "time-limit": { type: "string", default: "20" },
    "hold-results": { type: "string", default: "5" },
  },
});
const origin = values.origin;
const wantStudents = Number(values.students) || 1;
const log = (...args) => console.log(new Date().toISOString().slice(11, 19), ...args);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

// Dev account from worker/dev-account.js (DEV_LOGIN=1 only).
const login = await api("/api/lango/login", { login: "lango-developer-alex", password: "lango123" });
const token = login.token;
const exercise = { id: "rn-test-mc", type: values.fast ? "fast_mc_quiz" : "mc_quiz", title: "RN join test", items: [] };
const started = await api(
  "/api/session/start",
  { class: { id: 62, name: "5A", studentList: [] }, user: { id: 835 }, exercise, uiLocale: values.locale },
  token
);
const roomId = started.roomId;
log(`room ${roomId}  join: ${origin}/join-next/?room=${roomId}`);

const host = createRoomSocket({ origin, wakeSource: () => () => {} });
const emit = (event, data = {}) =>
  new Promise((resolve) => host.emit(event, { roomId, ...data }, (res) => resolve(res)));

let participants = 0;
host.on("session_lobby_update", (data) => {
  if (data?.count !== participants) {
    participants = data.count;
    log(`students in room: ${participants}`, (data.participants || []).map((p) => p.displayName).join(", "));
  }
});
for (const event of ["question_preview", "question_speaking", "question_start", "question_results", "question_between", "game_finished", "game_answer_count"]) {
  host.on(event, (data) => log(`<- ${event}`, event === "question_results" ? JSON.stringify(data.results) : ""));
}

const hosted = await emit("host_session", { uiLocale: values.locale, ...(values.theme ? { theme: values.theme } : {}) });
if (!hosted?.ok) throw new Error(`host_session ${JSON.stringify(hosted)}`);
await emit("select_session_exercise", { exercise });
log(`waiting for ${wantStudents} student(s)...`);
while (participants < wantStudents) await wait(500);

const quiz = {
  title: "RN join test",
  fastMode: values.fast,
  questions: [
    { text: "Which one is a fruit?", options: ["Apple", "Chair", "Shoe", "Cloud"], correctIndex: 0, timeLimit: Number(values["time-limit"]) },
    { text: "1 + 1 = ?", options: ["1", "2", "3"], correctIndex: 1, timeLimit: Number(values["time-limit"]) },
    { text: "Which colour is the sky on a clear day?", options: ["Green", "Red", "Blue", "Black"], correctIndex: 2, timeLimit: Number(values["time-limit"]) },
  ],
};
log("start class", JSON.stringify(await emit("start_session")));
await wait(1500);
log("create quiz", JSON.stringify(await emit("create_room_game", { quiz })));
await wait(3000);
log("start quiz", JSON.stringify(await emit("start_room_game")));

// The host page plays Tommy reading the question, then says it is done.
host.on("question_speaking", async (data) => {
  await wait(4000);
  host.emit("question_tts_done", { roomId, questionIndex: data.questionIndex });
});

let finished = false;
host.on("game_finished", () => {
  finished = true;
});
host.on("question_results", async () => {
  await wait(Number(values["hold-results"]) * 1000);
  if (!finished) host.emit("next_question", { roomId });
});
while (!finished) await wait(500);
await wait(6000);
log("wrap up", JSON.stringify(await emit("end_room_exercise", { exercise })));
await wait(6000);
log("end class", JSON.stringify(await api("/api/session/end", { roomId }, token).catch((e) => e.message)));
await wait(1000);
host.destroy();
process.exit(0);
