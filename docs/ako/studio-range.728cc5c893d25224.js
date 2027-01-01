import { actionOf } from '/docs/ako/actions.4e2439afa1e7c65c.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { clamp, ease } from '/docs/ako/geometry.56b6da59b7253094.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const up = V(0, 1, 0),
  xAxis = V(1),
  tau = Math.PI * 2;
const yaw = (a) => new T.Quaternion().setFromAxisAngle(up, a);
const live = (fx, name) =>
  fx.modelPools.get(name)?.find((entry) => entry.container.visible)?.container;
const fade = (f, start, peak, fall, end) =>
  ease((f - start) / (peak - start)) * (1 - ease((f - fall) / (end - fall)));

// All streams begin at the contact point or the actual animated model. The
// forked end dissipates first as the material is drawn back into the core.
function intake(kit, fx, center, offset, width, alpha, phase, roll) {
  if (alpha < 0.012 || offset.lengthSq() < 0.003) return;
  const end = offset.clone().add(center);
  kit.strand('feeder', center, end, width, width * 0.52, alpha, phase, roll);
  for (let i = 0; i < 7; i++) {
    const t = 1 - ((phase + i * 0.381966) % 1),
      edge = Math.sin(Math.PI * t);
    const bead = offset.clone().multiplyScalar(t * 1.2);
    bead.y += width * edge * Math.sin(i * 2.4 + phase);
    bead.x += width * 0.51 * edge * Math.cos(i * 4.1 + roll);
    bead.z += width * 0.67 * edge * Math.sin(i * 4.1 + roll);
    fx.particles.spray.emit(
      center,
      bead.x,
      bead.y,
      bead.z,
      (0.013 + 0.045 * edge) * (1 + 0.38 * width),
      alpha * edge,
      0.22 + 0.67 * t
    );
  }
}

function step(kit, fx, event) {
  const age = clamp(event.age),
    root = event.center;
  const lift = 0.22 + 0.78 * ease(age / 0.57),
    alpha = 1 - ease((age - 0.51) / 0.49);
  for (let i = 0; i < 6; i++) {
    const a = event.yaw + (i * tau) / 6 + 0.19,
      reach = lift * (i % 2 ? 1.13 : 1.48);
    const tip = V(
      Math.sin(a) * reach,
      (i % 2 ? 0.96 : 0.51) * lift - 0.48 * age * age,
      Math.cos(a) * reach
    );
    const foot = root.clone().addScaledVector(tip, 0.58 * ease((age - 0.32) / 0.68));
    kit.strand('feeder', foot, root.clone().add(tip), lift * 0.4, lift * 0.18, alpha, age, i * 1.6);
    for (let j = 0; j < 10; j++) {
      const spray = tip.clone().multiplyScalar(0.29 + 0.122 * j);
      spray.y += lift * 0.4 * Math.sin(2.4 * j + i);
      spray.x += lift * 0.15 * Math.cos(4.1 * j);
      fx.particles.spray.emit(
        root,
        spray.x,
        spray.y,
        spray.z,
        0.029 + 0.026 * (j % 3),
        alpha,
        0.72
      );
    }
  }
}

function pressure(kit, fx, s) {
  const beam = live(fx, 'BloodBeam');
  if (!beam || !s.form?.active || beam.scale.x < 0.05) return;
  const length = beam.scale.x,
    age = s.f - s.p.attacks[0].frame;
  const radius = beam.scale.y * 0.08 * (0.23 + 0.77 * ease(length / (beam.scale.y * 1.12)));
  const alpha = 1 - 0.46 * ease((s.f - 34) / 7);
  // Move the specular streaks down the existing shaft without extending
  // either endpoint, even on the first partial frame of the jet.
  const point = (t, a, k) =>
    V(length * t, Math.cos(a) * k, Math.sin(a) * k)
      .applyQuaternion(beam.quaternion)
      .add(beam.position);
  for (let i = 0; i < 4; i++) {
    const start = ((i * 0.25 + age * 0.12) % 1) * 1.33 - 0.33;
    const a = i * 2.4 + age * 0.12,
      span = Math.min(0.33, 1 - start);
    const points = [];
    for (let j = 0; j < 6; j++) {
      const t = Math.max(0, start) + (j * (Math.min(1, start + span) - Math.max(0, start))) / 5;
      points.push(point(t, a + t * 1.22, radius * (0.31 + 0.99 * t)));
    }
    if (points[0].distanceToSquared(points[5]) < 0.0001) continue;
    kit.band(
      points,
      0.04 + 0.18 * radius,
      i % 2 ? 0xffd5ae : 0xeb1e36,
      0.84 * alpha,
      age * 0.08 + i
    );
  }
  for (let j = 0; j < 42; j++) {
    const t = (j * 0.381966 + age * 0.167) % 1,
      a = j * 2.4 + 0.28 * age;
    const p = point(t, a, radius * (0.39 + t * (1.1 + 0.81 * (j % 4))));
    fx.particles.spray.emit(
      p,
      0,
      0,
      0,
      (0.023 + 0.008 * (j % 4)) * (0.67 + t),
      alpha,
      0.34 + 0.63 * t
    );
  }
}

function gatherHeart(kit, fx, s) {
  const f = s.f,
    center = fx.blade.heartPoint;
  if (!center || f < 19 || f >= s.p.attacks[0].frame) return;
  // The two wide streams meet between the palms. The last frame holds
  // short roots at the heart instead of flashing out before compression.
  const reach = (0.15 + 0.85 * ease((f - 18) / 4)) * (1 - 0.89 * ease((f - 25) / 5));
  const phase = (f - 18) / 12,
    alpha = fade(f, 18, 21, 28, 30);
  for (const side of [-1, 1]) {
    const lateral = fx.cameraRight.clone().setY(0).normalize().multiplyScalar(side);
    const offset = lateral.clone().multiplyScalar(1.68 * reach);
    offset.y = (0.22 + 0.19 * Math.sin(phase * 4.4 + side)) * reach;
    intake(kit, fx, center, offset, reach * 0.77, alpha, phase * 1.7, side * 0.35);
    const lower = offset.clone().multiplyScalar(0.76);
    lower.y = -0.37 * reach;
    intake(kit, fx, center, lower, 0.27 * reach, alpha * 0.84, phase * 2.13, side * 2);
  }
}

function heartDrips(kit, fx, s) {
  const heart = live(fx, 'BloodHeart');
  if (!heart || s.done || s.cut !== s.p.sections.length - 1) return;
  const t = s.phaseFrame - s.p.cuts.at(-1);
  const end = s.p.end - s.p.cuts.at(-1);
  const alpha = fade(t, 0, 5, end - 5, end);
  const root = heart.localToWorld(V(0, -0.407, 0)),
    h = root.y - 0.025;
  if (h <= 0 || alpha < 0.01) return;
  for (let i = 0; i < 3; i++) {
    const age = t - 3 - i * 8;
    if (age < 0 || age >= 18) continue;
    const u = clamp(age / 12),
      d = 0.018 + 0.01 * (2 - i);
    const at = root.clone().addScaledVector(up, -h * u * u);
    if (u < 1) {
      const tail = at.clone().addScaledVector(up, Math.min(h * u * u, d * (1 + 4.5 * u)));
      fx.particles.spray.emit(at, 0, 0, 0, d * 1.92, alpha, 0.55);
      if (u > 0.13) kit.strand('tail', tail, at, d, d, alpha, u, i);
    } else {
      const a = (age - 12) / 6;
      fx.particles.put(
        'ring',
        at,
        new T.Quaternion().setFromAxisAngle(xAxis, -Math.PI / 2),
        0.09 + 0.27 * a,
        0.09 + 0.27 * a,
        0.017,
        0x8a071b,
        alpha * (1 - a),
        t * 0.4
      );
      for (let j = 0; j < 6; j++) {
        fx.particles.spray.emit(
          at,
          Math.sin(j) * 0.19 * a,
          0.08 * Math.sin(Math.PI * a),
          Math.cos(j) * 0.19 * a,
          0.038,
          alpha * (1 - a),
          0.55
        );
      }
    }
  }
}

function pitchCharge(kit, fx, s) {
  const { attack, start, hand } = s.ranged,
    age = s.f - start;
  if (age < 5 || s.f >= attack.frame) return;
  const center = live(fx, 'BloodOrbThrown')?.position;
  if (!center) return;
  const t = age / (attack.frame - start),
    sign = hand === 'left' ? -1 : 1;
  const power = fade(t, 0.1, 0.29, 0.74, 1),
    radius = 0.22 + 1.24 * power;
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5 + 0.52 * sign + t * 0.66;
    const r = radius * (0.85 + 0.15 * Math.cos(3.6 * i));
    const offset = fx.cameraRight.clone().multiplyScalar(r * Math.cos(a) * sign);
    offset.y = r * 0.8 * Math.sin(a);
    offset.z += Math.sin(i * 1.5) * 0.36 * power;
    intake(
      kit,
      fx,
      center,
      offset,
      (0.24 + 0.075 * (i % 3)) * power,
      0.93 * power,
      t * 3 + i * 0.71,
      (i % 2 ? 0.35 : -0.52) + sign * t
    );
  }
}

function pitchRecovery(kit, fx, s) {
  const { f, actor, p, mode, phaseFrame } = s;
  const t = f - p.attacks[mode.n - 1].cancel;
  if (t < 5 || s.done) return;
  const actorPoint = V(actor.x, actor.y, actor.z);
  const heat = fade(t, 4, 12, 26, 44);
  if (heat > 0.01) {
    const head =
      fx.view.akoRig?.root.getObjectByName('mixamorigHead') ??
      fx.view.akoRig?.root.getObjectByName('mixamorig:Head');
    const mouth = head?.getWorldPosition(V()) ?? actorPoint.clone().addScaledVector(up, 1.36);
    mouth.y -= 0.04;
    for (let j = 0; j < 5; j++) {
      const k = (t * 0.046 + j * 0.382) % 1;
      const point =
        j < 2
          ? mouth
              .clone()
              .addScaledVector(fx.cameraRight, -(0.09 + k * 0.35))
              .addScaledVector(up, 0.34 * k)
          : actorPoint
              .clone()
              .addScaledVector(fx.cameraRight, j % 2 ? 0.38 : -0.36)
              .addScaledVector(up, 0.23 + 1.39 * k);
      const size = j < 2 ? 0.22 + 0.33 * k : 0.33;
      fx.particles.put(
        'mist',
        point,
        yaw(j + t * 0.036),
        size,
        size * (j < 2 ? 0.86 : 2.45),
        size,
        0xa86567,
        heat * Math.sin(k * Math.PI) * (j < 2 ? 0.44 : 0.3),
        j + 0.32 * t
      );
    }
  }
  const start = p.cuts.at(-1),
    age = phaseFrame - start;
  if (age < 0) return;
  // Thin transparent film, two opposing highlights. The opaque satellites
  // stay separate so a cough bubble cannot be confused with a fifth shot.
  for (let j = 0; j < 7; j++) {
    const u = (age - j * 1.65) / 16;
    if (u <= 0 || u >= 1) continue;
    const a = fade(u, 0, 0.24, 0.72, 1) * (1 - ease((phaseFrame - p.end + 4) / 4));
    const sign = j % 2 ? 1 : -1;
    const center = actorPoint
      .clone()
      .addScaledVector(
        fx.cameraRight,
        sign * (0.57 + 0.41 * (j % 3) + 0.23 * u + 0.09 * Math.sin(tau * u + j))
      );
    center.y += 0.42 + 0.31 * (j % 4) + 1.04 * u;
    const d = (0.118 + 0.074 * (j % 3)) * (0.54 + 0.46 * ease(u / 0.31));
    const q = fx.view.camera.quaternion;
    fx.particles.put('bubble', center, q, d, d, d, 0xcb0b32, a * 0.16, t * 0.16 + j);
    fx.particles.put('ring', center, q, d, d, 0.021, 0xcc0a2e, a * 0.83, t * 0.08 + j);
    if (d > 0.13) {
      const gleam = [];
      for (let i = 0; i < 5; i++) {
        const angle = 1.68 + i * 0.24;
        gleam.push(
          center
            .clone()
            .addScaledVector(fx.cameraRight, Math.cos(angle) * d * 0.38)
            .addScaledVector(fx.cameraUp, Math.sin(angle) * d * 0.38)
        );
      }
      kit.band(gleam, 0.019, 0xffedd6, a, u);
    }
  }
}

function bomb(kit, fx, s) {
  const { bomb, f, p, form } = s,
    [contact, burst] = p.attacks[0].ticks;
  if (bomb && bomb.flight <= 0 && f >= 3) {
    const center = live(fx, 'BloodOrbBomb')?.position;
    if (!center) return;
    const radius = bomb.radius;
    // Draw the intake from below the rotating surface, not through it.
    for (let j = 0; j < 7; j++) {
      const a = (j * tau) / 7 + f * 0.041,
        u = (f * 0.049 + j * 0.382) % 1;
      const strength = fade(f, 2, 11, 42, 56) * fade(u, 0, 0.16, 0.68, 1);
      const side = V(Math.sin(a), 0, Math.cos(a));
      const root = center
        .clone()
        .addScaledVector(side, radius * 0.81)
        .addScaledVector(up, -radius * 0.5);
      const outer = side.clone().multiplyScalar((0.86 - 0.66 * u) * radius);
      outer.y = -radius * (1.13 - 0.82 * u);
      outer.addScaledVector(V(Math.cos(a), 0, -Math.sin(a)), -radius * (0.55 - 0.23 * u));
      intake(kit, fx, root, outer, radius * 0.19 * strength, strength, u * 1.42, j * 0.7);
    }
  }
  // The central impact and shrinking sphere own 66–69F. The entire rim,
  // including its spray, opens with the second tick (also after a swap).
  if (!form || f < burst || f >= burst + 8) return;
  const phase = clamp((f - burst) / (burst - contact)),
    fall = ease((f - burst - 3) / 5);
  // Leave a gap to the caster on short rotations. This is the low skirt
  // only; the orb and delayed blast retain their full authored dimensions.
  const separation = Math.hypot(s.actor.x - form.center.x, s.actor.z - form.center.z);
  const clear = ease((separation - 2.15) / 2.4);
  const diameter = Math.min(
    5.2 + 1.52 * ease(phase) + 0.65 * fall,
    Math.max(3.64, 2 * separation - 1.16)
  );
  const h = (1.12 + 0.76 * ease(phase)) * (1 - 0.72 * fall) * (0.48 + 0.52 * clear);
  const root = V(form.center.x, (form.center.y ?? 0) + 0.018, form.center.z);
  kit.put(
    'crown',
    root.clone().addScaledVector(up, h * 0.49),
    yaw(s.actor.yaw + 0.18 * phase),
    diameter,
    h,
    diameter,
    0.99 * (1 - fall),
    phase
  );
  for (let j = 0; j < 46; j++) {
    const a = 2.4 * j,
      r = diameter * (0.39 + 0.127 * phase + 0.041 * Math.sin(j * 3.1));
    const y = h * (0.57 + 0.34 * Math.cos(j * 0.74) + 0.48 * Math.sin(Math.PI * phase));
    fx.particles.spray.emit(
      root,
      r * Math.cos(a),
      y,
      r * Math.sin(a),
      0.041 + 0.015 * (j % 4),
      0.92 * (1 - fall),
      0.1 + 0.2 * (j % 5)
    );
  }
}

export function paintRange(kit, fx, s, impacts, frameAt) {
  for (const event of impacts) {
    if (actionOf(event.sourcePage) === 'intro' && event.kind === 'splash') step(kit, fx, event);
  }
  switch (s.p.actionId) {
    case 'resonance':
      pressure(kit, fx, s);
      break;
    case 'stance':
      gatherHeart(kit, fx, s);
      break;
    case 'ranged.12':
      heartDrips(kit, fx, s);
      break;
    case 'ranged.34':
      s.ranged ? pitchCharge(kit, fx, s) : pitchRecovery(kit, fx, s);
      break;
    case 'ranged.5':
      bomb(kit, fx, s);
      break;
  }
}
