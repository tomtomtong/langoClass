# The Christmas lessons as an animated story

Four lessons tell one story, each in its own language: `christmas-cantonese`, `christmas-english`, `christmas-japanese` (Cantonese teaching Japanese,
`yj` in the code) and `christmas-japanese-english` (Japanese teaching English, `je`). The words, quizzes, speaking pages and spelling races are those of the
live lessons (read from the database on 2 January 2027). The three old story pages get a cast and dialogue, and a fourth one ends the story.

1. **The bag.** On Christmas Eve, Ryan catches the bag that falls from Santa's sleigh. Santa is shivering: his warm things are inside.
2. **The new reindeer.** The reindeer's shining antlers go dark with a cold. Ryan puts on antlers and has to train first.
3. **The melting snowman.** A warm wind melts the children's snowman. They build him again with blue lamps for eyes, a carrot, yellow gloves and red buttons.
4. **Lights on.** In the fog, his three eyes show the way. The presents get home, and Santa gives Ryan his red hat.

## Our own reindeer and snowman

The old lessons used Rudolph and Frosty, who belong to others. They are replaced by our own: 叮叮 / Jingle / ジングル, whose antlers carry lamps, and
圓圓 / Roly / ローリー, who wears a bucket. Don't bring the old names back.

## Drawings

- `public/autoclass-scenes/xmas-story.js`, shared parts in `xmas-props.js`. They hold no words, so one drawing serves all four lessons. The story pages and the quizzes are made once for each lesson, because their timing and answers differ.
- `xmas-data.js` holds about how long each line takes to say and the answers of each quiz. Change a line of dialogue and its number must change too; `worker/autoclass-scenes.test.js` says which.
- The older `xmas-*` drawings in `christmas.js` stay, because the lessons now live in the database still use them.

## Voices

Cantonese: the cast's own voices, Santa with Tommy 叔叔's and the snowman with Dan's. English and Japanese: the set chosen for the science lessons, Santa
with Uncle Tommy's and the snowman with Dan's. Nobody has listened to them yet.
