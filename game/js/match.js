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
function beginTurn(note) {
  sweeping = false; mouseSweep = false; dragging = null;
  const team = currentTeam();
  const context = `${stonesLeft(team)} stone${stonesLeft(team) > 1 ? "s" : ""} left · ${liveCount()} · hammer: ${TEAM[hammer].name}`;
  if (team === 0) {
    phase = "aim";
    aim.angle = 0;
    if (endNo === 1 && throwIdx === 0) {
      // opening throw: the Draw is pre-called and highlighted, so one
      // drag-release (or one Space press) puts a stone in the house
      callShot("draw");
      setStatus("End 1 — your throw, Draw called",
        "Drag back & release — or press Space. Land closest to the button; sweep only if it looks short.");
    } else {
      markShotCall(null);
      setStatus(note || `End ${endNo} — your throw`,
        note ? `End ${endNo} · ${context}` : context);
    }
  } else {
    phase = "ai"; aiTimer = 0.9;
    setStatus(note || `End ${endNo} — Nova is thinking…`,
      note ? `End ${endNo} · ${context}` : context);
  }
  updateScoreboard();
}
function updateStats() {
  const el = document.getElementById("matchStats");
  if (!el) return;
  const d = matchStats.closest;
  const closest = d === Infinity ? "—"
    : d <= RING.button + STONE_R ? "on the button"
    : d <= RING.inner + STONE_R ? "inner ring"
    : d <= RING.mid + STONE_R ? "middle ring"
    : d <= RING.outer + STONE_R ? "in the house" : "outside the house";
  el.textContent = `Shots ${matchStats.shots} · Takeouts ${matchStats.takeouts} · Closest: ${closest}`;
}
function throwStone(team, angle, speed, spin, aiSweep) {
  if (team === 0) { matchStats.shots++; updateStats(); markShotCall(null); }
  // remember who was already out, so stats/callouts credit only this throw
  throwSnapshot = {
    dead: [stones.filter(o => o.team === 0 && o.dead).length,
           stones.filter(o => o.team === 1 && o.dead).length],
  };
  stones.push({
    x: HACK.x, y: HACK.y,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    spin, angle: angle, team, moving: true, dead: false, counting: false,
    aiSweep: !!aiSweep, touched: false,
  });
  phase = "sliding";
  setStatus(team === 0 ? "Stone away — sweep!" : "Nova stone sliding…",
    team === 0 ? "Sweep only if it is dying short: farther, straighter." : liveCount());
}
// one-line result callout for the throw that just stopped
function throwResult(s, removed) {
  const r = scoreEnd(); // also refreshes the counting halos
  const short = s.dead && s.x + STONE_R < HOG_X && !s.touched;
  const through = s.dead && s.x > HOUSE_X;
  const inHouse = !s.dead &&
    Math.hypot(s.x - HOUSE_X, s.y - CENTER_Y) - STONE_R <= RING.outer;
  if (s.team === 0) {
    if (short) return "Short of the hog line — removed";
    if (removed > 0) return "Takeout! Nova's stone is out" +
      (r.team === 0 ? ` — counting ${r.points}` : "");
    if (through) return "Through the house — out of play";
    if (s.dead) return "Out of play";
    if (r.team === 0) return `Counting ${r.points}!` +
      (r.points >= 2 ? " Nova: \"Hmm. Noted.\"" : "");
    if (r.team === 1) return `Nova counting ${r.points} — chase it`;
    if (!inHouse && s.x > HOG_X) return "Guard set in front of the house";
    return "Stone in play — house still open";
  }
  if (short) return "Nova short of the hog line — removed";
  if (removed > 0) return "Nova takeout — your stone is out. Nova: \"House is mine.\"";
  if (through) return "Nova through the house — out of play";
  if (s.dead) return "Nova out of play";
  if (r.team === 1) return `Nova counting ${r.points}` +
    (r.points >= 2 ? ". Nova: \"Your move.\"" : "");
  if (r.team === 0) return `You still counting ${r.points}`;
  if (!inHouse && s.x > HOG_X) return "Nova sets a guard";
  return "Nova stone in play — house still open";
}
function finishThrow() {
  const s = stones[stones.length - 1];
  let note = null;
  if (s) {
    s.moving = false;
    // a stone that stops short of the hog line without hitting
    // anything is removed (simplified hog-line rule)
    if (!s.dead && s.x + STONE_R < HOG_X && !s.touched) s.dead = true;
    if (s.team === 0 && !s.dead)
      matchStats.closest = Math.min(matchStats.closest,
        Math.hypot(s.x - HOUSE_X, s.y - CENTER_Y));
    // opposing stones that left play on THIS throw only
    const before = throwSnapshot ? throwSnapshot.dead[1 - s.team] : 0;
    const removed = Math.max(0,
      stones.filter(o => o.team === 1 - s.team && o.dead).length - before);
    if (s.team === 0) matchStats.takeouts += removed;
    updateStats();
    note = throwResult(s, removed);
  }
  throwIdx++;
  if (throwIdx < throwOrder.length) { beginTurn(note); return; }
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
    (note ? note + " · " : "") + `You ${total[0]} — ${total[1]} CPU`);
}
const sum = a => a.reduce((x, y) => x + y, 0);
function newGame() {
  endNo = 1; scores = [[], []]; hammer = 1; demoFreeze = false; // Nova holds the hammer, you throw first
  matchStats = { shots: 0, takeouts: 0, closest: Infinity }; updateStats();
  hideBanner(); startEnd();
}
