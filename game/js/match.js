/* Curling Clash — match.js
   End flow, throw order, hammer, stats, win check.
   Classic script, loaded in order by index.html; no modules, no network. */
// ================================================================
//  Match flow
// ================================================================
function startEnd() {
  ice = iceForEnd(endNo); // the sheet changes every end — read the forecast
  const report = document.getElementById("iceReport");
  if (report) report.innerHTML = `<b>Ice:</b> ${ice.name} — ${ice.note}`;
  stones = []; sweepTrail = []; particles = [];
  throwOrder = [];
  for (let i = 0; i < STONES_PER_END * 2; i++)
    throwOrder.push(i % 2 === 0 ? 1 - hammer : hammer); // hammer throws last
  throwIdx = 0;
  beginTurn();
}
function beginTurn() {
  sweeping = false; mouseSweep = false; dragging = null;
  if (currentTeam() === 0) {
    phase = "aim";
    aim.angle = 0;
    setStatus(`End ${endNo} — your throw`,
      `${stonesLeft(0)} stone${stonesLeft(0) > 1 ? "s" : ""} left · ${liveCount()} · hammer: ${TEAM[hammer].name}`);
  } else {
    phase = "ai"; aiTimer = 0.9;
    setStatus(`End ${endNo} — Nova is thinking…`,
      `${stonesLeft(1)} stone${stonesLeft(1) > 1 ? "s" : ""} left · ${liveCount()} · hammer: ${TEAM[hammer].name}`);
  }
  updateScoreboard();
}
function updateStats() {
  const el = document.getElementById("matchStats");
  if (!el) return;
  const closest = matchStats.closest === Infinity ? "—"
    : Math.max(0, Math.round(matchStats.closest - STONE_R)) + " px";
  el.textContent = `Shots ${matchStats.shots} · Takeouts ${matchStats.takeouts} · Closest ${closest}`;
}
function throwStone(team, angle, speed, spin, aiSweep) {
  if (team === 0) { matchStats.shots++; updateStats(); }
  stones.push({
    x: HACK.x, y: HACK.y,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    spin, angle: angle, team, moving: true, dead: false, counting: false,
    aiSweep: !!aiSweep, touched: false,
  });
  phase = "sliding";
  setStatus(team === 0 ? "Stone away — sweep!" : "Nova stone sliding…",
    team === 0 ? "Hold mouse or S to sweep: farther, straighter." : liveCount());
}
function finishThrow() {
  const s = stones[stones.length - 1];
  if (s) {
    s.moving = false;
    // a stone that stops short of the hog line without hitting
    // anything is removed (simplified hog-line rule)
    if (!s.dead && s.x + STONE_R < HOG_X && !s.touched) s.dead = true;
    if (s.team === 0 && !s.dead)
      matchStats.closest = Math.min(matchStats.closest,
        Math.hypot(s.x - HOUSE_X, s.y - CENTER_Y));
    // a takeout: your stone touched play and an opposing stone left it
    if (s.team === 0 && s.touched && stones.some(o => o.team === 1 && o.dead))
      matchStats.takeouts++;
    updateStats();
  }
  throwIdx++;
  if (throwIdx < throwOrder.length) { beginTurn(); return; }
  // end complete
  const r = scoreEnd();
  scores[0].push(r.team === 0 ? r.points : 0);
  scores[1].push(r.team === 1 ? r.points : 0);
  const total = [sum(scores[0]), sum(scores[1])];
  if (r.team >= 0) hammer = 1 - r.team; // scorer gives up the hammer
  updateScoreboard();
  const lastEnd = endNo >= TOTAL_ENDS && total[0] !== total[1];
  showBanner(
    r.team < 0 ? `End ${endNo} — blank end` :
      `End ${endNo} — ${TEAM[r.team].name} score${r.team === 0 ? "" : "s"} ${r.points}`,
    `Total  You ${total[0]} — ${total[1]} CPU` +
      (lastEnd ? "" : `  ·  hammer: ${TEAM[hammer].name}`));
  phase = lastEnd ? "over" : "banner";
  bannerTimer = lastEnd ? 9999 : 3.0;
  if (lastEnd) setTimeout(() => showBanner(
    total[0] > total[1] ? "You win the match!" : "Nova wins the match",
    `Final score  You ${total[0]} — ${total[1]} CPU · press R or New game to play again`), 2600);
  setStatus(lastEnd ? "Match over" : `End ${endNo} complete`,
    `You ${total[0]} — ${total[1]} CPU`);
}
const sum = a => a.reduce((x, y) => x + y, 0);
function newGame() {
  endNo = 1; scores = [[], []]; hammer = 0; demoFreeze = false;
  matchStats = { shots: 0, takeouts: 0, closest: Infinity }; updateStats();
  hideBanner(); startEnd();
}
