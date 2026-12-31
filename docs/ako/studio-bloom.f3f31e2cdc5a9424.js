import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { blossom as fitBud } from '/docs/ako/special-rig.2f6b74e1148cce30.js';
import { clamp, ease } from '/docs/ako/geometry.eb39cfdfd1283f05.js';

const TAU = 2 * Math.PI;
const up = new T.Vector3(0, 1, 0);
const spin = (a) => new T.Quaternion().setFromAxisAngle(up, a);
const ramp = (f, a, b) => ease((f - a) / (b - a));
const fade = (f, a, b, c, d) => ramp(f, a, b) * (1 - ramp(f, c, d));
const scatter = (i) => 0.5 + 0.5 * Math.sin(i * 19.726 + 1.347);
const offset = (p, r, a, y) => new T.Vector3(p.x + r * Math.sin(a), y, p.z + r * Math.cos(a));

// Replacement for the thin decorative lines in the perspective view only.
// Keep the diagram points, the dome, the damage cylinder and swap slot 8.
function quietPaths(fx, count) {
  const paths = fx.view.attackEffects.paths;
  for (let i = 0; i < count; i++) if (paths[i].visible) fx.mute(paths[i]);
}

function pool(fx, point, diameter, alpha, phase, yaw) {
  if (alpha < 0.01 || diameter < 0.02) return;
  const center = point.clone().setY(0.022);
  fx.sprite('BloodPool', center, diameter, diameter, phase, alpha, { floor: true, yaw });
  for (let i = 0; i < 3; i++) {
    const a = i * 2.23 + yaw;
    const p = offset(center, diameter * 0.135, a, 0.026 + i * 0.002);
    fx.particles.put(
      'crash',
      p,
      spin(a + 0.62),
      diameter * 0.57,
      0.043,
      diameter * (0.24 + 0.13 * scatter(i)),
      0x9d0623,
      0.61 * alpha,
      phase * 3 + i
    );
  }
}

// RightSupport sits in the tray, in the same local basis as the three wicks.
// Project the lip away from the actor, so the spill rotates with the grip.
// The bottom trails the turning hand and stays on the floor once it lands.
function spill(kit, fx, actor, f, candle, handAt) {
  const base = candle.sockets.get('socketrightsupport');
  if (!base) return;
  const lip = base.localToWorld(new T.Vector3(0.081, 0.018, 0));
  const out = lip.clone().sub(actor).setY(0).normalize();
  const side = new T.Vector3().crossVectors(up, out);
  const strength = fade(f, 69, 77, 101, 110),
    t = clamp((f - 70) / 40);
  const fall = 0.045 + 0.955 * ramp(f, 70, 79);
  const gap = Math.max(0.035, (lip.y - 0.027) * fall);
  const lag = Math.sin(t * Math.PI);
  // A drop reaches the floor nine frames after leaving the rim. Sample
  // the emitting pose, including when seeking directly into a cycle.
  const previous = handAt(Math.max(70, f - 9));
  const down = previous.sub(handAt(f)).setY(0).clampLength(0, 1.5);
  const foot = lip
    .clone()
    .addScaledVector(up, -gap)
    .addScaledVector(down, fall)
    .addScaledVector(out, (0.12 + 0.22 * lag) * fall)
    .addScaledVector(side, -0.11 * lag * fall);
  const q = new T.Quaternion().setFromUnitVectors(up, lip.clone().sub(foot).normalize());
  q.multiply(spin(Math.atan2(out.x, out.z) + 0.08 * Math.sin(f * 0.67)));
  const w = (0.21 + 0.065 * Math.sin(t * 11)) * (0.55 + 0.45 * strength);
  kit.put(
    'cascade',
    lip.clone().lerp(foot, 0.5),
    q,
    w,
    lip.distanceTo(foot),
    w * 0.79,
    strength,
    t
  );
  for (let i = -1; i <= 1; i++) {
    const arc = [];
    for (let j = 0; j <= 5; j++) {
      const u = j / 5;
      const p = lip
        .clone()
        .lerp(foot, u * u)
        .addScaledVector(side, i * (0.064 + 0.12 * u) + 0.038 * Math.sin(u * 7 + i - f * 0.45) * u)
        .addScaledVector(out, 0.25 * u * (1 - u));
      arc.push(p);
    }
    kit.band(arc, i ? 0.034 : 0.072, i ? 0xca0928 : 0x8e0019, 0.82 * strength, t);
    for (let j = 0; j < 11; j++) {
      const u = (j * 0.095 + f * 0.079 + i * 0.23) % 1;
      const d = arc[Math.floor(u * 5)].clone().lerp(arc[Math.floor(u * 5) + 1], (u * 5) % 1);
      const r = 0.03 + 0.14 * u;
      fx.particles.spray.emit(
        d,
        r * Math.sin(j * 7),
        0,
        r * Math.cos(j * 13),
        0.014 + 0.043 * u,
        strength,
        scatter(j + i)
      );
    }
  }
  if (f >= 79) {
    for (let j = 0; j < 28; j++) {
      const u = (f * 0.111 + j * 0.387) % 1,
        a = j * 2.4;
      const r = (0.06 + 0.32 * scatter(j)) * u;
      fx.particles.spray.emit(
        foot,
        r * Math.sin(a),
        u * (1 - u) * (0.21 + 0.62 * scatter(j + 1)),
        r * Math.cos(a),
        0.018 + 0.04 * scatter(j + 2),
        strength * (1 - u),
        scatter(j)
      );
    }
  }
}

function liberation(kit, fx, s, frameAt) {
  const { actor, f } = s;
  if (f < 40 || f >= 150) return;
  quietPaths(fx, 6);
  const candle = fx.modelPools.get('Candelabrum')?.[0];
  const rig = fx.view.akoRig;
  const palm = rig?.grip(0) ?? offset(actor, 0, 0, 1);
  const origin = (s.cycleFrame ?? f) - f;
  const handAt = (at) => {
    if (at === f || !frameAt || !rig) return palm.clone();
    const pose = frameAt(origin + at);
    if (pose?.p?.actionId !== 'liberation') return palm.clone();
    return rig.sampleAuthored(s, [pose], (player) => player.hand(0, true))[0] ?? palm.clone();
  };
  if (candle?.container.visible && fx.props.wickGlow > 0) {
    const lag = handAt(Math.max(40, f - 2.5))
      .sub(palm)
      .clampLength(0, 0.19);
    const tilt = Math.atan2(-lag.dot(fx.cameraRight) * 0.74, 0.15);
    // A point of light around each flame grows before the turn.
    for (const [i, key] of ['socketwickl', 'socketwickc', 'socketwickr'].entries()) {
      const node = candle.sockets.get(key);
      if (!node) continue;
      const p = node.getWorldPosition(new T.Vector3());
      const flame = fx.sprite('CandleFlame', p, 0.12, 0.155, (f % 12) / 12, 0.83 * fx.props.wickGlow);
      if (flame) {
        flame.rotateZ(tilt);
        // Lean the flame about the wick, not about the middle of the card.
        flame.position
          .addScaledVector(fx.cameraRight, -0.059 * Math.sin(tilt))
          .addScaledVector(fx.cameraUp, 0.059 * (Math.cos(tilt) - 1));
      }
      if (f >= 80) continue;
      const intensity = fade(f, 40, 49, 68, 80) * fx.props.wickGlow;
      const width = 0.31 + 0.042 * Math.sin(f * 0.7 + i);
      fx.particles.put(
        'mist',
        p,
        spin(i),
        width,
        width * 1.14,
        width,
        0xe50b29,
        0.69 * intensity,
        i + f * 0.16
      );
      for (let j = 0; j < 8; j++) {
        const a = j * 2.4 + f * 0.13,
          u = (j * 0.22 + f * 0.036) % 1;
        fx.particles.spray.emit(
          p,
          0.11 * u * Math.sin(a),
          0.2 * u,
          0.11 * u * Math.cos(a),
          0.013 * scatter(j),
          intensity * (1 - u),
          0.9
        );
      }
    }
    if (f >= 70 && f < 110) spill(kit, fx, actor, f, candle, handAt);
  }
  if (f < 78) return;
  const spread = ramp(f, 78, 111);
  const floor = offset(actor, 0, 0, 0.024);
  const firstDrop = handAt(70).setY(0.024);
  // Anchor the pool to the first landing. Only its size changes as the
  // following stream sweeps past. The camera and torso turn independently.
  pool(fx, firstDrop, 0.5 + 3.98 * spread, fade(f, 78, 83, 139, 150), 0.19 + 0.36 * spread, 0);
  if (f < 110) return;
  // The camera cuts to the back. Put these branches in the far half-space
  // instead of crossing the face or leaving screen-space ribbons on the lens.
  const right = fx.cameraRight.clone().setY(0).normalize();
  const away = new T.Vector3().crossVectors(up, right);
  const age = (f - 110) / 40;
  for (let i = 0; i < 6; i++) {
    const sign = i % 2 ? 1 : -1,
      row = Math.floor(i / 2);
    const growth = ramp(f, 109 + 2 * row, 121 + 3 * row);
    const a = growth * (1 - ramp(f, 137 + row, 150));
    if (a < 0.01) continue;
    const path = [];
    for (let j = 0; j <= 8; j++) {
      const u = (j / 8) * growth;
      const split = u * (2.05 + 0.74 * scatter(i));
      const bend = Math.sin(u * 8 + age * 4.6 + i * 0.65);
      const point = floor
        .clone()
        .addScaledVector(right, sign * (0.13 + split + 0.23 * u * bend))
        .addScaledVector(away, 0.36 + u * (0.55 + 0.24 * Math.sin(i + u * 6)));
      point.y =
        0.17 + row * 0.53 + u * (0.76 + 0.85 * scatter(i + 1)) + 0.27 * bend * Math.sin(3.14 * u);
      path.push(point);
    }
    kit.band(path, 0.13 + 0.055 * scatter(i), i % 3 ? 0xa40122 : 0x780119, 0.89 * a, age);
    kit.strand(
      'feeder',
      path[4],
      path[8],
      0.46,
      0.22,
      0.78 * a,
      age,
      sign * (0.74 + 0.19 * Math.sin(f * 0.15))
    );
    fx.particles.put('mist', path[4], spin(i), 2.1, 1.26, 1.03, 0xb70424, 0.78 * a, i + age * 5);
    fx.particles.put('mist', path[7], spin(-i), 1.44, 0.89, 1.12, 0xdb0722, 0.66 * a, i + age * 4);
    for (let j = 0; j < 20; j++) {
      const u = (j * 0.177 + age * 0.74) % 1,
        p = path[Math.floor(u * 8)];
      fx.particles.spray.emit(
        p,
        0.33 * Math.sin(j * 4.8),
        0.52 * (scatter(j) - 0.4),
        0.25 * Math.cos(j),
        0.017 + 0.046 * scatter(i + j),
        a * (1 - u * u),
        scatter(j)
      );
    }
  }
}

// Use a real branch tip, including on direct seeks. Cache only immutable,
// local geometry coordinates; no frame can depend on the previous draw.
const shoots = new WeakMap();
function tip(mesh) {
  const geom = mesh.geometry;
  if (!shoots.has(geom)) {
    const pos = geom.attributes.position;
    let high = 0;
    for (let i = 1; i < pos.count; i++) if (pos.getY(i) > pos.getY(high)) high = i;
    shoots.set(geom, new T.Vector3().fromBufferAttribute(pos, high));
  }
  return mesh.localToWorld(shoots.get(geom).clone());
}
function petal(fx, p, angle, size, alpha, clock) {
  if (p.y < 0.025 || alpha < 0.01) return;
  const node = fx.particles.put(
    'petal',
    p,
    spin(angle),
    size * 0.77,
    size,
    size * 0.28,
    0xc60328,
    alpha,
    clock
  );
  if (node) {
    node.rotateX(0.39 + 0.82 * Math.sin(clock));
    node.rotateZ(clock);
  }
}

function thicket(kit, fx, { actor, p, f }) {
  if (f >= p.end) return;
  const hit = p.attacks[0].frame,
    age = f - hit;
  const reach = p.attacks[0].radius;
  quietPaths(fx, 6);
  // Beds occupy separate parts of the floor. Their radial placement and
  // heading stay planted when the camera moves to a swapped character.
  for (let i = 0; i < 7; i++) {
    const a = actor.yaw + (i * TAU) / 7 + 0.15 * scatter(i + 2);
    const dist = reach * (0.34 + 0.29 * scatter(i));
    const base = offset(actor, dist, a, 0.02);
    const y = 0.82 + 0.54 * scatter(i + 3);
    const sprout = ramp(f, 2 + i, 17 + i);
    const breakUp = ramp(age, 0, 5 + (i % 3));
    const veil = sprout * (1 - ramp(age, 1, 22));
    fx.particles.put(
      'mist',
      offset(base, 0, 0, 0.32),
      spin(a),
      2.91,
      0.95,
      2.63,
      0x9c1028,
      0.4 * veil,
      i + f * 0.101
    );
    if (sprout > 0 && breakUp < 1) {
      const h = y * sprout * (1 - 0.66 * breakUp);
      const shrub = kit.put(
        'briar',
        offset(base, 0, 0, 0.01 + h * 0.5),
        spin(a + 0.28 * Math.cos(i)),
        (1.67 + 0.62 * scatter(i + 4)) * (0.42 + 0.58 * sprout),
        h,
        0.91 * sprout,
        0.99 * (1 - breakUp),
        sprout
      );
      const blossom = ramp(f, 12 + i, 23 + i) * (1 - breakUp);
      if (shrub && blossom > 0.012) {
        const end = tip(shrub);
        const rose = fx.model('BloodRose', end, spin(a), 1.43 * blossom, blossom);
        fitBud(rose, end, blossom, 0.14 * Math.sin(a + sprout * 2), -0.22 * breakUp);
      }
    }
    if (age < 0) continue;
    const u = clamp(age / 16),
      rush = 1 - (1 - u) ** 2;
    if (u < 1) {
      const alpha = 1 - ramp(age, 7, 16);
      const start = offset(base, 0.22 * rush, a, y * (0.84 + 1.41 * rush) - 1.49 * u * u);
      const end = offset(
        base,
        (reach - dist) * 0.83 * rush + 0.07,
        a + 0.21,
        y * (1.1 + 1.58 * rush) - 1.33 * u * u
      );
      kit.strand('shard', start, end, 0.22 - 0.15 * u, 0.18 - 0.11 * u, alpha, u, i + u * 6);
      for (let j = 0; j < 13; j++) {
        const r = rush * (0.3 + 0.69 * scatter(j)) * (reach - dist);
        const b = a + 0.77 * Math.sin(j * 5);
        fx.particles.spray.emit(
          base,
          r * Math.sin(b),
          y * (0.48 + 0.56 * scatter(j + i)) + 2.12 * rush - 1.83 * u * u,
          r * Math.cos(b),
          0.025 + 0.051 * scatter(j * 2),
          alpha,
          scatter(j)
        );
      }
    }
    // Falling fragments form a light curtain behind the single hand rose.
    for (let j = 0; j < 3; j++) {
      const n = i * 3 + j,
        drift = clamp(age / (21 + 11 * scatter(n)));
      const r = j === 0 ? dist * (1 - 0.81 * drift) : dist + 0.84 * drift;
      const height =
        y * 0.84 +
        Math.sin(drift * Math.PI) * (0.73 + 1.51 * scatter(n + 4)) -
        0.76 * drift * drift;
      const pos = offset(actor, r, a + drift * (0.93 + 0.58 * j), height);
      petal(
        fx,
        pos,
        a + 6 * drift,
        0.12 + 0.16 * scatter(n),
        1 - ramp(drift, 0.52, 1),
        n + drift * 7.3
      );
    }
  }
}

function departure(kit, fx, { p, actor, f }) {
  if (f >= p.end) return;
  const attack = p.attacks[0],
    radius = attack.radius;
  const turn = fade(f, 30, 44, 57, 59);
  const pulse = Math.max(...attack.ticks.map((tick) => 1 - ramp(Math.abs(f - tick), 0, 3)));
  quietPaths(fx, 3);
  // The same positive Y rotation runs through the strike and the loose petals.
  const angle = fx.enhanced.departureAngle ?? actor.yaw;
  if (turn > 0) {
    for (let i = 0; i < 3; i++) {
      const path = [];
      for (let j = 0; j <= 10; j++) {
        const u = j / 10;
        const r = radius * (0.52 + 0.35 * u + 0.07 * pulse);
        const lag = TAU * (ramp(f, 35, 59) - ramp(f - 4 * u, 35, 59));
        path.push(offset(actor, r, angle + (i * TAU) / 3 + u * 4.5 - lag, 0.14 + 1.76 * u));
      }
      kit.band(
        path,
        0.094 + 0.072 * pulse,
        i === 1 ? 0xe80c33 : 0x9e0621,
        turn * 0.84,
        (f - 30) / 34
      );
      fx.particles.put(
        'mist',
        path[6],
        spin(angle + (i * TAU) / 3),
        1.69,
        0.74,
        1.16,
        0xac0620,
        0.59 * turn,
        i + f * 0.17
      );
    }
  }
  const scatterAt = p.cuts[3];
  if (f < scatterAt) return;
  const t = clamp((f - scatterAt) / (p.end - scatterAt));
  const loosen = ramp(f, scatterAt - 1, scatterAt + 12);
  const strength = fade(f, scatterAt - 1, scatterAt + 3, p.end - 10, p.end);
  pool(
    fx,
    offset(actor, 0.13, actor.yaw, 0.02),
    2.24 * loosen,
    0.84 * strength,
    0.31 + 0.27 * t,
    actor.yaw
  );
  for (let i = 0; i < 23; i++) {
    const u = scatter(i);
    const a =
      actor.yaw + i * 2.39996 + TAU * ramp(scatterAt + 7 * u, 35, 59) + t * (0.86 + 1.38 * u);
    const r = radius * (0.32 + u * 0.49 + 0.12 * loosen);
    const y = 0.27 + 1.59 * scatter(i + 1) + 0.34 * Math.sin(t * 7 + i) - 2.28 * t * t;
    const p = offset(actor, r, a, y);
    petal(fx, p, a + 0.57 * i, 0.105 + 0.14 * scatter(i + 3), strength, i + t * 8);
    fx.particles.spray.emit(
      p,
      0.13 * Math.sin(i),
      0.09 * Math.sin(t * 4 + i),
      0.15 * Math.cos(i),
      0.037,
      strength,
      u
    );
  }
}

export function paintBloom(kit, fx, s, impacts, frameAt) {
  switch (s.p.actionId) {
    case 'liberation':
      liberation(kit, fx, s, frameAt);
      break;
    case 'enhanced.5':
      thicket(kit, fx, s);
      break;
    case 'outro':
      departure(kit, fx, s);
      break;
  }
}
