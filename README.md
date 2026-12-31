# Curling Clash

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/erikch07/curling-game/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/erikch07/curling-game/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

An original curling game built for the
[make.fun "Make the best curling game" bounty](https://make.fun/bounty/best-curling-game-20261228-2125).
You (red) play against CPU skip Nova (blue): draw to the button, guard your
shot stone, take out the opponent's counters, and sweep your stone home.
Nova starts with the hammer, so you throw first — and the opening Draw is
pre-called: one drag-release (or one Space press) puts a stone in the house.
Pick a format (Sprint 4 ends × 4 stones, Classic 6×6, Championship 8×8) and
a difficulty (Rookie / Club / Champion), or tap a shot call — Draw, Guard,
Takeout — to preset aim, power and spin for this end's ice. The ice changes
every end (standard, fast, heavy, cross-drift, keen curl) and the forecast
is shown before you throw: reading the sheet is part of the tactics, and
sweeping fights the drift. Every throw gets a result callout, and Nova has
opinions about the big ones.

![Cover](screenshots/1-cover.jpg)

## Play

Open `game/index.html` in desktop Chrome (or any modern browser). That's it —
no build step, no server, no network requests, no external assets.

## Controls

| Input | Action |
|---|---|
| Drag back from the stone, release | Aim (dotted line previews the path) and throw; a short drag cancels |
| Hold mouse button while your stone slides | Sweep — stone goes farther and curls less |
| `←` / `→` | Adjust aim angle |
| `↑` / `↓` | Adjust power (tick on the meter = draw weight to the button) |
| `Q` / `E` or the Spin buttons | Left / right curl |
| `Space` | Throw with current aim settings |
| Hold `S` | Sweep |
| `R` | Restart match |

## Rules implemented

- Three formats (4×4, 6×6, 8×8) and three CPU difficulties; teams alternate throws.
- The **hammer** (last stone of the end) starts with Nova, so you throw
  first; the team that scores an end gives the hammer to the opponent.
  A blank end keeps the hammer.
- Only the team with the stone closest to the button scores — one point for
  every stone closer than the opponent's best. Counting stones get a gold halo.
- Stones that stop short of the hog line without touching another stone are
  removed; stones past the back line or into the boards are out of play.
- Tied after the last end? An extra end decides it.

## Physics model

- **Ice friction** is a constant deceleration, so draw weight follows
  `v = √(2·a·d)` — the same relation the CPU uses.
- **Curl**: a spinning stone gets lateral acceleration perpendicular to its
  velocity, growing as the stone slows — most of the bend happens late in the
  slide, like real ice.
- **Sweeping** drops friction and cuts curl, with brush marks and ice spray.
- **Collisions** are equal-mass, near-elastic (restitution 0.92) with spin
  transfer, sub-stepped so fast takeouts can't tunnel through stones.
- **CPU** reads the house each throw and picks a draw, guard, or takeout —
  peeling your second stone, guarding on the line that covers her shot
  stone, drawing a second counter on the far side of the button. She uses
  the same ice-aware aim correction as your shot calls (curl, keen-curl
  and cross-drift priced in), sweeps only when her stone is projected
  short, and adds human-like error that shrinks with difficulty.
  Difficulties were tuned by whole-match simulation against a shot-call
  player policy (200 Sprint matches each).

## Source layout

`game/index.html` plus one classic script per responsibility under
`game/js/`: `config` (geometry, formats, difficulties, ice conditions),
`ice` (sheet rendering, aim preview), `physics` (friction, curl,
collisions, scoring), `ai` (Nova's draw/guard/takeout choice), `match`
(end flow, hammer, stats), `ui`, `input` (drag-to-throw, shot calls),
`render`, `demo` (screenshot staging).

## License

MIT — see `LICENSE`. All artwork is drawn in code; no commercial game assets.
