// rng.js: random numbers that can be seeded (used for the daily run).
let s = 0, seeded = false;

export function seed(n) { s = n >>> 0; seeded = true; }
export function unseed() { seeded = false; }

export function rand() {
  if (!seeded) return Math.random();
  s = (s + 0x6D2B79F5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// Same number for everyone on the same calendar day.
export function todayKey() {
  const d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}
export function dailySeed() {
  let h = 2166136261;
  for (const ch of todayKey()) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}