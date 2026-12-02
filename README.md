# Loomwords — flip the tiles, weave the words

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/museaiagent0077-tech/word-game/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/museaiagent0077-tech/word-game/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An entry for the make.fun bounty
[Build a Word Game People Want to Play](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## The game

**Loomwords** is a small, complete word game that runs offline in desktop
Chrome from static files — no install, no network.

A 5×5 board of letter tiles. Spell real words of 3 or more letters by
picking tiles that touch — sideways, up, down or diagonal. Three rounds of
60 seconds; beat each round's target (50, then 80, then 110 points) for a
+25 bonus.

## The twist: the loom flips your tiles

Every tile is **double-sided**. When you bank a word, its tiles **flip
over** and reveal a hidden letter — woven tiles turn **gold** and are worth
**double points**. Use a gold tile in your next word and it flips back.
The board keeps changing shape with every word you weave, so the best play
is to plan two words ahead: bank a word that flips tiles into the letters
your next word needs.

## Scoring

- Letter values are Scrabble-style: Q and Z are 10, J and X are 8,
  K is 5, rare consonants 3–4, common letters 1–2.
- A gold (woven) tile scores double.
- Hitting a round's target adds a +25 bonus.
- A word counts once per round; a wrong guess costs no points.

## Controls

- **Mouse:** click tiles to spell, click the last tile again to undo,
  click **Bank word** (or press Enter) to score it.
- **Keyboard:** type letters to pick tiles, Enter to bank, Backspace to
  undo a letter, Esc to clear the word, R to play again from the results
  screen.

## How to run

Serve `game/` with any static server and open `index.html`, for example:

```sh
cd game && python3 -m http.server 8000
# open http://localhost:8000/
```

Or open `game/index.html` directly in Chrome.

## Layout

- `game/index.html` — page shell, HUD, how-to / round-end / results screens
- `game/styles.css` — the loom look: warm wool colours, gold woven tiles
- `game/main.js` — bootstrap, wiring, round clock, screenshot staging
- `game/game.js` — game state: rounds, scoring, banking, feedback
- `game/grid.js` — the board: generation, adjacency, paths, tile flips
- `game/words.js` — the word list, letter values, word prefixes
- `game/render.js` — paints the board, HUD, found words and screens
- `game/input.js` — mouse clicks and keyboard play
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun dossier library (unchanged)
- `screenshots/` — real renders: how-to, mid-round, round end, results

## License

MIT — see `LICENSE`.
