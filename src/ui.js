import { BAGS, STAKES } from './config.js';

const $ = (id) => document.getElementById(id);
export const fmt = (cents) => (cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtMult = (m) => (Number.isInteger(m) ? String(m) : m.toFixed(1));

export function createUI({ audio, onStake }) {
  const el = {
    menu: $('menu'), hud: $('hud'), balance: $('balance'), pill: $('balance-pill'), stake: $('stake'),
    down: $('stake-down'), up: $('stake-up'), result: $('result'), tip: $('tip'), toast: $('toast'),
    modal: $('modal'), hint: $('hint'), sound: $('btn-sound'),
  };
  let shown = 0, raf = 0, toastTimer = 0;

  $('bag-list').innerHTML = BAGS.map((b) => `
    <div class="bag-row">
      <div class="sw" style="background:${b.color};color:${b.color};--ring:${b.riskLevel >= 5 ? b.accent + '88' : 'transparent'}"></div>
      <div class="nm"><b>${b.name}</b>
        <span><span class="dots">${[1, 2, 3, 4, 5, 6].map((i) => `<i class="${i <= b.riskLevel ? 'on' : ''}"></i>`).join('')}</span>${b.risk} risk · wins ${
          b.table.hit >= 0.1 ? Math.round(b.table.hit * 100) : (b.table.hit * 100).toFixed(1)}%</span></div>
      <div class="mx"><span>UP TO</span>${b.table.max.toLocaleString('en-US')}×</div>
    </div>`).join('');

  const stop = (e) => e.stopPropagation();
  for (const n of [el.down, el.up, el.sound, $('btn-info'), el.modal]) n.addEventListener('pointerdown', stop);
  el.down.onclick = () => onStake(-1);
  el.up.onclick = () => onStake(1);
  $('btn-info').onclick = () => { audio.tick(); el.modal.classList.remove('hidden'); };
  const close = () => el.modal.classList.add('hidden');
  $('modal-close').onclick = close;
  el.modal.onclick = (e) => { if (e.target === el.modal) close(); };
  el.sound.classList.toggle('off', audio.muted);
  el.sound.onclick = () => el.sound.classList.toggle('off', audio.toggleMute());

  const restart = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };

  return {
    get modalOpen() { return !el.modal.classList.contains('hidden'); },
    startGame() { el.menu.classList.add('hidden'); el.hud.classList.remove('hidden'); },
    setBalance(cents, animate) {
      cancelAnimationFrame(raf);
      if (!animate) { shown = cents; el.balance.textContent = fmt(cents); return; }
      const from = shown, t0 = performance.now(), dur = Math.min(1600, 500 + Math.abs(cents - from) / 40);
      let n = 0;
      const stepFn = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        shown = Math.round(from + (cents - from) * (1 - Math.pow(1 - k, 3)));
        el.balance.textContent = fmt(shown);
        if (cents > from && n++ % 4 === 0) audio.coin(n / 4);
        if (k < 1) raf = requestAnimationFrame(stepFn);
      };
      raf = requestAnimationFrame(stepFn);
      if (cents > from) restart(el.pill, 'bump');
    },
    setStake(cents, idx) {
      el.stake.textContent = fmt(cents);
      el.down.disabled = idx === 0;
      el.up.disabled = idx === STAKES.length - 1;
    },
    denyBalance() { restart(el.pill, 'shake'); },
    setPlaying(on) { el.hint.style.opacity = on ? 0 : 1; },
    showResult({ mult, stake, prize, bag }) {
      const win = Math.round(mult * stake);
      el.result.className = mult <= 0 ? 'lose' : mult >= 50 ? 'mega' : '';
      $('r-bag').textContent = bag.name;
      $('r-mult').textContent = mult > 0 ? `×${fmtMult(mult)}` : 'No luck!';
      $('r-name').textContent = prize.name;
      $('r-win').textContent = mult > 0 ? `+${fmt(win)}` : 'Try another bag';
    },
    hideResult() { el.result.classList.add('hidden'); },
    tip(bag, x, y) {
      if (!bag) { el.tip.classList.add('hidden'); return; }
      el.tip.innerHTML = `${bag.name} · up to <b>${bag.table.max.toLocaleString('en-US')}×</b>`;
      el.tip.style.left = `${x}px`; el.tip.style.top = `${y}px`;
      el.tip.classList.remove('hidden');
    },
    toast(msg) {
      el.toast.textContent = msg;
      el.toast.classList.remove('hidden');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 2200);
    },
  };
}
