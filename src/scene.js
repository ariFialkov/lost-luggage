import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BELT, SLIDE, CONV, WALL_Z } from './layout.js';

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function beltTexture() {
  const t = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#343946'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      const grad = g.createLinearGradient(x, 0, x + 32, 0);
      grad.addColorStop(0, '#20232c'); grad.addColorStop(0.12, '#4a5060');
      grad.addColorStop(0.5, '#3a3f4c'); grad.addColorStop(1, '#2a2e38');
      g.fillStyle = grad; g.fillRect(x, 0, 32, h);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function createScene(canvas) {
  const mobile = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#d9eeff');
  scene.fog = new THREE.Fog('#d9eeff', 45, 110);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 200);
  scene.add(camera);

  scene.add(new THREE.HemisphereLight('#ffffff', '#a9bedb', 0.85));
  const sun = new THREE.DirectionalLight('#fff6e8', 2.3);
  sun.position.set(5, 16, 10);
  sun.target.position.set(1, 1, -3);
  sun.castShadow = true;
  const sc = sun.shadow.camera;
  sc.left = -16; sc.right = 16; sc.top = 12; sc.bottom = -8; sc.near = 2; sc.far = 45;
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  // ---- materials
  const steel = new THREE.MeshStandardMaterial({ color: '#dfe7ee', metalness: 0.95, roughness: 0.26 });
  const brushed = new THREE.MeshStandardMaterial({ color: '#cfd8e0', metalness: 0.85, roughness: 0.42 });
  const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.32 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2a2f3b', roughness: 0.7 });
  const accent = new THREE.MeshStandardMaterial({ color: '#35b6ff', roughness: 0.35 });
  const glow = (c, i = 1.6) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.4 });

  const statics = new THREE.Group();
  scene.add(statics);
  const box = (w, h, d, mat, x, y, z, parent = statics) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const rbox = (w, h, d, r, mat, x, y, z, parent = statics) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // ---- floor & wall
  const floorTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#d9e2ee'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#bccadb'; g.lineWidth = 3; g.strokeRect(0, 0, w, h);
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(40, 30);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 90),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.22, metalness: 0.05 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = 10;
  floor.receiveShadow = true;
  statics.add(floor);

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(120, 40), new THREE.MeshStandardMaterial({ color: '#cfe2f6', roughness: 0.7 }));
  wall.position.set(0, 20, WALL_Z);
  wall.receiveShadow = true;
  statics.add(wall);
  box(120, 1.1, 0.12, accent, 0, 0.55, WALL_Z + 0.06);
  box(120, 0.12, 0.14, glow('#9be1ff', 1.2), 0, 1.16, WALL_Z + 0.08);
  // tall light panels
  for (let x = -27; x <= 27; x += 6) {
    rbox(3.4, 9, 0.1, 0.05, glow('#f4faff', 0.35), x, 8.6, WALL_Z + 0.05).castShadow = false;
  }
  // overhead sign
  const signTex = canvasTex(1024, 220, (g, w, h) => {
    g.fillStyle = '#1d2a44'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd43b'; g.beginPath(); g.roundRect(28, 30, 160, 160, 28); g.fill();
    g.fillStyle = '#1d2a44';
    g.beginPath(); g.roundRect(62, 86, 92, 72, 12); g.fill();
    g.lineWidth = 10; g.strokeStyle = '#1d2a44'; g.beginPath(); g.roundRect(88, 60, 40, 30, 8); g.stroke();
    g.fillStyle = '#ffffff'; g.font = '700 96px Fredoka, system-ui, sans-serif'; g.textBaseline = 'middle';
    g.fillText('BAGGAGE CLAIM', 222, 114);
    g.fillStyle = '#35b6ff'; g.beginPath(); g.roundRect(w - 150, 40, 120, 140, 24); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('7', w - 90, 116);
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.8, 0.2), [dark, dark, dark, dark,
    new THREE.MeshStandardMaterial({ map: signTex, emissive: '#ffffff', emissiveMap: signTex, emissiveIntensity: 0.55, roughness: 0.5 }), dark]);
  sign.position.set(-0.3, 9.1, WALL_Z + 0.45);
  statics.add(sign);
  box(0.08, 3, 0.08, steel, -3.5, 11.5, WALL_Z + 0.45);
  box(0.08, 3, 0.08, steel, 2.9, 11.5, WALL_Z + 0.45);

  // ---- carousel
  const beltTex = beltTexture();
  beltTex.repeat.set((BELT.halfL * 2) / 0.9, 1);
  const beltMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(BELT.halfL * 2, BELT.halfW * 2),
    new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.75, metalness: 0.1 })
  );
  beltMesh.rotation.x = -Math.PI / 2;
  beltMesh.position.y = BELT.y;
  beltMesh.receiveShadow = true;
  statics.add(beltMesh);
  const L = BELT.halfL * 2;
  rbox(L, 0.86, 2.9, 0.08, white, 0, 0.56, 0.1);           // fascia
  box(L, 0.14, 2.7, dark, 0, 0.07, 0.1);                    // toe kick
  box(L, 0.07, 0.04, glow('#35d0ff', 2.2), 0, 0.3, 1.56);   // LED strip
  const bumperGeo = new THREE.CylinderGeometry(0.13, 0.13, L, 20);
  const bumper = new THREE.Mesh(bumperGeo, steel);
  bumper.rotation.z = Math.PI / 2; bumper.position.set(0, BELT.y + 0.06, BELT.halfW + 0.16);
  bumper.castShadow = bumper.receiveShadow = true;
  statics.add(bumper);
  // island behind the belt
  const islandY = 1.3;
  const iz0 = -BELT.halfW, iz1 = -3.3;
  rbox(L, islandY, iz0 - iz1, 0.06, white, 0, islandY / 2, (iz0 + iz1) / 2 - 0.02);
  for (const [xa, xb] of [[-BELT.halfL, SLIDE.x0 - 0.1], [SLIDE.x1 + 0.1, BELT.halfL]]) {
    const len = xb - xa;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, len, 16), steel);
    rim.rotation.z = Math.PI / 2; rim.position.set((xa + xb) / 2, islandY + 0.04, iz0 - 0.12);
    rim.castShadow = true; statics.add(rim);
    box(len, 0.05, 0.03, glow('#35d0ff', 1.6), (xa + xb) / 2, islandY - 0.16, iz0 + 0.005).castShadow = false;
  }

  // ---- slide (chute)
  const slideG = new THREE.Group();
  slideG.position.set(SLIDE.xc, SLIDE.yc, SLIDE.zc);
  slideG.rotation.x = SLIDE.angle;
  statics.add(slideG);
  box(SLIDE.halfW * 2, 0.1, SLIDE.len, brushed, 0, -0.05, 0, slideG);
  rbox(0.14, 1.0, SLIDE.len + 0.2, 0.05, steel, -SLIDE.halfW - 0.07, 0.4, 0, slideG);
  const innerLen = (SLIDE.zBot - (CONV.zc + CONV.halfW + 0.1)) / Math.cos(SLIDE.angle);
  rbox(0.14, 1.0, innerLen, 0.05, steel, SLIDE.halfW + 0.07, 0.4, (SLIDE.len - innerLen) / 2, slideG);
  rbox(SLIDE.halfW * 2 + 0.28, 1.0, 0.14, 0.05, steel, 0, 0.4, -SLIDE.len / 2 - 0.07, slideG);
  // chevrons on the chute
  const chev = canvasTex(64, 64, (g) => {
    g.clearRect(0, 0, 64, 64); g.strokeStyle = 'rgba(53,182,255,0.9)'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(12, 22); g.lineTo(32, 42); g.lineTo(52, 22); g.stroke();
  });
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: chev, transparent: true, opacity: 0.8 }));
    c.rotation.x = -Math.PI / 2; c.rotation.z = Math.PI; c.position.set(0, 0.006, -0.4 + i * 1.1);
    slideG.add(c);
  }
  // chute supports
  for (const z of [-6.6, -4.6]) {
    for (const x of [SLIDE.x0 + 0.2, SLIDE.x1 - 0.2]) {
      const hgt = SLIDE.yAt(z) - 0.1;
      box(0.16, hgt, 0.16, steel, x, hgt / 2, z);
    }
  }

  // ---- feeder conveyor
  const convG = new THREE.Group();
  convG.position.set(CONV.xc, CONV.yc, CONV.zc);
  convG.rotation.z = CONV.angle;
  statics.add(convG);
  const convTex = beltTexture();
  convTex.repeat.set(CONV.len / 0.9, 1);
  box(CONV.len, 0.24, CONV.halfW * 2 + 0.1, dark, 0, -0.125, 0, convG);
  const convTop = new THREE.Mesh(
    new THREE.PlaneGeometry(CONV.len, CONV.halfW * 2),
    new THREE.MeshStandardMaterial({ map: convTex, roughness: 0.75, metalness: 0.1 })
  );
  convTop.rotation.x = -Math.PI / 2; convTop.position.y = 0.002; convTop.receiveShadow = true;
  convG.add(convTop);
  for (const s of [-1, 1]) {
    rbox(CONV.len, 0.5, 0.12, 0.04, steel, 0, 0.1, s * (CONV.halfW + 0.1), convG);
    box(CONV.len, 0.04, 0.02, glow('#35d0ff', 1.4), 0, 0.0, s * (CONV.halfW + 0.165), convG).castShadow = false;
  }
  const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, CONV.halfW * 2 + 0.1, 16), steel);
  roller.rotation.x = Math.PI / 2; roller.position.set(-CONV.len / 2, -0.12, 0); convG.add(roller);
  for (let x = 1.5; x < CONV.portalX; x += 3.2) {
    const hgt = CONV.yAt(x) - 0.2;
    for (const z of [CONV.zc - 0.8, CONV.zc + 0.8]) box(0.16, hgt, 0.16, steel, x, hgt / 2, z);
    box(0.12, 0.12, 1.76, steel, x, hgt * 0.45, CONV.zc);
  }
  // portal housing the bags come out of
  const px = CONV.portalX, py = CONV.yAt(px);
  rbox(6, 4.2, 3.6, 0.12, white, px + 3, py + 1.3, CONV.zc);
  box(0.06, 4.2, 3.6, accent, px - 0.02, py + 1.3, CONV.zc).castShadow = false;
  box(0.08, 1.9, 2.5, new THREE.MeshBasicMaterial({ color: '#141821' }), px - 0.03, py + 0.95, CONV.zc).castShadow = false;
  const strips = [];
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Mesh(
      new THREE.PlaneGeometry(0.3, 1.5).translate(0, -0.75, 0),
      new THREE.MeshStandardMaterial({ color: '#8fdcff', transparent: true, opacity: 0.55, roughness: 0.2, side: THREE.DoubleSide })
    );
    s.rotation.y = Math.PI / 2;
    s.position.set(px - 0.1, py + 1.86, CONV.zc - 1.02 + i * 0.34);
    statics.add(s); strips.push(s);
  }
  // info screen
  const screenTex = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#101728'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd43b'; g.font = '600 44px Fredoka, system-ui, sans-serif'; g.fillText('ARRIVALS', 28, 60);
    g.font = '500 34px Fredoka, system-ui, sans-serif';
    [['LL 777', 'LUCKY ISLAND', '#7dffb0'], ['LL 404', 'NOWHERE', '#ff8f8f'], ['LL 021', 'JACKPOT CITY', '#7dffb0'], ['LL 096', 'FORTUNE BAY', '#9bd8ff']]
      .forEach(([a, b, c], i) => { g.fillStyle = '#ffffff'; g.fillText(a, 28, 116 + i * 42); g.fillStyle = c; g.fillText(b, 190, 116 + i * 42); });
  });
  const screen = rbox(3.6, 1.9, 0.14, 0.06, dark, 5.2, 9.0, WALL_Z + 0.2);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshBasicMaterial({ map: screenTex }));
  scr.position.z = 0.075; screen.add(scr);

  // pillars + plants
  for (const x of [-9.5, 15]) {
    rbox(1.3, 30, 1.3, 0.2, white, x, 15, WALL_Z + 1.2);
    box(1.34, 0.5, 1.34, accent, x, 0.25, WALL_Z + 1.2);
  }
  const leaf = new THREE.MeshStandardMaterial({ color: '#3ccf7a', roughness: 0.6 });
  for (const [x, z] of [[-7.2, -5.6], [-6.4, -3.9]]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.36, 0.9, 20), white);
    pot.position.set(x, 0.45, z); pot.castShadow = true; statics.add(pot);
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.42 - i * 0.03, 14, 10), leaf);
      s.position.set(x + Math.sin(i * 2.4) * 0.3, 1.25 + i * 0.3, z + Math.cos(i * 2.4) * 0.3);
      s.scale.y = 1.25; s.castShadow = true; statics.add(s);
    }
  }

  // ---- camera framing
  const target = new THREE.Vector3(-0.3, 3.2, -2.8);
  const dir = new THREE.Vector3(0.1, 0.5, 1).normalize();
  const fitPts = [];
  for (const x of [-4.3, 3.7]) {
    fitPts.push(new THREE.Vector3(x, 0.2, 1.6), new THREE.Vector3(x, 1.2, -1), new THREE.Vector3(x, 6.4, -7.2));
  }
  const v = new THREE.Vector3();
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const top = 1 - (2 * Math.min(70, h * 0.12)) / h, bot = -1 + (2 * Math.min(96, h * 0.16)) / h;
    let lo = 6, hi = 90;
    for (let i = 0; i < 24; i++) {
      const d = (lo + hi) / 2;
      camera.position.copy(target).addScaledVector(dir, d);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      let ok = true;
      for (const p of fitPts) {
        v.copy(p).project(camera);
        if (Math.abs(v.x) > 0.98 || v.y > top || v.y < bot) { ok = false; break; }
      }
      if (ok) hi = d; else lo = d;
    }
    camera.position.copy(target).addScaledVector(dir, hi);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }

  function update(dt, time) {
    beltTex.offset.x -= (BELT.speed * dt) / 0.9;
    convTex.offset.x += (CONV.speed * dt) / 0.9;
    for (let i = 0; i < strips.length; i++) strips[i].rotation.z = Math.sin(time * 2.2 + i * 1.3) * 0.07;
  }

  return { renderer, scene, camera, resize, update };
}
