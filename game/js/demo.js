/* Curling Clash — demo.js
   Screenshot staging scenes and game boot.
   Classic script, loaded in order by index.html; no modules, no network. */
// ================================================================
//  Screenshot staging (?demo=cover|aim|takeout|puzzle)
//  Four different stories across three sheets and three skips: a
//  sweeping cover shot on Aurora Night keen-curl ice vs Mira, the
//  pre-called opening Draw (the exact default first screen), a
//  takeout on Canyon Dusk fast ice vs Koda, and a called-shot puzzle
//  completed on Glacier Classic vs Nova. Poses real game state.
// ================================================================
function demoStone(team, x, y, angle) {
  return { x, y, vx: 0, vy: 0, spin: 1, angle: angle || 0, team,
           moving: false, dead: false, counting: false };
}
function demoIce(i) {
  ice = ICE_CONDITIONS[i];
  const report = document.getElementById("iceReport");
  if (report) report.innerHTML = `<b>${sheet().name} · Ice:</b> ${ice.name} — ${ice.note}`;
}
function setupDemo(kind) {
  demoFreeze = true;
  throwOrder = [0, 1, 0, 1, 0, 1, 0, 1]; // the CPU skip holds the hammer
  if (kind === "aim") {
    // the exact default first screen: Aurora Night vs Mira, Draw
    // pre-called, coach line, empty house
    applySheet("aurora", false); applyOpponent("mira", false);
    newGame();
    demoFreeze = true;
    return;
  } else if (kind === "cover") {
    // final end, tied 3-3, sweeping a stone into a crowded house
    applySheet("aurora", false); applyOpponent("mira", false);
    endNo = 4; scores = [[1, 0, 2], [0, 2, 1]]; hammer = 1;
    demoIce(4); // Keen curl — Aurora Night end 4
    matchStats = { shots: 15, takeouts: 4, closest: 38 }; updateStats();
    throwIdx = 6; phase = "sliding";
    stones = [
      demoStone(0, HOUSE_X - 11, CENTER_Y - 12, 0.6),  // shot stone
      demoStone(1, HOUSE_X + 29, CENTER_Y + 26, 2.2),
      demoStone(0, HOUSE_X - 53, CENTER_Y + 52, 1.1),
      demoStone(1, HOUSE_X - 29, CENTER_Y - 66, 2.9),
      demoStone(1, HOG_X + 106, CENTER_Y - 34, 1.7),  // Mira's guard
    ];
    const s = demoStone(0, 648, CENTER_Y + 22, 0.9);   // sweeping in
    s.moving = true; s.sweepPose = true; s.vx = 150;
    stones.push(s);
    sweeping = true;
    for (let i = 0; i < 16; i++)
      sweepTrail.push({ x: s.x + 26 - i * 17, y: s.y + Math.sin(i * 1.4) * 5, life: 1 - i * 0.05 });
    for (let i = 0; i < 26; i++) particles.push({
      x: s.x + 24 + Math.random() * 46, y: s.y + (Math.random() * 34 - 17),
      vx: 0, vy: 0, life: 0.4 + Math.random() * 0.6 });
    scoreEnd(); // gold halo on the counting stone
    setStatus("End 4 — stone away, sweeping!",
      "Keen curl — extra bend late · You counting 1 · hammer: Mira");
    aim.power = 0.36; updatePower();
  } else if (kind === "takeout" || kind === "sweep") {
    // red shooter has just driven Koda's shot stone out of the house
    applySheet("canyon", false); applyOpponent("koda", false);
    endNo = 2; scores = [[2], [0]]; hammer = 1;
    demoIce(1); // Fast ice — Canyon Dusk end 2
    matchStats = { shots: 7, takeouts: 2, closest: 30 }; updateStats();
    throwIdx = 6; phase = "sliding";
    stones = [
      demoStone(0, HOUSE_X + 8, CENTER_Y - 6, 0.7),    // shooter, near button
      demoStone(1, HOUSE_X + 96, CENTER_Y - 62, 2.4),  // orange stone knocked toward back line
      demoStone(0, HOUSE_X - 55, CENTER_Y + 50, 1.1),
      demoStone(1, HOUSE_X + 6, CENTER_Y + 66, 2.9),
      demoStone(1, HOG_X + 108, CENTER_Y - 42, 1.7),   // guard
    ];
    stones[0].moving = true; stones[1].moving = true;
    for (let i = 0; i < 14; i++)  // motion streak behind the ejected stone
      sweepTrail.push({ x: stones[1].x - 18 - i * 11, y: stones[1].y + 10 + i * 5, life: 0.9 - i * 0.05 });
    impactFx = { x: HOUSE_X + 38, y: CENTER_Y - 28 };
    for (let i = 0; i < 34; i++) particles.push({  // impact spray
      x: HOUSE_X + 38 + (Math.random() * 60 - 20), y: CENTER_Y - 28 + (Math.random() * 60 - 30),
      vx: 0, vy: 0, life: 0.5 + Math.random() * 0.6 });
    scoreEnd();
    setStatus("Takeout! Koda's stone is out — counting 1",
      "End 2 · Fast ice — stones run long · hammer: Koda");
    aim.power = 0.58; updatePower();
  } else if (kind === "puzzle") {
    // Thread the Guard, solved: red curled around the guard and sits
    // counting by the button, guard untouched, success banner up
    applySheet("classic", false); applyOpponent("nova", false);
    mode = "puzzle"; puzzle = PUZZLES.find(p => p.id === "thread");
    endNo = 1; scores = [[], []]; hammer = 1;
    demoIce(4); // Keen curl — the puzzle's ice
    matchStats = { shots: 1, takeouts: 0, closest: 11 }; updateStats();
    throwOrder = [0]; throwIdx = 1; phase = "over";
    stones = [
      demoStone(1, 655, CENTER_Y, 1.7),        // the guard, untouched
      demoStone(1, 830, 318, 2.2),             // the shot stone, out-counted
      demoStone(0, HOUSE_X - 7, CENTER_Y - 8, 0.9), // counting by the button
    ];
    scoreEnd(); // gold halo on the counting stone
    document.getElementById("banner").style.transition = "none"; // pose fully faded-in
    showBanner("Called shot complete!", "Thread the Guard · Press R to run it back");
    setStatus("Called shot: Thread the Guard",
      "Curl around the guard and out-count the shot stone. Guard stays.");
    aim.power = 0.33; updatePower();
  }
  updateScoreboard();
}

// ---------- boot ----------
const demo = new URLSearchParams(location.search).get("demo");
if (demo) setupDemo(demo); else newGame();
updatePower();
requestAnimationFrame(frame);
