# Wardens of the Sunken Bell

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/abyc2255/tactics-game-1214/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/abyc2255/tactics-game-1214/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

An entry for the [make.fun "Make the best turn-based tactics game" bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).

**Wardens of the Sunken Bell** is a complete turn-based tactics game that runs
offline in a desktop browser from static files — no network request, no build
step. Four wardens (Bell Blade, Reed Archer, Ember Scribe, Tide Cleric) hold a
drowned causeway across three campaign maps against salt husks, brine
spitters, chain brutes and the Bell Wraith. The grid matters: reedwood and
ruins grant cover, bell hills stretch ranged shots, floodwater blocks the way,
and the Sunken Bell itself can be cracked by foes who reach it — lose the Bell
and the tide wins. Every warden has a cooldown special (Sunder, Cross Volley,
Ember Nova, Sanctuary), attacks show a damage/hit/counter forecast before you
commit, burning foes tick down each round, and survivors level up between
maps. Victories are star-rated on turns, survivors and the Bell's health.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` from any static file server.

## Controls

- **Click a warden** — blue tiles are reachable (terrain costs apply)
- **Click a red-framed foe** — attack; hover first for the forecast
- **Click a green-framed ally** — the Tide Cleric mends them
- **Special / Wait / Undo move** — buttons in the side panel
- **E or End Turn** — hand the round to the flood; **Tab** cycles wardens

## Layout

- `game/index.html` — the page and canvas
- `game/src/data.js` — terrain, classes, the three maps
- `game/src/state.js` — battle construction and end conditions
- `game/src/rules.js` — movement, ranges, forecasts, combat, specials
- `game/src/ai.js` — the enemy phase planner
- `game/src/render.js` — board, units, highlights, panel, overlays
- `game/src/main.js` — input, turn flow, sound, screenshot scenes
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes the dossier with `vendor/makefun-game.ts`
