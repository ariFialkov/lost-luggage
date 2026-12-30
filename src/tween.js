const active = new Set();

export function tween(dur, fn, ease = (x) => x) {
  let item;
  const p = new Promise((res) => {
    item = { t: 0, dur, fn, ease, res };
    active.add(item);
  });
  p.finish = () => { item.t = item.dur; };
  return p;
}

export function updateTweens(dt) {
  for (const a of active) {
    a.t += dt;
    const k = a.dur <= 0 ? 1 : Math.min(1, a.t / a.dur);
    a.fn(a.ease(k), k);
    if (k >= 1) { active.delete(a); a.res(); }
  }
}

export const ease = {
  outCubic: (x) => 1 - Math.pow(1 - x, 3),
  inCubic: (x) => x * x * x,
  inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  outBack: (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2),
  outElastic: (x) =>
    x === 0 ? 0 : x === 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1,
};
