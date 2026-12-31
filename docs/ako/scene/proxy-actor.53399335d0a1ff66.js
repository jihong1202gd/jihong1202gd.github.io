import { actionOf, traitsOf } from '/docs/ako/actions.2714b64e72026e1c.js';
import { bodyFill } from '/docs/ako/fx/dissolve.d7046da371452aeb.js';
import * as THREE from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { blinkStaging } from '/docs/ako/blink-staging.2a555e8c169cc392.js';
import { boulderFlightFrames, clamp, ease, mix, rangedWrist } from '/docs/ako/geometry.eb39cfdfd1283f05.js';
import { slamContact, whipPhase } from '/docs/ako/impact-tools.4740ef7acde8b873.js';
import { vertical, swordOutline, swordRidge } from '/docs/ako/scene/lenses.d91cdd1cbe276c82.js';

const hipPivot = new THREE.Vector3(0, 0.95, 0);
const plantedSword = new THREE.Vector3(slamContact.side, 0.68, slamContact.forward);
const plantedRotation = new THREE.Quaternion().setFromAxisAngle(
  new THREE.Vector3(0, 0, 1),
  -Math.PI
);
const poses = {
  // [left hand, right hand, torso pitch, knee lift]
  dragSword: [[-0.33, 0.71, 0.12], [0.0, 0.64, 0.19], 0.29, 0.05],
  risingBlade: [[0.24, 1.77, 0.5], [0.47, 1.95, 0.51], -0.24, 0.15],
  shoulder: [[-0.25, 0.99, 0.22], [0.35, 1.49, 0.08], 0.17, 0],
  heavyReady: [[-0.28, 1.15, 0.19], [0.43, 1.86, -0.31], -0.18, 0.03],
  heavyDrop: [[-0.19, 1.07, 0.39], [0.36, 0.66, 0.73], 0.43, 0.14],
  whipReady: [[-0.35, 1.26, 0.07], [0.42, 1.4, -0.27], -0.04, 0.03],
  whipRight: [[-0.33, 1.12, 0.31], [0.58, 1.26, 0.38], 0.15, 0.02],
  whipLeft: [[-0.19, 1.06, 0.05], [-0.36, 1.36, 0.62], 0.12, 0.04],
  contempt: [[-0.25, 1.04, 0.13], [0.2, 1.02, 0.32], -0.12, 0],
  afraid: [[-0.09, 1.42, 0.15], [0.08, 1.42, 0.17], 0.34, 0.06],
  frustrated: [[-0.33, 1.27, 0.29], [0.34, 1.74, 0.09], 0.11, 0.02],
  relieved: [[-0.13, 1.35, 0.34], [0.12, 1.48, 0.3], 0.03, 0],
  takeProp: [[-0.37, 1.35, 0.55], [0.19, 1.1, 0.16], 0.13, 0],
  roar: [[-0.48, 1.61, 0.3], [0.57, 1.64, 0.17], -0.31, 0.04],
  idle: [[-0.2, 1.03, 0.18], [0.2, 1.03, 0.18], 0, 0],
  overhead: [[-0.25, 1.9, 0.24], [0.25, 1.9, 0.24], -0.18, 0.04],
  slam: [[-0.2, 0.88, 0.68], [0.21, 0.78, 0.72], 0.42, 0.14],
  recover: [[-0.29, 0.93, 0.28], [0.16, 0.88, 0.45], 0.3, 0],
  service: [[-0.15, 1.07, 0.35], [0.24, 1.62, 0.27], -0.04, 0],
  spinReady: [[-0.37, 1.1, 0.06], [0.41, 1.28, -0.42], -0.05, 0.02],
  spin: [[-0.42, 1.19, 0.16], [0.58, 1.28, 0.18], 0.06, 0.1],
  turn: [[-0.48, 1.15, 0.04], [0.45, 1.24, 0.05], -0.03, 0.03],
  heart: [[-0.08, 1.48, 0.42], [0.08, 1.48, 0.42], -0.03, 0],
  charge: [[-0.09, 1.4, 0.52], [0.09, 1.4, 0.52], 0.06, 0],
  stompReady: [[-0.57, 1.28, 0.09], [0.57, 1.28, 0.09], 0, 0.35],
  stomp: [[-0.43, 1.05, 0.02], [0.42, 1.05, 0.02], 0.14, 0.05],
  flipTuck: [[-0.24, 1.19, 0.39], [0.24, 1.19, 0.39], 0.13, 0.28],
  stompLand: [[-0.31, 1.09, 0.27], [0.31, 1.09, 0.27], 0.24, 0.01],
  shotReady: [[-0.25, 1.06, 0.16], [0.29, 1.55, 0.3], -0.09, 0.08],
  shotRight: [[-0.18, 1.1, 0.19], rangedWrist.shot, -0.09, 0],
  blow: [[-0.17, 1.08, 0.1], [0.07, 1.65, 0.31], 0, 0],
  pitchReady: [[-0.27, 1.31, 0.19], [0.4, 1.67, -0.4], -0.16, 0.04],
  pitch: [[-0.37, 1.21, 0.16], rangedWrist.pitch, 0.28, 0.1],
  pitchLeft: [[-0.14, 1.28, 0.75], [0.38, 1.03, 0.13], 0.16, 0.09],
  curtsy: [[-0.32, 0.88, 0.08], [0.31, 0.88, 0.08], 0.11, 0.01],
  adjust: [[-0.24, 1.76, 0.21], [0.24, 1.76, 0.21], 0.05, 0],
  arch: [[-0.41, 1.68, -0.47], [0.41, 1.68, -0.47], -0.36, 0.07],
  lookHand: [[-0.21, 1.63, 0.41], [0.31, 1.07, 0.12], 0.05, 0],
  claw: [[-0.43, 0.85, 0.7], [0.43, 0.85, 0.7], 0.36, 0.13],
  boulderBind: [[-0.51, 1.29, 0.3], [0.26, 1.08, 0.11], 0.09, 0.045],
  boulderDraw: [[-0.58, 1.55, -0.33], [0.31, 1.24, 0.17], -0.16, 0.075],
  boulderFollow: [[0.04, 1.16, 0.51], [0.36, 1.1, -0.13], 0.25, 0.11],
  drillReady: [[-0.22, 1.35, 0.41], [0.33, 1.74, -0.39], -0.13, 0.04],
  drill: [[-0.32, 1.24, 0.07], [0.26, 1.47, 0.72], 0.11, 0.08],
  menace: [[-0.31, 1.08, 0.17], [0.32, 1.04, 0.11], -0.08, 0],
  brace: [[-0.13, 0.92, 0.34], [0.13, 0.92, 0.34], 0.16, 0],
  bow: [[-0.07, 0.98, 0.17], [0.07, 0.98, 0.17], 0.31, 0],
  deepBow: [[-0.06, 0.86, 0.32], [0.06, 0.86, 0.32], 0.58, 0],
};
function setBone(mesh, a, b) {
  const start = new THREE.Vector3(...a),
    end = new THREE.Vector3(...b);
  const direction = end.clone().sub(start);
  mesh.position.copy(start).addScaledVector(direction, 0.5);
  mesh.scale.y = direction.length();
  mesh.quaternion.setFromUnitVectors(vertical, direction.normalize());
}
function interpolate(a, b, t) {
  return a.map((value, i) =>
    Array.isArray(value) ? value.map((v, j) => mix(v, b[i][j], t)) : mix(value, b[i], t)
  );
}
function boulderThrowPose(frame, claw, attack) {
  const bind = claw.cancel + 10;
  const start = attack.frame - boulderFlightFrames - 3;
  if (frame < bind) {
    return interpolate(
      poses.claw,
      poses.boulderBind,
      ease((frame - claw.cancel) / (bind - claw.cancel))
    );
  }
  if (frame < start) {
    return interpolate(poses.boulderBind, poses.boulderDraw, ease((frame - bind) / (start - bind)));
  }
  if (frame <= attack.frame) {
    const t = ease((frame - start) / (attack.frame - start));
    const u = 1 - t;
    const pose = interpolate(poses.boulderDraw, poses.boulderFollow, t);
    const from = poses.boulderDraw[0],
      to = poses.boulderFollow[0];
    const sweepOut = [-0.73, 1.8, -0.27],
      sweepForward = [-0.45, 1.76, 0.72];
    pose[0] = from.map(
      (c, j) =>
        u ** 3 * c + 3 * u * u * t * sweepOut[j] + 3 * u * t * t * sweepForward[j] + t ** 3 * to[j]
    );
    return pose;
  }
  return interpolate(
    poses.boulderFollow,
    poses.idle,
    ease((frame - attack.frame) / (attack.cancel - attack.frame))
  );
}
// Solve the elbow in the outward, downward plane while keeping both bones fixed.
function boulderArm(shoulder, elbow, wrist, side, weight) {
  const root = new THREE.Vector3(...shoulder);
  const aim = new THREE.Vector3(...wrist).sub(root);
  const upper = 0.3,
    forearm = 0.32;
  const reach = clamp(aim.length(), 0.1, upper + forearm - 0.006);
  aim.normalize();
  const pole = new THREE.Vector3(side * 0.88, -0.82, -0.27);
  pole.addScaledVector(aim, -pole.dot(aim)).normalize();
  const along = (upper ** 2 - forearm ** 2 + reach ** 2) / (2 * reach);
  const bend = Math.sqrt(Math.max(0, upper ** 2 - along ** 2));
  const joint = root.clone().addScaledVector(aim, along).addScaledVector(pole, bend);
  const hand = root.addScaledVector(aim, reach);
  return [
    new THREE.Vector3(...elbow).lerp(joint, weight).toArray(),
    new THREE.Vector3(...wrist).lerp(hand, weight).toArray(),
  ];
}
function mirrorPose([left, right, pitch, knee]) {
  return [[-right[0], right[1], right[2]], [-left[0], left[1], left[2]], pitch, -knee];
}
function rangedPose(state, fallback) {
  const { p, ranged, f, mode } = state;
  const gun = p.move === 'shot';
  const ready = gun ? poses.shotReady : poses.pitchReady;
  const release = gun ? poses.shotRight : poses.pitch;
  if (!ranged) {
    const last = p.attacks[mode.n - 1];
    const end = gun && mode.soloEnd ? mode.soloEnd : last.cancel;
    const previous = mode.n === 2 ? mirrorPose(release) : release;
    return interpolate(previous, fallback, ease((f - end) / 6));
  }
  const { attack, start, end, hand } = ranged;
  const from = hand === 'left' ? mirrorPose(ready) : ready;
  const to = hand === 'left' ? mirrorPose(release) : release;
  if (gun && hand === 'left') to[3] = -0.33;
  if (f < start + 7) {
    return interpolate(start ? release : poses.idle, from, ease((f - start) / 7));
  }
  const swing = gun ? 7 : 12;
  if (f <= attack.frame) return interpolate(from, to, ease((f - attack.frame + swing) / swing));
  const settle = gun ? 0.55 : 0.82;
  return interpolate(
    to,
    poses.recover,
    settle * ease((f - attack.frame - 2) / (end - attack.frame - 2))
  );
}
// Display proportions estimated from the storyboard cuts, in metres.
const diagramSwordSizes = {
  counter: [1.6, 0.37],
  expiry: [1.66, 0.33],
  'melee.1': [1.82, 0.35],
  'melee.2': [1.82, 0.35],
  'melee.3': [1.7, 0.43],
  'melee.5': [1.91, 0.52],
};

// The simple body that stands in for the rig, and the poses the top view reads.
export class ProxyActor {
  constructor(view) {
    this.view = view;
  }
  diagramBladePoint(page, [x, y]) {
    const { weapon } = this.view;
    const [length, width] = diagramSwordSizes[actionOf(page)] ?? [1.19, 0.22];
    const growth = actionOf(page) === 'expiry' ? weapon.scale.y : (this.diagramGrowth ?? 1);
    return weapon.localToWorld(
      new THREE.Vector3(
        (x * width * growth) / (0.22 * weapon.scale.x),
        -0.4 + ((y + 0.4) * length * growth) / (1.19 * weapon.scale.y),
        0
      )
    );
  }
  motionTrace(state, frameAt, from, to, anchor) {
    if (!frameAt) return [];
    let cached = this.motionTraces.get(state.mode);
    if (!cached) {
      cached = new Map();
      this.motionTraces.set(state.mode, cached);
    }
    const origin = (state.cycleFrame ?? state.f) - state.f;
    const key = origin + ':' + from + ':' + to + ':' + anchor;
    if (cached.has(key)) return cached.get(key);
    const points = [];
    for (let frame = from; frame <= to; frame += 0.5) {
      const sample = frameAt(origin + frame);
      if (sample.p !== state.p || sample.f !== frame) break;
      this.pose(sample, false);
      if (anchor === 'sword') {
        if (!this.view.weapon.visible) break;
        points.push({
          frame,
          point: this.view.weapon.localToWorld(new THREE.Vector3(0.012, 0.68, 0)),
          diagram: this.diagramBladePoint(state.p.page, [0.012, 0.68]),
        });
      } else {
        points.push({
          frame,
          point: this.view.ako.arms[anchor].hand.getWorldPosition(new THREE.Vector3()),
        });
      }
    }
    this.pose(state, false);
    cached.set(key, points);
    return points;
  }
  // The diagram describes the last completed 3D sample. Read its world
  // transforms without advancing the mixer or altering an interpolated frame.
  diagramPose(sample, page = sample?.p.page) {
    const rig = this.view.akoRig;
    const fx = this.view.integratedEffects;
    if (!rig?.mapPose || !this.view.topState) return this.proxyDiagramPose(sample, page);
    const state = this.view.topState,
      actor = state.actor;
    const pose = rig.mapPose();
    pose.frame = state.f;
    pose.opacity = pose.visible ? bodyFill(rig.model) : 0;
    pose.visible = pose.visible && pose.opacity > 0 && !state.akoHidden;
    pose.facing = actor.torsoYaw ?? actor.yaw;
    const world = (o) => o.getWorldPosition(new THREE.Vector3());
    const inc = this.view.incoming.root;
    pose.incoming = { ...world(inc), yaw: inc.rotation.y };
    const pools = fx?.modelPools;
    const active = (id) => (pools?.get(id) ?? []).filter((o) => o.container.visible);
    pose.sword = pose.blade = pose.tray = null;
    const edge = active('BloodSword')[0];
    const socket = edge?.sockets.get('bloodswordtip');
    if (socket) {
      const base = world(edge.container),
        tip = world(socket),
        axis = tip.clone().sub(base);
      if (axis.lengthSq() > 0.00001) {
        const side = new THREE.Vector3(1, 0, 0).transformDirection(edge.container.matrixWorld);
        // Keep the compact silhouette; the grip and point are the exact
        // rendered sockets. Local +X follows the roll of the blade.
        const edgeAt = ([x, y]) => {
          const t = (y + 0.4) / 1.08;
          return base
            .clone()
            .addScaledVector(axis, t)
            .addScaledVector(side, ((x - 0.012 * t) * axis.length()) / 1.08);
        };
        pose.sword = [base, tip];
        pose.blade = { perimeter: swordOutline.map(edgeAt), ridge: swordRidge.map(edgeAt) };
      }
    }
    const visible = (o) => {
      for (; o; o = o.parent) if (!o.visible) return false;
      return true;
    };
    pose.orbs = [];
    if (pools) {
      for (const key of ['BloodOrbIdle', 'BloodOrbPressure', 'BloodOrbThrown']) {
        for (const item of active(key)) {
          if (!visible(item.container)) continue;
          const p = world(item.container);
          if (pose.orbs.length < 6 && !pose.orbs.some((o) => o.at.distanceToSquared(p) < 0.0001))
            pose.orbs.push({ at: p, idle: key === 'BloodOrbIdle' });
        }
      }
    }
    const drawn = rig.top ?? {};
    for (const prop of drawn.props ?? []) {
      if (!visible(prop.container)) continue;
      if (prop.kind === 'BloodOrbIdle' && pose.orbs.length < 6)
        pose.orbs.push({ at: world(prop.container), idle: true });
      if (prop.kind === 'AkoParasol') {
        const find = (name) => [...prop.sockets].find(([key]) => key.includes(name))?.[1];
        const start = find('grip'),
          end = find('axis');
        if (start && end) pose.parasol = [world(start), world(end)];
      }
    }
    if (state.p.actionId === 'liberation' && drawn.lamp) {
      const { center, wicks, span } = drawn.lamp;
      pose.tray = {
        rim: Array.from({ length: 20 }, (_, i) => {
          const t = (i * Math.PI) / 10;
          return { x: center.x + span * Math.cos(t), z: center.z + span * Math.sin(t) };
        }),
        candles: wicks,
      };
    }
    const whip = drawn.whip?.();
    if (whip?.orb) pose.orbs.push({ at: whip.orb, idle: false });
    if (whip?.line) pose.lash = whip.line;
    pose.flow = drawn.flow;
    pose.strokes = drawn.strokes;
    return pose;
  }
  diagramTrails() {
    const s = this.view.topState,
      fx = this.view.integratedEffects;
    if (!s || !fx) return this.proxyDiagramTrails();
    const trails = [];
    for (const stroke of fx.melee?.pool ?? []) {
      if (!stroke.visible || !stroke.topArc?.length || !(stroke.userData.life > 0.03)) continue;
      // Stroke arrays are replaced by the 3D emitter each draw. Keep the
      // endpoint even if the final segment is shorter than one screen pixel.
      const arc = stroke.topArc;
      const points = arc.filter((p, i) => !i || i === arc.length - 1 || i % 2 === 0);
      trails.push({ points, opacity: Math.min(1, stroke.userData.life), live: true });
    }
    if (trails.length || s.meleeTake || (s.imported && s.imported.kind !== 'ranged')) return trails;
    return this.proxyDiagramTrails();
  }
  proxyDiagramPose(sample, page = sample?.p.page) {
    if (sample) this.pose(sample, false);
    const { root, head, arms, legs } = this.view.ako;
    const local = (object, x, y, z) => object.localToWorld(new THREE.Vector3(x, y, z));
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(root.quaternion);
    const weapon = this.view.weapon;
    let blade = null,
      tray = null;
    if (weapon.visible && this.diagramGrowth !== 0) {
      const outlinePoint = (point) => this.diagramBladePoint(page, point);
      blade = { perimeter: swordOutline.map(outlinePoint), ridge: swordRidge.map(outlinePoint) };
    } else if (actionOf(page) === 'melee.4' && this.transferScale > 0) {
      const hand = arms[1].hand;
      const point = ([x, y]) =>
        local(
          hand,
          x * 0.42 * this.transferScale,
          (y + 0.4) * this.transferScale,
          (y + 0.4) * this.transferScale
        );
      blade = { perimeter: swordOutline.map(point), ridge: swordRidge.map(point) };
    }
    if (this.view.prop.visible) {
      const radius = 0.37;
      tray = {
        rim: Array.from({ length: 20 }, (_, i) => {
          const angle = (i * Math.PI) / 10;
          return local(this.view.prop, radius * Math.cos(angle), 0.25, radius * Math.sin(angle));
        }),
        candles: [-0.14, 0, 0.14].map((x) => local(this.view.prop, x, 0.38, 0)),
      };
    }
    return {
      facing: Math.hypot(forward.x, forward.z) > 0.2 ? Math.atan2(forward.x, forward.z) : null,
      head: head.getWorldPosition(new THREE.Vector3()),
      hips: local(root, 0, 0.96, 0),
      arms: arms.map(({ upper, hand }) => [
        local(upper, 0, -0.5, 0),
        local(upper, 0, 0.5, 0),
        hand.getWorldPosition(new THREE.Vector3()),
      ]),
      feet: legs.map(({ shoe }) => shoe.getWorldPosition(new THREE.Vector3())),
      sword: weapon.visible ? [local(weapon, 0, -0.4, 0), local(weapon, 0.012, 0.68, 0)] : null,
      blade,
      tray,
    };
  }
  proxyDiagramTrails() {
    // The final path belongs to the incoming character.
    return this.view.attackEffects.paths.slice(0, -1).flatMap((path) => {
      if (!path.visible || path.material.opacity <= 0.04) return [];
      if (path.userData.diagramPoints)
        return [{ points: path.userData.diagramPoints, opacity: path.material.opacity }];
      const vertices = path.geometry.getAttribute('position'),
        points = [];
      for (let i = 0; i < vertices.count; i++)
        points.push({
          x: vertices.getX(i),
          y: vertices.getY(i),
          z: vertices.getZ(i),
        });
      return [{ points, opacity: path.material.opacity }];
    });
  }
  pose(state, report = true) {
    if (!state.poseFrom) {
      this.applyPose(state, report);
      return;
    }
    const { root, torso, skirt, head, arms, legs } = this.view.ako;
    const bones = [
      torso,
      skirt,
      head,
      ...arms.flatMap(({ upper, fore, hand, cuff }) => [upper, fore, hand, cuff]),
      ...legs.flatMap(({ upper, lower, shoe }) => [upper, lower, shoe]),
    ];
    this.applyPose(state.poseFrom, false);
    const rotation = root.quaternion.clone();
    const from = bones.map((bone) => [
      bone.position.clone(),
      bone.quaternion.clone(),
      bone.scale.clone(),
    ]);
    this.applyPose(state, report);
    const carry = 1 - state.poseBlend;
    root.quaternion.slerp(rotation, carry);
    bones.forEach((bone, i) => {
      const [position, quaternion, scale] = from[i];
      bone.position.lerp(position, carry);
      bone.quaternion.slerp(quaternion, carry);
      bone.scale.lerp(scale, carry);
    });
  }
  applyPose(state, report) {
    const { p, actor, cut, phaseFrame, done, mode } = state;
    const fade = state.outroAlpha * (blinkStaging(state)?.bodyOpacity ?? 1);
    for (const [m, base] of this.actorMaterials) {
      const transparent = base.transparent || fade < 1;
      if (transparent !== m.transparent) {
        m.transparent = transparent;
        m.needsUpdate = true;
      }
      m.opacity = base.opacity * fade;
    }
    if (p.move === 'beam') {
      const body = this.view.ako;
      body.root.position.set(actor.x, actor.y, actor.z);
      body.root.rotation.set(0, actor.yaw, 0);
      body.head.rotation.x = 0;
      body.root.visible = true;
      this.view.updateAko(state.f, -actor.yaw);
      this.view.akoRing.visible = true;
      this.view.akoRing.position.set(actor.x, 0.012, actor.z);
      this.view.akoRing.material.opacity = state.swapped ? 0.48 : 0.9;
      this.view.prop.visible = false;
      this.view.weapon.visible = false;
      return;
    }
    const index =
      state.mode.soloEnd && state.f >= state.mode.soloEnd && !state.mode.performance
        ? p.poses.length - 1
        : cut;
    const fromSolo =
      mode.soloEnd && mode.performance && state.f >= mode.soloEnd && p.cuts[index] === mode.from;
    const priorIndex = fromSolo ? p.solo[2] : Math.max(0, index - 1);
    const a = poses[p.poses[index]],
      previous = poses[p.poses[priorIndex]];
    let pose = interpolate(previous, a, ease((phaseFrame - p.cuts[index] + 4) / 7));
    if (mode.branch !== undefined) {
      const base = poses[p.poses[mode.branch]];
      if (p.move === 'blinkWait') pose = interpolate(poses.idle, base, ease((state.f - 28) / 7));
      else
        pose = interpolate(
          state.f < 35 ? poses.charge : base,
          state.f < 35 ? base : poses.idle,
          state.f < 35 ? 0 : ease((state.f - 70) / 20)
        );
    }
    if (p.actionId === 'melee.1' && state.f >= p.attacks[0].frame - 3 && state.f < p.cuts[2]) {
      const hit = p.attacks[0].frame;
      pose = interpolate(poses.overhead, poses.slam, ease((state.f - hit + 3) / 3));
    }
    if (p.move === 'whip' && state.f >= p.attacks[0].frame - 7 && state.f < p.cuts[3]) {
      const { reverse, progress } = whipPhase(state.f, p.attacks[0].ticks);
      pose = interpolate(
        reverse ? poses.whipRight : poses.whipReady,
        reverse ? poses.whipLeft : poses.whipRight,
        progress
      );
    }
    let throwArmBlend = 0;
    if (p.move === 'boulder') {
      const [claw, throwAttack] = p.attacks;
      const frame = state.f;
      if (frame < claw.cancel) {
        pose = interpolate(poses.overhead, poses.claw, ease((frame - claw.frame + 7) / 7));
      } else if (mode.n > 1) {
        pose = boulderThrowPose(frame, claw, throwAttack);
        throwArmBlend =
          ease((frame - claw.cancel) / 8) *
          (1 - ease((frame - throwAttack.cancel) / (mode.end - throwAttack.cancel)));
      }
    }
    if (p.move === 'rising' && state.f < 42) {
      const swing = ease((state.f - 19) / 8);
      pose = interpolate(poses.dragSword, poses.risingBlade, swing);
    }
    if (p.move === 'triple' && state.f < 60) {
      const f = state.f;
      // Two short cycles and a longer third wind-up follow the timed impacts.
      const hit = f <= 29 ? 27 : f <= 42 ? 33 : 51;
      const lead = hit === 51 ? 8 : 3;
      const slash =
        f <= hit ? ease((f - hit + lead) / lead) : 1 - ease((f - hit) / (hit === 51 ? 9 : 3));
      pose = interpolate(poses.heavyReady, poses.heavyDrop, slash);
    }
    if (Object.hasOwn(rangedWrist, p.move)) pose = rangedPose(state, pose);
    if (p.move === 'bomb' && state.f < 75) {
      const f = state.f;
      pose =
        f < 15
          ? interpolate(poses.idle, poses.overhead, ease((f + 3) / 18))
          : f < 56
            ? interpolate(poses.overhead, poses.arch, ease((f - 15) / 31))
            : f < 66
              ? interpolate(poses.arch, poses.slam, ease((f - 56) / 10))
              : interpolate(poses.slam, poses.recover, ease((f - 66) / 9));
    }
    const intro = p.move === 'stomp';
    const flipStart = intro ? p.cuts[3] : 0;
    const landAt = intro ? p.cuts[4] : 0;
    const flipProgress = intro ? clamp((state.f - flipStart) / (landAt - flipStart)) : 0;
    if (intro && state.f >= flipStart && state.f < landAt) {
      pose = interpolate(poses.turn, poses.flipTuck, Math.sin(Math.PI * flipProgress) ** 2);
    } else if (intro && state.f >= landAt && state.f < landAt + 6) {
      pose = interpolate(poses.stompLand, pose, ease((state.f - landAt) / 6));
    }
    if (p.move === 'blinkWait' && state.f >= 30 && mode.branch === 1) {
      const tremor = Math.sin(state.f * 1.72) * 0.022;
      pose = pose.map((value, i) => (i < 2 ? [value[0] + tremor, value[1], value[2]] : value));
    }
    if (p.move === 'blinkSuccess') {
      const f = state.f;
      if (mode.follow === 'melee' && f >= 24)
        pose = interpolate(poses.dragSword, poses.risingBlade, ease((f - 44) / 7));
      else if (mode.follow === 'ranged' && f >= 24)
        pose = interpolate(poses.pitchReady, poses.pitch, ease((f - 51) / 12));
      else if (f >= 39) pose = f < 64 ? poses.blow : f < 99 ? poses.adjust : poses.service;
      else pose = interpolate(poses.charge, poses.lookHand, ease((f - 12) / 6));
    }
    if (done) pose = p.actionId === 'stance' ? poses.contempt : poses.idle;
    const [poseLeft, poseRight, pitch, knee] = pose;
    const left = [-poseLeft[0], poseLeft[1], poseLeft[2]];
    const right = [-poseRight[0], poseRight[1], poseRight[2]];
    const body = this.view.ako,
      f = state.f;
    body.torso.rotation.x = pitch;
    body.skirt.rotation.x = pitch * 0.32;
    body.head.rotation.x = pitch * 0.56;
    body.head.rotation.y = 0;
    body.head.position.z = 0.26 * pitch;
    for (const [i, poseWrist] of [left, right].entries()) {
      const side = i ? -1 : 1,
        shoulder = [side * 0.165, 1.49, pitch * 0.09],
        arm = body.arms[i];
      let wrist = poseWrist;
      let elbow = [
        mix(shoulder[0], wrist[0], 0.55) + side * 0.059,
        mix(shoulder[1], wrist[1], 0.56) - 0.048,
        mix(shoulder[2], wrist[2], 0.55) - 0.043,
      ];
      if (throwArmBlend > 0)
        [elbow, wrist] = boulderArm(shoulder, elbow, wrist, side, throwArmBlend);
      setBone(arm.upper, shoulder, elbow);
      setBone(arm.fore, elbow, wrist);
      arm.hand.position.fromArray(wrist);
      arm.cuff.position.fromArray(wrist);
      const swing = Math.abs(knee);
      const lift = (knee < 0 ? i === 0 : i === 1) ? swing : swing * 0.28,
        foot = [side * 0.13, 0.08 + lift, side * 0.07 + lift * 0.5],
        leg = body.legs[i];
      const hip = [side * 0.13, 0.95, 0],
        mid = [side * 0.13, 0.48 + lift * 0.62, lift * 0.64];
      setBone(leg.upper, hip, mid);
      setBone(leg.lower, mid, foot);
      leg.shoe.position.fromArray(foot);
    }
    const attack = p.attacks[mode.n > 1 && f >= p.attacks[0].cancel ? 1 : 0];
    const turning = traitsOf(p.actionId).turnsRound;
    const spin = turning ? 2 * Math.PI * ease((f - (attack?.frame ?? 0) + 5) / 20) : 0;
    let rotation = actor.yaw + spin;
    if (p.move === 'shot' && state.ranged?.hand === 'left') {
      const progress = clamp(
        (f - state.ranged.start) / (state.ranged.attack.frame - state.ranged.start)
      );
      rotation += Math.PI * Math.sin(Math.PI * progress) ** 2;
    }
    if (p.move === 'liberation') rotation = 2 * Math.PI * ease((f - 70) / 40);
    body.root.rotation.set(0, rotation, 0);
    const flipAngle = -2 * Math.PI * ease(flipProgress);
    if (flipProgress > 0 && flipProgress < 1) body.root.rotateX(flipAngle);
    this.view.prop.visible = p.move === 'liberation' && f >= 40 && !state.done;
    this.view.prop.position.set(left[0], left[1] + 0.14, left[2] + 0.12);
    this.view.prop.rotation.z = f >= 70 ? 0.13 : -0.23;
    const wink =
      (p.move === 'liberation' && f >= 15 && f < 27) ||
      (p.move === 'blinkSuccess' && f >= 102 && f < 111) ||
      (traitsOf(p.actionId).endsWithWink &&
        !done &&
        cut === p.sections.length - 1 &&
        f % 36 < 9);
    body.eyes[0].scale.y = wink ? 0.1 : p.move === 'blinkWait' && mode.branch === 0 ? 0.42 : 0.75;
    body.root.position.set(actor.x, actor.y, actor.z);
    if (flipProgress > 0 && flipProgress < 1) {
      // Keep the pelvis over the shared actor position while the rig turns around it.
      body.root.position.add(hipPivot).sub(hipPivot.clone().applyQuaternion(body.root.quaternion));
    }
    if (report && intro) {
      const head = body.head.getWorldPosition(new THREE.Vector3());
      const feet = body.legs.map((leg) => leg.shoe.getWorldPosition(new THREE.Vector3()).y);
      Object.assign(this.view.canvas.dataset, {
        introFlipDegrees: ((flipAngle * 180) / Math.PI).toFixed(3),
        introHeadY: head.y.toFixed(3),
        introHeadForward: (
          (head.x - actor.x) * Math.sin(rotation) +
          (head.z - actor.z) * Math.cos(rotation)
        ).toFixed(3),
        introLowFootY: Math.min(...feet).toFixed(3),
        introHighFootY: Math.max(...feet).toFixed(3),
      });
    } else if (report) {
      for (const key of [
        'introFlipDegrees',
        'introHeadY',
        'introHeadForward',
        'introLowFootY',
        'introHighFootY',
      ])
        delete this.view.canvas.dataset[key];
    }
    body.root.visible = fade > 0;
    this.view.akoRing.visible = body.root.visible;
    this.view.akoRing.position.set(actor.x, 0.012, actor.z);
    this.view.akoRing.material.opacity = state.swapped ? 0.48 : 0.9;
    this.view.heart.visible =
      (p.actionId === 'stance' && f < 34) || (p.move === 'liberation' && f >= 12 && f < 40);
    this.view.heart.position.set(
      p.move === 'liberation' ? 0.2 : 0,
      p.move === 'liberation' ? 1.88 : 1.44,
      0.53
    );
    this.view.heart.scale.setScalar(mix(0.38, 1.05, ease(f / 19)));
    this.view.charge.visible = p.actionId === 'stance' && f >= 20;
    const rising = p.move === 'rising',
      triple = p.move === 'triple';
    const reform = p.move === 'blinkExpiry' && f >= 15 && f < 90;
    this.transferScale = p.actionId === 'melee.4' ? Math.sqrt(1 - ease(f / 10)) : 0;
    this.diagramGrowth =
      p.actionId === 'melee.5'
        ? 0.25 + 0.75 * ease(f / 9)
        : p.actionId === 'melee.1'
          ? f < 9
            ? 0
            : 0.28 + 0.72 * ease((f - 9) / 6)
          : 1;
    this.view.weapon.visible =
      (p.actionId === 'melee.1' && f < 77) ||
      (p.actionId === 'melee.2' && f <= p.segments.find((s) => s.performance).start) ||
      (rising && f < 42) ||
      (triple && f < 60) ||
      reform ||
      (p.move === 'blinkSuccess' && mode.follow === 'melee' && f >= 24);
    this.view.weapon.traverse((o) => {
      if (o.material) {
        const opacity = reform ? ease((f - 15) / 20) : 1;
        if (o.material.transparent !== opacity < 1) {
          o.material.transparent = opacity < 1;
          o.material.needsUpdate = true;
        }
        o.material.opacity = opacity;
      }
    });
    if (rising || triple) {
      const grip = new THREE.Vector3(...right);
      const blade = new THREE.Vector3(
        rising ? -mix(-0.48, 0.53, ease((f - 19) / 8)) : -0.28,
        triple
          ? mix(0.72, -0.9, ease((1.86 - right[1]) / 1.2))
          : mix(-0.85, 0.72, ease((f - 19) / 8)),
        0.54
      ).normalize();
      this.view.weapon.position.copy(grip).addScaledVector(blade, 0.4 * (triple ? 1.46 : 1.2));
      this.view.weapon.quaternion.setFromUnitVectors(vertical, blade);
      this.view.weapon.scale.set(1.35, triple ? 1.46 : 1.2, 1.15);
    } else {
      this.view.weapon.scale.set(1, 1, 1);
      this.view.weapon.rotation.set(pitch * 1.8 + 0.72, 0, p.actionId === 'melee.2' ? 1.12 : 0.19);
      const grip = new THREE.Vector3(...right);
      const handOffset = new THREE.Vector3(0, -0.43, 0).applyQuaternion(this.view.weapon.quaternion);
      this.view.weapon.position.copy(grip).sub(handOffset);
      if (p.actionId === 'melee.1' && f >= p.attacks[0].frame - 3 && f < 36) {
        const drop = ease((f - p.attacks[0].frame + 3) / 3);
        this.view.weapon.position.lerp(plantedSword, drop);
        this.view.weapon.quaternion.slerp(plantedRotation, drop);
      }
      if (reform) this.view.weapon.scale.setScalar(mix(0.14, 1, ease((f - 15) / 20)));
    }
  }
}
