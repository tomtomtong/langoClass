// Fills one of the dev account's empty courses with three sections, so the
// host app's course and section screens have something to show. Local
// development only (a Worker started with DEV_LOGIN=1):
//   node scripts/seed-host-course.mjs --origin http://localhost:8791
import { parseArgs } from "node:util";

const { values } = parseArgs({ options: { origin: { type: "string", default: "http://localhost:8791" } } });
const origin = values.origin;

async function api(path, { method = "GET", body, token } = {}) {
  const res = await fetch(new URL(path, origin), {
    method,
    headers: {
      accept: "application/json",
      ...(body ? { "content-type": "application/json" } : {}),
      ...(token ? { authorization: `Bearer ${token}`, "x-teacher-id": "835" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} ${res.status} ${JSON.stringify(data)}`);
  return data;
}

const item = (question, options, correct, timeLimit = 20) => ({ title: question, timeLimit, options: options.map((text, i) => ({ text, isCorrect: i === correct })) });
const mc = (title, question, options, correct) => ({ type: "mc_quiz", title, items: [item(question, options, correct)] });

const { token } = await api("/api/lango/login", { method: "POST", body: { login: "lango-developer-alex", password: "lango123" } });
const { courses } = await api("/api/cms/courses?classId=62", { token });
const course = courses.find((c) => c.name === "RN host test") || courses.find((c) => !c.sectionCount);
if (!course) throw new Error("No empty course to fill; create one in the CMS first.");
await api(`/api/cms/courses/${course.id}`, {
  method: "PUT",
  token,
  body: { name: "RN host test", description: "Three sections for the host app.", classIds: [62], langCode: "en" },
});
await api(`/api/cms/courses/${course.id}/sections`, {
  method: "PUT",
  token,
  body: {
    sections: [
      {
        title: "Fruit",
        exercises: [
          {
            type: "mc_quiz",
            title: "Fruit quiz",
            items: [item("Which one is a fruit?", ["Apple", "Chair", "Shoe", "Cloud"], 0), item("Which fruit is yellow?", ["Banana", "Grape", "Cherry"], 0)],
          },
          {
            type: "fast_mc_quiz",
            title: "Quick fruit",
            items: [item("Lemons taste…", ["Sour", "Sweet"], 0, 10), item("Apples grow on…", ["Trees", "Rocks"], 0, 10)],
          },
          {
            type: "buzz_in",
            title: "Name a fruit",
            items: [
              { topic: "Name a fruit that is yellow.", correctAnswer: "Banana or lemon" },
              { topic: "Name a red fruit.", correctAnswer: "Apple, cherry or strawberry" },
            ],
          },
          {
            type: "open_answer",
            title: "Fruit you like",
            items: [
              { question: "Which fruit do you like best?", correctAnswer: "Any fruit, said in a full sentence" },
              { question: "When do you eat fruit?", timeLimit: 20 },
            ],
          },
          { type: "video", title: "Fruit video", items: [{ videoUrl: "/demo-media/video-2026-10-14.mp4" }] },
        ],
      },
      { title: "Numbers", exercises: [mc("Adding", "1 + 1 = ?", ["1", "2", "3"], 1)] },
      { title: "Colours", exercises: [{ type: "open_answer", title: "Your favourite colour", items: [{ question: "What is your favourite colour?" }] }] },
    ],
  },
});
console.log(`course ${course.id} "RN host test" has 3 sections`);
