import * as THREE from 'three';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o });
const gold = () => new THREE.MeshStandardMaterial({ color: '#ffc531', metalness: 1, roughness: 0.22, emissive: '#6b3d00', emissiveIntensity: 0.4 });
const mesh = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };

function sock() {
  const g = new THREE.Group();
  const white = std('#f6f1e7', { roughness: 0.9 }), red = std('#ff5d5d', { roughness: 0.9 });
  mesh(g, new THREE.CapsuleGeometry(0.13, 0.36, 6, 14), white, 0, 0.12, 0);
  const foot = mesh(g, new THREE.CapsuleGeometry(0.125, 0.26, 6, 14), white, 0.13, -0.16, 0);
  foot.rotation.z = Math.PI / 2;
  mesh(g, new THREE.SphereGeometry(0.128, 14, 10), red, 0.3, -0.16, 0);
  mesh(g, new THREE.SphereGeometry(0.13, 14, 10), red, -0.02, -0.17, 0);
  for (const y of [0.3, 0.22]) mesh(g, new THREE.CylinderGeometry(0.134, 0.134, 0.035, 16), red, 0, y, 0);
  const stink = std('#9fe06a', { transparent: true, opacity: 0.8 });
  for (let i = 0; i < 3; i++) mesh(g, new THREE.SphereGeometry(0.035, 8, 6), stink, -0.2 + i * 0.2, 0.52 + (i % 2) * 0.08, 0);
  g.rotation.z = -0.25;
  return g;
}

function duck() {
  const g = new THREE.Group();
  const y = std('#ffd43b', { roughness: 0.35 });
  mesh(g, new THREE.SphereGeometry(0.26, 20, 14), y, 0, -0.08, 0).scale.set(1.15, 0.85, 0.95);
  mesh(g, new THREE.SphereGeometry(0.17, 18, 12), y, 0.16, 0.2, 0);
  const beak = mesh(g, new THREE.ConeGeometry(0.07, 0.14, 12), std('#ff8a2a'), 0.34, 0.18, 0);
  beak.rotation.z = -Math.PI / 2; beak.scale.z = 1.5;
  const tail = mesh(g, new THREE.ConeGeometry(0.1, 0.2, 10), y, -0.3, 0.04, 0);
  tail.rotation.z = 0.9;
  for (const s of [-1, 1]) mesh(g, new THREE.SphereGeometry(0.028, 8, 6), std('#1d2230'), 0.26, 0.26, s * 0.1);
  g.rotation.y = -0.5;
  return g;
}

function coins(n) {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.17, 0.17, 0.04, 24);
  const m = gold();
  for (let i = 0; i < n; i++) {
    const c = mesh(g, geo, m, (Math.random() - 0.5) * 0.05 - 0.08, -0.2 + i * 0.045, (Math.random() - 0.5) * 0.05);
    c.rotation.y = Math.random();
  }
  const s = mesh(g, geo, m, 0.24, -0.05, 0.05);
  s.rotation.set(Math.PI / 2, 0, 0.3);
  return g;
}

function cash() {
  const g = new THREE.Group();
  const green = std('#3fcf6e', { roughness: 0.7 }), band = std('#ffffff', { roughness: 0.6 }), dk = std('#2aa353');
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Group();
    mesh(s, new THREE.BoxGeometry(0.62, 0.085, 0.3), green);
    mesh(s, new THREE.BoxGeometry(0.13, 0.09, 0.305), band);
    const c = mesh(s, new THREE.CylinderGeometry(0.07, 0.07, 0.088, 16), dk, 0.19, 0, 0);
    c.scale.z = 0.9;
    s.position.set((i % 2) * 0.05 - 0.02, -0.18 + i * 0.09, 0);
    s.rotation.y = (i - 1.5) * 0.12;
    g.add(s);
  }
  return g;
}

function goldBars() {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.13, 0.19, 0.16, 4, 1).rotateY(Math.PI / 4).scale(2.1, 1, 1);
  const m = gold(); m.flatShading = true;
  mesh(g, geo, m, 0, -0.14, -0.15); mesh(g, geo, m, 0, -0.14, 0.15); mesh(g, geo, m, 0, 0.02, 0);
  g.rotation.y = 0.5;
  return g;
}

function diamond() {
  const g = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color: '#8fe9ff', metalness: 0.2, roughness: 0.03, flatShading: true, emissive: '#2aa8ff', emissiveIntensity: 0.55, clearcoat: 1 });
  mesh(g, new THREE.CylinderGeometry(0.2, 0.36, 0.14, 10, 1), m, 0, 0.12, 0);
  mesh(g, new THREE.ConeGeometry(0.36, 0.44, 10, 1).rotateX(Math.PI), m, 0, -0.17, 0);
  return g;
}

function crown() {
  const g = new THREE.Group();
  const m = gold(); m.side = THREE.DoubleSide;
  mesh(g, new THREE.CylinderGeometry(0.31, 0.27, 0.2, 28, 1, true), m, 0, -0.1, 0);
  mesh(g, new THREE.TorusGeometry(0.275, 0.035, 10, 28).rotateX(Math.PI / 2), m, 0, -0.2, 0);
  mesh(g, new THREE.SphereGeometry(0.27, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), std('#d92b4b', { roughness: 0.8 }), 0, -0.03, 0).scale.y = 0.7;
  const gems = ['#ff4d6d', '#35b6ff', '#3ccf7a'];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    mesh(g, new THREE.ConeGeometry(0.085, 0.22, 4), m, Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3);
    mesh(g, new THREE.SphereGeometry(0.045, 10, 8), std('#ffffff', { roughness: 0.1, emissive: '#ffffff', emissiveIntensity: 0.3 }), Math.cos(a) * 0.3, 0.23, Math.sin(a) * 0.3);
    mesh(g, new THREE.OctahedronGeometry(0.05), std(gems[i % 3], { roughness: 0.1, emissive: gems[i % 3], emissiveIntensity: 0.5 }), Math.cos(a + 0.52) * 0.295, -0.1, Math.sin(a + 0.52) * 0.295);
  }
  return g;
}

const JUNK = [
  { name: 'A single smelly sock', build: sock },
  { name: 'A rubber duck', build: duck },
];

// What the player "finds" is purely cosmetic and is chosen from the multiplier.
export function prizeFor(mult) {
  if (mult <= 0) return { ...JUNK[Math.floor(Math.random() * JUNK.length)], level: 0, color: '#9aa7b8' };
  if (mult < 1) return { name: 'Some loose change', build: () => coins(2), level: 1, color: '#ffd257' };
  if (mult < 2) return { name: 'A pile of coins', build: () => coins(5), level: 1, color: '#ffd257' };
  if (mult < 10) return { name: 'Stacks of cash', build: cash, level: 2, color: '#5fe08a' };
  if (mult < 50) return { name: 'Gold bars', build: goldBars, level: 3, color: '#ffc531' };
  if (mult < 500) return { name: 'A giant diamond', build: diamond, level: 4, color: '#7fe6ff' };
  return { name: 'The royal crown', build: crown, level: 5, color: '#ff8ae2' };
}
