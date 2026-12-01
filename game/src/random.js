// Desa Malam — a small seeded random generator so a screenshot seed
// always grows the same village, the same trees and the same creatures.

/** Mulberry32: a tiny deterministic PRNG from a 32-bit seed. */
export function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from the given rng. */
export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Float in [min, max) from the given rng. */
export function randFloat(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one element of an array from the given rng. */
export function randPick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
