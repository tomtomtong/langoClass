import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { Autoclass } from "../src/index.ts";
// The site saves a lesson through this check, which fills in the default poll lines.
// @ts-expect-error plain JS module, no types
import { validateLessonScript } from "../../../../lib/autoclass-script.mjs";

const dir = new URL("../../../../autoclass-video/lessons/", import.meta.url);
const lessons = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")))
  .map((raw) => validateLessonScript(raw).script ?? raw);

for (const script of lessons) {
  test(`liveLesson plays ${script.id} from its script`, () => {
    const live = Autoclass.liveLesson({ id: script.id, script, voices: {} });
    const { lesson, beats, lines } = live;
    assert.equal(lesson.liveMode, true);
    assert.ok(lesson.cues.length > 0, "has cues");
    // Beats run forward and the lesson ends once.
    for (let i = 1; i < beats.length; i++) assert.ok(beats[i].t >= beats[i - 1].t, `beat ${i} in order`);
    assert.equal(beats.filter((b) => b.end).length, 1);
    assert.ok(beats[beats.length - 1].end, "ends last");
    // Every question stops the lesson at its cue, and the results come after it.
    for (const cue of lesson.cues) {
      assert.ok(beats.some((b) => b.stop && b.t === cue.at), `stop at ${cue.at}`);
      if (cue.resumeAt != null) assert.ok(cue.resumeAt >= cue.at);
      if (cue.result) assert.ok(cue.result.at > cue.at);
      const poll = cue.poll as any;
      if (poll?.explain?.length) {
        assert.ok(poll.tieLine, "tie line");
        for (const part of poll.explain) {
          assert.ok(part.at > cue.at && part.end > part.at && part.end <= (cue.resumeAt ?? Infinity));
          assert.ok(part.winLine, "win line");
        }
      }
    }
    // Every said line is in the prefetch list.
    for (const beat of beats) if (beat.say) assert.ok(lines.includes(beat.say));
  });
}

test("liveLesson uses cached voices", () => {
  const script = lessons[0];
  const first = Autoclass.liveLesson({ id: script.id, script, voices: {} }).lines[0];
  const live = Autoclass.liveLesson({ id: script.id, script, voices: { [first]: { url: "/v/1.mp3", cached: true } } });
  assert.equal(live.lines[0], first);
});
