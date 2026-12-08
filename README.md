# LUMEN CUP — Ember Foxes vs Tide Herons

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/dunz72/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/dunz72/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete 2D top-down 5-a-side soccer game, played in the browser with no
libraries and no network: the Ember Foxes (orange) host the Tide Herons
(teal) in a 2:00 match under the lights. Both sides play real football —
passing, pressing, shooting, tackling, sprinting on stamina, and a keeper
who dives at shots — while the crowd bounces in the stands and erupts,
with confetti and a GOAL! banner, every time the ball crosses the line.

## Run it

```sh
node main.ts        # hands the entry in (see MAKEFUN_OUTPUT_DIR, default /output)
```

Or play it directly: serve `game/` with any static server and open
`index.html` in a desktop browser.

## Controls

- **WASD / arrows** — move the ringed Fox (auto-switches to the Fox nearest the ball)
- **Shift** — sprint (drains stamina)
- **Space** — pass to the most open teammate
- **X** — shoot at goal (the shot rises)
- **Enter** — kick off · **R** — play again after full time

## What is inside

- `game/` — the playable game, vanilla JS canvas, one job per file:
  `config`, `random`, `input`, `pitch`, `player`, `ai`, `ball`,
  `render`, `shots` (deterministic staging for the screenshots), `main`.
- `screenshots/` — four real renders of the game's own code: cover,
  attack, duel, goal.
- `main.ts` — the entrypoint: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` with the kit's
  `buildDossier` (Node standard library only).

Made for the [LUMEN CUP bounty](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) on make.fun.
