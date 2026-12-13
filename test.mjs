// Lantern Tide headless test: a competent auto-angler plays seeded days
// through the real world rules and asserts the loop holds together.
import { createGame, update, beginCharge, releaseCast, strike, chooseSpot,
         cycleBait, resolveCatch, buyGear, openShop, closePanel, startDay } from "./game/src/world.js";

let failures = 0;
const check = (name, cond) => {
  console.log(`${cond ? "ok" : "FAIL"} - ${name}`);
  if (!cond) failures += 1;
};

function autoFish(g, casts) {
  let landed = 0, lostBefore = g.records.lost;
  for (let c = 0; c < casts; c++) {
    if (g.phase === "dayend") startDay(g, true);
    chooseSpot(g, c % 4);
    while (g.baitIdx !== (c % 2 === 0 ? 0 : 1)) cycleBait(g, 1);
    if (g.shells < 2) while (g.baitIdx !== 0) cycleBait(g, 1);
    beginCharge(g);
    // Charge to the sweet spot, then throw.
    for (let i = 0; i < 200 && g.phase === "charging" && g.charge < 0.72; i++)
      update(g, 1 / 60, {});
    releaseCast(g);
    let guard = 0;
    while (g.phase !== "aim" && g.phase !== "dayend" && guard++ < 60 * 90) {
      const input = { hold: false };
      if (g.phase === "bite") strike(g);
      else if (g.phase === "fight")
        input.hold = !g.fight.running && g.fight.tension < 0.78;
      else if (g.phase === "caught") { resolveCatch(g, c % 5 !== 4); landed += 1; }
      update(g, 1 / 60, input);
    }
  }
  return { landed, lost: g.records.lost - lostBefore };
}

let totalLanded = 0, totalLost = 0;
for (let seed = 1; seed <= 16; seed++) {
  const g = createGame(seed * 101);
  startDay(g);
  const r = autoFish(g, 8);
  totalLanded += r.landed; totalLost += r.lost;
  if (g.log.length !== r.landed) check(`seed ${seed} log matches landings`, false);
}
console.log(`auto-angler: landed ${totalLanded}, lost ${totalLost} over 16 seeds × 8 casts`);
check("auto-angler lands a healthy share", totalLanded >= 70);
check("some fish still escape (the fight is real)", totalLost >= 3);

// Striking at a nibble spooks the fish and returns to aim.
{
  const g = createGame(42); startDay(g);
  beginCharge(g);
  for (let i = 0; i < 200 && g.charge < 0.7; i++) update(g, 1 / 60, {});
  releaseCast(g);
  let guard = 0;
  while (g.phase !== "waiting" && guard++ < 600) update(g, 1 / 60, {});
  check("cast lands and waits", g.phase === "waiting");
  strike(g);
  check("early strike returns to aim", g.phase === "aim");
}

// Shop: buy succeeds with shells, refuses without, refuses past best.
{
  const g = createGame(9); startDay(g);
  g.shells = 500; openShop(g);
  check("buy rod step", buyGear(g, 0) === true && g.gear.rod === 1);
  g.shells = 3;
  check("refuse when broke", buyGear(g, 0) === false && g.gear.rod === 1);
  g.shells = 5000; buyGear(g, 0); buyGear(g, 0);
  check("refuse past best", buyGear(g, 0) === false && g.gear.rod === 3);
  closePanel(g);
  check("shop closes back to aim", g.phase === "aim");
}

// A whole day ends at the ledger.
{
  const g = createGame(5); startDay(g);
  let guard = 0;
  while (g.phase !== "dayend" && guard++ < 60 * 400) update(g, 1 / 60, {});
  check("day ends at 20:00 ledger", g.phase === "dayend" && g.hour === 20);
  startDay(g, true);
  check("next dawn starts day 2", g.day === 2 && g.phase === "aim");
}

// Determinism: same seed, same first fish.
{
  const a = createGame(77); startDay(a);
  const b = createGame(77); startDay(b);
  check("seeded days are deterministic",
    JSON.stringify(a.contracts) === JSON.stringify(b.contracts) &&
    a.weather.id === b.weather.id);
}

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log("all Lantern Tide tests passed");
