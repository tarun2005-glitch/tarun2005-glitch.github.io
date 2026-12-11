// main.js: connects the buttons to the game logic and runs the game flow.
import { BASE_SPINS, ROUNDS_PER_DEADLINE, DEVIL_WIPE_ALL, debtFor, MODES, setDebtMul, setModMul, MAX_CHARMS } from './data.js';
import { G, newGame, agg, rollOffers, rollPhone, rollMod, getBest, setBest, saveGame, loadGame, clearSave, baseSpins } from './state.js';
import { seed, unseed, dailySeed } from './rng.js';
import { rollGrid, rollGolds, scoreGrid } from './slot.js';
import * as ui from './ui.js';

let busy = false;
const refresh = () => ui.render(busy, getBest());

function applyMod() { setModMul(G.mod ? (G.mod.debtMul || 1) : 1); }

function start(fresh, mode) {
  ui.hideOverlay();
  busy = false;
  ui.$('app').classList.remove('fall');
  unseed();
  newGame(mode);
  if (!fresh && loadGame()) {
    if (G.mode === 'daily') seed(dailySeed() + G.dl * 100 + G.rnd);
    setDebtMul(MODES[G.mode].debtMul);
    applyMod();
    refresh();
    ui.showMsg('Run restored.');
    openShop();
    return;
  }
  if (!mode) { setDebtMul(1); applyMod(); refresh(); pickMode(); return; }
  if (mode === 'daily') seed(dailySeed());
  setDebtMul(MODES[G.mode].debtMul);
  applyMod();
  clearSave();
  refresh();
  ui.showMsg('Earn coins, deposit them, and pay the debt by the end of round 3.');
}

function pickMode() { ui.showModes(m => start(true, m)); }

function win() {
  if (G.dl > getBest()) setBest(G.dl);
  ui.showVictory(
    `You paid ${G.dl - 1} deadlines. Keep going to see how deep the pit goes.`,
    () => { G.endless = true; openPhone(); },
    pickMode
  );
}

function deposit(n) {
  n = Math.min(n, G.coins);
  if (n <= 0) return;
  G.coins -= n;
  G.dep += n;
  ui.beep(500, 0.08);
  refresh();
}

function pull() {
  if (busy || G.sp <= 0) return;
  busy = true;
  const lv = ui.$('lever');
  lv.classList.add('pulled');
  setTimeout(() => lv.classList.remove('pulled'), 350);
  G.sp--;
  refresh();
  ui.clearHighlight();
  ui.showMsg('…');
  ui.animateSpin(land);
}

function land() {
  G.grid = rollGrid();
  rollGolds();
  const r = scoreGrid(G.grid);
  const a = agg();
  r.total += a.flat;
  G.en = Math.min(5, G.en + a.energy);
  G.st.spins++;
  G.st.bestSpin = Math.max(G.st.bestSpin, r.total);
  G.coins += r.total;
  G.earned += r.total;
  ui.highlight(r.patterns);

  let m = r.lines.length
    ? r.lines.slice(0, 5).join(' · ')
      + (r.lines.length > 5 ? ` · +${r.lines.length - 5} more` : '')
      + `<br><b>Total +${r.total}</b>`
    : 'No patterns.';

  if (r.doom) {
    const lost = G.dl >= DEVIL_WIPE_ALL ? G.coins : Math.min(G.coins, G.earned);
    G.coins -= lost;
    G.earned = 0;
    m += `<br><span class="bad">666! You lose ${lost} coins.</span>`;
    ui.beep(70, 0.6, 'sawtooth');
  } else if (r.total) ui.beep(700, 0.15);
  else ui.beep(150, 0.2, 'sawtooth');

  if (r.doom || r.patterns.some(p => p.name === 'JACKPOT')) {
    const rm = ui.$('room');
    rm.classList.remove('shake');
    void rm.offsetWidth;
    rm.classList.add('shake');
  }

  ui.showMsg(m);
  refresh();
  setTimeout(() => {
    busy = false;
    if (G.sp <= 0) endRound(); else refresh();
  }, 1000);
}

function endRound() {
  const debt = debtFor(G.dl);
  let passed = false;
  if (G.rnd === ROUNDS_PER_DEADLINE) {
    deposit(G.coins);
    if (G.dep < debt) return lose();
    G.dep -= debt;
    G.extraPick = !!(G.mod && G.mod.id === 'loan');
    G.dl++;
    G.rnd = 1;
    G.tix += 2;
    passed = true;
    rollMod();
    applyMod();
    ui.beep(523, 0.25);
  } else {
    const it = Math.floor(G.dep * agg().int);
    G.dep += it;
    G.rnd++;
    G.tix += 1;
  }
  G.sp = baseSpins() + agg().spins;
  G.earned = 0;
  G.rr = 1;
  rollOffers();
  if (passed) {
    if (!G.endless && G.dl > MODES[G.mode].winAt) return win();
    openPhone();
  } else openShop();
}

function openPhone() {
  rollPhone();
  ui.showPhone({
    pick(i) {
      G.ph.push(G.phOff[i]);
      G.sp = baseSpins() + agg().spins;
      ui.beep(600, 0.2);
      if (G.extraPick) { G.extraPick = false; openPhone(); } else openShop();
    }
  });
}

function openShop() {
  saveGame();
  refresh();
  ui.showShop({
    buy(i) {
      const c = G.off[i];
      if (G.tix < c.c || G.ch.length >= MAX_CHARMS) return;
      G.tix -= c.c;
      G.ch.push(c);
      G.off.splice(i, 1);
      G.sp = baseSpins() + agg().spins;
      ui.beep(740, 0.15);
      openShop();
    },
    sell(i) {
      const c = G.ch[i];
      G.tix += Math.max(1, Math.floor(c.c / 2));
      G.ch.splice(i, 1);
      G.sp = baseSpins() + agg().spins;
      ui.beep(400, 0.15);
      openShop();
    },
    reroll() {
      if (G.tix < G.rr) return;
      G.tix -= G.rr;
      G.rr++;
      rollOffers();
      openShop();
    },
    go() {
      ui.hideOverlay();
      refresh();
      ui.showMsg(`Deadline ${G.dl}, round ${G.rnd}: pay ${debtFor(G.dl)}.`
        + (G.mod ? `<br>⚠️ ${G.mod.n}: ${G.mod.d}` : ''));
    }
  });
}

function lose() {
  clearSave();
  ui.beep(90, 0.8, 'sawtooth');
  ui.$('app').classList.add('fall');
  const d = G.dl;
  if (d > getBest()) setBest(d);
  setTimeout(() => {
    ui.showGameOver(
      `Deadline ${d}: you owed ${debtFor(d)} but deposited ${G.dep}.<br>Best deadline: ${getBest()}<br>Spins: ${G.st.spins} · Best spin: ${G.st.bestSpin}`,
      pickMode
    );
  }, 1400);
}

ui.$('pull').onclick = pull;
ui.$('dall').onclick = () => deposit(G.coins);
ui.$('d10').onclick = () => deposit(10);
document.addEventListener('keydown', e => {
  if (e.code === 'Space' && ui.$('ov').hidden) { e.preventDefault(); pull(); }
});

function redButton() {
  if (busy || G.en < 5) return;
  G.en -= 5;
  G.sp += 1;
  G.bonusLuck = 3;
  ui.beep(300, 0.3, 'sawtooth');
  ui.showMsg('🔴 Red Button! +1 spin, and your next spin has +3 Luck.');
  refresh();
}
ui.$('red').onclick = redButton;
ui.$('lever').onclick = pull;

const muteBtn = ui.$('mute');
const paintMute = () => (muteBtn.textContent = ui.isMuted() ? '🔇 Sound off' : '🔊 Sound on');
muteBtn.onclick = () => { ui.setMuted(!ui.isMuted()); paintMute(); ui.startMusic(); };
paintMute();
document.addEventListener('click', () => ui.startMusic(), { once: true });
ui.$('newrun').onclick = () => {
  if (confirm('Start a new run? Your current run will be lost.')) pickMode();
};

ui.$('settings').onclick = () => {
  if (busy) return;
  ui.showSettings(() => {
    if (!confirm('Erase ALL saved data, including best scores and your collection?')) return;
    try {
      Object.keys(localStorage).filter(k => k.startsWith('cp_')).forEach(k => localStorage.removeItem(k));
    } catch (e) {}
    location.reload();
  });
};
ui.$('coll').onclick = () => { if (!busy) ui.showCollection(); };
ui.$('help').onclick = () => { if (!busy) ui.showHelp(); };

start(false);