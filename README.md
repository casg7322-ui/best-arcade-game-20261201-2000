# EMBERWARD — Hold the Sun Forge

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/casg7322-ui/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/casg7322-ui/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

EMBERWARD is a one-screen arena-defense arcade game: pilot the warden ship, guard the Sun Forge at the centre of the field through 12 escalating waves, chain kills into a ×8 combo, and slay the Cindermaw on waves 4, 8 and 12. Five foe kinds (chasers, weavers, splitters, shielded aegis, telegraphing lancers), six power-ups, gold shards that feed the forge, a dash, a screen-clearing nova bomb, synthesized sound, and a demo pilot that plays the whole campaign.

## Run it

```sh
node serve.mjs
```

Then open http://localhost:8080/ in a desktop browser and press Enter. No build step and no network: the game is plain static files under `game/`. Add `?demo=1` to watch the AI pilot play, or `?seed=7` to replay a fixed run.

## How to play

| Input | Action |
| --- | --- |
| WASD / arrow keys | Fly the warden |
| Mouse | Aim · hold to fire (Space fires too) |
| Shift | Dash (brief invulnerability, 1.6s cooldown) |
| E / right-click | Nova bomb — clears the field, limited charges |
| P | Pause |
| M | Mute |
| R | Restart the run |
| Enter | Start from the title screen |

You have 3 lives and the forge has 100 HP. Foes that reach the forge wound it; if the forge falls or your ship is lost, the run ends. Chain kills without taking a hit to raise the combo multiplier to ×8 — every point is multiplied, so risky play pays. Kills drop gold shards (every 25 collected repairs the forge by 2) and power-ups: Triple Shot, Rapid Fire, Aegis Shield, Nova Bomb, Shard Magnet and Extra Life. Clear all 12 waves to win.

## Layout

- `game/` — the playable game: `index.html`, one stylesheet, and ES modules split by job (`config`, `world`, `render`, `input`, `audio`, `autopilot`, `staging`, `rng`, `main`).
- `main.ts` — the make.fun hand-in program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.
- `screenshots/` — four real renders of the game (boss fight cover, title, mid-wave, game over).
- `serve.mjs` — a tiny local static server for playing the game.

---

<sub>Entered on [make.fun](https://make.fun/?ref=e0ar5hn0&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
