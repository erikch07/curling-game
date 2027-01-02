/* Curling Clash — config.js
   Sheet geometry, physics constants, formats, difficulties, sheets,
   opponents, match state.
   Classic script, loaded in order by index.html; no modules, no network. */
"use strict";
/* ================================================================
   Curling Clash — sheet geometry and shared shot mathematics
   ---------------------------------------------------------------
   Coordinate system: a 1000 x 560 logical ice sheet, scaled by CSS.
   The hack is on the left, the house (target rings) on the right,
   stones travel left -> right. All physics is in px and seconds.
   ================================================================ */

// ---------- geometry & physics constants ----------
const W = 1000, H = 560;
const CENTER_Y = H / 2;
const HOUSE_X = 795;                 // button (centre of the house)
const RING = { outer: 118, mid: 79, inner: 39, button: 13 };
const HOG_X = 600;                   // hog line: stones must cross it to stay
const BACK_X = HOUSE_X + RING.outer; // back line
const HACK = { x: 118, y: CENTER_Y };
const STONE_R = 16;
const FRICTION = 52;                 // ice deceleration, px/s^2
const SWEEP_FRICTION = 30;           // deceleration while sweeping
const CURL = 17;                     // peak lateral curl acceleration, px/s^2
const STOP_SPEED = 5;
const MIN_POWER = 130, MAX_POWER = 540;   // release speed range, px/s
let STONES_PER_END = 4, TOTAL_ENDS = 4;   // set by the format picker
const FORMATS = {
  sprint:       { ends: 4, stones: 4, label: "Sprint 4×4" },
  classic:      { ends: 6, stones: 6, label: "Classic 6 ends × 6" },
  championship: { ends: 8, stones: 8, label: "Championship 8×8" },
};
// CPU difficulty: aim error, weight error and how often it picks the
// aggressive takeout / protective guard instead of a safe draw.
// Tuned by whole-match simulation (200 Sprint matches per difficulty,
// shot-call player policy): player win rates Rookie ~88%, Club ~55%,
// Champion ~47% against a player who executes every preset perfectly
// (a human dragging by hand gives Champion far more room than that).
const DIFFICULTIES = {
  rookie:   { angleErr: 0.010,  weightErr: 0.034,  takeout: 0.55, guard: 0.40, label: "Rookie" },
  club:     { angleErr: 0.0018, weightErr: 0.0075, takeout: 0.99, guard: 0.90, label: "Club" },
  champion: { angleErr: 0.0009, weightErr: 0.0035, takeout: 1.00, guard: 0.90, label: "Champion" },
};
let difficulty = DIFFICULTIES.club;
let formatKey = "sprint"; // current format, for the help banner
let matchStats = { shots: 0, takeouts: 0, closest: Infinity };
// Signature twist: the ice changes every end. The forecast is shown
// before you throw, so reading the sheet is part of the tactics.
const ICE_CONDITIONS = [
  { name: "Standard ice", frictionMul: 1.00, drift: 0,   note: "true weight, honest curl" },
  { name: "Fast ice",     frictionMul: 0.82, drift: 0,   note: "stones run long — ease off" },
  { name: "Heavy ice",    frictionMul: 1.20, drift: 0,   note: "stones die early — add weight" },
  { name: "Cross-drift",  frictionMul: 1.00, drift: 6,   note: "sheet falls to the right ↓" },
  { name: "Keen curl",    frictionMul: 0.94, drift: 0,   note: "extra bend late in the slide", curlMul: 1.45 },
];
let ice = ICE_CONDITIONS[0];
const iceFriction = swept => (swept ? SWEEP_FRICTION : FRICTION) * ice.frictionMul;

// Three sheets: a sheet is a visual theme plus an ice-condition
// sequence tendency (indices into ICE_CONDITIONS). The five ice
// conditions themselves never change, so aim correction and balance
// carry over; what changes is which ice you are likely to face.
// Every sequence starts on Standard ice, so the pre-called opening
// Draw lands the same on all three sheets. Glacier Classic keeps the
// original rotation, so Classic + Nova is the round-2 experience.
const SHEETS = {
  aurora:  { name: "Aurora Night", seed: 7, decor: "aurora",
             iceCycle: [0, 3, 2, 4, 1, 4, 3, 4], // keen curl x3 + cross-drift x2, spread out: a bending match
             tagline: "Keen-curl and cross-drift ice ahead · drag back & release, or press Space",
             palette: { base: ["#dff3ee", "#f4fffc", "#c9e8e2"],
                        glow: ["rgba(120,255,220,.35)", "rgba(120,255,220,0)"],
                        speckle: ["rgba(255,255,255,.5)", "rgba(90,190,175,.35)"],
                        board: ["#123a3a", "#0b2428"], stripe: "rgba(57,208,176,.9)",
                        lettering: "A U R O R A   N I G H T",
                        line: "rgba(30,130,120,.55)",
                        label: "rgba(16,84,78,.85)", labelSoft: "rgba(16,84,78,.8)" } },
  classic: { name: "Glacier Classic", seed: 42, decor: "none",
             iceCycle: [0, 1, 2, 3, 4, 0, 1, 2], // the original rotation
             tagline: "Every ice in rotation · drag back & release, or press Space",
             palette: { base: ["#cfe6f7", "#eef7ff", "#c3def3"],
                        glow: ["rgba(255,255,255,.55)", "rgba(255,255,255,0)"],
                        speckle: ["rgba(255,255,255,.5)", "rgba(140,180,220,.35)"],
                        board: ["#274b73", "#16324f"], stripe: "rgba(255,201,77,.9)",
                        lettering: "G L A C I E R   C L A S S I C",
                        line: "rgba(70,120,175,.55)",
                        label: "rgba(30,70,120,.8)", labelSoft: "rgba(30,70,120,.75)" } },
  canyon:  { name: "Canyon Dusk", seed: 99, decor: "canyon",
             iceCycle: [0, 1, 2, 1, 3, 2, 1, 4], // fast + heavy: a weight match
             tagline: "Fast and heavy ice ahead · drag back & release, or press Space",
             palette: { base: ["#f7e8d5", "#fff7ea", "#eed9bd"],
                        glow: ["rgba(255,190,110,.40)", "rgba(255,190,110,0)"],
                        speckle: ["rgba(255,255,255,.5)", "rgba(210,150,90,.35)"],
                        board: ["#6b3418", "#3f1f0e"], stripe: "rgba(255,184,77,.9)",
                        lettering: "C A N Y O N   D U S K",
                        line: "rgba(160,95,50,.55)",
                        label: "rgba(110,58,24,.85)", labelSoft: "rgba(110,58,24,.8)" } },
};
let sheetKey = "aurora";
const sheet = () => SHEETS[sheetKey];
const iceForEnd = n => ICE_CONDITIONS[sheet().iceCycle[(n - 1) % sheet().iceCycle.length]];

// Three CPU skips: difficulty is how steady the hand is, opponent is
// how they choose to play. Nova's parameters are exactly the tuned
// round-2 literals (multipliers 1, pace 185, peel ring mid+16,
// scatter 1, guard offset 95), so the simulated balance baseline
// reproduces bit for bit; Koda and Mira trade takeout appetite,
// guard rate, pace and draw scatter around it.
const OPPONENTS = {
  nova: { name: "Nova", epithet: "Surgeon",
          color: "#2f7fe0", dark: "#1a549c", light: "#84bcf5",
          takeoutMul: 1.00, guardMul: 1.00, pace: 185,
          peelRing: RING.mid + STONE_R, drawScatter: 1.00, guardOffset: 95,
          tagline: "Balanced and precise — no free ends.",
          lines: { takeout: ["House is mine."],
                   counting2: ["Your move."],
                   player2: ["Hmm. Noted."],
                   guard: ["Covered."] } },
  koda: { name: "Koda", epithet: "Hammer",
          color: "#d96c00", dark: "#8f4700", light: "#ffb066",
          takeoutMul: 1.00, guardMul: 0.55, pace: 195,
          peelRing: RING.outer + STONE_R, drawScatter: 1.05, guardOffset: 80,
          tagline: "Hits everything. Guards almost nothing.",
          lines: { takeout: ["Cleared. Next.", "That one had to go."],
                   counting2: ["Two on the board. Come get them."],
                   player2: ["Enjoy it. I am coming through."],
                   guard: ["Fine. One guard."] } },
  mira: { name: "Mira", epithet: "Architect",
          color: "#7b4fd0", dark: "#4c2a8f", light: "#b79af2",
          takeoutMul: 0.72, guardMul: 1.00, pace: 200,
          peelRing: RING.outer + STONE_R, drawScatter: 0.75, guardOffset: 95,
          tagline: "Builds guards, draws tight, edits rarely.",
          lines: { takeout: ["A necessary edit."],
                   counting2: ["Structure holds."],
                   player2: ["Interesting. I will redraw it."],
                   guard: ["The door is closed."] } },
};
let opponentKey = "mira";
const opponent = () => OPPONENTS[opponentKey];
let oppLineIdx = 0; // rotates reply lines without consuming Math.random
const TEAM = [
  { name: "You",  color: "#e63950", dark: "#a31e33", light: "#ff8296" },
  // CPU skip: name and handle colour follow the chosen opponent
  { name: OPPONENTS[opponentKey].name, color: OPPONENTS[opponentKey].color,
    dark: OPPONENTS[opponentKey].dark, light: OPPONENTS[opponentKey].light },
];

// ---------- game state ----------
let stones = [];          // {x,y,vx,vy,spin,angle,team,moving,dead,counting}
let endNo = 1;            // current end, 1-based
let scores = [[], []];    // per-end points for [player, cpu]
let hammer = 1;           // team throwing last this end (the CPU skip starts with it, so you throw first)
let throwOrder = [];      // e.g. [1,0,1,0,...] hammer team throws last
let throwIdx = 0;         // index into throwOrder
let phase = "aim";        // aim | sliding | ai | banner | over
let aim = { angle: 0, power: 0.33, spin: 1 }; // draw weight, not a launch
let dragging = null;      // {x,y} pointer while aiming
let sweeping = false;     // player is sweeping right now
let mouseSweep = false;   // mouse button held during a slide
let sweepTrail = [];      // fading brush marks {x,y,life}
let particles = [];       // ice spray {x,y,vx,vy,life}
let bannerTimer = 0, aiTimer = 0;
let soundOn = true, audioCtx = null;
let demoFreeze = false;   // screenshot staging: render a posed scene
let suggestedShot = null; // shot call currently highlighted ("draw" on throw 1)
let throwSnapshot = null; // dead-stone counts before the current throw (stats)
let mode = "match";       // "match" | "puzzle" (called-shot challenges)
let puzzle = null;        // current PUZZLES entry in puzzle mode

// Called-shot puzzles: one stone, a declared target, instant retry.
// Hand-aim only (shot calls are off), so the preview line is the tool
// and the contact outcome is the gamble. Coordinates are logical px.
const PUZZLES = [
  { id: "peel", title: "Peel & Stay", iceIndex: 0, throws: 1,
    goal: "Remove the shot stone — and stay in the house counting.",
    stones: [{ team: 1, x: HOUSE_X, y: CENTER_Y }] },
  { id: "double", title: "Double Clear", iceIndex: 0, throws: 1,
    goal: "One stone, both counters gone from the house.",
    stones: [{ team: 1, x: HOUSE_X - 30, y: CENTER_Y },
             { team: 1, x: HOUSE_X + 40, y: CENTER_Y }] },
  { id: "thread", title: "Thread the Guard", iceIndex: 4, throws: 1,
    goal: "Curl around the guard and out-count the shot stone. Guard stays.",
    stones: [{ team: 1, x: 655, y: CENTER_Y },
             { team: 1, x: 830, y: 318 }] },
];
let impactFx = null;      // {x,y} collision starburst (takeout staging)

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

// ---------- small helpers ----------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function gauss(sd) { // Box–Muller, for AI aim error
  let u = 0, v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * sd;
}
const speedOf = s => Math.hypot(s.vx, s.vy);
const currentTeam = () => throwOrder[throwIdx];
const stonesLeft = t => throwOrder.slice(throwIdx).filter(x => x === t).length;

// ---------- shared shot mathematics ----------
// One integrator for the aim preview, the player's shot calls and the CPU skip,
// so all three read the same ice (friction, curl and cross-drift alike).
function simulateShot(angle, speed, spin, collect) {
  let x = HACK.x, y = HACK.y;
  let vx = Math.cos(angle) * speed, vy = Math.sin(angle) * speed;
  const dt = 1 / 120, pts = collect ? [] : null;
  for (let i = 0; i < 2400; i++) {
    const sp = Math.hypot(vx, vy);
    if (sp < STOP_SPEED) break;
    const curlA = spin * CURL * (ice.curlMul || 1) * clamp(1.25 - sp / 320, 0.25, 1.25);
    const ux = vx / sp, uy = vy / sp;
    vx += (-ux * iceFriction(false) - uy * curlA) * dt;
    vy += (-uy * iceFriction(false) + ux * curlA + ice.drift) * dt;
    if (Math.hypot(vx, vy) < STOP_SPEED || (vx * ux + vy * uy) <= 0) { vx = 0; vy = 0; }
    x += vx * dt; y += vy * dt;
    if (pts) pts.push({ x, y });
    if (x > W - 10 || y < 34 || y > H - 34) break;
  }
  return { x, y, pts };
}
// Aim at a target point on this end's ice: start from draw weight
// v = sqrt(2*a*d) (plus takeout pace), then numerically correct the
// line for spin curl, keen-curl and cross-drift until the simulated
// path crosses the target. Draws/guards also correct the weight so
// the stone rests on the target instead of short or through.
function aimAtTarget(tx, ty, extraSpeed, spin) {
  const d = Math.hypot(tx - HACK.x, ty - HACK.y);
  let speed = clamp(Math.sqrt(2 * iceFriction(false) * d + extraSpeed * extraSpeed),
                    MIN_POWER, MAX_POWER);
  let angle = Math.atan2(ty - HACK.y, tx - HACK.x);
  for (let i = 0; i < 4; i++) {
    const sim = simulateShot(angle, speed, spin, true);
    let yAt = sim.y; // rest height if the stone stops short of the target
    for (let j = 1; j < sim.pts.length; j++) {
      const a = sim.pts[j - 1], b = sim.pts[j];
      if (a.x < tx && b.x >= tx) {
        yAt = a.y + (b.y - a.y) * (tx - a.x) / Math.max(1e-6, b.x - a.x);
        break;
      }
    }
    angle -= (yAt - ty) / Math.max(120, tx - HACK.x); // bend the line back
    if (!extraSpeed) { // stopping distance grows with v^2: rescale weight
      const travelled = Math.max(60, sim.x - HACK.x);
      speed = clamp(speed * Math.sqrt(Math.max(60, tx - HACK.x) / travelled),
                    MIN_POWER, MAX_POWER);
    }
  }
  return { angle: clamp(angle, -0.42, 0.42), speed };
}
