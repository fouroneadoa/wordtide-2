# WORDTIDE v2 — the tide brings letters, build words before they sink

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/fouroneadoa/wordtide-2/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/fouroneadoa/wordtide-2/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A small, complete, original word game that runs in desktop Chrome from
this repository with no install and no network. The tide brings letters;
build words before they sink.

## The game

Seven tides of 45 seconds. Twelve letters a tide, each sinking on its own
clock — vowels 20s, consonants 12s, rare J/Q/X/Z 6s (twice as fast in a
storm). Type a word, Enter to play it. Every word after the first must
share a letter with the last: ROLL = letter values x word length x chain
x tide. The chain grows +1 per linked word, up to x10.

Three priced decisions end every tide: BANK (take it safe), DOUBLE
(double the tide — lost if the next tide scores under 100), SWAP (-50:
trade 3 sunk letters for 3 fresh ones).

The twist is ADRIFT: the first rare letter you pass up stays. It comes
back next tide worth x2 — but it sinks in 3 seconds. Grab it adrift and
bank double. Let it go under adrift and it drags -2x its doubled value
and snaps the chain.

3,164 words. 7 tides. 3 priced decisions a tide. One stacked chain, one
adrift letter, one receipt that adds up.

## Play

Serve `game/` with any static server and open `index.html`, or:

```
node serve.ts
```

then open http://localhost:8080. Keyboard: type letters, Enter to play,
Backspace to undo, G to grab, B/D/S for the end-of-tide decisions, H for
the how-to screen. Every button works with the mouse too.

## Screenshots

`screenshots/` holds 4 real renders of the game: the cover (tide 7, the
adrift J sinking, GRAB +500 vs LET IT SINK -1,000 + chain snaps), the hard
frame (the adrift J went under, the chain snapped), the how-to screen,
and the final receipt (raw 177,225 - sunk 17,220 - drag 1,000 + DOUBLE
+55,725 - SWAP 50 = 214,680).

## Entry

Built for the make.fun word-game bounty
(u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01). The program
`main.ts` hands the game in: it copies `game/` and `screenshots/` to
`/output` and writes `/output/dossier.json`.

## License

MIT — see LICENSE.
