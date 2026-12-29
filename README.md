# Curling Clash

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/erikch07/curling-game/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/erikch07/curling-game/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

An original, single-file curling game built for the
[make.fun "Make the best curling game" bounty](https://make.fun/bounty/best-curling-game-20261228-2125).
You (red) play a 4-end match against a CPU opponent (blue): draw to the
button, guard your shot stone, take out the opponent's counters, and sweep
your stone home.

![Cover](screenshots/1-cover.jpg)

## Play

Open `game/index.html` in desktop Chrome (or any modern browser). That's it —
no build step, no server, no network requests, no external assets.

## Controls

| Input | Action |
|---|---|
| Drag back from the stone, release | Aim (dotted line previews the path) and throw |
| Hold mouse button while your stone slides | Sweep — stone goes farther and curls less |
| `←` / `→` | Adjust aim angle |
| `↑` / `↓` | Adjust power (tick on the meter = draw weight to the button) |
| `Q` / `E` or the Spin buttons | Left / right curl |
| `Space` | Throw with current aim settings |
| Hold `S` | Sweep |
| `R` | Restart match |

## Rules implemented

- 4 stones per team per end, 4 ends; teams alternate throws.
- The **hammer** (last stone of the end) starts with you; the team that scores
  an end gives the hammer to the opponent. A blank end keeps the hammer.
- Only the team with the stone closest to the button scores — one point for
  every stone closer than the opponent's best. Counting stones get a gold halo.
- Stones that stop short of the hog line without touching another stone are
  removed; stones past the back line or into the boards are out of play.
- Tied after 4 ends? An extra end decides it.

## Physics model

- **Ice friction** is a constant deceleration, so draw weight follows
  `v = √(2·a·d)` — the same relation the CPU uses.
- **Curl**: a spinning stone gets lateral acceleration perpendicular to its
  velocity, growing as the stone slows — most of the bend happens late in the
  slide, like real ice.
- **Sweeping** drops friction and cuts curl, with brush marks and ice spray.
- **Collisions** are equal-mass, near-elastic (restitution 0.92) with spin
  transfer, sub-stepped so fast takeouts can't tunnel through stones.
- **CPU** reads the house each throw and picks a draw, guard, or takeout,
  aims off-line to allow for curl drift, and adds human-like error.

## License

MIT — see `LICENSE`. All artwork is drawn in code; no commercial game assets.
