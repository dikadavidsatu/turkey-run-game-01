# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/dikadavidsatu/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/dikadavidsatu/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Dash** — an original turkey escape game. Thanksgiving is coming and the farmer is coming faster: run 1500 m from the farmyard to the forest, jumping fences, hay bales and the farmer's brick oven, sliding under swinging carving knives, dodging knives dropped from above, and grabbing corn, golden feathers and hearts along the way. Three lives, a farmer who closes in every time you stumble, and a forest gate at the end — get caught and you're dinner; escape and you're free.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080/ — plain static files, no network request, desktop Chrome. Keyboard (Space to jump, double-jump in the air, Down to slide, ← → to dodge) or mouse (click to jump, on-screen JUMP / SLIDE buttons). P pauses, M mutes the synthesized sound effects.

## How it plays

- **Title screen** — the turkey jogs in place while the farm scrolls by; press Space or click to run.
- **The run** — speed and obstacle density ramp with distance. Fences and hay bales are jumped, the oven needs a well-timed (sometimes double) jump, mud puddles slow you down and let the farmer close in, falling knives are telegraphed with a warning, and swinging knives must be slid under.
- **HUD** — score, best, distance to the forest gate, lives (hearts), and a farmer-gap meter.
- **End screens** — *CAUGHT!* when the farmer catches you, *ESCAPED!* with a score bonus when you reach the forest. R or click runs again.

## Build

- `game/` — the game: `index.html` + ES modules under `game/src/` (simulation in `world.js`, all art drawn in code in `render.js`, synthesized WebAudio in `audio.js`). No libraries, no assets, no network.
- `main.ts` — Node 22 program that copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — real renders of the game's own code, staged deterministically with `?shot=start|play|end|win&seed=N`.
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=vyqgkf3p&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
