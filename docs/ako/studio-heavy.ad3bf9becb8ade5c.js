import { traitsOf } from '/docs/ako/actions.f64238fd4158a7df.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { clamp, ease, boulderFlightFrames, boulderLiftFrames } from '/docs/ako/geometry.d37008e9d44e9ef2.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const up = V(0, 1),
  xAxis = V(1),
  tau = 2 * Math.PI,
  pi = Math.PI;
const ruby = 0xb40428,
  flare = 0xf51f39,
  ice = 0xffede4;
const seed = (i) => 0.5 + 0.5 * Math.sin(49.715 * i + 0.041);
const from = (p) => V(p.x, p.y, p.z);
const at = (actor, x, y, z) => V(x, y, z).applyAxisAngle(up, actor.yaw).add(from(actor));
const atFrame = (s, frameAt, f) => frameAt?.((s.cycleFrame ?? s.f) - s.f + f);
const flow = (a, b, u) => a.clone().lerp(b, u);
const visible = (fx, name, i = 0) => {
  const part = fx.modelPools.get(name)?.[i];
  return part?.container.visible ? part : null;
};
const marker = (part, key) => part?.root.getObjectByName(key)?.getWorldPosition(V());
const haze = (fx, a, b, width, opacity, clock) => {
  const axis = b.clone().sub(a),
    length = axis.length();
  if (length < 0.02 || opacity < 0.01) return;
  fx.particles.put(
    'mist',
    flow(a, b, 0.5),
    new T.Quaternion().setFromUnitVectors(xAxis, axis.normalize()),
    length + width * 0.66,
    width,
    width,
    0xa80529,
    opacity,
    clock
  );
};
function glow(kit, line, width, opacity, clock) {
  kit.band(line, width, ruby, opacity, clock);
  kit.band(line, width * 0.27, ice, opacity * 0.87, clock);
}

// Crumbs and chips originate at the contact, then tumble and fall back to the floor.
// Sampling age directly keeps scrubbing independent of the playback direction.
function chips(kit, point, t, spread, height, clock, n = 4) {
  if (t < 0 || t >= 1) return;
  for (let i = 0; i < n; i++) {
    const life = clamp(t * (1 + 0.3 * seed(i))),
      alpha = 1 - ease((life - 0.56) / 0.44);
    if (alpha < 0.02) continue;
    const theta = i * 2.39996 + clock;
    const radius = spread * (0.11 + 0.89 * life) * (0.52 + 0.49 * seed(i + 1));
    const size = (0.22 + 0.26 * seed(i + 2)) * Math.min(1.3, spread);
    const center = V(
      point.x + Math.cos(theta) * radius,
      0.06 + height * (0.54 + 0.46 * seed(i + 6)) * 4 * life * (1 - life),
      point.z + Math.sin(theta) * radius
    );
    const q = new T.Quaternion().setFromEuler(
      new T.Euler(life * 5 + theta, theta + life * 3, life * 3.4)
    );
    kit.put('rubble', center, q, size, size * 0.79, size * 0.73, alpha, life);
  }
}

function feline(kit, fx, s, frameAt) {
  const { f, p } = s;
  const start = p.attacks[0].frame - 7,
    end = start + 9;
  const caster = f < start ? s.actor : (atFrame(s, frameAt, start)?.actor ?? s.actor);
  const build = ease((f - 5) / (start - 5)),
    swipe = clamp((f - start) / (end - start));
  const decay = 1 - ease((f - end) / (p.cuts[2] - end)),
    opacity = build * decay;
  if (opacity < 0.02) return;
  for (const side of [-1, 1]) {
    const index = side === 1 ? 0 : 1,
      paw = visible(fx, 'BloodClaws', index);
    const wrist = marker(paw, 'Claw_' + (index === 0 ? 'R' : 'L') + '_ATTACH');
    if (!wrist) continue;
    const shoulder = paw.mistArm?.shoulder ?? at(caster, side * 0.7, 2.54, 0.58);
    const elbow = paw.mistArm?.elbow ?? flow(shoulder, wrist, 0.55);
    haze(fx, at(caster, 0, 1.37, 0.39), shoulder, 1.48, 0.68 * opacity, f * 0.12);
    haze(fx, shoulder, elbow, 1.22, 0.82 * opacity, f * 0.15 + 1);
    haze(fx, elbow, wrist, 0.99, 0.91 * opacity, f * 0.13 + side);
    kit.strand('feeder', shoulder, elbow, 0.54, 0.39, 0.51 * opacity, swipe, side * 0.7);
    kit.strand('feeder', wrist, elbow, 0.39, 0.32, 0.59 * opacity, swipe, side * 1.5);
    const shoulderEdge = shoulder.clone().addScaledVector(up, 0.36);
    kit.band(
      [at(caster, 0, 2.44, 0.5), shoulderEdge, elbow.clone().addScaledVector(up, 0.28), wrist],
      0.104,
      flare,
      0.84 * opacity,
      swipe
    );
    // Use the same six front edges as the scratch visualization. The shortest
    // highlights travel with the tips, leaving the older part of each arc red.
    for (let j = 0; j < 3; j++) {
      const pts = fx.enhanced.clawLines?.[index * 3 + j];
      if (!pts?.length) continue;
      const tail = pts.slice(
        Math.max(0, Math.floor(pts.length * (0.33 * swipe + 0.43 * (1 - decay))))
      );
      if (tail.length > 1) glow(kit, tail, j === 1 ? 0.138 : 0.105, decay, swipe);
      const head = pts.at(-1);
      for (let d = 0; d < 6; d++) {
        const i = d + j * 6 + index * 18,
          u = (f * 0.112 + seed(i)) % 1;
        fx.particles.spray.emit(
          head,
          (seed(i + 2) - 0.5) * 0.56 * u,
          0.52 * u * (1 - u),
          0.44 * (seed(i + 1) - 0.5) * u,
          0.029 + 0.049 * seed(i),
          decay * (1 - u),
          seed(i + 7)
        );
      }
    }
  }
}

function throwRock(kit, fx, s, frameAt) {
  const { f, p } = s,
    hit = p.attacks[1].frame,
    smash = p.attacks[1].ticks[1];
  const release = hit - boulderFlightFrames,
    lift = release - boulderLiftFrames;
  if (f < lift || f >= smash + 9) return;
  const impact = atFrame(s, frameAt, hit)?.boulder;
  if (!impact) return;
  if (f < release + 3) {
    const floor = atFrame(s, frameAt, lift)?.boulder;
    if (floor) chips(kit, floor, (f - lift) / (release + 3 - lift), 1.56, 0.87, 0.41);
  }
  if (f >= hit) {
    chips(kit, impact, (f - hit) / 10, 1.82, 1.23, 1.24);
    chips(kit, impact, (f - smash) / 9, 2.4, 1.47, 2.07, 5);
  }
  if (f <= lift + 1 || f >= hit + 5) return;
  // The path is sampled from the real throw, including its slow lift and
  // rounded top. Once released the tether's residue trails the rock freely.
  const a = Math.max(lift, f - 12),
    b = Math.min(f, hit),
    fade = 1 - ease((f - hit) / 5);
  const path = [];
  for (let frame = a; frame <= b; frame += 2) {
    const current = atFrame(s, frameAt, frame)?.boulder;
    if (current) path.push(from(current));
  }
  const head = s.boulder ?? impact;
  if (path.length < 1) return;
  if (path.at(-1).distanceTo(from(head)) > 0.001) path.push(from(head));
  if (path.length < 2) return;
  const build = ease((f - lift - 1) / 6),
    strength = build * fade,
    phase = clamp((f - lift) / (hit - lift));
  const lateral = V(Math.cos(head.yaw), 0, -Math.sin(head.yaw));
  for (let j = 0; j < 3; j++) {
    const strand = path.map((point, i) => {
      const t = i / (path.length - 1),
        angle = (j * tau) / 3 + 0.4 * phase + 0.73 * t;
      const radius = (0.44 + 0.33 * t) * build;
      return point
        .clone()
        .addScaledVector(up, Math.cos(angle) * radius)
        .addScaledVector(lateral, Math.sin(angle) * radius);
    });
    glow(kit, strand, j === 0 ? 0.195 : 0.118, strength * (j === 0 ? 0.97 : 0.73), phase);
    if (j === 0)
      kit.band(
        strand.map((pt) => pt.clone().addScaledVector(up, 0.12)),
        0.081,
        ice,
        0.95 * strength,
        phase
      );
    for (let i = 0; i < strand.length; i++) {
      const u = i / (strand.length - 1),
        t = seed(j * 14 + i + f);
      fx.particles.spray.emit(
        strand[i],
        (t - 0.5) * 0.48,
        (seed(i + f) - 0.47) * 0.66,
        0.38 * (seed(i + 3) - 0.5),
        0.029 + 0.049 * t,
        strength * (0.33 + 0.66 * u),
        seed(i * 2)
      );
    }
  }
  if (f >= release && f < hit + 2) {
    const point = from(head),
      tail = path[Math.floor((path.length - 1) * 0.55)];
    if (point.distanceTo(tail) > 0.1) {
      const loose = ease((f - release + 1) / 4) * (1 - ease((f - hit + 2) / 4));
      kit.strand('feeder', point, tail, 0.65, 0.58, 0.87 * loose, phase, head.roll);
      haze(fx, tail, point, 1.12, 0.29 * loose, f * 0.15);
    }
  }
}

function screw(kit, fx, s) {
  const { f, p } = s,
    attack = p.attacks[0],
    launch = attack.frame;
  const drill = visible(fx, 'BloodDrill');
  const tip = marker(drill, 'BloodDrill_TIP'),
    base = marker(drill, 'BloodDrill_LAUNCH');
  if (!tip || !base) return;
  const growth = ease((f - 9) / (launch - 9)),
    decay = 1 - ease((f - attack.cancel) / 10);
  if (growth * decay < 0.01) return;
  const axis = tip.clone().sub(base).normalize();
  const right = up.clone().cross(axis).normalize(),
    normal = axis.clone().cross(right);
  const radial = (center, angle, r) =>
    center
      .clone()
      .addScaledVector(right, Math.cos(angle) * r)
      .addScaledVector(normal, Math.sin(angle) * r);
  const rear = base.clone().addScaledVector(axis, -1.16 * growth);
  const jet = ease((f - launch + 2) / 6);
  const beat = Math.max(...attack.ticks.map((t) => 1 - ease(Math.abs(t - f) / 1.46)));
  const strength = (0.3 + 0.7 * growth) * decay * (0.8 + 0.2 * beat);
  // Both coils share the authored rotation of DrillSpiral. Behind the cone
  // the inlet wisps are drawn inward before the jet streams out on release.
  for (let k = 0; k < 2; k++) {
    const line = [];
    for (let i = 0; i <= 32; i++) {
      const t = i / 32;
      const angle = k * pi + tau * 2.85 * t - (fx.enhanced.drillCoilPhase ?? f * 0.74);
      const point = radial(flow(rear, tip, t), angle, (1 - t) * 1.11 * growth);
      line.push(point);
      if (i % 2 === 0)
        fx.particles.spray.emit(
          point,
          0.05 * Math.cos(angle),
          0.06 * Math.sin(angle),
          0,
          0.036 + 0.039 * seed(i),
          strength,
          seed(i + f)
        );
    }
    glow(kit, line, 0.125 * growth, 0.92 * strength, f * 0.075);
    if (beat > 0.01) kit.band(line, 0.069, ice, 0.94 * beat * decay, f * 0.075);
  }
  for (let i = 0; i < 4; i++) {
    const angle = i * pi * 0.5 - f * 0.27,
      phase = (i * 0.27 + f * 0.055) % 1;
    const root = radial(rear, angle, 1.14 * growth);
    const inlet = radial(
      rear.clone().addScaledVector(axis, -0.49 - 1.11 * jet),
      angle + 0.41,
      (0.58 + 0.84 * growth) * (1.26 - 0.66 * jet)
    );
    const middle = radial(rear, angle + 0.38, 1.14 * growth);
    const finish = radial(base, angle - 0.98, 0.37 * growth);
    // Attenuate only the mist crossing the actor. Leave the outer spiral,
    // its rotation, and the authored attack envelope intact.
    const screen = flow(inlet, root, 0.5).project(fx.view.camera);
    const body = at(s.actor, 0, 1.2, 0).project(fx.view.camera);
    const gap = Math.hypot((screen.x - body.x) * fx.view.camera.aspect, screen.y - body.y);
    const clear = 0.19 + 0.81 * ease((gap - 0.13) / 0.4);
    haze(fx, inlet, root, 0.68 + 0.47 * growth, 0.59 * strength * clear, f * 0.17 + i);
    kit.band(
      [inlet, middle, root, finish],
      0.12 * growth,
      flare,
      0.84 * strength * (0.48 + 0.52 * clear),
      phase
    );
    if (i % 2 === 0)
      kit.strand('feeder', root, inlet, 0.34, 0.28, 0.63 * strength * clear, phase, angle);
  }
  if (f >= launch && f < launch + 6) chips(kit, tip, (f - launch) / 6, 0.92, 0.56, 1.83, 3);
}

function floorCut(kit, fx, s) {
  const { p, f, actor } = s,
    attack = p.attacks[1];
  const progress = clamp((f - p.cuts[2]) / (attack.frame - p.cuts[2]));
  const strength = 1 - ease((f - attack.cancel + 6) / 6);
  const center = at(actor, 0, 0.045, 4.5);
  const pulse = Math.pow(Math.sin(0.24 * f), 2);
  const pool = at(actor, 0, 0.047, 0.24);
  // Start the flame column at the pool; widening it toward the destination
  // makes the two upward strokes read as part of the same action.
  if (progress > 0.01) {
    const end = flow(pool, center, progress);
    const opacity = strength * ease(progress * 3.5);
    for (const side of [-1, 1]) {
      const sideway = V(side, 0, 0).applyAxisAngle(up, actor.yaw);
      const line = [0, 0.21, 0.45, 0.78, 1].map((u, j) =>
        flow(pool, end, u).addScaledVector(
          sideway,
          (0.19 + 0.28 * u + 0.07 * Math.sin(j * 3.54 + f * 0.23)) * progress
        )
      );
      kit.band(line, 0.17 + 0.05 * pulse, ruby, 0.9 * opacity, progress);
      const origin = at(actor, side * 0.43, 0.11, 0.16);
      const plume = at(actor, side * (0.67 + 0.09 * pulse), 1.8 + 0.22 * pulse, -0.15);
      haze(fx, origin, plume, 1.02, 0.61 * opacity, f * 0.18 + side);
      kit.band(
        [origin, at(actor, 0.81 * side, 0.76, 0.35), plume],
        0.078,
        flare,
        0.63 * opacity,
        progress
      );
    }
    kit.strand('feeder', pool, end, 0.13, 0.85, 0.82 * opacity, progress);
  }
  const tick = attack.ticks.findLast((t) => t <= f);
  if (tick == null) return;
  const age = f - tick,
    second = tick !== attack.ticks[0];
  if (age >= 10) return;
  for (const side of [-1, 1]) {
    const offset = (second ? 1 : -1) * side;
    const t = (age + 0.99 - 0.41 * offset) / 4;
    const amount = ease(t + 0.12),
      trail = ease((age - 3) / 7);
    const alpha = 1 - ease((age - 4) / 6);
    if (amount - trail < 0.015) continue;
    const path = fx.enhanced.floorStrokes[side === 1 ? 1 : 0].sample(actor, second, amount, trail);
    const line = Array.from({ length: 14 }, (_, i) => path(trail + ((amount - trail) * i) / 13));
    glow(kit, line, 0.32, 0.98 * alpha, t);
    const edge = line.map((v, i) => v.clone().addScaledVector(up, 0.17 * Math.sin((i * pi) / 13)));
    kit.band(edge, 0.088, flare, 0.84 * alpha, t);
    const root = path(0);
    const foot = flow(center, root, 0.55);
    kit.strand('feeder', foot, root, 0.3, 0.47, 0.91 * alpha, t, side);
    for (let j = 0; j < 2; j++) {
      const a = j * Math.PI + side * 0.46;
      const arc = Array.from({ length: 12 }, (_, i) => {
        const u = trail + ((amount - trail) * i) / 11;
        const theta = u * tau * 1.24 + a - f * 0.17;
        return path(u)
          .addScaledVector(up, 0.3 * Math.cos(theta))
          .addScaledVector(V(Math.sin(actor.yaw), 0, Math.cos(actor.yaw)), 0.53 * Math.sin(theta));
      });
      kit.band(arc, 0.097, ruby, 0.82 * alpha, t);
    }
    for (let j = 0; j < 24; j++) {
      const u = seed(j + side * 11),
        a = seed(j + 3) * tau;
      const drop = path(trail + (amount - trail) * u);
      const spread = 0.19 + 0.44 * seed(j + 9);
      fx.particles.spray.emit(
        drop,
        spread * Math.cos(a),
        Math.sin(a) * spread + (0.33 * age) / 10,
        spread * (seed(j + 6) - 0.5),
        0.029 + 0.084 * seed(j + 4),
        alpha,
        seed(j + 1)
      );
    }
  }
}

export function paintHeavy(kit, fx, s, impacts, frameAt) {
  const { p, f, mode } = s;
  if (traitsOf(p.actionId).hurlsBoulder) {
    if (f >= 5 && f < p.cuts[2]) feline(kit, fx, s, frameAt);
    if (mode.n > 1) throwRock(kit, fx, s, frameAt);
  } else if (traitsOf(p.actionId).drills) {
    if (f >= 9 && f < p.attacks[0].cancel + 10) screw(kit, fx, s);
    if (mode.n > 1 && f >= p.cuts[2] && f < p.attacks[1].cancel) floorCut(kit, fx, s);
  }
}
