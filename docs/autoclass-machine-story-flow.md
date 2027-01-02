# Machine lessons as animated stories

The four lessons of 日常機械研究所 and the two washing machine lessons, in Cantonese. The facts, quizzes, polls, teaching cards and the pages with the
working model are those of the live lessons (read from the database on 2 January 2027); the stories, dialogue and new drawings are added around them.

| Lesson | Lead | Story |
|---|---|---|
| `machine-lab-1-claw` | Dan | His last token, and the claw lets go again. Uncle Tommy opens the machine, and Dan builds one of cardboard with Bobo as the prize. |
| `machine-lab-2-vending` | Ryan | He is small enough to walk through the drink machine, which talks. Never shake, kick or reach into one. |
| `machine-lab-3-fridge` | Jessica | She is the fridge's doctor: a lorry carries the heat out, and hot soup waits until it is lukewarm. |
| `machine-lab-4-microwave` | Chris | Glasses that show the water in his rice: it dances, and it gets hot. No metal bowls. |
| `washing-machine-demo` | Tommy 叔叔 and 陳太 | For older learners. Her machine jumps because of one wet quilt, and the pump filter gives back her husband's shirt button. |
| `lmxpu3wqbn00` | Ryan | His football shirt must be clean tomorrow. The belt is off; the children play motor, belt and drum. |

## Drawings

- `public/autoclass-scenes/lab-1.js` to `lab-4.js` and `wash.js` (`wash-*` and `drum-*`), shared parts in `lab-props.js`. The teaching cards of the four labs stay in `machines.js`.
- `machine-story-data.js` holds the number of characters of each line and the answers of each quiz. Change a line of dialogue and its number must change too; `worker/autoclass-scenes.test.js` says which.
- A story page returns `turnTimes`, so that each act waits for its line to be said.

## What changed in the old text

- The card on 1908 says that many people take the Thor for the first electric washing machine; other makers claim an earlier year.
- `lmxpu3wqbn00` had `tourFocus` names that the washer model doesn't have, so the lesson no longer passed the check on saving. They are left out. Its quiz now answers wrong choices.

## Voices

The cast has its own Cantonese voices. Two are stand-ins that nobody has heard yet: 汽水機 `OjkyUe8dIihIFvOisuvM` and 陳太 `zkYOlpu35Uz1kmuazAAC`.
