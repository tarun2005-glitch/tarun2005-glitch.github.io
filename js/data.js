// data.js: all game content lives here.
// Values/odds of the first four symbols come from the community wiki; the rest are estimates.

export const SYMBOLS = [
  { e: '🍋', name: 'Lemon',    value: 2,  weight: 19.4 },
  { e: '🍒', name: 'Cherry',   value: 2,  weight: 19.4 },
  { e: '🍀', name: 'Clover',   value: 3,  weight: 14.9 },
  { e: '🔔', name: 'Bell',     value: 3,  weight: 14.9 },
  { e: '💎', name: 'Diamond',  value: 5,  weight: 12 },
  { e: '🧰', name: 'Treasure', value: 7,  weight: 10 },
  { e: '7️⃣', name: 'Seven',    value: 10, weight: 9.4 },
  { e: '666', name: 'Devil',    value: 0,  weight: 0 }
];
export const DEVIL = 7;
export const DEVIL_FROM = 3;
export const DEVIL_WIPE_ALL = 7;

export const GRID_ROWS = 3;
export const GRID_COLS = 5;

export const PATTERN_VALUES = {
  row3: 1, row4: 3, row5: 8,
  column: 2, diagonal: 3, plus: 6, cross: 6, jackpot: 100
};

export const ROUNDS_PER_DEADLINE = 3;
export const BASE_SPINS = 5;
export const BASE_INTEREST = 0.05;

const DEBTS = [25, 100, 250, 500, 1000, 2000, 4000, 7500];
let debtMul = 1, modMul = 1;
export function setDebtMul(m) { debtMul = m; }
export function setModMul(m) { modMul = m; }
export function debtFor(n) {
  const base = n <= DEBTS.length
    ? DEBTS[n - 1]
    : Math.round(DEBTS[DEBTS.length - 1] * Math.pow(1.9, n - DEBTS.length));
  return Math.round(base * debtMul * modMul);
}

export const CHARMS = [
  { n: 'Cherry Pit',     i: '🍒', d: 'Cherries appear 2x as often', c: 1, w: { 1: 2 } },
  { n: 'Lemon Tree',     i: '🍋', d: 'Lemons appear 2x as often',   c: 1, w: { 0: 2 } },
  { n: 'Four-Leaf',      i: '🍀', d: 'Clovers appear 2x as often',  c: 1, w: { 2: 2 } },
  { n: 'Diamond Ring',   i: '💎', d: 'Diamonds appear 2x as often', c: 2, w: { 4: 2 } },
  { n: 'Cherry Picture', i: '🖼️', d: 'Cherry multiplier +2',        c: 2, sm: { 1: 2 } },
  { n: 'Bell Tower',     i: '⛪', d: 'Bell multiplier +2',          c: 2, sm: { 3: 2 } },
  { n: 'Seven Seas',     i: '🌊', d: 'Seven multiplier +3',         c: 3, sm: { 6: 3 } },
  { n: 'Rabbit Foot',    i: '🐇', d: '+1 Luck',                     c: 3, luck: 1 },
  { n: 'Extra Spin',     i: '🎟️', d: '+1 spin per round',           c: 2, spins: 1 },
  { n: 'Piggy Bank',     i: '🐷', d: '+5% interest',                c: 2, int: 0.05 },
  { n: 'Magnet',         i: '🧲', d: 'Pattern multiplier +1',       c: 3, pm: 1 }
];

// Phone upgrades: picked after each paid deadline, permanent, can stack.
// Same fields as charms (w, sm, luck, spins, int, pm), but no ticket cost.
export const PHONE = [
  { n: 'Lucky Call',     i: '📞', d: '+1 Luck',                          luck: 1 },
  { n: 'Fruit Line',     i: '🍓', d: 'Cherries and lemons appear 1.5x as often', w: { 0: 1.5, 1: 1.5 } },
  { n: 'Gem Dealer',     i: '💠', d: 'Diamonds and treasure appear 1.5x as often', w: { 4: 1.5, 5: 1.5 } },
  { n: 'Bank Manager',   i: '🏦', d: '+5% interest',                     int: 0.05 },
  { n: 'Overtime',       i: '⏰', d: '+1 spin per round',                spins: 1 },
  { n: 'Loan Shark',     i: '🦈', d: 'Pattern multiplier +1',            pm: 1 },
  { n: 'Bell Boy',       i: '🛎️', d: 'Bell multiplier +1',               sm: { 3: 1 } },
  { n: 'Seven Prophet',  i: '🔮', d: 'Sevens appear 1.5x as often, multiplier +1', w: { 6: 1.5 }, sm: { 6: 1 } }
];
CHARMS.push(
  { n: 'Pocket Change', i: '🪙', d: '+3 coins every spin',                        c: 2, flat: 3 },
  { n: 'Battery',       i: '🔋', d: 'Red Button charges 2x faster',              c: 2, energy: 1 },
  { n: 'Crossroads',    i: '❌', d: 'Diagonals pay 2x',                          c: 2, pv: { Diagonal: 2 } },
  { n: 'Ladder',        i: '🪜', d: 'Columns pay 2x',                            c: 2, pv: { Column: 2 } },
  { n: 'Holy Water',    i: '💧', d: 'The 666 never appears',                     c: 4, r: 'rare', noDevil: true },
  { n: 'Horseshoe',     i: '🐴', d: '+2 Luck',                                   c: 5, r: 'rare', luck: 2 },
  { n: 'Clover Patch',  i: '☘️', d: 'Clovers appear 1.5x as often, multiplier +2', c: 4, r: 'rare', w: { 2: 1.5 }, sm: { 2: 2 } },
  { n: 'Shape Shifter', i: '🔷', d: 'Plus and Cross patterns pay 2x',            c: 4, r: 'rare', pv: { Plus: 2, Cross: 2 } },
  { n: 'Midas Touch',   i: '👑', d: 'Every symbol multiplier +1',                c: 7, r: 'legend', sm: { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 } },
  { n: 'Jackpot Ticket', i: '🎰', d: 'Pattern multiplier +2',                    c: 7, r: 'legend', pm: 2 }
);
export const MODES = {
  normal: { debtMul: 1,   spins: 5, devilFrom: 3, devilW: 2, winAt: 8 },
  hard:   { debtMul: 1.2, spins: 5, devilFrom: 2, devilW: 3, winAt: 8 },
  daily:  { debtMul: 1,   spins: 5, devilFrom: 3, devilW: 2, winAt: 8 }
};
CHARMS.push(
  { n: 'Gold Tooth',    i: '🦷', d: '+10% golden symbol chance',               c: 3, gold: 0.1 },
  { n: 'Alchemist',     i: '⚗️', d: '+20% golden symbol chance',               c: 5, r: 'rare', gold: 0.2 },
  { n: 'Lemonade',      i: '🥤', d: 'Lemon multiplier +2',                     c: 2, sm: { 0: 2 } },
  { n: 'Treasure Map',  i: '🗺️', d: 'Treasure appears 2x as often, multiplier +2', c: 3, w: { 5: 2 }, sm: { 5: 2 } },
  { n: 'Row Master',    i: '🏁', d: 'Row patterns pay 2x',                     c: 3, pv: { Row: 2 } },
  { n: 'Savings Bond',  i: '📜', d: '+10% interest',                           c: 4, r: 'rare', int: 0.1 },
  { n: 'Time Warp',     i: '⏳', d: '+2 spins per round',                      c: 5, r: 'rare', spins: 2 },
  { n: 'Charger',       i: '⚡', d: 'Red Button charges much faster',          c: 3, r: 'rare', energy: 2 }
);

export const MAX_CHARMS = 8;

export const MODS = [
  { id: 'blackout', n: 'Blackout',     i: '🕳️', d: 'One random column is dead and never scores.' },
  { id: 'loan',     n: 'Loan Shark',   i: '🦈', d: 'Debt +30%, but you get an extra phone pick when you pay.', debtMul: 1.3 },
  { id: 'cursed',   n: 'Cursed Night', i: '🌑', d: 'The 666 is twice as common, but every pattern pays 1.5x.' },
  { id: 'frozen',   n: 'Frozen Reels', i: '🧊', d: 'Half the symbols stay in place between spins.' }
];

// Tags used by synergy charms (looked up by charm name).
export const TAGS = {
  'Cherry Pit': 'fruit', 'Lemon Tree': 'fruit', 'Cherry Picture': 'fruit', 'Lemonade': 'fruit'
};

// Synergy charms: syn.type decides what is counted, syn.per is the bonus for each one.
CHARMS.push(
  { n: 'Fruit Salad',  i: '🥗', d: 'Each other fruit charm: lemon and cherry multiplier +1', c: 3, syn: { type: 'tag', tag: 'fruit', per: { sm: { 0: 1, 1: 1 } } } },
  { n: 'Collector',    i: '📚', d: 'Each other charm you own: pattern multiplier +0.1', c: 4, r: 'rare', syn: { type: 'count', per: { pm: 0.1 } } },
  { n: 'Gold Digger',  i: '⛏️', d: 'Each other charm you own: +3% golden chance', c: 3, syn: { type: 'count', per: { gold: 0.03 } } },
  { n: 'Tip Jar',      i: '🫙', d: 'Each unspent ticket: +1% interest', c: 3, syn: { type: 'tix', per: { int: 0.01 } } },
  { n: 'Shiny Things', i: '✨', d: 'Each other rare or legendary charm: +1 Luck', c: 4, r: 'rare', syn: { type: 'rarity', per: { luck: 1 } } }
);