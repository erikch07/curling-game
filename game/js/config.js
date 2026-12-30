/* Curling Clash — config.js
   Sheet geometry, physics constants, formats, difficulties, match state.
   Classic script, loaded in order by index.html; no modules, no network. */
"use strict";
/* ================================================================
   Curling Clash — original single-file curling game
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
const DIFFICULTIES = {
  rookie:   { angleErr: 0.011,  weightErr: 0.038, takeout: 0.45, guard: 0.30, label: "Rookie" },
  club:     { angleErr: 0.0055, weightErr: 0.020, takeout: 0.72, guard: 0.55, label: "Club" },
  champion: { angleErr: 0.0028, weightErr: 0.010, takeout: 0.88, guard: 0.72, label: "Champion" },
};
let difficulty = DIFFICULTIES.club;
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
const iceForEnd = n => ICE_CONDITIONS[(n - 1) % ICE_CONDITIONS.length];
const iceFriction = swept => (swept ? SWEEP_FRICTION : FRICTION) * ice.frictionMul;
const TEAM = [
  { name: "You",  color: "#e63950", dark: "#a31e33", light: "#ff8296" },
  { name: "Nova", color: "#2f7fe0", dark: "#1a549c", light: "#84bcf5" }, // CPU skip
];

// ---------- game state ----------
let stones = [];          // {x,y,vx,vy,spin,angle,team,moving,dead,counting}
let endNo = 1;            // current end, 1-based
let scores = [[], []];    // per-end points for [player, cpu]
let hammer = 0;           // team throwing last this end
let throwOrder = [];      // e.g. [1,0,1,0,...] hammer team throws last
let throwIdx = 0;         // index into throwOrder
let phase = "aim";        // aim | sliding | ai | banner | over
let aim = { angle: 0, power: 0.52, spin: 1 };
let dragging = null;      // {x,y} pointer while aiming
let sweeping = false;     // player is sweeping right now
let mouseSweep = false;   // mouse button held during a slide
let sweepTrail = [];      // fading brush marks {x,y,life}
let particles = [];       // ice spray {x,y,vx,vy,life}
let bannerTimer = 0, aiTimer = 0;
let soundOn = true, audioCtx = null;
let demoFreeze = false;   // screenshot staging: render a posed scene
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
