/* Curling Clash — ui.js
   Scoreboard, status line, banner, power meter, sound.
   Classic script, loaded in order by index.html; no modules, no network. */
// ================================================================
//  UI: scoreboard, status, banner, power meter
// ================================================================
const $ = id => document.getElementById(id);
function setStatus(big, small) { $("statusBig").textContent = big; $("statusSmall").textContent = small; }
function showBanner(t, s) { $("bannerT").textContent = t; $("bannerS").textContent = s; $("banner").classList.add("show"); }
function hideBanner() { $("banner").classList.remove("show"); }

function updateScoreboard() {
  const ends = Math.max(TOTAL_ENDS, scores[0].length, endNo);
  let html = "<tr><th></th>";
  for (let i = 1; i <= ends; i++) html += `<th>${i}</th>`;
  html += "<th>TOTAL</th><th>HAMMER</th></tr>";
  for (let t = 0; t < 2; t++) {
    html += `<tr><td class="team"><span class="dot" style="background:${TEAM[t].color}"></span>${TEAM[t].name}</td>`;
    for (let i = 0; i < ends; i++) {
      const v = scores[t][i];
      html += `<td class="${i === endNo - 1 && phase !== "over" ? "cur" : ""}">${v === undefined ? "–" : v}</td>`;
    }
    const hammerIcon = '<svg width="20" height="20" viewBox="0 0 24 24" aria-label="hammer" style="vertical-align:-3px"><path d="M13.8 3.2l7 7-2.6 2.6-7-7z" fill="#c8d8ea"/><path d="M11.5 8.5l4 4L7 21a2.1 2.1 0 0 1-3-3z" fill="#d99a4e"/></svg>';
    html += `<td class="total">${sum(scores[t])}</td><td>${hammer === t ? hammerIcon : ""}</td></tr>`;
  }
  $("scoreTable").innerHTML = html;
  // stones-remaining pips (puzzle mode: just your called shots)
  let pips = "";
  if (mode === "puzzle" && puzzle) {
    pips += `<span>You</span>`;
    for (let i = 0; i < puzzle.throws; i++)
      pips += `<span class="pip ${i < puzzle.throws - stonesLeft(0) ? "used" : ""}" style="background:${TEAM[0].color}"></span>`;
    $("pips").innerHTML = pips;
    return;
  }
  for (let t = 0; t < 2; t++) {
    pips += `<span>${TEAM[t].name}</span>`;
    for (let i = 0; i < STONES_PER_END; i++)
      pips += `<span class="pip ${i < STONES_PER_END - stonesLeft(t) ? "used" : ""}" style="background:${TEAM[t].color}"></span>`;
    if (t === 0) pips += "<span style='width:14px'></span>";
  }
  $("pips").innerHTML = pips;
}
function updatePower() {
  const pct = Math.round(aim.power * 100);
  $("powerFill").style.width = pct + "%";
  $("powerPct").textContent = pct + "%";
  // tick marking draw weight (speed that stops on the button)
  const drawV = Math.sqrt(2 * iceFriction(false) * (HOUSE_X - HACK.x));
  $("drawTick").style.left = ((drawV - MIN_POWER) / (MAX_POWER - MIN_POWER) * 100) + "%";
}

// ================================================================
//  Sound (tiny WebAudio clicks, no assets)
// ================================================================
function clickSound(vol) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "triangle"; o.frequency.value = 1900 + Math.random() * 500;
    g.gain.setValueAtTime(vol * 0.18, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.09);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.1);
  } catch (e) { /* audio unavailable — play silently */ }
}
