// lib/rng.mjs — mulberry32: a tiny seedable PRNG.
//
//   const stream = prng(seed);
//   stream() -> float in [0, 1)
//
// Each prng(seed) call returns an independent generator with its own
// internal state (a closure), so a sketch can keep one stream per
// decision channel (position, size, color, ...) and keep them orthogonal.

export function prng(seed) {
  let s = seed | 0;
  return () => {
    s = s + 0x6D2B79F5 | 0;                        // advance the counter (mod 2^32)
    let t = Math.imul(s ^ s >>> 15, 1 | s);        // mix 1
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;    // mix 2
    return ((t ^ t >>> 14) >>> 0) / 4294967296;    // final mix → [0, 1)
  };
}
