/* Curling Clash — render.js
   Canvas render pass and the fixed-step update loop.
   Classic script, loaded in order by index.html; no modules, no network. */
// ================================================================
//  Main render + update loop
// ================================================================
function render() {
  ctx.drawImage(iceCanvas, 0, 0);

  // sweep brush trail: a soft polished streak that fades behind the brush
  if (sweepTrail.length > 1) {
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const [width, alpha, tint] of [[34, 0.20, '110,175,230'], [20, 0.34, '255,255,255'], [9, 0.5, '255,255,255']]) {
      ctx.lineWidth = width;
      for (let i = 1; i < sweepTrail.length; i++) {
        const a = sweepTrail[i - 1], b = sweepTrail[i];
        ctx.strokeStyle = `rgba(${tint},${alpha * Math.min(a.life, b.life)})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // aim guide + stone waiting at the hack
  if (phase === "aim" && currentTeam() === 0) {
    drawAimGuide(ctx);
    drawStone(ctx, { x: HACK.x, y: HACK.y, angle: 0, team: 0, counting: false });
    if (dragging) { // slingshot elastic
      ctx.strokeStyle = "rgba(230,57,80,.75)"; ctx.lineWidth = 3; ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.moveTo(HACK.x, HACK.y); ctx.lineTo(dragging.x, dragging.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if (phase === "ai") drawStone(ctx, { x: HACK.x, y: HACK.y, angle: 0, team: 1, counting: false });

  // stones in play (dead ones fade out at the boards)
  for (const s of stones) {
    if (s.dead) { ctx.save(); ctx.globalAlpha = 0.25; drawStone(ctx, s); ctx.restore(); }
    else drawStone(ctx, s);
  }

  // broom in front of a swept stone
  const active = stones.find(s => s.moving);
  if (active && ((active.team === 0 && sweeping) ||
      (active.team === 1 && active.aiSweep && speedOf(active) < 190) || demoFreeze && active.sweepPose))
    drawBrush(ctx, active.x + 30, active.y, active.team);

  if (impactFx) { // gold starburst at the collision point
    ctx.save(); ctx.strokeStyle = "rgba(255,180,40,.95)"; ctx.lineWidth = 3; ctx.lineCap = "round";
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.3, r1 = 14, r2 = 26 + (i % 3) * 7;
      ctx.beginPath();
      ctx.moveTo(impactFx.x + Math.cos(a) * r1, impactFx.y + Math.sin(a) * r1);
      ctx.lineTo(impactFx.x + Math.cos(a) * r2, impactFx.y + Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }
  // ice spray particles
  for (const p of particles) {
    ctx.fillStyle = `rgba(255,255,255,${clamp(p.life, 0, 1) * 0.9})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, 7); ctx.fill();
  }
}

let lastT = performance.now();
function frame(now) {
  const dt = clamp((now - lastT) / 1000, 0, 0.033);
  lastT = now;
  if (!demoFreeze) {
    sweeping = mouseSweep || !!keys["s"];
    if (phase === "sliding") {
      // sub-step so fast takeouts can't tunnel through stones
      const steps = 3;
      for (let i = 0; i < steps; i++) stepPhysics(dt / steps);
      if (stones.every(s => s.dead || speedOf(s) === 0)) finishThrow();
    } else if (phase === "ai") {
      aiTimer -= dt;
      if (aiTimer <= 0) {
        const t = aiChooseThrow();
        throwStone(1, t.angle, t.speed, t.spin, t.sweep); // sweep only if projected short
      }
    } else if (phase === "banner") {
      bannerTimer -= dt;
      if (bannerTimer <= 0) { hideBanner(); endNo++; startEnd(); }
    }
    if (bannerTimer > 0 && phase !== "banner" && phase !== "over") { // help banner auto-hide
      bannerTimer -= dt; if (bannerTimer <= 0) hideBanner();
    }
    sweepTrail = sweepTrail.filter(t => (t.life -= dt * 0.55) > 0);
    particles = particles.filter(p => {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
      return (p.life -= dt) > 0;
    });
  }
  render();
  requestAnimationFrame(frame);
}
