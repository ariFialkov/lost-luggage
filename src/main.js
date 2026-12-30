import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import './style.css';
import * as THREE from 'three';
import { STAKES, START_BALANCE, BAG_BY_ID } from './config.js';
import { drawOutcome, pickSpawnType } from './outcome.js';
import { CONV } from './layout.js';
import { createScene } from './scene.js';
import { createPhysics } from './physics.js';
import { buildBag } from './bags.js';
import { createAudio } from './audio.js';
import { createReveal } from './reveal.js';
import { createUI } from './ui.js';
import { updateTweens } from './tween.js';

const STEP = 1 / 60;

async function boot() {
  // canvas textures (signage) use the UI font, so wait for it briefly
  await Promise.race([
    Promise.all([document.fonts.load('700 40px Fredoka'), document.fonts.load('600 40px Fredoka'), document.fonts.load('500 40px Fredoka')]),
    new Promise((r) => setTimeout(r, 1500)),
  ]).catch(() => {});

  const canvas = document.getElementById('game');
  const S = createScene(canvas);
  const audio = createAudio();
  const phys = await createPhysics({ onImpact: (v, x, kind) => audio.thud(v, x, kind) });

  // ---- wallet (demo credits, stored in cents)
  let balance = Number(localStorage.getItem('ll.balance'));
  if (!Number.isFinite(balance) || balance < STAKES[0] * 100) balance = START_BALANCE * 100;
  let stakeIdx = Math.min(STAKES.length - 1, Math.max(0, Number(localStorage.getItem('ll.stake')) || 3));
  const stake = () => STAKES[stakeIdx] * 100;
  const save = () => { localStorage.setItem('ll.balance', String(balance)); localStorage.setItem('ll.stake', String(stakeIdx)); };

  const ui = createUI({
    audio,
    onStake(d) {
      stakeIdx = Math.min(STAKES.length - 1, Math.max(0, stakeIdx + d));
      audio.tick(); save();
      ui.setStake(stake(), stakeIdx);
    },
  });
  ui.setBalance(balance, false);
  ui.setStake(stake(), stakeIdx);
  const reveal = createReveal({ camera: S.camera, audio, ui });

  // ---- bags on the belt
  const live = [];
  let spawnT = 0;
  function spawn(forceType) {
    const type = forceType || pickSpawnType();
    const bag = buildBag(type);
    const x = CONV.sx - 1.3 + Math.random() * 0.4;
    const yaw = (Math.random() - 0.5) * 0.7 + (Math.random() < 0.2 ? Math.PI / 2 : 0);
    bag.body = phys.addBag(type.size, [x, CONV.yAt(x) + type.size[1] / 2 + 0.15, CONV.zc + (Math.random() - 0.5) * 0.5], yaw);
    S.scene.add(bag.group);
    live.push(bag);
    return bag;
  }
  function discard(bag) {
    phys.removeBag(bag.body);
    S.scene.remove(bag.group);
    bag.group.traverse((n) => { if (n.geometry) n.geometry.dispose(); });
  }
  function sim(dt) {
    spawnT -= dt;
    if (spawnT <= 0 && live.length < 18) { spawn(); spawnT = 1.45 + Math.random() * 0.95; }
    phys.step(dt);
    for (let i = live.length - 1; i >= 0; i--) {
      const p = live[i].body.position;
      if (p.x > 17 || p.y < -2 || p.x < -8) { discard(live[i]); live.splice(i, 1); }
    }
  }
  function sync() {
    for (const b of live) {
      b.group.position.copy(b.body.position);
      b.group.quaternion.copy(b.body.quaternion);
    }
  }
  for (let i = 0; i < 60 * 17; i++) sim(STEP); // pre-roll so the carousel starts full

  // ---- picking
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const inv = new THREE.Matrix4(), local = new THREE.Ray(), box = new THREE.Box3(), hit = new THREE.Vector3();
  function pick(cx, cy) {
    ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, S.camera);
    let best = null, bestD = Infinity;
    for (const b of live) {
      if (b.body.position.x > CONV.portalX - 0.4 && b.body.position.z < -3) continue; // still inside the portal
      inv.copy(b.group.matrixWorld).invert();
      local.copy(ray.ray).applyMatrix4(inv);
      box.min.copy(b.half).multiplyScalar(-1).subScalar(0.14);
      box.max.copy(b.half).addScalar(0.14);
      if (!local.intersectBox(box, hit)) continue;
      const d = hit.applyMatrix4(b.group.matrixWorld).distanceToSquared(ray.ray.origin);
      if (d < bestD) { bestD = d; best = b; }
    }
    return best;
  }

  // ---- game flow
  let state = 'menu';
  async function bet(bag, forcedMult) {
    if (balance < stake()) {
      audio.deny(); ui.denyBalance();
      ui.toast('Not enough credits — lower your bet');
      return;
    }
    // The result is fixed here, before any animation plays.
    const mult = forcedMult ?? drawOutcome(bag.type);
    const st = stake(), win = Math.round(mult * st);
    balance -= st;
    ui.setBalance(balance, false);
    balance += win;
    save();
    live.splice(live.indexOf(bag), 1);
    phys.removeBag(bag.body);
    ui.tip(null); canvas.style.cursor = '';
    ui.setPlaying(true);
    await reveal.play(bag, mult, st, () => ui.setBalance(balance, true));
    ui.setPlaying(false);
    if (balance < STAKES[0] * 100) {
      balance = START_BALANCE * 100; save();
      ui.setBalance(balance, true);
      ui.toast('Out of credits — here are 1,000 more on the house');
    }
  }

  addEventListener('pointerdown', (e) => {
    if (e.button > 0 || ui.modalOpen) return;
    audio.init();
    if (state === 'menu') {
      state = 'play';
      ui.startGame();
      audio.chime();
      return;
    }
    if (reveal.busy) { reveal.skip(); return; }
    const bag = pick(e.clientX, e.clientY);
    if (bag) bet(bag);
  });
  addEventListener('pointerup', () => audio.init()); // iOS only unlocks audio on release
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const bag = state === 'play' && !reveal.busy && !ui.modalOpen && e.target === canvas ? pick(e.clientX, e.clientY) : null;
    canvas.style.cursor = bag ? 'pointer' : '';
    ui.tip(bag?.type, e.clientX, e.clientY);
  });
  addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('resize', S.resize);
  addEventListener('orientationchange', () => setTimeout(S.resize, 150));
  S.resize();

  // ---- main loop
  let last = performance.now(), acc = 0, time = 0;
  document.addEventListener('visibilitychange', () => { last = performance.now(); });
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now; time += dt; acc += dt;
    let n = 0;
    while (acc >= STEP && n++ < 4) { sim(STEP); acc -= STEP; }
    if (acc > STEP) acc = 0;
    sync();
    for (const b of live) b.update(time);
    S.update(dt, time);
    updateTweens(dt);
    reveal.update(dt, time);
    S.renderer.render(S.scene, S.camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  if (import.meta.env.DEV) {
    window.__ll = { live, spawn, bet, BAG_BY_ID, S, start: () => { state = 'play'; ui.startGame(); } };
  }
}

boot();
