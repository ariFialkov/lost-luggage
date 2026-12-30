// Outcome engine. The result of a bet is decided here, at the moment the stake
// is placed and before any animation plays - the 3D reveal is presentation only.
// In a real-money deployment this module is the piece that moves server-side.
import { BAGS } from './config.js';

export function secureRandom() {
  const u = new Uint32Array(2);
  crypto.getRandomValues(u);
  return (u[0] * 2097152 + (u[1] >>> 11)) / 9007199254740992; // 53-bit float in [0,1)
}

export function drawOutcome(bagType, rnd = secureRandom) {
  let r = rnd();
  for (const o of bagType.table.outcomes) {
    if (r < o.p) return o.mult;
    r -= o.p;
  }
  return 0;
}

export function pickSpawnType(rnd = Math.random) {
  const total = BAGS.reduce((s, b) => s + b.spawn, 0);
  let r = rnd() * total;
  for (const b of BAGS) {
    if (r < b.spawn) return b;
    r -= b.spawn;
  }
  return BAGS[0];
}
