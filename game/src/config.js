// Lantern Tide — every name, species and price in the lagoon, as data.

export const SPOTS = [
  { id: "reeds", name: "Reed Beds", key: "1", x: 430, depth: "shallow", tint: "#7fb069",
    blurb: "Warm shallows. Dawn fish, gentle fights." },
  { id: "buoy", name: "Lantern Buoy", key: "2", x: 650, depth: "mid", tint: "#e0a458",
    blurb: "The buoy lamp draws curious mouths at dusk." },
  { id: "channel", name: "Deep Channel", key: "3", x: 880, depth: "deep", tint: "#4a7fb5",
    blurb: "Cold water, heavy fish, honest line strain." },
  { id: "wreck", name: "Old Wreck", key: "4", x: 1100, depth: "deep", tint: "#9b7fb8",
    blurb: "A drowned hull. Something glows there after dark." },
];

export const BAITS = [
  { id: "crumb", name: "Bread Crumb", cost: 0, blurb: "Free, and the little ones know it." },
  { id: "worm", name: "Mud Worm", cost: 2, blurb: "Channel fish cannot resist." },
  { id: "shrimp", name: "Glass Shrimp", cost: 4, blurb: "Shines. Rare fish notice shine." },
  { id: "glow", name: "Glow Lure", cost: 6, blurb: "Made for the dark water." },
];

// rarity: 0 common … 3 legendary. phases: dawn/day/dusk/night weights.
export const SPECIES = [
  { id: "perch", name: "Reed Perch", rarity: 0, kg: [0.2, 1.1], price: 9, fight: 0.35,
    spots: { reeds: 10, buoy: 4, channel: 1, wreck: 1 }, phases: { dawn: 10, day: 7, dusk: 4, night: 1 },
    bait: "crumb", hue: "#8fbf6f", fin: "#5d8a45" },
  { id: "minnow", name: "Coin Minnow", rarity: 0, kg: [0.1, 0.5], price: 14, fight: 0.25,
    spots: { reeds: 7, buoy: 8, channel: 2, wreck: 1 }, phases: { dawn: 6, day: 10, dusk: 6, night: 2 },
    bait: "crumb", hue: "#e8c766", fin: "#b8933a" },
  { id: "bream", name: "Lantern Bream", rarity: 1, kg: [0.6, 2.4], price: 22, fight: 0.55,
    spots: { reeds: 3, buoy: 10, channel: 4, wreck: 2 }, phases: { dawn: 4, day: 5, dusk: 10, night: 5 },
    bait: "shrimp", hue: "#e0a458", fin: "#a86f2e" },
  { id: "pike", name: "Channel Pike", rarity: 1, kg: [1.2, 4.6], price: 26, fight: 0.85,
    spots: { reeds: 1, buoy: 3, channel: 10, wreck: 4 }, phases: { dawn: 7, day: 8, dusk: 7, night: 2 },
    bait: "worm", hue: "#5f8f7b", fin: "#3c5f4f" },
  { id: "catfish", name: "Mudwhisker", rarity: 1, kg: [1.5, 5.5], price: 24, fight: 0.75,
    spots: { reeds: 4, buoy: 2, channel: 8, wreck: 5 }, phases: { dawn: 3, day: 4, dusk: 8, night: 9 },
    bait: "worm", hue: "#8a7a68", fin: "#5f5244" },
  { id: "koi", name: "Ember Koi", rarity: 2, kg: [0.8, 3.2], price: 55, fight: 0.65,
    spots: { reeds: 5, buoy: 6, channel: 2, wreck: 2 }, phases: { dawn: 8, day: 6, dusk: 9, night: 2 },
    bait: "shrimp", hue: "#e2725b", fin: "#a84a38" },
  { id: "eel", name: "Glass Eel", rarity: 2, kg: [0.5, 2.0], price: 62, fight: 0.7,
    spots: { reeds: 2, buoy: 4, channel: 6, wreck: 8 }, phases: { dawn: 1, day: 1, dusk: 6, night: 12 },
    bait: "glow", hue: "#b8d8d0", fin: "#7fa8a0" },
  { id: "ray", name: "Silt Ray", rarity: 2, kg: [2.5, 8.0], price: 58, fight: 1.0,
    spots: { reeds: 1, buoy: 2, channel: 7, wreck: 9 }, phases: { dawn: 4, day: 7, dusk: 6, night: 4 },
    bait: "worm", hue: "#7a86a8", fin: "#525e80" },
  { id: "moon", name: "Moon Lanternfish", rarity: 3, kg: [1.0, 3.8], price: 160, fight: 0.9,
    spots: { reeds: 0, buoy: 2, channel: 3, wreck: 12 }, phases: { dawn: 0, day: 0, dusk: 3, night: 14 },
    bait: "glow", hue: "#f2e3a1", fin: "#c9a94e" },
  { id: "king", name: "Wreck King", rarity: 3, kg: [4.0, 11.0], price: 140, fight: 1.25,
    spots: { reeds: 0, buoy: 1, channel: 5, wreck: 11 }, phases: { dawn: 5, day: 4, dusk: 7, night: 6 },
    bait: "shrimp", hue: "#a86fb8", fin: "#744a86" },
];

export const RARITY_NAMES = ["common", "uncommon", "rare", "LEGENDARY"];

export const GEAR = [
  { id: "rod", name: "Rod", steps: ["Cane Rod", "Ash Rod", "Carbon Rod", "Moonwood Rod"],
    prices: [40, 110, 260], blurb: "Longer casts, faster reeling." },
  { id: "line", name: "Line", steps: ["Twine", "Braided Line", "Silk Line", "Wreckwire"],
    prices: [35, 95, 230], blurb: "More tension headroom before it snaps." },
  { id: "tackle", name: "Tackle", steps: ["Bent Pin", "Barbed Hooks", "Lantern Hooks", "Tide Hooks"],
    prices: [30, 85, 200], blurb: "Wider strike window, fewer fake nibbles." },
  { id: "lantern", name: "Lantern", steps: ["Candle Jar", "Oil Lantern", "Bright Lantern", "Moon Lantern"],
    prices: [45, 120, 280], blurb: "Night fish come to a stronger light." },
];

export const WEATHERS = [
  { id: "calm", name: "Calm", wind: 0, bite: 1.0, blurb: "Glass water." },
  { id: "breeze", name: "Breeze", wind: 26, bite: 1.1, blurb: "Casts drift right; fish stir." },
  { id: "headwind", name: "Headwind", wind: -44, bite: 0.9, blurb: "Casts fall short. Charge harder." },
  { id: "drizzle", name: "Drizzle", wind: 10, bite: 1.35, blurb: "Rain rings the surface; bites come fast." },
];

export const CONTRACT_KINDS = [
  { kind: "count", label: (n) => `Land ${n} fish today`, target: () => 6, pay: 45 },
  { kind: "heavy", label: (n) => `Land a fish over ${n} kg`, target: () => 3, pay: 60 },
  { kind: "rare", label: (n) => `Land ${n} rare-or-better fish`, target: () => 2, pay: 80 },
  { kind: "release", label: (n) => `Release ${n} fish unharmed`, target: () => 3, pay: 40 },
  { kind: "earn", label: (n) => `Earn ${n} shells from catches`, target: () => 220, pay: 55 },
  { kind: "spot", label: (n, spot) => `Land ${n} fish at the ${spot}`, target: () => 3, pay: 50 },
];

export const DAY_START = 6;      // 06:00
export const DAY_END = 20;       // 20:00, then the ledger
export const DAY_SECONDS = 225;  // one lagoon day ≈ 3¾ minutes
export const START_SHELLS = 30;
