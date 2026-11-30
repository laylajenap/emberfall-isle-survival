// Emberfall Isle — deterministic randomness. One job: a small seeded RNG so the
// island, the weather and every screenshot scene are reproducible from a seed.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// A point inside a disc of the given radius, uniform by area.
export function pointInDisc(rng, radius) {
  const angle = rng() * Math.PI * 2;
  const r = radius * Math.sqrt(rng());
  return { x: Math.cos(angle) * r, y: Math.sin(angle) * r };
}
