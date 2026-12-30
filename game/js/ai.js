/* Curling Clash — ai.js
   CPU skip Nova: draw / guard / takeout choice by difficulty.
   Classic script, loaded in order by index.html; no modules, no network. */
// ================================================================
//  CPU opponent
// ================================================================
function aiChooseThrow() {
  const inHouse = houseStones()
    .map(s => ({ s, d: Math.hypot(s.x - HOUSE_X, s.y - CENTER_Y) }))
    .sort((a, b) => a.d - b.d);
  const playerBest = inHouse.find(e => e.s.team === 0);
  const cpuBest = inHouse.find(e => e.s.team === 1);
  let tx = HOUSE_X, ty = CENTER_Y, extraSpeed = 0, label = "draw to the button";

  if (playerBest && (!cpuBest || playerBest.d < cpuBest.d) && Math.random() < difficulty.takeout) {
    // takeout: hit the player's counting stone with pace to spare
    tx = playerBest.s.x; ty = playerBest.s.y; extraSpeed = 185; label = "takeout";
  } else if (cpuBest && (!playerBest || cpuBest.d < playerBest.d) && Math.random() < difficulty.guard) {
    // guard in front of the house to protect the shot stone
    tx = HOG_X + 95 + Math.random() * 40; ty = CENTER_Y + (Math.random() * 70 - 35);
    label = "guard";
  } else {
    // draw: aim a touch past the button, offset from traffic
    tx = HOUSE_X + gauss(16); ty = CENTER_Y + gauss(30);
  }

  const spin = Math.random() > 0.5 ? 1 : -1;
  const d = Math.hypot(tx - HACK.x, ty - HACK.y);
  // speed so friction stops the stone at the target (plus takeout pace)
  let v = Math.sqrt(2 * iceFriction(false) * d + extraSpeed * extraSpeed); // Nova reads the ice too
  // aim off-line to allow for curl drift, then add human-like error
  const drift = spin * clamp(d / 26, 8, 30);
  let angle = Math.atan2((ty - drift) - HACK.y, tx - HACK.x) + gauss(difficulty.angleErr);
  v *= 1 + gauss(difficulty.weightErr);
  return { angle, speed: clamp(v, MIN_POWER, MAX_POWER), spin, label };
}
