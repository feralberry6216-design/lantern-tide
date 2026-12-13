# Lantern Tide

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/feralberry6216-design/lantern-tide/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/feralberry6216-design/lantern-tide/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

A lagoon fishing game in the browser: pick a spot and a bait, charge the
cast into the sweet spot, read the bobber through fake nibbles, strike on
the plunge, then fight the fish on line tension — hold to reel, let go
when it runs. Sell catches or release them for a tip, finish the day's
pier contracts, and spend shells on rod, line, tackle and lantern.

Entered in the make.fun best fishing game competition:
https://make.fun/c/best-fishing-game-20261213-1200

## The game

- **The loop** — four spots (Reed Beds, Lantern Buoy, Deep Channel, Old
  Wreck; landing position decides where you fish), four baits, a charged
  cast with a gold sweet-spot notch, wind drift and overcharge spray.
- **Reading the water** — fake nibbles dip the bobber; only the plunge
  (bobber under, "!", ring, chime) means strike. Early spooks it, late
  loses it.
- **The fight** — hold to reel, release when the fish runs (telegraphed
  by splash and message). Tension bar, distance bar, fish stamina that
  drains under pressure and recovers at rest. Max tension snaps the line;
  too much slack lets it shake free in the deep.
- **Depth** — 10 invented species weighted by spot × phase of day
  (dawn/day/dusk/night) × favourite bait × lantern level, up to the
  legendary Moon Lanternfish at the wreck after dark. Weight rolls skew
  modest with rare stories; value scales with size.
- **Progression** — shells buy four gear tracks × three steps at the pier
  stall (B). Three daily pier contracts pay bonuses. The day runs
  06:00–20:00 with sky and water light following the hour, weather moving
  casts and bite rates, an end-of-day ledger, and a logbook (L) of every
  catch with records — what the day was worth.
- **Feel** — bending rod, oilskin angler, lantern glows, lighthouse,
  wreck mast, reeds, buoy, ambient fish shadows, splash particles,
  ripples, screen shake, banners, vignette, and fully synthesised
  WebAudio (M mutes). No network, no libraries, all art drawn in code.

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

## Layout

- `game/index.html`, `game/style.css` — page shell
- `game/src/config.js` — spots, baits, species, gear, weather, contracts
- `game/src/world.js` — casting, bites, the fight, contracts, the day
- `game/src/render.js` — lagoon, angler, HUD and panels on canvas
- `game/src/audio.js` — synthesised WebAudio cues and water ambience
- `game/src/shots.js` — staged screenshot scenes (`?shot=cover|bite|log|shop`)
- `game/src/main.js` — input and the frame loop
- `game/src/random.js` — seeded RNG
- `main.ts` — hand-in: copies `game/` + `screenshots/`, writes the dossier
- `test.mjs` — headless auto-angler playing whole days
- `take-shots.mjs` — takes the four screenshots in headless Chromium

## Verify

```sh
node test.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed; see `LICENSE`. `vendor/makefun-game.ts` is the competition
kit's copy, unchanged.
