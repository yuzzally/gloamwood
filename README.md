# gloamwood

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/yuzzally/gloamwood/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/yuzzally/gloamwood/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

GLOAMWOOD — a complete 2D survival game in a pine valley for make.fun's `best-survival-game-20261130-2200` bounty ($100). Gather wood, stone and berries by day, craft a campfire, torch, walls, an axe and bandages, and survive the nights when shadow wolves hunt — they fear firelight, but hunger and cold will kill you too.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No network, no build step.

- **WASD / arrows** — walk. **Click** — chop a pine, mine a boulder, pick berries, or swing at a wolf in range.
- **1** Campfire (5 wood + 3 stone) · **2** Torch (2 wood) · **3** Wood wall (6 wood) · **4** Axe (3 wood + 2 stone) · **5** Bandage (2 berries)
- **E** eat a berry · **Q** eat meat · **C** cook meat at a lit fire · **F** feed a fire wood · **T** light a torch · **Space** swing · **P** pause · **M** mute · **H** help · **R** restart after game over

Daylight is for gathering. At dusk the pack arrives: wolves circle firelight and will not cross it, but they chew through walls and bite anything caught in the dark. A lit torch buys a small circle of safety. Cooked meat restores far more hunger than raw, and a full belly slowly heals you. Survive as many nights as you can.

## Run it

```sh
node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `vendor/makefun-game.ts` (unchanged). Set `MAKEFUN_OUTPUT_DIR` to choose where it writes.

## Files

- `game/index.html` + `game/src/` — the game, plain ES modules, no library
- `screenshots/` — 4 real renders of the game (day gathering, night at the fire, the walled camp, the night fight)
- `main.ts` — the hand-in program
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `LICENSE` — MIT

---

<sub>Entered on [make.fun](https://make.fun/?ref=fsk7668w&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
