// A deleted course's id is used again, so its class progress must not reach the next course.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { handleStoreApi } from "./d1-api.js";
import { api, developerToken, getDoc, memoryD1, memoryR2, putDoc } from "./test-env.js";

const AdmZip = createRequire(import.meta.url)("adm-zip");

const course = (id, teacherId = 835) => ({ id, teacherId, name: `Course ${id}`, sections: [] });
const progress = (courseId, classId = "2A", teacherId = 835) => ({
  teacherId,
  classId,
  courseId,
  completedExerciseIds: [1],
  visitedSectionIds: [1],
  lastSectionId: 1,
  lastExerciseId: 1,
});
const left = async (env) =>
  (await getDoc(env, "host-progress")).records.map((record) => [record.teacherId, record.classId, record.courseId]);

async function setup(courses, records) {
  const env = { DB: memoryD1(), UPLOADS: memoryR2(), ORIGIN: "" };
  await putDoc(env, "teacher-courses", { courses });
  await putDoc(env, "host-progress", { records });
  const token = await developerToken(handleStoreApi, env);
  return { env, call: api(handleStoreApi, env, token) };
}

function backup() {
  const zip = new AdmZip();
  zip.addFile("course.json", Buffer.from(JSON.stringify({ name: "Imported", sections: [] })));
  const form = new FormData();
  form.append("file", new Blob([zip.toBuffer()]), "x.zip");
  return form;
}

test("deleting a course clears its progress in every class and nothing else", async () => {
  const { env, call } = await setup(
    [course(-1), course(-2)],
    [progress(-2, "2A"), progress(-2, "2B"), progress(-1), progress(-2, "2A", 900)]
  );
  assert.equal((await call("/api/cms/courses/-2", { method: "DELETE" })).status, 200);
  assert.deepEqual(await left(env), [[835, "2A", -1], [900, "2A", -2]]);
});

test("a delete that finds no course keeps the progress", async () => {
  const { env, call } = await setup([course(-2, 900)], [progress(-2)]);
  assert.equal((await call("/api/cms/courses/-2", { method: "DELETE" })).status, 404);
  assert.deepEqual(await left(env), [[835, "2A", -2]]);
});

test("a new course that gets a deleted course's id starts from zero", async () => {
  const { env, call } = await setup([course(-1)], [progress(-1), progress(-2)]);
  const made = await (await call("/api/cms/courses", { method: "POST", json: { name: "New" } })).json();
  assert.equal(made.course.id, -2);
  const read = await (await call("/api/host/progress?classId=2A&courseId=-2")).json();
  assert.deepEqual(read.progress.completedExerciseIds, []);
  assert.deepEqual(read.progress.visitedSectionIds, []);
  assert.deepEqual(await left(env), [[835, "2A", -1]]);
});

test("an imported course starts from zero and leaves the other courses' progress", async () => {
  const { env, call } = await setup([course(-1)], [progress(-1), progress(-2)]);
  const response = await call("/api/cms/courses/import-one", { method: "POST", body: backup() });
  const body = await response.json();
  assert.equal(response.status, 200, JSON.stringify(body));
  assert.equal(body.courses[0].id, -2);
  assert.deepEqual(await left(env), [[835, "2A", -1]]);
});

test("import-all clears the progress of the courses it replaces", async () => {
  const { env, call } = await setup(
    [course(-1), course(-2), course(-3, 900)],
    [progress(-1), progress(-2), progress(-3, "2A", 900)]
  );
  const response = await call("/api/cms/courses/import-all", { method: "POST", body: backup() });
  assert.equal(response.status, 200, JSON.stringify(await response.json()));
  assert.deepEqual(await left(env), [[900, "2A", -3]]);
});

test("a course copied from Community starts from zero", async () => {
  const { env, call } = await setup([course(-1)], [progress(-1), progress(-2)]);
  await putDoc(env, "community-courses", {
    listings: [{ id: 1, sourceCourseId: -9, publishedByTeacherId: 900, name: "Shared", status: "public", sections: [], reports: [] }],
  });
  const response = await call("/api/cms/community/courses/1/copy", { method: "POST", json: {} });
  const body = await response.json();
  assert.equal(response.status, 200, JSON.stringify(body));
  assert.equal(body.course.id, -2);
  assert.deepEqual(await left(env), [[835, "2A", -1]]);
});
