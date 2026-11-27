# turkey-run

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/jacksmith20220712-ai/turkey-run/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/jacksmith20220712-ai/turkey-run/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Gobble's Great Escape — a turkey escape game. Thanksgiving morning, the farmer wants dinner, and you are dinner. Run 1000 m from the farmyard, through the barn and the kitchen, to the forest gate: jump the fences, the hay bales and the oven, dodge the falling carving knives and the farmer's thrown ones, hide in the haystacks when he gets close, and grab the corn on the way. Three lives, a farmer who never stops chasing, and stages that get faster and denser as you run.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests: the game is plain static files under game/.

Controls: Space / click to jump (again mid-air to flap), Down near a haystack to hide, P to pause, M for sound, R to restart after the end.

## How it is built

- `main.ts` — the hand-in program: copies game/ and screenshots/ to /output and writes dossier.json with the vendored make.fun library.
- `game/index.html` + `game/src/` — the game itself, plain canvas JavaScript with no libraries: `world.js` (simulation), `render.js` (all vector art, HUD, title and end screens), `input.js`, `audio.js` (synthesised WebAudio sounds), `shots.js` (deterministic screenshot scenes), `config.js` and `random.js`.
- `screenshots/` — four real renders of the game: a run in the farmyard, the title screen, a run in the kitchen, and the end screen.

---

<sub>Entered on [make.fun](https://make.fun/?ref=ha9rg6tw&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
