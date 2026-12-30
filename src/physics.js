import RAPIER from '@dimforge/rapier3d-compat';
import { BELT, SLIDE, CONV } from './layout.js';

export async function createPhysics({ onImpact }) {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -15, z: 0 });
  const MIN = RAPIER.CoefficientCombineRule.Min;

  const quatFromEuler = (x, z) => {
    // rotation about X or about Z only (all this scene needs)
    const a = x || z, s = Math.sin(a / 2), c = Math.cos(a / 2);
    return x ? { x: s, y: 0, z: 0, w: c } : { x: 0, y: 0, z: s, w: c };
  };

  function addStatic(half, pos, { friction = 0, rotX = 0, rotZ = 0, vel = null, restitution = 0.1 } = {}) {
    const desc = vel ? RAPIER.RigidBodyDesc.kinematicVelocityBased() : RAPIER.RigidBodyDesc.fixed();
    desc.setTranslation(...pos);
    if (rotX || rotZ) desc.setRotation(quatFromEuler(rotX, rotZ));
    const body = world.createRigidBody(desc);
    const col = RAPIER.ColliderDesc.cuboid(...half).setFriction(friction).setRestitution(restitution);
    if (!vel) col.setFrictionCombineRule(MIN);
    world.createCollider(col, body);
    if (vel) {
      // Conveyors carry a surface velocity but are pinned back in place after
      // every step, so friction drags the bags along realistically.
      body.setLinvel({ x: vel[0], y: vel[1], z: vel[2] }, true);
      movers.push({ body, home: { x: pos[0], y: pos[1], z: pos[2] } });
    }
    return body;
  }
  const movers = [];

  // floor (safety net)
  addStatic([40, 0.5, 40], [0, -0.5, 0], { friction: 0.5 });

  // carousel belt + invisible guides
  addStatic([BELT.halfL, 0.25, BELT.halfW], [0, BELT.y - 0.25, 0], { friction: 1.0, vel: [BELT.speed, 0, 0], restitution: 0.05 });
  addStatic([BELT.halfL, 1.6, 0.1], [0, BELT.y + 1.6, BELT.halfW + 0.12]);
  const leftLen = (BELT.halfL + SLIDE.x0) / 2;
  addStatic([leftLen, 1.6, 0.1], [-BELT.halfL + leftLen, BELT.y + 1.6, -BELT.halfW - 0.12]);
  const rightLen = (BELT.halfL - SLIDE.x1) / 2;
  addStatic([rightLen, 1.6, 0.1], [BELT.halfL - rightLen, BELT.y + 1.6, -BELT.halfW - 0.12]);

  // slide
  const TH = 0.3;
  const sn = [0, Math.cos(SLIDE.angle), Math.sin(SLIDE.angle)];
  addStatic([SLIDE.halfW, TH, SLIDE.len / 2], [SLIDE.xc, SLIDE.yc - TH * sn[1], SLIDE.zc - TH * sn[2]], { friction: 0.14, rotX: SLIDE.angle, restitution: 0.15 });
  const slideDir = { x: 0, y: -Math.sin(SLIDE.angle), z: Math.cos(SLIDE.angle) };
  addStatic([0.1, 2.2, SLIDE.lenZ / 2 + 0.2], [SLIDE.x0 - 0.1, 3.3, SLIDE.zc], { restitution: 0.25 }); // end wall
  const innerZ0 = CONV.zc + CONV.halfW + 0.1;
  addStatic([0.1, 1.8, (SLIDE.zBot - innerZ0) / 2], [SLIDE.x1 + 0.1, 2.9, (SLIDE.zBot + innerZ0) / 2]);
  addStatic([SLIDE.halfW + 0.2, 1.8, 0.1], [SLIDE.xc, 4.6, SLIDE.zTop - 0.1]); // back

  // feeder conveyor
  const cn = [-Math.sin(CONV.angle), Math.cos(CONV.angle), 0];
  addStatic([CONV.len / 2, 0.1, CONV.halfW], [CONV.xc - 0.1 * cn[0], CONV.yc - 0.1 * cn[1], CONV.zc], {
    friction: 1.0, rotZ: CONV.angle, restitution: 0.05,
    vel: [-Math.cos(CONV.angle) * CONV.speed, -Math.sin(CONV.angle) * CONV.speed, 0],
  });
  for (const s of [-1, 1]) {
    addStatic([CONV.len / 2, 0.5, 0.08], [CONV.xc + 0.5 * cn[0], CONV.yc + 0.5 * cn[1], CONV.zc + s * (CONV.halfW + 0.08)], { rotZ: CONV.angle });
  }

  const bags = new Set();

  function addBag(size, pos, yaw) {
    const [w, h, d] = size;
    const rb = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(...pos)
        .setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) })
        .setLinearDamping(0.05)
        .setAngularDamping(0.6)
    );
    const r = Math.min(0.05, h * 0.2);
    world.createCollider(
      RAPIER.ColliderDesc.roundCuboid(w / 2 - r, h / 2 - r, d / 2 - r, r).setDensity(14).setFriction(0.45).setRestitution(0.12),
      rb
    );
    const bag = { rb, position: { ...rb.translation() }, quaternion: { ...rb.rotation() }, prev: { x: 0, y: 0, z: 0 }, slideTime: 0, quiet: 0 };
    bags.add(bag);
    return bag;
  }

  function removeBag(bag) {
    if (!bags.delete(bag)) return;
    world.removeRigidBody(bag.rb);
  }

  const onSlide = (p) =>
    p.x > SLIDE.x0 - 0.2 && p.x < SLIDE.x1 + 0.2 && p.z > SLIDE.zTop && p.z < SLIDE.zBot + 0.3 && p.y - SLIDE.yAt(p.z) < 1.0;

  function step(dt) {
    for (const b of bags) {
      if (!onSlide(b.position)) continue;
      // keep bags moving down the chute: no stalls, no rocket launches
      b.slideTime += dt;
      const v = b.rb.linvel();
      const along = v.x * slideDir.x + v.y * slideDir.y + v.z * slideDir.z;
      let dv = 0;
      if (along > 3.6) dv = -(along - 3.6) * Math.min(1, 6 * dt);
      else if (along < 1.2) dv = (b.slideTime > 5 ? 14 : 4) * dt;
      if (dv) b.rb.setLinvel({ x: v.x + slideDir.x * dv, y: v.y + slideDir.y * dv, z: v.z + slideDir.z * dv }, true);
    }
    world.timestep = dt;
    world.step();
    for (const m of movers) m.body.setTranslation(m.home, false);
    for (const b of bags) {
      const p = b.rb.translation(), q = b.rb.rotation(), v = b.rb.linvel();
      b.position.x = p.x; b.position.y = p.y; b.position.z = p.z;
      b.quaternion.x = q.x; b.quaternion.y = q.y; b.quaternion.z = q.z; b.quaternion.w = q.w;
      // a sudden change in velocity means the bag just hit something
      const jolt = Math.hypot(v.x - b.prev.x, v.y - b.prev.y - -15 * dt, v.z - b.prev.z);
      b.quiet -= dt;
      if (jolt > 1.1 && b.quiet <= 0) {
        b.quiet = 0.12;
        onImpact?.(jolt, p.x, onSlide(p) ? 'metal' : 'belt');
      }
      b.prev.x = v.x; b.prev.y = v.y; b.prev.z = v.z;
    }
  }

  return { addBag, removeBag, step, bags };
}
