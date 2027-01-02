/* Curling Clash — match.js
   End flow, throw order, hammer, stats, win check, called-shot
   puzzle flow.
   Classic script, loaded in order by index.html; no modules, no network. */
// ================================================================
//  Match flow
// ================================================================
function startEnd() {
  ice = iceForEnd(endNo); // the sheet changes every end — read the forecast
  const report = document.getElementById("iceReport");
  if (report) report.innerHTML = `<b>${sheet().name} · Ice:</b> ${ice.name} — ${ice.note}`;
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
    setStatus(note || `End ${endNo} — ${TEAM[1].name} is thinking…`,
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
  setStatus(team === 0 ? "Stone away — sweep!" : `${TEAM[1].name} stone sliding…`,
    team === 0 ? "Sweep only if it is dying short: farther, straighter." : liveCount());
}
// the CPU skip's reply line for a moment kind, rotating through the
// opponent's lines without consuming Math.random (balance baseline)
function oppLine(kind) {
  const lines = opponent().lines[kind];
  return `${TEAM[1].name}: "${lines[oppLineIdx++ % lines.length]}"`;
}
// one-line result callout for the throw that just stopped
function throwResult(s, removed) {
  const r = scoreEnd(); // also refreshes the counting halos
  const opp = TEAM[1].name;
  const short = s.dead && s.x + STONE_R < HOG_X && !s.touched;
  const through = s.dead && s.x > HOUSE_X;
  const inHouse = !s.dead &&
    Math.hypot(s.x - HOUSE_X, s.y - CENTER_Y) - STONE_R <= RING.outer;
  if (s.team === 0) {
    if (short) return "Short of the hog line — removed";
    if (removed > 0) return `Takeout! ${opp}'s stone is out` +
      (r.team === 0 ? ` — counting ${r.points}` : "");
    if (through) return "Through the house — out of play";
    if (s.dead) return "Out of play";
    if (r.team === 0) return `Counting ${r.points}!` +
      (r.points >= 2 ? " " + oppLine("player2") : "");
    if (r.team === 1) return `${opp} counting ${r.points} — chase it`;
    if (s.x > HOG_X && s.x < HOUSE_X - 70 && Math.abs(s.y - CENTER_Y) < 90)
      return "Guard set in front of the house";
    return "Stone in play — house still open";
  }
  if (short) return `${opp} short of the hog line — removed`;
  if (removed > 0) return `${opp} takeout — your stone is out. ${oppLine("takeout")}`;
  if (through) return `${opp} through the house — out of play`;
  if (s.dead) return `${opp} out of play`;
  // a guard rests in front of the house, inside the outer ring's
  // left edge — spot it by zone, not by counting state
  if (s.x > HOG_X && s.x < HOUSE_X - 70 && Math.abs(s.y - CENTER_Y) < 90)
    return `${opp} sets a guard. ${oppLine("guard")}`;
  if (r.team === 1) return `${opp} counting ${r.points}` +
    (r.points >= 2 ? `. ${oppLine("counting2")}` : "");
  if (r.team === 0) return `You still counting ${r.points}`;
  return `${opp} stone in play — house still open`;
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
    if (mode === "puzzle") return finishPuzzleThrow(s, removed);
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
    total[0] > total[1] ? "You win the match!" : `${TEAM[1].name} wins the match`,
    `Final score  You ${total[0]} — ${total[1]} CPU · press R or New game to play again`), 2600);
  setStatus(lastEnd ? "Match over" : `End ${endNo} complete`,
    (note ? note + " · " : "") + `You ${total[0]} — ${total[1]} CPU`);
}
const sum = a => a.reduce((x, y) => x + y, 0);
function newGame() {
  mode = "match"; puzzle = null; // any match entry point exits a puzzle
  endNo = 1; scores = [[], []]; hammer = 1; demoFreeze = false; // the CPU skip holds the hammer, you throw first
  matchStats = { shots: 0, takeouts: 0, closest: Infinity }; updateStats();
  hideBanner(); startEnd();
}

// ================================================================
//  Called-shot puzzles (one stone, declared target, R retries)
// ================================================================
const puzzleInHouse = s => !s.dead &&
  Math.hypot(s.x - HOUSE_X, s.y - CENTER_Y) - STONE_R <= RING.outer;
const PUZZLE_CHECKS = {
  peel: shooter => {
    const opp = stones.filter(s => s.team === 1);
    return (opp[0].dead || !puzzleInHouse(opp[0])) &&
      puzzleInHouse(shooter) && scoreEnd().team === 0;
  },
  double: () => stones.filter(s => s.team === 1)
    .every(s => s.dead || !puzzleInHouse(s)),
  thread: () => scoreEnd().team === 0 &&
    !stones.filter(s => s.team === 1)[0].dead, // the guard must survive
};
function startPuzzle(key) {
  puzzle = PUZZLES.find(p => p.id === key);
  mode = "puzzle"; demoFreeze = false;
  stones = puzzle.stones.map(s => ({ x: s.x, y: s.y, vx: 0, vy: 0, spin: 1,
    angle: 0, team: s.team, moving: false, dead: false, counting: false,
    touched: true }));
  sweepTrail = []; particles = []; impactFx = null;
  ice = ICE_CONDITIONS[puzzle.iceIndex];
  const report = document.getElementById("iceReport");
  if (report) report.innerHTML = `<b>${sheet().name} · Ice:</b> ${ice.name} — ${ice.note}`;
  throwOrder = Array(puzzle.throws).fill(0); throwIdx = 0;
  scores = [[], []]; endNo = 1; hammer = 1;
  matchStats = { shots: 0, takeouts: 0, closest: Infinity }; updateStats();
  phase = "aim"; aim.angle = 0; aim.power = 0.33; setSpin(1); updatePower();
  markShotCall(null); scoreEnd(); // halos on the preset counters
  showBanner(puzzle.title, puzzle.goal); bannerTimer = 3.5;
  setStatus(`Called shot: ${puzzle.title}`,
    `${puzzle.goal} Hand-aim only — shot calls are off.`);
  updateScoreboard();
}
function finishPuzzleThrow(s) {
  throwIdx++;
  if (PUZZLE_CHECKS[puzzle.id](s)) {
    phase = "over";
    showBanner("Called shot complete!", `${puzzle.title} · Press R to run it back`);
    setStatus("Called shot complete!",
      `${puzzle.title} · Press R to run it back — or New game for a match`);
  } else if (throwIdx >= throwOrder.length) {
    phase = "over";
    showBanner("Out of stones", "Press R to retry — or New game for a match");
    setStatus("Out of stones", "Press R to retry — or New game for a match");
  } else {
    phase = "aim";
    setStatus(`Called shot: ${puzzle.title}`,
      `${throwOrder.length - throwIdx} stone(s) left — hand-aim only.`);
  }
  updateScoreboard();
}
