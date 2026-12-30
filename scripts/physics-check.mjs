import { createPhysics } from '../src/physics.js';
import { CONV } from '../src/layout.js';
import { BAGS } from '../src/config.js';
const P = await createPhysics({});
// stress: stream of bags for 3 simulated minutes; report throughput and stalls
let t = 0, spawnT = 0, exited = 0, lost = 0, maxLive = 0, i = 0; const live = []; const times = [];
while (t < 180) {
  spawnT -= 1/60;
  if (spawnT <= 0) { const ty = BAGS[i++ % 6]; const x = CONV.sx - 1.2; const b = P.addBag(ty.size, [x, CONV.yAt(x) + ty.size[1]/2 + 0.15, CONV.zc + (Math.random()-0.5)*0.5], (Math.random()-0.5)*0.7 + (Math.random()<0.2?Math.PI/2:0)); b.t0 = t; live.push(b); spawnT = 1.45 + Math.random()*0.95; }
  P.step(1/60); t += 1/60;
  for (let k = live.length-1; k>=0; k--) { const p = live[k].position; if (p.x > 17) { exited++; times.push(t - live[k].t0); P.removeBag(live[k]); live.splice(k,1);} else if (p.y < 0.6 || p.x < -8) { lost++; console.log('lost at', p.x.toFixed(1), p.y.toFixed(1), p.z.toFixed(1)); P.removeBag(live[k]); live.splice(k,1);} }
  maxLive = Math.max(maxLive, live.length);
}
console.log({ spawned: i, exited, lost, maxLive, avgTrip: (times.reduce((a,b)=>a+b,0)/times.length).toFixed(1), maxTrip: Math.max(...times).toFixed(1) });
