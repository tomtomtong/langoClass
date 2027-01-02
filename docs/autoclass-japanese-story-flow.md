# 廣東話學日文 2, 4 and 5 as animated stories

The words, quizzes, polls, spelling races and speaking pages are those of the live lessons (read from the database on 2 January 2027). Four story
pages with dialogue are added to each lesson, and every word, quiz and poll answer has its own moving drawing.

| Lesson | Lead | Story |
|---|---|---|
| `japanese-2-numbers` | Jessica, with Ryan | A summer festival. She holds ticket four and can't follow the numbers Tommy 叔叔 calls out. She has five yen, Ryan has ten coins of ten, and they share the last fish-shaped cake under the fireworks. |
| `japanese-4-food` | Dan, with Chris | Dan knows one word, ごはん, so he gets a bowl of plain rice. Then he eats a whole lump of wasabi and asks for tea when he means water. |
| `japanese-5-travel` | Chris, with Jessica | The parrot 波波 is gone from its cage at the airport. A feather, a train roof and the station master lead to the hotel, where 波波 works at the desk. |

Each story uses the words of the part it stands beside, so the children need them to follow what happens.

## Drawings

- `public/autoclass-scenes/jp-2.js`, `jp-4.js` and `jp-5.js`, shared parts in `japan-props.js`. Lessons 1, 3 and 6 of the series have no drawings yet.
- `japan-data.js` holds the number of characters of each line and the answers of each quiz. Change a line of dialogue and its number must change too; `worker/autoclass-scenes.test.js` says which.
- The children use the long strips (`*-run.webp`), which `worker/autoclass-scene-pictures.js` loads before the first page.

## What changed in the old text

- Lesson 5 said 「三句好用嘅說話」 and then taught four; it now says four.
- The openings and closings speak of the story.

## Voices

The cast's own Cantonese voices, 波波 with Tommy 叔叔's. They also say the Japanese words, as in the old lessons. Nobody has listened to them yet.
