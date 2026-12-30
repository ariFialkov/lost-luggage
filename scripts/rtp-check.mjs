// Verifies each bag's paytable: exact theoretical RTP plus a Monte Carlo run.
import { BAGS, RTP } from '../src/config.js';
import { drawOutcome } from '../src/outcome.js';

const N = Number(process.argv[2] || 5_000_000);
let ok = true;
for (const b of BAGS) {
  const theo = b.table.outcomes.reduce((s, o) => s + o.p * o.mult, 0);
  let sum = 0;
  for (let i = 0; i < N; i++) sum += drawOutcome(b, Math.random);
  const sim = sum / N;
  if (Math.abs(theo - RTP) > 1e-9) ok = false;
  console.log(
    `${b.name.padEnd(15)} hit ${(b.table.hit * 100).toFixed(2).padStart(6)}%  max ${String(b.table.max).padStart(5)}x  ` +
      `theoretical ${(theo * 100).toFixed(4)}%  simulated ${(sim * 100).toFixed(2)}% (${N.toLocaleString()} bets)`
  );
}
if (!ok) { console.error('RTP mismatch'); process.exit(1); }
