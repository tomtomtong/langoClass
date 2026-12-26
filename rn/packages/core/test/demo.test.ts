// The CMS preview's made-up class (src/demo): nothing reaches the network or the saved sign-in,
// every scene opens on the screen it names, and the four languages have the same samples.
import assert from "node:assert/strict";
import test from "node:test";
import { createHostApi, createRoomSocket, hostModeOf, initialPlayerState, playerReducer, type PlayerState } from "../src/index.ts";
import { DEMO_PIN, DEMO_SAMPLES, HOST_SCENES, STUDENT_SCENES, demoExerciseOf, demoLinkFrom, demoSections, hostScript, installDemoRoom, readDemoLink, studentScript } from "../src/demo/index.ts";

const page = (search: string, real: { calls: string[] } = { calls: [] }) => {
  const g: any = { location: { search, href: `https://class.lango.ai/join.html${search}` }, localStorage: { real: true }, sessionStorage: { real: true }, WebSocket: class {}, name: "" };
  g.top = g;
  g.fetch = async (url: string) => (real.calls.push(String(url)), new Response("asset"));
  return g;
};
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function openStudent(scene: string, ms: number) {
  const g = page(`?demo=${scene}&lang=yue`);
  installDemoRoom(readDemoLink(g)!, studentScript, g);
  const socket = createRoomSocket({ origin: "https://class.lango.ai", WebSocket: g.WebSocket, wakeSource: () => () => {} });
  let state: PlayerState = initialPlayerState();
  const events = ["session_started", "question_start", "question_results", "game_finished", "buzzin_round_started", "openanswer_round_started", "session_ended"];
  events.forEach((event) => socket.on(event, (data) => (state = playerReducer(state, { type: "event", event, data }))));
  socket.connect(DEMO_PIN);
  socket.emit("join_session", { displayName: "Ann" }, (ack: any) => (state = playerReducer(state, { type: "joined", ack })));
  await wait(ms);
  socket.destroy();
  return state;
}

test("a real page is never a preview", () => {
  assert.equal(readDemoLink(page("")), null);
  assert.equal(readDemoLink(page("?room=123456")), null);
  assert.equal(readDemoLink({}), null);
  // The name only counts inside a frame: a tab that once showed a preview is a real page again.
  const tab = page("");
  tab.name = "lango-demo:?demo=quiz";
  assert.equal(readDemoLink(tab), null);
});

test("a frame that lost ?demo from its address stays a preview", () => {
  const frame = page("?demo=quiz&lang=yue&look=elderly");
  frame.top = {};
  assert.deepEqual(readDemoLink(frame), { scene: "quiz", locale: "yue", elderly: true });
  frame.location.search = "";
  assert.deepEqual(readDemoLink(frame), { scene: "quiz", locale: "yue", elderly: true });
});

test("the preview keeps the browser's saved data and the server out of it", async () => {
  const real = { calls: [] as string[] };
  const g = page("?demo=waiting", real);
  installDemoRoom(readDemoLink(g)!, hostScript, g);
  assert.equal(JSON.parse(g.localStorage.getItem("lango_host_next_auth")).token, "preview");
  assert.equal(g.localStorage.getItem("lango_host_prefs"), null);
  assert.equal(g.sessionStorage.length, 0);
  const api = createHostApi({ origin: "https://class.lango.ai", auth: () => null, fetcher: g.fetch });
  const [classItem] = await api.classes();
  const [course] = await api.courses(classItem.id);
  assert.equal((await api.course(course.id)).sections.length, 3);
  assert.equal((await api.saveProgress(classItem.id, course.id, { completedExerciseIds: [12] })).completedExerciseIds.length, 2);
  assert.equal((await api.classProgress(classItem.id))[0].completedCount, 2);
  await assert.rejects(api.autoclassScript("x"));
  assert.deepEqual(real.calls, []);
  await g.fetch("/assets/a.png");
  assert.deepEqual(real.calls, ["/assets/a.png"]);
});

test("a browser that will not swap its storage gets no preview", () => {
  const g = page("?demo=waiting");
  Object.defineProperty(g, "localStorage", { get: () => ({ real: true }), set: () => {}, configurable: false });
  assert.throws(() => installDemoRoom(readDemoLink(g)!, hostScript, g));
});

test("each student scene opens on its screen", async () => {
  const names: Record<string, string> = { join: "waiting", waiting: "waiting", video: "watch", quiz: "question", result: "results", podium: "finished", buzz: "activity", turn: "activity", open: "activity", poll: "watch", spell: "watch", ended: "ended" };
  const states = await Promise.all(STUDENT_SCENES.map((scene) => openStudent(scene, 450)));
  STUDENT_SCENES.forEach((scene, index) => assert.equal(states[index].screen.name, names[scene], scene));
  assert.equal((states[STUDENT_SCENES.indexOf("result")].screen as any).mine.correct, true);
});

test("the host's scenes start an exercise the app can run", () => {
  for (const scene of HOST_SCENES) {
    const item = demoExerciseOf(scene, DEMO_SAMPLES.en);
    assert.equal(!!item, !["home", "waiting", "sections"].includes(scene), scene);
    if (item) assert.ok(hostModeOf(item.exercise), scene);
  }
});

test("the languages have the same samples", () => {
  const shape = (value: any): any => (Array.isArray(value) ? value.map(shape) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)])) : typeof value);
  for (const samples of Object.values(DEMO_SAMPLES)) {
    assert.deepEqual(shape(samples), shape(DEMO_SAMPLES.en));
    assert.ok(samples.names.includes(samples.me));
    assert.equal(demoSections(samples).length, 3);
  }
  assert.equal(demoLinkFrom("?demo=quiz&lang=fr")?.locale, "en");
});
