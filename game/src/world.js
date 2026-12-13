// Lantern Tide — the lagoon's rules: casting, bites, the fight, the day.
// Pure state + update(dt); render.js only draws what is here, main.js only
// feeds input. That split is what lets test.mjs play whole days headless.

import { SPOTS, BAITS, SPECIES, GEAR, WEATHERS, CONTRACT_KINDS,
         DAY_START, DAY_END, DAY_SECONDS, START_SHELLS } from "./config.js";
import { makeRng, clamp } from "./random.js";

export const WATER_Y = 430;          // surface line in canvas space
export const PIER_X = 210;           // where the angler stands
export const ROD_TIP = { x: 268, y: 318 };

export function phaseOf(hour) {
  if (hour < 8.5) return "dawn";
  if (hour < 16.5) return "day";
  if (hour < 18.75) return "dusk";
  return "night";
}

export function clockText(hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function rollContracts(rng) {
  const kinds = [...CONTRACT_KINDS];
  const out = [];
  for (let i = 0; i < 3 && kinds.length; i++) {
    const def = kinds.splice(rng.int(0, kinds.length - 1), 1)[0];
    const spot = rng.pick(SPOTS);
    const target = def.target();
    out.push({ kind: def.kind, spotId: spot.id, target, progress: 0,
               pay: def.pay, done: false, paid: false,
               label: def.label(target, spot.name) });
  }
  return out;
}

export function createGame(seed = 7) {
  const rng = makeRng(seed);
  const g = {
    rng, seed, day: 1, hour: DAY_START + 0.4,
    weather: WEATHERS[0], shells: START_SHELLS,
    gear: { rod: 0, line: 0, tackle: 0, lantern: 0 },
    spotIdx: 0, baitIdx: 0,
    phase: "title",            // title|aim|charging|flying|waiting|bite|fight|caught|shop|log|dayend
    returnPhase: "aim", shopRow: 0,
    charge: 0, chargeDir: 1,
    bobber: null,              // {x,y,vx,vy,landed,dip}
    waitT: 0, biteAt: 0, nibbleAt: 0, biteWindow: 0, fish: null,
    fight: null,               // {dist,tension,stamina,running,runT,restT}
    lastCatch: null, message: "", messageT: 0, banner: "", bannerT: 0,
    log: [], dayLog: [], contracts: rollContracts(rng),
    records: { heaviest: 0, bestValue: 0, landed: 0, released: 0, lost: 0, earned: 0 },
    dayEarned: 0, shake: 0, particles: [], ripples: [], floaters: [],
    events: [],                // sound cues for audio.js: {name}
    time: 0,
  };
  return g;
}

const emit = (g, name) => g.events.push(name);
export function say(g, text, secs = 3.2) { g.message = text; g.messageT = secs; }
export function banner(g, text, secs = 2.4) { g.banner = text; g.bannerT = secs; }

export const spot = (g) => SPOTS[g.spotIdx];
export const bait = (g) => BAITS[g.baitIdx];
export const gearStep = (g, id) => g.gear[id];

export function startDay(g, next = false) {
  if (next) g.day += 1;
  g.hour = DAY_START + 0.4;
  g.weather = g.rng.pick(WEATHERS);
  g.contracts = rollContracts(g.rng);
  g.dayLog = []; g.dayEarned = 0;
  g.bobber = null; g.fish = null; g.fight = null;
  g.phase = "aim";
  banner(g, `Day ${g.day} — ${g.weather.name}. ${g.weather.blurb}`);
  say(g, "Pick a spot (1–4) and bait (Q/E), then hold Space to cast.");
}

export function chooseSpot(g, idx) {
  if (g.phase !== "aim") return;
  g.spotIdx = clamp(idx, 0, SPOTS.length - 1);
  say(g, `${spot(g).name} — ${spot(g).blurb}`, 2.4);
}

export function cycleBait(g, dir) {
  if (g.phase !== "aim") return;
  g.baitIdx = (g.baitIdx + dir + BAITS.length) % BAITS.length;
  say(g, `${bait(g).name} (${bait(g).cost} shells a cast) — ${bait(g).blurb}`, 2.4);
}

export function beginCharge(g) {
  if (g.phase === "title") { startDay(g); return; }
  if (g.phase !== "aim") return;
  if (g.shells < bait(g).cost) {
    say(g, `Not enough shells for ${bait(g).name}. Bread Crumb is free (Q/E).`);
    emit(g, "deny"); return;
  }
  g.phase = "charging"; g.charge = 0; g.chargeDir = 1;
}

export function releaseCast(g) {
  if (g.phase !== "charging") return;
  g.shells -= bait(g).cost;
  const power = g.charge;                       // 0..1, sweet spot ≈ 0.72
  const reach = 300 + g.gear.rod * 70;
  const targetX = PIER_X + 130 + power * reach + g.weather.wind;
  const spray = Math.max(0, power - 0.9) * 260; // overcharging sprays wide
  const landX = clamp(targetX + g.rng.range(-14, 14) - spray * g.rng.next(), 330, 1210);
  g.bobber = { x: ROD_TIP.x, y: ROD_TIP.y, tx: landX, t: 0, dur: 0.75 + power * 0.35,
               landed: false, dip: 0 };
  g.phase = "flying";
  emit(g, "cast");
}

function nearestSpot(x) {
  let best = SPOTS[0], bd = 1e9;
  for (const s of SPOTS) { const d = Math.abs(s.x - x); if (d < bd) { bd = d; best = s; } }
  return best;
}

function rollFish(g, atSpot) {
  const phase = phaseOf(g.hour);
  const rows = SPECIES.map((sp) => {
    let w = (sp.spots[atSpot.id] || 0) * (sp.phases[phase] || 0);
    if (sp.bait === bait(g).id) w *= 2.6;
    if (phase === "night") w *= 1 + g.gear.lantern * 0.45 * (sp.rarity >= 2 ? 1 : 0.3);
    if (sp.rarity === 3) w *= 0.55;             // legends stay legends
    return { item: sp, w };
  });
  const sp = g.rng.weighted(rows) || SPECIES[0];
  const skew = Math.pow(g.rng.next(), 1.7);     // most fish modest, a few stories
  const kg = +(sp.kg[0] + skew * (sp.kg[1] - sp.kg[0])).toFixed(2);
  const value = Math.max(1, Math.round(sp.price * (0.45 + kg / Math.max(0.4, sp.kg[1]))));
  return { species: sp, kg, value };
}

function scheduleBite(g) {
  const base = g.rng.range(2.2, 6.5) / g.weather.bite;
  g.biteAt = g.waitT + base;
  g.nibbleAt = g.waitT + base * g.rng.range(0.35, 0.7);
  g.nibbled = false;
}

export function strike(g) {
  if (g.phase === "waiting") {
    // Struck at a nibble — or at nothing. The fish is gone either way.
    say(g, g.bobber && g.bobber.dip > 0.25
      ? "Too soon — that was only a nibble. It spooked."
      : "You struck at still water. Reel in and cast again.");
    emit(g, "splash"); endCast(g); return;
  }
  if (g.phase !== "bite") return;
  const f = g.fish;
  g.fight = { dist: clamp((g.bobber.x - PIER_X) / 9, 18, 95), tension: 0.25,
              stamina: 1, running: false, runT: 0, restT: g.rng.range(1.2, 2.6),
              reeling: false };
  g.phase = "fight";
  banner(g, `Hooked! Something ${f.kg >= 3 ? "heavy" : "lively"} — hold to reel, release when it runs!`);
  emit(g, "hook"); g.shake = Math.max(g.shake, 5);
  splash(g, g.bobber.x, 16);
}

function endCast(g) {
  g.bobber = null; g.fish = null; g.fight = null;
  if (g.phase !== "dayend") g.phase = "aim";
}

function splash(g, x, n) {
  for (let i = 0; i < n; i++) {
    g.particles.push({ x: x + g.rng.range(-8, 8), y: WATER_Y,
      vx: g.rng.range(-60, 60), vy: g.rng.range(-190, -60), life: g.rng.range(0.4, 0.9) });
  }
  g.ripples.push({ x, r: 6, life: 1 });
}

function contractProgress(g, entry, released) {
  for (const c of g.contracts) {
    if (c.done) continue;
    if (c.kind === "count") c.progress += 1;
    if (c.kind === "heavy") c.progress = Math.max(c.progress, entry.kg);
    if (c.kind === "rare" && entry.species.rarity >= 2) c.progress += 1;
    if (c.kind === "release" && released) c.progress += 1;
    if (c.kind === "earn" && !released) c.progress += entry.value;
    if (c.kind === "spot" && entry.spotId === c.spotId) c.progress += 1;
    if (c.progress >= c.target) {
      c.done = true;
      if (!c.paid) { c.paid = true; g.shells += c.pay; g.dayEarned += c.pay;
        banner(g, `Contract done: ${c.label}  (+${c.pay} shells)`); emit(g, "coin"); }
    }
  }
}

function landFish(g) {
  const f = g.fish;
  g.lastCatch = { ...f, spotId: nearestSpot(g.bobber.x).id,
                  spotName: nearestSpot(g.bobber.x).name,
                  time: clockText(g.hour), day: g.day };
  g.phase = "caught";
  g.shake = Math.max(g.shake, 4);
  splash(g, PIER_X + 70, 22);
  emit(g, f.species.rarity >= 2 ? "fanfare" : "land");
  banner(g, `${f.species.name} — ${f.kg.toFixed(2)} kg!`);
  say(g, `Worth ${f.value} shells kept, ${Math.round(f.value * 0.25)} released. ` +
         `Enter keeps it, X lets it go.`, 6);
}

export function resolveCatch(g, keep) {
  if (g.phase !== "caught" || !g.lastCatch) return;
  const entry = { ...g.lastCatch, kept: keep };
  const gain = keep ? entry.value : Math.round(entry.value * 0.25);
  g.shells += gain; g.dayEarned += gain;
  g.log.push(entry); g.dayLog.push(entry);
  g.records.landed += 1;
  if (!keep) g.records.released += 1;
  g.records.heaviest = Math.max(g.records.heaviest, entry.kg);
  g.records.bestValue = Math.max(g.records.bestValue, entry.value);
  g.records.earned += gain;
  g.floaters.push({ x: PIER_X + 90, y: WATER_Y - 120, text: `+${gain} shells`, life: 1.6 });
  contractProgress(g, entry, !keep);
  emit(g, "coin");
  say(g, keep ? `Sold at the pier for ${gain} shells.`
              : `It slips away; the lagoon tips you ${gain} shells.`);
  g.lastCatch = null;
  endCast(g);
}

function loseFish(g, why) {
  g.records.lost += 1;
  say(g, why); emit(g, "snap"); g.shake = Math.max(g.shake, 6);
  if (g.bobber) splash(g, g.bobber.x, 12);
  endCast(g);
}

export function openShop(g) {
  if (!["aim"].includes(g.phase)) return;
  g.returnPhase = g.phase; g.phase = "shop"; emit(g, "open");
}
export function openLog(g) {
  if (!["aim", "title"].includes(g.phase)) return;
  g.returnPhase = g.phase; g.phase = "log"; emit(g, "open");
}
export function closePanel(g) {
  if (g.phase === "shop" || g.phase === "log") g.phase = g.returnPhase === "title" ? "title" : "aim";
}

export function buyGear(g, idx) {
  const def = GEAR[idx];
  if (!def) return false;
  const step = g.gear[def.id];
  if (step >= def.prices.length) { say(g, `${def.name} is already the best the pier sells.`); return false; }
  const price = def.prices[step];
  if (g.shells < price) { say(g, `${def.steps[step + 1]} costs ${price} shells — you have ${g.shells}.`);
    emit(g, "deny"); return false; }
  g.shells -= price; g.gear[def.id] += 1;
  banner(g, `${def.steps[step + 1]} fitted! ${def.blurb}`);
  emit(g, "coin");
  return true;
}

function updateFight(g, dt, input) {
  const f = g.fight, sp = g.fish.species;
  const strength = sp.fight * (0.6 + g.fish.kg / 6);
  f.reeling = !!input.hold;
  // The fish alternates resting and running; runs are telegraphed.
  if (f.running) {
    f.runT -= dt;
    f.dist += (15 + strength * 24) * dt;
    f.tension += (f.reeling ? 0.62 + strength * 0.42 : -0.5) * dt;
    f.stamina -= dt * 0.085;
    if (g.rng.chance(dt * 6)) splash(g, g.bobber.x, 3);
    if (f.runT <= 0) { f.running = false; f.restT = g.rng.range(1.4, 3.2) / (0.6 + f.stamina);
      say(g, "It tires — reel now!", 1.6); }
  } else {
    f.restT -= dt;
    f.stamina = clamp(f.stamina + dt * 0.045, 0, 1);
    if (f.reeling) {
      const speed = (13 + g.gear.rod * 4) * (1.25 - f.stamina * 0.55);
      f.dist -= speed * dt;
      f.tension += (0.26 + strength * 0.28 - g.gear.line * 0.06) * dt;
      f.stamina -= dt * 0.095;
      if (g.rng.chance(dt * 9)) emit(g, "reel");
    } else {
      f.tension -= 0.55 * dt;
      f.dist += 2.2 * dt;                    // slack lets it drift off
    }
    if (f.restT <= 0 && f.stamina > 0.12) {
      f.running = true; f.runT = g.rng.range(0.9, 1.9) * (0.5 + f.stamina);
      say(g, "It runs — LET GO of the reel!", 1.8); emit(g, "run");
      splash(g, g.bobber.x, 10);
    }
  }
  f.tension = clamp(f.tension, 0, 1.15);
  f.dist = clamp(f.dist, 0, 130);
  g.bobber.x = PIER_X + 40 + f.dist * 9;
  g.bobber.dip = 0.7 + Math.sin(g.time * 9) * 0.2;
  const snapAt = 1 + g.gear.line * 0.0;      // headroom is in the rise rate
  if (f.tension >= snapAt) return loseFish(g, "The line sang, then snapped. It is gone.");
  if (f.dist >= 128) return loseFish(g, "It reached the deep and shook the hook free.");
  if (f.dist <= 4) return landFish(g);
}

export function update(g, dt, input = {}) {
  g.time += dt;
  if (g.messageT > 0) g.messageT -= dt;
  if (g.bannerT > 0) g.bannerT -= dt;
  g.shake = Math.max(0, g.shake - dt * 14);
  for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; }
  g.particles = g.particles.filter((p) => p.life > 0 && p.y < WATER_Y + 6);
  for (const r of g.ripples) { r.r += dt * 46; r.life -= dt * 0.8; }
  g.ripples = g.ripples.filter((r) => r.life > 0);
  for (const f of g.floaters) { f.y -= dt * 34; f.life -= dt; }
  g.floaters = g.floaters.filter((f) => f.life > 0);

  const fishing = ["aim", "charging", "flying", "waiting", "bite", "fight", "caught"].includes(g.phase);
  if (fishing) {
    g.hour += dt * (DAY_END - DAY_START) / DAY_SECONDS;
    if (g.hour >= DAY_END) {
      g.hour = DAY_END; g.phase = "dayend"; g.bobber = null; g.fight = null;
      banner(g, `Dusk ledger — day ${g.day} earned ${g.dayEarned} shells.`);
      say(g, "Enter starts the next dawn. Browsing the log (L) is free.", 8);
      emit(g, "fanfare");
      return;
    }
  }

  switch (g.phase) {
    case "charging":
      g.charge += g.chargeDir * dt * 0.85;
      if (g.charge >= 1) { g.charge = 1; g.chargeDir = -1; }
      if (g.charge <= 0) { g.charge = 0; g.chargeDir = 1; }
      break;
    case "flying": {
      const b = g.bobber;
      b.t += dt / b.dur;
      const t = clamp(b.t, 0, 1);
      b.x = ROD_TIP.x + (b.tx - ROD_TIP.x) * t;
      b.y = ROD_TIP.y + (WATER_Y - ROD_TIP.y) * t - Math.sin(t * Math.PI) * 150;
      if (b.t >= 1) {
        b.landed = true; b.y = WATER_Y; g.phase = "waiting"; g.waitT = 0;
        const at = nearestSpot(b.x);
        g.fish = rollFish(g, at);
        scheduleBite(g);
        splash(g, b.x, 7); emit(g, "plip");
        say(g, `Landed in the ${at.name}. Watch the bobber — strike only on the plunge.`, 3);
      }
      break;
    }
    case "waiting": {
      g.waitT += dt;
      const b = g.bobber;
      const fakeChance = 0.75 - g.gear.tackle * 0.16;
      if (!g.nibbled && g.waitT >= g.nibbleAt) {
        g.nibbled = true;
        if (g.rng.chance(fakeChance)) { b.dip = 0.45; emit(g, "nibble");
          g.ripples.push({ x: b.x, r: 4, life: 0.8 }); }
      }
      b.dip = Math.max(0, b.dip - dt * 1.4) + Math.sin(g.time * 2.2) * 0.03;
      if (g.waitT >= g.biteAt) {
        g.phase = "bite";
        g.biteWindow = 0.85 + g.gear.tackle * 0.22;
        b.dip = 1;
        banner(g, "STRIKE!  [Space / click]", 1.1);
        emit(g, "bite"); splash(g, b.x, 9);
      }
      break;
    }
    case "bite":
      g.biteWindow -= dt;
      g.bobber.dip = 1;
      if (g.biteWindow <= 0) loseFish(g, "A heartbeat late — it spat the hook and was gone.");
      break;
    case "fight":
      updateFight(g, dt, input);
      break;
    default:
      break;
  }
}
