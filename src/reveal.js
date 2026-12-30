import * as THREE from 'three';
import { tween, ease } from './tween.js';
import { prizeFor } from './prizes.js';
import { glowTex } from './bags.js';

const CONFETTI = ['#ff4d6d', '#ffd43b', '#35b6ff', '#3ccf7a', '#8b5cf6', '#ff8a2a', '#ffffff'];

function raysTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.translate(128, 128);
  for (let i = 0; i < 14; i++) {
    g.rotate((Math.PI * 2) / 14);
    const grad = g.createLinearGradient(0, 0, 0, -128);
    grad.addColorStop(0, 'rgba(255,255,255,0.9)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-13, -128); g.lineTo(13, -128); g.fill();
  }
  return new THREE.CanvasTexture(c);
}

export function createReveal({ camera, audio, ui }) {
  const stage = new THREE.Group();
  camera.add(stage);
  const DIST = 6;

  const dim = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.MeshBasicMaterial({ color: '#0b1730', transparent: true, opacity: 0, depthWrite: false })
  );
  dim.position.z = -(DIST + 2.2);
  dim.visible = false;
  stage.add(dim);

  const light = new THREE.PointLight('#ffffff', 0, 30, 1.2);
  light.position.set(1.5, 2.5, -DIST + 3.5);
  stage.add(light);

  const rays = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: raysTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  rays.visible = false;
  stage.add(rays);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  flash.visible = false;
  stage.add(flash);

  // confetti
  const MAX = 320;
  const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.12), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), MAX);
  conf.frustumCulled = false;
  conf.count = 0;
  stage.add(conf);
  const parts = [];
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  function burst(origin, n, power, colors) {
    for (let i = 0; i < n && parts.length < MAX; i++) {
      const a = Math.random() * Math.PI * 2, up = 0.4 + Math.random() * 1.0, sp = power * (0.35 + Math.random() * 0.75);
      parts.push({
        p: origin.clone(), v: new THREE.Vector3(Math.cos(a) * sp, up * sp, Math.sin(a) * sp * 0.5),
        r: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        rv: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14),
        life: 1.8 + Math.random() * 1.6, s: 0.7 + Math.random() * 0.9,
        c: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }
  function updateConfetti(dt) {
    let n = 0;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.v.y -= 5.5 * dt; p.v.multiplyScalar(1 - 1.4 * dt);
      p.p.addScaledVector(p.v, dt);
      p.r.x += p.rv.x * dt; p.r.y += p.rv.y * dt; p.r.z += p.rv.z * dt;
    }
    for (const p of parts) {
      dummy.position.copy(p.p); dummy.rotation.copy(p.r); dummy.scale.setScalar(p.s * Math.min(1, p.life * 2));
      dummy.updateMatrix(); conf.setMatrixAt(n, dummy.matrix); conf.setColorAt(n, col.set(p.c)); n++;
    }
    conf.count = n;
    if (n) { conf.instanceMatrix.needsUpdate = true; if (conf.instanceColor) conf.instanceColor.needsUpdate = true; }
  }

  let busy = false, hold = null, prizeObj = null, time = 0;

  function layout(type) {
    const visH = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const visW = visH * camera.aspect;
    const bagW = Math.min(visW * 0.5, visH * 0.28);
    return { visH, visW, scale: bagW / type.size[0], bagW, y: -visH * 0.13 };
  }

  async function play(bag, mult, stake, onReveal) {
    busy = true;
    const { type, group, lidPivot } = bag;
    const prize = prizeFor(mult);
    const lay = layout(type);
    stage.attach(group);
    const p0 = group.position.clone(), q0 = group.quaternion.clone(), s0 = group.scale.x;
    const p1 = new THREE.Vector3(0, lay.y, -DIST);
    const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.62, -0.38, 0.04));
    dim.visible = true;
    audio.select();

    // 1. fly to centre stage
    await tween(0.6, (k) => {
      group.position.lerpVectors(p0, p1, k);
      group.position.y += Math.sin(k * Math.PI) * lay.visH * 0.08;
      group.quaternion.slerpQuaternions(q0, q1, k);
      group.scale.setScalar(THREE.MathUtils.lerp(s0, lay.scale, k));
      dim.material.opacity = 0.62 * k;
      light.intensity = 40 * k;
    }, ease.outCubic);

    // 2. suspense - the riskier the bag, the longer it rattles
    const dur = type.suspense;
    audio.riser(dur, type.riskLevel);
    const e0 = new THREE.Euler().setFromQuaternion(q1);
    await tween(dur, (k) => {
      const amp = 0.02 + k * k * 0.085;
      group.rotation.set(e0.x + Math.sin(time * 37) * amp * 0.5, e0.y + Math.sin(time * 29) * amp * 0.4, e0.z + Math.sin(time * 46) * amp);
      group.position.set(p1.x + Math.sin(time * 53) * amp * 0.25, p1.y + Math.abs(Math.sin(time * 19)) * amp * 0.9, p1.z);
      group.scale.setScalar(lay.scale * (1 + k * 0.07 + Math.sin(time * 31) * amp * 0.25));
      lidPivot.rotation.x = -Math.max(0, k - 0.55) * 0.3 * (0.6 + 0.4 * Math.sin(time * 40));
      bag.inner.material.opacity = Math.max(0, k - 0.45) * 1.2;
    });
    group.quaternion.copy(q1); group.position.copy(p1);

    // 3. pop open
    audio.pop();
    const win = mult > 0;
    prizeObj = prize.build();
    const pScale = lay.bagW * (prize.level >= 4 ? 0.95 : 0.8);
    const pStart = p1.clone().add(new THREE.Vector3(0, 0.05, 0.1));
    const pEnd = new THREE.Vector3(0, lay.y + lay.bagW * 0.78, -DIST + 0.6);
    prizeObj.position.copy(pStart); prizeObj.scale.setScalar(0.001);
    stage.add(prizeObj);
    bag.inner.material.color.set(win ? prize.color : '#b8c4d6');
    rays.material.color.set(prize.color);
    rays.position.copy(pEnd).z -= 0.9;
    rays.scale.setScalar(lay.bagW * (2.2 + prize.level * 0.45));
    rays.visible = win && mult >= 1;
    flash.position.copy(p1).z += 1; flash.visible = true; flash.material.color.set(win ? prize.color : '#ffffff');
    if (win && mult >= 1) burst(pEnd, 40 + prize.level * 55, 3 + prize.level * 0.9, prize.level >= 3 ? ['#ffd43b', '#fff3b0', ...CONFETTI] : CONFETTI);
    else if (!win) burst(p1.clone().add(new THREE.Vector3(0, 0.3, 0.4)), 16, 1.6, ['#c9d3e0', '#aab6c6', '#e6ecf3']);
    ui.showResult({ mult, stake, prize, bag: type });
    win && mult >= 1 ? audio.win(prize.level) : audio.lose();
    onReveal?.();

    tween(0.5, (k) => { flash.scale.setScalar(lay.bagW * (1 + k * 5)); flash.material.opacity = (1 - k) * (win ? 0.9 : 0.4); }, ease.outCubic)
      .then(() => { flash.visible = false; });
    tween(0.45, (k) => {
      lidPivot.rotation.x = -(0.3 + 1.75 * k);
      group.scale.setScalar(lay.scale * (1.07 - 0.07 * Math.min(1, k)));
      bag.inner.material.opacity = 0.9 - 0.5 * Math.min(1, k);
      light.intensity = 40 - 16 * Math.min(1, k);
    }, ease.outBack);
    await tween(0.6, (k) => {
      prizeObj.position.lerpVectors(pStart, pEnd, k);
      prizeObj.scale.setScalar(Math.max(0.001, pScale * k));
      rays.material.opacity = Math.min(1, k) * 0.55;
    }, ease.outBack);

    // 4. hold (tap to skip)
    hold = tween(mult >= 50 ? 3.4 : mult >= 1 ? 2.0 : 1.4, () => {});
    await hold;
    hold = null;

    // 5. clear the stage
    ui.hideResult();
    const ps = prizeObj.scale.x, gs = group.scale.x, ro = rays.material.opacity;
    await tween(0.32, (k) => {
      prizeObj.scale.setScalar(Math.max(0.001, ps * (1 - k)));
      group.scale.setScalar(Math.max(0.001, gs * (1 - k)));
      group.position.y = p1.y - k * lay.visH * 0.1;
      rays.material.opacity = ro * (1 - k);
      dim.material.opacity = 0.62 * (1 - k);
      light.intensity = 24 * (1 - k);
    }, ease.inCubic);
    stage.remove(group); stage.remove(prizeObj);
    for (const o of [group, prizeObj]) o.traverse((n) => { if (n.geometry) n.geometry.dispose(); });
    prizeObj = null; rays.visible = false; dim.visible = false;
    busy = false;
  }

  return {
    play,
    get busy() { return busy; },
    skip() { hold?.finish(); },
    update(dt, t) {
      time = t;
      updateConfetti(dt);
      if (prizeObj) prizeObj.rotation.y += dt * 1.6;
      if (rays.visible) rays.rotation.z += dt * 0.5;
    },
  };
}
