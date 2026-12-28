import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const lobby = createRequire(import.meta.url)("../public/autoclass-lobby.js");

test("the preview shows the cover, the warm-up question and the parts, never an answer", () => {
  const script = {
    intro: { title: ["Where do", "animals", "live?"], sub: "Guess!", emojis: ["🐦", "scene:x", "/uploads/a.png"] },
    scenes: [
      { kind: "ask", warmup: true, q: "Do you like birds?", emoji: "🐦", answer: "SECRET" },
      { kind: "quiz", q: "Where?", options: ["SECRET"], image: "/uploads/secret.png" },
      { kind: "teach", title: ["Homes", "<zh>家</zh>"], pairs: [{ emoji: "🐝" }, { image: "/uploads/hive.webp" }] },
      { kind: "ask", q: "SECRET", answer: "SECRET" },
    ],
  };
  const clips = lobby.previewClips({ script, title: "Animal Homes" });
  assert.deepEqual(clips[0], { url: "/uploads/a.png", title: "Animal Homes", sub: "Guess!", emojis: ["🐦"] });
  assert.deepEqual(clips.slice(1).map((clip) => [clip.url, clip.title]), [["", "Do you like birds?"], ["/uploads/hive.webp", "Homes家"]]);
  assert.ok(!/secret/i.test(JSON.stringify(clips)));
  const lettered = lobby.previewClips({ script, title: "Animal Homes", cover: "/assets/autoclass/covers/animal-homes.webp" });
  assert.equal(lettered[0].title, "", "a made cover already has the name on it");
  assert.equal(lobby.previewClips({ title: "Old video lesson" })[0].title, "Old video lesson");
});

test("the class list puts who is in first, then guests, then the rest", () => {
  const students = [{ id: 1, fullName: "陳大文" }, { id: 2, studentCode: "S2", fullName: "Mia Lee" }, { id: 3, firstName: "Ben", lastName: "Ho" }];
  const rows = lobby.lobbyRows(students, [{ id: "g1", name: "訪客" }, { id: "S2", name: "Mia" }, { id: "x", name: "ben  HO" }]);
  assert.deepEqual(rows.map((row) => [row.name, row.joined]), [["Mia", true], ["ben  HO", true], ["訪客", true], ["陳大文", false]]);
  assert.equal(lobby.lobbyRows(undefined, [{ id: "a", name: "A" }]).length, 1);
  assert.deepEqual(["陳大文", "Mia Lee", "Ben 12", ""].map(lobby.initials), ["大文", "ML", "12", "?"]);
});

test("the page loads the waiting room's files, the script before the page's own", () => {
  const html = readFileSync(new URL("../public/autoclass.html", import.meta.url), "utf8");
  assert.match(html, /autoclass-lobby\.css/);
  assert.ok(html.indexOf("/autoclass-lobby.js") > 0 && html.indexOf("/autoclass-lobby.js") < html.indexOf("/autoclass.js?"));
});
