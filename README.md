# Desa Malam — Survival Game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/gshop0164-commits/survival-night-village/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/gshop0164-commits/survival-night-village/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A survival game about defending a small village through the night. By day you gather wood, stone and wheat, build fences, watch towers and farms; by night shadow wolves, bog imps and shades crawl out of the dark and attack the village. Keep fed, keep the fences standing, and survive until dawn.

## How to play

- **WASD / arrow keys** — move the villager
- **E or click** — gather from a nearby tree, rock, wheat patch or berry bush
- **1 / 2 / 3** — choose fence / watch tower / farm, then click the ground to build
- **Q** — eat a meal (restores hunger and a little health)
- **M** — mute sound
- **R** — play again after the run ends

Survive as many nights as you can. Towers shoot the creatures for you, fences slow them down, and ripe farms give wheat to eat. Hunger drains faster at night, and an empty belly eats your health.

## Play it

Static files, no build step, no network requests. Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```sh
cd game && python3 -m http.server 8000
```

Deterministic screenshot scenes: `?shot=start|play|night|end&seed=1`.

## Original work

All art is drawn in code on canvas, all sounds are synthesised with the Web Audio API, and the names are my own. Nothing is copied from a commercial game.
