// Seeded RNG (mulberry32) so a lagoon day can be replayed and tested.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    // Weighted pick over [{item, w}]; returns null when every weight is 0.
    weighted(rows) {
      let total = 0;
      for (const r of rows) total += Math.max(0, r.w);
      if (total <= 0) return null;
      let roll = next() * total;
      for (const r of rows) {
        roll -= Math.max(0, r.w);
        if (roll <= 0) return r.item;
      }
      return rows[rows.length - 1].item;
    },
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
