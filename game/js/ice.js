/* Curling Clash — ice.js
   Pre-rendered ice sheet, stone/brush drawing, aim-path preview.
   Classic script, loaded in order by index.html; no modules, no network. */
// ================================================================
//  Ice sheet rendering (pre-rendered once to an offscreen canvas)
// ================================================================
const iceCanvas = document.createElement("canvas");
iceCanvas.width = W; iceCanvas.height = H;
// Repainted only when the sheet changes, never per frame. Geometry,
// ring colours and label positions are identical on all three sheets;
// only the palette, board lettering and edge decor change, and decor
// stays in the edge bands (y < 70 or y > 490), clear of the house and
// the centre-line corridor.
function paintIce() {
  const pal = sheet().palette;
  const c = iceCanvas.getContext("2d");
  // base ice: vertical gradient with a soft glow behind the house
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, pal.base[0]); g.addColorStop(0.5, pal.base[1]); g.addColorStop(1, pal.base[2]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const glow = c.createRadialGradient(HOUSE_X, CENTER_Y, 40, HOUSE_X, CENTER_Y, 420);
  glow.addColorStop(0, pal.glow[0]); glow.addColorStop(1, pal.glow[1]);
  c.fillStyle = glow; c.fillRect(0, 0, W, H);

  // pebbled-ice texture: thousands of tiny frost speckles (deterministic)
  let seed = sheet().seed;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 5200; i++) {
    const x = rnd() * W, y = rnd() * H, r = 0.6 + rnd() * 1.5;
    c.fillStyle = rnd() > 0.5 ? pal.speckle[0] : pal.speckle[1];
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  // long skate / broom sheen streaks
  c.globalAlpha = 0.05; c.fillStyle = "#ffffff";
  for (let i = 0; i < 26; i++) {
    const y = rnd() * H;
    c.fillRect(rnd() * 300, y, 500 + rnd() * 500, 2 + rnd() * 5);
  }
  c.globalAlpha = 1;

  // sheet decor, edge bands only
  if (sheet().decor === "aurora") {
    // aurora ribbons drifting along the top and bottom ice edges
    const ribbon = (y0, amp, tint) => {
      c.strokeStyle = tint; c.lineWidth = 13; c.lineCap = "round";
      c.beginPath(); c.moveTo(-20, y0);
      c.bezierCurveTo(280, y0 - amp, 560, y0 + amp, 760, y0 - amp * 0.6);
      c.bezierCurveTo(880, y0 - amp * 1.1, 960, y0 + amp * 0.4, W + 20, y0);
      c.stroke();
    };
    ribbon(48, 13, "rgba(64,224,190,.20)");
    ribbon(60, 10, "rgba(150,110,255,.16)");
    ribbon(H - 48, 13, "rgba(64,224,190,.20)");
    ribbon(H - 60, 10, "rgba(150,110,255,.16)");
  }

  // side boards
  const board = c.createLinearGradient(0, 0, 0, 26);
  board.addColorStop(0, pal.board[0]); board.addColorStop(1, pal.board[1]);
  c.fillStyle = board; c.fillRect(0, 0, W, 24); c.fillRect(0, H - 24, W, 24);
  if (sheet().decor === "canyon") {
    // sedimentary strata striping across the boards
    const strata = ["rgba(255,205,150,.20)", "rgba(120,60,25,.35)",
                    "rgba(255,170,100,.16)", "rgba(80,40,16,.35)"];
    strata.forEach((tint, i) => {
      c.fillStyle = tint;
      c.fillRect(0, 3 + i * 6, W, 3); c.fillRect(0, H - 24 + 3 + i * 6, W, 3);
    });
  }
  c.fillStyle = pal.stripe; c.fillRect(0, 24, W, 3); c.fillRect(0, H - 27, W, 3);
  // arena lettering: sheet name on the outer boards, game name centre
  c.fillStyle = "rgba(220,238,255,.6)"; c.font = "800 13px sans-serif";
  c.textAlign = "center";
  for (const bx of [180, 500, 820]) {
    const text = bx === 500 ? "C U R L I N G   C L A S H" : pal.lettering;
    c.fillText(text, bx, 17);
    c.fillText(text, bx, H - 8);
  }
  c.textAlign = "left";

  // centre line + tee line
  c.strokeStyle = pal.line; c.lineWidth = 2;
  c.beginPath(); c.moveTo(30, CENTER_Y); c.lineTo(W - 20, CENTER_Y); c.stroke();
  c.beginPath(); c.moveTo(HOUSE_X, 40); c.lineTo(HOUSE_X, H - 40); c.stroke();

  // house rings: blue / white / red / white button (classic colours,
  // the same on every sheet so the house always reads instantly)
  const ring = (r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(HOUSE_X, CENTER_Y, r, 0, 7); c.fill(); };
  ring(RING.outer, "rgba(38,102,196,.88)");
  ring(RING.mid,   "rgba(248,252,255,.96)");
  ring(RING.inner, "rgba(214,48,72,.92)");
  ring(RING.button,"rgba(248,252,255,.98)");   // white button at the centre
  c.strokeStyle = "rgba(160,40,60,.55)"; c.lineWidth = 1.5;
  c.beginPath(); c.arc(HOUSE_X, CENTER_Y, RING.button, 0, 7); c.stroke();
  c.strokeStyle = "rgba(20,50,90,.35)"; c.lineWidth = 1.5;
  [RING.outer, RING.mid, RING.inner].forEach(r => {
    c.beginPath(); c.arc(HOUSE_X, CENTER_Y, r, 0, 7); c.stroke();
  });

  // hog line (red) and back line
  c.fillStyle = "rgba(214,48,72,.75)"; c.fillRect(HOG_X - 3, 27, 6, H - 54);
  c.fillStyle = "rgba(38,102,196,.6)"; c.fillRect(BACK_X - 2, 27, 4, H - 54);
  c.fillStyle = pal.label; c.font = "700 12px sans-serif";
  c.textAlign = "right"; c.fillText("HOG LINE", HOG_X - 10, 44);   // clear of the red line
  c.textAlign = "left";  c.fillText("BACK LINE", BACK_X + 10, 44); // clear of the back line
  c.textAlign = "right"; c.fillText("HOUSE", HOUSE_X - 10, CENTER_Y - RING.outer - 10);
  c.textAlign = "left";

  // hack (foothold) at the delivery end
  c.fillStyle = "#33475e";
  c.beginPath(); c.roundRect(HACK.x - 26, CENTER_Y - 30, 16, 60, 6); c.fill();
  c.fillStyle = "rgba(255,255,255,.25)"; c.fillRect(HACK.x - 24, CENTER_Y - 28, 4, 56);
  c.fillStyle = pal.labelSoft; c.fillText("HACK", HACK.x - 34, CENTER_Y + 52);

  // distance markers along the sheet
  c.fillStyle = pal.line; c.font = "600 11px sans-serif";
  for (let x = 200; x < HOG_X; x += 100) c.fillText("·", x, CENTER_Y - 8);
}
paintIce(); // default sheet; repainted on sheet switch

// ================================================================
//  Drawing stones, brush, effects
// ================================================================
function drawStone(c, s) {
  // soft contact shadow
  c.save();
  c.fillStyle = "rgba(25,55,95,.30)";
  c.beginPath(); c.ellipse(s.x + 3, s.y + 6, STONE_R * 1.02, STONE_R * 0.82, 0, 0, 7); c.fill();

  // granite body with radial shading for a 3-D look
  const g = c.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  g.addColorStop(0, "#fdfefe"); g.addColorStop(0.55, "#cfd9e2"); g.addColorStop(1, "#8fa3b5");
  c.fillStyle = g;
  c.beginPath(); c.arc(s.x, s.y, STONE_R, 0, 7); c.fill();
  c.strokeStyle = "rgba(60,85,110,.55)"; c.lineWidth = 1.2; c.stroke();
  // running band
  c.strokeStyle = "rgba(90,115,140,.5)"; c.lineWidth = 3;
  c.beginPath(); c.arc(s.x, s.y, STONE_R - 3.5, 0, 7); c.stroke();

  // coloured handle: a bar that rotates with the stone's spin
  const t = TEAM[s.team];
  c.translate(s.x, s.y); c.rotate(s.angle);
  const hg = c.createLinearGradient(0, -6, 0, 6);
  hg.addColorStop(0, t.light); hg.addColorStop(0.5, t.color); hg.addColorStop(1, t.dark);
  c.fillStyle = hg;
  c.beginPath(); c.roundRect(-11, -4.6, 22, 9.2, 4.6); c.fill();
  c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 1; c.stroke();
  c.fillStyle = "rgba(255,255,255,.85)";
  c.beginPath(); c.arc(0, 0, 3.1, 0, 7); c.fill();       // centre bolt
  c.fillStyle = t.dark;
  c.beginPath(); c.arc(8.6, 0, 2.2, 0, 7); c.fill();     // nose marker (shows rotation)
  c.restore();

  if (s.counting) { // gold halo on stones that are currently scoring
    c.save();
    c.strokeStyle = "rgba(255,180,40,.95)"; c.lineWidth = 3;
    c.setLineDash([6, 5]);
    c.beginPath(); c.arc(s.x, s.y, STONE_R + 5, performance.now() / 500, performance.now() / 500 + 7); c.stroke();
    c.restore();
  }
}

function drawBrush(c, x, y, team) {
  // a sweeping broom head just in front of the moving stone
  c.save(); c.translate(x, y);
  c.strokeStyle = "#8a5a2b"; c.lineWidth = 4; c.lineCap = "round";
  c.beginPath(); c.moveTo(6, -34); c.lineTo(0, -8); c.stroke();          // handle
  c.fillStyle = TEAM[team].color;
  c.beginPath(); c.roundRect(-17, -9, 34, 10, 4); c.fill();              // head
  c.strokeStyle = "rgba(240,220,170,.95)"; c.lineWidth = 2;
  for (let i = -14; i <= 14; i += 4) {                                    // bristles
    c.beginPath(); c.moveTo(i, 1); c.lineTo(i + (Math.random() * 4 - 2), 9); c.stroke();
  }
  c.restore();
}

let aimCache = { key: "", pts: [], end: null, contact: false };
function simulateAim() {
  // Same integrator as the shot calls and the CPU skip (simulateShot in
  // config.js), so the preview prices in this end's ice exactly.
  // Cached: recomputed only when aim, ice or stone positions change.
  const key = [aim.angle.toFixed(4), aim.power.toFixed(3), aim.spin, ice.name, sheetKey,
    stones.filter(s => !s.dead).map(s => Math.round(s.x) + "," + Math.round(s.y)).join(";")].join("|");
  if (key === aimCache.key) return aimCache;
  const v0 = MIN_POWER + aim.power * (MAX_POWER - MIN_POWER);
  const sim = simulateShot(aim.angle, v0, aim.spin, true);
  let pts = sim.pts, end = { x: sim.x, y: sim.y }, contact = false;
  for (let i = 0; i < pts.length; i++) { // stop the preview at first contact
    if (stones.some(s => !s.dead && Math.hypot(s.x - pts[i].x, s.y - pts[i].y) < STONE_R * 2)) {
      contact = true; end = pts[i]; pts = pts.slice(0, i + 1); break;
    }
  }
  aimCache = { key, pts, end, contact };
  return aimCache;
}
function drawAimGuide(c) {
  const { pts, end, contact } = simulateAim();
  if (!pts.length) return;
  c.save();
  // faint continuous curve under the dots so the bend reads clearly
  c.strokeStyle = "rgba(20,80,160,.28)"; c.lineWidth = 3; c.lineCap = "round";
  c.beginPath(); c.moveTo(HACK.x, HACK.y);
  for (const p of pts) c.lineTo(p.x, p.y);
  c.stroke();
  // dots along the simulated path, tapering as the stone slows
  const stride = Math.max(1, Math.round(pts.length / 46));
  pts.forEach((p, i) => {
    if (i % stride !== 0) return;
    const fade = 1 - i / pts.length;
    c.fillStyle = `rgba(16,72,150,${0.25 + fade * 0.6})`;
    c.beginPath(); c.arc(p.x, p.y, 2 + 2.4 * fade, 0, 7); c.fill();
  });
  // ghost stone at the predicted rest point (or first contact)
  c.strokeStyle = contact ? "rgba(200,60,60,.9)" : "rgba(20,80,160,.85)";
  c.lineWidth = 2; c.setLineDash([5, 4]);
  c.beginPath(); c.arc(end.x, end.y, STONE_R, 0, 7); c.stroke();
  c.setLineDash([]);
  c.fillStyle = contact ? "rgba(200,60,60,.95)" : "rgba(20,80,160,.9)";
  c.beginPath(); c.arc(end.x, end.y, 3, 0, 7); c.fill();
  c.restore();
}
