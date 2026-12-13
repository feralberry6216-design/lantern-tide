// Lantern Tide — all art drawn in code on one 1280×800 canvas.
// The sky, water and light follow the lagoon clock; screenshots are real
// renders of the states shots.js stages.

import { SPOTS, BAITS, GEAR, RARITY_NAMES } from "./config.js";
import { WATER_Y, PIER_X, ROD_TIP, phaseOf, clockText, spot, bait } from "./world.js";
import { clamp, lerp } from "./random.js";

export const W = 1280, H = 800;

// Sky palettes keyed by hour: [top, horizon, waterTop, waterDeep, sun]
const SKY = [
  [6,   "#2c3e63", "#e8a87c", "#3d6b8a", "#17344a", "#ffb37c"],
  [8.5, "#6fa8c8", "#cfe4ee", "#4a86a8", "#1d4a66", "#fff2c8"],
  [13,  "#5b9bd5", "#d8ecf4", "#3f84b0", "#1a4a6e", "#fff7d6"],
  [16.5,"#7d9cc4", "#f2d5a0", "#4a7d9e", "#1d4258", "#ffd98a"],
  [18.75,"#3a3a63", "#e8836b", "#33526e", "#12283c", "#ff9a66"],
  [20,  "#141c33", "#4a4468", "#1d324a", "#0a1826", "#e8e4d0"],
];

function skyAt(hour) {
  for (let i = 0; i < SKY.length - 1; i++) {
    const a = SKY[i], b = SKY[i + 1];
    if (hour >= a[0] && hour <= b[0]) {
      const t = (hour - a[0]) / (b[0] - a[0]);
      return [1, 2, 3, 4, 5].map((k) => mix(a[k], b[k], t));
    }
  }
  return SKY[SKY.length - 1].slice(1);
}

function mix(c1, c2, t) {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(",")})`;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(10,22,36,${alpha})`;
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = "rgba(232,199,102,0.55)"; ctx.lineWidth = 1.5; ctx.stroke();
}

function text(ctx, s, x, y, { size = 18, color = "#eef4f8", align = "left",
                              weight = "400", font = "Georgia, serif" } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(6,14,24,0.55)";
  ctx.fillText(s, x + 1.5, y + 1.5);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function drawSky(ctx, g, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal[0]); grad.addColorStop(1, pal[1]);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, WATER_Y);
  const phase = phaseOf(g.hour);
  // Sun / moon arc across the day.
  const t = clamp((g.hour - 6) / 14, 0, 1);
  const sx = lerp(180, 1120, t), sy = 330 - Math.sin(t * Math.PI) * 235;
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 130);
  glow.addColorStop(0, pal[4]); glow.addColorStop(1, "rgba(255,220,150,0)");
  ctx.globalAlpha = phase === "night" ? 0.5 : 0.85;
  ctx.fillStyle = glow; ctx.fillRect(sx - 140, sy - 140, 280, 280);
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal[4];
  ctx.beginPath(); ctx.arc(sx, sy, phase === "night" ? 22 : 30, 0, Math.PI * 2); ctx.fill();
  if (phase === "night" || phase === "dusk") {
    ctx.fillStyle = "rgba(255,255,240,0.85)";
    for (let i = 0; i < 70; i++) {
      const x = (i * 173) % W, y = (i * 97) % 300;
      ctx.globalAlpha = 0.3 + ((i * 37) % 10) / 14;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Far headland + lighthouse.
  ctx.fillStyle = "rgba(24,44,62,0.75)";
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y); ctx.lineTo(0, 372); ctx.quadraticCurveTo(300, 330, 560, 386);
  ctx.quadraticCurveTo(900, 348, 1280, 392); ctx.lineTo(1280, WATER_Y); ctx.closePath(); ctx.fill();
  const lx = 1152, ly = 268;
  ctx.fillStyle = "#e8e0cc"; ctx.fillRect(lx, ly, 26, 118);
  ctx.fillStyle = "#c8553d";
  ctx.fillRect(lx, ly + 26, 26, 18); ctx.fillRect(lx, ly + 68, 26, 18);
  ctx.fillStyle = "#22303f"; ctx.fillRect(lx - 3, ly - 14, 32, 14);
  const lampOn = phase !== "day";
  if (lampOn) {
    const beam = ctx.createRadialGradient(lx + 13, ly - 4, 2, lx + 13, ly - 4, 90);
    beam.addColorStop(0, "rgba(255,230,160,0.95)"); beam.addColorStop(1, "rgba(255,230,160,0)");
    ctx.fillStyle = beam; ctx.fillRect(lx - 80, ly - 94, 186, 186);
  }
  ctx.fillStyle = lampOn ? "#ffe9a8" : "#9db4c4";
  ctx.beginPath(); ctx.arc(lx + 13, ly - 4, 7, 0, Math.PI * 2); ctx.fill();
}

function drawWater(ctx, g, pal) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal[2]); grad.addColorStop(1, pal[3]);
  ctx.fillStyle = grad; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Light path + moving wave strokes.
  ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    const y = WATER_Y + 22 + row * 40;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const yy = y + Math.sin(x / 90 + g.time * 1.3 + row * 1.7) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Ambient fish shadows drifting under the surface.
  ctx.fillStyle = "rgba(8,26,40,0.35)";
  for (let i = 0; i < 7; i++) {
    const x = ((i * 211 + g.time * (9 + i * 2)) % (W + 160)) - 80;
    const y = WATER_Y + 70 + (i % 4) * 66 + Math.sin(g.time + i * 2) * 8;
    drawFishShape(ctx, x, y, 26 + (i % 3) * 9, 1, "rgba(8,26,40,0.35)", "rgba(8,26,40,0.35)");
  }
  if (g.weather.id === "drizzle") {
    ctx.strokeStyle = "rgba(220,235,245,0.35)"; ctx.lineWidth = 1.4;
    for (let i = 0; i < 60; i++) {
      const x = (i * 137 + g.time * 260) % W, y = (i * 89 + g.time * 620) % H;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 15); ctx.stroke();
    }
  }
}

export function drawFishShape(ctx, x, y, len, dir, body, fin) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  ctx.fillStyle = fin;
  ctx.beginPath();                       // tail
  ctx.moveTo(-len * 0.42, 0); ctx.lineTo(-len * 0.72, -len * 0.3);
  ctx.lineTo(-len * 0.66, 0); ctx.lineTo(-len * 0.72, len * 0.3);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath();                       // body
  ctx.ellipse(0, 0, len * 0.5, len * 0.24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = fin;                   // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -len * 0.2); ctx.lineTo(len * 0.1, -len * 0.42);
  ctx.lineTo(len * 0.22, -len * 0.16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(10,20,30,0.9)";  // eye
  ctx.beginPath(); ctx.arc(len * 0.32, -len * 0.05, Math.max(2, len * 0.045), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSpots(ctx, g) {
  for (let i = 0; i < SPOTS.length; i++) {
    const s = SPOTS[i], active = i === g.spotIdx;
    // Reeds, buoy, channel markers, wreck mast — each spot reads at a glance.
    if (s.id === "reeds") {
      ctx.strokeStyle = "#4d7a3f"; ctx.lineWidth = 4;
      for (let k = -3; k <= 3; k++) {
        ctx.beginPath(); ctx.moveTo(s.x + k * 13, WATER_Y + 26);
        ctx.quadraticCurveTo(s.x + k * 15, WATER_Y - 46, s.x + k * 19, WATER_Y - 84 - Math.abs(k) * -6);
        ctx.stroke();
      }
    } else if (s.id === "buoy") {
      ctx.fillStyle = "#c8553d";
      ctx.beginPath(); ctx.moveTo(s.x - 20, WATER_Y + 8); ctx.lineTo(s.x + 20, WATER_Y + 8);
      ctx.lineTo(s.x + 10, WATER_Y - 26); ctx.lineTo(s.x - 10, WATER_Y - 26); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(s.x, WATER_Y - 36, 8, 0, Math.PI * 2); ctx.fill();
      const glow = ctx.createRadialGradient(s.x, WATER_Y - 36, 2, s.x, WATER_Y - 36, 74);
      glow.addColorStop(0, "rgba(255,220,140,0.55)"); glow.addColorStop(1, "rgba(255,220,140,0)");
      ctx.fillStyle = glow; ctx.fillRect(s.x - 76, WATER_Y - 112, 152, 152);
    } else if (s.id === "channel") {
      ctx.fillStyle = "#e8e0cc";
      ctx.fillRect(s.x - 4, WATER_Y - 44, 8, 52);
      ctx.fillStyle = "#4a7fb5"; ctx.fillRect(s.x - 4, WATER_Y - 44, 8, 12);
    } else if (s.id === "wreck") {
      ctx.strokeStyle = "#3a2e26"; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(s.x - 34, WATER_Y + 20); ctx.lineTo(s.x - 6, WATER_Y - 118); ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(s.x - 46, WATER_Y - 66); ctx.lineTo(s.x + 26, WATER_Y - 88); ctx.stroke();
      ctx.fillStyle = "rgba(30,24,20,0.85)";
      ctx.beginPath(); ctx.ellipse(s.x + 16, WATER_Y + 16, 74, 17, -0.06, 0, Math.PI * 2); ctx.fill();
    }
    if (active && g.phase === "aim") {
      ctx.strokeStyle = "rgba(232,199,102,0.9)"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(s.x, WATER_Y + 14, 62, 13, 0, 0, Math.PI * 2); ctx.stroke();
    }
    text(ctx, `${s.key} ${s.name}`, s.x, WATER_Y + 52,
      { size: 16, align: "center", color: active ? "#ffd98a" : "rgba(230,240,248,0.75)",
        weight: active ? "700" : "400" });
  }
}

function drawPierAndAngler(ctx, g) {
  // Pier planks + posts.
  ctx.fillStyle = "#5a4230"; ctx.fillRect(0, WATER_Y - 6, 300, 16);
  ctx.fillStyle = "#6e5238";
  for (let x = 6; x < 300; x += 42) ctx.fillRect(x, WATER_Y - 6, 36, 5);
  ctx.fillStyle = "#463324";
  for (const x of [26, 128, 238, 288]) ctx.fillRect(x, WATER_Y + 8, 14, 120);
  // Lantern on the pier post — brighter with better gear.
  const lampR = 60 + g.gear.lantern * 42;
  const glow = ctx.createRadialGradient(292, WATER_Y - 62, 3, 292, WATER_Y - 62, lampR);
  glow.addColorStop(0, "rgba(255,214,130,0.65)"); glow.addColorStop(1, "rgba(255,214,130,0)");
  ctx.fillStyle = glow; ctx.fillRect(292 - lampR, WATER_Y - 62 - lampR, lampR * 2, lampR * 2);
  ctx.strokeStyle = "#2c2118"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(292, WATER_Y - 6); ctx.lineTo(292, WATER_Y - 76); ctx.stroke();
  ctx.fillStyle = "#ffd98a"; rr(ctx, 282, WATER_Y - 76, 20, 26, 4); ctx.fill();
  ctx.strokeStyle = "#2c2118"; ctx.lineWidth = 2; ctx.stroke();

  // The angler in oilskins.
  const ax = PIER_X, ay = WATER_Y - 8;
  const lean = g.phase === "charging" ? -g.charge * 9
    : g.phase === "fight" ? (g.fight && g.fight.reeling ? 7 : 2) : 0;
  ctx.strokeStyle = "#2e3d4d"; ctx.lineWidth = 11; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax - 13, ay); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax + 15, ay); ctx.stroke();
  ctx.strokeStyle = "#d9a441"; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax + lean, ay - 102); ctx.stroke();
  ctx.fillStyle = "#e8b98a";
  ctx.beginPath(); ctx.arc(ax + lean + 2, ay - 118, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#b8573d";                       // sou'wester hat
  ctx.beginPath(); ctx.ellipse(ax + lean + 2, ay - 126, 21, 6, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(ax + lean - 9, ay - 140, 22, 15);
  ctx.strokeStyle = "#d9a441"; ctx.lineWidth = 9;  // arms to the rod grip
  ctx.beginPath(); ctx.moveTo(ax + lean, ay - 96); ctx.lineTo(ax + 34, ay - 84); ctx.stroke();

  // Rod, bent by charge or by the fish.
  const bend = g.phase === "charging" ? g.charge * 34
    : g.phase === "fight" ? 18 + (g.fight ? g.fight.tension * 38 : 0)
    : g.phase === "bite" ? 24 : 6;
  const grip = { x: ax + 34, y: ay - 84 };
  const tip = { x: ROD_TIP.x + 42 + bend * 0.4, y: ROD_TIP.y - 34 + bend };
  ctx.strokeStyle = "#3a2a1c"; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(grip.x - 16, grip.y + 10);
  ctx.quadraticCurveTo(lerp(grip.x, tip.x, 0.55), lerp(grip.y, tip.y, 0.55) - 16, tip.x, tip.y);
  ctx.stroke();
  return tip;
}

function drawLineAndBobber(ctx, g, tip) {
  const b = g.bobber;
  if (!b) return;
  ctx.strokeStyle = "rgba(240,248,255,0.85)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  const sag = g.phase === "fight" ? 6 : 44;
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, b.y) + sag * 0.4, b.x, b.y - b.dip * 12);
  ctx.stroke();
  if (b.landed || g.phase === "fight") {
    // The approaching shadow of the fish about to bite.
    if ((g.phase === "waiting" || g.phase === "bite") && g.fish) {
      const near = g.phase === "bite" ? 14 : 66;
      drawFishShape(ctx, b.x - near, WATER_Y + 44, 44, 1,
        "rgba(8,26,40,0.5)", "rgba(8,26,40,0.5)");
    }
    if (g.phase === "fight" && g.fish) {
      const sp = g.fish.species;
      const fy = WATER_Y + 40 + Math.sin(g.time * 6) * 10;
      drawFishShape(ctx, b.x, fy, 58 + g.fish.kg * 7, g.fight.running ? 1 : -1, sp.hue, sp.fin);
      if (g.fight.running) text(ctx, "!", b.x + 44, fy - 26,
        { size: 34, color: "#ff8a66", weight: "700" });
    }
  }
  // Bobber.
  const by = b.y - (b.dip || 0) * 12 + (b.landed ? Math.sin(g.time * 2.4) * 2 : 0);
  ctx.fillStyle = "#f4f0e4";
  ctx.beginPath(); ctx.arc(b.x, by, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#c8553d";
  ctx.beginPath(); ctx.arc(b.x, by, 9, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(20,30,40,0.6)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(b.x, by, 9, 0, Math.PI * 2); ctx.stroke();
  if (g.phase === "bite") {
    text(ctx, "!", b.x, by - 30, { size: 44, align: "center", color: "#ffd166", weight: "700" });
    ctx.strokeStyle = "rgba(255,209,102,0.9)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(b.x, WATER_Y + 8, 40 + Math.sin(g.time * 14) * 7, 10, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = "rgba(8,18,30,0.75)"; rr(ctx, x, y, w, h, 6); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) { rr(ctx, x + 2, y + 2, (w - 4) * clamp(frac, 0, 1), h - 4, 4); ctx.fill(); }
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1;
  rr(ctx, x, y, w, h, 6); ctx.stroke();
  if (label) text(ctx, label, x + w / 2, y + h / 2 + 6,
    { size: 15, align: "center", weight: "700" });
}

function drawHud(ctx, g) {
  panel(ctx, 16, 14, 470, 86);
  text(ctx, `Day ${g.day} · ${clockText(g.hour)} · ${phaseOf(g.hour)} · ${g.weather.name}`,
    34, 46, { size: 24, weight: "700", color: "#ffd98a" });
  text(ctx, `${g.shells} shells · caught today ${g.dayLog.length} · earned ${g.dayEarned}`,
    34, 76, { size: 19 });
  panel(ctx, 816, 14, 448, 86);
  text(ctx, `Spot: ${spot(g).name}   Bait: ${bait(g).name} (${bait(g).cost})`,
    834, 46, { size: 20, weight: "700" });
  text(ctx, `Rod ${GEAR[0].steps[g.gear.rod]} · Line ${GEAR[1].steps[g.gear.line]}`,
    834, 76, { size: 17, color: "#bcd2e2" });
  // Pier contracts, always in view.
  panel(ctx, 924, 112, 340, 34 + g.contracts.length * 30);
  text(ctx, "Pier contracts", 942, 140, { size: 18, weight: "700", color: "#ffd98a" });
  g.contracts.forEach((c, i) => {
    const prog = c.kind === "heavy" ? `${c.progress.toFixed(1)}/${c.target} kg`
      : `${Math.min(c.progress, c.target)}/${c.target}`;
    text(ctx, `${c.done ? "✓" : "·"} ${c.label}  ${prog}  (+${c.pay})`, 942, 168 + i * 30,
      { size: 15.5, color: c.done ? "#9fd48a" : "#e6eef5" });
  });
  if (g.bannerT > 0 && g.banner) {
    ctx.font = "700 30px Georgia, serif";
    const w = ctx.measureText(g.banner).width + 56;
    panel(ctx, (W - w) / 2, 118, w, 52, 0.88);
    text(ctx, g.banner, W / 2, 154, { size: 30, align: "center", weight: "700", color: "#ffe9a8" });
  }
  if (g.messageT > 0 && g.message) {
    panel(ctx, 190, H - 64, 900, 46, 0.78);
    text(ctx, g.message, W / 2, H - 34, { size: 20, align: "center" });
  }
}

function drawCharge(ctx, g) {
  if (g.phase !== "charging") return;
  const x = 390, y = H - 150, w = 500;
  panel(ctx, x - 18, y - 44, w + 36, 92);
  text(ctx, "Cast power — release in the gold notch", x + w / 2, y - 16,
    { size: 19, align: "center", weight: "700", color: "#ffd98a" });
  bar(ctx, x, y, w, 26, g.charge, g.charge > 0.9 ? "#e2725b" : "#e8c766");
  ctx.fillStyle = "rgba(159,212,138,0.85)";
  ctx.fillRect(x + w * 0.66, y - 4, w * 0.12, 34);
  text(ctx, "sweet spot", x + w * 0.72, y + 48, { size: 15, align: "center", color: "#9fd48a" });
}

function drawFight(ctx, g) {
  if (g.phase !== "fight" || !g.fight) return;
  const f = g.fight;
  panel(ctx, 340, H - 168, 600, 104);
  const tColor = f.tension > 0.8 ? "#e2483d" : f.tension > 0.55 ? "#e8a13d" : "#7fb069";
  text(ctx, "Line tension", 364, H - 136, { size: 17, weight: "700" });
  bar(ctx, 500, H - 154, 400, 24, f.tension, tColor,
    f.tension > 0.8 ? "LET GO!" : "");
  text(ctx, "Distance", 364, H - 100, { size: 17, weight: "700" });
  bar(ctx, 500, H - 118, 400, 24, f.dist / 128, "#4a86a8", `${Math.round(f.dist)} m`);
  text(ctx, f.running ? "It runs — release the reel!" : "Hold Space / mouse to reel",
    640, H - 76, { size: 19, align: "center", weight: "700",
                   color: f.running ? "#ff9a66" : "#bfe3b0" });
}

function drawCaught(ctx, g) {
  if (g.phase !== "caught" || !g.lastCatch) return;
  const c = g.lastCatch, sp = c.species;
  panel(ctx, 340, 196, 600, 300, 0.92);
  text(ctx, RARITY_NAMES[sp.rarity].toUpperCase(), 640, 248,
    { size: 20, align: "center", weight: "700",
      color: sp.rarity >= 3 ? "#ffd166" : sp.rarity === 2 ? "#c9a8e8" : "#bcd2e2" });
  drawFishShape(ctx, 640, 330, 150 + c.kg * 16, 1, sp.hue, sp.fin);
  text(ctx, `${sp.name} — ${c.kg.toFixed(2)} kg`, 640, 428,
    { size: 36, align: "center", weight: "700", color: "#ffe9a8" });
  text(ctx, `at the ${c.spotName}, ${c.time} · worth ${c.value} shells`,
    640, 462, { size: 20, align: "center" });
  text(ctx, "[Enter] keep & sell        [X] release (+25% tip)",
    640, 492, { size: 19, align: "center", color: "#9fd48a", weight: "700" });
}

function drawShop(ctx, g) {
  if (g.phase !== "shop") return;
  panel(ctx, 290, 120, 700, 470, 0.94);
  text(ctx, "The Pier Stall", 640, 176, { size: 38, align: "center", weight: "700", color: "#ffd98a" });
  text(ctx, `${g.shells} shells in your pocket · ↑↓ choose · Enter buys · Esc leaves`,
    640, 208, { size: 18, align: "center", color: "#bcd2e2" });
  GEAR.forEach((def, i) => {
    const y = 252 + i * 82, step = g.gear[def.id], maxed = step >= def.prices.length;
    if (i === g.shopRow) { ctx.fillStyle = "rgba(232,199,102,0.16)";
      rr(ctx, 322, y - 34, 636, 72, 10); ctx.fill(); }
    text(ctx, def.name, 344, y, { size: 24, weight: "700" });
    text(ctx, def.steps[step], 344, y + 26, { size: 17, color: "#bcd2e2" });
    text(ctx, def.blurb, 560, y + 26, { size: 16, color: "#93a9bc" });
    text(ctx, maxed ? "BEST" : `${def.steps[step + 1]} — ${def.prices[step]} shells`,
      936, y, { size: 19, align: "right", weight: "700",
                color: maxed ? "#9fd48a" : g.shells >= def.prices[step] ? "#ffd98a" : "#e28a7b" });
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < step ? "#e8c766" : "rgba(255,255,255,0.22)";
      ctx.beginPath(); ctx.arc(560 + p * 22, y - 8, 7, 0, Math.PI * 2); ctx.fill();
    }
  });
}

function drawLog(ctx, g) {
  if (g.phase !== "log" && g.phase !== "dayend") return;
  panel(ctx, 250, 96, 780, 560, 0.94);
  const title = g.phase === "dayend" ? `Day ${g.day} ledger` : "Logbook";
  text(ctx, title, 640, 152, { size: 38, align: "center", weight: "700", color: "#ffd98a" });
  const rows = (g.phase === "dayend" ? g.dayLog : g.log).slice(-11);
  if (!rows.length) text(ctx, "No fish yet. The lagoon is patient; be likewise.",
    640, 240, { size: 20, align: "center", color: "#bcd2e2" });
  rows.forEach((e, i) => {
    const y = 196 + i * 34;
    drawFishShape(ctx, 330, y - 7, 44, 1, e.species.hue, e.species.fin);
    text(ctx, `Day ${e.day} ${e.time}`, 372, y, { size: 17, color: "#93a9bc" });
    text(ctx, e.species.name, 486, y, { size: 19, weight: e.species.rarity >= 2 ? "700" : "400",
      color: e.species.rarity >= 3 ? "#ffd166" : "#eef4f8" });
    text(ctx, `${e.kg.toFixed(2)} kg`, 700, y, { size: 18 });
    text(ctx, e.spotName, 806, y, { size: 17, color: "#bcd2e2" });
    text(ctx, e.kept ? `${e.value} shells` : "released", 986, y,
      { size: 17, align: "right", color: e.kept ? "#ffd98a" : "#9fd48a" });
  });
  const r = g.records;
  text(ctx, `Landed ${r.landed} · released ${r.released} · lost ${r.lost} · ` +
            `heaviest ${r.heaviest.toFixed(2)} kg · earned ${r.earned} shells`,
    640, 596, { size: 19, align: "center", weight: "700" });
  text(ctx, g.phase === "dayend"
    ? `Today: ${g.dayLog.length} fish, ${g.dayEarned} shells.  [Enter] next dawn`
    : "[Esc / L] back to the pier", 640, 630,
    { size: 18, align: "center", color: "#9fd48a" });
}

function drawTitle(ctx, g) {
  if (g.phase !== "title") return;
  panel(ctx, 290, 150, 700, 420, 0.88);
  text(ctx, "LANTERN TIDE", 640, 238, { size: 64, align: "center", weight: "700", color: "#ffd98a" });
  text(ctx, "A lagoon, a lantern, and whatever glows after dark.", 640, 278,
    { size: 21, align: "center", color: "#d8e4ee" });
  const lines = [
    "1–4 choose a spot · Q/E choose bait",
    "Hold Space / mouse to charge the cast, release to throw",
    "Fake nibbles dip the bobber — strike only on the plunge",
    "Hold to reel; let go when the fish runs or the line snaps",
    "Sell catches, finish pier contracts, upgrade your gear",
    "B pier stall · L logbook · M mute",
  ];
  lines.forEach((s, i) => text(ctx, s, 640, 336 + i * 34, { size: 20, align: "center" }));
  text(ctx, "Press Enter or click to start day 1", 640, 552,
    { size: 24, align: "center", weight: "700", color: "#9fd48a" });
}

export function render(ctx, g) {
  const pal = skyAt(g.hour);
  ctx.save();
  if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  drawSky(ctx, g, pal);
  drawWater(ctx, g, pal);
  drawSpots(ctx, g);
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * r.life})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, WATER_Y + 8, r.r, r.r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
  }
  const tip = drawPierAndAngler(ctx, g);
  drawLineAndBobber(ctx, g, tip);
  ctx.fillStyle = "rgba(235,248,255,0.9)";
  for (const p of g.particles) { ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2); ctx.fill(); }
  for (const f of g.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    text(ctx, f.text, f.x, f.y, { size: 24, weight: "700", color: "#ffd98a" });
    ctx.globalAlpha = 1;
  }
  // Vignette.
  const v = ctx.createRadialGradient(640, 400, 420, 640, 400, 860);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(4,10,18,0.42)");
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  drawHud(ctx, g);
  drawCharge(ctx, g);
  drawFight(ctx, g);
  drawCaught(ctx, g);
  drawShop(ctx, g);
  drawLog(ctx, g);
  drawTitle(ctx, g);
}
