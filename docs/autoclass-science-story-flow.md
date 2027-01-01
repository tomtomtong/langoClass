# Science trivia lessons as animated stories

Five topics, each as a Japanese, an English and a "Japanese teaching English" lesson (`autoclass-video/lessons/science-trivia-*.json`).
The facts, quizzes, polls, sentences and spelling are those of the December lessons; the stories, dialogue and drawings are new.

| Topic | Lead | Story |
|---|---|---|
| 1 Sea otters | Jessica | A night at the aquarium. Mocha drifts away, comes back to hold Lulu's hand, bangs shells on a rock, and wraps herself in seaweed when she is alone. |
| 2 Is a banana a berry? | Chris | A Berry Party with Bobo the parrot at the gate. Banana and tomato may come in, strawberry and raspberry may not, until Chris makes it a fruit party. |
| 3 Lightning | Ryan | One goal from winning, a storm comes. Everyone runs indoors, counts from flash to boom, waits 30 minutes, and Ryan scores under a rainbow. |
| 4 A day on Venus | Uncle Tommy | He wants a birthday that never ends and flies to Venus: a day longer than a year, 460 degrees, sunrise in the west. |
| 5 Taller in the morning | Dan | At the space museum a child of 120 cm gets a badge. Dan is a little short in the evening and tall enough in the morning. |

Pages, Japanese (13): warm-up, story 1, story 2, quiz 1, story 3, quiz 2, story 4, quiz 3, poll, three cards, recall question, open question, questions.
Pages, English and Japanese-English (16): warm-up, story 1, story 2, two words, quiz 1, say it, story 3, quiz 2, story 4, poll, quiz 3, two words, spelling race, say it, open question, questions.

## Drawings

- `public/autoclass-scenes/sci-1.js` to `sci-5.js`, shared parts in `sci-props.js`. No words in the pictures, only numbers and signs, so one drawing serves all three lessons.
- A story page is drawn once and made for two tongues (`sci1-s1-ja`, `sci1-s1-en`), because its acts follow the length of the spoken lines. The lengths are in `sci-data.js`, which is generated from the lessons: change a line of dialogue and the lengths must be made again. The Japanese-English lessons use the Japanese dialogue.
- A quiz picture comes per lesson (`-ja`, `-en`, `-je`): `CHOICES` in `sci-data.js` says which drawing each answer shows.
- `worker/autoclass-scenes.test.js` checks that the lengths and the answers agree with the lessons, and that each speaker lights up.

## Voices

Outside Cantonese the cast has no voices of its own. To pass the check on saving, every part carries one for now: in Japanese all of them are Uncle Tommy's own voice; in English Jessica has the girl and Ryan, Dan and Chris the boy from Little Gita, and Bobo has Uncle Tommy's. Choose voices before the lessons go live.

Lightning safety (30 minutes after the last thunder, indoors, not under a tree): US National Weather Service, weather.gov/safety/lightning-tips.

## Voices

Kobe picked these on 2 January 2027 from Inworld's own descriptions. Nobody has heard them in a lesson yet; the first play makes the recordings.

| Character | Japanese | English |
| --- | --- | --- |
| Jessica | Yui | Little Gita's girl voice |
| Ryan | Yuto | Avery |
| Dan | Sota | Archie |
| Chris | Riku | Little Gita's boy voice |
| 波波 (ポポ, Bobo) | Masaru | Pixie |
| Uncle Tommy | his own | his own |

Every character but Uncle Tommy has a `reasoningContext` in `cast`. Without one the line is read with Uncle Tommy's delivery note (`worker/ai.js`, `speakAsTommy`).
