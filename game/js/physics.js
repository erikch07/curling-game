/* Curling Clash — physics.js
   Friction, spin curl, sweeping, stone collisions, scoring rules.
   Classic script, loaded in order by index.html; no modules, no network. */
// ================================================================
//  Physics: friction, curl, collisions
// ================================================================
function stepPhysics(dt) {
  const active = stones.find(s => s.moving);
  const isSweeping = active && (
    (active.team === 0 && sweeping) ||
    (active.team === 1 && active.aiSweep && speedOf(active) < 190)
  );

  for (const s of stones) {
    if (s.dead || speedOf(s) === 0) continue;
    const sp = speedOf(s);
    const swept = isSweeping && s === active;
    const friction = iceFriction(swept);
    // curl: lateral acceleration, strongest late in the slide;
    // sweeping straightens the stone out (less curl)
    const curlA = s.spin * CURL * (ice.curlMul || 1) * clamp(1.25 - sp / 320, 0.25, 1.25) * (swept ? 0.35 : 1);
    const ux = s.vx / sp, uy = s.vy / sp;
    s.vx += (-ux * friction - uy * curlA) * dt;
    s.vy += (-uy * friction + ux * curlA + (swept ? ice.drift * 0.4 : ice.drift)) * dt; // sweeping fights the drift
    if (speedOf(s) < STOP_SPEED || (s.vx * ux + s.vy * uy) <= 0) { s.vx = 0; s.vy = 0; }
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.angle += s.spin * dt * clamp(sp / 160, 0.25, 1.6); // handle rotation
    if (swept) { // brush marks + ice spray while sweeping
      sweepTrail.push({ x: s.x + 26, y: s.y, life: 1 });
      for (let i = 0; i < 3; i++) particles.push({
        x: s.x + 20 + Math.random() * 14, y: s.y + (Math.random() * 26 - 13),
        vx: 30 + Math.random() * 70, vy: (Math.random() - 0.5) * 90, life: 0.5 + Math.random() * 0.4,
      });
    }
  }

  // stone-to-stone collisions: equal mass, near-elastic, with a
  // little spin transfer so takeouts feel alive
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j];
    if (a.dead || b.dead) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d === 0 || d >= STONE_R * 2) continue;
    const nx = dx / d, ny = dy / d, overlap = STONE_R * 2 - d;
    a.x -= nx * overlap / 2; a.y -= ny * overlap / 2;
    b.x += nx * overlap / 2; b.y += ny * overlap / 2;
    const p = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; // closing speed
    if (p > 0) {
      const e = 0.92, impulse = p * (1 + e) / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.touched = b.touched = true;
      const spinKick = clamp(p / 220, 0, 1);
      b.spin = clamp(b.spin + (Math.random() > 0.5 ? 1 : -1) * spinKick * 0.5, -1, 1);
      a.spin = clamp(a.spin * 0.6, -1, 1);
      if (p > 25) { clickSound(clamp(p / 320, 0.1, 1)); burst((a.x + b.x) / 2, (a.y + b.y) / 2, 8); }
    }
  }

  // out of play: past the back line or into the boards
  for (const s of stones) {
    if (!s.dead && (s.x - STONE_R > BACK_X + 26 || s.y < 30 || s.y > H - 30 || s.x < 24)) {
      s.dead = true; s.vx = s.vy = 0;
    }
  }
}

function burst(x, y, n) {
  for (let i = 0; i < n; i++) particles.push({
    x, y, vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160,
    life: 0.35 + Math.random() * 0.35,
  });
}

// ================================================================
//  Scoring (real curling rules)
// ================================================================
function houseStones() {
  return stones.filter(s => !s.dead &&
    Math.hypot(s.x - HOUSE_X, s.y - CENTER_Y) - STONE_R <= RING.outer);
}
function scoreEnd() {
  // Only the team with the stone closest to the button scores,
  // one point per stone closer than the opponent's best.
  const inHouse = houseStones()
    .map(s => ({ s, d: Math.hypot(s.x - HOUSE_X, s.y - CENTER_Y) }))
    .sort((a, b) => a.d - b.d);
  stones.forEach(s => s.counting = false);
  if (!inHouse.length) return { team: -1, points: 0 };
  const winner = inHouse[0].s.team;
  const oppBest = inHouse.find(e => e.s.team !== winner);
  const limit = oppBest ? oppBest.d : Infinity;
  let points = 0;
  for (const e of inHouse) if (e.s.team === winner && e.d < limit) { points++; e.s.counting = true; }
  return { team: winner, points };
}
function liveCount() { // who is counting right now (for the status line)
  const r = scoreEnd();
  return r.points ? `${TEAM[r.team].name} counting ${r.points}` : "House is empty";
}
