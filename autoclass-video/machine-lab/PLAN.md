# 日常機械研究所: course plan

Four Cantonese AutoClass lessons that take apart an everyday machine each: the claw machine, the vending machine,
the fridge and the microwave. They are for learners of every age (school kids to grandparents). Lessons are written by
`build-lessons.mjs` (run `node build-lessons.mjs`) into `autoclass-video/lessons/machine-lab-*.json`.

## Course brief

- **Goal**: in each lesson, learners can name three working parts of the machine and say what each does, in one
  Cantonese explanation in their own words.
- **Look**: Colorfigures, the hand-inked isometric style: flat three-band shading, a heavy ink outline, a flat blue
  cast shadow on warm paper, and a light boiling wobble. One body colour per machine: pink claw, cobalt vending
  machine, mint fridge, mustard microwave. Mist theme.
- **Music**: the course's own motif (`machine-lab-motif.mp3`) in the lobby and on story and teaching cards, and a
  lighter loop (`machine-lab-quiz.mp3`) under quizzes and polls. The play-along uses the shared `playful` mood.
  Warm-up, sharing and listening turns are silent.
- **Cues**: `enter` (a soft lab blip) opens each activity, `reveal` (a click and chime) answers, `done` (a little
  machine fanfare) at the end.
- **Voice**: playful and a little cheeky (調皮); grown-ups are never called 小朋友; sentences of at most 40 characters;
  quiz options read as "A，…。".

## Scene plan (the same in every lesson)

| # | Scene | What is seen | Tommy | Music |
|---|---|---|---|---|
| intro | Title | Title and machine emojis | full | lobby |
| 1 | Warm-up `ask` | Hello and name (no marks) | side | silent |
| 2 | Story `fact` | `ml-*` story card: the puzzle (the plush slips; only one can drops; a warm fridge back; cold rice in the middle) | bust | lobby |
| 3 | Teach, part 1 | 1–2 drawn teaching cards (`stage.scene`) | bust | lobby |
| 4 | Quiz | Part 1 check | side | lab-quiz |
| 5 | Play-along `appliance` | The 3D figure in see-through, the tour, then a step button per stage on the phones | off | playful |
| 6 | Q&A (60 s) | After part 1 | bust | lobby |
| 7 | Teach, part 2 | 1–2 drawn teaching cards | bust | lobby |
| 8 | Quiz | Part 2 check (lesson 4 adds a safety quiz after the poll) | side | lab-quiz |
| 9 | Poll with `explain` | A choice with a real lesson behind every option | bust | lab-quiz |
| 10 | Share (`ask open`) | A learner gives an answer in their own words | side | silent |
| 11 | Q&A (90 s) | End | bust | lobby |
| outro | Recap | Three rows: part → what it does; badge 機械研究員卡 第 N 張 | full | done cue |

No shot runs for more than two scenes in a row. The narration explains what each part does. Learners practise through models, quiz answers and optional discussion.

## Assets

| Asset | Use | Status |
|---|---|---|
| `public/figures/{claw,vending,fridge,microwave}.html` (sources in `figures/*.src.html`, built with `figures/build.py`) | Play-along 3D machines with see-through, labels and embed steps | ready |
| `public/autoclass-scenes/machines.js`: 4 story scenes and 12 teaching scenes (`ml-*`) | Story cards and teaching cards | ready |
| `audio/machine-lab-{motif,quiz,enter,reveal,done}.mp3` (from the earlier trial, original synthesized audio) | Music and cues | ready locally; not yet uploaded to `/uploads/autoclass/_media/` |

## Local preview

`node preview.mjs` (port 4189, or `PORT=`) plays the lessons with the Mac Cantonese voice, so no real TTS is used.
`/?lesson=<id>&from=<n>` starts a lesson at scene n; `/harness.html?fig=<name>&steps=a,b,c` runs a figure's steps.

## Cutaway storyboard

The four lessons open on a wide full-body welcome, then show a question and its animated demonstration. During the cutaway, wait for the narration cue before moving the camera. Keep the entire model in view while the question opens and when students take control. Leave Uncle Tommy off the cutaway, so students can see the mechanism.

| Lesson | Wide shot | Narrated close-ups in order | Return to wide shot |
| --- | --- | --- | --- |
| Claw machine | Whole transparent machine | Front–back and side–side motors, winch, claw solenoid, coin acceptor and prize sensor | Student actions move the claw and show the prize path |
| Vending machine | Whole cabinet and two visible shelves | Coin acceptor, coil and motor, drop sensor, compressor | Student actions show the product and change paths |
| Fridge | Whole cabinet with the refrigerant circuit | Compressor, condenser, capillary tube, evaporator | Student actions show the cooling loop from the full cabinet |
| Microwave | Whole transparent oven | Magnetron, transformer, cooling fan, door interlock | Student actions return to the cavity and turntable |

Match the active label to the current line. Use one short move at the start of the line, retain the distinction between components, and highlight the same labels without camera motion when reduced motion is enabled. Keep the existing score, timing, sound cues and student screens.
