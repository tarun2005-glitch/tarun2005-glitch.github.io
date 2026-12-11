// slot.js: spinning, luck, pattern detection and scoring. No drawing here.
import { SYMBOLS, DEVIL, DEVIL_FROM, PATTERN_VALUES, MODES } from './data.js';
import { G, agg } from './state.js';
import { rand } from './rng.js';

// Current odds for every symbol, after charms. The 666 only appears late.
export function weights() {
  const a = agg();
  const w = SYMBOLS.map((s, i) => s.weight * a.w[i]);
  const m = MODES[G.mode];
  w[DEVIL] = G.dl >= m.devilFrom && !a.noDevil ? m.devilW * (G.mod && G.mod.id === 'cursed' ? 2 : 1) : 0;
  return w;
}

function pickWeighted(w) {
  let x = rand() * w.reduce((p, q) => p + q, 0);
  for (let i = 0; i < w.length; i++) {
    x -= w[i];
    if (x < 0) return i;
  }
  return 0;
}

// Returns an array of 15 symbol indexes.
// Luck = that many cells are guaranteed to be the same symbol.
export function rollGrid() {
  const a = agg(), w = weights();
  const luck = a.luck + G.bonusLuck;
  G.bonusLuck = 0;
  const g = Array(15).fill(-1);
  if (luck > 0) {
    const sym = pickWeighted(w);
    const cells = [...Array(15).keys()]
      .sort(() => rand() - 0.5)
      .slice(0, Math.min(15, luck));
    cells.forEach(i => (g[i] = sym));
  }
  const out = g.map(x => (x < 0 ? pickWeighted(w) : x));
  if (G.mod && G.mod.id === 'frozen' && G.st.spins > 0) {
    [...Array(15).keys()].sort(() => rand() - 0.5).slice(0, 7)
      .forEach(i => (out[i] = G.grid[i]));
  }
  return out;
}

// Finds every pattern on a 3x5 grid. Cell index = row * 5 + col.
export function findPatterns(g) {
  const P = [];
  const at = (r, c) => r * 5 + c;
  const add = (name, val, cells) => {
    if (cells.every(i => g[i] === g[cells[0]])) {
      P.push({ name, val, cells, s: g[cells[0]] });
    }
  };

  // Rows: runs of 3, 4 or 5 in a row
  for (let r = 0; r < 3; r++) {
    let c = 0;
    while (c < 5) {
      let e = c;
      while (e + 1 < 5 && g[at(r, e + 1)] === g[at(r, c)]) e++;
      const n = e - c + 1;
      if (n >= 3) {
        P.push({
          name: 'Row ' + n,
          val: PATTERN_VALUES['row' + n],
          cells: Array.from({ length: n }, (_, k) => at(r, c + k)),
          s: g[at(r, c)]
        });
      }
      c = e + 1;
    }
  }

  // Columns
  for (let c = 0; c < 5; c++) {
    add('Column', PATTERN_VALUES.column, [at(0, c), at(1, c), at(2, c)]);
  }

  // Diagonals, plus and cross shapes (3x3 windows slide across the grid)
  for (let c = 0; c < 3; c++) {
    add('Diagonal', PATTERN_VALUES.diagonal, [at(0, c), at(1, c + 1), at(2, c + 2)]);
    add('Diagonal', PATTERN_VALUES.diagonal, [at(0, c + 2), at(1, c + 1), at(2, c)]);
    add('Plus', PATTERN_VALUES.plus,
      [at(0, c + 1), at(1, c), at(1, c + 1), at(1, c + 2), at(2, c + 1)]);
    add('Cross', PATTERN_VALUES.cross,
      [at(0, c), at(0, c + 2), at(1, c + 1), at(2, c), at(2, c + 2)]);
  }

  // Jackpot: all 15 the same
  add('JACKPOT', PATTERN_VALUES.jackpot, [...Array(15).keys()]);
  return P;
}

// Score = symbol value x symbol multiplier x pattern value x pattern multiplier
export function scoreGrid(g) {
  const a = agg();
  let patterns = findPatterns(g);
  if (G.mod && G.mod.id === 'blackout') {
    patterns = patterns.filter(p => !p.cells.some(i => i % 5 === G.deadCol));
  }
  let total = 0, doom = false;
  const lines = [];
  patterns.forEach(p => {
    if (p.s === DEVIL) { doom = true; p.pts = 0; return; }
    const key = p.name.split(' ')[0];
    p.pts = Math.round(SYMBOLS[p.s].value * a.sm[p.s] * p.val * a.pm * (a.pv[key] || 1)
      * (1 + p.cells.filter(i => G.golds[i]).length)
      * (G.mod && G.mod.id === 'cursed' ? 1.5 : 1));
    total += p.pts;
    lines.push(`${SYMBOLS[p.s].e} ${p.name} +${p.pts}`);
  });
  return { total, lines, doom, patterns };
}
// Decides which of the 15 cells are golden for this spin.
export function rollGolds() {
  const p = agg().gold;
  G.golds = Array.from({ length: 15 }, () => rand() < p);
}