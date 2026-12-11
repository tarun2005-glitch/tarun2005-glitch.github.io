// state.js: the one shared game-state object, plus helpers that read it.
import { BASE_SPINS, BASE_INTEREST, CHARMS, PHONE, MODES, MODS, TAGS } from './data.js';
import { rand, todayKey } from './rng.js';

export const G = {};   // every file imports this same object

export function newGame(mode = 'normal') {
  Object.assign(G, {
    mode, endless: false,
    mod: null, deadCol: -1, extraPick: false,
    dl: 1,            // deadline number
    rnd: 1,           // round within the deadline (1 to 3)
    coins: 0,         // coins you hold
    dep: 0,           // coins deposited toward the debt
    tix: 0,           // tickets (charm currency)
    ch: [],           // charms you own
    ph: [],           // phone upgrades you picked
    phOff: [],        // current phone choices
    en: 0, bonusLuck: 0,   // Red Button energy and its stored luck
    golds: Array(15).fill(false),   // which cells are golden
    st: { spins: 0, bestSpin: 0 },  // run stats
    grid: Array(15).fill(0),
    earned: 0,        // coins earned this round (the 666 can wipe these)
    off: [],          // shop offers
    rr: 1,            // reroll cost in tickets
    sp: 0             // spins left this round
  });
  G.sp = baseSpins() + agg().spins;
}

// Adds up the effects of every owned charm.
export function agg() {
  const a = {
    w: Array(8).fill(1),    // symbol odds multipliers
    sm: Array(8).fill(1),   // symbol multipliers
    luck: 0, spins: 0, int: BASE_INTEREST, pm: 1,
    pv: {}, flat: 0, energy: 1, noDevil: false, gold: 0.04
  };
    [...G.ch, ...G.ph].forEach(c => {
    for (const k in c.w || {}) a.w[k] *= c.w[k];
    for (const k in c.sm || {}) a.sm[k] += c.sm[k];
    a.luck += c.luck || 0;
    a.spins += c.spins || 0;
    a.int += c.int || 0;
    a.pm += c.pm || 0;
    for (const k in c.pv || {}) a.pv[k] = (a.pv[k] || 1) * c.pv[k];
    a.flat += c.flat || 0;
    a.energy += c.energy || 0;
    if (c.noDevil) a.noDevil = true;
    a.gold += c.gold || 0;
  });
    // Synergy charms
  G.ch.forEach(c => {
    if (!c.syn) return;
    const s = c.syn, p = s.per;
    let n = 0;
    if (s.type === 'tag') n = G.ch.filter(o => o !== c && TAGS[o.n] === s.tag).length;
    else if (s.type === 'count') n = G.ch.length - 1;
    else if (s.type === 'tix') n = G.tix;
    else if (s.type === 'rarity') n = G.ch.filter(o => o !== c && o.r).length;
    a.gold += (p.gold || 0) * n;
    a.pm += (p.pm || 0) * n;
    a.int += (p.int || 0) * n;
    a.luck += (p.luck || 0) * n;
    for (const k in p.sm || {}) a.sm[k] += p.sm[k] * n;
  });
  return a;
}

// Picks 3 shop offers from charms you don't own yet.
export function rollOffers() {
  const own = new Set(G.ch.map(c => c.n));
  const pool = CHARMS.filter(c => !own.has(c.n));
  const W = { common: 60, rare: 30, legend: 10 };
  G.off = [];
  while (G.off.length < 3 && pool.length) {
    const w = pool.map(c => W[c.r || 'common']);
    let x = rand() * w.reduce((p, q) => p + q, 0), i = 0;
    for (; i < w.length - 1; i++) { x -= w[i]; if (x < 0) break; }
    G.off.push(pool.splice(i, 1)[0]);
  }
  markSeen(G.off);
}

// Best deadline reached, saved in the browser.
const bestKey = () => 'cp_best' + (G.mode === 'hard' ? '_hard' : G.mode === 'daily' ? '_daily_' + todayKey() : '');
export function getBest() {
  try { return +localStorage.getItem(bestKey()) || 0; } catch (e) { return 0; }
}
export function setBest(n) {
  try { localStorage.setItem(bestKey(), n); } catch (e) {}
}
export function baseSpins() { return MODES[G.mode].spins; }

export function rollPhone() {
  G.phOff = [...PHONE].sort(() => rand() - 0.5).slice(0, 3);
  markSeen(G.phOff);
}

export function saveGame() {
  try { localStorage.setItem('cp_save', JSON.stringify(G)); } catch (e) {}
}
export function loadGame() {
  try {
    const s = localStorage.getItem('cp_save');
    if (!s) return false;
    Object.assign(G, JSON.parse(s));
    return true;
  } catch (e) { return false; }
}
export function clearSave() {
  try { localStorage.removeItem('cp_save'); } catch (e) {}
}
export function getSeen() {
  try { return JSON.parse(localStorage.getItem('cp_seen') || '[]'); } catch (e) { return []; }
}
export function markSeen(list) {
  try {
    const s = new Set(getSeen());
    list.forEach(c => s.add(c.n));
    localStorage.setItem('cp_seen', JSON.stringify([...s]));
  } catch (e) {}
}
// Every 3rd deadline gets a twist.
export function rollMod() {
  G.mod = null;
  G.deadCol = -1;
  if (G.dl % 3 !== 0) return;
  G.mod = MODS[Math.floor(rand() * MODS.length)];
  if (G.mod.id === 'blackout') G.deadCol = Math.floor(rand() * 5);
}