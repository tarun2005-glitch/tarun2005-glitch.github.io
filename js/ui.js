// ui.js: everything that draws on the screen.
import { SYMBOLS, DEVIL, debtFor, ROUNDS_PER_DEADLINE, CHARMS, PHONE, MAX_CHARMS } from './data.js';
import { G, agg, getSeen } from './state.js';
import { weights } from './slot.js';

export const $ = id => document.getElementById(id);

let ac;
export function beep(f, d, t) {
  if (muted) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = t || 'square';
    o.frequency.value = f;
    g.gain.value = 0.04 * sfxVol;
    o.connect(g);
    g.connect(ac.destination);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d);
    o.stop(ac.currentTime + d);
  } catch (e) {}
}
let muted = false;
try { muted = localStorage.getItem('cp_mute') === '1'; } catch (e) {}
export const isMuted = () => muted;

let sfxVol = 1, musicVol = 1;
try {
  sfxVol = +(localStorage.getItem('cp_sfx') ?? 1);
  musicVol = +(localStorage.getItem('cp_mus') ?? 1);
} catch (e) {}

export function setVol(kind, v) {
  if (kind === 'music') {
    musicVol = v;
    if (musicGain) musicGain.gain.value = muted ? 0 : 0.05 * v;
  } else sfxVol = v;
  try { localStorage.setItem(kind === 'music' ? 'cp_mus' : 'cp_sfx', v); } catch (e) {}
}

let musicGain, musicOn = false;
export function setMuted(m) {
  muted = m;
  try { localStorage.setItem('cp_mute', m ? '1' : '0'); } catch (e) {}
  if (musicGain) musicGain.gain.value = m ? 0 : 0.05 * musicVol;
}

// Dark ambient drone: three low saw waves through a slowly moving filter.
export function startMusic() {
  if (musicOn) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    musicGain = ac.createGain();
    musicGain.gain.value = muted ? 0 : 0.05 * musicVol;
    musicGain.connect(ac.destination);
    const filt = ac.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 220;
    filt.connect(musicGain);
    [55, 55.4, 82.4].forEach(f => {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.connect(filt);
      o.start();
    });
    const lfo = ac.createOscillator(), lg = ac.createGain();
    lfo.frequency.value = 0.07;
    lg.gain.value = 90;
    lfo.connect(lg);
    lg.connect(filt.frequency);
    lfo.start();
    musicOn = true;
    // an occasional low, eerie note
    setInterval(() => {
      if (!muted && Math.random() < 0.35) beep(110 * [1, 1.2, 1.5][Math.floor(Math.random() * 3)], 1.2, 'sine');
    }, 4000);
  } catch (e) {}
}

export function render(busy, best) {
  const a = agg(), debt = debtFor(G.dl);
  const w = weights(), total = w.reduce((p, q) => p + q, 0);

  const stats = [
    ['Deadline', G.dl],
    ['Round', G.rnd + '/' + ROUNDS_PER_DEADLINE],
    ['Spins', G.sp],
    ['Debt', debt, 'bad'],
    ['Deposited', `${G.dep} (${Math.round(a.int * 100)}%)`, G.dep >= debt ? 'gold' : ''],
    ['Coins', G.coins, 'gold'],
    ['Tickets', '🎫' + G.tix],
    ['Luck', a.luck],
    ['Best · ' + G.mode, best],
  ]
  $('hd').innerHTML = stats
    .map(s => `<div>${s[0]}<b class="${s[2] || ''}">${s[1]}</b></div>`).join('');
  $('barf').style.width = Math.min(100, (G.dep / debt) * 100) + '%';
  const mb = $('modbar');
  mb.hidden = !G.mod;
  if (G.mod) mb.textContent = `⚠️ ${G.mod.n}: ${G.mod.d}`;

  const grid = $('grid');
  if (!grid.children.length) {
    for (let i = 0; i < 15; i++) {
      const d = document.createElement('div');
      d.className = 'cell';
      grid.appendChild(d);
    }
  }
  [...grid.children].forEach((c, i) => {
    c.textContent = SYMBOLS[G.grid[i]].e;
    c.classList.toggle('s6', G.grid[i] === DEVIL);
    c.classList.toggle('golden', !!G.golds[i]);
    c.classList.toggle('dead', !!(G.mod && G.mod.id === 'blackout' && i % 5 === G.deadCol));
  });

  $('odds').innerHTML = SYMBOLS.map((s, i) =>
    w[i] ? `<span class="chip">${s.e} ${s.value * a.sm[i]}c · ${(w[i] / total * 100).toFixed(1)}%</span>` : ''
  ).join('');

    $('charms').innerHTML = [...G.ph, ...G.ch]
    .map(c => `<span class="chip" title="${c.d}">${c.i} ${c.n}</span>`).join('')
    || '<span class="chip">No charms</span>';

  $('pull').disabled = busy || G.sp <= 0;
  $('red').textContent = `🔴 Red Button (${G.en}/5)`;
  $('phone').textContent = '☎️ ×' + G.ph.length;
  $('red').disabled = busy || G.en < 5;
  $('dall').disabled = busy || !G.coins;
  $('d10').disabled = busy || G.coins < 10;
}

export function showMsg(html) { $('msg').innerHTML = html; }

export function clearHighlight() {
  [...$('grid').children].forEach(c => c.classList.remove('win', 'doom'));
}

export function highlight(patterns) {
  patterns.forEach(p => p.cells.forEach(i =>
    $('grid').children[i].classList.add(p.s === DEVIL ? 'doom' : 'win')));
}

// Flicker random symbols, then call onDone.
export function animateSpin(onDone) {
  const cells = [...$('grid').children];
  let n = 0;
  const iv = setInterval(() => {
    cells.forEach(c => {
      c.textContent = SYMBOLS[Math.floor(Math.random() * 7)].e;
      c.classList.add('spin');
      c.classList.remove('golden');
    });
    beep(200 + Math.random() * 300, 0.05);
    if (++n > 9) {
      clearInterval(iv);
      cells.forEach(c => c.classList.remove('spin'));
      onDone();
    }
  }, 70);
}

export function hideOverlay() { $('ov').hidden = true; }

// h = { buy(i), reroll(), go() }
export function showShop(h) {
  const ov = $('ov');
  ov.hidden = false;
  const full = G.ch.length >= MAX_CHARMS;
  ov.innerHTML = `<div class="box"><h2>Charm shop</h2>
    <div class="pay">Deadline ${G.dl} · Round ${G.rnd}/${ROUNDS_PER_DEADLINE} · Debt ${debtFor(G.dl)} · Deposited ${G.dep} · 🎫${G.tix}</div>
    ${G.mod ? `<div class="pay bad">⚠️ ${G.mod.n}: ${G.mod.d}</div>` : ''}
    ${G.off.map((c, i) => `<div class="offer r-${c.r || 'common'}"><div class="ic">${c.i}</div>
      <div class="tx"><b>${c.n}</b>${c.d}</div>
      <button data-b="${i}" ${G.tix < c.c || full ? 'disabled' : ''}>🎫${c.c}</button></div>`).join('')
      || '<div class="pay">Sold out.</div>'}
    <button class="alt" id="rr" ${G.tix < G.rr || !G.off.length ? 'disabled' : ''}>Reroll (🎫${G.rr})</button>
    <button id="go">Start round</button>
    <div class="pay">Your charms ${G.ch.length}/${MAX_CHARMS}${full ? ' (full: sell one to buy)' : ''}</div>
    ${G.ch.map((c, i) => `<div class="offer r-${c.r || 'common'}"><div class="ic">${c.i}</div>
      <div class="tx"><b>${c.n}</b>${c.d}</div>
      <button class="alt" data-s="${i}">Sell 🎫${Math.max(1, Math.floor(c.c / 2))}</button></div>`).join('')}</div>`;
  ov.querySelectorAll('[data-b]').forEach(b => (b.onclick = () => h.buy(+b.dataset.b)));
  ov.querySelectorAll('[data-s]').forEach(b => (b.onclick = () => h.sell(+b.dataset.s)));
  $('rr').onclick = h.reroll;
  $('go').onclick = h.go;
}
export function showGameOver(text, onAgain) {
  const ov = $('ov');
  ov.hidden = false;
  ov.innerHTML = `<div class="box"><h2 style="color:var(--bad)">The trapdoor opens</h2>
    <div class="pay">${text}</div><button id="again">Try again</button></div>`;
  $('again').onclick = onAgain;
}

// h = { pick(i) }
export function showPhone(h) {
  const ov = $('ov');
  ov.hidden = false;
  ov.innerHTML = `<div class="box"><h2>📞 The phone rings</h2>
    <div class="pay">Deadline paid. Pick one permanent upgrade.</div>
    ${G.phOff.map((c, i) => `<div class="offer"><div class="ic">${c.i}</div>
      <div class="tx"><b>${c.n}</b>${c.d}</div>
      <button data-p="${i}">Take</button></div>`).join('')}</div>`;
  ov.querySelectorAll('[data-p]').forEach(b => (b.onclick = () => h.pick(+b.dataset.p)));
}

export function showModes(onPick) {
  const ov = $('ov');
  ov.hidden = false;
  ov.innerHTML = `<div class="box"><h2>🍀 CloverPit</h2>
    <div class="pay">Choose a mode</div>
    <div class="offer"><div class="tx"><b>Normal</b>Pay 8 deadlines to escape, then keep going in endless mode.</div><button id="m-n">Play</button></div>
    <div class="offer r-legend"><div class="tx"><b>Hard</b>Debts ×1.2, and the 666 appears early and often.</div><button id="m-h">Play</button></div>
    <div class="offer r-rare"><div class="tx"><b>Daily run</b>Normal rules, but everyone gets the same random seed today. See how deep you get.</div><button id="m-d">Play</button></div></div>`;
  $('m-n').onclick = () => onPick('normal');
  $('m-h').onclick = () => onPick('hard');
  $('m-d').onclick = () => onPick('daily');
}

export function showVictory(text, onContinue, onNew) {
  const ov = $('ov');
  ov.hidden = false;
  ov.innerHTML = `<div class="box"><h2>🍀 You escaped the pit!</h2>
    <div class="pay">${text}</div>
    <button id="v-c">Continue (endless)</button>
    <button class="alt" id="v-n">New run</button></div>`;
  $('v-c').onclick = onContinue;
  $('v-n').onclick = onNew;
}

export function showSettings(onReset) {
  const ov = $('ov');
  ov.hidden = false;
  ov.innerHTML = `<div class="box"><h2>⚙️ Settings</h2>
    <label class="pay">Music volume<input type="range" id="s-m" min="0" max="100" value="${Math.round(musicVol * 100)}"></label>
    <label class="pay">Sound effects volume<input type="range" id="s-s" min="0" max="100" value="${Math.round(sfxVol * 100)}"></label>
    <button class="alt" id="s-r">Erase all saved data</button>
    <button id="s-x">Close</button></div>`;
  $('s-m').oninput = e => setVol('music', e.target.value / 100);
  $('s-s').oninput = e => setVol('sfx', e.target.value / 100);
  $('s-s').onchange = () => beep(660, 0.1);
  $('s-r').onclick = onReset;
  $('s-x').onclick = hideOverlay;
}

export function showCollection() {
  const all = [...CHARMS, ...PHONE];
  const seen = new Set(getSeen());
  const own = new Set([...G.ch, ...G.ph].map(c => c.n));
  const found = all.filter(c => seen.has(c.n)).length;
  const card = c => seen.has(c.n)
    ? `<div class="offer r-${c.r || 'common'}${own.has(c.n) ? ' own' : ''}"><div class="ic">${c.i}</div>
       <div class="tx"><b>${c.n}</b>${c.d}</div></div>`
    : `<div class="offer"><div class="ic">❔</div><div class="tx"><b>???</b>Not found yet</div></div>`;
  const ov = $('ov');
  ov.hidden = false;
  ov.innerHTML = `<div class="box"><h2>📖 Collection</h2>
    <div class="pay">${found} / ${all.length} found · green outline = owned this run</div>
    <div class="pay">Charms</div>${CHARMS.map(card).join('')}
    <div class="pay">Phone upgrades</div>${PHONE.map(card).join('')}
    <button id="c-x">Close</button></div>`;
  $('c-x').onclick = hideOverlay;
}

export function showHelp() {
  const ov = $('ov');
  ov.hidden = false;
  ov.innerHTML = `<div class="box"><h2>❓ How to play</h2>
    <div class="pay" style="text-align:left;line-height:1.7">
    • Pull the lever. Matching symbols in a pattern (row, column, diagonal, plus, cross) pay coins.<br>
    • Score = symbol value × symbol multiplier × pattern value × pattern multiplier. Each gold cell in a pattern adds +1 to its multiplier.<br>
    • Deposit coins toward your debt. Deposited coins earn interest after each round.<br>
    • Each deadline has 3 rounds. Have the full debt deposited after round 3, or the trapdoor opens.<br>
    • Tickets buy charms in the shop (max ${MAX_CHARMS}, and you can sell). The phone gives a free upgrade after each deadline.<br>
    • Luck guarantees extra copies of one symbol. The Red Button charges as you spin.<br>
    • Beware the 666, it wipes your coins. Every third deadline has a twist.</div>
    <button id="h-x">Got it</button></div>`;
  $('h-x').onclick = hideOverlay;
}