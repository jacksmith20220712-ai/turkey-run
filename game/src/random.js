// A tiny seeded random generator (mulberry32) so a run from a fixed seed
// always plays out the same way. The live game seeds from the clock; the
// screenshot scenes seed from a fixed number, so the same shot always shows
// the same frame.

export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from a generator. */
export function intBetween(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Float in [min, max) from a generator. */
export function floatBetween(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one entry of an array from a generator. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
