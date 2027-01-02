/* Curling Clash — ai.js
   CPU skip choice: draw / guard / takeout, shaped by difficulty
   (execution error) and opponent personality (config.js OPPONENTS).
   Classic script, loaded in order by index.html; no modules, no network. */
// ================================================================
//  CPU opponent
// ================================================================
function aiChooseThrow() {
  const opp = opponent();
  const inHouse = houseStones()
    .map(s => ({ s, d: Math.hypot(s.x - HOUSE_X, s.y - CENTER_Y) }))
    .sort((a, b) => a.d - b.d);
  const playerBest = inHouse.find(e => e.s.team === 0);
  const cpuBest = inHouse.find(e => e.s.team === 1);
  let tx = HOUSE_X, ty = CENTER_Y, extraSpeed = 0, label = "draw to the button";

  const counting = cpuBest && (!playerBest || cpuBest.d < playerBest.d);
  const guardUp = stones.some(o => o.team === 1 && !o.dead &&
    o.x > HOG_X && o.x < HOUSE_X - RING.outer && Math.abs(o.y - CENTER_Y) < 70);
  if (playerBest && (!cpuBest || playerBest.d < cpuBest.d) &&
      Math.random() < Math.min(1, difficulty.takeout * opp.takeoutMul)) {
    // takeout: hit the player's counting stone with pace to spare
    tx = playerBest.s.x; ty = playerBest.s.y; extraSpeed = opp.pace; label = "takeout";
  } else if (counting && playerBest && playerBest.d < opp.peelRing &&
             stonesLeft(1) > 1 && Math.random() < Math.min(1, difficulty.takeout * opp.takeoutMul)) {
    // peel the player's second stone before it becomes a multi-point end
    tx = playerBest.s.x; ty = playerBest.s.y; extraSpeed = opp.pace; label = "takeout";
  } else if (counting && stonesLeft(1) > 1 && !guardUp &&
             Math.random() < Math.min(1, difficulty.guard * opp.guardMul)) {
    // one guard, on the hack-to-shot-stone line so it covers the shot
    // stone; a second guard just wastes a stone that could count
    tx = HOG_X + opp.guardOffset;
    ty = HACK.y + (cpuBest.s.y - HACK.y) * (tx - HACK.x) / Math.max(60, cpuBest.s.x - HACK.x);
    label = "guard";
  } else if (counting) {
    // draw a second counter on the far side of the button from the
    // shot stone, spread out so one takeout cannot clear both
    tx = 2 * HOUSE_X - cpuBest.s.x + gauss(difficulty.weightErr * 400 * opp.drawScatter);
    ty = 2 * CENTER_Y - cpuBest.s.y + gauss(difficulty.weightErr * 750 * opp.drawScatter);
    label = "draw for two";
    const dc = Math.hypot(tx - HOUSE_X, ty - CENTER_Y);
    if (dc > 62) { tx = HOUSE_X + (tx - HOUSE_X) * 62 / dc; ty = CENTER_Y + (ty - CENTER_Y) * 62 / dc; }
  } else {
    // draw: aim near the button; target scatter scales with the
    // difficulty's weight error and the skip's draw precision
    tx = HOUSE_X + gauss(difficulty.weightErr * 800 * opp.drawScatter);
    ty = CENTER_Y + gauss(difficulty.weightErr * 1500 * opp.drawScatter);
  }

  const spin = Math.random() > 0.5 ? 1 : -1;
  // same ice-aware aim correction the player's shot calls use, then
  // human-like execution error on line and weight
  const called = aimAtTarget(tx, ty, extraSpeed, spin);
  const angle = called.angle + gauss(difficulty.angleErr);
  const speed = clamp(called.speed * (1 + gauss(difficulty.weightErr)),
                      MIN_POWER, MAX_POWER);
  // sweepers only work when the stone is projected short of its target;
  // a stone already carrying to the house is left alone
  const rest = simulateShot(angle, speed, spin, false);
  const sweep = rest.x < tx - 12;
  return { angle, speed, spin, label, sweep };
}
