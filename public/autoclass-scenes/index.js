// The hand-drawn animated scenes of the story ("fact") cards and the Animal Homes teaching cards, for the
// live player (public/autoclass-scene-frame.html). elephant-jump.js, octopus-hearts.js, seahorse-dad.js and
// animal-homes.js are byte-for-byte copies of video-container/autoclass/scenes/*.mjs (the rendered video
// still uses those); worker/autoclass-scenes.test.js fails when they drift apart.
import { elephantJump } from "./elephant-jump.js";
import { octopusHearts } from "./octopus-hearts.js";
import { seahorseDad } from "./seahorse-dad.js";
import { HOME_SCENES, ICON_SCENES } from "./animal-homes.js";
// christmas.js is drawn for the live player only (lessons no longer render), so it has no video copy.
import { XMAS_SCENES } from "./christmas.js";
// science.js (the science trivia facts) is drawn for the live player only too.
import { SCIENCE_SCENES } from "./science.js";
import { KIDS_TRIVIA_SCENES } from "./kids-trivia.js";
// money.js (the pocket-money lesson) is live-player only too.
import { MONEY_SCENES } from "./money.js";
// extras.js (a butterfly, and the confetti put over a quiz when the answer shows) is live-player only too.
import { MACHINE_SCENES } from "./machines.js";
import { LAB_1_SCENES } from "./lab-1.js";
import { LAB_2_SCENES } from "./lab-2.js";
import { LAB_3_SCENES } from "./lab-3.js";
import { LAB_4_SCENES } from "./lab-4.js";
import { WASH_SCENES } from "./wash.js";
// xmas-story.js: the Christmas lessons as one animated story in four languages (shared drawings in xmas-props.js).
import { XM_SCENES } from "./xmas-story.js";
// jp-2.js, jp-4.js and jp-5.js: 廣東話學日文 lessons 2, 4 and 5 as animated stories (shared drawings in japan-props.js).
import { JP_2_SCENES } from "./jp-2.js";
import { JP_4_SCENES } from "./jp-4.js";
import { JP_5_SCENES } from "./jp-5.js";
import { EXTRA_SCENES, FX_SCENES } from "./extras.js";
// ai-scam.js (the AI scam storytelling course) is live-player only too.
import { SCI_1_SCENES } from "./sci-1.js";
import { SCI_2_SCENES } from "./sci-2.js";
import { SCI_3_SCENES } from "./sci-3.js";
import { SCI_4_SCENES } from "./sci-4.js";
import { SCI_5_SCENES } from "./sci-5.js";
import { AI_SCAM_SCENES } from "./ai-scam.js";
// ai-scam-1.js: lesson 1 of that course as an animated story with the children talking.
import { AI_SCAM_1_SCENES } from "./ai-scam-1.js";
// ai-scam-2.js to ai-scam-5.js: lessons 2 to 5 in the same way (shared drawings in ai-scam-props.js).
import { AI_SCAM_2_SCENES } from "./ai-scam-2.js";
import { AI_SCAM_3_SCENES } from "./ai-scam-3.js";
import { AI_SCAM_4_SCENES } from "./ai-scam-4.js";
import { AI_SCAM_5_SCENES } from "./ai-scam-5.js";
// hanzi-story.js (the Chinese-writing storytelling lesson) uses the same Book A kit; live-player only too.
import { HANZI_STORY_SCENES } from "./hanzi-story.js";
// gita-story.js (Little Gita, Episode 1) uses the same kit with its own cast and posters; live-player only too.
import { GITA_STORY_SCENES } from "./gita-story.js";
// hanzi-p1.js (the primary Chinese character course, P1 first unit) draws its cards with hanzi-kai.js; live-player only too.
import { HANZI_P1_SCENES } from "./hanzi-p1.js";
import { HANZI_P1_2_SCENES } from "./hanzi-p1-2.js";
import { HANZI_P1_3_SCENES } from "./hanzi-p1-3.js";
import { HANZI_P1_4_SCENES } from "./hanzi-p1-4.js";
import { HANZI_P1_5_SCENES } from "./hanzi-p1-5.js";
// run-trivia-1.js (running trivia, lesson 1) has children who really run (runner.js); live-player only too.
import { RUN_TRIVIA_1_SCENES } from "./run-trivia-1.js";
import { RUN_TRIVIA_2_SCENES } from "./run-trivia-2.js";
import { RUN_TRIVIA_3_SCENES } from "./run-trivia-3.js";
import { RUN_TRIVIA_4_SCENES } from "./run-trivia-4.js";
import { RUN_TRIVIA_5_SCENES } from "./run-trivia-5.js";
// workplace-story.js (the lessons for adult learners, Lango IELTS) has its own grown-up cast; live-player only too.
import { WORKPLACE_STORY_SCENES } from "./workplace-story.js";

export const SCENES = { "elephant-jump": elephantJump, "octopus-hearts": octopusHearts, "seahorse-dad": seahorseDad, ...HOME_SCENES, ...ICON_SCENES, ...XMAS_SCENES, ...SCIENCE_SCENES, ...XM_SCENES, ...JP_2_SCENES, ...JP_4_SCENES, ...JP_5_SCENES, ...SCI_1_SCENES, ...SCI_2_SCENES, ...SCI_3_SCENES, ...SCI_4_SCENES, ...SCI_5_SCENES, ...KIDS_TRIVIA_SCENES, ...MONEY_SCENES, ...EXTRA_SCENES, ...FX_SCENES, ...MACHINE_SCENES, ...LAB_1_SCENES, ...LAB_2_SCENES, ...LAB_3_SCENES, ...LAB_4_SCENES, ...WASH_SCENES, ...AI_SCAM_SCENES, ...AI_SCAM_1_SCENES, ...AI_SCAM_2_SCENES, ...AI_SCAM_3_SCENES, ...AI_SCAM_4_SCENES, ...AI_SCAM_5_SCENES, ...HANZI_STORY_SCENES, ...GITA_STORY_SCENES, ...HANZI_P1_SCENES, ...HANZI_P1_2_SCENES, ...HANZI_P1_3_SCENES, ...HANZI_P1_4_SCENES, ...HANZI_P1_5_SCENES, ...RUN_TRIVIA_1_SCENES, ...RUN_TRIVIA_2_SCENES, ...RUN_TRIVIA_3_SCENES, ...RUN_TRIVIA_4_SCENES, ...RUN_TRIVIA_5_SCENES, ...WORKPLACE_STORY_SCENES };
// A wide scene whose actors stand near the edges is shown whole (fitted to the bottom, the sky colour above it).
export const SCENE_FIT = { "elephant-jump": { par: "xMidYMax meet", bg: "#d6ebe5" } };
