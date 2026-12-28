# CARVELIGHT

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/Kikuk00/makefun-best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/Kikuk00/makefun-best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Sweeping carves glowing rivers into the ice, and every later stone rides the rivers you carved.**

A complete curling game in the browser: top-down pebbled sheet, painted house, red and yellow
stones, brush trails that stay in the ice as glowing channels, and the end, hammer and score
always on screen.

- 4 ends, 16 stones an end, 4 shot calls (draw, guard, freeze, takeout), 3 rival skips
- Real physics: weight, handle curl that bites late, sweeping that holds the line and carries
  the stone, equal-mass collisions for takeouts, raises, freezes and runbacks
- The twist is mechanical: sweeping lays a river segment by segment; any later stone crossing
  a river is steered along it and runs faster on the polished bed — yours or the rival's
- Free guard zone, hog-line rule, hammer passing, blank ends, extra end if tied
- The rival skip simulates a fan of candidate shots with the same physics before choosing
- Generated WebAudio sound: granite clacks, brush hiss, stone rumble, end chimes

## Play

Open `game/index.html` in a desktop browser (no network, no build step), or serve the folder:

```
node serve.ts   # if present, else any static server pointed at game/
```

Mouse aims, wheel sets weight, A/D choose the handle, click releases. Hold SPACE (or the mouse)
to sweep and carve; lean with A/D to bend a sliding stone. Keys 1–4 pick a shot call, 5–7 pick
the rival skip on the title screen, F fast-forwards.

Screenshot showcases: `game/index.html?shot=cover`, `?shot=aim`, `?shot=takeout`, `?shot=score`.

## Structure

- `game/src/config.js` — sheet, teams, shot calls, rival skips
- `game/src/channels.js` — carved rivers and the steering they exert
- `game/src/physics.js` — friction, curl, sweeping, collisions, scoring, prediction
- `game/src/ai.js` — the rival skip's call choice and shot simulation
- `game/src/render.js` — rink, house, rivers, stones, brush, scoreboard
- `game/src/audio.js` — generated WebAudio sound
- `game/src/demo.js` — deterministic screenshot states
- `game/src/main.js` — match flow and input
- `main.ts` — hands in game/, screenshots/ and dossier.json via `vendor/makefun-game.ts`

MIT licensed.
