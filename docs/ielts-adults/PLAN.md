# Lango IELTS | Life & Work

**Discussion draft · Adult learners · English throughout**

## Course brief

The first series teaches Speaking and Listening together. Learners then choose Academic or General Training for Reading and Writing. The [official test overview](https://ielts.org/take-a-test/test-types/ielts-academic-test) confirms which papers the two routes share. This is independent preparation with original practice materials.

Proposed scope is eight shared classes plus four on the chosen route. That gives each learner 12 classes and the team 16 distinct lesson plans. Allow 25 to 30 minutes per shared class and 35 to 45 minutes per route class, with longer written work completed separately. These are focused workshops, not full mock tests. Start with adults who can answer a familiar question but struggle to develop a point or follow a change of plan. Use the first response to adjust the level. No entry band or score gain is assumed.

**The recurring story.** Five adults are setting up a Saturday skills programme in a new neighbourhood. They have to agree on hours, find a venue, help new colleagues, and decide who benefits. The questions move beyond office life into transport, housing, education, community and technology. Learners can draw on studies, caring, volunteer work or an invented situation. Nobody needs to disclose their employer or personal circumstances.

**Language.** All audio, captions, prompts, controls, permission guidance, feedback, reports and Q&A are in English. In practice, show optional English scaffolds after an initial attempt. During a timed listening task, hide dialogue text and translated hints. Show the transcript during review. Check the host and phone locale separately from the TTS setting.

## The adult cast and voice direction

| Person | Role and wardrobe | Inworld candidate | Audition line |
| --- | --- | --- | --- |
| Tommy | Coach in a plum cardigan. Suit for opening and closing. | `default-zylgts2tamenvybeti3z0w__uncle_tommy_uk` | “You gave a reason. Which detail would help me picture it?” |
| Jessica | Practice interviewer in a navy suit. Switch to smart casual as workshop facilitator between activities. | [Ashley](https://inworld.ai/voices/ashley) | “What do you usually do before you start work or study?” |
| Dan | Operations coordinator in a mustard jumper. Demonstrates an initial answer and a revision. | [Dennis](https://inworld.ai/voices/dennis) | “I go in early because the office is quiet. Yesterday I finished a report before the first call.” |
| Ryan | Project lead in a burgundy blazer. Negotiates changes and challenges assumptions. | [Alex](https://inworld.ai/voices/alex) | “We booked the room for Friday, but the only slot left is on Thursday.” |
| Chris | Researcher in a rolled-sleeve shirt. Suit for a formal briefing. Traces evidence in texts and charts. | [Arthur](https://inworld.ai/voices/arthur) | “The survey shows who signed up. It doesn't tell us who attended.” |

[Proposed voice settings](voices.proposed.json) contain the presenter under `voice.inworldVoiceId` and four dialogue speakers under `cast[].voice`. Use Tommy for narration and coaching. Use Jessica's own recorded question before a practice interview. An ordinary question prompt otherwise uses the presenter. Keep names stable across outfits. The same learner should demonstrate short and developed answers so voice or accent never signals quality.

Tommy's UK ID exists in the project. The four public IDs above are proposed adult English voices. The [workspace list](https://docs.inworld.ai/api-reference/voiceAPI/voiceservice/list-voices) returned HTTP 403. Local script validation passed, account access and audio remain unverified. The current worker maps English to en-US, so check the rendered accent even for Tommy. Before production, audition the same sentence on all five voices, then test an interruption, a date correction and numbers. Confirm listeners can distinguish speakers without seeing names. Check pronunciation, speed, level and cache identity. Source and approve additional Australian and New Zealand listening speakers separately. No voice synthesis, uploads or changes to current character defaults in this draft.

## First series · Speaking and Listening

Each session pairs one listening decision with a spoken response. Alternate who makes the mistake and who improves. Repeat the skill on a new topic so the class has to transfer it.

| Class | Adult situation | Listening challenge | Speaking task and evidence of progress |
| --- | --- | --- | --- |
| 01 · Before the first call | Jessica interviews Dan about starting his day | Identify which detail explains his routine | Part 1. Answer twice, adding one relevant detail in the second version. |
| 02 · A booking that changed | Ryan calls Dan to move a workshop | Part 1 conversation. Note the final date and fee after a correction | Part 1. Explain a recent change of plan without repeating the question. |
| 03 · Finding your way | Chris introduces a community centre | Part 2 monologue. Follow a route, distinguishing a landmark from a destination | Part 1. Describe a place you visit and why you return. |
| 04 · A skill worth sharing | Dan remembers showing a colleague a shortcut | Put three events in order and identify the outcome | Part 2. Prepare four notes, then describe a skill you taught someone. |
| 05 · Different ways to learn | Jessica and Ryan discuss evening courses with Chris | Part 3 discussion. Match each proposal to the speaker who supports it | Part 2. Explain a learning decision, then answer one follow-up. |
| 06 · Can a shorter commute change a city? | Chris gives a research talk | Part 4 lecture. Separate a main finding from an example | Part 3. Explain one cause, one consequence and an exception. |
| 07 · Who gets access? | Dan and Ryan debate online public services | Distinguish partial agreement from a change of view | Part 3. Compare two groups and qualify a claim with evidence. |
| 08 · A new neighbourhood | Jessica leads a practice interview after a local briefing | One pass through fresh short extracts, then review missed evidence | Mini practice across Parts 1–3. Compare a new familiar-topic response with class 01 and set one goal. |

[Speaking format](https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-speaking) covers familiar questions, an individual long turn and discussion. The full interview lasts 11–14 minutes. In Part 2 allow one minute to prepare and up to two minutes to speak. Coach fluency and coherence, vocabulary, grammar and pronunciation across the course. Focus on one or two areas per attempt. Do not convert repetition scores, speed or answer length into an IELTS band.

[Listening format](https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-listening) uses four parts, 40 questions and varied accents. In timed practice, show questions before playback, play each recording once, then collect answers. Demonstrations and review may replay a short section after submission. In ordinary AutoClass sound quizzes the audio precedes the question. Use those for coaching or provide a separate question sheet before the clip. Do not label that flow a full simulation.

Each class ends on the matching lesson in the Lango app (`practice` in the script), and teaches that lesson's five key phrases before the learner meets them there.

## Second series · Choose one route

| Class | Academic | General Training |
| --- | --- | --- |
| 09 · Reading for purpose | Match headings to paragraphs in an article about urban design | Find eligibility, time and cost across community notices |
| 10 · Reading for evidence | Use a research passage to distinguish contradiction from missing information | Read a staff policy and longer feature, locating exceptions and matching claims to evidence |
| 11 · Writing Task 1 | Write an overview of a commuting chart, then select two meaningful comparisons | Write to a course organiser about a timetable change, covering three requests in a suitable register |
| 12 · Writing Task 2 | Develop and qualify an argument about adult education funding | Discuss the benefits and drawbacks of flexible working with relevant examples |

Use the [Academic Writing](https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-writing) and [General Training Writing](https://ielts.org/take-a-test/test-types/ielts-general-training-test/ielts-general-training-format-writing) formats. Practise full responses of at least 150 and 250 words respectively for Tasks 1 and 2. Allocate about 20 and 40 minutes in the separate timed assignment. Task 2 carries twice the weight. Use teacher review and revision until an English essay submission flow exists.

## Class 01 · Scene plan

**Question** “What do you usually do before you start work or study?”

**Dan's first answer** “I usually get to the office early.”

**Dan's second answer** “I usually get to the office early because it’s quiet. Yesterday I finished a report before the first call, so I could spend the rest of the morning with my team.”

**Review question** “What did Dan manage to do before the first call?” Options are “Finish a report”, “Meet his team” and “Make a booking”. Reveal the relevant clause after submission. The reason is a quiet office. The finished report makes the benefit concrete. A short, relevant answer can also work. Avoid turning the example into a compulsory three-sentence formula.

| Time | Stage and picture | Sound and presenter | Learner action, feedback and transition |
| --- | --- | --- | --- |
| Before class | Lobby with desk calendar, room QR and microphone check | Low electric piano theme, Music control. Adult Tommy full body | Join, check English controls and microphone, then host starts |
| 0–1 | Opening. An empty calendar slot fills with “Before the first call” | Theme fades. Tommy in a suit, full body | Choose work, study or another routine as a frame |
| 1–3 | Warm-up. A simple name card | Tommy side shot. Silence during recording | Say hello and give a preferred name. Acknowledge without ranking |
| 3–5 | Jessica asks the question in a meeting room. Her question stays visible | Jessica in a suit. Tommy off. No background sound | Give a 15–25 second first answer without a model. Confirm submission |
| 5–8 | Dan gives both answers. Use the same outfit and neutral backdrop | Dan only. Tommy off. Silent background | Listen for a difference. Vote on the clearer answer, then discuss why |
| 8–11 | A blank note card asks what Dan did. Show no answer cues before playback | No presenter or music. Play the longer answer once for this coaching exercise | Choose an answer. Reveal the evidence and explain the distractor |
| 11–14 | Underline the reason, then the example. Keep both marked in the still version | Tommy narrates off screen. One soft page cue on reveal | Identify the detail that made the answer personal. Remove sample text |
| 14–17 | Quiet response card with the original question | No presenter, music or ticking | Answer again in your own words. Self-check for a reason or specific example |
| 17–21 | A new question appears. “When do you find it easiest to concentrate?” | Jessica asks, then leaves the screen. Silence for responses | Transfer to a new topic. Discuss an anonymous prepared example |
| 21–23 | Two concise coaching notes on a desk pad | Adult Tommy side shot, no music | Choose one adjustment to try tomorrow. No score or leaderboard |
| 23–24:30 | Q&A with a quiet timer | Tommy bust, English questions and replies, no music | Ask about the skill. Resolve the current question before closing |
| 24:30–26 | Recap with the next appointment on the calendar | Tommy full body, one completion cue and a short return of the theme after speech | Take away a fresh prompt for tomorrow |

## Visual, audio and implementation checklist

| Asset or capability | Direction | Status |
| --- | --- | --- |
| Adult cast | [Workplace library](../autoclass-workplace-poses.md), five adults, six poses, two outfits. Use one gesture per teaching point. Keep presenters away from the text. | Local artwork ready. New scenes and adult presenter treatment still required |
| Host and phone | Navy, warm white, teal, restrained amber. Readable editorial type, generous spacing, visible focus, 64px touch targets. Use “Record”, “Submit”, “Try again” and “View evidence”. Private feedback with a visible submitted state. | Proposed. Check English-only host, phone, Q&A and reports. Suppress childlike rewards, public scores and default character artwork for this course |
| Illustration | Adult training room, transit map, booking form, research slide and calendar. Move only the relevant mark, keep an equivalent still state. Hide all cues that disclose a listening answer. | Needs sourcing or production |
| Music and cues | Original understated electric piano and brushed percussion for arrival and close. A soft folder opening, page turn and brief resolved chord for entry, reveal and completion. No music during speech, listening, writing or recording. Silent timer. | Planned. Produce, review rights and log credits before use |
| Listening | Original scripts, accent review, matched volume, transcripts and answer evidence. Include unfamiliar speakers outside the regular cast. | Needs production. Add question-first playback for timed digital practice |
| Speaking | Open responses for personal answers. Use read-aloud only for optional pronunciation practice. No automated band claims. | Both phone recorders cap one clip at 30 seconds. The room limits text to 500 characters. Use a facilitator-timed pair activity for the long turn until continuous recording, transcription and private feedback are verified |
| Review | Test the pilot with adults on the web and React hosts plus a 390px phone. Check speaker identity, caption timing, muted audio, reduced motion and recording recovery. | Pending. Verify before scaling the series |

**Proposed first approval** Review the five voices with the same neutral sentence and the class 01 question. Then test class 01 with a small group. Use whether learners can give a relevant example on the fresh question to decide what to change before producing classes 02–08.
