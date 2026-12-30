/* Curling Clash — demo.js
   Screenshot staging scenes and game boot.
   Classic script, loaded in order by index.html; no modules, no network. */
// ================================================================
//  Screenshot staging (?demo=cover|aim|takeout|scoring)
//  Poses a real mid-match scene so the game can be photographed.
// ================================================================
function demoStone(team, x, y, angle) {
  return { x, y, vx: 0, vy: 0, spin: 1, angle: angle || 0, team,
           moving: false, dead: false, counting: false };
}
function setupDemo(kind) {
  demoFreeze = true;
  endNo = 3; scores = [[2, 0], [0, 2]]; hammer = 0;
  ice = ICE_CONDITIONS[3]; // Cross-drift, so the forecast shows in shots
  const report = document.getElementById("iceReport");
  if (report) report.innerHTML = `<b>Ice:</b> ${ice.name} — ${ice.note}`;
  matchStats = { shots: 11, takeouts: 3, closest: 24 }; updateStats();
  throwOrder = [1, 0, 1, 0, 1, 0, 1, 0];
  stones = [
    demoStone(0, HOUSE_X - 14, CENTER_Y + 10, 0.6),   // shot stone, near button
    demoStone(1, HOUSE_X + 34, CENTER_Y - 30, 2.2),
    demoStone(0, HOUSE_X - 62, CENTER_Y - 48, 1.1),
    demoStone(1, HOUSE_X + 6, CENTER_Y + 66, 2.9),
    demoStone(0, HOUSE_X - 96, CENTER_Y + 38, 0.2),
    demoStone(1, HOG_X + 108, CENTER_Y - 58, 1.7),    // guard
  ];
  if (kind === "cover") {
    throwIdx = 5; phase = "sliding";
    const s = demoStone(0, 512, CENTER_Y + 26, 0.9);
    s.moving = true; s.sweepPose = true; s.vx = 150;
    stones.push(s);
    sweeping = true;
    for (let i = 0; i < 16; i++)
      sweepTrail.push({ x: s.x + 26 - i * 17, y: s.y + Math.sin(i * 1.4) * 5, life: 1 - i * 0.05 });
    for (let i = 0; i < 26; i++) particles.push({
      x: s.x + 24 + Math.random() * 46, y: s.y + (Math.random() * 34 - 17),
      vx: 0, vy: 0, life: 0.4 + Math.random() * 0.6 });
    setStatus("End 3 — stone away, sweeping!",
      "You counting 1 · hammer: You · hold mouse / S to sweep");
    aim.power = 0.36; updatePower();
  } else if (kind === "aim") {
    throwIdx = 3; phase = "aim";
    aim.angle = -0.10; aim.power = 0.34; setSpin(1); updatePower(); // draw weight, curls in
    setStatus("End 3 — your throw", "3 stones left · You counting 1 · hammer: You");
  } else if (kind === "takeout" || kind === "sweep") {
    // red stone has just driven the blue shot stone out of the house
    throwIdx = 6; phase = "sliding";
    stones = [
      demoStone(0, HOUSE_X + 8, CENTER_Y - 6, 0.7),          // shooter, near button
      demoStone(1, HOUSE_X + 96, CENTER_Y - 62, 2.4),        // blue knocked out toward the back line
      demoStone(0, HOUSE_X - 62, CENTER_Y - 48, 1.1),
      demoStone(1, HOUSE_X + 6, CENTER_Y + 66, 2.9),
      demoStone(0, HOUSE_X - 96, CENTER_Y + 38, 0.2),
      demoStone(1, HOG_X + 108, CENTER_Y - 58, 1.7),         // guard
      demoStone(1, HOUSE_X + 88, CENTER_Y + 52, 1.4),
    ];
    stones[0].moving = true; stones[1].moving = true;
    for (let i = 0; i < 14; i++)  // motion streak behind the ejected stone
      sweepTrail.push({ x: stones[1].x - 18 - i * 11, y: stones[1].y + 10 + i * 5, life: 0.9 - i * 0.05 });
    impactFx = { x: HOUSE_X + 34, y: CENTER_Y - 24 };
    for (let i = 0; i < 34; i++) particles.push({  // impact spray
      x: HOUSE_X + 34 + (Math.random() * 60 - 20), y: CENTER_Y - 24 + (Math.random() * 60 - 30),
      vx: 0, vy: 0, life: 0.5 + Math.random() * 0.6 });
    setStatus("End 3 — takeout!",
      "You drive the blue shot stone out · You counting 1 · hammer: You");
    aim.power = 0.72; updatePower();
  } else if (kind === "scoring") {
    throwIdx = 8; phase = "banner";
    stones.push(demoStone(1, HOUSE_X + 88, CENTER_Y + 52, 1.4));
    stones.push(demoStone(0, HOUSE_X - 30, CENTER_Y - 18, 2.6));
    scoreEnd();
    scores = [[2, 0, 2], [0, 2, 0]]; hammer = 1;
    showBanner("End 3 — You score 2", "Total  You 4 — 2 CPU  ·  hammer: Nova");
    setStatus("End 3 complete", "You 4 — 2 CPU");
    aim.power = 0.5; updatePower();
  }
  updateScoreboard();
}

// ---------- boot ----------
const demo = new URLSearchParams(location.search).get("demo");
if (demo) setupDemo(demo); else newGame();
updatePower();
requestAnimationFrame(frame);
