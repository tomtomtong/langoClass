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
and voices Tommy's lines from the voice cache, making any missing line on demand. Nothing is rendered
any more; `?live=0` on the autoclass page still plays an old rendered video. A new lesson feature goes
into the live player.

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
- **A student's question to Tommy** is answered right away, and Tommy says the question aloud first.
  There is no "I don't get it" button.
- **Questions to Tommy belong in a Q&A scene, not the whole lesson.** A `qa` scene (`say`, optional
  `close` and `title`, `seconds` 30 to 300, default 90) is the only time the phones show the ask-Tommy
  hand and the only time his answers play: the rest of the lesson has nothing on the phone to pull the eye
  away. Tommy opens it, answers each question as it comes, and closes it when the time is up and nothing
  is waiting (or the class has used its questions); a lost question cannot hold the class past 45 s.
  Put one after each group that taught a different topic (a part, a round, a station), 60 s is enough there, and one at the end (90 s); each has its own `tutor.maxAnswers` (default 3). The big screen shows a countdown (m:ss, red for the last 10 s, silent) so the class knows when it ends; at zero it says Tommy is finishing the last questions. A lesson with no `qa`
  scene keeps the old way (hand always on, answers at quiet moments), so add one to every new lesson.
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
  fanfare when everyone is in.

## Tommy's words

- Short, plain Cantonese (or the lesson's language), with a **playful, witty, slightly cheeky charm**
  (`調皮`) that keeps people smiling and hooked — never stiff or lecture-like.
- Spoken to grown-ups as grown-ups with respect: never call them children (小朋友).
- Never blame, never mock, never name anyone for a mistake or for staying silent.
- Banks of lines hold 3 to 5 variants per situation; more is better for a course taught over
  several weeks.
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

- Elderly theme: targets at least 64px, one-column answers, big type, Cantonese by default.
- Nothing may sit under the "You: name" strip or run off the bottom of the screen; check every
  screen at 390px wide (join, waiting, watch, question, results, open answer, finished, ended).
- Reactions stay behind one round button, away from the screen edge and the browser's own buttons.
- Ask for the microphone once, kindly, after joining; keep the screen awake.
- **Corn (Lango 3.0 wallet)**: only questions with a right answer (quiz, spelling) earn corn; a
  warm-up, an open question or a poll never does. When an exercise earns a student corn the phone
  pops up "🌽 +3 粒粟米" for a few seconds, in the top half, clear of the bottom bar, and the
  class-ended screen shows the class total. Nothing shows when nothing was earned: never "+0", never
  anything that reads as a penalty (`docs/rewards-integration-design.md` §5.5).

## The big screen

- The background is switchable (colours, or a photo that is blurred so it never competes); the
  default blur is light and there is a blur slider.
- Background music plays only while the lesson is not talking or playing a clip: in the waiting room from the moment
  the room opens, then silent while Tommy and the song clips play, lower while Tommy talks on a
  results page. The Music button is on the waiting-room card too, so it can be muted before class.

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
- Linking never holds the class up: if the group cannot be reached the place carries on by itself.
