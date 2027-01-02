/* Curling Clash — input.js
   Mouse/touch/keyboard input, format/sheet/opponent/difficulty
   pickers, shot calls.
   Classic script, loaded in order by index.html; no modules, no network. */
// ================================================================
//  Input: mouse / touch drag-to-throw, hold-to-sweep, keyboard
// ================================================================
function pointerPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
const MIN_DRAG = 24; // logical px: shorter releases cancel, never throw
canvas.addEventListener("pointerdown", e => {
  canvas.setPointerCapture(e.pointerId);
  if (phase === "aim" && currentTeam() === 0) {
    const p = pointerPos(e);
    // snapshot the aim so a cancelled short drag restores it exactly
    dragging = { x: p.x, y: p.y, startX: p.x, startY: p.y,
                 savedAim: { ...aim }, savedShot: suggestedShot };
  } else if (phase === "sliding") mouseSweep = true;
});
canvas.addEventListener("pointermove", e => {
  if (!dragging) return;
  const p = pointerPos(e);
  dragging.x = p.x; dragging.y = p.y;
  // slingshot: pull back away from the target; direction is opposite the drag
  const dx = HACK.x - p.x, dy = HACK.y - p.y;
  const len = Math.hypot(dx, dy);
  if (len > 12) {
    aim.angle = clamp(Math.atan2(dy, dx), -0.42, 0.42);
    aim.power = clamp((len - 20) / 300, 0.03, 1);
    markShotCall(null); // hand-aimed now, no longer the called shot
    updatePower();
  }
});
canvas.addEventListener("pointerup", e => {
  if (dragging && phase === "aim") {
    const p = pointerPos(e);
    const travelled = Math.hypot(p.x - dragging.startX, p.y - dragging.startY);
    const saved = dragging;
    dragging = null;
    if (travelled < MIN_DRAG) {
      // click / short drag: cancel back to aim, no stone spent
      aim = { ...saved.savedAim };
      setSpin(aim.spin); updatePower(); markShotCall(saved.savedShot);
    } else {
      const speed = MIN_POWER + aim.power * (MAX_POWER - MIN_POWER);
      throwStone(0, aim.angle, speed, aim.spin, false);
    }
  }
  mouseSweep = false;
});
canvas.addEventListener("pointercancel", () => { dragging = null; mouseSweep = false; });

const keys = {};
window.addEventListener("keydown", e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key === " ") e.preventDefault();
  if (e.key.toLowerCase() === "r") {
    if (mode === "puzzle") startPuzzle(puzzle.id); else newGame();
  }
  if (phase !== "aim" || currentTeam() !== 0) return;
  if (e.key.startsWith("Arrow")) markShotCall(null);
  if (e.key === "ArrowLeft") aim.angle = clamp(aim.angle - 0.006, -0.42, 0.42);
  if (e.key === "ArrowRight") aim.angle = clamp(aim.angle + 0.006, -0.42, 0.42);
  if (e.key === "ArrowUp") { aim.power = clamp(aim.power + 0.02, 0.03, 1); updatePower(); }
  if (e.key === "ArrowDown") { aim.power = clamp(aim.power - 0.02, 0.03, 1); updatePower(); }
  if (e.key.toLowerCase() === "q") setSpin(-1);
  if (e.key.toLowerCase() === "e") setSpin(1);
  if (e.key === " ") {
    const speed = MIN_POWER + aim.power * (MAX_POWER - MIN_POWER);
    throwStone(0, aim.angle, speed, aim.spin, false);
  }
});
window.addEventListener("keyup", e => keys[e.key.toLowerCase()] = false);

function setSpin(v) {
  aim.spin = v;
  document.querySelectorAll(".spinBtn").forEach(b =>
    b.classList.toggle("on", +b.dataset.spin === v));
}
document.querySelectorAll(".spinBtn").forEach(b =>
  b.addEventListener("click", () => setSpin(+b.dataset.spin)));

// ---------- sheet / opponent pickers (restart the match) ----------
// restart=false is for screenshot staging: switch the look and the
// skip without wiping the posed scene.
function applySheet(key, restart = true) {
  sheetKey = key;
  paintIce();
  document.querySelectorAll(".sheetBtn").forEach(b =>
    b.classList.toggle("on", b.dataset.sheet === key));
  if (restart) {
    newGame();
    setStatus(`New match — ${sheet().name}, Draw called`, sheet().tagline);
  }
}
document.querySelectorAll(".sheetBtn").forEach(b =>
  b.addEventListener("click", () => applySheet(b.dataset.sheet)));
function applyOpponent(key, restart = true) {
  opponentKey = key;
  const opp = opponent();
  Object.assign(TEAM[1], { name: opp.name, color: opp.color, dark: opp.dark, light: opp.light });
  document.querySelectorAll(".oppBtn").forEach(b =>
    b.classList.toggle("on", b.dataset.opp === key));
  if (restart) {
    newGame();
    setStatus(`${opp.name} the ${opp.epithet} — Draw called`,
      `${opp.tagline} Drag back & release, or press Space.`);
  }
}
document.querySelectorAll(".oppBtn").forEach(b =>
  b.addEventListener("click", () => applyOpponent(b.dataset.opp)));

// ---------- format / difficulty pickers (restart the match) ----------
document.querySelectorAll(".formatBtn").forEach(b =>
  b.addEventListener("click", () => {
    const f = FORMATS[b.dataset.format];
    formatKey = b.dataset.format;
    TOTAL_ENDS = f.ends; STONES_PER_END = f.stones;
    document.querySelectorAll(".formatBtn").forEach(x =>
      x.classList.toggle("on", x === b));
    newGame();
    setStatus(`New match — ${f.label}, Draw called`,
      `${f.stones} stones each per end · hammer: ${TEAM[1].name} · drag back & release, or press Space`);
  }));
document.querySelectorAll(".diffBtn").forEach(b =>
  b.addEventListener("click", () => {
    difficulty = DIFFICULTIES[b.dataset.diff];
    document.querySelectorAll(".diffBtn").forEach(x =>
      x.classList.toggle("on", x === b));
    newGame();
    setStatus(`Difficulty ${difficulty.label} vs ${TEAM[1].name} — Draw called`,
      "Drag back & release — or press Space. Land closest to the button.");
  }));

// ---------- shot calls: one-tap aim/power/spin presets ----------
function callShot(kind) {
  if (mode === "puzzle") { // called shots are hand-aimed, no presets
    setStatus("Called shot — hand-aim only", puzzle.goal);
    return;
  }
  if (phase !== "aim" || currentTeam() !== 0) return;
  const inHouse = houseStones()
    .map(s => ({ s, d: Math.hypot(s.x - HOUSE_X, s.y - CENTER_Y) }))
    .sort((a, b) => a.d - b.d);
  const oppBest = inHouse.find(e => e.s.team === 1);
  let tx = HOUSE_X, ty = CENTER_Y, extra = 0;
  if (kind === "guard") { tx = HOG_X + 100; ty = CENTER_Y; }
  if (kind === "takeout" && oppBest) { tx = oppBest.s.x; ty = oppBest.s.y; extra = 185; }
  if (kind === "takeout" && !oppBest) kind = "draw";
  const spin = ty <= CENTER_Y ? 1 : -1;
  // shared correction: curl, keen-curl and cross-drift all priced in
  const called = aimAtTarget(tx, ty, extra, spin);
  aim.angle = called.angle;
  aim.power = clamp((called.speed - MIN_POWER) / (MAX_POWER - MIN_POWER), 0.03, 1);
  setSpin(spin); updatePower(); markShotCall(kind);
  setStatus(`Shot called: ${kind}`,
    kind === "takeout" ? `Pace to drive ${TEAM[1].name}'s shot stone out — release to throw.`
      : kind === "guard" ? "Guard the centre line in front of the house."
      : "Draw weight to the button — sweep to carry it home.");
}
document.querySelectorAll(".shotBtn").forEach(b =>
  b.addEventListener("click", () => callShot(b.dataset.shot)));
// highlight the currently suggested/called shot (Draw on the opening throw)
function markShotCall(kind) {
  suggestedShot = kind;
  document.querySelectorAll(".shotBtn").forEach(b =>
    b.classList.toggle("on", b.dataset.shot === kind));
}
document.querySelectorAll(".puzzleBtn").forEach(b =>
  b.addEventListener("click", () => startPuzzle(b.dataset.puzzle)));
$("btnNew").addEventListener("click", newGame);
$("btnSound").addEventListener("click", e => {
  soundOn = !soundOn;
  e.target.textContent = soundOn ? "Sound: on" : "Sound: off";
});
$("btnHelp").addEventListener("click", () => {
  showBanner("How to play",
    `Drag back & release to throw (short drag cancels) · hold mouse/S to sweep · closest stone scores · ${FORMATS[formatKey].label}: ${STONES_PER_END} stones each × ${TOTAL_ENDS} ends`);
  bannerTimer = 4.5;
});
