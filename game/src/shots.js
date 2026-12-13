// Lantern Tide — staged screenshot scenes (?shot=cover|bite|log|shop).
// Each poses a real game state through the same fields play uses, so the
// screenshots are honest renders of the game, not mock-ups.

import { SPECIES } from "./config.js";
import { WATER_Y, PIER_X, say, banner } from "./world.js";

const byId = (id) => SPECIES.find((s) => s.id === id);

function seedLog(g) {
  const rows = [
    ["perch", 0.84, "Reed Beds", "06:41", true], ["minnow", 0.31, "Lantern Buoy", "07:58", true],
    ["bream", 1.92, "Lantern Buoy", "17:12", true], ["pike", 3.4, "Deep Channel", "11:03", true],
    ["koi", 2.15, "Reed Beds", "08:26", true], ["catfish", 4.05, "Deep Channel", "18:44", true],
    ["eel", 1.28, "Old Wreck", "19:31", false], ["ray", 5.6, "Old Wreck", "15:47", true],
  ];
  g.log = rows.map(([id, kg, spotName, time, kept]) => {
    const species = byId(id);
    return { species, kg, spotName, spotId: "wreck", time, day: g.day, kept,
             value: Math.round(species.price * (0.45 + kg / species.kg[1])) };
  });
  g.dayLog = g.log;
  g.records = { heaviest: 5.6, bestValue: 96, landed: 8, released: 1, lost: 2, earned: 486 };
  g.dayEarned = 443;
  g.shells = 486;
}

export function applyShot(g, name) {
  seedLog(g);
  g.gear = { rod: 2, line: 2, tackle: 1, lantern: 2 };
  if (name === "cover") {
    // Dusk at the wreck: the legendary fish on the line, mid-run.
    g.hour = 18.6; g.spotIdx = 3; g.baitIdx = 3; g.phase = "fight";
    g.fish = { species: byId("moon"), kg: 3.42, value: 214 };
    g.bobber = { x: 1010, y: WATER_Y, landed: true, dip: 0.8 };
    g.fight = { dist: 74, tension: 0.68, stamina: 0.55, running: true,
                runT: 1.2, restT: 0, reeling: false };
    g.contracts[0].progress = 8; g.contracts[0].done = true;
    g.contracts[1].progress = 5.6; g.contracts[1].done = true;
    g.contracts[2].progress = 1;
    banner(g, "Moon Lanternfish on the line!", 99);
    say(g, "It runs — LET GO of the reel!", 99);
  } else if (name === "bite") {
    // Dawn in the reeds: the plunge, the shadow, the strike call.
    g.hour = 7.1; g.spotIdx = 0; g.baitIdx = 0; g.phase = "bite";
    g.fish = { species: byId("perch"), kg: 0.92, value: 14 };
    g.bobber = { x: 452, y: WATER_Y, landed: true, dip: 1 };
    g.biteWindow = 0.8;
    banner(g, "STRIKE!  [Space / click]", 99);
    say(g, "The bobber plunged — that one is real. Strike now!", 99);
  } else if (name === "log") {
    g.hour = 19.4; g.spotIdx = 3; g.phase = "log"; g.returnPhase = "aim";
    g.bobber = null;
  } else if (name === "shop") {
    g.hour = 12.4; g.spotIdx = 1; g.phase = "shop"; g.shopRow = 0;
    g.bobber = null;
  } else {
    g.phase = "title";
  }
  return g;
}

export { PIER_X };
