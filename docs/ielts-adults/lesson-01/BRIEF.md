# Before the First Call · Lesson 01

The course brief and timed facilitator plan are in [Life & Work](../PLAN.md). This private, English-only rehearsal lets an adult compare their own two attempts and transfer the skill to a fresh question. The 26-minute workshop includes group discussion. This individual edition moves at the learner’s pace. No band estimate or public marks.

Use the workplace wardrobe on a navy, cream and teal editorial spread. Calendar and lined paper replace the classroom game board. A filled teal button advances. Outlined controls replay or revise. Focus rings, explicit feedback and static end states carry the same meaning without animation.

| Step | Visual, shot and movement | Audio, action and exit |
| --- | --- | --- |
| Cover | Calendar and suited Tommy full length, stationary | Optional piano preview, start |
| Warm-up | Tommy side, name card | Warm greeting, choose a context and introduce yourself |
| Interview | Jessica in a suit, Tommy off | Question then silence, record or write privately |
| Compare | Dan in smart casual, Tommy off | Hear both takes, select one, discuss clarity |
| Evidence | Blank listening pad, presenter off | Read the question, listen once and submit. Show evidence, allow replay |
| Technique | Annotated note, presenter off | Tommy explains, underline a reason then an example. Keep both visible |
| Retry | Plain response card, presenter off | Hear Jessica again, give a fresh answer and compare the two |
| Handover | Ryan and Chris, presenter off | Hear an original exchange once. Submit and inspect the correction |
| Transfer | Jessica then an empty response card | New question and a private response |
| Coaching | Tommy side with checklist | Review one anonymous example. Choose a practice goal |
| Questions | Tommy bust and a short index | Choose from three voiced FAQs, advance when ready |
| Close | Suited Tommy full length, calendar | Return to theme after recap. Take away a prompt or restart |

## Assets

- Ready — workplace WebP strips, suit and smart casual, sourced from the workspace. No new character artwork. Calendar and notebook drawn in HTML/CSS.
- Production — English Inworld TTS 2, one delivery tag per clip, approved IDs from the audition. Keep directions out of subtitles. Match narration levels and check transcripts.
- Production — original short brushed electric piano theme for arrival and completion. Soft desk sounds for entry and evidence, short musical resolution on close. Mute all optional sounds with Music. No sound under listening or recording.
- Review — check local playback, no microphone path, recorder privacy, replay gates and narrow screens. Shared rooms, live Q&A, host and phone broadcast need separate production review.

## Pilot handoff

The self-contained HTML is the edition for individual review. Build it from the repository root with `node docs/ielts-adults/lesson-01/build.mjs /path/to/lesson.html`. No network access or credentials are needed. It uses the existing adult WebP art, two recorded listening exercises and three prepared coaching questions. Notes export as plain text. Browser recordings remain in memory until restart or exit. There is no upload or automated band estimate.

All 18 takes were produced with the approved IDs and inline delivery tags via Inworld TTS 2. Each entry in lines.json contains the role name, direction and spoken text. The first two fields stay out of spoken content. The build checks each request against takes.json. Only run synth.mjs for new or changed lines, since it calls the paid voice service. A separate synthesisContext field is unnecessary in this edition.

The original piano motif and its three excerpts were generated with OpenAI Sound on 2026-12-28. The cue excerpts use the musical attack, brushed accent and final chord in place of separate desk sounds. Local pilot only. Confirm distribution rights before public release. The cover offers a theme preview, the welcome starts after a brief cue, answer feedback uses the second cue, and the final chord follows Tommy's last sentence. Recording cancels all playback.

### Group adaptation

Run `node docs/ielts-adults/lesson-01/room.mjs /path/to/room` to build the media tree, validate the group lesson and refresh autoclass-video/lessons/ielts-adults-01.json. This local import draft uses the existing editorial host theme. Jessica and Dan appear in the interview clip, Ryan and Chris in the workshop clip. The host voices its own instructions. The two versions have different layouts, prompts and Q&A. The individual player has the custom adult design, private recordings and inline directions. The lesson was saved to D1 on 2026-12-28 with its voice lines cached. The class page has its own look for it (public/autoclass-ielts.css): English controls, the adult cast, and Jessica's recorded question for the interview scenes. The React host has the same look (rn/apps/host/src/AdultLesson.tsx, keyed on the lesson id in rn/packages/core/src/autoclass/adult.ts) and plays the two listening clips. It lists only published lessons, so the lesson must be published before a teacher can pick it there. The student phones have the same look (theme `workplace`). Real-device review is still pending.

### Group lesson, second version: it teaches

The first group version asked questions and set quizzes, and explained little. This one has a goal, a model, language to use and a marked second try. `room.mjs` holds the script.

| Part | Scenes | What the class does | Tommy | Sound |
| --- | --- | --- | --- | --- |
| Start | Warm-up, today's goal | Says hello, learns what Part 1 is and what the examiner listens for | Side | Theme under the goal |
| First try | Jessica's question | Answers as usual, not marked | Off, Jessica asks | None while recording |
| Watch | `wp-short-answer`, `wp-build-answer` | Sees a short answer fail, then Chris and Dan build it on a whiteboard | Off | None |
| The pattern | Answer, Reason, Example, then a quiz on the interview clip | Finds the example in Dan's answer | Side, off for the clip | None under the clip |
| Language | Two phrases said together, two tenses, spot the correct sentence, one sentence aloud | Repeats, chooses, records | Side, bust, side | None |
| Second try | Jessica's question again | Answers again. The AI marks it for an answer, a reason and an example, and the phone says what is missing | Off | None while recording |
| Listening | Handover clip, `wp-change-of-plan`, two warning phrases | Hears a plan change, sees it crossed out, repeats the phrases | Off, then side | None under the clip |
| Transfer | New question, one full answer | Uses the pattern again, then compares with a model | Off, then side | Theme under the model |
| End | Questions, recap | Asks Tommy, takes away three steps | Bust, then full | Theme |

The cast act with the words. On the story pages each turn of the dialogue sets everyone's pose and what is on the board (`acts` in public/autoclass-scenes/workplace-story.js). On the React host Tommy's pose follows each sentence (`coachPose`), and in a clip the one who is heard gestures while the other listens (`clipTurn`, timed to the two recordings). They breathe, and only the pose changes under reduced motion. The six drawn poses are all there are: more would need new artwork.
