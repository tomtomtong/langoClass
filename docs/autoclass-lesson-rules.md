# Autoclass lesson rules

Rules for writing or generating an autoclass lesson (`autoclass-video/lessons/<id>.json`, checked by
`lib/autoclass-script.mjs`) and for changing the autoclass page or the students' join page. They come
from the older learners (60 to 80, Hong Kong) the lessons are made for: clarity, calm and a feeling
of being cheered matter more than speed or cleverness.

`lessonWarnings()` in `lib/autoclass-script.mjs` checks the ones a script can break and returns them
as `warnings` when a lesson is saved (`PUT /api/autoclass/lessons/:id`). A warning never blocks a save.

**Lessons play from their script, not from a video.** The saved lesson (in D1, not the
`autoclass-video/lessons/` folder: change a lesson there, then save it to the site) is played by the
live JSON player (`public/autoclass-live.js`, and the React host's autoclass), which draws each scene
and voices Tommy's lines from the voice cache, making any missing line on demand. Saving a lesson voices its lines in the background (`warmLessonVoices`, worker/autoclass-api.js; the hourly run finishes what a save could not), so the first class need not wait for them; Start waits only for the first few lines. In the React host the waiting room already gets the chosen lesson ready
(`rn/apps/host/src/lessonWarm.ts`); what is still missing for the opening and the first two scenes shows as a loading bar in the middle of
the stage, which becomes Start (`LessonOpening.tsx`), and the rest loads while the lesson plays. Nothing is rendered
any more; `?live=0` on the autoclass page still plays an old rendered video. A new lesson feature goes
into the live player.

## Generation rules for a course

Before writing the lesson scripts, design the full course around its topic, learning goals and audience.
For a one-lesson course, use the same process at lesson level. Keep a recognizable identity across
the course, then vary the activity and layout as learners move from seeing to trying to recalling.
Use the plan below as a generation and review requirement for new courses.

- **BGM.** Give each course its own recognizable instrumental motif or arrangement that suits the
  topic. Plan where it plays in the lobby, transitions and ending, and where learners need silence.
  Choose a track or arrangement that distinguishes the course from recent courses. Keep the same
  motif across lessons in that course, with variations when the activity calls for them.
  Keep voice, listening clips and student speech clear. Duck under speech, keep it
  very soft (`"silent"`) during microphone activities, and stop it only for listening clips. A class with no music
  at all feels dull, so never leave another scene bare. Respect the host's Music toggle.
  The last page keeps the music of the recap, lower, and the class is applauded as the winner lands on the podium.
- **Sound effects.** Give each course a small, coordinated set of short sounds tied to its topic.
  Map them to a few moments learners can recognize, such as entering a new activity, revealing a
  clue or celebrating completion. Leave quiet beats between cues. Use gentle, positive feedback and
  keep the answer timer silent. A sound can reinforce a cue that learners can also see on screen.
- **Flow and animation.** Map the opening, warm-up, teaching, practice, feedback, Q&A and ending.
  For each step, name what learners see, hear and do, and what moves the class forward. Pick movement
  that explains the topic or directs attention, such as tracing a tram route stop by stop. Use a
  static reveal for reduced motion and keep each scene readable after the animation ends.
- **Images and layout.** Choose a topic-specific visual direction with a palette, type hierarchy,
  image treatment and a few layouts suited to the activities. List the images each scene needs and
  what each image teaches. Search the media library for a good match before generating artwork.
  Use one coherent treatment within a course and vary the treatment across topics where it helps
  learners recognize the subject. Preserve Tommy's character design.
- **Tommy's shots.** Plan Tommy like a camera crew would, scene by scene, so the course does not
  keep the same corner bust throughout. Pick one shot per scene from: full body (opening, ending,
  a big celebration, or acting out a gesture such as pointing at the route), bust in the corner
  (while the picture teaches), bust or half body large beside the content (a short story, a tip or
  a question to the class), or off screen (a listening clip, a recording turn, or a picture that
  needs the whole frame). Match the shot to the moment: wide when he welcomes or cheers, close when
  he asks something personal, out of the way when learners must look or listen. Change shots at scene
  boundaries, not mid-sentence, and keep at most one change inside a scene. Do not use the same shot
  for more than three scenes in a row (`off` may run longer). In a lesson led by characters he is `off` in
  the stories, the teaching cards and any page whose picture already draws him, and only his voice tells
  them; he is on screen for the opening, the warm-up, the quizzes, Q&A and the ending. A lesson whose drawings fill the screen
  (next point) keeps him off its quizzes too. Keep Tommy's design, size and voice recognizable in every
  shot, never cover answer options or names, and give reduced motion a plain cut with no zoom.
- **Drawings that fill the screen.** In the 小一字詞 lessons (id `hanzi-p1-…`) a teaching card and a quiz picture are
  not shown in a frame: the drawing's own paper covers the whole screen, the drawing is on the left, and the word and
  its example, or the question and its options, are written on that paper on the right. Tommy is only a voice there,
  whatever `scene.tommy` says for the quiz. Both players do it: `BIG_ART_LESSONS` in public/autoclass-live.js and `bigArt` in
  rn/packages/core/src/autoclass/live.ts; keep the two the same. A new drawing for these lessons is 800 × 600 with a
  `#sc-bg` paper, which public/autoclass-scene-frame.html stretches to the edges.
- **Buttons and feedback.** Carry the course's palette, icon treatment and graphics through the
  buttons and feedback states where the player supports it. Keep familiar labels, placement and
  behavior on the host screen and students' phones. Show choices and their selected, submitted and
  result states clearly using text or shape as well as colour. Keep the elderly theme's 64px minimum
  targets, one-column answers, readable contrast and visible focus.

The generation handoff includes three items:

1. **Course brief.** State the topic, audience, learning goal, BGM direction, signature cues,
   visual direction and button treatment.
2. **Scene plan.** For each scene from lobby to ending, record its purpose, image/layout, animation
   and static state, Tommy's shot, BGM/cue or intentional silence, learner action, feedback and
   transition.
3. **Asset list.** Give each planned asset a reference or production brief, an intended use and
   a status of ready, needs sourcing or needs production.

Review the brief against other recent courses. If the same
track, cues and layout would fit an unrelated topic by swapping the title, revise the direction.
For example, a tram lesson might use a soft bell and a route that builds stop by stop, while a
market lesson might use a paper-bag rustle for a reveal and a picture-led stall layout.

Use supported script fields to turn the plan into playable scenes (both the web player and the React host play them):

- `audio.bgm`: the course's own looping tracks, `{ "<name>": { src, trim } }`, at most 6. A track named
  `lobby` is the waiting-room and default music. `scene.bgm` names one of these tracks, a shared mood
  (`warm`, `playful`, `energy`, `boss`, `stand`) or `"silent"`, which is not
  no music but a very soft bed (the track the scene would have if it named none), lower than under Tommy's voice. A scene that names none plays the course's `lobby` track, or with none the mood of its kind
  (`sceneMood` in core, `moodForScene` on the web page); it never keeps the music or Tommy's shot of the scene before.
- `audio.sfx`: the course's three cues, `enter` (a new activity opens), `reveal` (a clue or answer appears)
  and `done` (the class finishes). A cue the lesson leaves out keeps the shared sound.
- `audio.credit`: one entry per file (`file`, `source`, `creator`, `license`, `downloaded`). Every file in
  `audio.bgm` and `audio.sfx` needs one; say "Lango recording" or "earshot" for our own.
- `practice`: the matching lesson in the Lango app, as the last page after the recap: `{ url, title, say, note?, steps? }`
  (`title` is its name in the app, up to three short `steps`). The big screen shows a QR code, and the phones get a
  button at the same moment and keep it on the class-ended screen; the report names it too. The link must be on
  lango.ai or the open IELTS demo (`lib/signup-link.mjs`). Teach in class the words and patterns that lesson practises.
- `scene.tommy`: `full`, `bust` (the default corner bust), `side` (a larger bust with room kept for him) or
  `off`. The intro and outro are always full body. In the React host the bust is for
  drawings that fill the screen; on a page with no drawing of its own he stands whole in a gold disc, larger for `side`. A
  teaching card's picture grows into his place when he is `off`.
- Tommy is drawn live, not a video: `public/autoclass-tommy.js` (22 gestures, blinking, mouth and hands following his
  recording) from the twelve poses in `public/assets/tommy`. The page picks his pose
  (`rn/apps/host/src/stage/tommyPoses.ts`). iPad and Android show the same pose as a still picture.
- `cast`: the story's characters and their voices, `[{ name, voice, reasoningContext }]`, at most 8. A Cantonese
  lesson uses ElevenLabs voice ids, every other language Inworld ids. The known characters (Dan, Ryan, Jessica
  and Chris in Cantonese, Ari and Ira in English) may leave `voice` out. `reasoningContext` (how to say it) is
  optional. A new character's name and voice need no code or deploy; a new drawing or sprite does
  (`public/autoclass-scenes/`, `public/assets/autoclass/story-poses/`).
- `dialogue` on a `fact` scene with a drawn `art.scene`: what the characters say, turn by turn. Every speaker who is
  not a known character must be in `cast`, or the lesson is refused.
- `story: true` on a `fact` scene: a story page that the guide tells alone. A scene with `dialogue` is always one.
- A story page is a clear full picture with one strip of words under it: the hook, then who is speaking and
  their words, then the reason, the thing to try and the story card. It has no trivia label, number, question
  mark or guessing countdown. If the guide is already drawn in the picture, set `tommy: "off"` on that scene.
- When more than one person is in a picture, each has their name beside them the whole time, not only when they speak.
- Audio files live in the shared media folder (`/uploads/autoclass/_media/<name>.mp3` or `.m4a`, upload with
  `PUT /api/autoclass/media/:name`), so a new course needs no deploy. The players stop the music for listening
  clips by themselves, and respect the Music button.
- Images and layouts (`teach.layout: "build"` and others) and button styles still come from the players.

`lessonWarnings()` flags a course that has no credit for a file, shows Tommy the same way for more than three
scenes in a row, plays one piece of music from start to end, or reuses another recent course's files. Keep
other custom sound, style and shot requests in the plan until the players support them. Check that assets resolve and preview the full flow on the host screen and a 390px student phone,
including mute, listening, recording and reduced motion. The course is ready when its own verified
assets play in the intended moments and the learner can complete the flow on the supported players.
See the [CMS implementation plan](autoclass-cms-design.md#主題化生成同播放) for the player work.

### Sourcing course audio

Start with Lango-owned recordings, generated audio with verified usage rights, or approved audio
from the media library. Make short effects with earshot (the user runs it from a text description
in the plan and drops the files into `public/assets/soundeffect/`). Use stock audio, mainly for
BGM, where the course needs a particular sound that cannot be made. Never download or add it
without the user's yes; the user fetches it from the source page and the file is then
wired in from the library. When importing third-party audio, record its source page,
creator, license, download date and license certificate if offered. Check that the license covers
the intended use in the live lesson and any planned exports before marking the asset ready.

Pixabay can supply manually reviewed tracks and effects for use as part of a creative work.
Its Content License restricts standalone redistribution. Keep source audio for use inside lessons
and check terms before exposing any downloadable file. The public API documents image and video
search, so the generation workflow should select audio from our approved library by asset ID.
See [Pixabay's license summary](https://pixabay.com/service/license-summary/),
[audio FAQ](https://pixabay.com/service/faq/#music) and [API documentation](https://pixabay.com/api/docs/).

## Lesson flow

- **Start with a warm-up.** An `ask` scene with `warmup: true`: everyone says good morning and their
  name. No marks or scores; phones only say thank you; names pop up on the big screen as students
  speak; Tommy reads a few names.
- **Song and sound quizzes play first, then ask.** Give the quiz an `intro` (Tommy: "first song,
  listen to this"), then the clip, and only then the question and options. The picture is a record
  player: centred while the song plays, sliding left for the question.
- **A new group can open in the street.** A `city` scene (`public/autoclass-city.js`, `CITY_SPOTS`: `tenement`
  for greetings at the door, `cha-chaan-teng`, `minibus`, `wet-market`) shows
  the whole little Hong Kong street first with a pin on the place, Tommy says `say`, then the camera
  dives slowly onto it while he is still talking, and he says `arrive` once it lands. One slow, steady
  move, no spinning or flashing; nothing is asked or marked. Under reduced motion it jumps straight
  there. The web player draws it in the page; the React host shows `public/autoclass-city-frame.html` in an
  iframe (web only; a plain card on native) and tells it the step, so the drawing lives in one file,
  `public/autoclass-city.js`.
- **Reveal videos** (the original ad) are big with room around them, never full frame.
- **A student's question to Tommy** is answered as soon as the scene on screen is over, never in the middle of
  one (in Q&A time, right away), and Tommy says the question aloud first.
  There is no "I don't get it" button.
- **The ask-Tommy hand is on the phones the whole lesson**, because students ask any time (it is the
  round button at the bottom left while they watch, and has a row of its own under the answers of a
  question, never over them; on a screen where the student speaks an answer the big record button in the
  middle takes its place, and the hand comes back after). A question asked mid-lesson is answered at the next
  scene change, after a question's results pages; `tutor.maxAnswers` (default 3) is the allowance, and it starts again when a Q&A scene
  opens and when it closes. A `qa` scene (`say`, optional `close` and `title`, `seconds` 30 to 300,
  default 90) is the time set aside for questions: Tommy opens it, answers each question as it comes,
  one after another. Everyone who asks while the clock runs is answered, up to 12 (`maxAnswers` does not apply here, unless
  it is 0). When the time is up no new questions are taken, and it closes after the last answer; a lost question cannot hold the class
  more than 45 s after the last news of any. The teacher can skip an answer. Someone already speaking when the hand goes is still heard.
  Put one after each group that taught a different topic (a part, a round, a station), 60 s is enough there, and one at the end (90 s). The big screen shows a countdown in the middle of the stage (m:ss, red for the last 10 s, silent) so the class knows when it ends; at zero it says Tommy is finishing the last questions. Add one to every new lesson.
- **Open questions** give older learners at least 20 seconds.
- **A question with no right answer** (a memory, an opinion: "which ad do you remember?") is a
  sharing question: an `ask` scene with `open: true` and no `answer`. Nobody is marked or scored;
  phones only say thank you; the results page has no donut or right/wrong count, only names popping
  up and Tommy reading a few answers by name. Only questions with a real answer are marked.
- **Free-flow role-play turns** (a `speak` scene's turn with `ai: true`, `npc` saying who the character is,
  and `voice`: that character's ElevenLabs voice, the same one as the recorded cue): the picked student says
  whatever they like, then the character answers what they said, out loud, in Cantonese, in that same voice
  (worker/room-roleplay.js, ~4 to 10 s). With no `voice`, Tommy reads the reply. The screen shows no sentence to copy. The answer is
  asked for the moment the words are in, and the turn's `hold` line ("hmm, let me see…") fills the wait. Give
  the turn a scripted `reply` that is a NEUTRAL line ("好呀，慢慢睇"), never one about a specific price or
  item: it plays if the words were not understood or the live reply fails or is slow, and it must fit
  whatever the student said. Later turns carry on from the character's last reply, so give them no `cue`.
  Keep the answer open (at least 20 s), and put the facts the character must keep to (every price, what is on
  sale) in `npc`. The student's words are never shown on the big screen, since speech recognition
  makes mistakes. Web player only for now: the React host's player has no `turns` yet.
- **Multiple-choice questions** show the question on the phones while Tommy reads it
  (`previewAt` in the cue); the answer options stay hidden until answers open.
  **Listen first, then answer:** on the big screen the options are hidden while Tommy reads the
  question, each one appears and lights up as he says it ("A，…"), and the phones open for answers
  (with the timer) a beat after the last. This needs the `ask` line to say each option as its own
  "A，…。" sentence, which is how the lessons are written; an `ask` without them shows all the options
  at once, as before. The web player does this (`playQuiz` in `public/autoclass-live.js`); the React
  host's timed player (`rn/packages/core/src/autoclass/live.ts`) does not yet.
- **Polls have a voting page, a results page, then a teaching scene on what the class picked.**
  When voting closes, the screen switches to the Poll Results page (bars + percentages on the left,
  Uncle Tommy on the right, no bottom voting strip) and Tommy says one short line on the top choice
  (`explain[i].win`, or a default). Then the screen goes to a short teaching scene for that choice,
  made ahead like every other scene: each poll gives `explain`, one entry per option (1 to 3 short
  lines in `say`, plus an `emoji` or `image`, or a drawn `scene` that moves, as on the story cards), so whatever the class picks there is a real little
  lesson on it. **A tie plays both scenes** (the first two that came top, after the `tie` line).
  Nobody voted: Tommy's `thanks` line and the lesson goes on with no teaching scene. Write the
  teaching lines like a teach scene, not a comment on the vote ("最多人揀……" belongs in `win`), so
  they work whether the option won alone or in a tie. A poll with no `explain` (an older lesson)
  keeps the live AI comment, falling back to the `thanks` line.

## Results

- Two pages, like the host's quiz results: (1) the question, the answer and the donut, with Tommy
  talking about how the class did; (2) the students who got it right, full screen, with the
  right/total pill, Tommy's overall line and a thank-you to a few of them by name.
- Sounds give emotional value and scale with how the class did. Never a buzzer or a "wrong" sound.
  Applause is recorded-style (`public/assets/soundeffect/applause-*.mp3`, made with earshot), not
  synthesised noise.
- While students answer, the live strip counts answers as they come in, with a pop each time and a
  fanfare when everyone is in. The whole strip fills up as they do: gold, orange to pink from half way, green when
  everyone is in, with a shine over it (`rn/apps/host/src/StripFill.tsx`).

## Tommy's words

- Short, plain Cantonese (or the lesson's language), with a **playful, witty, slightly cheeky charm**
  (`調皮`) that keeps people smiling and hooked — never stiff or lecture-like.
- Spoken to grown-ups as grown-ups with respect: never call them children (小朋友).
- Never blame, never mock, never name anyone for a mistake or for staying silent.
- Banks of lines hold 3 to 5 variants per situation; more is better for a course taught over
  several weeks.
  A Cantonese lesson also gets shared extra lines when it is played (`lib/autoclass-more-lines.mjs`),
  so they must fit every age and topic; each joins once its recording exists. The thank-you by name
  has 8 wordings per language, all used before one comes back (`worker/room-cheer.js`).
- **Tommy pauses like a teacher.** The players say a line in chunks with a pause after each
  (`pauseChunks` in `video-container/autoclass/voice-segments.mjs`): a breath after a sentence
  (。！), time to think after a question (？), a held moment after "……", a beat before and after each
  option (A，… B，…) and before the answer ("答案係……"). So write short sentences and end them; a
  sentence over 40 Chinese characters (160 letters) runs together and `lessonWarnings()` flags it.
  Put `⏸` where Tommy should stop mid-sentence; it is never read out or shown. A line with nothing
  to cut keeps its one recording; a cut line gets a recording per chunk the first time it plays.
- **Room to breathe between lines.** The players wait about a second between Tommy's lines, 1.2 s
  before the next teaching card and 1.5 s before the next scene. After "跟我講" the class gets 2.5 s
  plus 0.4 s a character (0.7 s an English word, 8 s at most) to say it back. A lesson for a slower
  class sets `"pace": 1.3` (0.6 to 2): every pause, inside a line too, is stretched by it.
  For adults who find that slow, `"pace": { "point": 0.5 }` sets the quiet after a teaching point (0.4 s at least)
  in place of those two waits (2.2 s together); a recording adds about half a second of its own.
- **Subtitles and Tommy's speed (React host).** What Tommy says shows in the bottom bar, under the stage, never
  over a question, its options or Tommy; Settings turns it off and sets his speed (0.8, 1 or 1.2: the voice
  only, pauses and answer times stay). In a quiz still open, words in a voice tag (`<yue>`, `<zh>`, `<en>`) that
  the question and options do not print show as 🎧, so a listening question is not given away: tag them.
- **A lesson's link** (`/autoclass.html?lesson=<id>`) opens the lesson in the React host: sign in, pick the class, start.
  The old page still plays `group=…`, `autostart`, `whatsapp`, `live` and `legacy=1` links (worker/autoclass-page.js),
  and the lessons anyone may run with no login (`worker/public-autoclass-room.js`; IELTS lesson 1 with `&public=1`).
- **Lecture mode (React host).** Before Start the teacher picks interactive or lecture. In a lecture nobody
  answers on a phone; a phone is only for asking Tommy, all lesson long. The same lesson plays: a quiz gives 8 s to
  think and then the answer, a poll is hands up and the teacher taps the top choice, a warm-up or open question
  waits for the teacher, a speaking scene is said together, and races, writing and machines are left out. Q&A time
  answers up to 6 questions instead of 3. Tommy skips the sentences about using the phone (`isPhoneTask`,
  `rn/packages/core/src/autoclass/lecture.ts`), so give that instruction **its own sentence**: "用手機揀！".

## Mandarin (or any other Chinese) inside a Cantonese lesson

Cantonese and Mandarin are both written in Chinese characters, so a TTS model cannot tell which one
a phrase should be read in: the Cantonese voice reads 你好 as nei5 hou2. One TTS call must never
carry both. Mark the Mandarin words in every spoken line and the renderer voices each piece on its
own, in its own voice, then joins them (`video-container/autoclass/voice-segments.mjs`, `makeVoice`
in `job.mjs`):

- `大家跟我講：<zh>你好</zh>！` is read as "大家跟我講：" (Cantonese) + "你好！" (Mandarin).
  `<yue>…</yue>` does the opposite in a Mandarin-voiced lesson. Tags do not nest or span lines.
- Mark **every** Mandarin word Tommy says: in `say`, `repeat`, a quiz `ask` (the options he reads
  out), `reveal`, `wrongLines`, and a `speak` scene's `ask` and `again`. An unmarked one is read in
  Cantonese; `lessonWarnings()` catches a teach pair's `home` or a `zh` speak scene's `sentence`
  left outside `<zh>`, but not every word.
- A `speak` scene for Mandarin has `language: "zh"` (marking by Suntone); `home`, `sentence` and
  quiz `options` are shown, never voiced, so they carry no tags. Put the pinyin in `sentence`.
- Keep a tagged phrase short (a word or a sentence): each piece is its own TTS call and a short
  breath is put between pieces.

## The students' phones (join page)

- **My report (PDF)**: after class the ended screen offers a PDF made on the phone (`rn/packages/join/src/report/`,
  styled like Lango 3.0's school report). It is the one place a student sees their pronunciation scores
  (each sentence and the average, with Suntone's dimensions: accuracy, fluency, completeness, rhythm and tone where the core returns them, and the words to practise again, with a kind level word); during class "say it with me" still shows
  only a kind word. The comparison with the class (`worker/room-report.js`) is sent only when at least
  half the class is behind them and 4 or more students were scored, never with a name.
  It downloads straight away (no RedNote or Instagram follow first, since 2026-12-18).
  Since 2026-12-19 it also records the rest of the class: what the lesson taught (the outro's recap rows,
  sent by the host page as `lessonSummary`), how long the student stayed and the class size
  (`class_summary`, `summaryFrames`), each Ask Tommy question as heard with Tommy's answer, each open
  answer in the student's own words with its feedback, and each spelling race word by word (`spell_mine`).
  It also keeps each vote with how the class voted (`poll_mine`, counts only, never who chose what),
  each role-play turn the student spoke in with the character's reply (`roleplay_mine`; the host page
  names the picked student), how far they got in each machine or writing scene (`appliance_mine`), and
  where their corn came from, by kind of activity (`reward_earned` now carries `exerciseType`).
  Each say-it-with-me go also keeps its few weakest sounds and tones (Suntone returns a score per sound for
  English, Cantonese, Japanese and Mandarin, and per tone with the romanisation for the tone languages;
  `weakSounds` in worker/room-report.js, under 60). The report names them under each sentence and in its tips.
- **Report by WhatsApp (demo page classes only)**: classes opened from `autoclass-demo.html` (`&whatsapp=1`)
  end their room when the final board is up, so the phones reach the class-ended screen. Each phone then
  gets a one-time ticket, and the report card asks for a phone number (8 digits is a Hong Kong mobile)
  and a consent tick. The site sends a fixed Cantonese message with a link to the PDF from Lango's WhatsApp
  line (`worker/report-whatsapp.js`, secret `WHATSAPP_VERIFY_API_KEY`; without it nothing is sent). The
  number is not kept, the link works for 30 days, and each ticket sends once. When the line is busy the
  phone tries again by itself for about two minutes. These phones show only the WhatsApp card, not the
  "download report" card: the WhatsApp link is how they get the PDF.
  WhatsApp keeps a link from a number the student never wrote to unclickable until they reply, so the
  message and the "sent" note ask them to reply with any one character first.
  The big screen says so too: the waiting room has a line under the QR code, and after the goodbye
  Tommy (side shot, beside a big phone with the three steps) tells the class to type their number and
  reply once (`playReportCall` in `public/autoclass-live.js`, line in `REPORT_CALL_LINES`,
  worker/report-whatsapp.js; every lesson's voice list includes it). The final board then shows a
  green banner pointing to the phones.

- Elderly theme: targets at least 64px, one-column answers, big type, Cantonese by default.
- Nothing may sit under the "You: name" strip or run off the bottom of the screen; check every
  screen at 390px wide (join, waiting, watch, question, results, open answer, finished, ended).
- One layout for every look (`rn/packages/join/src/screens`): the standard look is the big screen's night sky
  with cream cards, elderly and the autoclass "mist" look are light pages. Only colours and sizes differ,
  so change a screen once, then check it in every look.
- Every answer shows its letter A to D in the colour it has on the big screen, in every look: Tommy says the letters.
- The one thing to press is the biggest thing on the screen: the Buzz In button and the record button
  sit in the middle, and the voice meter is above the finger.
- **A writing scene has two steps for each character**: 跟住寫 (trace over the guide), then 自己寫 (an empty square,
  graded for the character, not for where or how big it is written). The character counts, on the phone and on the big
  screen, once the 自己寫 one is submitted, so give the scene time to write every character twice.
- On a short phone (under 720px) the question and answers come before the picture; a round ▼ shows when an answer is below the edge.
- The waiting card shows the student's own name and coloured face, the same as on the big screen (`studentHue` in `@lango/core`).
- The QR code of a class in elderly mode carries `theme=elderly`, so the join form is already large.
- Reactions stay behind one round button, away from the screen edge and the browser's own buttons.
- Ask for the microphone once, kindly, after joining; keep the screen awake.
- **Corn (Lango 3.0 wallet)**: only questions with a right answer (quiz, spelling) earn corn; a
  warm-up, an open question or a poll never does. When an exercise earns a student corn the phone
  pops up "🌽 +3 粒粟米" for a few seconds, in the top half, clear of the bottom bar, and the
  class-ended screen shows the class total. Nothing shows when nothing was earned: never "+0", never
  anything that reads as a penalty (`docs/rewards-integration-design.md` §5.5).

## The big screen

- The pages every lesson shares (opening, questions, results, polls, Ask Tommy, Q&A, practice, ending) look like the
  waiting room: night sky, cream raised cards, gold for the one thing to press. Results and polls have the purple stage
  lights. The elderly look keeps its light page, the paper and adult looks their own. Use the pieces in
  `rn/apps/host/src/stage` (LessonPages, LessonEnd, kit, show) rather than new styles.
- The background is switchable (colours, or a photo that is blurred so it never competes); the
  default blur is light and there is a blur slider.
- Background music plays from the moment the room opens until the lesson ends: lower while Tommy talks, very soft
  while students record, and stopped only while a listening or song clip plays. The Music button is on the waiting-room card too, so it can be muted before class.

## Several places at once

When the same lesson runs live in several places (rooms linked by a four-digit group code;
`docs/autoclass-tutor-multiplace-plan.md`):

- **Every place's question gets answered**, first come first served, one at a time per place; the rest
  of that place's questions wait in line (3 at most).
- A place with an answer of its own plays that. A place with none picks **one other place's answer** at a
  quiet moment (random, never the same twice, at most `tutor.watchMax`, default 3), or plays nothing.
- The cards say only the student's name, never the place.
- When many ask at once they wait for a slot (`tutor.groupRate` answers a minute, default 10). One that
  waits two minutes is let go with a kind line ("not this time, ask again soon"): never blame, never
  name anyone, and the student may ask again at once.
- **Places link up by themselves**: opening the same lesson on the same (Hong Kong) day gives the same
  four-digit group code (`public/autoclass-group-code.js`); if another lesson holds it, the next codes
  are tried. A code typed in the field or in the link (`?group=1234`) is used as it is, and
  `?group=off` links to nobody. The chip and the waiting room show "已連 N 個地方 · 組 1234" so a host can
  check everyone is in the same group; tests or rehearsals on the same lesson that day join too, so use
  `?group=off` for them.
- **Playing in step** is asked for (the tick box, or `?group=1234&sync=1`) and needs a typed code, since
  the automatic one also links other teachers' classes. The first place in starts and pauses for all.
  Before each scene every place waits for the others (a card says so), 90 seconds at most; one that is
  slower, drops off or comes late goes back in at the next scene. Each place keeps its own PIN, students
  and results. Web autoclass page only (`worker/group-sync.js`, `public/autoclass-sync.js`).
- Linking never holds the class up: if the group cannot be reached the place carries on by itself.
