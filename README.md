# Curling Clash

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/erikch07/curling-game/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/erikch07/curling-game/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

An original curling game built for the
[make.fun "Make the best curling game" bounty](https://make.fun/bounty/best-curling-game-20261228-2125).
You (red) face a CPU skip with a personality: **Nova the Surgeon**
(balanced), **Koda the Hammer** (hits everything, guards almost
nothing), or **Mira the Architect** (builds guards, draws tight).
Pick your sheet — **Aurora Night** (keen-curl and cross-drift ice),
**Glacier Classic**, or **Canyon Dusk** (fast and heavy ice) — then
draw to the button, guard your shot stone, take out the counters, and
sweep your stone home. The ice changes every end and the forecast is
shown before you throw: reading the sheet is part of the tactics. Your
opponent starts with the hammer, so you throw first — and the opening
Draw is pre-called: one drag-release (or one Space press) puts a stone
in the house. Three formats (Sprint 4×4, Classic 6×6, Championship
8×8), three difficulties (Rookie / Club / Champion), and one-tap shot
calls (Draw / Guard / Takeout) that preset aim, power and spin for
this end's ice. Every throw gets a result callout, and every skip has
opinions about the big ones. Short on time? Three called-shot puzzles
— Peel & Stay, Double Clear, Thread the Guard — give you one stone
and a declared target.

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
| Sheet / Opponent buttons | New match on that sheet / against that skip |
| Called shots buttons | One-stone puzzle, hand-aim only; `R` retries |

## Rules implemented

- Three sheets, three CPU skips, three formats (4×4, 6×6, 8×8) and three
  difficulties; teams alternate throws. Each sheet favours different ice:
  Aurora Night bends (keen curl, cross-drift), Canyon Dusk runs fast and
  heavy, Glacier Classic rotates through everything. End 1 is always
  standard ice, so the opening Draw lands the same everywhere.
- The **hammer** (last stone of the end) starts with your opponent, so you throw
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
  peeling your second stone, guarding on the line that covers the shot
  stone, drawing a second counter on the far side of the button. All
  three skips use the same ice-aware aim correction as your shot calls
  (curl, keen-curl and cross-drift priced in), sweep only when the stone
  is projected short, and add human-like error that shrinks with
  difficulty. Personality is parameterised on top: Nova's parameters are
  the tuned baseline; Koda and Mira trade takeout appetite, guard rate,
  pace and draw scatter around it — Koda peels almost anything and
  rarely guards, Mira guards early, draws tight and takes out only
  when it matters. Difficulties and personalities were tuned by
  whole-match simulation against a shot-call player policy (200 Sprint
  matches each).

## Source layout

`game/index.html` plus one classic script per responsibility under
`game/js/`: `config` (geometry, formats, difficulties, ice conditions,
sheets, opponents), `ice` (sheet rendering for all three sheets, aim
preview), `physics` (friction, curl, collisions, scoring), `ai`
(personality-parameterised draw/guard/takeout choice), `match` (end
flow, hammer, stats, result callouts, puzzle checks), `ui`, `input` (drag-to-throw,
shot calls, sheet/opponent pickers), `render`, `demo` (screenshot
staging).

## License

MIT — see `LICENSE`. All artwork is drawn in code; no commercial game assets.
