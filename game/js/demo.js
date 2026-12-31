/* Curling Clash — demo.js
   Screenshot staging scenes and game boot.
   Classic script, loaded in order by index.html; no modules, no network. */
// ================================================================
//  Screenshot staging (?demo=cover|aim|takeout|scoring)
//  Four different stories: a sweeping cover shot on cross-drift ice,
//  the pre-called opening Draw, a takeout on fast ice, and an end
//  scored on keen-curl ice. Poses real game state for the camera.
// ================================================================
function demoStone(team, x, y, angle) {
  return { x, y, vx: 0, vy: 0, spin: 1, angle: angle || 0, team,
           moving: false, dead: false, counting: false };
}
function demoIce(i) {
  ice = ICE_CONDITIONS[i];
  const report = document.getElementById("iceReport");
  if (report) report.innerHTML = `<b>Ice:</b> ${ice.name} — ${ice.note}`;
}
function setupDemo(kind) {
  demoFreeze = true;
  throwOrder = [0, 1, 0, 1, 0, 1, 0, 1]; // Nova holds the hammer
  if (kind === "aim") {
    // the exact first screen: Draw pre-called, coach line, empty house
    newGame();
    demoFreeze = true;
    return;
  } else if (kind === "cover") {
    // final end, tied 3-3, sweeping a stone into a crowded house
    endNo = 4; scores = [[1, 0, 2], [0, 2, 1]]; hammer = 1;
    demoIce(3); // Cross-drift
    matchStats = { shots: 15, takeouts: 4, closest: 38 }; updateStats();
    throwIdx = 6; phase = "sliding";
    stones = [
      demoStone(0, HOUSE_X - 11, CENTER_Y - 12, 0.6),  // shot stone
      demoStone(1, HOUSE_X + 29, CENTER_Y + 26, 2.2),
      demoStone(0, HOUSE_X - 53, CENTER_Y + 52, 1.1),
      demoStone(1, HOUSE_X - 29, CENTER_Y - 66, 2.9),
      demoStone(1, HOG_X + 106, CENTER_Y - 34, 1.7),  // Nova's guard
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
      "Cross-drift ice — sheet falls right · You counting 1 · hammer: Nova");
    aim.power = 0.36; updatePower();
  } else if (kind === "takeout" || kind === "sweep") {
    // red shooter has just driven the blue shot stone out of the house
    endNo = 2; scores = [[2], [0]]; hammer = 1;
    demoIce(1); // Fast ice
    matchStats = { shots: 7, takeouts: 2, closest: 30 }; updateStats();
    throwIdx = 6; phase = "sliding";
    stones = [
      demoStone(0, HOUSE_X + 8, CENTER_Y - 6, 0.7),    // shooter, near button
      demoStone(1, HOUSE_X + 96, CENTER_Y - 62, 2.4),  // blue knocked toward back line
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
    setStatus("Takeout! Nova's stone is out — counting 1",
      "End 2 · Fast ice — stones run long · hammer: Nova");
    aim.power = 0.58; updatePower();
  } else if (kind === "scoring") {
    endNo = 3; hammer = 1;
    demoIce(4); // Keen curl
    matchStats = { shots: 11, takeouts: 3, closest: 24 }; updateStats();
    throwIdx = 8; phase = "banner";
    stones = [
      demoStone(0, HOUSE_X - 13, CENTER_Y - 14, 0.6),  // counting
      demoStone(0, HOUSE_X + 25, CENTER_Y + 20, 2.6),  // counting
      demoStone(1, HOUSE_X - 47, CENTER_Y + 38, 2.2),
      demoStone(1, HOUSE_X + 57, CENTER_Y - 40, 1.4),
      demoStone(0, HOUSE_X - 83, CENTER_Y - 30, 1.1),
      demoStone(1, HOG_X + 100, CENTER_Y + 20, 1.7),   // guard
    ];
    scoreEnd(); // gold halos on both counting stones
    scores = [[0, 1, 2], [2, 0, 0]];
    document.getElementById("banner").style.transition = "none"; // pose fully faded-in
    showBanner("End 3 — You score 2", "Total  You 3 — 2 CPU  ·  hammer: Nova");
    setStatus("End 3 complete", "Counting 2! · You 3 — 2 CPU");
    aim.power = 0.42; updatePower();
  }
  updateScoreboard();
}

// ---------- boot ----------
const demo = new URLSearchParams(location.search).get("demo");
if (demo) setupDemo(demo); else newGame();
updatePower();
requestAnimationFrame(frame);
