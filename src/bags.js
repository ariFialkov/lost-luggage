import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---- shared textures
function makeTex(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
let _star, _glow, _q;
export const starTex = () => (_star ||= makeTex(64, (g, s) => {
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.25, 'rgba(255,255,255,0.35)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, s, s);
  g.fillStyle = '#fff'; g.beginPath();
  const c = s / 2;
  g.moveTo(c, 2); g.quadraticCurveTo(c, c, s - 2, c); g.quadraticCurveTo(c, c, c, s - 2);
  g.quadraticCurveTo(c, c, 2, c); g.quadraticCurveTo(c, c, c, 2); g.fill();
}));
export const glowTex = () => (_glow ||= makeTex(128, (g, s) => {
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)'); grad.addColorStop(0.4, 'rgba(255,255,255,0.3)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, s, s);
}));
const questionTex = () => (_q ||= makeTex(128, (g, s) => {
  g.clearRect(0, 0, s, s); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 ${s * 0.9}px Fredoka, system-ui, sans-serif`; g.fillText('?', s / 2, s / 2 + 6);
}));

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const gloss = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15, ...o });
const metal = (color, r = 0.25) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: r });

function starShape(r1, r2) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? r2 : r1;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  return s;
}

export function buildBag(type) {
  const [w, h, d] = type.size;
  const group = new THREE.Group();
  const baseG = new THREE.Group();
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0, -d / 2);
  const lidG = new THREE.Group();
  lidG.position.set(0, 0, d / 2);
  lidPivot.add(lidG);
  group.add(baseG, lidPivot);

  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const rb = (bw, bh, bd, r) => new RoundedBoxGeometry(bw, bh, bd, 4, Math.min(r, bw / 2, bh / 2, bd / 2) * 0.999);
  const both = (fn) => { fn(baseG, -1); fn(lidG, 1); };

  const animated = [];
  const sparkles = [];
  let shell, radius = 0.1;
  const C = type.color, A = type.accent;

  const shellHalves = (mat, r) => {
    radius = r;
    both((g, s) => add(g, rb(w, h / 2, d, r), mat, 0, (s * h) / 4, 0));
  };
  const lining = (color) => {
    const m = std(color, { roughness: 0.9 });
    both((g, s) => {
      const p = add(g, new THREE.PlaneGeometry(w - 0.14, d - 0.14), m, 0, s * 0.004, 0);
      p.rotation.x = (-s * Math.PI) / 2;
    });
  };
  const band = (x, bw, mat, extra = 0.016) =>
    both((g, s) => add(g, rb(bw, h / 2 + extra, d + extra * 2, radius), mat, x, (s * h) / 4 + (s * extra) / 2, 0));
  const corners = (mat, r) => {
    const geo = new THREE.SphereGeometry(r, 12, 10);
    both((g, s) => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1])
        add(g, geo, mat, sx * (w / 2 - r * 0.75), s * (h / 2 - r * 0.75), sz * (d / 2 - r * 0.75));
    });
  };
  const frontHandle = (mat, r = 0.15, tube = 0.035) => {
    const t = add(baseG, new THREE.TorusGeometry(r, tube, 10, 20, Math.PI), mat, 0, -0.01, d / 2 - 0.01);
    t.rotation.x = Math.PI / 2;
    return t;
  };
  const tag = (color) => {
    const t = add(baseG, rb(0.16, 0.02, 0.24, 0.02), std(color, { roughness: 0.4 }), w * 0.22, -0.05, d / 2 + 0.1);
    t.rotation.set(0.5, 0.3, 0);
  };
  const sparkle = (n, color, size) => {
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      s.position.set((Math.random() - 0.5) * (w + 0.3), h / 2 + Math.random() * 0.35, (Math.random() - 0.5) * (d + 0.3));
      s.userData = { size: size * (0.6 + Math.random() * 0.8), speed: 2 + Math.random() * 3, phase: Math.random() * 7 };
      group.add(s); sparkles.push(s);
    }
  };
  const halo = (color, size) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
    s.scale.setScalar(size);
    group.add(s);
    return s;
  };

  switch (type.id) {
    case 'duffel': {
      shell = std(C, { roughness: 0.85 });
      shellHalves(shell, h / 4);
      lining('#16324f');
      const strap = std(A, { roughness: 0.7 });
      band(-w * 0.25, 0.1, strap); band(w * 0.25, 0.1, strap);
      add(lidG, rb(w * 0.86, 0.03, 0.06, 0.012), std('#0f2a47'), 0, h / 2, 0);
      add(lidG, rb(0.09, 0.03, 0.05, 0.01), metal('#ffd257'), w * 0.36, h / 2 + 0.02, 0);
      for (const s of [-1, 1]) {
        const loop = add(lidG, new THREE.TorusGeometry(w * 0.25, 0.03, 8, 20, Math.PI), strap, 0, h / 2 - 0.04, s * 0.1);
        loop.scale.y = 0.55; loop.rotation.x = s * 0.5;
      }
      tag('#ffffff');
      break;
    }
    case 'spinner': {
      shell = gloss(C);
      shellHalves(shell, 0.1);
      lining('#0d4a3c');
      const rib = gloss(A, { roughness: 0.4 });
      for (let i = -2; i <= 2; i++) add(lidG, rb(w * 0.8, 0.035, 0.07, 0.016), rib, 0, h / 2, i * 0.15);
      const st = metal('#d9e2ea');
      for (const s of [-1, 1]) {
        const rod = add(baseG, new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8), st, w / 2 + 0.09, -h / 4, s * 0.17);
        rod.rotation.z = Math.PI / 2;
      }
      add(baseG, rb(0.07, 0.07, 0.46, 0.03), std('#20242c'), w / 2 + 0.2, -h / 4, 0);
      const wheel = new THREE.CylinderGeometry(0.065, 0.065, 0.06, 14);
      both((g, s) => { for (const sz of [-1, 1]) add(g, wheel, std('#20242c'), -w / 2 - 0.03, (s * h) / 4, sz * (d / 2 - 0.14)).rotation.x = Math.PI / 2; });
      add(baseG, rb(0.16, 0.08, 0.04, 0.015), st, 0, 0, d / 2);
      tag('#ffd257');
      break;
    }
    case 'trunk': {
      shell = std(C, { roughness: 0.55 });
      shellHalves(shell, 0.07);
      lining('#5a2a1c');
      const leather = std('#c98a4e', { roughness: 0.65 });
      band(-w * 0.27, 0.12, leather); band(w * 0.27, 0.12, leather);
      const brass = metal('#f2c14e', 0.3);
      for (const sx of [-1, 1]) add(baseG, rb(0.16, 0.1, 0.04, 0.015), brass, sx * w * 0.27, 0, d / 2 + 0.02);
      corners(brass, 0.085);
      frontHandle(leather, 0.14, 0.03);
      const stickers = [['#ffd43b', -0.1, -0.12, 0.13], ['#ffffff', 0.12, 0.1, 0.1], ['#35b6ff', 0.02, -0.02, 0.08]];
      stickers.forEach(([c, x, z, r], i) => {
        const s = add(lidG, new THREE.CircleGeometry(r, 20), std(c, { roughness: 0.5 }), x, h / 2 + 0.003 + i * 0.001, z);
        s.rotation.x = -Math.PI / 2;
      });
      break;
    }
    case 'first': {
      shell = gloss(C, { roughness: 0.35 });
      shellHalves(shell, 0.09);
      lining('#3a1f78');
      const gold = metal('#ffd257', 0.22);
      add(baseG, rb(w + 0.024, 0.05, d + 0.024, 0.02), gold, 0, 0, 0);
      corners(gold, 0.08);
      frontHandle(gold, 0.15, 0.03);
      const star = add(lidG, new THREE.ExtrudeGeometry(starShape(0.2, 0.09), { depth: 0.02, bevelEnabled: false }), gold, 0, h / 2, 0);
      star.rotation.x = -Math.PI / 2;
      const ring = add(lidG, new THREE.TorusGeometry(0.28, 0.018, 8, 40), gold, 0, h / 2 + 0.005, 0);
      ring.rotation.x = Math.PI / 2;
      sparkle(3, '#fff1b8', 0.3);
      break;
    }
    case 'gold': {
      shell = metal(C, 0.2);
      shell.emissive = new THREE.Color('#7a4a00'); shell.emissiveIntensity = 0.35;
      shellHalves(shell, 0.06);
      lining('#7a1f2b');
      const st = metal('#fff8e0', 0.15);
      add(baseG, rb(w + 0.02, 0.04, d + 0.02, 0.015), st, 0, 0, 0);
      for (const sx of [-1, 1]) add(baseG, rb(0.12, 0.1, 0.04, 0.015), st, sx * w * 0.3, 0, d / 2 + 0.015);
      frontHandle(std('#2a2118', { roughness: 0.5 }), 0.14, 0.032);
      for (let i = -1; i <= 1; i++) add(lidG, rb(w * 0.7, 0.02, 0.05, 0.01), st, 0, h / 2, i * 0.18);
      const hl = halo('#ffb300', 2.2);
      animated.push((t) => { hl.material.opacity = 0.3 + Math.sin(t * 3) * 0.1; });
      sparkle(6, '#fff6c8', 0.42);
      break;
    }
    case 'mystery': {
      shell = gloss(C, { roughness: 0.18, metalness: 0.4 });
      shellHalves(shell, 0.08);
      lining('#0a0714');
      const neon = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: A, emissiveIntensity: 2.4, roughness: 0.4 });
      add(baseG, rb(w + 0.03, 0.05, d + 0.03, 0.02), neon, 0, 0, 0);
      corners(neon, 0.06);
      const qm = new THREE.MeshBasicMaterial({ map: questionTex(), transparent: true, color: A });
      const q = add(lidG, new THREE.PlaneGeometry(0.5, 0.5), qm, 0, h / 2 + 0.004, 0);
      q.rotation.x = -Math.PI / 2;
      const hl = halo(A, 3.2);
      const col = new THREE.Color();
      animated.push((t) => {
        col.setHSL((t * 0.15) % 1, 1, 0.6);
        neon.emissive.copy(col); qm.color.copy(col); hl.material.color.copy(col);
        hl.material.opacity = 0.5 + Math.sin(t * 4) * 0.15;
        hl.scale.setScalar(3.2 + Math.sin(t * 4) * 0.25);
      });
      sparkle(7, '#ffffff', 0.4);
      break;
    }
  }

  group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // soft light that leaks out of the bag as it opens
  const inner = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#fff3b0', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  inner.scale.set(w * 1.3, d * 1.3, 1);
  inner.position.y = 0.05;
  group.add(inner);

  function update(t) {
    for (const fn of animated) fn(t);
    for (const s of sparkles) {
      const u = s.userData, k = Math.max(0, Math.sin(t * u.speed + u.phase));
      s.scale.setScalar(u.size * k * k);
      s.material.rotation = t * 0.6 + u.phase;
    }
  }

  return { type, group, lidPivot, inner, update, half: new THREE.Vector3(w / 2, h / 2, d / 2) };
}
