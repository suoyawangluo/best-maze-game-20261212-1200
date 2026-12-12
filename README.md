# best-maze-game-20261212-1200

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/suoyawangluo/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/suoyawangluo/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**Emberdeep — Lantern Maze.** You are a lantern keeper descending five
procedurally generated mazes toward the dawn portal. The map fills only
where your light has been, wrong turns burn lantern oil and time, and
from depth 2 the exit route is barred by a locked gate whose sun-key
hides in a dead end behind you.

- **Complete run, timed and counted:** depth, time, steps, gems and score
  are always on screen; every depth ends with a full run summary.
- **Tools change the route:** chalk X marks for tried corridors (mouse
  click), ember flares that reveal halls around the cursor, and an
  oil-burning lantern dash.
- **Depth with a reason:** each depth is larger, darker, shorter on oil
  and patrolled by more sentries; touching one costs oil and +5 seconds.
- **Original everything:** art, names and procedural WebAudio sound are
  drawn and synthesised in code; no libraries, no network requests.

Controls: WASD / arrows to move, Shift to dash, mouse click for chalk,
F or right-click for a flare, C to chalk your tile, P to pause, R to
restart the depth.

## Run it

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

Hand in / verify the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=xxbm6cca&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
