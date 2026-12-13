// Lantern Tide — input and the frame loop. Rules live in world.js,
// drawing in render.js, sound in audio.js.

import { createGame, update, beginCharge, releaseCast, strike, chooseSpot,
         cycleBait, resolveCatch, openShop, openLog, closePanel, buyGear,
         startDay } from "./world.js";
import { GEAR } from "./config.js";
import { render } from "./render.js";
import { playCues, wakeAudio, setMuted, isMuted } from "./audio.js";
import { applyShot } from "./shots.js";

const canvas = document.getElementById("lagoon");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 7);
const g = createGame(seed);
const shot = params.get("shot");
if (shot) applyShot(g, shot);

const input = { hold: false };
let pressStartedAt = 0;

function press() {
  wakeAudio();
  input.hold = true;
  pressStartedAt = performance.now();
  if (g.phase === "title") { beginCharge(g); return; }
  if (g.phase === "aim") beginCharge(g);
  else if (g.phase === "waiting" || g.phase === "bite") strike(g);
  else if (g.phase === "caught") resolveCatch(g, true);
  else if (g.phase === "dayend") startDay(g, true);
}

function release() {
  input.hold = false;
  if (g.phase === "charging") releaseCast(g);
}

window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  wakeAudio();
  if (k === " ") { e.preventDefault(); press(); return; }
  if (k === "m") { setMuted(!isMuted()); return; }
  if (g.phase === "shop") {
    if (k === "arrowup" || k === "w") g.shopRow = (g.shopRow + GEAR.length - 1) % GEAR.length;
    else if (k === "arrowdown" || k === "s") g.shopRow = (g.shopRow + 1) % GEAR.length;
    else if (k === "enter") buyGear(g, g.shopRow);
    else if (k === "escape" || k === "b") closePanel(g);
    return;
  }
  if (g.phase === "log") {
    if (k === "escape" || k === "l" || k === "enter") closePanel(g);
    return;
  }
  if (k >= "1" && k <= "4") chooseSpot(g, Number(k) - 1);
  else if (k === "q") cycleBait(g, -1);
  else if (k === "e") cycleBait(g, 1);
  else if (k === "b") openShop(g);
  else if (k === "l") openLog(g);
  else if (k === "enter") {
    if (g.phase === "title") beginCharge(g);
    else if (g.phase === "caught") resolveCatch(g, true);
    else if (g.phase === "dayend") startDay(g, true);
  } else if (k === "x" && g.phase === "caught") resolveCatch(g, false);
  else if (k === "escape") closePanel(g);
});

window.addEventListener("keyup", (e) => {
  if (e.key === " ") { e.preventDefault(); release(); }
});

canvas.addEventListener("pointerdown", (e) => {
  canvas.setPointerCapture(e.pointerId);
  // Clicking a spot label area chooses that spot instead of casting.
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (canvas.width / rect.width);
  const y = (e.clientY - rect.top) * (canvas.height / rect.height);
  if (g.phase === "aim" && y > 440 && y < 540) {
    const spotsX = [430, 650, 880, 1100];
    let best = 0, bd = 1e9;
    spotsX.forEach((sx, i) => { const d = Math.abs(sx - x); if (d < bd) { bd = d; best = i; } });
    if (bd < 110) { chooseSpot(g, best); return; }
  }
  if (g.phase === "shop" || g.phase === "log") { closePanel(g); return; }
  press();
});
canvas.addEventListener("pointerup", release);
canvas.addEventListener("pointercancel", release);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(g, dt, input);
  else { g.time += dt; playCues(g.events); }
  playCues(g.events);
  render(ctx, g);
  if (shot && !window.__shotReady) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Small handle for headless tests and curious players.
window.__lanternTide = g;
