import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { runningPose, travelSample, runStart, evadeKeys, sprintKeys, sprintPose, driveWeight, shapeRun, airKeys, rollKeys, supportFeet } from '/docs/ako/combat/stage/gait-keys.d5a918e9c8c4517a.js';

// Bends the body while it moves between two attacks, and puts it back.

// Draw-only motion between action clips. Never leave overrides in AnimationMixer:
// an unchanged channel can be skipped next time, including on an identical seek.
const dashPoses = new WeakMap();
export function restoreDash(v) {
  const cache = dashPoses.get(v);
  if (!cache?.dirty) return;
  for (const entry of cache.saved) {
    entry.joint.position.copy(entry.p);
    entry.joint.quaternion.copy(entry.q);
  }
  for (let i = 0; i < 2; i++) {
    cache.rig.hands[i].copy(cache.grips[i]);
    cache.rig.feet[i].copy(cache.feet[i]);
  }
  cache.rig.root.updateWorldMatrix(true, true);
  cache.dirty = false;
}
function dashSkeleton(rig) {
  const joints = {},
    bind = {},
    skirt = [];
  const name = (b) =>
    b.name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .replace(/^mixamorig/, '');
  rig.model.traverse((o) => {
    if (!o.isSkinnedMesh || !o.skeleton) return;
    const { bones, boneInverses } = o.skeleton;
    bones.forEach((b, i) => {
      const key = name(b);
      if (joints[key]) return;
      joints[key] = b;
      const world = boneInverses[i].clone().invert();
      bind[key] = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(world));
      if (/^akoskirt.*01$/.test(key)) skirt.push(key);
    });
  });
  const back = [
    ['akolumbosacral', 0.1],
    ['spine', 0.3],
    ['akolumbarlower', 0.5],
    ['akolumbarupper', 0.7],
    ['spine1', 0.86],
    ['spine2', 0.97],
    ['akothoracicupper', 1],
  ];
  const parts = ['left', 'right'].map((side) =>
    ['upleg', 'leg', 'foot', 'toebase', 'arm', 'forearm', 'hand'].map((p) => side + p)
  );
  const keys = [
    'hips',
    ...back.map((a) => a[0]),
    'neck',
    'head',
    'leftshoulder',
    'rightshoulder',
    ...parts.flat(),
    ...skirt,
  ];
  if (!['hips', 'head', ...parts.flat()].every((k) => joints[k] && bind[k])) return null;
  const saved = [rig.root, ...keys.map((k) => joints[k]).filter(Boolean)].map((joint) => ({
    joint,
    p: new T.Vector3(),
    q: new T.Quaternion(),
    world: new T.Quaternion(),
  }));
  const source = {};
  for (const item of saved) if (item.joint !== rig.root) source[name(item.joint)] = item.world;
  return {
    rig,
    joints,
    bind,
    source,
    skirt,
    back,
    parts,
    saved,
    grips: [new T.Vector3(), new T.Vector3()],
    feet: [new T.Vector3(), new T.Vector3()],
  };
}
// Keep the previous rendered articulation while a counter replaces the
// recovery. Never hold back the action clock or its contact/queue windows.
function carryCounter(v, s, rig) {
  let cache = dashPoses.get(v);
  const clip = s.cameraMotion ?? s.action ?? s.combat.motion;
  // Retain the actual last rendered pose, including the current aim and
  // floor correction. This is draw state only, never a queued action.
  if (
    (clip?.id === 'melee.5' || clip?.id === 'ranged.5') &&
    s.action?.canCancel &&
    !s.combat.outgoing
  ) {
    if (!cache || cache.rig !== rig) {
      cache = dashSkeleton(rig);
      if (!cache) return;
      dashPoses.set(v, cache);
    }
    const end = cache.handoff?.fromFifth
      ? cache.handoff
      : { center: new T.Vector3(), aim: new T.Quaternion() };
    const bones = cache.joints;
    for (const rec of cache.saved) (rec.exitQ ??= new T.Quaternion()).copy(rec.joint.quaternion);
    bones.hips.getWorldPosition(end.center);
    bones.hips.getWorldQuaternion(end.aim);
    end.tick = s.tick;
    end.actor = s.actor;
    end.fromFifth = clip.id;
    end.execution = s.action.execution;
    cache.handoff = end;
    return;
  }
  if (!cache?.handoff) return;
  const p = cache.handoff,
    f = clip?.frame;
  const restarting = !!p.fromFifth;
  const valid = restarting
    ? !s.airStrike &&
      !s.combat.outgoing &&
      s.action?.execution === p.execution + 1 &&
      clip?.id === (p.fromFifth === 'melee.5' ? 'melee.1' : 'ranged.1')
    : ['counter.melee', 'counter.ranged'].includes(clip?.id);
  if (
    !valid ||
    cache.rig !== rig ||
    f < 0 ||
    f >= (restarting ? 7 : 8) ||
    s.tick - f <= p.tick ||
    s.tick - f - p.tick > 6
  ) {
    cache.handoff = null;
    return;
  }
  const { joints: B, saved, parts, root = rig.root } = cache;
  const blend = T.MathUtils.smoothstep(f + 0.4, 0, restarting ? 7 : 8);
  for (const entry of saved) {
    entry.p.copy(entry.joint.position);
    entry.q.copy(entry.joint.quaternion);
  }
  const V = () => new T.Vector3(),
    Q = () => new T.Quaternion();
  for (let i = 0; i < 2; i++) {
    cache.grips[i].copy(rig.hands[i]);
    cache.feet[i].copy(rig.feet[i]);
  }
  const after = B.hips.getWorldPosition(V()),
    goal = B.hips.getWorldQuaternion(Q());
  const initialHand = B.righthand.getWorldPosition(V());
  cache.dirty = true;
  for (const entry of saved) {
    if (entry.joint === root || entry.joint === B.hips) continue;
    entry.joint.quaternion.slerp(entry.exitQ, 1 - blend);
  }
  const hips = p.center.clone();
  hips.x += s.actor.x - p.actor.x;
  hips.z += s.actor.z - p.actor.z;
  B.hips.position.copy(B.hips.parent.worldToLocal(hips.lerp(after, blend)));
  B.hips.quaternion
    .copy(B.hips.parent.getWorldQuaternion(Q()).invert().multiply(p.aim.clone().slerp(goal, blend)))
    .normalize();
  root.updateWorldMatrix(true, true);
  for (let i = 0; i < 2; i++) {
    B[parts[i][6]].getWorldPosition(rig.hands[i]);
    B[parts[i][2]].getWorldPosition(rig.feet[i]);
  }
  const sword = v.integratedEffects?.modelPools
    ?.get('BloodSword')
    ?.find((x) => x.container.visible);
  if (sword && (clip.id === 'counter.melee' || clip.id === 'melee.1')) {
    sword.container.position.add(rig.hands[1].clone().sub(initialHand));
    sword.container.updateWorldMatrix(true, true);
  }
}
// Bend both leg segments about a common hinge. Use the rig's actual lengths
// and bind directions so that short legs never get stretched to meet a mark.
function solveStride(T, cache, motion, face, pos, target, V, Q, X, Y, ax, mix) {
  const { joints: B, bind, parts } = cache;
  if (!cache.limbs) {
    const link = (k, end) => ({
      length: pos(end).distanceTo(pos(k)),
      correction: Q().setFromUnitVectors(
        B[end].position.clone().normalize().applyQuaternion(bind[k]),
        V(0, -1, 0)
      ),
    });
    cache.limbs = parts.map(([hip, knee, ankle]) => [link(hip, knee), link(knee, ankle)]);
  }
  const limb = cache.limbs;
  const origin = pos('hips'),
    local = face.clone().invert();
  const hips = parts.map(([key]) => pos(key).sub(origin).applyQuaternion(local));
  const floorHeight = (a) =>
    0.159 + 0.052 * Math.sin((Math.min(45, Math.max(0, a)) * Math.PI) / 90);
  const goals = motion.targets.map((f) => V(f.x, f.up + floorHeight(f.pitch), f.z));
  let h = motion.height;
  for (let i = 0; i < 2; i++) {
    const o = hips[i],
      f = goals[i],
      [a, b] = limb[i],
      length = a.length + b.length - 0.006;
    const span = (f.x - o.x - motion.shift) ** 2 + (f.z - o.z) ** 2;
    const limit = f.y - o.y + Math.sqrt(Math.max(0, length * length - span));
    const support = motion.targets[i].weight ?? 1;
    h -= Math.max(0, h - limit) * support * (1 - T.MathUtils.smoothstep(motion.targets[i].up, 0.003, 0.057));
  }
  const clamp = T.MathUtils.clamp;
  for (let i = 0; i < 2; i++) {
    if (motion.targets[i].weight === 0) continue;
    const [thigh, knee, ankle, toe] = parts[i],
      [a, b] = limb[i],
      sign = i ? -1 : 1;
    const hip = hips[i];
    hip.x += motion.shift;
    hip.y += h;
    const axis = goals[i].sub(hip),
      reach = Math.min(axis.length(), a.length + b.length - 0.006);
    axis.normalize();
    const outside = V(sign * 0.043, 0, 1)
      .cross(axis)
      .normalize();
    const pole = axis.clone().cross(outside).normalize();
    const along = clamp(
      (a.length * a.length + reach * reach - b.length * b.length) / (2 * reach),
      0,
      a.length
    );
    const high = axis
      .clone()
      .multiplyScalar(along)
      .addScaledVector(pole, Math.sqrt(Math.max(0, a.length * a.length - along * along)));
    const low = axis.clone().multiplyScalar(reach).sub(high).normalize();
    const orient = (dir, segment) => {
      const y = dir.clone().normalize().negate(),
        z = outside.clone().cross(y).normalize();
      const frame = Q().setFromRotationMatrix(new T.Matrix4().makeBasis(outside, y, z));
      return face.clone().multiply(frame).multiply(segment.correction);
    };
    const upper = orient(high, a),
      shin = orient(low, b);
    const pitch = (Math.atan2(-low.z, -low.y) * 180) / Math.PI;
    const angle = pitch + clamp(motion.targets[i].pitch - pitch, -25, 36);
    const foot = face
      .clone()
      .multiply(ax(Y, sign * 3))
      .multiply(ax(X, angle));
    // Read all four fallback directions before changing any parent.
    const targets = [
      upper,
      shin,
      foot,
      foot.clone().multiply(ax(X, -Math.min(11, Math.max(0, angle) * 0.34))),
    ];
    const names = [thigh, knee, ankle, toe];
    const influence = motion.force * (motion.targets[i].weight ?? 1);
    if (influence < 0.99999) {
      for (let j = 0; j < 4; j++) {
        const k = names[j],
          old = B[k].getWorldQuaternion(Q()).multiply(bind[k].clone().invert());
        targets[j] = old.slerp(targets[j], influence);
      }
    }
    for (let j = 0; j < 4; j++) target(names[j], targets[j]);
  }
  return h;
}
export function poseDash(v, state) {
  restoreDash(v);
  const s = state.live,
    rig = v.akoRig;
  if (!s || !rig?.model) return;
  if (s.owner !== 'ako' || s.airStrike || s.combat?.outgoing || s.combat?.motion || s.action) {
    if (s.owner === 'ako') carryCounter(v, s, rig);
    else if (dashPoses.has(v)) dashPoses.get(v).handoff = null;
    return;
  }
  const { tick, actor } = s;
  const launch = s.takeoff;
  const t = launch ?? s.travel ?? s.dash;
  const d = t?.at != null ? (t.poseAge ?? tick - t.at) : -1;
  const ct = t?.contact ?? s.evadeFX?.at;
  const e = ct == null ? -1 : tick - ct;
  const j = s.jumpAt == null ? -1 : tick - s.jumpAt;
  const walking = t?.walk ?? 0;
  const landing = t?.landAt == null ? null : tick - t.landAt;
  if (d < 0 && j < 0 && e < 0 && walking <= 0 && !(t?.brake > 0) && landing == null) {
    if (dashPoses.has(v)) dashPoses.get(v).handoff = null;
    return;
  }
  let cache = dashPoses.get(v);
  if (!cache || cache.rig !== rig) {
    cache = dashSkeleton(rig);
    if (!cache) return;
    dashPoses.set(v, cache);
  }
  const { joints: B, bind, skirt, back, parts, saved } = cache;
  const { root } = rig;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
    Q = () => new T.Quaternion(),
    rad = Math.PI / 180;
  const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b),
    mix = T.MathUtils.lerp;
  const X = V(1),
    Y = V(0, 1),
    Z = V(0, 0, 1);
  const ax = (axis, a) => Q().setFromAxisAngle(axis, a * rad);
  const ang = (x = 0, y = 0, z = 0) =>
    Q().setFromEuler(new T.Euler(x * rad, y * rad, z * rad, 'YXZ'));
  const pos = (k) => B[k].getWorldPosition(V());
  const swing = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
  const merge = (a, b, f) => a.map((x, i) => mix(x, b[i] ?? 0, f));
  const duration = t?.landAt != null && s.jumpAt != null ? t.landAt - s.jumpAt : 36;
  const dash = d >= 0 && d < 48 && landing == null,
    success = e >= 0 && e < 54,
    jump = j >= 0 && j < duration;
  const airStart = t?.jumpAt ?? s.jumpAt,
    span = Math.min(t?.landAt != null ? 44 : 32, duration - ((t?.at ?? 0) - (airStart ?? 0)));
  const flip = !!(t?.air || t?.airborne) && d >= 0 && span >= 21 && (d < span || (landing != null && landing < 0)) && e < 0;
  const transfer = launch ? 1 - smooth(j, 0, 7) : 0;
  const travel = walking > 0 ? Math.min(1, walking) * (launch ? transfer : 1) : 0;
  const alphaDash = dash ? smooth(d + 1.6, 0, 4) * (1 - smooth(d, 39, 48)) : 0;
  const alphaEvade = success ? smooth(e + 1, 0, 5) * (1 - smooth(e, 45, 54)) : 0;
  const alphaJump = jump ? smooth(j + 1, 0, 6) * (1 - smooth(j, duration - 6, duration)) : 0;
  const carried = t?.carried;
  const fromRun = carried
    ? Math.max(
        carried.walk,
        carried.brake ?? 0,
        carried.dashAge >= 0 ? 1 - smooth(carried.dashAge, 35, 48) : 0,
        carried.hitAge >= 0 ? 1 - smooth(carried.hitAge, 45, 54) : 0
      )
    : 0;
  const w = Math.max(
    alphaDash,
    alphaEvade,
    alphaJump,
    (t?.brake ?? 0) * (launch ? transfer : 1),
    travel,
    fromRun * (1 - smooth(d, 3, 6)),
    flip ? smooth(d + 1, 0, 4) : 0,
    landing == null || success ? 0 : smooth(landing, -7, -3) * (1 - smooth(landing, 3, 12))
  );
  if (w <= 1e-5) {
    cache.handoff = null;
    return;
  }
  const r0 = actor.yaw ?? 0,
    theta = t?.yaw ?? r0;
  const travelYaw = t?.facing ?? theta;
  let yaw = launch ? r0 + swing(r0, travelYaw) * transfer : travelYaw;
  if (d >= 0 && d < 7)
    yaw =
      travelYaw +
      swing(travelYaw, carried?.heading ?? t?.origin?.yaw ?? 0) * (1 - smooth(d + 1, 0, 5));
  const face = Q().setFromAxisAngle(Y, yaw);
  const gait = t?.phase ?? 0;
  const phaseA = gait * 2 * Math.PI,
    run = Math.sin(phaseA),
    rise = Math.sin(phaseA * 2 - 0.8);
  const cycle = [0, 25 + 2 * rise, -13 * run, 3 * run, 8, 7 * run, 2 * run, 0.028 * (1 + rise)];
  const legs = [],
    elbows = [],
    feet = [];
  for (const z of [1, -1]) {
    const a = z * run,
      b = z * Math.cos(phaseA);
    const lift = Math.max(0, b);
    const bend = 18 + 82 * lift + 17 * Math.max(0, a);
    const thigh = 11 + 36 * a + 38 * lift;
    legs.push(thigh, bend);
    elbows.push(-23 - 37 * a, 74 - 11 * a);
    feet.push(Math.max(-7, Math.min(58, bend - thigh - 6)));
  }
  cycle.push(...legs, ...elbows, 17, 17, 4, 4, ...feet, 0, 0);
  let motion = runningPose(t, launch ? s.jumpAt - 1 : tick, d, e, launch ? -1 : j);
  if (launch && motion) motion.force *= transfer * (1 - smooth(t.gait?.sprint ?? 0, 0.55, 0.94));
  if (motion) {
    for (let k = 0; k < motion.pose.length; k++) cycle[k] = motion.pose[k];
    cycle[7] = motion.height;
  }
  function groundPose(d, e, travel, slowing, air, step) {
    let action = cycle.slice();
    const dash = d >= 0 && d < 48,
      success = e >= 0 && e < 54;
    if (slowing && !success && !dash && (!motion || step?.mode === 'brake')) {
      const sink = Math.sin(travel * Math.PI);
      action[1] -= sink * 19;
      action[8] += sink * 12;
      action[9] += sink * 18;
      action[10] += sink * 12;
      action[11] += sink * 18;
      action[16] += 12 * sink;
      action[17] += 12 * sink;
    }
    if (dash && !air && !launch) {
      const moving = travelSample(runStart, d);
      action = merge(moving, cycle, smooth(d, 20, 29) * travel);
    }
    if (success) {
      const evade = travelSample(evadeKeys, e);
      const recover = smooth(e, 31, 46) * travel;
      action = merge(action, evade, smooth(e + 1, 0, 4) * (1 - recover));
    }
    if (!success && !air && step?.gait?.sprint && (step.mode === 'run' || step.mode === 'brake')) {
      const weight = (launch ? 1 : smooth(d, 19, 25)) * smooth(step.gait.sprint, 0.55, 0.94);
      if (weight > 0) {
        const stride = !launch && !step.stop && d < 26
          ? travelSample(sprintKeys, d)
          : sprintPose(step, launch ? s.jumpAt - 1 : tick);
        const damp = driveWeight(step, launch ? s.jumpAt - 1 : tick);
        shapeRun(stride, step.gait, damp, true, step.gait.turn);
        action = merge(action, stride, weight);
        if (d >= 20 && d < 26) {
          action[7] = mix(travelSample(runStart, d)[7], stride[7], weight);
        }
      }
    }
    return action;
  }
  let action = groundPose(d, e, travel, t?.slowing, t?.air || t?.airborne, t);
  if (jump && !success && (!dash || t?.air || t?.airborne)) {
    const up = t?.landAt != null ? Math.min(1, actor.y / 1.25) : Math.sin((j / 36) * Math.PI);
    const rising = [
      0,
      13,
      -9,
      5,
      4,
      7,
      3,
      0,
      19 + 38 * up,
      40 + 30 * up,
      2,
      39 + 24 * up,
      -24,
      49,
      19,
      47,
      26 + 12 * up,
      30 + 11 * up,
      6,
      7,
      8,
      24,
    ];
    rising.push(0, 0);
    action = launch
      ? merge(rising, action, transfer)
      : dash && span < 21
        ? merge(rising, action, smooth(d + 1, 0, 4) * (1 - smooth(d, 12, 21)))
        : rising;
  }
  let somersault = 0,
    rollTurn = 0;
  if (flip) {
    const frame = Math.min(44, (44 * d) / span);
    const airborne = travelSample(t.backFlip ? airKeys : rollKeys, frame);
    action = merge(action, airborne, smooth(frame + 1, 0, 4));
    somersault = airborne[24];
    rollTurn = airborne[25];
  }
  // Keep the arms open until the feet actually reach the floor.
  if (landing != null && !success && (landing >= 0 || flip)) {
    const arrival = travelSample(t.backFlip ? airKeys : rollKeys, 44);
    const sink = smooth(landing, -2, 5);
    const brace = [0, 31, -9, 4, 15, 6, 1, 0, 50, 76, 26, 61,
      -26, 39, -11, 49, 34, 29, 7, 6, 4, 13, 0, 0];
    const catchPose = merge(arrival, brace, sink);
    action = merge(action, catchPose, smooth(landing, -5, 0) * (1 - travel));
  }
  if (carried && d >= 0 && d < 7) {
    const prior = groundPose(
      carried.dashAge,
      carried.hitAge,
      carried.walk,
      carried.slowing,
      false,
      carried
    );
    const overlap = carried.gait ? 5 : 6;
    action = merge(action, prior, 1 - smooth(d, 0, overlap));
  }
  motion = supportFeet(t, d, e, tick, action, motion, launch);
  const sweep = success ? smooth(e, 3, 10) * (1 - smooth(e, 19, 32)) : 0;
  const [, lean, twist, roll, hip, hipYaw, hipRoll, altitude] = action;
  root.updateWorldMatrix(true, true);
  for (const entry of saved) {
    entry.p.copy(entry.joint.position);
    entry.q.copy(entry.joint.quaternion);
    entry.joint.getWorldQuaternion(entry.world);
  }
  for (let i = 0; i < 2; i++) {
    cache.grips[i].copy(rig.hands[i]);
    cache.feet[i].copy(rig.feet[i]);
  }
  cache.dirty = true;
  const originalHips = pos('hips');
  root.position.y = actor.y ?? 0;
  // Apply a turn to the actor parent once. Keep the pelvis in local
  // alignment instead of winding it by 180 degrees to fight the parent.
  root.quaternion.premultiply(Q().setFromAxisAngle(Y, swing(r0, yaw)));
  root.updateWorldMatrix(true, true);
  const qTurn = face.clone().multiply(ax(X, somersault)).multiply(ax(Y, rollTurn));
  const target = (key, world) => {
    const bone = B[key];
    if (!bone) return;
    bone.quaternion
      .copy(bone.parent.getWorldQuaternion(Q()).invert().multiply(world).multiply(bind[key]))
      .normalize();
    bone.updateWorldMatrix(false, false);
  };
  // Let each hip swing forward without sweeping its knee across the
  // midline. Preserve the authored planes on jumps, dodges and attacks.
  const gaitWeight = t?.gait ? (launch ? transfer : success ? smooth(e, 31, 46)
    : d >= 0 ? smooth(d, 19, 26) : 1) : 0;
  const align = gaitWeight ? gaitWeight * driveWeight(t, launch ? s.jumpAt - 1 : tick) : 0;
  const pelvis = qTurn.clone().multiply(ang(hip, hipYaw, hipRoll));
  const chest = qTurn.clone().multiply(ang(lean, twist, roll));
  target('hips', pelvis);
  for (const [key, f] of back) target(key, pelvis.clone().slerp(chest, f));
  target(
    'neck',
    qTurn.clone().multiply(ang(lean * (0.69 + 0.15 * sweep), twist * 0.92, roll * 0.57))
  );
  target(
    'head',
    qTurn
      .clone()
      .multiply(
        ang(
          lean * (0.4 + 0.27 * sweep),
          twist * (motion ? 0.42 : 0.85) + (motion?.turn ?? 0) * 12,
          roll * 0.4
        )
      )
  );
  for (let i = 0; i < 2; i++) {
    const sign = i ? -1 : 1,
      [thigh, knee, foot, toe, arm, fore, hand] = parts[i];
    const pitch = action[8 + i * 2],
      bend = action[9 + i * 2];
    const lane = mix(hipYaw + sign * 4, -0.6 * sign, align);
    const base = qTurn.clone().multiply(ang(0, lane, sign * action[18 + i]));
    const up = base.clone().multiply(ax(X, -pitch)),
      low = up.clone().multiply(ax(X, bend));
    target(thigh, up);
    target(knee, low);
    const ankle = T.MathUtils.clamp(action[20 + i] + pitch - bend, -26, 39);
    const sole = low.clone().multiply(ax(X, ankle));
    target(foot, sole);
    target(toe, sole.clone().multiply(ax(X, -Math.min(12, Math.max(0, action[20 + i]) * 0.45))));
    const armSwing = action[12 + i * 2],
      flex = action[13 + i * 2];
    const yawArm = mix(hipYaw, twist, 0.66);
    const shoulder = qTurn.clone().multiply(ang(lean * 0.82, mix(yawArm, twist, align), roll * 0.7));
    target(i ? 'rightshoulder' : 'leftshoulder', shoulder);
    const plane = yawArm + (action[22 + i] ?? 0);
    const upper = qTurn.clone().multiply(ang(-armSwing, plane, sign * (action[16 + i] - 90)));
    const lower = upper.clone().multiply(ax(Y, -sign * flex));
    target(arm, upper);
    target(fore, lower);
    const wrist = lower.clone().multiply(ax(Y, -sign * 4));
    if (align) wrist.multiply(ax(Z, sign * 19 * align));
    target(hand, wrist);
  }
  let gaitHeight = 0;
  if (motion) gaitHeight = solveStride(T, cache, motion, face, pos, target, V, Q, X, Y, ax, mix);
  for (const name of skirt) {
    const i = /r01$/.test(name) ? 1 : 0,
      spread = Math.max(0, action[8 + i * 2] - 5);
    const sweep = name.includes('front')
      ? -Math.max(9, 0.82 * spread)
      : name.includes('back')
        ? 17 + Math.max(0, -action[10]) * 0.5
        : -spread * 0.2;
    const panel = /l01$/.test(name) ? 1 : /r01$/.test(name) ? -1 : 0;
    const fold = name.includes('side') ? 22 : 10;
    // The centre panel clears either knee, including the right lead.
    const lift = name.includes('front')
      ? Math.max(0, (panel ? action[8 + i * 2] : Math.max(action[8], action[10])) - 15)
      : 0;
    const hem = panel ? sweep - 0.2 * lift : Math.min(sweep, -0.97 * lift - 8);
    const fall = pelvis.clone().multiply(ax(X, mix(sweep, lift ? hem : sweep, align) - hip * 0.65));
    if (align && panel) fall.multiply(ax(Z, -panel * fold * align));
    target(name, fall);
  }
  // Blend local rotations only after the entire goal chain has been solved.
  // The elbow and knee stay on their local hinge, even when the torso rolls.
  for (const b of saved) {
    if (b.joint === root || b.joint === B.hips) continue;
    if (w < 0.99999) b.joint.quaternion.slerp(b.q, 1 - w);
  }
  const h = saved.find((b) => b.joint === B.hips);
  if (w < 0.99999) {
    const input = h.world.clone().premultiply(Q().setFromAxisAngle(Y, swing(r0, yaw)));
    B.hips.quaternion.copy(
      B.hips.parent
        .getWorldQuaternion(Q())
        .invert()
        .multiply(input.slerp(pelvis.clone().multiply(bind.hips), w))
    );
  }
  root.updateWorldMatrix(true, true);
  const center = pos('hips');
  let low = Infinity;
  for (const side of parts) {
    const f = pos(side[2]),
      toe = pos(side[3]);
    low = Math.min(low, f.y - 0.144, toe.y - 0.047);
  }
  // Keep a continuous pelvis arc as the feet trade places. Ground clearance
  // is a lower bound, not the source of height in the airborne split.
  const underfoot = center.y - low + 0.012;
  const tracked = !jump && !flip && landing == null && altitude > 0.5;
  const goal = tracked ? altitude : underfoot;
  let height = mix(originalHips.y - (actor.y ?? 0), goal, w);
  if (jump || flip) height = mix(height, 1.055, Math.max(alphaJump, flip ? 1 : 0));
  const min = 1.104 - Math.max(0, actor.y ?? 0) * 0.93;
  if (flip && somersault < -90 && somersault > -280) height = Math.max(height, min);
  if (motion) height = mix(height, gaitHeight, w * motion.force);
  const aim = V(actor.x, (actor.y ?? 0) + height, actor.z);
  if (motion) aim.addScaledVector(X.clone().applyQuaternion(face), motion.shift * w * motion.force);
  if (!flip && (!jump || launch))
    aim.y = Math.max(aim.y, center.y - low + (motion ? 0.015 : 0.007));
  if (w < 0.99999) {
    aim.x = mix(originalHips.x, aim.x, w);
    aim.z = mix(originalHips.z, aim.z, w);
  }
  B.hips.position.copy(B.hips.parent.worldToLocal(aim));
  root.updateWorldMatrix(true, true);
  for (let i = 0; i < 2; i++) {
    rig.hands[i].copy(pos(parts[i][6]));
    rig.feet[i].copy(pos(parts[i][2]));
  }
  if (success && e >= 21) {
    for (const b of saved) (b.exitQ ??= Q()).copy(b.joint.quaternion);
    cache.handoff = { tick, center: pos('hips'), aim: B.hips.getWorldQuaternion(Q()), actor };
  } else cache.handoff = null;
}
